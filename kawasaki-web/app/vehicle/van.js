import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VehicleLibrary} from './studio.js'
import {VanDrive,vanSpec,vanHeadway,sampleVan} from './van-drive.module.js'
import {createCockpit} from './cockpit.js'
import {vanMirrors} from './rear.js'

function geometryCount(node){
  let meshes=0,triangles=0
  node.traverse(o=>{
    if(o.isMesh){
      meshes++
      triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
    }
  })
  return {meshes,triangles}
}

export async function loadVan(){
  const raw=await new GLTFLoader().loadAsync(new URL('DURVAN.glb',import.meta.url).href)
  const studio=VehicleLibrary.fromGLB(raw)
  const before=geometryCount(studio.model)
  const controls=createCockpit(studio)
  if(!new URLSearchParams(location.search).has('rawVehicle'))VehicleLibrary.combine(studio.model)
  const after=geometryCount(studio.model)
  if(after.triangles!==before.triangles)throw Error('DURVAN geometry mismatch')
  studio.batch={before,after}
  return new Van(studio,controls)
}

class Van{
  constructor(studio,controls){
    this.van=true
    this.riderHidden=true
    this.bike=studio
    this.root=studio.root
    this.cockpit=controls
    this.drive=new VanDrive({...vanSpec,mirrors:vanMirrors})
    this.time=36000
    this.contact={grade:0,valid:false}
    const {eye,look,fov}=studio.model.userData
    this.head=new T.Vector3(...eye)
    this.fov=fov
    this.pitch=Math.atan2(eye[1]-look[1],eye[2]-look[2])-.078
    this.wheels=['SteerFL','SteerFR','AxleRL','AxleRR'].map(name=>{
      const node=studio.model.getObjectByName(name)
      if(node?.parent!==studio.model)throw Error('Axle pivot not found: '+name)
      return {node,rest:node.position.clone()}
    })
    this.inverse=new T.Quaternion()
    const mats=new Set()
    this.root.traverse(o=>{if(o.isMesh)mats.add(o.material)})
    this.materials=Array.from(mats)
  }
  adjust({height=0,slide=0,fov=71}){
    this.head.fromArray(this.bike.model.userData.eye)
    this.head.y+=height/100
    this.head.z-=slide/100
    this.fov=fov
  }
  eye(out){
    // Attenuate suspension movement at the driver's head. Never orbit the pivot.
    out.copy(this.head)
    out.y+=.25*this.bike.model.position.y
    return out.applyQuaternion(this.root.quaternion).add(this.root.position)
  }
  control(w,dt,ahead,right,slow,brake){
    const d=this.drive
    w.pace=d.advance(w.pace,dt,{throttle:ahead>0,back:ahead<0,steer:right,slow,
      brake:brake||this.pause,grade:this.contact.grade})
    if(w.pace>0){
      const safe=Math.max(0,Math.min(w.rcFrontLimit?.(w,dt)??Infinity,vanHeadway(w.rcTraffic,w,dt)))
      if(safe<w.pace){w.pace=safe;d.braking=true}
    }
    w.braking=d.braking;w.bend=d.steer;w.lean=0
    d.move(w,dt)
  }
  step(w,dt,went,floor){
    const p=sampleVan(w,floor,this.contact),d=this.drive
    this.root.position.set(w.at.x,p.y,w.at.z)
    this.root.rotation.set(p.grade,w.face+Math.PI,p.bank,'YXZ')
    w.tilt=-p.grade
    d.travel=went;d.speed=dt>0?went/dt:0;d.km+=Math.abs(went)/1000
    const fmt=n=>String(Math.floor(n)).padStart(2,'0')
    const clock=fmt(this.time/3600%24)+':'+fmt(this.time/60%60)
    const night=!!window.rcNight, body=this.bike.model
    this.bike.apply({speed:3.6*d.speed,steer:d.steer*180/Math.PI,lean:0,clock,
      odometer:d.km,signal:d.turn,highBeam:d.beam,head:night,brake:w.braking,wiper:d.wiper,night},dt)
    body.rotation.set(-d.dive/vanSpec.base,0,d.roll)
    body.position.y=-d.dive*.44
    this.inverse.copy(body.quaternion).invert()
    for(let i=0;i<4;i++){
      const {node,rest}=this.wheels[i]
      node.position.copy(rest).sub(body.position)
      node.position.y+=p.residual[i]/(Math.cos(p.grade)*Math.cos(p.bank))
      node.position.applyQuaternion(this.inverse)
    }
    this.cockpit({drive:d,clock,night,dt,walker:w})
  }
}
