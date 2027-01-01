// Node build step. Evaluate only the local, pinned and permitted room generator.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {unpack} from './perf-cache.mjs'
const base=resolve(process.argv[2]),out=resolve(process.argv[3])
const THREE=await import('data:text/javascript;base64,'+readFileSync(resolve(base,'../vendor/three.module.js')).toString('base64'))
const src=readFileSync(resolve(base,'rooms.js'),'utf8')
const part=src.slice(src.indexOf('const VERSION'),src.indexOf('export function roomParts'))
assert.equal(THREE.REVISION,'170')
assert.ok(part.includes('function make(brand)'))
globalThis.RC_BUILD_THREE=THREE
const code='const THREE=globalThis.RC_BUILD_THREE;\n'+part+'\nexport {make,ROOMS,LIFT,BACK}'
const {make,ROOMS,LIFT,BACK}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')).catch(e=>{throw Error(e.message.slice(0,160))})
delete globalThis.RC_BUILD_THREE
mkdirSync(out,{recursive:true})
let total=0,verts=0
for(const [brand,[name]] of Object.entries(ROOMS)){
 assert.match(brand,/^[a-z0-9_-]+$/)
 const lit=new Uint8Array(readFileSync(resolve(base,'data/rooms',name+'.bin')))
 const meta=new Uint32Array([0x33524352,lit.length,0,0,0,0,0,0]),parts=[Buffer.from(meta.buffer)]
 let start=0
 const expected=make(brand).map((k,i)=>{
   const g=new THREE.BufferGeometry(),n=k.position.length/3
   g.setAttribute('position',new THREE.Float32BufferAttribute(k.position,3))
   g.translate(0,LIFT,BACK)
   g.setAttribute('uv',new THREE.Float32BufferAttribute(k.uv,2))
   g.setAttribute('color',new THREE.Uint8BufferAttribute(k.color.map(v=>Math.round(Math.min(1,v)*255)),3,true))
   g.setAttribute('lit',new THREE.BufferAttribute(lit.slice(start,start+=n*3),3,true))
   g.setIndex(k.index)
   meta[4+i*2]=n
   meta[5+i*2]=k.index.length
   verts+=n
   for(const a of [g.attributes.position,g.attributes.uv,g.attributes.color,g.index]){
     parts.push(Buffer.from(a.array.buffer),Buffer.alloc((-a.array.byteLength)&3))
   }
   return g
 })
 assert.equal(start,lit.length)
 meta[2]=parts.reduce((n,p)=>n+p.length,0)
 const data=Buffer.concat(parts)
 const restored=unpack(new Uint8Array(data).buffer,THREE,lit)
 for (let i=0;i<2;i++) {
   for (const k of ['position','uv','color','lit']) {
     const a=restored[i].attributes[k],b=expected[i].attributes[k]
     assert.equal(a.normalized,b.normalized)
     assert.equal(a.itemSize,b.itemSize)
     assert.deepEqual(a.array,b.array)
   }
   assert.deepEqual(restored[i].index.array,expected[i].index.array)
 }
 writeFileSync(resolve(out,'rc-'+brand+'.bin'),data)
 total+=data.length
}
console.log('PASS interiors',{brands:Object.keys(ROOMS).length,verts,bytes:total})
