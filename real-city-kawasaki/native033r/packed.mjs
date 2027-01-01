// Float32 view onto a single backing store. Analytic contact uses the same ordering as r033.
import {at} from '../native033/road-field.mjs'
export function* loadField(terrain,looks,THREE,layers){
 const buf=terrain.rcMesh,words=new Uint32Array(buf),f=new Float32Array(buf),tiles=new Map()
 if(words[0]!==0x33524354)throw Error('Unexpected road layout')
 terrain.rcMesh=null
 const attr=(x,n)=>new THREE.BufferAttribute(x,n)
 let p=2
 const floats=n=>{p+=n;return f.subarray(p-n,p)}
 for(let k=0;k<words[1];k++){
  const road=words[p],n=words[p+1],len=words[p+2],stride=road?9:3
  if(n>65535||len%3||road>1)throw Error('Malformed road block')
  p+=4
  const vec=()=>new THREE.Vector3().fromArray(floats(3))
  const g=new THREE.BufferGeometry()
  g.boundingBox=new THREE.Box3(vec(),vec())
  g.boundingSphere=new THREE.Sphere(vec(),f[p++])
  const pos=floats(n*3)
  g.setAttribute('position',attr(pos,3));g.setAttribute('normal',attr(floats(n*3),3))
  const data=new THREE.InterleavedBuffer(floats(n*stride),stride)
  const bind=(s,o)=>new THREE.InterleavedBufferAttribute(data,s,o)
  g.setAttribute('aAlong',bind(2,0))
  // Walk shader consumes only road.x and along.xy. Keep unused attributes bound.
  g.setAttribute('aRoad',bind(road?4:1,2))
  g.setAttribute('aEnds',bind(3,road?6:0))
  const indices=new Uint16Array(buf,p*4,len)
  p+=Math.ceil(len/2)
  g.setIndex(attr(indices,1))
  const m=new THREE.Mesh(g,road?looks.road:looks.walk)
  m.renderOrder=road?-.5:-.6;m.receiveShadow=true
  layers.push(m)
  if(road){
   const {min,max}=g.boundingBox,code=Math.floor((min.x+max.x)/840)*65536+Math.floor((min.z+max.z)/840)
   tiles.set(code,{pos,indices})
  }
  if(k%24===23)yield
 }
 if(p!==words.length)throw Error('Unexpected end of roads')
 terrain.roadAt=(x,z)=>{const tile=tiles.get(Math.floor(x/420)*65536+Math.floor(z/420));return tile?at(tile,x,z):null}
}
