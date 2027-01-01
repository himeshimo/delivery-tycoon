// Inspect the integrated junction and the native vehicle curves, without launching a browser.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {installGrade,loadField} from '../native033/road-field.mjs'
import * as paint from '../native033/bridge-deck.mjs'

const old=resolve('work/native033/fused/app')
const app=resolve(process.argv[2] || 'work/native033r/fused','app')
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
for(const [id,ch] of b.chains.entries())if(id!==8)assert.deepEqual(orig.chains[id],ch)
assert.equal(b.chains[8].pts.length,b.chains[8].rcScale.length*3)
assert.equal(b.chains[8].solid.length,b.chains[8].rcScale.length-1)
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
const m=bridge.chains[8]
const [x,y,z]=m.pts[0]
const [dx,dz]=[m.pts[1][0]-x,m.pts[1][2]-z]
const yaw=Math.atan2(dx,dz)
let seam=0
for(let k=-4.7;k<=4.7;k+=.05){
  const u=x+k*Math.cos(yaw)-.01*Math.sin(yaw),v=z-k*Math.sin(yaw)-.01*Math.cos(yaw)
  const h=terrain.roadAt(u,v)
  assert.ok(h!==null,'Missing approach at '+k)
  seam=Math.max(seam,Math.abs(h-y))
}
assert.ok(seam<.02,'Seam: '+seam)
const stub=class {}
const Cars=use('cars.js','Cars',{THREE,Rows:stub,NamePlates:stub,SignalLamps:class{materials=[]}})
const cars=new Cars(world,t,{list:[]},null,()=>false,terrain,bridge,{at:()=>null})
const lane=(a,b)=>cars.lanes.find(l=>l.from===a&&l.to===b)
const edges=[414,448,478,479]
for(const [a,b] of [[479,562],[562,479]]){
  const l=lane(a,b)
  assert.equal(l.deck,8)
  assert.equal(l.gates.length,0)
  assert.ok(!l.dead)
  for(let i=0;i<l.length;i+=.25){
    const [x,z]=cars.spot(l,i)
    assert.notEqual(bridge.height(8,x,z),null)
  }
}
let pairs=0,maxChange=0,samples=0,missing=0
for(const a of edges)for(const b of edges)if(a!==b){
  const from=lane(a,415),to=lane(415,b)
  assert(!from.dead&&!to.dead&&!from.gates.length&&!to.gates.length)
  const turn={lane:cars.lanes.indexOf(from),next:cars.lanes.indexOf(to)}
  const r=Math.min(7,from.length*.45,to.length*.45)
  let last=null
  for(let i=0;i<=100;i++){
    const [x,z]=cars.point(turn,from.length-r+r*2*i/100)
    const h=terrain.roadAt(x,z)
    if(h===null){missing++;continue}
    samples++
    if(last!==null)maxChange=Math.max(maxChange,Math.abs(last-h))
    last=h
  }
  pairs++
}
assert.equal(missing,0)
assert.ok(maxChange<.04)
const stops=[]
for(const [i,cs] of terrain.rcStops.entries()){
  const l=lane(cs.from,cs.to)
  assert(l.line_>0&&l.light.signal===57)
  const [x,z]=cars.spot(l,l.line_)
  const [px,pz,yaw]=data('roads').zebras.slice(-4)[i]
  const dist=(x-px/10)*Math.sin(yaw/1e3)+(z-pz/10)*Math.cos(yaw/1e3)
  assert(Math.abs(dist-4)<.25)
  stops.push(+dist.toFixed(2))
}
console.log(JSON.stringify({seam,pairs,samples,missing,maxChange,stops,metres:lane(479,562).length}))

// Export the exact lane transitions for the separate keyboard test. The area
// outside the junction keeps the native preceding and following lanes.
const names={414:'nw',448:'se',478:'e',479:'w'}
const routes={414:[413,414],448:[405,1253,448],478:[478],479:[562,479]}
const paths={}
for(const a of edges)for(const b of edges)if(a!==b){
  const nodes=[...routes[a],415,...routes[b].slice().reverse()]
  const ls=nodes.slice(1).map((v,i)=>lane(nodes[i],v))
  const origin=ls.slice(0,routes[a].length).reduce((v,l)=>v+l.length,0)
  const line=[]
  let at=-origin
  for(const [i,l] of ls.entries()){
    const rider={lane:cars.lanes.indexOf(l),prev:ls[i-1],next:cars.lanes.indexOf(ls[i+1])}
    for(let k=0;k<Math.ceil(l.length/.35);k++){
      const s=k*l.length/Math.ceil(l.length/.35)
      if(Math.abs(at+s)>46)continue
      const p=cars.point(rider,s).map(q=>+q.toFixed(4))
      if(line.length)assert(Math.hypot(p[0]-line.at(-1)[0],p[1]-line.at(-1)[1])<.75)
      line.push(p)
    }
    at+=l.length
  }
  assert(line.length>240)
  paths[names[a]+'-'+names[b]]=line
}
mkdirSync('work/native033r/seki',{recursive:true})
writeFileSync('work/native033r/seki/paths.json',JSON.stringify(paths))
