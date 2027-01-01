import * as T from 'three'

// Pixel size, target refresh rate per surface, far clip, minimum spacing in frames.
const profiles={
  light:[144,80,4,48,3],
  standard:[256,144,8,80,2],
  high:[384,216,16,110,1]
}

// The asset has two identically named door glasses. Match by local side
// before city placement. The centre lens sees the actual cabin and liftgate.
export const vanMirrors=Object.freeze({
  fov:38,down:.117,steer:0,convex:.16,
  mounts:Object.freeze([
    {name:'Mirror',side:-1,yaw:-.224},
    {name:'Mirror',side:1,yaw:.205},
    {name:'Interior mirror',side:0,yaw:0,fov:10.4,down:.057,convex:.024,cabin:true,exposure:2.1}
  ].map(Object.freeze))
})

// A mount may describe a door or cabin mirror. Glass position remains model derived.
export class RearViews {
  constructor(bike,spec){
    Object.assign(this,{bike,spec,slots:[],frames:0,last:-Infinity,quality:'off',
      previous:0,meanMs:24,credit:0,pending:0,next:0,visits:0})
    this.cam=new T.PerspectiveCamera(spec.fov,16/9,.085,95)
    this.orientation=new T.Quaternion()
    this.aim=new T.Vector3()
    this.frustum=new T.Frustum()
    this.projection=new T.Matrix4()
    this.chunks=[]
    this.wasVisible=[]
    const root=bike.root
    this.lean=root.getObjectByName('Lean')
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      if(!o.isMesh)return
      const name=(o.userData.name||o.name).replace(/_\d+$/,'').replaceAll('_',' ')
      if(spec.mounts?!spec.mounts.some(m=>m.name===name):name!=='MirrorGlass')return
      const geometry=o.geometry.clone(),p=geometry.attributes.position
      geometry.computeBoundingBox()
      const box=geometry.boundingBox,mid=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3())
      const x=root.worldToLocal(o.localToWorld(mid.clone())).x
      const side=Math.abs(x)<.05?0:Math.sign(x)
      const mount=spec.mounts?.find(m=>m.name===name&&m.side===side)
      if(spec.mounts&&!mount)throw Error('Unmatched vehicle mirror: '+name)
      const convex=mount?.convex??spec.convex
      const uv=[]
      for(let i=0;i<p.count;i++){
        const u=(p.getX(i)-mid.x)/span.x,v=(p.getY(i)-mid.y)/span.y
        // Rear camera looks down local +Z, screen right is bike left. Reverse U once.
        const k=(1+convex*2*(u*u+v*v))/(1+convex)
        uv.push(.5-u*k,.5+v*k)
      }
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      const rt=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,generateMipmaps:false})
      const face=new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide,color:0xf1f8ff})
      // Compensate for the liftgate tint at the reflecting surface only.
      // Leave the glazing and the view through it completely intact.
      face.color.multiplyScalar(mount?.exposure??1)
      this.slots.push({o,side,geometry,old:o.geometry,material:o.material,face,rt,mid,
        cabin:!!mount?.cabin,aspect:mount?span.x/span.y:16/9,frames:0,last:-Infinity,
        yaw:mount?.yaw??side*spec.angle,steer:mount?.steer??spec.steer,
        down:mount?.down??spec.down,fov:mount?.fov??spec.fov})
    })
    if(!this.slots.length||this.slots.length!==(spec.mounts?.length??2)||
      new Set(this.slots.map(a=>a.side)).size!==this.slots.length)throw Error('Vehicle mirror mount mismatch')
  }
  release(){
    for(const a of this.slots){
      a.o.material=a.material;a.o.geometry=a.old
      a.rt.dispose()
    }
    this.quality='off'
    this.pending=0
  }
  dispose(){
    this.release()
    for(const a of this.slots){a.geometry.dispose();a.face.dispose()}
    this.slots.length=0
  }
  // Call after the primary pass so dynamic transforms and shadow maps are current.
  // The next main frame samples the last complete image. No main-pass quality changes.
  update(renderer,scene,now,quality,drive,primary){
    if(!this.slots.length)return
    if(!Object.hasOwn(profiles,quality))quality='off'
    if(this.quality!==quality){
      this.quality=quality
      this.previous=0;this.credit=0;this.visits=0
      this.pending=this.slots.length
      if(quality==='off')this.release()
    }
    if(quality==='off')return
    const [width,height,hz,far,stride]=profiles[quality]
    const dt=this.previous?Math.max(0,Math.min(125,now-this.previous)):0
    this.previous=now
    if(dt>0)this.meanMs+=.12*(dt-this.meanMs)
    // One new surface per pass, including startup and quality changes. Avoid catch-up
    // bursts after tab sleep or a slow chunk. Carry the fractional remainder at 60 Hz.
    let active=0,index=-1
    // Prime each target once. Thereafter spend the refresh budget only on
    // visible glass, refreshing a newly exposed surface on the next frame.
    const cull=primary&&this.spec.mounts
    if(cull)this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(primary.projectionMatrix,primary.matrixWorldInverse))
    for(let n=0;n<this.slots.length;n++){
      const i=(this.next+n)%this.slots.length,a=this.slots[i]
      const shown=!cull||this.frustum.intersectsObject(a.o)
      if(shown&&!a.shown)a.stale=true
      a.shown=shown
      if(!shown&&!this.pending)continue
      if(index<0||(!this.pending&&a.stale&&!this.slots[index].stale))index=i
      active++
    }
    if(!active)return
    const a=this.slots[index]
    const interval=Math.max(1000/(hz*active),this.meanMs*(stride+Math.max(0,Math.min(.85,(this.meanMs-35)/48))))
    this.credit=Math.min(this.credit+dt,interval*1.5)
    this.visits++
    if(!this.pending&&!a.stale&&(this.credit<interval-.5||this.visits<stride))return
    this.credit=this.pending?0:Math.max(0,this.credit-interval)
    this.visits=0
    const {cam,bike,orientation,aim,town,chunks,wasVisible}=this
    // Preserve square door optics and the wide, shallow centre mirror.
    a.rt.setSize(Math.min(width,Math.round(height*a.aspect)),Math.min(height,Math.round(width/a.aspect)))
    const target=renderer.getRenderTarget(),shadow=renderer.shadowMap,auto=shadow.autoUpdate,
      dirty=shadow.needsUpdate,clear=renderer.autoClear,visible=bike.root.visible,
      update=scene.matrixWorldAutoUpdate
    try{
      shadow.autoUpdate=false;shadow.needsUpdate=false;renderer.autoClear=true
      scene.matrixWorldAutoUpdate=false
      if(a.cabin){
        for(const b of this.slots){b.visible=b.o.visible;b.o.visible=false}
      }else bike.root.visible=false
      // The van's suspension and roll are applied below the vehicle root.
      orientation.setFromRotationMatrix(this.spec.mounts?bike.model.matrixWorld:bike.root.matrixWorld)
      cam.position.copy(a.mid).applyMatrix4(a.o.matrixWorld)
      if(cam.far!==far||cam.fov!==a.fov||cam.aspect!==a.aspect){
        cam.far=far;cam.fov=a.fov;cam.aspect=a.aspect;cam.updateProjectionMatrix()
      }
      cam.up.set(0,1,0)
      if(this.lean&&!this.spec.mounts)cam.up.applyQuaternion(this.lean.quaternion)
      cam.up.applyQuaternion(orientation)
      const yaw=a.yaw+(drive.steer??0)*a.steer
      aim.set(Math.sin(yaw),-a.down+(drive.lean??0)*a.side*.14,Math.cos(yaw))
      cam.lookAt(aim.applyQuaternion(orientation).add(cam.position))
      // Keep the host's layers, multi-draw ranges and actor frustum tests. Only the
      // city chunk filter needs an explicit second view. The host can skip hidden
      // transforms in the primary pass, so refresh just the newly exposed chunks.
      if(town){
        for(const {group,box} of town.chunks.values()){
          if(!box)continue
          chunks.push(group);wasVisible.push(group.visible)
        }
        town.hide(cam)
        for(let i=0;i<chunks.length;i++)
          if(!wasVisible[i]&&chunks[i].visible)chunks[i].updateMatrixWorld(true,renderer.rcScope)
      }
      renderer.setRenderTarget(a.rt);renderer.render(scene,cam)
      a.o.material=a.face;a.o.geometry=a.geometry
      a.stale=false;a.last=now;a.frames++
      this.next=(index+1)%this.slots.length
      if(this.pending)this.pending--
      this.frames++;this.last=now
    }finally{
      for(let i=0;i<chunks.length;i++)chunks[i].visible=wasVisible[i]
      chunks.length=wasVisible.length=0
      if(a.cabin)for(const b of this.slots)b.o.visible=b.visible
      scene.matrixWorldAutoUpdate=update;bike.root.visible=visible
      renderer.setRenderTarget(target);renderer.autoClear=clear
      shadow.autoUpdate=auto;shadow.needsUpdate=dirty
    }
  }
}
