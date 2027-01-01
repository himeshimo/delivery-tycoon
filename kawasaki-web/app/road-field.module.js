// The road triangles and tyre queries share vertices in local metres (+Y up).
// Priority between storeys belongs to the host: never project an elevated lane onto a street.
export function installGrade(terrain,bytes,mesh){
  const changes=new Float32Array(bytes)
  for(let i=0;i<changes.length;i+=2)terrain.heights[changes[i]]+=changes[i+1]
  terrain.rcMesh=mesh
}
const block=420, step=14
function index(pos,indices){
  const cells=new Map()
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const u=Math.floor(Math.min(pos[a],pos[b],pos[c])/step),v=Math.floor(Math.max(pos[a],pos[b],pos[c])/step)
    const w=Math.floor(Math.min(pos[a+2],pos[b+2],pos[c+2])/step),h=Math.floor(Math.max(pos[a+2],pos[b+2],pos[c+2])/step)
    for(let x=u;x<=v;x++)for(let z=w;z<=h;z++){
      const key=x*65536+z
      let list=cells.get(key)
      if(!list)cells.set(key,list=[])
      list.push(i)
    }
  }
  return cells
}
export function at(tile,x,z){
  const {pos,indices}=tile
  tile.cells??=index(pos,indices)
  const list=tile.cells.get(Math.floor(x/step)*65536+Math.floor(z/step))
  if(!list)return null
  for(let j=0;j<list.length;j++){
    const i=list[j],a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const bx=pos[b]-pos[a],bz=pos[b+2]-pos[a+2],cx=pos[c]-pos[a],cz=pos[c+2]-pos[a+2]
    const dx=x-pos[a],dz=z-pos[a+2],det=bx*cz-cx*bz
    if(Math.abs(det)<1e-8)continue
    const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return pos[a+1]+u*(pos[b+1]-pos[a+1])+v*(pos[c+1]-pos[a+1])
  }
  return null
}
export function *loadField(terrain,looks,THREE,layers){
  const data=terrain.rcMesh, tiles=new Map(),header=new Uint32Array(data)
  terrain.rcMesh=null
  let offset=0
  while(offset<header.length){
    const isRoad=header[offset++],count=header[offset++],size=header[offset++]
    const values=new Float32Array(data,offset*4,count*11)
    offset+=values.length
    const indices=new Uint16Array(new Uint32Array(data,offset*4,size))
    offset+=size
    if(count>65535||size%3||isRoad>1)throw Error('Road layout mismatch')
    const geo=new THREE.BufferGeometry(), pos=new Float32Array(count*3), normals=new Float32Array(count*3)
    for(let i=0;i<count;i++){
      const x=values[i*11],z=values[i*11+1]
      pos[3*i]=x;pos[3*i+1]=terrain.at(x,z)-.6;pos[3*i+2]=z
      normals.set(terrain.normal(x,z),i*3)
    }
    // Remove zero-area remnants after narrowing double precision plan coordinates to WebGL.
    let end=0
    for(let i=0;i<size;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
      const s=(pos[b]-pos[a])*(pos[c+2]-pos[a+2])-(pos[c]-pos[a])*(pos[b+2]-pos[a+2])
      if(Math.abs(s)<1e-8)continue
      indices[end++]=a/3;indices[end++]=(s<0?b:c)/3;indices[end++]=(s<0?c:b)/3
    }
    geo.setIndex(new THREE.BufferAttribute(indices.subarray(0,end),1))
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3))
    geo.setAttribute('normal',new THREE.BufferAttribute(normals,3))
    const attrs=new THREE.InterleavedBuffer(values.slice(),11)
    for(const [key,n,start] of [['aAlong',2,2],['aRoad',4,4],['aEnds',3,8]])geo.setAttribute(key,new THREE.InterleavedBufferAttribute(attrs,n,start))
    geo.computeBoundingBox()
    const m=new THREE.Mesh(geo,isRoad?looks.road:looks.walk)
    m.receiveShadow=true
    m.renderOrder=isRoad?-.5:-.6
    layers.push(m)
    if(isRoad){
      const {min,max}=geo.boundingBox
      const k=Math.floor((min.x+max.x)/2/block)*65536+Math.floor((min.z+max.z)/2/block)
      tiles.set(k,{pos,indices:geo.index.array})
    }
    yield
  }
  terrain.roadAt=(x,z)=>{
    const tile=tiles.get(Math.floor(x/block)*65536+Math.floor(z/block))
    return tile?at(tile,x,z):null
  }
}
