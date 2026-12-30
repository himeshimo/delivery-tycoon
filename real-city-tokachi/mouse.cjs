const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1360,height:768},offline:true});
  const report={browser:browser.version(),free:[],tour:[],errors:[],network:[]};
  p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())});
  await p.goto(require('url').pathToFileURL(path.resolve(process.env.OUT||'test.html')).href,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:40000});
  const state=()=>p.evaluate(async()=>{
   await new Promise(requestAnimationFrame);
   return {x:S.x,z:S.z,yaw:S.yaw,pitch:S.pitch,h:S.h,look:S.look,tilt:S.tilt,slide:S.slide,forward:S.forward,
    area:S.area,air:S.air,cab:S.cab,run:S.run,drive:S.drive,d:S.s,eye:camera.position.toArray(),
    aim:camera.getWorldDirection(new T.Vector3()).toArray(),focus:focus(),drag:!!drag}
  });
  const stroke=async(button)=>{
   await p.mouse.move(594,339);await p.mouse.down({button});await p.mouse.move(696,386,{steps:5});
   await p.mouse.up({button});let after=await state();assert(!after.drag);
   await p.mouse.move(824,274);if(!after.run)assert.deepEqual(await state(),after);
   return after
  };
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  for(let mode of ['road','cab','air']){
   await p.click('#'+mode);await p.keyboard.press('r');
   let a=await state();assert.equal(a.air,mode==='air');if(!a.air)assert.equal(a.cab,mode==='cab');
   let b=await stroke('left');assert.equal(a.yaw,b.yaw);assert.equal(a.pitch,b.pitch);assert.equal(a.h,b.h);
   assert(dist(a.eye,b.eye)>.5&&dist(a.aim,b.aim)<1e-7);assert(dist(a.focus,b.focus)>.5);
   let c=await stroke('right');assert(dist(c.aim,b.aim)>.1);assert(Math.abs(b.pitch-c.pitch)>.01);
   assert(dist(c.focus,b.focus)<1e-7);assert.deepEqual(await stroke('middle'),c);
   await p.mouse.click(585,334,{button:'right'});assert.deepEqual(await state(),c);
   report.free.push(mode)
  }
  await p.mouse.wheel(0,-110);await p.waitForTimeout(100);assert((await state()).h<147);
  await p.mouse.move(610,350);await p.mouse.down();await p.mouse.move(630,350);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));let lost=await state();assert(!lost.drag);
  await p.mouse.move(770,380);await p.mouse.up();assert.deepEqual(await state(),lost);
  assert(await p.evaluate(()=>!dom.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true}))));
  await p.click('#help');assert((await p.locator('#guide').innerText()).includes('右ドラッグ'));await p.keyboard.press('Escape');
  await p.click('#road');await p.click('#go');
  for(let mode of ['road','cab','air']){
   await p.click('#'+mode);
   let a=await state();assert(a.run&&a.drive);let b=await stroke('left');assert(b.slide>0&&b.forward>0);assert.equal(b.look,0);
   let c=await stroke('right');assert(c.look!==0&&c.tilt!==0&&c.d>a.d&&c.drive&&c.run);
   await p.keyboard.press('Space');let base=await state();assert(!base.run&&!base.look&&!base.tilt&&!base.slide&&!base.forward);
   let v=await stroke('left'),w=await stroke('right');assert(dist(v.eye,base.eye)>.5&&dist(base.aim,w.aim)>.05);
   for(let field of ['d','x','z','yaw','pitch'])assert.equal(base[field],w[field]);
   await p.keyboard.press('Space');report.tour.push(mode)
  }
  await p.click('#exit');assert(!(await state()).drive);
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.network,[]);
  console.log(report);fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/mouse.json',JSON.stringify(report,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
