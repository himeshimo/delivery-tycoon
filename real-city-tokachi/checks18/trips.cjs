// Exercise both route selectors, full itinerary and transition to the pedestrian.
// Deterministic drive simulation. Frame time is measured separately in drive.cjs.
'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true}),issues=[],net=[],trips=[];
  p.on('pageerror',e=>issues.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  for(const i of [1,2]){
   await p.selectOption('#route18',String(i));
   const result=await p.evaluate(()=>{
    mode12(true);beginTour(0,true,false);S.rate=16;
    let n=0,next=0,high=0;
    while(S.run&&n++<4000){
     advanceTokachi17(.09);
     const y=roadElevation(S.x,S.z);
     if(!Number.isFinite(y))throw Error('invalid road height');
     high=Math.max(y,high);
     if(S.s>=next){refresh(false);draw();next+=3000}
    }
    refresh(true,true);draw();AirLink18.hud();
    return {steps:n,high,id:Routes18.active,at:[S.x,S.z],metres:S.s,near:Air18.near(),cab:S.cab,run:S.run}
   });
   console.log(JSON.stringify(result));
   assert(result.id===i&&!result.run&&result.cab&&result.near&&result.metres>25000);
   assert(Math.hypot(result.at[0]-995.5,result.at[1]-20836.6)<.02);
   await p.click('#airAlight');
   assert(await p.evaluate(()=>!S.cab&&!S.drive&&Air18.near()));
   trips.push(result);
  }
  await p.selectOption('#route18','0');
  assert(await p.evaluate(()=>Math.abs(pathLength-24772.16)<.01));
  await p.evaluate(()=>selectSpot(stops.findIndex(s=>s[0]===Air18.stops().at(-1)[0]),false));
  assert.equal(await p.locator('#toKawasaki').count(),0);
  assert(!await p.isVisible('#connectHelp'));
  assert(await p.evaluate(()=>!Air18.canTransfer()&&$('transferScreen').hidden));
  console.log(JSON.stringify({trips,net,issues}));
  assert.deepEqual(net,[]);assert.deepEqual(issues,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
