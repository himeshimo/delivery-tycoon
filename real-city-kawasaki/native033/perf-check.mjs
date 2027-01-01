// Exercise the generated code with the licensed local input. No network or WebGL.
import {readFileSync,readdirSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import assert from 'node:assert/strict'
import {predictor,unpack} from './perf-cache.mjs'
const before=resolve('work/native032u/fused/app'),after=resolve(process.argv[2]||'work/native033/fused','app')
const text=(dir,file)=>readFileSync(resolve(dir,file),'utf8').replaceAll('\r\n','\n')
async function load(s){
 try{return await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))}
 catch(e){throw Error(e.message.slice(0,180))}
}
const THREE=await load(text(after,'../vendor/three.module.js'))
globalThis.build={THREE,unpack,read:path=>new Uint8Array(readFileSync(resolve(after,path)))}
async function rooms(){
 const raw=text(after,'rooms.js')
 const head=raw.slice(raw.indexOf('const VERSION ='),raw.indexOf('export function roomParts'))
 const code=raw.slice(raw.indexOf('export class Rooms')).replace(/  #looks\(\) \{[^]*?\n  \}/,'  #looks(){return [1,2,3].map(()=>new THREE.MeshBasicMaterial())}')
 const {Rooms,LIFT}=await load(`const {THREE,unpack:rcUnpack,read}=globalThis.build;
 const fetch=async u=>({ok:true,arrayBuffer:async()=>read(u.pathname.slice(1)).buffer});\n`+
    head+code.replaceAll("import.meta.url","'https://local.invalid/'")+'\nexport {LIFT}')
 const instance=new Rooms(new THREE.Group())
 const names=readdirSync(resolve(after,'data/rooms')).filter(n=>/^rc-.*\.bin$/.test(n)).map(s=>basename(s,'.bin').slice(3))
 assert.equal(names.length,12)
 const pos=new THREE.Vector3()
 let checked=0
 for (const name of names){
   assert.equal(instance.ready(name),false)
   await instance.made.get(name).complete
   assert.equal(instance.ready(name),true)
   const mats=[new THREE.Matrix4().makeTranslation(-15000,5,10600),new THREE.Matrix4().set(1,.1,.6,12,0,1,0,20,.2,0,1,96,0,0,0,1)]
   for(const transforms of [[mats[0]],mats,[mats[1]],[]]){
     instance.show(name,transforms)
     for (const [i,mesh] of instance.made.get(name).meshes.entries()) {
       assert.equal(mesh.visible,!!transforms.length)
       if(!mesh.visible)continue
       assert.ok(mesh.frustumCulled)
       const points=mesh.geometry.attributes.position
       for(const t of transforms)for(let j=0;j<points.count;++j) {
         pos.fromBufferAttribute(points,j)
         if(i===0)pos.y=2*LIFT-pos.y
         if(!mesh.boundingSphere.containsPoint(pos.applyMatrix4(t)))throw Error('unsafe bound '+name)
         ++checked
       }
     }
   }
 }
 console.log('PASS rooms and mirror bounds',checked)
}
async function trees(){
 const make=async dir=>{
   const raw=text(dir,'forest.js')
   const src=raw.slice(raw.indexOf('const GROUND =')).replace('  #plant(i, k) {','  plant(i,k){return this.#plant(i,k)}\n  #plant(i, k) {')
   const {Forest}=await load('const SIGHT=2300,lump=()=>null;\n'+src)
   const n=320,terrain={nx:n,nz:n,x:-681.1,z:-712.21,cell:5,plants:new Uint8Array(n*n),heights:new Float32Array(n*n),
    plant:()=>1,at:(x,z)=>x-z,town:()=>0}
   for(let i=0;i<n*n;i++)if(i%601===0&&i<n*n/2)terrain.heights[i]=19
   return new Forest({}, {terrain,buildings:{},cars:[]},{materials:[]}, (x,z)=>x+z<400)
 }
 const a=await make(before),b=await make(after)
 let possible=0,blank=0
 for(let i=-7;i<=7;i++)for(let k=-7;k<=7;k++){
   const src=a.plant(i,k)
   assert.deepEqual(src,b.plant(i,k))
   src.length?possible++:blank++
 }
 assert.ok(possible&&blank)
 console.log('PASS vegetation',possible,'seeded cells',blank,'empty')
}
async function town(){
 const prepare=async dir=>{
   const raw=text(dir,'scenery.js')
   const body=raw.slice(raw.indexOf('  update(position, budget'),raw.indexOf('\n}',raw.indexOf('  update(position, budget')))
   const {Test}=await load(`const CHUNK=50,SIGHT=2300,AHEAD=SIGHT,BEHIND=450,FINE=650;
 const dispose=g=>g.removeFromParent()
 const buildChunk=(town,id)=>{town.builds++;return {group:{id,removeFromParent:()=>town.live.delete(id)},near:{},real:1,made:1}}
 export class Test {
 constructor(){
   this.rcDetached=new Map();this.chunks=new Map();this.seen=new Set();this.builds=0
   this.live=new Set();this.world={add:g=>this.live.add(g.id)}
   this.skyline={update:()=>{}};this.stations=[]
 }
 ${body}
 }`)
   return new Test()
 }
 const a=await prepare(before),b=await prepare(after)
 const path=[0,5,49.5,50,51,49,51,49,55,65,151,2500,1,22,5,51]
 for(const x of path)for(const budget of [1,1,100]){
   a.update(x,budget,2300)
   b.update(x,budget,2300)
   assert.deepEqual(a.live,b.live)
   assert.deepEqual([...a.chunks.keys()],[...b.chunks.keys()])
   assert.ok([...b.rcDetached.keys()].every(id=>!b.live.has(id)))
 }
 assert.ok(a.builds>b.builds)
 console.log('PASS district transitions',a.builds,'builds to',b.builds)
}
function forecast(){
 const last={time:0,x:0,z:0}
 assert.equal(predictor(last,{x:350,z:0},260,150,new Map()),null)
 for(const dir of [-1,1]){
   const called=[],target=predictor(last,{x:dir*8,z:0},500,150,new Map([['seen',true]]))
   for(const [k,x] of [['left',-175],['right',175],['seen',dir*160],['far',dir*240],['near',dir*100]])target.offer(k,{x,z:0},Math.abs(x-dir*8))
   target.commit({ready:s=>called.push(s)})
   assert.deepEqual(called,[dir===1?'right':'left'])
 }
 console.log('PASS forward travel, reverse and jump')
}
try{forecast();await trees();await town();await rooms()}
catch(e){console.error(e.name,e.message.slice(0,200));process.exitCode=1}
