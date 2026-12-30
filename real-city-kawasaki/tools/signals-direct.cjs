// Offline regression using the same Nambu bundle as the local play build.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/direct');
const pack=process.argv[2]?path.resolve(process.argv[2]):path.join(dir,'bundle.js');
const file=path.join(dir,'direct-signals.html'),url=f=>pathToFileURL(f).href;
const scripts=['vendor/three.min.js',pack,'tools/prepare.js','integrity.js','landscape.js',
 'engine/journey-direct.js','engine/track-direct.js','engine/signals-direct.js','railway.js'].map(p=>path.resolve(root,p));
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
  const report=await page.evaluate(async({osm,dem,pl})=>{
   const T=THREE,check=(ok,label)=>{if(!ok)throw Error(label)};
   const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
   const w=Integrity.prepare(bundle,buildings).width;
   const {H}=Landscape.prepare(osm,dem,w,Geo);
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,980/620,.1,1200);
   const rail=Railway.create({T,scene,osm,H,w,buildings});
   const {systems}=rail.directSignals;
   const bars=systems.flatMap(s=>s.gates.list),signals=systems.flatMap(s=>s.signals.list);
   const fittings=rail.crossings.flatMap(c=>c.fittings);
   const {min,abs}=Math;
   let road=Infinity,track=Infinity;
   for(const c of rail.crossings)for(const f of c.fittings){
    for(const r of osm.roads)if(!r.bridge&&!r.tunnel&&(Geo.drivable(r)||r===c.road))
     road=min(road,Geo.nearest([r],f.x,f.y).d-w(r)/2-f.radius);
    track=min(track,Geo.nearest(osm.rails,f.x,f.y).d-f.radius-1.63)
   }
   check(road>0&&track>0,'踏切台座と車道・軌道との干渉');
   check(bars.length===10&&signals.length===12&&fittings.length===48,'設備数');
   for(const {gates,signals,t,route,sites} of systems){
    check(gates instanceof NambuRail.Crossings&&signals instanceof NambuRail.Signals,'原クラス未使用');
    check(t.journey.traffic instanceof NambuRail.Traffic,'Traffic 未接続');
    for(const [i,g] of gates.list.entries()){
     const c=sites[i],p=t.path.at(c.railD);
     check(abs(route.end-g.s-c.railD)<1e-6&&abs(g.angle+p.yaw)<1e-6,'位置・角度 '+c.name);
     check(c.arms===g.booms&&c.lamps.length===0,'旧警報器の重複 '+c.name);
     check(g.booms.every(a=>a.scale.z>0&&a.scale.z<1.21),'遮断かん長 '+c.name)
    }
   }
   const c=rail.crossings.find(c=>c.id==='n588382143'),jr=systems[0];
   const g=jr.gates.list[jr.sites.indexOf(c)],act=g.booms[0];
   const v=c.route.at(c.d-c.half-8);
   cam.position.set(v.x,H(v.x,v.y)+1.75,-v.y);
   cam.lookAt(c.x,H(c.x,c.y)+1.6,-c.y);
   rail.cue('crossing');
   check(c.signal&&c.closed&&c.gate===0,'見学開始');
   const wait=c.nativeWait;
   const gong=NambuRail.Sound.prototype.gong;
   let strikes=0;
   NambuRail.Sound.prototype.gong=function(...args){strikes++;return gong.apply(this,args)};
   check(rail.unlockAudio(),'Web Audio 起動');
   for(let i=0;i<250&&!rail.status().audio;i++)await new Promise(resolve=>setTimeout(resolve,20));
   check(rail.status().audio,'Web Audio 準備');
   let testVolume=.05;
   const tick=dt=>rail.update(dt,cam,{enabled:true,full:true,volume:testVolume});
   const phases=[];
   function lamps(){
    const lit=g.lamps.map(pair=>pair[0].material===jr.gates.lit);
    check(lit[0]!==lit[1]&&g.arrows[1][0].material===jr.gates.lit,'交互点灯・列車方向');
    phases.push(lit[0])
   }
   tick(.1);lamps();tick(.6);lamps();
   check(phases[0]!==phases[1]&&act.rotation.x<0&&act.rotation.x>-1.45,'点滅・下降');
   check(rail.driveLimit(rail.crossingRoute.stop)===rail.crossingRoute.stop,'車両停止');
   tick(4.4);check(c.gate===1&&act.rotation.x===0&&rail.status().audible>0,'遮断');
   for(let i=0;i<250&&(!act.geometry.attributes.shade?.array.some(n=>n<255)||g.group.children[0].children[1].material.opacity===0);i++)
    await new Promise(resolve=>setTimeout(resolve,20));
   check(!!act.geometry.attributes.shade?.array.some(n=>n<255),'原本の頂点陰影');
   check(g.group.children[0].children[1].material.opacity>.5,'足元の陰影');
   check(strikes>0,'原本の警報音');
   NambuRail.Sound.prototype.gong=gong;
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(980,620);document.body.appendChild(renderer.domElement);
   scene.add(new T.HemisphereLight(0xf0fcff,0xffe9e0,2.6));scene.background=new T.Color(0xcce0eb);
   renderer.render(scene,cam);
   check(renderer.info.render.triangles>0,'WebGL');
   testVolume=0;
   const seen=new Set(),stops=new Set(),aspects=new Set();
   let firstOpen=null;
   for(let n=0;n<4800;n++){
    tick(.1);
    for(const {sites,gates,signals,t} of systems){
     if(t.station)stops.add(t.station);
     for(const [i,site] of sites.entries()){
      const unit=gates.list[i];
      check(site.closed===(unit.closed||unit.down>0),'車両待機 '+site.name);
      if(site.train){
       check(site.signal&&site.closed&&site.gate===1,'列車通過中 '+site.name);
       seen.add(site.id)
      }
     }
     for(const q of signals.list){
      aspects.add(q.aspect);
      check(q.lamps.filter(m=>m.material===signals.lit[q.aspect]).length===1,'現示 '+t.spec.name)
     }
    }
    if(!c.closed&&firstOpen===null){
     firstOpen=5.2+n/10;
     check(rail.driveLimit(rail.crossingRoute.stop)===Infinity,'車両再開')
    }
   }
   check(abs(firstOpen-wait)<.2,'経路探索の待ち時間');
   check(seen.size===10&&stops.size===4&&aspects.size===3,'全踏切・駅停車・現示');
   return {crossings:seen.size,foundations:fittings.length,booms:bars.flatMap(g=>g.booms).length,
    masts:signals.length,aspects:[...aspects],stations:[...stops],minRoad:road,minTrack:track,
    firstOpen,wait,strikes,triangles:renderer.info.render.triangles}
  },{osm:require('../data/osm.json'),dem:require('../data/dem.json'),pl:require('../data/plateau.json')});
  await page.screenshot({path:path.join(dir,'direct-signals.png')});
  assert.deepEqual(errors,[]);
  console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
