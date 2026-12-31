// Physical free driving with automated heading input. No position correction
// after release from the start pose. This does not measure FPS or driver skill.
'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true}),errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  for(const i of [2,1,0]){
   const trial=await p.evaluate(i=>{
    Routes18.choose(i);mode12(true);beginTour(0,false);leaveTour();
    Mobility17.stop();keys.clear();Mobility17.key('KeyW',true);
    let n=0,peak=0,moving=0,stuck=null,d=0,start=[S.x,S.z];
    for(let s=6;s<pathLength+6;s+=6){
     const at=Math.min(s,pathLength);
     const [x,z]=sampleRoute(at),[a,b]=sampleRoute(at-3),[c,e]=sampleRoute(at+3);
     const angle=Math.atan2(e-b,c-a);
     const lane=i?Routes18.offset(at):1.54*clamp((at-151)/9,0,1)*clamp((24580-at)/10,0,1);
     const X=x+sin(angle)*lane,Z=z-cos(angle)*lane;
     let j=0;
     while(hypot(S.x-X,S.z-Z)>1.35&&j++<90){
      const ox=S.x,oz=S.z;
      S.yaw=atan2(Z-S.z,X-S.x);
      Mobility17.move(.06);
      d+=hypot(S.x-ox,S.z-oz);n++;if(S.v>1)moving++;
      peak=max(peak,abs(Mobility17.eyeOffset()))
     }
     if(j>=90){stuck={at,x:S.x,z:S.z,X,Z,h:roadElevation(S.x,S.z)};break}
    }
    Mobility17.key('KeyW',false);Mobility17.stop();
    return {i,start,end:[S.x,S.z],n,moving,d,peak,stuck,arrived:Air18.near(),cab:S.cab,drive:S.drive}
   },i);
   console.log(JSON.stringify(trial));
   if(!trial.arrived||trial.stuck||!trial.cab||trial.drive)process.exitCode=1;
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
