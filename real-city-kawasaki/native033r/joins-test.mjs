// Probe the actual collision triangles independently of frame timing. Never interpolate missing surfaces.
import {readFileSync as read,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {loadField} from './packed.mjs'
const root=resolve(process.argv[2]||'work/native033r/fused')
const three=read(root+'/vendor/three.module.js')
const THREE=await import('data:text/javascript;base64,'+three.toString('base64'))
const blob=gunzipSync(read(root+'/app/data/field.bin'))
const geo={rcMesh:blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)}
for(const _ of loadField(geo,{road:new THREE.MeshBasicMaterial(),walk:new THREE.MeshBasicMaterial()},THREE,[])){}
const path=JSON.parse(read('work/native033r/terrain/route.json'))
function probe(route){
 let s=0,count=0,missing=0,gap=null,intervals=[]
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],len=Math.hypot(c-a,d-b)
  const n=Math.ceil(len/.01)
  for(let j=0;j<n;j++){
   const x=a+(c-a)*j/n,z=b+(d-b)*j/n,at=+(s+len*j/n).toFixed(3)
   count++
   if(!Number.isFinite(geo.roadAt(x,z))){
    if(!gap){gap={start:at,x:+x.toFixed(3),z:+z.toFixed(3),count:0};intervals.push(gap)}
    missing++;gap.count++;gap.end=at
   }else gap=null
  }
  s+=len
 }
 return {count,missing,intervals}
}
const report={centre:probe(path)}
for(const id of ['endurance','endurance-after','variant-local','material-local','endurance-joined']){
 const file='work/native033r/tests/'+id+'.json'
 if(!existsSync(file))continue
 const raw=JSON.parse(read(file))
 const m=(raw.drive||raw).samples
 report[id]=probe(m.map(row=>[row[1],row[3]]))
}
console.log(JSON.stringify(report,null,1))
if(process.argv.includes('--require'))for(const [label,r] of Object.entries(report)){
 if(!r.count||r.missing)throw Error('Missing ground in '+label)
}
