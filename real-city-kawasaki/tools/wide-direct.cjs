// Offline Edge regression for the regional platforms, routes and streaming.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/direct');
const pack=process.argv[2]?path.resolve(process.argv[2]):path.join(dir,'bundle.js');
const pageFile=path.join(dir,'wide-direct.html'),reportFile=path.join(dir,'wide-report.json');
const scripts=['vendor/three.min.js',pack,'engine/platform-direct.js','engine/region-data.js',
 'engine/stream03.js','engine/track03.js','engine/wide-direct.js'].map(file=>path.resolve(root,file));
for(const file of scripts)assert.ok(fs.existsSync(file),file);
fs.writeFileSync(pageFile,'<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>'+
 scripts.map(file=>'<script src="'+pathToFileURL(file).href+'"></script>').join('')+'<body></body>');

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1100,height:680}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,600)));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,600))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,120))});
  await page.goto(pathToFileURL(pageFile).href);
  assert.deepEqual(errors,[]);
  const report=await page.evaluate(async()=>{
   const T=THREE,N=NambuRail,R=Region03;
   await PlatformDirect03.prepare();
   // Match the platform data loaded in the city, without constructing the four core stations.
   const terrain=awaitedTerrain03;
   const layout=terrain.raise(N.geo('lines')),od=new N.Ride('odakyu',layout,terrain);
   const jr=new N.Lines(layout,N.geo('route').stations.map(([name,middle])=>({name,middle,at:middle+60})));
   od.lines.coming=()=>[];jr.timetable=[];jr.ups=[];
   PlatformDirect03.source={terrain,layout,jr,od};
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1100/680,.1,3400);
   const sun=new T.DirectionalLight(0xfff7e3,2);sun.position.set(30,70,35);
   scene.add(sun,new T.AmbientLight(0xffffff,1.2));
   const renderer=new T.WebGLRenderer({antialias:true});
   document.body.appendChild(renderer.domElement);renderer.setSize(1100,680);
   const tracks=Track03({T,R,scene,level:R.H,within:()=>false});
   // Each top face emitted by the original Rails.along has two triangles.
   // Measure from the station's up-track centre to the nearest steel edge.
   function edgeDistance(position){
    let best=Infinity;
    scene.traverse(o=>{
     if(!o.isMesh||o.material!==N.MATERIALS.steel||!o.parent.parent?.name.startsWith('広域線路'))return;
     const a=o.geometry.attributes.position.array;
     for(let k=0;k<a.length;k+=18){
      const x=a[k],z=a[k+2],dx=a[k+6]-x,dz=a[k+8]-z;
      const t=Math.max(0,Math.min(1,((position.x-x)*dx+(position.z-z)*dz)/(dx*dx+dz*dz||1)));
      best=Math.min(best,Math.hypot(position.x-x-t*dx,position.z-z-t*dz));
     }
    });
    return best
   }
   const rows=[],excluded=['登戸','宿河原','向ヶ丘遊園','和泉多摩川'];
   for(const {name,x,y} of R.stations.filter(s=>!excluded.includes(s.name))){
    for(let i=0;i<260;i++){
     const pending=tracks.update({x,y,mode:1,enabled:true,full:true,dt:.1});
     if(i>4&&!pending.length)break
    }
    const stats=tracks.stats(),info=stats.direct.details[name],group=scene.getObjectByName('広域ホーム '+name);
    if(!group||!info||stats.errors||stats.pending||!stats.railsM)throw Error('Missing station or rails: '+name);
    const {position}=group.children[0],markerOffset=Math.hypot(x-position.x,y+position.z);
    cam.position.set(x+55,R.H(x,y)+68,-y+43);cam.lookAt(x,R.H(x,y),-y);
    renderer.render(scene,cam);
    if(renderer.getContext().getError())throw Error('WebGL: '+name);
    for(const m of group.children[0].children){
     if(m.geometry&&!m.geometry.attributes.position.array.every(Number.isFinite))throw Error('NaN: '+name)
    }
    const edge=edgeDistance(position);
    if(!(edge>.51&&edge<.56))throw Error(name+' edge '+edge);
    rows.push({name,markerOffset:+markerOffset.toFixed(2),edge:+edge.toFixed(3),...info,
     railMetres:Math.round(stats.railsM),geometries:renderer.info.memory.geometries})
   }
   tracks.dispose();
   const {made,released,peak}=tracks.stats().direct;
   const sum=key=>rows.reduce((n,row)=>n+row[key],0);
   const total={stations:rows.length,platforms:sum('platforms'),labels:sum('labels'),leaves:sum('leaves')};
   renderer.dispose();
   return {total,made,released,peak,rows}
  });
  assert.deepEqual(errors,[]);
  assert.deepEqual(report.total,{stations:16,platforms:30,labels:316,leaves:1374});
  assert.equal(report.made,report.released);assert.ok(report.peak<=2);
  fs.writeFileSync(reportFile,JSON.stringify({...report,browser:browser.version(),errors},null,2)+'\n');
  console.log('Wide direct',report.total,{made:report.made,released:report.released,peak:report.peak});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
