// Isolated following tests. No Nambu assets, browser or graphics API required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const src=readFileSync(new URL('./traffic-follow.js',import.meta.url))
const {frontLimit}=await import('data:text/javascript;base64,'+src.toString('base64'))
const lead={half:2.1,v:7,s:23,x:0,way:1}
const lane={deck:19,cars:[lead]}
const cars={
  lanes:[lane],
  overpasses:{height:(_,x,z)=>z>600?null:29+.04*z},
  point:(car,s)=>[car.x,car.s+(s-car.s)*car.way]
}
const brake=frontLimit(cars,{id:19})
const body={at:{x:0,y:29,z:0},pace:16,face:0}
assert.equal(frontLimit(cars,null),null)
for(const dt of [1/120,1/60,1/24,.1]){
  Object.assign(body.at,{x:0,y:29,z:0})
  body.pace=16
  Object.assign(lead,{x:0,v:7,s:23,way:1})
  let min=Infinity,stop,atRest,after
  for(let i=0;i<Math.round(24/dt);i++){
    const t=i*dt
    if(t>5&&t<17)lead.v=Math.max(0,lead.v-6*dt)
    if(t>=17)lead.v=Math.min(10,lead.v+1.7*dt)
    body.pace=Math.min(60/3.6,body.pace+2.8*dt)
    body.pace=brake(body,dt)
    body.at.z+=body.pace*dt
    body.at.y=29+.04*body.at.z
    const gap=lead.s-body.at.z-lead.half-1.15
    min=Math.min(min,gap)
    assert.ok(gap>=1.45-1e-6)
    lead.s+=lead.v*dt
    if(t>=16&&stop===undefined){stop=body.pace;atRest=body.at.z}
    if(t>=23&&after===undefined)after=body.at.z
  }
  assert.equal(stop,0)
  assert.ok(after-atRest>15)
  console.log('dt',dt,'minimum gap',min,'speed at stop',stop,'restart travel',after-atRest)
}
Object.assign(body.at,{x:0,y:29,z:0})
Object.assign(lead,{x:0,s:9,way:1,v:0})
body.pace=16
assert.ok(brake(body,.04)<16)
for(const attrs of [{way:-1},{x:3.7},{s:-9},{gone:true}]){
  Object.assign(lead,{x:0,s:9,way:1,gone:false},attrs)
  assert.equal(brake(body,.04),16)
}
lead.gone=false
body.at.y=21.75
assert.equal(brake(body,.04),16)
body.at.y=29
body.pace=-1
assert.equal(brake(body,.04),-1)
body.pace=16
lane.cars=[]
assert.equal(brake(body,.04),16)
console.log('PASS opposing, adjacent, behind, removed, different height, reverse, clear')
