import assert from 'node:assert/strict'
import {followTraffic,rearRoom} from './headway.mjs'
for (const dt of [1/60,1/24,.1,.25]){
 const rider={at:{x:0,z:-35,y:3},pace:13,face:0}
 const car={s:0,v:0,lane:0,half:2.8}
 const traffic={lanes:[{box:[0,0,60],deck:null}],cars:[car],point:(_,s)=>[0,s],
   ramps:{at:()=>null},terrain:{roadAt:()=>3}}
 const limit=followTraffic(traffic,()=>rider.pace,[0,0,90])
 let gap=Infinity
 for(let i=0;i<Math.ceil(14/dt);i++){
   if(i*dt>=8)car.v=Math.min(8,car.v+dt*2)
   rider.pace=Math.min(13,rider.pace+dt*2.8)
   rider.pace=limit(rider,dt)
   rider.at.z+=rider.pace*dt
   gap=Math.min(gap,car.s-rider.at.z-car.half-1.15)
   if(i*dt>7&&i*dt<8)assert(rider.pace<.1)
   car.s+=car.v*dt
 }
 assert(gap>1.59&&rider.pace>6)
 rider.pace=10
 car.s=rider.at.z+6
 car.v=0
 assert(limit(rider,dt)<10)
 for(const point of [(_,s)=>[0,2*car.s-s],(_,s)=>[2.7,s]]){
   traffic.point=point
   assert.equal(limit(rider,dt),10)
 }
 traffic.point=(_,s)=>[0,s]
 traffic.terrain.roadAt=()=>12
 assert.equal(limit(rider,dt),10)
 assert.equal(followTraffic(traffic,()=>4,[300,300,90])(rider,dt),4)
 console.log(dt,gap)
}

const zone=[0,0,90],scooter={riding:true,at:{x:0,y:0,z:0},face:0}
const lane={deck:null,box:[0,0,70]}
const map={point:(_,s)=>[0,s],terrain:{roadAt:()=>0},ramps:{at:()=>null}}
const rear=rearRoom(map,scooter,zone)
assert.equal(rear({s:-8,half:2},lane),3.6)
assert.equal(rear({s:3,half:2},lane),Infinity)
assert.equal(rearRoom(map,{...scooter,riding:false},zone),null)
assert.equal(rearRoom(map,scooter,[0,99,90]),null)
map.terrain.roadAt=()=>6
assert.equal(rear({s:-8,half:2},lane),Infinity)
