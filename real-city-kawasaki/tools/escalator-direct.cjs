// Offline regression using the same Nambu bundle as the local play build.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/direct');
const pack=process.argv[2]?path.resolve(process.argv[2]):path.join(dir,'bundle.js');
const file=path.join(dir,'direct-escalator.html'),url=f=>pathToFileURL(f).href;
const scripts=['vendor/three.min.js',pack,'tools/prepare.js','integrity.js','landscape.js',
 'engine/escalator03.js','passage.js','underpass-light.js','station-art.js','stations.js'].map(p=>path.resolve(root,p));
for(const p of scripts)assert.ok(fs.existsSync(p),p);
fs.writeFileSync(file,'<!doctype html><meta charset=utf-8><style>body{margin:0}</style>'+
 scripts.map(f=>'<script src="'+url(f)+'"></script>').join('')+'<body></body>');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:980,height:620}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,650));console.error(errors.at(-1))}});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,200))});
  await page.goto(url(file));
  assert.deepEqual(errors,[]);
  const report=await page.evaluate(({osm,dem,pl})=>{
   const T=THREE, passage=NoboritoPassage, scene=new T.Scene();
   const e=Escalator03({T,scene,passage}),runs=e.stats().runs;
   const check=(ok,label)=>{if(!ok)throw Error(label)};
   const {abs,hypot,max,min}=Math;
   check(runs.length===3&&runs.every(r=>r.source==='Escalators'),'原本の3基');
   const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader};
   NambuRail.MATERIALS.tread.onBeforeCompile(shader);
   check(shader.uniforms.moved===NambuRail.moved,'搬送と描画の時計');
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(980,620);document.body.appendChild(renderer.domElement);
   scene.add(new T.HemisphereLight(0xf0fcff,0xffe9e0,2.6));
   scene.background=new T.Color(0xcce0eb);
   const cam=new T.PerspectiveCamera(49,980/620,.1,150);
   cam.position.copy(e.group.localToWorld(new T.Vector3(.7,2.5,2.5)));
   cam.lookAt(e.group.localToWorld(new T.Vector3(0,3,-9)));
   renderer.render(scene,cam);
   const still=renderer.domElement.toDataURL();
   e.update(.2);
   check(abs(e.stats().phase-.25)<1e-7,'速度と共有時計');
   renderer.render(scene,cam);
   check(renderer.domElement.toDataURL()!==still,'踏段頂点が画面で停止');
   const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
   const w=Integrity.prepare(bundle,buildings).width;
   const {H}=Landscape.prepare(osm,dem,w,Geo);
   window.StationSystems03=true;
   Stations.create({T,scene,osm,H,w,buildings,rail:{trains:[]}});
   scene.updateMatrixWorld(true);
   const blockers=[];
   scene.traverse(m=>{if(m.isMesh&&!m.material.transparent)blockers.push(m)});
   const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),.02,1.54);
   const blocked=[],rows=[];
   for(const run of runs){
    const g=scene.getObjectByName('Noborito / '+run.id),tread=g.getObjectByName('tread');
    check(tread.material===NambuRail.MATERIALS.tread,'踏段材質');
    check(tread.geometry.attributes.move.count===run.steps*36,'踏段頂点');
    for(const mesh of g.children)for(const attr of Object.values(mesh.geometry.attributes))
     check(attr.array.every(Number.isFinite)&&attr.count===mesh.geometry.attributes.position.count,'形状属性');
    const point=d=>g.localToWorld(new T.Vector3(0,0,-d));
    const start=point(run.up?.788:run.length-.75),goal=point(run.up?run.length:0);
    const stats=()=>e.stats().runs.find(s=>s.id===run.id);
    const mid=point(run.length/2);
    check(!e.ride(mid.x,-mid.z,mid.y+1.64,1/60),'下層の通路を誤乗車');
    let low=999,high=0,worst=0,checks=0;
    for(const fps of [10,30,60,120])for(let phase=0;phase<9;phase++){
     let p={x:start.x,y:-start.z,eye:start.y+1.64+(run.up?0:run.rise)},time=0;
     const dt=1/fps;
     e.update(.087,p);
     const before=stats().arrivals;
     do {
      e.update(dt,p);
      const q=e.ride(p.x,p.y,p.eye,dt);
      check(q,run.id+' boarding '+[fps,phase,time,JSON.stringify(p)]);
      worst=max(worst,abs(q.eye-p.eye));
      check(abs(q.eye-p.eye)<max(.028,dt*.27),'継ぎ目 '+run.id+' '+[fps,time,q.eye,p.eye]);
      if(fps===10&&phase===0&&Math.round(time*10)%6===0){
       ray.ray.origin.set(q.x,q.eye-1.22,-q.y);
       const hits=ray.intersectObjects(blockers,false);
       checks++;
       if(hits.length)blocked.push([run.id,time.toFixed(2),hits[0].distance,hits[0].object.name])
      }
      time+=dt;p=q;
     }while(stats().riding&&time<50);
     check(stats().arrivals===before+1&&hypot(p.x-goal.x,p.y+goal.z)<.052,'着地 '+run.id);
     check(abs(p.eye-(run.up?28.94:start.y+1.64))<.02,'降り口高さ');
     low=min(low,time);high=max(high,time)
    }
    rows.push({run:run.id,arrivals:stats().arrivals,steps:run.steps,low,high,worst,checks});
   }
   check(blocked.length===0,'既存駅舎と干渉 '+JSON.stringify(blocked.slice(0,10)));
   // The signed-off shop tour crosses the landing just below the handrail.
   const [cx,cy]=passage.from(-6.186,21.1);
   const region=new T.Box3(new T.Vector3(cx-5,20.62,-cy-5),new T.Vector3(cx+5,22.4,-cy+5));
   const tri=new T.Triangle(),triangles=[];
   for(const m of blockers){
    const geo=m.geometry,pos=geo.attributes.position,n=geo.index?.count||pos.count;
    const read=(p,i)=>p.fromBufferAttribute(pos,geo.index?geo.index.getX(i):i).applyMatrix4(m.matrixWorld);
    for(let i=0;i<n;i+=3){
     read(tri.a,i);read(tri.b,i+1);read(tri.c,i+2);
     if(region.intersectsTriangle(tri))triangles.push(tri.clone())
    }
   }
   const box=new T.Box3(),size=new T.Vector3(.54,1.60,.54),mid=new T.Vector3();
   for(let i=14;i<=23;i++)for(let k=0;k<16;k++){
    const [x,y,z]=passage.walk[i],[a,b,c]=passage.walk[i-1],t=k/16;
    mid.set(a+(x-a)*t,c+(z-c)*t-.47,-b-(y-b)*t);
    box.setFromCenterAndSize(mid,size);
    check(!triangles.some(f=>box.intersectsTriangle(f)),'高架下の自動散策 '+i+' / '+k)
   }
   e.dispose();
   check(e.stats().disposed&&e.group.children.length===0,'破棄');
   return rows
  },{osm:require('../data/osm.json'),dem:require('../data/dem.json'),pl:require('../data/plateau.json')});
  await page.screenshot({path:path.join(dir,'direct-escalator.png')});
  assert.deepEqual(errors,[]);
  console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
