// Inspect the integrated junction and the native vehicle curves, without launching a browser.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {installGrade,loadField} from '../native033/road-field.mjs'
import * as paint from '../native033/bridge-deck.mjs'

const old=resolve('work/native033r/fused/app')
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
// Four incoming arms, all non-U-turn exits in the existing directed graph.
const lane=(a,b)=>cars.lanes.find(l=>l.from===a&&l.to===b)
const start={
 nw:[173,174,1938,1930],se:[1918,1917,1916,1954,1931],
 ne:[1936,1937,1959,1934,1935,1931],sw:[1956,1957,1941,1930]
}
const end={
 nw:[1930,1938,174,173],se:[1931,1954,1916,1917,1918],
 ne:[1930,1955,1932,1933],sw:[1931,1939,1940,1958]
}
const routes={}
for(const [name,inbound] of Object.entries(start))for(const [exit,outbound] of Object.entries(end)){
 if(name===exit)continue
 routes[name+'-'+exit]=inbound.concat(outbound.slice(inbound.at(-1)===outbound[0]?1:0))
}
if(t.rcNobo) {
 const {junction}=await import(asUrl(file('nobo-route.mjs')))
 junction(cars,t.rcNobo)
}
const paths={}
const [p,q]=bridge.chains[19].pts,[sx,sy,sz]=p
const l=Math.hypot(q[0]-sx,q[2]-sz),u=(q[0]-sx)/l,v=(q[2]-sz)/l
const projection=(x,z)=>u*(x-sx)+v*(z-sz)
let seam=0,missing=0,heights=[]
for(let j=-10.6;j<=10.6+.001;j+=.05){
 if(j>9.85+.001||j>-.999&&j<2.549)continue
 const x=sx+v*j-u*.02,z=sz-u*j-v*.02
 const h=terrain.roadAt(x,z)
 if(h===null)missing++
 else seam=Math.max(seam,Math.abs(h-sy))
 heights.push(h)
}
console.log('bridge',sy,'seam',seam,'missing',missing,'samples',heights.length)
if(t.rcNobo) {
 assert.equal(missing,0)
 assert.equal(heights.length,340)
 assert(seam<.001&&Math.abs(sy-24.08)<.001)
}
const rows={}

for(const [key,nodes] of Object.entries(routes)){
 if(cars.rcPath)assert.deepEqual(cars.rcPath(nodes[0],nodes.at(-1)),nodes)
 const ls=nodes.slice(1).map((v,i)=>lane(nodes[i],v))
 const line=[],samples=[]
 let bad=0,gap=0,dead=0,badAxle=0,pitch=0
 for(const [i,l] of ls.entries()){
  assert(l)
  if(l.dead)dead++

  const rider={lane:cars.lanes.indexOf(l),prev:ls[i-1],next:cars.lanes.indexOf(ls[i+1])}
  const count=Math.ceil(l.length/.25)
  for(let k=0;k<count;k++){
   const p=cars.point(rider,k*l.length/count).map(q=>+q.toFixed(4))
   if(Math.hypot(p[0]+9316.9,p[1]+7662.3)>85)continue
   const height=at=>{
     const deck=cars.rcDeck?cars.rcDeck(l,...at):l.deck
     return (deck!==null?bridge.height(deck,...at):null)??terrain.roadAt(...at)
   }
   const h=height(p)
   if(h===null)bad++
   const front=height(cars.point(rider,k*l.length/count+1.35))
   const rear=height(cars.point(rider,k*l.length/count-1.35))
   if(front===null||rear===null)badAxle++
   else pitch=Math.max(pitch,Math.abs(Math.atan2(front-rear,2.7)*180/Math.PI))
   if(line.length)gap=Math.max(gap,Math.hypot(p[0]-line.at(-1)[0],p[1]-line.at(-1)[1]))
   line.push(p);samples.push(h)
  }
 }
 paths[key]=line
 rows[key]={length:line.length,bad,gap,dead,badAxle,pitch}
 const distance=(i,j)=>Math.hypot(line[i][0]-line[j][0],line[i][1]-line[j][1])
 const grade=(i,j)=>(samples[j]-samples[i])/distance(i,j)*100
 const summary={long:0,bend:0,cross:0,inner:0,short:0,peak:-Infinity,missSide:0,excess:0}
 for(let i=6;i<line.length-6;i++){
   const [x,z]=line[i]
   const a=i-6,b=i+6,run=distance(a,b),dx=(line[b][0]-line[a][0])/run,dz=(line[b][1]-line[a][1])/run
   const query=k=>{
     const qx=x+k*dz,qz=z-k*dx
     const ht=projection(qx,qz)<0?null:bridge.height(19,qx,qz)
     return ht??terrain.roadAt(qx,qz)
   }
   const left=query(.8),right=query(-.8)
   if(left===null||right===null)summary.missSide++
   else summary.cross=Math.max(summary.cross,Math.abs(left-right)/1.6*100)
   if(projection(x,z)<0)summary.excess=Math.max(summary.excess,terrain.at(x,z)-.6-samples[i])
   const longitudinal=Math.abs(grade(a,b))
   if(Math.hypot(x+9316.9,z+7662.3)<24)summary.inner=Math.max(summary.inner,longitudinal)
   summary.long=Math.max(summary.long,longitudinal)
   summary.short=Math.max(summary.short,Math.abs(grade(i,i+1)))
   summary.bend=Math.max(summary.bend,Math.abs(grade(a,i)-grade(i,b)))
   summary.peak=Math.max(summary.peak,samples[i])
 }
 if(t.rcNobo){
   assert(line.length>=640 && !bad && !dead && !badAxle && !summary.missSide,key)
   assert(gap<.55 && pitch<3.5 && summary.long<6 && summary.short<6 && summary.cross<2.6,key)
   assert(summary.bend<4 && summary.excess<.00001,key)
 }
 Object.assign(rows[key],summary)
 console.log(key,JSON.stringify(rows[key],(k,v)=>typeof v==='number'?+v.toFixed(5):v))
}
mkdirSync('work/native033r2/tama',{recursive:true})
writeFileSync('work/native033r2/tama/'+(app===old?'before':'after')+'.json',JSON.stringify({sy,seam,missing,samples:heights.length,rows},null,2))
if(app===old)writeFileSync('work/native033r2/tama/routes.json',JSON.stringify(paths))
