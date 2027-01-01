// Prepare the exact road surface once in the build. Terrain is extended by City only after Ground.
import {readFileSync as read,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {installGrade,loadField} from '../native033/road-field.mjs'
import {loadField as unpack} from './packed.mjs'
const app=resolve(process.argv[2],'app')+'/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const get=n=>read(app+n,'utf8')
const {Terrain}=await import(url(get('terrain.js').replace(/\.\/curve\.js[^"]+/,url(get('curve.js')))))
const THREE=await import(url(get('../vendor/three.module.js')))
const buf=(s,zip)=>{const f=read(app+'data/'+s+'.bin'),b=zip?gunzipSync(f):f;return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const t=new Terrain(JSON.parse(get('data/terrain.json')),buf('terrain',true))
installGrade(t,buf('grades'),buf('network',true))
const layers=[],looks={road:new THREE.MeshBasicMaterial(),walk:new THREE.MeshBasicMaterial()}
for(const _ of loadField(t,looks,THREE,layers)){}
const chunks=[],stats={triangles:0,blocks:layers.length,oldBytes:0,bytes:0,checks:0,misses:0,error:0}
function push(a){chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}
push(Uint32Array.of(0x33524354,layers.length))
for(const mesh of layers){
 const road=mesh.material===looks.road,g=mesh.geometry
 const a=g.attributes,p=a.position.array,v=a.aRoad.data.array,I=g.index.array,n=p.length/3
 const stride=road?9:3,data=new Float32Array(n*stride)
 for(let i=0;i<n;i++)for(let j=0;j<stride;j++)data[i*stride+j]=v[i*11+j+2]
 stats.triangles+=I.length/3;stats.oldBytes+=v.byteLength+p.byteLength*2+I.byteLength
 const {min,max}=g.boundingBox
 g.computeBoundingSphere()
 push(Uint32Array.of(+road,n,I.length,0))
 push(Float32Array.of(...min.toArray(),...max.toArray(),...g.boundingSphere.center.toArray(),g.boundingSphere.radius+.01))
 push(p);push(a.normal.array);push(data);push(I)
 if(I.length%2)push(Uint16Array.of(0))
}
const b=Buffer.concat(chunks)
stats.bytes=b.length
const compressed=gzipSync(b,{level:4})
writeFileSync(app+'data/field.bin',compressed)
const land={rcMesh:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},fresh=[]
for(const _ of unpack(land,looks,THREE,fresh)){}
assert.equal(fresh.length,layers.length)
for(let i=0;i<layers.length;i++){
 const g=layers[i].geometry,h=fresh[i].geometry
 assert.equal(fresh[i].material,layers[i].material)
 for(const a of ['position','normal'])assert.deepEqual(h.attributes[a].array,g.attributes[a].array)
 assert.deepEqual(h.index.array,g.index.array)
 for(const a of ['aAlong','aRoad','aEnds']){
  const old=g.attributes[a],v=h.attributes[a],s=fresh[i].material===looks.road?old.itemSize:({aAlong:2,aRoad:1,aEnds:0})[a]
  for(let j=0;j<v.count;j++)for(let k=0;k<s;k++)assert.equal(v.getComponent(j,k),old.getComponent(j,k))
 }
 const pos=h.attributes.position.array,idx=h.index.array
 if(fresh[i].material===looks.road)for(let j=0;j<idx.length;j+=45){
   const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2]
   if(Math.abs((pos[b+2]-pos[a+2])*(pos[c]-pos[a])-(pos[b]-pos[a])*(pos[c+2]-pos[a+2]))<.02)continue
   const mid=u=>(pos[a+u]+pos[b+u]+pos[c+u])/3
   const x=mid(0),z=mid(2),y=land.roadAt(x,z)
   assert.equal(y,t.roadAt(x,z))
   if(y===null)stats.misses++
   else stats.error=Math.max(stats.error,Math.abs(mid(1)-y))
   stats.checks++
 }
}
console.log(stats)
assert(stats.checks>47000&&stats.misses===0&&stats.error<.001)
writeFileSync(resolve(process.argv[2],'../pack.json'),JSON.stringify(stats,null,2))
