// Static batches remain on the GPU in their original order and original precision.
// A span is omitted only if all vertices lie beyond one clip plane. A separate
// frustum is used for each shadow camera. Never cull on the player's camera alone.
const span=256*3, minCount=span*2

function boxes(position, index, size) {
  const p=position.array, step=position.isInterleavedBufferAttribute?position.data.stride:3
  const start=position.offset||0, ids=index?.array
  const result=new Float64Array(6*Math.ceil(size/span))
  for(let base=0,b=0;base<size;base+=span){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    const end=Math.min(base+span,size)
    for(let i=base;i<end;i++){
      const k=start+step*(ids?ids[i]:i)
      const x=p[k],y=p[k+1],z=p[k+2]
      if(x<x0)x0=x
      if(y<y0)y0=y
      if(z<z0)z0=z
      if(x>x1)x1=x
      if(y>y1)y1=y
      if(z>z1)z1=z
    }
    result[b++]=x0;result[b++]=y0;result[b++]=z0
    result[b++]=x1;result[b++]=y1;result[b++]=z1
  }
  return result
}

function outside(data,i,planes){
  for(let j=0;j<6;j++){
    const p=planes[j],n=p.normal
    const s=n.x*data[i+(n.x>0?3:0)]+n.y*data[i+(n.y>0?4:1)]+n.z*data[i+(n.z>0?5:2)]
    // Extra room for floating point error / rounding in the camera transform.
    if(s+p.constant < -1)return true
  }
  return false
}

export function ranges(T, multi, stats) {
  const cache=new WeakMap(), clip=new T.Matrix4(), frustum=new T.Frustum()
  const result={length:0,starts:new Int32Array(32),counts:new Int32Array(32),unit:1}
  let remaining=300000
  function trim(camera,object,g,m,group){
    const p=g.attributes.position,i=g.index
    if(!p||group||!object.isMesh||!object.frustumCulled||object.isSkinnedMesh||
      object.isBatchedMesh||object.isInstancedMesh||g.isInstancedBufferGeometry)return null
    const size=i?i.count:p.count,start=g.drawRange.start,end=Math.min(size,start+g.drawRange.count)
    if(end-start<minCount||start%3||end%3||start<0||!Number.isFinite(end))return null
    if(m.wireframe||m.isShaderMaterial||m.displacementMap||object.material?.isShaderMaterial||
      object.material?.displacementMap||g.attributes.move||g.attributes.bow||g.attributes.aOut||
      g.morphAttributes.position||p.itemSize!==3||p.normalized||p.isFloat16BufferAttribute)return null
    const attr=p.isInterleavedBufferAttribute?p.data:p
    if(!attr.array||attr.usage!==T.StaticDrawUsage||i&&(!i.array||i.usage!==T.StaticDrawUsage))return null
    let cached=cache.get(g)
    if(!cached||cached.p!==p||cached.posVersion!==attr.version||cached.i!==i||cached.idxVersion!==i?.version||cached.size!==size){
      // If geometry changes (terrain masks / LOD), invalidate the old bounds.
      // Amortize first use. Excess batches draw normally until their turn.
      if(remaining<=0||size>900000)return null
      remaining-=size
      const data=boxes(p,i,size)
      cached={data,p,i,size,posVersion:attr.version,idxVersion:i?.version}
      cache.set(g,cached);stats.built++
    }
    const {data}=cached
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(object.matrixWorld)
    frustum.setFromProjectionMatrix(clip)
    const unit=i?i.array.BYTES_PER_ELEMENT:1
    const {starts,counts}=result
    let count=0,total=0
    for(let k=Math.floor(start/span);k*span<end;k++){
      if(outside(data,k*6,frustum.planes))continue
      const a=Math.max(k*span,start),b=Math.min(k*span+span,end)
      // Keep short gaps to avoid excessive multi-draw command processing.
      if(count&&(!multi||count===starts.length||a-starts[count-1]/unit-counts[count-1]<=span)){
        total-=counts[count-1]
        counts[count-1]=b-starts[count-1]/unit
        total+=counts[count-1]
      }else{
        starts[count]=a*unit;counts[count++]=b-a;total+=b-a
      }
    }
    stats.tested+=(end-start)/3
    if(total===end-start)return null
    if(count===0)stats.omitted++
    stats.trimmed+=(end-start-total)/3
    result.length=count;result.unit=unit
    return result
  }
  trim.reset=()=>{remaining=300000}
  return trim
}

// Use the complete attribute version, the live WebGL buffer record, and the
// exact retained order. A new GL context, disposal or an app write invalidates it.
export function reusable(stats) {
  const previous=new WeakMap()
  return (a,ids,n,buffer)=>{
    if(!buffer)return false
    let last=previous.get(a)
    if(last&&last.buffer===buffer&&last.version===a.version&&buffer.version===a.version&&last.count>=n){
      let k=0
      while(k<n&&last.ids[k]===ids[k])k++
      if(k===n){
        stats.skipped++
        stats.bytes+=a.array.BYTES_PER_ELEMENT*a.itemSize*n
        return true
      }
    }
    if(!last||n>last.ids.length)previous.set(a,last={ids:new Uint32Array(Math.max(16,n*2))})
    last.count=n;last.buffer=buffer;last.version=a.version+1
    for(let k=0;k<n;k++)last.ids[k]=ids[k]
    return false
  }
}

export function install(T,renderer,world,search) {
  if(String(T.REVISION)!=='170')return
  const q=new URLSearchParams(search)
  const stats=renderer.rcOpt={built:0,omitted:0,tested:0,trimmed:0,skipped:0,bytes:0,hidden:0}
  if(!q.has('noRanges'))renderer.rcRanges=ranges(T,renderer.extensions.has('WEBGL_multi_draw'),stats)
  if(!q.has('noReuse'))renderer.rcReuse=reusable(stats)
  if(!q.has('noHidden'))renderer.rcScope={world,stats}
}
