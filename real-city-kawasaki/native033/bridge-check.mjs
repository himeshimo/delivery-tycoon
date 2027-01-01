// Validate the exact generated Overpasses triangles with and without road paint.
// Node does not create a renderer. Synthetic environment for the pier placement pass.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as bridgePaint from './bridge-deck.mjs'
const root=resolve(process.argv[2]||'work/native033/fused')
const old=resolve('work/native032u/fused')
const file=(name,folder=old)=>readFileSync(resolve(folder,'app',name),'utf8').replaceAll('\r\n','\n')
const data=name=>JSON.parse(file('data/'+name+'.json'))
const bytes=gunzipSync(readFileSync(resolve(old,'app/data/terrain.bin')))
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const removeImports=s=>s.replace(/^import [^\n]+\n/gm,'')
const load=async s=>import(url(s)).catch(e=>{throw Error(e.message)})
const {Terrain}=await load(file('terrain.js').replace(/\.\/curve\.js[^"]+/,url(file('curve.js'))))
const terrain=new Terrain(data('terrain'),bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
const {Rows}=await load(file('piers.js'))
const THREE=await load(file('../vendor/three.module.js'))
const source=file('scenery.js')
const builder=source.slice(source.indexOf('export class Builder'),source.indexOf('const HOUSE_WALLS')).replace('export class','class')
const dataSet=data('overpasses')
const adjusted=JSON.parse(file('data/overpasses.json',root))
for(const [i,c] of dataSet.chains.entries())if(![9,12,13].includes(i))assert.deepEqual(c,adjusted.chains[i])
assert.deepEqual(adjusted.edges,dataSet.edges)
assert.deepEqual(adjusted.gates,dataSet.gates)
const actual=file('bridge-deck.mjs',root)
assert.equal(actual,readFileSync(new URL('./bridge-deck.mjs',import.meta.url),'utf8').replaceAll('\r\n','\n'))
const ground=file('ground.js')
const road=ground.slice(ground.indexOf('const PAINT ='),ground.indexOf('export const surface'))
const paint=new Function('SKIN',road+'\nreturn PAINT')({})
const surface=type=>{
  const mat=new THREE.MeshStandardMaterial({depthWrite:false})
  mat.onBeforeCompile=shader=>{shader.fragmentShader=paint[type]}
  return mat
}
function build(folder,geometry=dataSet) {
  const MATERIALS={plain:new THREE.MeshStandardMaterial()}
  const Builder=new Function('THREE','MATERIALS','const color=new THREE.Color(), BOX=new THREE.BoxGeometry(1,1,1).toNonIndexed();'+builder+';return Builder')(THREE,MATERIALS)
  const mock={THREE,MATERIALS,Rows,Builder,DEEP:1.7,surface,...bridgePaint,
    document:{createElement:()=>({getContext:()=>({fillRect(){}})})}}
  const Cls=new Function(...Object.keys(mock),removeImports(file('overpasses.js',folder)).replace('export class','class')+';return Overpasses')(...Object.values(mock))
  const world=new THREE.Group()
  const o=new Cls(world,geometry,{terrain,water:{at:()=>false},clear:{hit:()=>false},land:{hasRoad:()=>false}})
  o.extend()
  const summary={meshes:0,road:0,walk:0,triangles:0}
  const keys=[]
  world.traverse(m=>{
    if (!m.isMesh) return
    const attr=m.geometry.attributes,n=attr.position.count
    summary.meshes++
    summary.triangles+=n/3
    for(let i=0;i<n*3;i+=9)keys.push(attr.position.array.subarray(i,i+9).join(','))
    if(!m.material.name.startsWith('rc-deck-'))return
    assert.ok(m.material.depthWrite && m.material.defines.DECK===1 && m.castShadow && m.receiveShadow)
    for (const name of ['aAlong','aRoad','aEnds','normal']) {
      assert.equal(attr[name].count,n)
      assert.ok(attr[name].array.every(Number.isFinite))
    }
    for(let i=0;i<n;i++){
      assert.ok(attr.aEnds.getX(i)+.001>=attr.aAlong.getY(i))
      assert.ok(attr.aRoad.getX(i)>0)
      const a=attr.normal
      assert.ok(a.getY(i)>0 && Math.abs(Math.hypot(a.getX(i),a.getY(i),a.getZ(i))-1)<1e-5)
    }
    // Corner order is left-start, right-start, right-end, left-end.
    // Following either edge longitudinally must not reverse the lane coordinates.
    for(let i=0;i<n;i+=6){
      const u=attr.aAlong
      assert(u.getY(i+2)>u.getY(i))
      assert((u.getX(i)-u.getX(i+1))*(u.getX(i+5)-u.getX(i+2))>0)
      if(m.material.name==='rc-deck-road'){
        for(const j of [0,3,5])assert(u.getX(i+j)>0)
        for(const j of [1,2,4])assert(u.getX(i+j)<0)
      }
    }
    summary[m.material.name.slice(8)]+=n/6
  })
  return {MATERIALS,o,summary,hash:createHash('sha256').update(keys.sort().join(';')).digest('hex')}
}
const previous=build(old),repaint=build(root),current=build(root,adjusted)
assert.equal(repaint.hash,previous.hash,'material change modified bridge collision')
assert.deepEqual(repaint.o.piers,previous.o.piers)
const counts=adjusted.chains.reduce((v,c)=>[v[0]+c.pts.length/3-1,v[1]+(c.walk?2*(c.pts.length/3-1):0)],[0,0])
assert.deepEqual([current.summary.road,current.summary.walk],counts)
const shader={}
current.MATERIALS.rcRoad.onBeforeCompile(shader)
assert.ok(shader.fragmentShader.includes('tarmac(place')&&shader.fragmentShader.includes('float dash = center ? 1.0')&&shader.fragmentShader.includes('float iron = 0.0'))
console.log('PASS original triangles after repaint',repaint.hash,JSON.stringify([previous.summary,repaint.summary,current.summary]))
function maxSlope(c){
  return Math.max(...c.pts.slice(1).map(([x,y,z],i)=>{
    const [u,h,v]=c.pts[i]
    return 100*Math.abs(y-h)/Math.hypot(u-x,v-z)
  }))
}
for(const i of [9,12,13,19]){
  const c=current.o.chains[i], endGaps=[c.pts[0],c.pts.at(-1)].map(([x,y,z])=>y-terrain.at(x,z)+.6)
  console.log('chain',i,'absolute grade %',maxSlope(previous.o.chains[i]).toFixed(2),maxSlope(c).toFixed(2),'end gaps',endGaps.map(n=>n.toFixed(3)))
  assert.ok(Math.max(...endGaps.map(Math.abs))<.06 && maxSlope(c)<14.2)
}

// Geometric screening using the railway axes and original terrain.
const layout=terrain.raise(data('lines')),nambu=data('route')
const axes=[{id:'nambu',list:nambu.x.map((x,i)=>[x,terrain.g[i]+nambu.h[i],nambu.z[i]]),gates:nambu.crossings}]
const even=new Function('STEP',file('rides.js').match(/^function even\(flat\) \{[\s\S]*?^\}/m)[0]+';return even')(5)
for(const [id,ride] of Object.entries(layout.rides))
  axes.push({id,list:even(layout.tracks[ride.up]),gates:ride.crossings||[]})
const grid=new Map(),key=(x,z)=>Math.floor(x/40)+','+Math.floor(z/40)
function buckets(p,q,visit){
  for(let i=Math.floor(Math.min(p[0],q[0])/40);i<=Math.floor(Math.max(p[0],q[0])/40);i++)
    for(let j=Math.floor(Math.min(p[2],q[2])/40);j<=Math.floor(Math.max(p[2],q[2])/40);j++)visit(key(i*40,j*40))
}
for(const {id,list,gates} of axes)for(let i=1;i<list.length;i++){
  const p=list[i-1],q=list[i],seg={p,q,i,id,gates}
  buckets(p,q,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(seg)})
}
const hits=[]
function screen(label,source,coords){
  for(let j=1;j<coords.length;j++){
    const a=coords[j-1],b=coords[j],dx=b[0]-a[0],dz=b[2]-a[2],segs=new Set()
    buckets(a,b,k=>{for(const seg of grid.get(k)||[])segs.add(seg)})
    for(const {p,q,i,id,gates} of segs){
      const ex=q[0]-p[0],ez=q[2]-p[2],den=dx*ez-dz*ex
      if(Math.abs(den)<1e-8)continue
      const t=((p[0]-a[0])*ez-(p[2]-a[2])*ex)/den,u=((p[0]-a[0])*dz-(p[2]-a[2])*dx)/den
      if(t<0||t>=1||u<0||u>=1)continue
      const x=a[0]+dx*t,z=a[2]+dz*t,s=(i-1+u)*5,rail=p[1]+(q[1]-p[1])*u
      const road=(label==='deck'||label==='prior')?a[1]+(b[1]-a[1])*t:terrain.at(x,z)-.6
      const gap=road-rail,gate=Math.min(...gates.map(g=>Math.abs(s-g)))
      hits.push({label,source,id,s,gap,gate,x,z,j,t,rail})
    }
  }
}
for(const c of previous.o.chains)screen('prior',c.id,c.pts)
for(const c of current.o.chains)screen('deck',c.id,c.pts)
for(const h of hits.filter(h=>h.label==='deck')){
  const before=hits.find(k=>k.label==='prior'&&k.id===h.id&&k.source===h.source)
  assert.ok(before && h.gap>=before.gap-.001 && h.gap>6 && h.gate>12 && Math.abs(h.s-before.s)<.01)
}
assert.equal(hits.filter(h=>h.label==='deck').length,16)
const elevated=new Set(JSON.parse(file('route.js').match(/const elevated=new Set\((\[.*?\])\)/)[1]))
const roads=data('roads').roads
const revised=JSON.parse(file('data/roads.json',root)).roads
assert.equal(revised.length,roads.length+1)
for (const [label,source] of [['',roads],['new-',revised]])for(const [index,r] of source.entries()){
  if(elevated.has(index))continue
  const points=[]
  let x=0,z=0
  for(let i=6;i<r.length;i+=2)points.push([(x+=r[i])/10,0,(z+=r[i+1])/10])
  screen(label+(r[0]?'street':'walk'),index,points)
  if(label&&index===17474){
    const [x,,z]=current.o.chains[12].pts[0]
    assert.ok(Math.hypot(points[0][0]-x,points[0][2]-z)<.01)
  }
  if(label&&index===10100){
    const [x,,z]=current.o.chains[14].pts.at(-1)
    assert.ok(Math.hypot(points[0][0]-x,points[0][2]-z)<.05)
  }
}
for(const axis of axes){
  const list=hits.filter(h=>h.id===axis.id)
  for(const label of ['deck','street','walk','new-street','new-walk']){
    const all=list.filter(h=>h.label===label)
    const suspect=all.filter(h=>Math.abs(h.gap)<3.5 && h.gate>12)
    console.log(axis.id,label,all.length,'at gate',all.filter(h=>h.gate<=12).length,'near grade away from gate',suspect.length,suspect.map(h=>[h.source,Math.round(h.s),h.gap.toFixed(2)]))
    if(label==='deck')console.log(all.map(h=>[h.source,h.gap.toFixed(2),h.j,h.rail.toFixed(2)]))
  }
}
for(const [row,before,after] of [['street',11,10],['walk',15,14]]){
  const records=name=>hits.filter(h=>h.label===name&&Math.abs(h.gap)<3.5&&h.gate>12)
  assert.equal(records(row).length,before)
  assert.equal(records('new-'+row).length,after)
  assert.ok(!records('new-'+row).some(h=>[10100,10772].includes(h.source)))
}
console.log('PASS revised bridge heights, original and revised ground-road screening')
// Screen new crossing of the southern access spur over road 17304.
grid.clear()
const approach=adjusted.chains[12].pts
const r=roads[17304]
let rx=r[6]/10,rz=r[7]/10
for(let i=8;i<r.length;i+=2){
  const p=[rx,terrain.at(rx,rz)-.6,rz]
  rx+=r[i]/10
  rz+=r[i+1]/10
  const q=[rx,terrain.at(rx,rz)-.6,rz],seg={p,q,i,id:'underpass',gates:[]}
  buckets(p,q,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(seg)})
}
screen('deck',12,current.o.chains[12].pts)
const roadHits=hits.filter(h=>h.id==='underpass')
assert.equal(roadHits.length,1)
const {x,z,j}=roadHits[0]
const clearance=current.o.height(12,x,z)-1.1-(terrain.at(x,z)-.6)
assert.ok(clearance>5 && !adjusted.chains[12].solid[j-1])
assert.ok(Math.hypot(approach[0]+11306.9,approach[2]+6606.4)<.001)
console.log('PASS #12 underside to road 17304 (m)',clearance.toFixed(3),'at',x.toFixed(2),z.toFixed(2))
