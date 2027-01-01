// Run from the source checkout with node durvan1/van-test.mjs. When packaged,
// van-drive.mjs is copied next to dynamics.mjs and profiles.mjs in the app.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const dir=new URL(existsSync(new URL('dynamics.mjs',import.meta.url))?'./':'../pcx2r/',import.meta.url)
const source=readFileSync(new URL('van-drive.mjs',import.meta.url),'utf8').replaceAll("from './","from '"+dir.href)
const {VanDrive,vanSpec,sampleVan,vanBlocked,vanHeadway}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,[a,b,tol].join(' '))
const round=n=>Number(n.toFixed(3))
function fixture(Hz=60){
  const d=new VanDrive(),dt=1/Hz
  const w={pace:0,at:{x:0,y:0,z:0},velocity:{},face:0,grounded:true}
  function run(sec,input={},traffic){
    for(let n=0;n<Math.round(sec*Hz);n++){
      w.pace=d.advance(w.pace,dt,input)
      w.pace=vanHeadway(traffic,w,dt)
      d.move(w,dt)
      w.at.x+=w.velocity.x*dt;w.at.z+=w.velocity.z*dt
      d.speed=w.pace
      assert.ok(Number.isFinite(w.at.x+w.at.z+d.rpm+d.roll+d.dive+w.pace))
    }
    return w.pace
  }
  return {d,w,run}
}

const W={throttle:true},S={back:true},space={brake:true}
assert.equal(vanSpec.maxKmh,140)
{
  const {d,w,run}=fixture()
  assert.equal(d.gear,'D')
  assert.equal(run(.5),0)
  const creep=run(4)
  assert.ok(creep>.9&&creep<1.3)
  assert.ok(!d.setGear('P')&&!d.setGear('R')&&!d.setRunning(false))
  assert.ok(d.setGear('N'))
  assert.ok(run(.5,W)<creep)
  assert.equal(run(1,space),0)
  assert.ok(d.setGear('P'))
  assert.equal(run(1,{throttle:true,grade:.09}),0)
  assert.ok(d.setRunning(false))
  assert.equal(run(2,W),0)
  near(d.rpm,0)
  assert.ok(d.setRunning(true)&&d.setGear('R'))
  near(run(5,W),-vanSpec.reverse)
  assert.ok(!d.setGear('D'))
  assert.equal(run(2,S),0)
  assert.ok(d.setGear('D'))
  run(2,W)
  assert.equal(run(4,S),0)
  assert.equal(d.gear,'D')
  run(.1)
  assert.ok(run(1,S)<0)
  assert.equal(d.gear,'R')
  assert.equal(run(.5),0)
  assert.equal(d.gear,'D')
  assert.ok(!d.setGear('Q'))
  assert.ok(run(2,{grade:.12})>=0)
  assert.ok(run(4,{...W,grade:.08})<fixture().run(4,W))
  near(run(15,{...W,slow:true}),30/3.6)
  assert.ok(run(1,{steer:-1})<30/3.6)
  assert.ok(d.roll<0&&d.steer>0&&w.face>0)
  run(.3,space)
  assert.ok(d.dive>0)
  d.reset()
  assert.ok(!d.wiper&&d.gear==='D'&&d.turn==='off'&&!d.roll&&!d.dive)
}

function trace(hz){
  const {w,d,run}=fixture(hz)
  const v=run(6,W)
  assert.ok(d.dive<0)
  run(3,{...W,steer:.6})
  const t=w.face
  run(3,W)
  run(6,space)
  assert.equal(w.pace,0)
  return [w.at.x,w.at.z,t,v]
}
const ref=trace(120)
for(const hz of [5,15,30,60,90,144])trace(hz).forEach((x,i)=>near(x,ref[i],.25))

const brakes=[]
for(const kmh of [30,60,100,140]){
  const {w,d,run}=fixture(120)
  let tick=0
  while(w.pace*3.6<kmh-1e-6&&tick<6000){run(1/120,W);tick++}
  near(w.pace*3.6,kmh,.12)
  const z=w.at.z,ratio=d.ratio
  assert.ok(w.pace<=vanSpec.maxKmh/3.6)
  assert.equal(run(10,space),0)
  const stop=w.at.z-z
  assert.ok(stop>(brakes.at(-1)?.stop??0))
  brakes.push({kmh,time:round(tick/120),distance:round(z),ratio,stop:round(stop)})
}
assert.equal(brakes.at(-1).ratio,4)
{
  const {w}=fixture()
  const planar=sampleVan(w,(x,z)=>.04*x+.08*z)
  assert.ok(planar.valid)
  near(planar.grade,Math.atan(.08))
  near(planar.bank,-Math.atan(.04))
  near(planar.y,0)
  planar.residual.forEach(x=>near(x,0))
  assert.ok(planar.heights[0]>planar.heights[1]&&planar.front>planar.rear)
  w.face=Math.PI/2
  near(sampleVan(w,(x,z)=>.04*x+.08*z).grade,Math.atan(.04))
  assert.ok(!sampleVan(w,()=>7).valid)
  assert.ok(!sampleVan(w,()=>NaN).valid)
  assert.ok(sampleVan(w,(x,z)=>x*z*.04).residual.some(x=>x>.02))
  w.grounded=false
  assert.ok(!sampleVan(w,()=>0).valid)
}

{
  const {w}=fixture()
  w.body={set(x,y,z){Object.assign(this,{x,y,z})}}
  w.solid={floor:()=>-Infinity,push:()=>0}
  w.ground=(x,z)=>z*.12
  w.scooter={contact:{grade:Math.atan(.12),bank:0}}
  assert.ok(!vanBlocked(w,0,-.1))
  w.scooter.contact.grade=0
  w.ground=(x,z)=>z>1.2&&x>0?.15:0
  assert.ok(vanBlocked(w,0,-.1))
  w.ground=()=>0
  w.solid.ceiling=()=>1.8
  assert.ok(vanBlocked(w,0,-.1))
  w.solid.ceiling=()=>2
  assert.ok(!vanBlocked(w,0,-.1))
  w.solid.push=(b,r)=>{if(b.x+r>.72&&b.z+r>1.6){b.z-=.05;return .05}return 0}
  assert.ok(vanBlocked(w,0,-.1))
  w.pace=-1
  assert.ok(!vanBlocked(w,0,.1))
}

{
  const {w,run}=fixture(30)
  const traffic={lanes:[{box:[0,0,100]}],cars:[{lane:0,s:32,v:0,half:2}],point:(car,s)=>[0,s],terrain:{roadAt:()=>0}}
  w.pace=16
  assert.ok(vanHeadway(traffic,w,.05)<16)
  traffic.terrain.roadAt=()=>6
  assert.equal(vanHeadway(traffic,w,.05),16)
  traffic.terrain.roadAt=()=>0
  traffic.rcDeck=()=>0
  traffic.overpasses={height:()=>5}
  assert.equal(vanHeadway(traffic,w,.05),16)
  traffic.rcDeck=()=>null
  assert.ok(vanHeadway(traffic,w,.05)<16)
  traffic.point=(car,s)=>[0,64-s]
  assert.equal(vanHeadway(traffic,w,.05),16)
  traffic.point=(car,s)=>[0,s]
  run(12,W,traffic)
  assert.ok(w.at.z<=32-2-vanSpec.dimensions[0]/2-1.5&&w.at.z>25)
  assert.equal(w.pace,0)
}
console.log('DURVAN AT bench passed: gear interlocks, creep, slopes, speed, stopping, pose, 5–144 Hz, four contacts, kerb, corner, deck and following.')
console.table(brakes)
