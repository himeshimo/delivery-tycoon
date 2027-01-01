// REAL CITY Kawasaki 0.3.2 / native032/visibility.js
// c1277859f93bf1f19a2891fe637186081f99b604. Imported for the r160 renderer.
// Use the existing 3 m / angle gate on the near cascade. Invalidate on LOD change.
const Kawasaki17R=(()=>{
// Compaction is local to each WebGL draw. A vehicle outside the main view can
// still cast a shadow. The CPU list remains untouched for traffic, picking and Solid.
function visibility(T,renderer) {
  const clip=new T.Matrix4(), frustum=new T.Frustum(), storage=new WeakMap()
  const memo=new WeakMap()
  let planes=frustum.planes, kept=new Uint32Array(512)
  const seen={tested:0,rejected:0,skipped:0,transfers:0,bytes:0,reused:0,savedBytes:0}
  // r160 restores full CPU arrays on context restore. Discard remembered
  // GPU prefixes even if the attribute version did not change.
  let prefixes=new WeakMap()
  renderer.domElement?.addEventListener('webglcontextrestored',()=>{prefixes=new WeakMap()})
  renderer.rcVisibility=seen
  function upload(a,n,ids,send){
    const src=a.array, size=a.itemSize
    // A shadow pass can see a different subset from the colour pass. A
    // prefix belongs to the GL attribute, not a camera, mesh, or frame.
    // CPU edits (needsUpdate) override it, even for an unchanged selection.
    const bytes=n*size*src.BYTES_PER_ELEMENT
    let previous=prefixes.get(a)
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
  renderer.rcInstances=(camera,obj,geometry,drawCount,send)=>{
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
    upload(obj.instanceMatrix,n,kept,send)
    if(obj.instanceColor)upload(obj.instanceColor,n,kept,send)
    for(const attr of item.attrs)upload(attr,n,kept,send)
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
