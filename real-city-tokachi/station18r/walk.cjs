// Edge, file://, real key/mouse input. Only the two starting positions are posed.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=process.argv[2];
 if(dir)fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const result={browser:b.version(),offline:true,routes:[],issues:[]};
 try{
 const p=await b.newPage({offline:true,viewport:{width:1120,height:630}});
 p.on('pageerror',e=>{console.error(e);result.issues.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')result.issues.push(m.text().slice(0,160))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))result.issues.push(r.url())});
 const wait=(fn,arg,t=60000)=>p.waitForFunction(fn,arg,{timeout:t});
 await p.goto(pathToFileURL(path.resolve(process.env.OUT||'REAL-CITY-TOKACHI-0.1.9-R.html')).href,{timeout:90000});
 await wait(()=>window.ready,null,120000);
 await p.evaluate(()=>{
   hideUI(true,false);
   window.sample18=()=>[...StationWalk18R.uv(S.x,S.z),S.h,S.v,S.yaw-.553889,S.pitch].map(v=>Number(v.toFixed(4)));
   window.watch18={};
   const loop=()=>{
     const q=watch18;
     if(q.frames!==undefined){
       const [u,v,h]=sample18();
       q.maxRise=Math.max(q.maxRise,Math.abs(q.h-h));
       q.h=h;q.max=Math.max(q.max,h);q.min=Math.min(q.min,h);q.frames++;
       if([...Hall16.turnstiles.lanes.values()].some(l=>l.open&&l.turn>.9))q.open=true;
       if(q.frames%10===0)q.phases.add(Math.round(Lift18R.phase*50)),q.belts.add(Math.round(Lift18R.belt*50));
     }
     requestAnimationFrame(loop)
   };loop()
 });
 const snap=async(name)=>{if(dir)await p.screenshot({path:path.join(dir,name+'.jpg'),quality:93})};
 const pos=()=>p.evaluate(()=>sample18());
 const watch=()=>p.evaluate(()=>{window.watch18={h:S.h,min:S.h,max:S.h,frames:0,maxRise:0,open:false,phases:new Set(),belts:new Set()}});
 const read=()=>p.evaluate(()=>({...watch18,phases:watch18.phases.size,belts:watch18.belts.size}));
 const look=async(a,e=0)=>{
   const q=await pos();
   let dx=Math.round(Math.atan2(Math.sin(a-q[4]),Math.cos(a-q[4]))/.004),dy=Math.round((q[5]-e)/.003);
   await p.mouse.move(560-dx/2,315-dy/2);
   await p.mouse.down({button:'right'});await p.mouse.move(560+dx/2,315+dy/2,{steps:4});await p.mouse.up({button:'right'});
 };
 async function walk(axis,target,fast=false,pitch=0){
   let current=(await pos())[axis],distance=target-current;
   if(Math.abs(distance)<.07)return;
   let sign=Math.sign(distance);
   const angle=axis?sign*Math.PI/2:sign<0?Math.PI:0;
   await look(angle,pitch);
   const move=async(shift,runTo)=>{
     if(shift)await p.keyboard.down('Shift');
     await p.keyboard.down('w');
     try{
       await wait(([axis,target,sign])=>sign*(sample18()[axis]-target)>=0,[axis,runTo,sign],Math.floor(4800+Math.abs(distance)*1200));
     }catch(e){console.log('walk stalled',axis,target,await pos());await snap('blocked');throw e}
     finally{await p.keyboard.up('w');if(shift)await p.keyboard.up('Shift')}
     await wait(()=>Math.abs(S.v)<.01,null,5000);
   };
   if(fast&&Math.abs(distance)>6)await move(true,target-sign*2.1);
   await move(false,target-sign*.167);
   let after=await pos();
   // A late browser key-up can carry the walker beyond a waypoint. Re-aim
   // and walk back by ordinary input. Never write a corrected position.
   for(let retry=0;retry<3&&Math.abs(after[axis]-target)>=.24;retry++){
     distance=target-after[axis];
     console.log('re-approach',axis,target,after[axis]);
     sign=Math.sign(distance);
     await look(axis?sign*Math.PI/2:sign<0?Math.PI:0,pitch);
     await move(false,target-sign*.167);
     after=await pos();
   }
   assert.ok(Math.abs(after[axis]-target)<.24,JSON.stringify({axis,target,after}));
 }
 async function run(south){
   const gate=south?'south':'north',v=south?24.3:10.1,u=south?74.4:0;
   const route={gate,tracks:south?'3+4':'1+2'};
   const check=async label=>{
     route[label]={at:await pos(),...await read()};console.log(gate,label,route[label].at,'open',route[label].open);
     await snap(gate+'-'+label);
   };
   await p.evaluate(([u,v])=>{
     const [x,z]=StationWalk18R.point(u,v);
     Object.assign(S,{x,z,h:1.8,yaw:.553889+(v<0?1:-1)*Math.PI/2,pitch:0,air:false,cab:false,look:0,v:0,drive:false});
     Mobility17.stop();keys.clear();refresh(true);
   },[u,south?37.5:-3]);
   await watch();await check('outside');
   await walk(1,18.22,true);await walk(0,37.2,true);
   await look((south?1:-1)*Math.PI/2);await check('hall');
   await watch();await walk(1,v);await look(Math.PI,.18);await check('paid');
   assert.ok(route.paid.open);
   await watch();await walk(0,25.22,false,.19);await check('landing');
   assert.ok(Math.abs(route.landing.at[2]-6.41)<.13);
   await walk(0,14.48,false,.16);await look(Math.PI);await check('platform');
   assert.ok(Math.abs(route.platform.at[2]-11.01)<.05);assert.ok(route.platform.maxRise<.3);
   await watch();await walk(0,25.22,false,-.43);await check('return');
   await walk(0,37.2,false,-.35);await check('bottom');
   assert.ok(Math.abs(route.bottom.at[2]-1.793)<.04);
   assert.ok(route.bottom.maxRise<.3);
   if(!south){
     for(const up of [true,false]){
       const lane=v+(up?-1:1)*.765;
       await walk(1,lane);
       await look(up?0:Math.PI,up?.08:-.31);
       const name=up?'up':'down';
       await snap(name+'-entry');
       await p.keyboard.down('w');
       await wait(up=>up?sample18()[0]>41.15:sample18()[0]<58.96,up,12000);
       await p.keyboard.up('w');
       await wait(()=>Math.abs(S.v)<.01,null,3000);
       await watch();
       await wait(up=>up?S.h>=6.17:S.h<6.55,up,50000);
       await check(name+'Mid');
       await wait(up=>up?sample18()[0]>=60:sample18()[0]<=40.1,up,50000);
       await p.waitForTimeout(560);
       await check(name);
       assert.ok(Math.abs(route[name].at[2]-(up?11.01:1.793))<.05);
       assert.equal(route[name].at[3],0);assert.ok(route[name].phases>15&&route[name].belts>15);
       if(up)await walk(0,61);else await walk(0,37.2);
     }
   }
   await watch();await walk(1,18.22);await check('outGate');assert.ok(route.outGate.open);
   await walk(0,u,true);await walk(1,south?37.5:-3,true);await check('exit');
   result.routes.push(route);
 }
 if(!process.argv.includes('--south'))await run(false);
 if(!process.argv.includes('--north'))await run(true);
 await p.keyboard.press('g');await p.keyboard.press('w');await wait(()=>Hall16.status.stage==='done');
 await p.click('#continueWalk');await wait(()=>!Hall16.active);
 const start=await pos();await walk(0,31.5);assert.ok((await pos())[2]>3.1);
 result.guided={start,end:await pos()};
 result.gl=await p.evaluate(()=>renderer.getContext().getError());assert.equal(result.gl,0);
 assert.deepEqual(result.issues,[]);
 if(dir)fs.writeFileSync(path.join(dir,'walk.json'),JSON.stringify(result,null,2)+'\n');
 console.log('ok',result.browser,result.guided);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
