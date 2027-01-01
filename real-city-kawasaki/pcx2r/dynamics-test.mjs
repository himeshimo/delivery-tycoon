import assert from 'node:assert/strict'
import {Drive,pcx,profiles} from './dynamics.mjs'
import {followTraffic} from '../native033r/headway.mjs'

const step=(d,v,dt,options)=>d.advance(v,dt,{throttle:false,steer:0,back:false,brake:false,...options})
assert.deepEqual(Object.values(profiles).map(p=>p.maxKmh),[98,140,60])
assert.throws(()=>new Drive(profiles.durvan),TypeError)
assert.throws(()=>new Drive(profiles.gyroCanopy),TypeError)
for(const fps of [5,12,30,60,120]){
 const dt=1/fps,log=[],d=new Drive()
 let v=0,old=0
 for(let i=1;i<=fps*30;i++){
   old=v;v=step(d,v,dt,{throttle:true})
   assert.ok(Math.abs(v-old)<=4.2*dt&&v>=old&&v<=pcx.maxKmh/3.6)
   if(i%fps===0)log.push(+(v*3.6).toFixed(2))
 }
 assert.ok(v*3.6>97.99)
 for(let i=0;i<fps*9;i++)v=step(d,v,dt,{brake:true,grade:-.06})
 assert.equal(v,0)
 for(let i=0;i<fps;i++)v=step(d,v,dt,{steer:1,grade:-.06})
 assert.equal(v,0);assert.ok(Math.abs(d.lean)<1e-5)
 console.log(fps,'Hz km/h',log.slice(0,18).join(','))
}
const lead={lane:0,s:30,v:0,half:2.1},w={face:0,at:{x:0,z:0,y:0},pace:0,grounded:true,velocity:{}}
const fixture={cars:[lead],lanes:[{box:[0,45,100],deck:null}],point:(_,s)=>[0,s],
 ramps:{at:()=>null},terrain:{roadAt:()=>0}}
const limit=followTraffic(fixture,null,[0,30,140]),d=new Drive()
for(let i=0;i<16*60;i++){
 // The lead vehicle waits at a signal for 10 seconds, then moves.
 lead.v=i>=600?4:0;lead.s+=lead.v/60
 w.pace=step(d,w.pace,1/60,{throttle:true})
 w.pace=limit(w,1/60);d.move(w,1/60);w.at.z+=w.velocity.z/60
 assert.ok(lead.s-w.at.z-lead.half>2.7)
 if(i===599){assert.equal(w.pace,0);console.log('stopped gap',lead.s-w.at.z-lead.half)}
}
assert.ok(w.pace>3.5);console.log('following',w.pace)
fixture.lanes[0].deck=19;fixture.overpasses={height:()=>7};lead.s=w.at.z+4;lead.v=0
assert.equal(limit(w,1/60),w.pace)

// Compare actual displacement, heading, throttle and bank at aligned input boundaries.
// Include 5 FPS, irregular frame times and an input replay at 144 FPS.
function replay(cadence){
 const drive=new Drive(),bike={face:.71,grounded:true,velocity:{},pace:0}
 let x=0,z=0,frames=0
 const points=[]
 for(const [seconds,input] of [
   [5,{throttle:true}],[2,{throttle:true,grade:.06,steer:1}],
   [3,{throttle:true,grade:-.06,steer:-1}],[2,{}],[6,{brake:true}],[1,{back:true}]
 ]){
   for(let left=seconds;left>1e-8;){
     const dt=Math.min(left,cadence[frames++%cadence.length]);left-=dt
     bike.pace=step(drive,bike.pace,dt,input)
     drive.move(bike,dt)
     x+=bike.velocity.x*dt;z+=bike.velocity.z*dt
   }
   points.push({x,z,yaw:bike.face,kph:bike.pace*3.6,lean:drive.lean,gas:drive.gas})
 }
 assert.equal(points[4].kph,0)
 assert.ok(points[5].kph<0)
 return points
}
const ref=replay([1/120])
for(const fps of [5,12,15,30,60,120,144,'irregular']){
 const points=replay(fps==='irregular'?[.024,.053,.09,.016,.14,.21]:[1/fps])
 const worst=fn=>Math.max(...points.map((p,i)=>fn(p,ref[i])))
 const error=worst((a,b)=>Math.hypot(a.x-b.x,a.z-b.z))
 const speed=worst((a,b)=>Math.abs(a.kph-b.kph))
 const yaw=worst((a,b)=>Math.abs(a.yaw-b.yaw))
 const bank=worst((a,b)=>Math.abs(a.lean-b.lean))
 const gas=worst((a,b)=>Math.abs(a.gas-b.gas))
 console.log(fps,'max difference',JSON.stringify({metres:error,kmh:speed,yaw,bank,gas}))
 assert.ok(error<.15&&speed<.12&&yaw<.003&&bank<.005&&gas<.001)
}
