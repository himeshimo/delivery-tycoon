// Inspect the integrated junction and the native vehicle curves, without launching a browser.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {installGrade,loadField} from '../native033/road-field.mjs'
import * as paint from '../native033/bridge-deck.mjs'

const old=resolve('work/native033r/fused/app')
const app=resolve(process.argv[2] || 'work/native033r2/nobo/sample','app')
const file=(s,p=app)=>readFileSync(resolve(p,s),'utf8').replaceAll('\r','')
const data=(s,p=app)=>JSON.parse(file('data/'+s+'.json',p))
const asUrl=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const bytes=(f,zip)=>{
  let v=readFileSync(resolve(app,'data',f+'.bin'))
  if(zip)v=gunzipSync(v)
  return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)
}
const THREE=await import(asUrl(file('../vendor/three.module.js',old)))
const {Terrain}=await import(asUrl(file('terrain.js',old).replace(/\.\/curve\.js[^"]+/,asUrl(file('curve.js',old)))))
const terrain=new Terrain(data('terrain'),bytes('terrain',true))
installGrade(terrain,bytes('grades'),bytes('network',true))
for(const _ of loadField(terrain,{road:new THREE.MeshBasicMaterial(),walk:new THREE.MeshBasicMaterial()},THREE,[])){}
const t=data('traffic'),b=data('overpasses')
terrain.rcStops=t.rcStops
const orig=data('overpasses',old)
assert.deepEqual(b.gates,orig.gates)
for(const [id,ch] of b.chains.entries())if(id!==19)assert.deepEqual(orig.chains[id],ch)
const src=file('scenery.js',old)
const builder=src.slice(src.indexOf('export class Builder'),src.indexOf('const HOUSE_WALLS')).replace('export class','class')
const MATERIALS={plain:new THREE.MeshStandardMaterial()}
const Builder=new Function('THREE','MATERIALS','const color=new THREE.Color(),BOX=new THREE.BoxGeometry(1,1,1).toNonIndexed();'+builder+';return Builder')(THREE,MATERIALS)
const {Rows}=await import(asUrl(file('piers.js',old)))
const ctx={THREE,MATERIALS,Rows,Builder,DEEP:1.7,surface:()=>new THREE.MeshStandardMaterial(),...paint}
function use(name,ctor,scope){
  return Function(...Object.keys(scope),file(name).replace(/^import [^\n]+\n/gm,'').replace('export class','class')+';return '+ctor)(...Object.values(scope))
}
const Overpasses=use('overpasses.js','Overpasses',ctx)
const world=new THREE.Group()
const bridge=new Overpasses(world,b,{terrain,water:{at:()=>false},clear:{hit:()=>false},land:{hasRoad:()=>false}})
const stub=class {}
const Cars=use('cars.js','Cars',{THREE,Rows:stub,NamePlates:stub,SignalLamps:class{materials=[]}})
const cars=new Cars(world,t,{list:[]},null,()=>false,terrain,bridge,{at:()=>null})
const lane=(a,b)=>cars.lanes.find(l=>l.from===a&&l.to===b)
// Force one vehicle along each route through the original motion integrator.
// Other vehicles and the railway are isolated. Signals use the native phase
// table; an additional test below holds each approach red and then green.
const saveChoose=cars.choose
const index=l=>cars.lanes.indexOf(l)
function drive(legs){
  const ids=legs.map(index)
  const car={s:0,v:4,pace:1,half:2,lane:ids[0],next:ids[1],stuck:0}
  cars.cars=[car]
  cars.live=new Set(ids)
  cars.clock=0
  for(const l of legs){
    l.cars=[]
    cars.nodes[l.from].holder=null
    cars.nodes[l.to].holder=null
  }
  legs[0].cars.push(car)
  let position=0
  cars.choose=driver=>{
    position++
    driver.next=ids[position+1]??-1
    assert.equal(driver.lane,ids[position])
  }
  for(let tick=0;tick<5400&&!car.gone;tick++){
    cars.clock+=1/30
    cars.step(1/30)
  }
  cars.choose=saveChoose
  assert.equal(position,ids.length-1,'Movement stopped at '+legs[position].from)
  assert.ok(car.gone)
}
function testLights(){
  const state=cars.state
  const hold=[]
  for(const [incoming,stop] of [
      [[92,93],[93,91]],[[18,64],[64,65]],[[40,41],[41,89]],[[59,99],[99,65]]]){
    const prev=lane(...incoming),leg=lane(...stop)
    const car={s:0,v:3,pace:1,half:1.9,lane:index(prev),next:index(leg),stuck:0}
    cars.clock=0
    cars.cars=[car]
    cars.live=new Set([index(prev),index(leg)])
    prev.cars=[car]
    leg.cars=[]
    cars.choose=d=>{d.next=-1}
    cars.state=(s,g)=>s===6?2:0
    for(let t=0;t<900;t++){cars.clock+=1/30;cars.step(1/30)}
    const rest=leg.line_+(car.lane===index(prev)?prev.length:0)-car.half-car.s
    hold.push([leg.from,leg.to,+rest.toFixed(3)])
    assert.ok(!car.gone&&car.v<.01&&rest>-.15&&rest<1,JSON.stringify(hold))
    cars.state=()=>0
    for(let t=0;t<450&&!car.gone;t++){cars.clock+=1/30;cars.step(1/30)}
    assert.ok(car.gone)
  }
  cars.state=state
  cars.choose=saveChoose
  return hold
}

const {junction}=await import(asUrl(file('nobo-route.mjs')))
junction(cars,t.rcNobo)
const tip=t.rcNobo.tip
const out=resolve('work/native033r2/nobo')
mkdirSync(out,{recursive:true})
const tests=[]
function run(nodes,min=0,max=Infinity,step=.35){
  const legs=nodes.slice(1).map((b,i)=>lane(nodes[i],b))
  drive(legs)
  const path=cars.rcPath(nodes[0],nodes.at(-1))
  assert.ok(path)
  const samples=[]
  let total=0,holes=0,maxGrade=0,lastY=null,px,pz,tyreMiss=0,tyres=0,maxInset=0,maxFallback=0
  for(const [i,l] of legs.entries()){
    assert.ok(l && !l.dead,'Unavailable '+nodes[i]+' → '+nodes[i+1])
    const next=legs[i+1],prev=legs[i-1]
    if(next)assert.ok(cars.rcAllow(nodes[i-1],l,next),nodes)
    const car={lane:cars.lanes.indexOf(l),next:next?cars.lanes.indexOf(next):-1,prev}
    for(let s=0;s<l.length;s+=step){
      if(total+s<min||total+s>max)continue
      const [x,z]=cars.point(car,s)
      const floor=cars.rcDeck?cars.rcDeck(l,x,z):l.deck
      const y=floor===null?terrain.roadAt(x,z):bridge.height(floor,x,z)
      if(y==null) {holes++;if(holes<3)console.log('hole',nodes[0],l.from,l.to,s,x,z)}
      const distance=Math.hypot(x-px,z-pz)
      if(y!=null&&lastY!=null&&distance>.05)maxGrade=Math.max(maxGrade,Math.abs(y-lastY)/distance)
      lastY=y;px=x;pz=z
      // Place a compact 1.5 m track, 2.4 m wheelbase vehicle on the tested
      // centreline. Count any point without a mesh before terrain fallback.
      if(total+s>min+1.5 && total+s<max-1.5 && (next||s<l.length-1.5)){
        const [x0,z0]=cars.point(car,s-.18),[x1,z1]=cars.point(car,s+.18)
        const length=Math.hypot(x1-x0,z1-z0)
        const dx=(x1-x0)/length,dz=(z1-z0)/length
        for(const a of [-1.2,1.2])for(const r of [-.75,.75]){
          const xx=x+a*dx+r*dz,zz=z+a*dz-r*dx
          const id=cars.rcDeck?cars.rcDeck(l,xx,zz):l.deck
          const h=id===null?terrain.roadAt(xx,zz):bridge.height(id,xx,zz)
          if(h==null){
            tyreMiss++
            if(id===null){
              let lo=0,hi=1,edge
              for(let j=0;j<20;j++){
                const f=(lo+hi)/2,level=terrain.roadAt(xx+(x-xx)*f,zz+(z-zz)*f)
                if(level==null)lo=f
                else{hi=f;edge=level}
              }
              if(edge!=null){
                maxInset=Math.max(maxInset,hi*Math.hypot(x-xx,z-zz))
                maxFallback=Math.max(maxFallback,Math.abs(edge-terrain.at(xx,zz)+.6))
              }
            }
          }
          tyres++
        }
      }
      samples.push([+x.toFixed(4),+z.toFixed(4)])
    }
    total+=l.length
  }
  tests.push({route:nodes.join('/'),samples:samples.length,holes,tyres,tyreMiss,maxInset,maxFallback,grade:+(maxGrade*100).toFixed(2)})
  return samples
}
const paths={
  bridge:run([1958,94,88,tip,17,63],226,365),
  nobo:run([tip,17,63,18,64,65,103],31,154),
  side:run([15,16,17,63,18],5,122),
  reverse:run([94,88,tip,17,16,15],16,135)
}
writeFileSync(resolve(out,'paths.json'),JSON.stringify(paths))

for(const [incoming,outgoing] of [
 [[98,92,93,91],[[33,72,87,tip,88],[90,89,41],[65,99]]],
 [[tip,17,63,18,64,65],[[103],[91,90,89,41],[99]]],
 [[41,89,90,91],[[33,72,87],[65,99],[65,103]]],
 [[99,65],[[91,33,72,87],[91,90,89,41],[103]]],
 [[tip,17],[[16,15],[16,19],[16,49]]],
 [[42,49,16],[[17,63]]],
 [[32,33],[[72,87,tip,88]]],
 [[91,33],[[32]]],
 [[19,16],[[17,63]]],
 [[17,63,18],[[19,20]]],
 [[91,33,72],[[29,34]]]
])for(const dest of outgoing)run([...incoming,...dest])
console.log(tests.length,tests.filter(t=>t.holes>0||t.tyreMiss>0))
console.log('Samples',tests.reduce((a,b)=>a+b.samples,0),'Tyres',tests.reduce((a,b)=>a+b.tyres,0))
const hold=testLights()
console.log(hold)
assert.equal(lane(17,tip),undefined)
assert.equal(lane(63,17),undefined)
assert.equal(lane(19,18),undefined)
assert.equal(lane(29,72),undefined)
assert.deepEqual(cars.rcPath(87,88),[87,tip,88])
assert.deepEqual(cars.rcPath(88,17),[88,tip,17])
assert.equal(cars.rcAllow(null,lane(87,tip),lane(tip,17)),false)
assert.equal(cars.rcAllow(64,lane(65,91),lane(91,33)),false)
assert.equal(cars.rcAllow(93,lane(91,65),lane(65,103)),false)
for(const [time,access] of [[25199,true],[25200,false],[32399,false],[32400,true]]){
  assert.equal(cars.rcAllow(91,lane(33,72),lane(72,29),time),access)
  assert.equal(cars.rcPath(72,29,time)?.length===2,access)
}
const deck=bridge.chains[19], [x,y,z]=deck.pts.at(-1), [x0,_,z0]=deck.pts.at(-2)
const length=Math.hypot(x0-x,z0-z)
let gap=0
for(let r=-4.62;r<=4.62;r+=.11){
  const sx=x+(z-z0)*r/length, sz=z+(x0-x)*r/length
  gap=Math.max(gap,Math.abs(terrain.at(sx,sz)-.6-y))
}
console.log({gap})
const start=tests.length
run([32,33,72,87,tip,88],0,Infinity,.05)
run([91,33,32],0,Infinity,.05)
const dense=tests.splice(start)
console.log('Additional narrow-road test',dense)
writeFileSync(resolve(out,'traffic-check.json'),JSON.stringify({tests,hold,gap,dense}))
assert.ok(gap<.04)
assert.ok(tests.every(t=>t.holes===0))
if(cars.rcDeck){
  assert.ok(tests.every(t=>t.tyreMiss===0))
  assert.ok(dense.every(t=>!t.holes&&t.tyreMiss<=2&&t.maxInset<.021&&t.maxFallback<.001))
}
