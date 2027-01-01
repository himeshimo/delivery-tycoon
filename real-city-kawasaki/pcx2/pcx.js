// Personal Kawasaki adapter. All Studio geometry and mechanisms come from the local release.
import {Drive,pcx} from './dynamics.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VehicleLibrary} from './studio.js'

const Y=new T.Vector3(0,1,0), flip=new T.Quaternion().setFromAxisAngle(Y,Math.PI)
const RAD=180/Math.PI
export async function loadPCX(){
  const gltf=await new GLTFLoader().loadAsync(new URL('PCX-125.glb',import.meta.url).href)
  return new PCX(VehicleLibrary.fromGLB(gltf))
}

class PCX {
  constructor(vehicle){
    this.bike=vehicle
    this.drive=new Drive(pcx)
    this.time=36000
    this.front=vehicle.axles.WheelF.node
    this.frontAt=this.front.position.clone()
    this.fork=vehicle.model.position.clone()
    this.root=vehicle.root
    const spec=vehicle.model.userData
    const {base}=vehicle.def
    if(spec.wheelbase!==base||vehicle.contacts().some(h=>!Number.isFinite(h)))throw Error('PCX axle metadata missing')
    this.base=base
    this.seat=spec.seat[1]
    this.fov=spec.fov
    this.head=new T.Vector3(...spec.eye)
    this.pitch=Math.atan2(spec.eye[1]-spec.look[1],spec.eye[2]-spec.look[2])
    this.seatOffset=new T.Vector3(spec.seat[0],0,spec.seat[2])
    this.steer=vehicle.axles.Steer.node
    this.lean=this.root.getObjectByName('Lean')
    this.materials=[...new Set((()=>{
      const mats=[]
      this.root.traverse(o=>{if(o.isMesh)mats.push(o.material)})
      return mats
    })())]
    this.grips={left:new T.Vector3(),right:new T.Vector3()}
    this.gripLocal={}
    this.frame=new T.Matrix4()
    this.localMatrix(this.steer,this.lean).invert()
    for(const side in this.grips){
      // Centre of grip on the studio model, in unsteered frame.
      this.gripLocal[side]=new T.Vector3(side==='left'?-.29:.29,.9525,-.1584).applyMatrix4(this.frame)
    }
    this.contact={front:0,rear:0,bank:0,grade:0,valid:false}
  }
  localMatrix(node,parent){
    this.frame.identity()
    for(let n=node;n!==parent;n=n.parent){n.updateMatrix();this.frame.premultiply(n.matrix)}
    return this.frame
  }
  eye(out){
    out.copy(this.head);out.y-=this.drive.dive*.44
    return out.applyQuaternion(this.lean.quaternion).add(this.lean.position)
      .applyQuaternion(this.root.quaternion).add(this.root.position)
  }
  control(w,dt,ahead,right,slow,brake){
    const d=this.drive
    w.pace=d.advance(w.pace,dt,{throttle:ahead>0,back:ahead<0,steer:right,slow,brake,grade:this.contact.grade})
    w.braking=d.braking
    if(w.rcFrontLimit&&w.pace>0){
      const safe=Math.max(0,w.rcFrontLimit(w,dt))
      if(safe<w.pace){w.pace=safe;w.braking=true}
    }
    w.bend=d.steer;w.lean=d.lean
    if(w.grounded)w.face+=dt*w.pace*Math.tan(d.steer)/this.base
    w.velocity.x=Math.sin(w.face)*w.pace;w.velocity.z=Math.cos(w.face)*w.pace
  }
  step(w,dt,went,floor){
    const {face,at,grounded,lean,bend,braking}=w
    const s=Math.sin(face),c=Math.cos(face),half=this.base/2
    let valid=grounded
    const sample=(forward,right=0)=>{
      if(!grounded)return at.y
      const y=floor(at.x+s*forward-c*right,at.z+c*forward+s*right)
      if(!Number.isFinite(y)||Math.abs(y-at.y)>.22){valid=false;return at.y}
      return y
    }
    // Project nominal axle spacing into XZ; resample at the projected contacts.
    const h=half*Math.cos(w.tilt)
    const front=sample(h),rear=sample(-h)
    const grade=Math.atan2(front-rear,2*h)
    const cross=sample(0,.21)-sample(0,-.21)
    const bank=Math.abs(cross)<.04?Math.atan2(cross,.42):0
    Object.assign(this.contact,{front,rear,grade,bank,valid})
    w.tilt=-grade
    this.root.position.set(at.x,(front+rear)*.5,at.z)
    this.root.rotation.set(grade,face+Math.PI,bank,'YXZ')
    const d=this.drive
    d.travel=went;d.speed=dt>0?went/dt:0;d.km+=Math.abs(went)/1000
    const fmt=n=>String(Math.floor(n)).padStart(2,'0')
    const clock=fmt(this.time/3600%24)+':'+fmt(this.time/60%60)
    // Restore the suspension before Studio fits both tyre envelopes.
    const body=this.bike.model
    body.position.copy(this.fork);body.rotation.x=0
    this.front.position.copy(this.frontAt)
    this.bike.apply({speed:3.6*d.speed,lean:lean*RAD,steer:bend*RAD,clock,odometer:d.km,
      signal:d.turn,highBeam:d.beam,head:true,night:!!window.rcNight,brake:braking},dt)
    // Mild fork compression, pitching the body about the rear contact.
    body.rotation.x=-d.dive/this.base
    body.position.y-=d.dive*.5
    this.front.position.y+=d.dive
    // Studio's Lean contains tyre-envelope correction as well as rider roll.
    const rider=w.avatar.root
    rider.position.copy(this.seatOffset).applyQuaternion(this.lean.quaternion).add(this.lean.position)
      .applyQuaternion(this.root.quaternion).add(this.root.position)
    rider.quaternion.copy(this.root.quaternion).multiply(this.lean.quaternion).multiply(flip)
    this.localMatrix(this.steer,this.lean)
    for(const side in this.grips)this.grips[side].copy(this.gripLocal[side]).applyMatrix4(this.frame)
      .sub(this.seatOffset).applyQuaternion(flip)
  }
}
