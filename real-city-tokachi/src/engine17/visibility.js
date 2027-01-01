// REAL CITY Kawasaki 0.3.2 / native032/visibility.js
// c1277859f93bf1f19a2891fe637186081f99b604. Imported for the r160 renderer.
// Use the existing 3 m / angle gate on the near cascade. Invalidate on LOD change.
const Kawasaki17R=(()=>{
// Kawasaki 0.3.3-R 1cee5c66 / native033r/opt.mjs. Same static spans and
// GL buffer records. Installation below targets the pinned Three r160.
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

function ranges(T, multi, stats) {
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
function reusable(stats) {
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

// Compaction is local to each WebGL draw. A vehicle outside the main view can
// still cast a shadow. The CPU list remains untouched for traffic, picking and Solid.
function visibility(T,renderer) {
  const clip=new T.Matrix4(), frustum=new T.Frustum(), storage=new WeakMap()
  const memo=new WeakMap()
  const q=new URLSearchParams(typeof location==='undefined'?'':location.search)
  const stats=renderer.rcOpt={built:0,omitted:0,tested:0,trimmed:0,skipped:0,bytes:0,hidden:0}
  if(String(T.REVISION)==='160'){
    if(!q.has('noRanges'))renderer.rcRanges=ranges(T,!!renderer.extensions?.has('WEBGL_multi_draw'),stats)
    if(!q.has('noReuse'))renderer.rcReuse=reusable(stats)
  }
  let planes=frustum.planes, kept=new Uint32Array(512)
  const seen={tested:0,rejected:0,skipped:0,transfers:0,bytes:0,reused:0,savedBytes:0}
  // r160 restores full CPU arrays on context restore. Discard remembered
  // GPU prefixes even if the attribute version did not change.
  let prefixes=new WeakMap()
  renderer.domElement?.addEventListener('webglcontextrestored',()=>{prefixes=new WeakMap()})
  renderer.rcVisibility=seen
  function upload(a,n,ids,send,records){
    const src=a.array, size=a.itemSize
    // A shadow pass can see a different subset from the colour pass. A
    // prefix belongs to the GL attribute, not a camera, mesh, or frame.
    // CPU edits (needsUpdate) override it, even for an unchanged selection.
    const bytes=n*size*src.BYTES_PER_ELEMENT
    // A fresh GL buffer must receive the subset even when the caller
    // reused the original attribute. The pre-R2 probe lacks GL records.
    if(records&&renderer.rcReuse?.(a,ids,n,records.get(a))){
      seen.reused++;seen.savedBytes+=bytes
      return
    }
    let previous=records?undefined:prefixes.get(a)
    if(previous && previous.version===a.version && previous.count===n){
      let i=0
      while(i<n && previous.ids[i]===ids[i])i++
      if(i===n){
        seen.reused++;seen.savedBytes+=bytes
        return
      }
    }
    let dst=storage.get(a)
    if(!dst||dst.length!==src.length){
      dst=new src.constructor(src.length)
      storage.set(a,dst)
    }
    for(let i=0,j=0;i<n;i++){
      let pos=ids[i]*size
      const end=pos+size
      while(pos<end)dst[j++]=src[pos++]
    }
    // Buffer allocation and binding belong to the original renderer. Stream
    // only the prefix for this pass, and restore the application's typed array.
    try{
      a.array=dst
      a.clearUpdateRanges()
      a.addUpdateRange(0,n*size)
      a.needsUpdate=true
      send(a)
      seen.transfers++;seen.bytes+=bytes
      if(records)return
      if(!previous||previous.ids.length<n){
        previous={ids:new Uint32Array(a.count)}
        prefixes.set(a,previous)
      }
      for(let i=0;i<n;i++)previous.ids[i]=ids[i]
      previous.version=a.version
      previous.count=n
    } finally {a.array=src;a.clearUpdateRanges()}
  }
  function forget({target:o}){
    const item=memo.get(o)
    if(!item)return
    prefixes.delete(o.instanceMatrix)
    if(o.instanceColor)prefixes.delete(o.instanceColor)
    for(const a of item.attrs)prefixes.delete(a)
    memo.delete(o)
    o.removeEventListener('dispose',forget)
  }
  renderer.rcInstances=(camera,obj,geometry,drawCount,send,records)=>{
    const count=obj.count
    let item=memo.get(obj)
    // Do not touch morph, interleaved or texture-indexed instance animation.
    if(!item){
      if(obj.morphTexture||obj.instanceMatrix.isInterleavedBufferAttribute||count<2||count*drawCount<1700)return count
      const attrs=Object.values(geometry.attributes).filter(a=>a.isInstancedBufferAttribute)
      if(attrs.some(a=>a.meshPerAttribute!==1||a.count<obj.instanceMatrix.count))return count
      if(!geometry.boundingSphere)geometry.computeBoundingSphere()
      item={attrs,dirty:false}
      memo.set(obj,item)
      obj.addEventListener('dispose',forget)
    }
    if(!count)return 0
    if(count>kept.length)kept=new Uint32Array(count*2)
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(obj.matrixWorld)
    frustum.setFromProjectionMatrix(clip)
    const sphere=geometry.boundingSphere, {x:cx,y:cy,z:cz}=sphere.center,r=sphere.radius
    const a=obj.instanceMatrix.array
    let n=0
    for(let i=0,k=0;i<count;i++,k+=16){
      const x=a[k]*cx+a[k+4]*cy+a[k+8]*cz+a[k+12],
            y=a[k+1]*cx+a[k+5]*cy+a[k+9]*cz+a[k+13],
            z=a[k+2]*cx+a[k+6]*cy+a[k+10]*cz+a[k+14]
      const scale=Math.max(a[k]**2+a[k+1]**2+a[k+2]**2,a[k+4]**2+a[k+5]**2+a[k+6]**2,a[k+8]**2+a[k+9]**2+a[k+10]**2)
      // Motion allowance for shader-animated leaves, limbs and doors.
      const radius=r*Math.sqrt(scale)+2.25
      let j=0
      for(;j<6;j++){
        const p=planes[j],v=p.normal
        if(x*v.x+y*v.y+z*v.z+p.constant < -radius)break
      }
      if(j===6)kept[n++]=i
    }
    seen.tested+=count;seen.rejected+=count-n
    if(n===0){seen.skipped++;return 0}
    if(n===count&&!item.dirty&&!item.attrs.length)return count
    upload(obj.instanceMatrix,n,kept,send,records)
    if(obj.instanceColor)upload(obj.instanceColor,n,kept,send,records)
    for(const attr of item.attrs)upload(attr,n,kept,send,records)
    // Active count may shrink for moving traffic. Do not mark the *tail*
    // clean until every previously compacted slot is back in source order.
    item.dirty=n<obj.instanceMatrix.count
    return n
  }
}

// Independent clocks for the three Tokachi shadow cascades. Keep the nearby
// cascade live and refresh everything on a jump, a train-origin shift or zoom.
function shadowSchedule(T,csm,camera){
 const runs=csm.lights.map(({shadow},i)=>{
  shadow.autoUpdate=i===0
  return {shadow,last:-1e6,eye:new T.Vector3(),rot:new T.Quaternion(),turn:NaN,fov:0,near:0}
 })
 return (time,turn,invalidate=false)=>{
  for(let i=1;i<runs.length;i++){
   const s=runs[i], d=[0,4,11][i]
   const force=invalidate||!Number.isFinite(s.turn)||Math.abs(turn-s.turn)>.0001||s.fov!==camera.fov||s.near!==camera.near
   const due=force||camera.position.distanceToSquared(s.eye)>d*d||
     1-Math.abs(camera.quaternion.dot(s.rot))>[0,.0023,.005][i]||
     time-s.last>[0,.235,.52][i]
   s.shadow.needsUpdate=due
   if(due){
    s.fov=camera.fov;s.near=camera.near;s.turn=turn
    s.last=time;s.eye.copy(camera.position);s.rot.copy(camera.quaternion)
   }
  }
 }
}

return {visibility,shadowSchedule};
})();
