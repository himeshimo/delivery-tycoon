import assert from 'node:assert/strict'
import {Drive,pcx} from './dynamics.mjs'
import {followTraffic} from '../native033r/headway.mjs'

const step=(d,v,dt,options)=>d.advance(v,dt,{throttle:false,steer:0,back:false,brake:false,...options})
for(const fps of [12,30,60,120]){
 const dt=1/fps,log=[],d=new Drive()
 let v=0,old=0
 for(let i=1;i<=fps*30;i++){
   old=v;v=step(d,v,dt,{throttle:true})
   assert.ok(Math.abs(v-old)<=4.2*dt&&v>=old&&v<=pcx.maxKmh/3.6)
   if(i%fps===0)log.push(+(v*3.6).toFixed(2))
 }
 assert.ok(v*3.6>104.75)
 for(let i=0;i<fps*9;i++)v=step(d,v,dt,{brake:true,grade:-.06})
 assert.equal(v,0)
 for(let i=0;i<fps;i++)v=step(d,v,dt,{steer:1,grade:-.06})
 assert.equal(v,0);assert.ok(Math.abs(d.lean)<1e-5)
 console.log(fps,'Hz km/h',log.slice(0,18).join(','))
}
const lead={lane:0,s:30,v:0,half:2.1},w={face:0,at:{x:0,z:0,y:0},pace:0}
const fixture={cars:[lead],lanes:[{box:[0,45,100],deck:null}],point:(_,s)=>[0,s],
 ramps:{at:()=>null},terrain:{roadAt:()=>0}}
const limit=followTraffic(fixture,null,[0,30,140]),d=new Drive()
for(let i=0;i<16*60;i++){
 // The lead vehicle waits at a signal for 10 seconds, then moves.
 lead.v=i>=600?4:0;lead.s+=lead.v/60
 w.pace=step(d,w.pace,1/60,{throttle:true})
 w.pace=limit(w,1/60);w.at.z+=w.pace/60
 assert.ok(lead.s-w.at.z-lead.half>2.7)
 if(i===599){assert.equal(w.pace,0);console.log('stopped gap',lead.s-w.at.z-lead.half)}
}
assert.ok(w.pace>3.5);console.log('following',w.pace)
fixture.lanes[0].deck=19;fixture.overpasses={height:()=>7};lead.s=w.at.z+4;lead.v=0
assert.equal(limit(w,1/60),w.pace)
