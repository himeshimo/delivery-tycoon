'use strict';
// Offline test of the delivery file, including PNG export, the controller, powered
// and stopped phases, real mirrors, grade tracking and precise animation timing.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||'index.html'),test=process.argv[3]||'screens',dir='evidence',width=1600,height=900;
const result={test,browser:null,os:os.version()+' '+os.release(),cpu:os.cpus()[0].model,memoryGiB:os.totalmem()/2**30,width,height,dpr:1,offline:true,file:path.basename(file),time:new Date(),errors:[],network:[],checks:[],shots:[],speeds:[]};
function ok(condition,label){assert(condition,label);result.checks.push(label)}
const save=()=>fs.writeFileSync(dir+'/'+test+'.json',JSON.stringify(result,null,2));
let b;
async function main(){
 b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']});
 result.browser=b.version();
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,serviceWorkers:'block'});
 p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,320))});
 p.on('pageerror',e=>result.errors.push(e.message));p.on('request',r=>{if(/^http/.test(r.url()))result.network.push(r.url())});
 const wait=n=>p.waitForTimeout(n),click=s=>p.locator(s).click({timeout:4500}),state=()=>p.evaluate(()=>Studio.state);
 const scene=async(key,kind='cam')=>click('[data-'+kind+'="'+key+'"]');
 const slider=(name,x)=>p.locator('#'+name).evaluate((el,x)=>{el.value=String(x);el.dispatchEvent(new Event('input'))},x);
 const key=k=>p.keyboard.press(k),shot=async(n,delay=300,full=false)=>{
  await wait(delay);
  await p.mouse.move(0,0);
  if(full)await p.screenshot({path:dir+'/'+n+'.jpg',quality:94});
  else {const data=await p.evaluate(()=>{const {renderer,scene,camera}=Studio;renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]});fs.writeFileSync(dir+'/'+n+'.jpg',Buffer.from(data,'base64'))}
  result.shots.push(n)
 };
 const begin=Date.now();await p.goto(pathToFileURL(file).href);await p.waitForSelector('body[data-ready=true]',{timeout:25000});
 result.readyMs=Date.now()-begin;
 result.gpu=await p.evaluate(()=>{const gl=Studio.renderer.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
 await wait(780);
 if(test==='screens'){
  await shot('studio',300,true);
  for(let id of ['pcx','van']){
   await scene(id,'car');await click('#reset');
   for(let c of ['hero','front','side','rear','top','driver']){
    await scene(c);await shot(id+'-'+c);ok((await state()).cam===c,id+' '+c)
   }
   await scene('driver');await click('[data-inspect=detail]');
   await click('#instruments summary');
   const read=()=>p.evaluate(()=>Studio.active.K.dial.userData.readout);
   const setInput=async(s,x)=>p.locator(s).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change'))},x);
   await setInput('#clock','18:46');await setInput('#odometer','8613.2');await slider('fuel',32);await slider('speed',38);await click('#highBeam');await wait(120);
   let meter=await read();
   ok(meter.clock==='18:46'&&meter.distance===(id==='pcx'?'8613.2':'008613')&&meter.speed===38&&meter.blue&&meter.bars===3,'Meter input '+id);
   await shot(id+'-detail-day');await scene('night','mode');await click('#highBeam');await wait(160);ok((await read()).night,'Meter night '+id);
   await shot(id+'-detail-night');await scene('studio','mode');await slider('speed',0);await slider('fuel',100);await setInput('#clock','10:00');await setInput('#odometer',id==='pcx'?'1000':'128');
   if(id==='pcx')await click('#lampTest');
   await wait(95);ok((await read()).test===(id==='pcx'),'Indicator test '+id);
   await shot(id+'-detail');await click('#instruments summary');
   if(id==='van')for(const sub of ['interior','cockpit','cargo']){
    await click('[data-inspect='+sub+']');ok((await state()).inspect===sub,'Cabin '+sub);await shot(id+'-'+sub);
   }
   await click('#reset');await scene('driver');await shot(id+'-driver-ui',280,true);await scene('hero');
   const close=async(name,width,n)=>{
    const data=await p.evaluate(({name,width})=>{
     const {active,scene,camera,renderer}=Studio,car=active.model,part=car.getObjectByName(name);
     if(!part)throw Error(name);part.updateWorldMatrix(true,true);
     if(!part.children.length)throw Error('empty '+name);
     const shotCam=new THREE.PerspectiveCamera(23,camera.aspect,.008,40);
     const q=part.getWorldQuaternion(new THREE.Quaternion),t=part.getWorldPosition(new THREE.Vector3());
     const d=width*.5/Math.tan(shotCam.fov*Math.PI/360)/camera.aspect;
     shotCam.position.set(.12*d,.065*d,d).applyQuaternion(q).add(t);shotCam.up.applyQuaternion(q);shotCam.lookAt(t);
     renderer.render(scene,shotCam);return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
    },{name,width});
    result.shots.push(n);fs.writeFileSync(dir+'/'+n+'.jpg',Buffer.from(data,'base64'))
   };
   await close('PlateMountR',id==='pcx'?.25:.48,id+'-plate');
   if(id==='pcx'){await close('BadgePCXLeft',.26,'pcx-badge-left');await close('BadgePCXRight',.26,'pcx-badge-right');await close('BadgeHondaWing',.042,'pcx-wing');await close('BadgeHondaNose',.18,'pcx-nose')}
   else {await close('PlateMountF',.48,'van-plate-front');await close('BadgeFront',.67,'van-badge')}
   ok(true,'Separate mounted logos and plates '+id);
   await scene('hero');await click('#rotate');let a=await state();await wait(340);let z=await state();ok(a.angle!==z.angle&&z.rotate,'Orbit '+id);await click('#rotate');
   await click('#zin');ok((await state()).distance<z.distance,'Zoom '+id);
   const y0=await p.evaluate(()=>Studio.camera.position.y);await click('#raise');await wait(50);ok(await p.evaluate(()=>Studio.camera.position.y)>y0,'Vertical '+id);
   await scene('hero');await slider('speed',42);await slider('steer',14);if(id==='pcx')await slider('lean',11);
   await p.locator('#colors button').nth(id==='pcx'?1:4).click();
   await click('#extra');await click('#head');await click('#brake');await scene('hazard','signal');await shot(id+'-action',450,true);
   const readRig=()=>p.evaluate(()=>{
    const a=Studio.active,rot={};for(let [k,v] of Object.entries(a.axles))rot[k]=v.node.quaternion.toArray();
    return {rot,lights:Object.fromEntries(Object.entries(a.K.lights).map(([k,v])=>[k,v[0].emissiveIntensity])),bag:a.axles.DeliveryBag?.node.visible,display:a.K.dial.map.version,color:a.K.paint.color.getHexString(),roof:a.K.roof.color.getHexString()}
   });
   let r0=await readRig();await wait(195);let r1=await readRig(),m=await state();
   ok(r0.lights.head>0&&r0.lights.brake>0&&r0.lights.tail>0,'Lamps '+id);
   ok(r0.rot[id==='pcx'?'WheelF':'WheelFL'].some((x,i)=>x!==r1.rot[id==='pcx'?'WheelF':'WheelFL'][i]),'Wheel rotation '+id);
   ok(r0.rot[id==='pcx'?'Steer':'SteerFL'][1]>.02&&m.control.speed===42,'Steer and speed '+id);
   ok(id==='pcx'?r0.bag&&m.control.lean===11:r0.rot.WiperL[2]!==r1.rot.WiperL[2]&&Math.abs(r0.rot.SteeringWheel[2])>.1,'Accessories '+id);
   let flash=false;for(let i=0;i<15;i++){await wait(67);let k=await readRig();if(k.lights.left!==r0.lights.left&&k.lights.right!==r0.lights.right)flash=true}
   ok(flash,'Flashing '+id);
   if(id==='van'){await click('#two');const c=await readRig();ok(c.color===c.roof&&r0.color!==r0.roof,'Secondary paint')}
   await slider('speed',68);await wait(130);ok((await readRig()).display>r0.display,'Dial redraw '+id);
   await scene('night','mode');await scene('driver');await shot(id+'-cockpit-night');await scene('rear');await shot(id+'-night');
   await click('#lite');ok((await state()).low,'Lightweight '+id);await click('#fine');await click('#reset');
  }
  const download=p.waitForEvent('download');await click('#save');await (await download).saveAs(dir+'/capture.png');
  ok(fs.readFileSync(dir+'/capture.png').readUInt32BE(0)===0x89504e47,'PNG saved');
  for(let id of ['pcx','van']){
   await scene(id,'car');await click('#test');await scene('chase');await shot(id+'-course',1260,true);
   await p.waitForFunction(()=>Studio.state.drive.stop>1.1,null,{timeout:14500});
   const h=await state();await wait(510);ok(h.drive.speed===0&&h.drive.s===34&&(await state()).drive.s===34,'Red signal stop '+id);
   await shot(id+'-stop',50);await p.waitForFunction(()=>Studio.state.drive.s>38,null,{timeout:7500});ok((await state()).drive.speed>0,'Restart '+id);
   await scene('driver');await shot(id+'-moving',850);
   let k=await state();ok(k.mirrorCount===(id==='pcx'?2:3)&&k.mirrorFrames>0,'Rear cameras '+id);
   await click('#lite');await wait(140);ok((await state()).mirrorCount===0,'Rear camera LOD '+id);await click('#fine');
   await slider('progress',81);await scene('chase');await click('#pause');await shot(id+'-hill',1770);
   const hill=await state();ok(Math.abs(hill.control.steer)>0&&hill.drive.speed>0,'Curve '+id);
   await scene('night','mode');await scene('driver');await shot(id+'-course-night',520);await click('#studio');await click('#reset')
  }
  await p.setViewportSize({width:1024,height:720});await shot('compact',300,true);
  await p.setViewportSize({width:390,height:844});await shot('narrow',300,true);
  await p.setViewportSize({width,height});await p.reload();await p.waitForSelector('body[data-ready=true]');ok(true,'Offline reload')
 }else{
  async function sample(n,duration=4200){
   await wait(1050);await p.evaluate(()=>Studio.record(true));
   await wait(duration);let m=await p.evaluate(()=>({times:Studio.record(false),...Studio.state}));
   const a=m.times.sort((a,b)=>a-b),avg=b=>b.reduce((x,y)=>x+y,0)/b.length;
   let snap={name:n,frames:a.length,FPS:+(1000/avg(a)).toFixed(2),low1:+(1000/avg(a.slice(-Math.ceil(.01*a.length)))).toFixed(2),maxMs:+a.at(-1).toFixed(2),under60:a.filter(x=>x>1000/60).length,p95Ms:+a[Math.floor(.95*a.length)].toFixed(2),JSHeapMiB:+(m.heap/1048576).toFixed(1),triangles:m.triangles,mainCalls:m.calls,rearPassCalls:m.mirrorCalls,mirrorCount:m.mirrorCount};
   result.speeds.push(snap);console.log(n,snap.FPS,snap.low1,snap.JSHeapMiB);save()
  }
  for(let id of ['pcx','van','gyro']){
   await scene(id,'car');await click('#reset');await click('#rotate');await sample(id+'-orbit');await click('#lite');await click('#rotate');await sample(id+'-lite');await click('#fine');
   await click('#test');await scene('chase');await sample(id+'-chase');await scene('driver');await sample(id+'-driver');
   await scene('night','mode');await sample(id+'-night');
   await click('#lite');await sample(id+'-driver-lite');await click('#studio')
  }
 }
 ok(!result.errors.length&&!result.network.length,'Offline with no browser errors');
 console.log(test,result.checks.length,'checks',result.shots.length,'shots')
}
main().catch(e=>{result.failure=String(e);console.error(String(e).slice(0,860));process.exitCode=1}).finally(async()=>{save();await b?.close()})
