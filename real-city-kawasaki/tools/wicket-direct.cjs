// Exercise upstream Turnstiles with the existing one-lane station controls.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/rail03');
const files=['vendor/three.min.js','work/direct/bundle.js','engine/wickets03.js'];
for(const file of files)assert.ok(fs.existsSync(path.join(root,file)),file);
fs.mkdirSync(dir,{recursive:true});
const file=path.join(dir,'direct-wicket.html');
fs.writeFileSync(file,'<!doctype html><meta charset=utf-8><style>body{margin:0}</style>'+
 files.map(p=>'<script src="'+pathToFileURL(path.join(root,p)).href+'"></script>').join('')+'<body></body>');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1100,height:680}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,200))});
  await page.goto(pathToFileURL(file).href);
  await page.mouse.click(12,12);
  assert.deepEqual(errors,[]);
  const results=await page.evaluate(async()=>{
   const T=THREE,kit=Wickets03(T),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
   ensure(await kit.unlock(),'audio setup');
   renderer.setSize(1100,680);document.body.appendChild(renderer.domElement);
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1100/680,.02,80);
   const sun=new T.DirectionalLight(0xffecd4,2.5);
   sun.position.set(-2,3,4);
   scene.add(sun,new T.HemisphereLight(0xd4e8ff,0xecd3b8,1.75));
   scene.background=new T.Color(0x596266);
   const start=NambuRail.LEAVES.size;
   let runs=0,passes=0;
   for(const operator of ['jr','odakyu'])for(const wide of [true,false])for(const direction of [-1,0,1]){
    const gate=kit.gate({operator,wide,direction,number:wide?1:9,cards:!wide});
    const flap=gate.group.getObjectByName('flap');
    ensure(flap.material===NambuRail.MATERIALS.flap,'upstream material');
    const pos=flap.geometry.attributes.position,original=pos.array.slice();
    ensure(pos.count===NambuRail.LEAF*2,'paired leaves');
    for(const hz of [20,60,120])for(const side of [-1,1])for(const valid of [true,false]){
     gate.update(.25);
     let z=side*2,peak=0,blocked=false;
     const events=[],shouldPass=valid&&(!direction||direction===side);
     for(let i=0;i<1.45*hz;i++){
      const s=gate.update(1/hz,{x:0,z,valid,volume:0});
      z=s.z-side*3/hz;blocked||=s.blocked;
      if(s.event)events.push(s.event);
      peak=Math.max(peak,s.turn);
     }
     ensure(events.join('/')===(shouldPass?'accepted/passed':'denied'),[operator,wide,direction,hz,side,valid,events].join(','));
     ensure(blocked!==shouldPass&&peak===Number(shouldPass),'gate blocking');
     gate.update(.25);
     ensure(original.every((v,j)=>Math.abs(v-pos.array[j])<1e-5),'rest pose');
     runs++;passes+=Number(shouldPass);
    }
    gate.dispose();
   }
   ensure(NambuRail.LEAVES.size===start,'unclaimed gates');
   const hardware=[];
   for(const [i,operator] of ['jr','odakyu'].entries()){
    const gate=kit.gate({operator,wide:!i,number:i+1});
    gate.group.position.x=i?1.15:-1.15;
    scene.add(gate.group);
    for(const [k,kind] of ['ticket','fare'].entries()){
     const unit=kit.machine({operator,kind});
     const screen=unit.group.children[0].getObjectByName('seller-'+operator+'-'+kind);
     ensure(screen?.material.map&&screen.material.emissiveMap,'screen');
     if(!i&&!k)ensure(screen.material===NambuRail.MATERIALS.seller,'JR vending material');
     ensure(unit.use()&&!unit.use()&&unit.update(.55).dispensed,'ticket dispensing');
     hardware.push([operator,kind,screen.geometry.attributes.position.count]);
     unit.group.position.set((i?1:-1)*(.39+k*.78),0,-1.4);
     scene.add(unit.group);
    }
   }
   cam.position.set(.25,1.7,3.6);cam.lookAt(0,.85,-.5);
   renderer.render(scene,cam);
   ensure(renderer.info.render.triangles>1000,'render');
   window.endGate=()=>{kit.dispose();renderer.dispose()};
   return {runs,passes,hardware,triangles:renderer.info.render.triangles};
  });
  await page.screenshot({path:path.join(dir,'direct-wicket.jpg'),quality:90});
  await page.evaluate(()=>window.endGate());
  assert.deepEqual(errors,[]);
  assert.equal(results.runs,144);
  fs.writeFileSync(path.join(dir,'direct-wicket.json'),JSON.stringify({edge:browser.version(),...results},null,2)+'\n');
  console.log('Edge',browser.version(),'offline',results);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
