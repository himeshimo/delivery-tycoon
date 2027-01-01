// Run inside real-city-tokachi. No remote images or data.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const html=process.argv[2]||process.env.OUT||'REAL-CITY-TOKACHI-0.1.9-R2.html';
const dir=process.argv[3]||process.env.LOGS;
if(!dir)throw Error('Provide an empty evidence directory as the second argument');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
  const results=[],errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network request')});
  await p.goto(pathToFileURL(path.resolve(html)).href+'#place=140&view=d',{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const button=p.locator('#seatAction');
  const state=()=>p.evaluate(()=>({
   x:S.x,z:S.z,h:S.h,yaw:S.yaw,pitch:S.pitch,v:S.v,active:Seats19R2.active,
   cameraY:camera.position.y,...Seats19R2.status()
  }));
  const shot=async name=>p.screenshot({path:path.join(dir,name+'.jpg'),quality:88});
  const down=async()=>{
   await p.waitForFunction(()=>Seats19R2.status().progress===1,null,{timeout:15000})
  };
  const up=async()=>p.waitForFunction(()=>!Seats19R2.active);
  const press=async key=>{
   await p.keyboard.down(key);await p.waitForTimeout(215);await p.keyboard.up(key)
  };
  const run=async(name,tag,eyes,angle,click=false)=>{
   await button.waitFor({state:'visible',timeout:20000});
   assert.match(await button.textContent(),/座る/);
   const start=await state();
   await shot(name+'-stand');
   if(click)await button.click();else await p.keyboard.press('e');
   await down();
   const seat=await state();
   assert(seat.id.startsWith(tag),JSON.stringify(seat));
   assert(Math.abs(seat.offset-(eyes-1.61))<.15,JSON.stringify(seat));
   assert(Math.cos(angle-seat.yaw)>.999);
   assert.equal(seat.v,0);
   assert.equal(seat.pose,'sit');
   assert.match(await button.textContent(),/立ち上がる/);
   await shot(name+'-sit');
   await press('w');
   for(const which of ['left','right']){
    await p.mouse.move(633,370);await p.mouse.down({button:which});
    await p.mouse.move(742,417,{steps:3});await p.mouse.up({button:which})
   }
   const viewed=await state();
   assert.equal(viewed.x,seat.x);assert.equal(viewed.z,seat.z);
   assert(Math.abs(viewed.yaw-seat.yaw)>.32);assert(Math.abs(viewed.pitch-seat.pitch)>.11);
   await press('ArrowLeft');
   assert.notEqual((await state()).yaw,viewed.yaw);
   if(click)await p.keyboard.press('e');else await button.click();
   await up();
   const standing=await state();
   assert(!standing.active&&standing.offset===0&&standing.h===seat.h);
   const gap=Math.hypot(seat.x-standing.x,seat.z-standing.z);
   assert(gap>.63&&gap<1.9);
   const safe=await p.evaluate(()=>{
    if(Air18.inside())return Math.abs(Air18.walk(...Air18.uv(),S.h-1.61)-(S.h-1.61))<.005;
    return Mobility17.canStand(S.x,ground(S.x,S.z)+S.h-1.61,S.z)
   });
   assert(safe);
   await press('w');
   const walked=await state();
   assert(Math.hypot(walked.x-standing.x,walked.z-standing.z)>.04);
   assert(Math.abs(walked.h-standing.h)<.3);
   results.push({name,start,seat,viewed,standing,gap,safe,walked});
   console.log('passed',name,seat.id,seat.offset.toFixed(3),gap.toFixed(3));
  };
  const station=.553889+Math.PI/2,air=Math.atan2(2448,922.5)+Math.PI/2;
  await run('platform','k31:10.1:67',1.3825,station);
  await p.evaluate(()=>selectSpot(141,false));
  await run('apron','obo:1:19:-27.32',1.284,air+Math.PI,true);
  await p.evaluate(()=>{
   const [x,z]=Air18.point(-23.18,-1.66),[X,Z]=Air18.point(-23.18,-3.53);
   pose(x,1.81,z,X,1,Z);refresh(true,true)
  });
  await run('lobby','obo:0:-23.5:',1.27,air);
  await p.evaluate(()=>{
   const [x,z]=Air18.point(18.68,-24.51),[X,Z]=Air18.point(18.68,-25.7);
   pose(x,6.29,z,X,5.54,Z);refresh(true,true)
  });
  await run('lounge','obo:1:19:-25.7',1.284,air,true);
  await p.evaluate(()=>{
   const [x,z]=StationWalk18R.point(71.55,22.94),[X,Z]=StationWalk18R.point(71.55,24.04);
   pose(x,11.01,z,X,10.3,Z);refresh(true,true)
  });
  await run('opposite','k31:24.3:67',1.3825,station+Math.PI);
  await p.evaluate(()=>selectSpot(140,false));
  await button.waitFor({state:'visible'});
  await p.keyboard.press('e');await down();
  await p.keyboard.press('Digit3');await up();
  const final=await state();
  assert(!final.active&&final.offset===0&&final.seats===246&&final.directions===264);
  assert(await button.isHidden());
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dir,'seats.json'),JSON.stringify({results,final,errors},null,2)+'\n');
  console.log('Verified release on jump and seat capacity',final.seats)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
