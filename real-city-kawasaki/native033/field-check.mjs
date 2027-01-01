// Verify the exact geometry and the live triangle query on all blocks.
import {readFileSync as read,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {installGrade,loadField} from './road-field.mjs'
const base='work/native033/',app=base+'fused/app/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const get=n=>read(app+n,'utf8')
const {Terrain}=await import(url(get('terrain.js').replace(/\.\/curve\.js[^"]+/,url(get('curve.js')))))
const THREE=await import(url(get('../vendor/three.module.js')))
const buf=(s,zip)=>{const f=read(app+'data/'+s+'.bin'),b=zip?gunzipSync(f):f;return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const t=new Terrain(JSON.parse(get('data/terrain.json')),buf('terrain',true))
installGrade(t,buf('grades'),buf('network',true))
const layers=[],looks={road:new THREE.MeshBasicMaterial(),walk:new THREE.MeshBasicMaterial()}
for(const _ of loadField(t,looks,THREE,layers)){}
const result={tiles:layers.length,road:0,walk:0,triangles:0,contacts:0,delta:0,missed:0}
for(const m of layers){
 const g=m.geometry,p=g.attributes.position.array,a=g.index.array,k=m.material===looks.road?'road':'walk'
 for(let i=0;i<a.length;i+=3){
  const l=a[i]*3,b=a[i+1]*3,c=a[i+2]*3
  const area=((p[b+2]-p[l+2])*(p[c]-p[l])-(p[b]-p[l])*(p[c+2]-p[l+2]))*.5
  assert(area>0)
  result[k]+=area;result.triangles++
  if(k==='road'&&i%45===0&&area>.01){
   const mid=d=>(p[l+d]+p[b+d]+p[c+d])/3
   const y=t.roadAt(mid(0),mid(2))
   if(y===null){result.missed++;continue}
   result.contacts++
   result.delta=Math.max(result.delta,Math.abs(y-mid(1)))
  }
 }
}
const {areas}=JSON.parse(read(base+'weave.json'))
// Clipping can only remove area. Allow a small numerical tolerance for the GPU coordinate conversion.
for(const key of ['road','walk']){
 const fraction=result[key]/areas[key]
 assert(fraction>.80&&fraction<=1.00002,key+' coverage '+fraction)
 result[key+'Removed']=areas[key]-result[key]
}
console.log(result)
assert(result.contacts>20000&&result.missed===0&&result.delta<.001)
writeFileSync(base+'field.json',JSON.stringify(result,null,2)+'\n')
