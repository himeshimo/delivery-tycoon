// Read-only in-memory integration probe. No changes to the city or studio.
'use strict';
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),os=require('os'),crypto=require('crypto'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..'),out=path.join(base,'evidence');
const source=path.resolve(process.argv[2]||path.join(base,'../REAL-CITY-0.2.2-Signs-Play.html'));
const city=fs.readFileSync(source,'utf8'),digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const files=['instruments.js','kit.js','plates.js','badges-pcx.js','pcx.js','cabin.js','van.js','gyro-decal.js','gyro-cockpit.js','gyro.js','vehicles.js','mirrors.js'];
const code=files.map(f=>fs.readFileSync(path.join(base,f),'utf8'));
const results={source:path.basename(source),sha256:digest(city),modelSources:Object.fromEntries(files.map((f,i)=>[f,digest(code[i])])),time:new Date().toISOString(),os:os.version(),cpu:os.cpus()[0].model,viewport:[1600,900],dpr:1,external:[],errors:[],samples:[]};
const init=String.raw`
 const oldBody=marker.children[0],ring=oldBody.children.find(o=>o.geometry?.type==='RingGeometry');
 if(!ring)throw Error('Expected a delivery marker');
 marker.add(ring);
 let testVehicle=null,pov=false;const backMirror=window.makeRearViews(T,scene,renderer,{contact:{visible:true}});
 const variants=[null];
 for(const id of ['pcx','van','gyro'])for(const low of [false,true]){
  const v=window.VehicleLibrary.build(id,low,true);
  v.root.traverse(o=>o.castShadow=false);
  v.root.position.y=-.05;
  v.root.visible=false;
  marker.add(v.root);variants.push(v)
 }
 const modelStats=variants.map(v=>{
  let meshes=0,triangles=0;
  if(v)v.apply({bag:true},0);
  (v?v.root:oldBody).traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});
  return {meshes,triangles}
 });
 window.__test={
  start(i,range=15,s=0,freeze=false,seat=false,tour='G'){
    scenic(tour);mute(true);pov=seat;cab(seat);ring.visible=!seat;dist=s;paused=freeze;follow=range;
    oldBody.visible=i===0;
    for(let j=1;j<variants.length;j++)variants[j].root.visible=j===i;
    testVehicle=variants[i];cam.near=pov?.017:.25;
    if(pov)cam.fov=testVehicle.model.userData.fov;
    cam.updateProjectionMatrix();
    
    return {seat,routeLength:steps.at(-1),gpu,model:modelStats[i],night,enhanced:$('enhance').checked,source:C.plateau?'PLATEAU':'other',mode,choice}
  },
  mirror(){return [backMirror.count,backMirror.frames]},
  now(){return [dist,renderer.info.render.calls,renderer.info.render.triangles,performance.memory.usedJSHeapSize,built.size,renderer.info.memory.geometries,renderer.info.memory.textures]}
 };
`;
const animate=String.raw`
   if(testVehicle){
     const A=sample(max(0,dist-3)),B=sample(dist),C2=sample(dist+3);
     const a1=Math.atan2(A[0]-B[0],B[1]-A[1]),a2=Math.atan2(B[0]-C2[0],C2[1]-B[1]);
     const bend=clamp(Math.atan2(sin(a2-a1),cos(a2-a1))/3,-.086,.086);
     const steer=Math.atan(testVehicle.def.base*bend)*180/PI;
     const lean=testVehicle.def.code==='gyro'&&!paused?clamp(.83*Math.atan(81*bend/9.81)*180/PI,-24,24):testVehicle.def.code==='pcx'&&!paused?clamp(Math.atan(81*bend/9.81)*180/PI,-26,26):0;
     testVehicle.apply({speed:paused?0:32.4,steer,lean,bag:true,night,head:night,clock:'15:42',odometer:560+dist/1000},dt);
     if(pov)marker.visible=true;
   }
`;
const seatOverride=String.raw`
  if(pov&&mode===2&&testVehicle){
    const v=testVehicle,m=v.model;
    marker.updateMatrixWorld(true);
    cam.position.copy(m.getObjectByName('CockpitEye').getWorldPosition(new T.Vector3()));
    cam.up.set(0,1,0).applyQuaternion((m.getObjectByName("Swing")||m).getWorldQuaternion(new T.Quaternion));
    cam.lookAt(m.getObjectByName('CockpitTarget').getWorldPosition(new T.Vector3()));
  }else cam.up.set(0,1,0);
  if(testVehicle)backMirror.update(testVehicle,pov,t/1000);
`;
for(let s of ['function createCity(',' const phases=','   guide.material.uniforms.passed.value=dist;'])assert.equal(city.split(s).length,2,s);
const html=city.replace('function createCity(',()=>code.join('\n;\n')+'\n;\nfunction createCity(')
 .replace('  uniforms.cutDistance.value=mode===2',s=>seatOverride+s)
 .replace(' const phases=',()=>init+'\n const phases=')
 .replace('   guide.material.uniforms.passed.value=dist;',s=>s+animate);
const url='http://127.0.0.1:5319/city-ephemeral.html';
async function run(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']});
 try{
  results.browser=browser.version();
  const ctx=await browser.newContext({viewport:{width:1600,height:900},deviceScaleFactor:1,offline:true,serviceWorkers:'block'});
  await ctx.route('**/*',r=>{
   if(r.request().url()===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   results.external.push(r.request().url());return r.abort()
  });
  const p=await ctx.newPage();p.on('pageerror',e=>{results.errors.push(e.message);console.log(e.message.slice(0,300))});
  await p.goto(url);await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});await p.waitForTimeout(800);
  if(process.argv.includes('--film')){await require('./drive.cjs')(p,results);assert.equal(digest(fs.readFileSync(source,'utf8')),results.sha256);return}
  if(process.argv.includes('--preview')){
    await p.addStyleTag({content:'body > *:not(#map,main), main > *:not(#map) {visibility:hidden!important} #map,#map canvas {visibility:visible!important}'});
    for(const i of [1,3])for(let [tour,s] of [['G',53],['G',139],['K',56],['J',486]]){
     await p.evaluate(args=>__test.start(args[0],15,args[2],false,true,args[1]),[i,tour,s]);await p.waitForTimeout(520);
     await p.screenshot({path:path.join(out,'sample-'+i+tour+s+'.jpg'),quality:93})
    }
    console.log('preview',results.errors);return
  }
  for(let i=0;i<10;i++){
    const r=await p.evaluate(async i=>{
      const setup=window.__test.start(i>6?1+(i-7)*2:i,15,0,false,i>6);
      const rows=[],start=performance.now();
      let prev=null,firstDistance=null;
      await new Promise((resolve,reject)=>{
        function tick(t){
          if(t-start>28000)return reject(Error('Stopped unexpectedly'));
          const a=window.__test.now();
          if(a[0]>=18){if(prev!==null)rows.push([t-prev,...a]);else firstDistance=a[0];prev=t}
          if(a[0]>=73.8)resolve();else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      });
      let ms=rows.map(r=>r[0]).sort((a,b)=>a-b),mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
      let stat=i=>{let values=rows.map(row=>row[i]);return [Math.min(...values),Math.round(mean(values)),Math.max(...values)]};
      return {id:['legacy','pcx-high','pcx-game','durvan-high','durvan-game','gyro-high','gyro-game','pcx-seat','durvan-seat','gyro-seat'][i],...setup,mirrors:window.__test.mirror(),samples:ms.length,meanFPS:1000/mean(ms),low1:1000/mean(ms.slice(-Math.ceil(ms.length*.01))),under60:ms.filter(x=>x>1000/60).length,p95ms:ms[Math.floor(ms.length*.95)],maxms:ms.at(-1),range:[firstDistance,rows.at(-1)[1]],calls:stat(2),triangles:stat(3),jsHeap:stat(4),districts:stat(5),geometries:stat(6),textures:stat(7),frames:rows.map(r=>+r[0].toFixed(4))}
    },i);
    assert(r.enhanced&&r.choice==='G'&&r.mode===2&&r.source==='PLATEAU'&&!r.night);
    results.samples.push(r);console.log(r.id,r.meanFPS.toFixed(2),r.low1.toFixed(2),r.calls,r.triangles,r.model)
  }
  await p.evaluate(()=>__test.start(5,7.5,53,true));await p.waitForTimeout(700);
  await p.screenshot({path:path.join(out,'city-test.jpg'),quality:94});
  await p.addStyleTag({content:'body > *:not(#map,main), main > *:not(#map) {visibility:hidden!important} #map,#map canvas {visibility:visible!important}'});
  for(let id of ['pcx','van','gyro']){
    await p.evaluate(id=>__test.start(id==='pcx'?1:id==='gyro'?5:3,15,51,false,true,'G'),id);await p.waitForTimeout(680);
    await p.screenshot({path:path.join(out,'city-'+id+'.jpg'),quality:96})
  }
  assert.equal(results.errors.length+results.external.length,0);
  assert.equal(digest(fs.readFileSync(source,'utf8')),results.sha256);
  results.originalUnchanged=true;
  if(process.argv.includes('--repeat')){
   const prior=JSON.parse(fs.readFileSync(path.join(out,'city-test.json'),'utf8'));
   assert.equal(prior.sha256,results.sha256);
   assert.deepEqual(prior.modelSources,results.modelSources);
  }
  fs.writeFileSync(path.join(out,process.argv.includes('--repeat')?'city-repeat.json':'city-test.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,580));process.exitCode=1});
