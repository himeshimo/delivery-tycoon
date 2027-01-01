// Compaction is local to each WebGL draw. A vehicle outside the main view can
// still cast a shadow. The CPU list remains untouched for traffic, picking and Solid.
export function visibility(T,renderer) {
  const clip=new T.Matrix4(), frustum=new T.Frustum(), storage=new WeakMap()
  const memo=new WeakMap()
  let planes=frustum.planes, kept=new Uint32Array(512)
  const seen={tested:0,rejected:0,skipped:0}
  renderer.rcVisibility=seen
  function upload(a,n,ids,send,records){
    if(renderer.rcReuse && renderer.rcReuse(a,ids,n,records.get(a)))return
    const src=a.array, size=a.itemSize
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
    } finally {a.array=src;a.clearUpdateRanges()}
  }
  renderer.rcInstances=(camera,obj,geometry,drawCount,send,records)=>{
    const count=obj.count
    let item=memo.get(obj)
    // Do not touch morph, interleaved or texture-indexed instance animation.
    if(!item){
      if(obj.morphTexture||count<2||count*drawCount<1700)return count
      const attrs=Object.values(geometry.attributes).filter(a=>a.isInstancedBufferAttribute)
      if(attrs.some(a=>a.meshPerAttribute!==1||a.count<obj.instanceMatrix.count))return count
      if(!geometry.boundingSphere)geometry.computeBoundingSphere()
      item={attrs,dirty:false}
      memo.set(obj,item)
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
    if(n===count&&!item.dirty)return count
    upload(obj.instanceMatrix,n,kept,send,records)
    if(obj.instanceColor)upload(obj.instanceColor,n,kept,send,records)
    for(const attr of item.attrs)upload(attr,n,kept,send,records)
    item.dirty=n<count
    return n
  }
}

// Independent clocks for the four native shadow cascades. Keep the nearby
// cascade live and refresh everything on a jump, a train-origin shift or zoom.
export function shadowSchedule(T,csm,camera){
 const runs=csm.lights.map(({shadow},i)=>{
  shadow.autoUpdate=i===0
  return {shadow,last:-1e6,eye:new T.Vector3(),rot:new T.Quaternion(),turn:NaN,fov:0,near:0}
 })
 return (time,turn)=>{
  let scheduled=false
  for(let i=1;i<4;i++){
   const s=runs[i], d=[0,1.25,4,11][i]
   const force=!Number.isFinite(s.turn)||Math.abs(turn-s.turn)>.0001||s.fov!==camera.fov||s.near!==camera.near
   const due=force||camera.position.distanceToSquared(s.eye)>d*d||
     1-Math.abs(camera.quaternion.dot(s.rot))>[0,.0010,.0023,.005][i]||
     time-s.last>[0,.080,.235,.52][i]
   // Keep the nearest map live. Spread the outer updates across frames.
   if(camera.rcRiding && due && !force){
    const age=time-s.last,delta=camera.position.distanceToSquared(s.eye)
    const jump=delta>4*d*d || 1-Math.abs(camera.quaternion.dot(s.rot))>.01
    if(!jump && (age<[0,.105,.30,.65][i]&&delta<d*d || scheduled&&age<[0,.17,.40,.85][i])){
     s.shadow.needsUpdate=false
     continue
    }
    scheduled=true
   }
   s.shadow.needsUpdate=due
   if(due){
    s.fov=camera.fov;s.near=camera.near;s.turn=turn
    s.last=time;s.eye.copy(camera.position);s.rot.copy(camera.quaternion)
   }
  }
 }
}
