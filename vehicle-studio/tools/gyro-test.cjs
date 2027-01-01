'use strict';
const fs=require('fs'),{chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
const pilot=process.argv.includes('--preview'),fleet=process.argv.includes('--fleet');
const dest=fleet?path.resolve(process.argv[process.argv.indexOf('--fleet')+1])+path.sep:pilot?'../../work/vs3/':'evidence/';
const target=(pilot||fleet)?'index.html':'../VEHICLE-STUDIO-0.3-Play.html';
if(fleet)fs.mkdirSync(dest,{recursive:true});
const r={at:new Date(),checks:[],shots:[],errors:[],external:[],geometry:[]};
function ok(v,s){assert(v,s);r.checks.push(s)}
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});r.browser=b.version();
 try{
 const p=await b.newPage({offline:true,viewport:{width:1600,height:900},deviceScaleFactor:1});
 p.on('pageerror',e=>{r.errors.push(String(e));console.error(e.stack?.slice(0,560))});p.on('request',e=>{if(/^https?:/.test(e.url()))r.external.push(e.url())});
 const wait=t=>p.waitForTimeout(t),click=s=>p.locator(s).click({timeout:fleet?30000:2800}),cam=k=>click('[data-cam='+k+']'),update=(k,v,op='input')=>p.locator('#'+k).evaluate((e,[v,op])=>{e.value=v;e.dispatchEvent(new Event(op))},[v,op]);
 const shot=async(n,full=false)=>{
  const name='gyro-'+n;await p.mouse.move(0,0);await wait(pilot?130:260);
  if(full)await p.screenshot({path:dest+name+'.jpg',quality:96});
  else{
   const data=await p.evaluate(()=>{const {scene,renderer,camera}=Studio;renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]});
   fs.writeFileSync(dest+name+'.jpg',Buffer.from(data,'base64'))
  }
  r.shots.push(n)
 };
 await p.goto(pathToFileURL(path.resolve(target)).href);
 await p.waitForFunction(()=>document.body.dataset.ready==='true'||document.getElementById('loading').innerText.includes('エラー'),null,{timeout:16500});
 ok(await p.evaluate(()=>window.Studio?.state.id==='gyro'),'Default GYRO');
 await shot('studio',true);
 for(let k of ['hero','front','side','rear','top','driver']){await cam(k);await shot(k);ok(await p.evaluate(k=>Studio.state.cam===k,k),k)}
 for(let k of ['cockpit','swing','detail']){
   await click('[data-inspect='+k+']');await shot(k);
   ok(await p.evaluate(k=>Studio.state.inspect===k,k),'Inspection '+k)
 }
 await click('#instruments summary');await update('speed',36);await update('fuel',28);await update('odometer',7512.4,'change');await click('#highBeam');await click('#lampTest');
 await shot('day');await click('[data-mode=night]');await shot('night');
 await click('#instruments summary');await click('#reset');await cam('rear');await update('steer',12);
 for(let a of [-20,20]){await update('lean',a);await shot('swing'+(a>0?'L':'R'))}
 await click('#reset');await cam('front');await click('#extra');await click('#head');await shot('wipe');
 await click('#reset');await cam('driver');await shot('driver-ui',true);

 if(!pilot){
  for(let [n,name,span] of (fleet?[['plate','PlateMountR',.25]]:[['badge','BadgeGyroRight',.208],['plate','PlateMountR',.25]])){
   const data=await p.evaluate(([name,span])=>{
    const {active,renderer,scene,camera}=Studio,part=active.model.getObjectByName(name);part.updateWorldMatrix(true,true);
    const lens=new THREE.PerspectiveCamera(21,camera.aspect,.003,20);
    const q=part.getWorldQuaternion(new THREE.Quaternion),t=part.getWorldPosition(new THREE.Vector3());
    const d=span*.5/Math.tan(lens.fov*Math.PI/360)/camera.aspect;
    lens.position.set(.05*d,.085*d,d).applyQuaternion(q).add(t);lens.up.applyQuaternion(q);lens.lookAt(t);
    renderer.render(scene,lens);return renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
   },[name,span]);
   fs.writeFileSync(dest+'gyro-'+n+'.jpg',Buffer.from(data,'base64'));r.shots.push(n)
  }
 }
 await click('#test');await cam('driver');await wait(630);await shot('course');
 const state=()=>p.evaluate(()=>Studio.state);
 ok((await state()).mirrorCount===2,'two mirrors');
 await click('[data-mode=night]');await shot('course-night');await click('#lite');await wait(300);
 ok((await state()).mirrorCount===0,'skip low mirrors');await click('#studio');await click('#reset');
 if(!pilot){
  await click('#swingDemo');await wait(650);let a=await state();await wait(420);let b=await state();ok(b.demo&&a.control.lean!==b.control.lean,'swing preview');await click('#swingDemo');
  await click('#reset');await click('#lite');await shot('game');await cam('driver');await shot('game-driver');await click('#reset');
  await p.locator('#colors button').nth(1).click();ok(await p.evaluate(()=>Studio.active.K.paint.color.getHexString()==='80afb9'),'paint');await click('#reset');
  for(let low of [false,true]){
   const result=await p.evaluate(low=>{
    const t=VehicleLibrary.build('gyro',low,true),a=t.axles;
    const control=[];t.model.traverse(o=>{if(o.userData.control)control.push(o.name)});
    const s={control,low,grid:[],maxContact:0,rearTilt:0,needleError:0,bladeError:0,drumError:0};
    const wheels=['WheelF','WheelRL','WheelRR'],signals={};
    const angleError=(a,b)=>Math.abs(Math.sin((a-b)/2))*2;
    for(let i=0;i<81;i++){
     let steer=7.5*((i%9)-4),lean=6*(Math.floor(i/9)-4),speed=i%61,fuel=i/80;
     const driver={speed,steer,lean,fuel,wiper:true,brake:i%2===0,signal:'hazard',head:true,odometer:7512.4,highBeam:true,night:true};
     t.apply(driver,.089);t.root.updateMatrixWorld(true);const heights=t.contacts().map(x=>x*1000);
     for(let [n,lights] of Object.entries(t.K.lights)){
      let mask=signals[n]??0;signals[n]=mask|(lights[0].emissiveIntensity>0?2:1)
     }
     for(let [k,ratio] of [['SpeedNeedle',speed/60],['FuelNeedle',fuel]]){
      const node=a[k].node,[min,max]=node.userData.range;s.needleError=Math.max(s.needleError,angleError(node.rotation.z,min+(max-min)*ratio))
     }
     for(let j=0;j<6;j++)s.drumError=Math.max(s.drumError,angleError(a['Odo'+j].node.rotation.x,(Math.floor(75124/(10**j))%10)*Math.PI/5));
     s.maxContact=Math.max(s.maxContact,...heights.map(Math.abs));s.rearTilt=Math.max(s.rearTilt,Math.abs(a.WheelRL.node.getWorldPosition(new THREE.Vector3).y-a.WheelRR.node.getWorldPosition(new THREE.Vector3).y));
     s.bladeError=Math.max(s.bladeError,Math.abs(a.BladePivot.node.rotation.z+a.WiperL.node.rotation.z));
     s.grid.push([steer,lean,...heights])
    }
    s.signals=signals;
    const positions=()=>wheels.map(n=>a[n].node.quaternion.clone());
    let start=positions();t.apply({speed:24,steer:19,lean:18},.034);
    s.rotation=positions().map((q,i)=>q.angleTo(start[i]));
    s.lean=a.Swing.node.rotation.z*180/Math.PI;s.steer=a.Steer.node.rotation.y*180/Math.PI;
    s.track=a.WheelRL.node.position.distanceTo(a.WheelRR.node.position);
    s.digits=t.model.getObjectByName('Registration_gyro').userData.display;
    return s;
   },low);
   r.geometry.push(result);console.log('LOD',low,'mm',result.maxContact,'rot',result.rotation,result.signals);
   const n=low?'game':'studio';
   ok(result.maxContact<1.5&&result.rearTilt<1e-6&&Math.abs(result.track-.52)<1e-5,n+' road contact / rear');
   ok(Math.abs(result.lean-18)<1e-5&&Math.abs(result.steer-19)<1e-5,n+' joints');
   ok(result.rotation.every(x=>x>.1)&&result.rotation[1]<result.rotation[2],n+' independent wheel speeds');
   ok(result.needleError<1e-6&&result.drumError<1e-6,n+' needles / odometer');
   ok(result.bladeError<1e-6,n+' wiper compensation');
   ok(result.digits.region==='川崎市'&&result.digits.digits==='8316',n+' number');
   ok(['brake','left','right','turn','speedWarn'].every(k=>result.signals[k]===3)&&result.signals.head===2,n+' flashing lamps');
  }
  await click('#reset');await p.keyboard.press('1');await p.keyboard.press('2');await p.keyboard.press('3');ok((await state()).id==='gyro','keyboard');
  await p.reload();await p.waitForSelector('body[data-ready=true]');ok(!r.errors.length&&!r.external.length,'offline');
 }
 console.log(r.checks.length,'checks',r.shots.length,'views');
 }finally{await b.close();fs.writeFileSync(dest+'gyro.json',JSON.stringify(r,null,2))}
})().catch(e=>{console.error(e.stack);process.exitCode=1})

