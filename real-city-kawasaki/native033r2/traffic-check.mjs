// Inspect the integrated junction and the native vehicle curves, without launching a browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {installGrade,loadField} from '../native033/road-field.mjs'
import * as paint from '../native033/bridge-deck.mjs'

const old=resolve('work/native033r/fused/app')
const app=resolve(process.argv[2] || 'work/native033r2/fused','app')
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

// Keep native signal phases, target speed, lane occupancy, yielding and motion.
// Only the next-lane choice is deterministic. Each path gets an isolated car.
const {junction}=await import(asUrl(file('nobo-route.mjs')))
junction(cars,t.rcNobo)
const seki={nw:[413,414,415],se:[405,1253,448,415],e:[478,415],w:[562,479,415]}
const tama={
 nw:[173,174,1938,1930],se:[1918,1917,1916,1954,1931],
 ne:[1936,1937,1959,1934,1935,1931],sw:[1956,1957,1941,1930]
}
const tamaEnd={
 nw:[1930,1938,174,173],se:[1931,1954,1916,1917,1918],
 ne:[1930,1955,1932,1933],sw:[1931,1939,1940,1958]
}
// Two OD pairs normally take a shorter graph branch outside the test junction.
assert.deepEqual(cars.rcPath(405,478),[405,1253,1271,478])
assert.deepEqual(cars.rcPath(478,405),[478,1271,1253,405])
const tests=[]
function drive(place,key,nodes,phase){
  const via=place==='seki'&&(key==='se-e'||key==='e-se')
  const route=via?cars.rcPath(nodes[0],415).concat(cars.rcPath(415,nodes.at(-1)).slice(1)):
    cars.rcPath(nodes[0],nodes.at(-1))
  assert.deepEqual(route,nodes)
  const legs=nodes.slice(1).map((v,i)=>lane(nodes[i],v))
  const ids=legs.map(l=>cars.lanes.indexOf(l))
  const car={s:0,v:4,pace:1,half:2,lane:ids[0],next:ids[1],stuck:0}
  cars.cars=[car]
  cars.live=new Set(ids)
  cars.clock=phase
  for(const [i,l] of legs.entries()){
    assert(l&&!l.dead&&l.gates.length===0,key+' blocked '+nodes[i])
    if(i+1<legs.length) assert(cars.rcAllow(nodes[i-1],l,legs[i+1]))
    l.cars=[]
    cars.nodes[l.from].holder=null
    cars.nodes[l.to].holder=null
  }
  legs[0].cars.push(car)
  let pos=0
  cars.choose=driver=>{
    pos++
    assert.equal(driver.lane,ids[pos])
    driver.next=ids[pos+1]??-1
  }
  let stopped=0,ticks=0,miss=0,peak=0,prev
  while(ticks<7200&&!car.gone){
    ticks++
    cars.clock+=1/30
    car.was=car.lane
    cars.step(1/30)
    if(car.gone) break
    // Native Cars.update retains the previous lane for arc interpolation
    // in its rendering pass, which is not run by this Node harness.
    if(car.was!==car.lane) car.prev=cars.lanes[car.was]
    const [x,z]=cars.point(car,car.s)
    if(prev)peak=Math.max(peak,Math.hypot(x-prev[0],z-prev[1]))
    prev=[x,z]
    if(car.v<.05)stopped++
    const l=cars.lanes[car.lane],id=cars.rcDeck?cars.rcDeck(l,x,z):l.deck
    const height=(id!==null?bridge.height(id,x,z):null)??terrain.roadAt(x,z)
    if(!Number.isFinite(height))miss++
  }
  const reached=!!car.gone&&pos===ids.length-1&&car.s>=legs.at(-1).length-.05
  tests.push({place,key,phase,ticks,stopped,reached,via,miss,peak:+peak.toFixed(3)})
}
for(const [place,arms] of Object.entries({seki,tama})){
  for(const [a,head] of Object.entries(arms))for(const b of Object.keys(arms)){
    if(a===b)continue
    const tail=place==='tama'?tamaEnd[b]:[...arms[b]].reverse()
    const nodes=head.concat(tail.slice(head.at(-1)===tail[0]?1:0))
    for(const phase of [0,45])drive(place,a+'-'+b,nodes,phase)
  }
  const group=tests.filter(t=>t.place===place)
  console.log(place,{runs:group.length,reached:group.filter(t=>t.reached).length,
    waits:group.filter(t=>t.stopped).length,ticks:group.reduce((n,t)=>n+t.ticks,0),
    peak:Math.max(...group.map(t=>t.peak)),maxSeconds:Math.max(...group.map(t=>t.ticks))/30})
}
const issues=tests.filter(t=>!t.reached||t.miss||t.peak>1)
console.log(issues)
assert.equal(issues.length,0)
assert.equal(tests.length,48)
