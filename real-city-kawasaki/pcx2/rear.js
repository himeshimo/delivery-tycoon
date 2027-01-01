import * as T from 'three'
// Reproject only the original glass. Both cameras live in render-space.
const profiles={light:[144,80,4,54],standard:[256,144,8,85],high:[448,252,16,135]}
export class RearViews {
  constructor(bike,spec){
    Object.assign(this,{bike,spec,slots:[],frames:0,last:-Infinity,quality:'off'})
    this.cam=new T.PerspectiveCamera(spec.fov,16/9,.085,95)
    this.orientation=new T.Quaternion()
    this.aim=new T.Vector3()
    const root=bike.root
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      if(!o.isMesh||!/^MirrorGlass(?:_\d+)?$/.test(o.name))return
      const geometry=o.geometry.clone(),p=geometry.attributes.position
      geometry.computeBoundingBox()
      const box=geometry.boundingBox,mid=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3())
      const side=Math.sign(root.worldToLocal(o.localToWorld(mid.clone())).x)
      const uv=[]
      for(let i=0;i<p.count;i++){
        const u=(p.getX(i)-mid.x)/span.x,v=(p.getY(i)-mid.y)/span.y
        // Rear camera looks down local +Z, screen right is bike left. Reverse U once.
        const k=(1+spec.convex*2*(u*u+v*v))/(1+spec.convex)
        uv.push(.5-u*k,.5+v*k)
      }
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      const rt=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,generateMipmaps:false})
      const face=new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide,color:0xf1f8ff})
      this.slots.push({o,side,geometry,old:o.geometry,material:o.material,face,rt,mid})
    })
    if(this.slots.length!==2||this.slots[0].side===this.slots[1].side)throw Error('PCX mirror mount mismatch')
  }
  update(renderer,scene,now,quality,drive){
    if(!profiles[quality])quality='off'
    const init=this.quality!==quality
    if(init){
      this.quality=quality
      for(const a of this.slots){
        if(quality==='off'){a.o.material=a.material;a.o.geometry=a.old;a.rt.dispose()}
        else{a.rt.setSize(...profiles[quality].slice(0,2));a.o.material=a.face;a.o.geometry=a.geometry}
      }
    }
    if(quality==='off')return
    const [,,fps,far]=profiles[quality]
    const delta=now-(this.previous||now);this.previous=now
    this.visits=(this.visits||0)+1
    const stride=quality==='high'?1:quality==='standard'?2:4
    if(!init&&(now-this.last<500/fps-1||this.visits<stride))return
    this.visits=0
    const {cam,bike,spec,orientation,aim}=this
    const target=renderer.getRenderTarget(),shadow=renderer.shadowMap,auto=shadow.autoUpdate,
      dirty=shadow.needsUpdate,clear=renderer.autoClear,visible=bike.root.visible
    try{
      shadow.autoUpdate=false;shadow.needsUpdate=false;renderer.autoClear=true
      bike.root.updateWorldMatrix(true,false);bike.root.visible=false
      bike.root.getWorldQuaternion(orientation)
      cam.far=far;cam.updateProjectionMatrix()
      cam.up.set(0,1,0).applyQuaternion(bike.root.getObjectByName('Lean').quaternion).applyQuaternion(orientation)
      for(let i=0;i<(init?2:1);i++){
        const a=this.slots[this.frames%2]
        cam.position.copy(a.mid);a.o.localToWorld(cam.position)
        const yaw=a.side*spec.angle+drive.steer*spec.steer
        aim.set(Math.sin(yaw),-spec.down+drive.lean*a.side*.14,Math.cos(yaw))
        cam.lookAt(aim.applyQuaternion(orientation).add(cam.position))
        renderer.setRenderTarget(a.rt);renderer.render(scene,cam)
        this.frames++
      }
      this.last=now
    }finally{
      renderer.setRenderTarget(target);renderer.autoClear=clear;shadow.autoUpdate=auto
      shadow.needsUpdate=dirty;bike.root.visible=visible
    }
  }
}
