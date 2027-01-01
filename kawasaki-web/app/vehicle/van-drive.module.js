// Vehicle-local kinematics in metres, seconds, radians. No regional coordinates.
// The rendered Studio chassis has its origin halfway between the two axles.
import {Drive} from './dynamics.module.js'
import {profiles} from './profiles.module.js'

export const vanSpec=Object.freeze({
  ...profiles.durvan,code:'durvan',drive:'AT',engine:'inline3',
  dimensions:[3.39,1.475,1.88],base:2.42,track:1.28,axles:[-1.21,1.21],
  radius:[.30,.30],kg:980,riderKg:65,referenceMass:1045,
  power:2.76,brake:6.65,drag:.00072,coast:.48,creep:1.26,reverse:15/3.6,
  grip:4.35,turn:.54,bank:false,step:.095,
  sound:{idle:875,cruise:2450,red:6550,cycles:2/3},
  lamps:['head','tail','brake','left','right','reverse'],cluster:'DigitalCluster'
})
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const ease=(prev,next,k,t)=>prev+(next-prev)*(-Math.expm1(-k*t))
const rates=[0,625,345,218,162] // engine RPM per m/s, simulated 4-speed automatic
const shift=[0,6.9,12.6,20.4]

export class VanDrive{
  constructor(spec=vanSpec){
    this.spec=spec;this.km=0;this.reset()
  }
  reset(){
    Drive.prototype.reset.call(this)
    Object.assign(this,{running:true,gear:'D',wiper:false,ratio:1,rpm:this.spec.sound.idle,
      hold:.7,roll:0,shiftTimer:0,backHeld:false,autoBack:false})
  }
  setGear(g){
    if(!['P','R','N','D'].includes(g))return false
    // Permit neutral while coasting and returning to the current direction.
    const v=this.speed
    if(Math.abs(v)>.08&&(g==='P'||g==='R'&&v>0||g==='D'&&v<0))return false
    if(g!==this.gear){
      this.gear=g;this.ratio=1;this.gas=0;this.hold=.32
      this.autoBack=false;this.shiftTimer=.13
    }
    return true
  }
  setRunning(on){
    if(!on&&Math.abs(this.speed)>.08)return false
    this.running=!!on
    if(!this.running){this.setGear('P');this.gas=0}
    this.hold=.65
    return true
  }
  move(w,dt){Drive.prototype.move.call(this,w,dt)}
  advance(speed,dt,{throttle,brake,back,steer=0,slow,grade=0}){
    const p=this.spec,cap=p.maxKmh/3.6,hill=9.80665*Math.sin(clamp(grade,-.25,.25))
    // S always brakes in explicit R. In D, a fresh S press at rest gives
    // momentary reverse, matching PCX. Keep braking until stopped on release.
    if(back&&!this.backHeld&&this.gear==='D'&&this.running&&Math.abs(speed)<.055&&!brake&&!throttle){
      if(this.setGear('R'))this.autoBack=true
    }
    this.backHeld=!!back
    let v=speed,sideX=0,forwardZ=0,heading=0,distance=0
    for(let left=dt;left>1e-9;){
      const t=Math.min(left,1/120),prev=v;left-=t
      this.elapsed+=t
      this.shiftTimer=Math.max(0,this.shiftTimer-t)
      this.hold=Math.max(0,this.hold-t)
      if(this.autoBack&&!back&&Math.abs(v)<.055){
        v=0;this.gear='D';this.hold=.55;this.autoBack=false;this.gas=0
      }
      const u=Math.abs(v),ratio=u/cap
      const direction=this.gear==='D'?1:this.gear==='R'?-1:0
      const powered=direction!==0&&this.running
      const stop=!!(brake||(this.autoBack?!back:back))
      const pedal=!stop&&this.running&&(this.autoBack?back:throttle)
      if(pedal)this.hold=0
      if(stop&&u<.12)this.hold=.55
      this.gas=ease(this.gas,pedal?1:0,pedal?5:8,t)
      this.brake=ease(this.brake,stop?1:0,stop?13:16,t)
      this.braking=stop
      if(direction===1&&!this.shiftTimer){
        const load=.73+.45*this.gas
        if(this.ratio<4&&u>shift[this.ratio]*load){
          this.ratio++;this.shiftTimer=.21
        }else if(this.ratio>1&&u<shift[this.ratio-1]*load*.70){
          this.ratio--;this.shiftTimer=.14
        }
      }
      const creep=p.creep*(direction===-1?.75:1)
      const creepForce=clamp((creep-direction*v)*1.16,0,1.24)*(1-this.gas)
      const thrust=(direction===-1?1.44:p.power*(1-.42*ratio**1.6))*this.gas
      const engine=powered&&!stop?direction*(creepForce+thrust*(this.shiftTimer>0?.78:1))*p.referenceMass/(p.kg+p.riderKg):0
      const loss=.11+p.drag*u*u+(powered?p.coast*(1-this.gas)*Math.min(1,u/3):0)
      const friction=loss+p.brake*this.brake*(.5+.5*Math.min(1,u/2.2))
      if(this.gear==='P'||(this.hold>0||stop)&&u<.055)v=0
      else{
        const free=v+(engine-hill)*t
        v=Math.sign(free)*Math.max(0,Math.abs(free)-friction*t)
        if(powered&&direction*v<0&&direction*prev>=0)v=0 // hill hold
        const target=slow?30/3.6:cap
        if(v>target)v=Math.max(target,prev-1.8*t)
        v=clamp(v,-p.reverse,cap)
        if(stop&&Math.abs(v)<.055)v=0
      }
      const limit=Math.min(p.turn,Math.atan2(p.base*p.grip,Math.max(.02,v*v)))
      const oldSteer=this.steer
      this.steer=clamp(ease(this.steer,-clamp(steer,-1,1)*limit,7.5-3*ratio,t),-limit,limit)
      const ds=(prev+v)*.5*t
      this.spin=v*Math.tan(this.steer)/p.base
      const yaw=ds*Math.tan((oldSteer+this.steer)*.5)/p.base,mid=heading+.5*yaw
      // Rear axle follows the bicycle model. Offset to the Studio centre.
      const offset=p.base*.5*yaw
      sideX+=ds*Math.sin(mid)+offset*Math.cos(mid)
      forwardZ+=ds*Math.cos(mid)-offset*Math.sin(mid)
      distance+=ds;heading+=yaw
      this.roll=ease(this.roll,-clamp(v*this.spin*.012,-.052,.052),6,t)
      this.dive=ease(this.dive,clamp((prev-v)/t*.006,-.027,.048),9,t)
      this.load=ease(this.load,powered?clamp(this.gas*(1+.29*hill*direction-.16*ratio),0,1):0,6,t)
      const revs=powered?Math.max(p.sound.idle,u*rates[this.ratio]+this.gas*310)+
        Math.max(0,1-u/5)*this.gas*980:p.sound.idle+this.gas*3100
      this.rpm=ease(this.rpm,this.running?Math.min(p.sound.red,revs):0,10,t)
    }
    Object.assign(this,{spin:v*Math.tan(this.steer)/p.base,side:sideX,forward:forwardZ,
      heading,distance,speed:v,freeSpeed:v,flash:this.elapsed%.74<.39})
    return v
  }
}

// FL, FR, RL, RR order. height residuals represent independent suspension
// travel after fitting a support plane. Never bridge a jump to another deck.
export function sampleVan(w,floor,out={}){
  const {at,face}=w,s=Math.sin(face),c=Math.cos(face)
  const heights=out.heights??(out.heights=[0,0,0,0])
  const residual=out.residual??(out.residual=[0,0,0,0])
  let grade=0,bank=0,valid=!!w.grounded
  const {base,track}=vanSpec
  for(let pass=0;pass<2;pass++){
    const h=base*.5*Math.cos(grade),half=track*.5*Math.cos(bank)
    for(let i=0;i<4;i++){
      const side=i%2?half:-half
      const f=(i<2?h:-h)-side*Math.tan(bank)*Math.sin(grade)
      const y=floor(at.x+s*f-c*side,at.z+c*f+s*side)
      if(!Number.isFinite(y)||Math.abs(y-at.y)>.35||!w.grounded){
        valid=false;heights[i]=at.y
      }else heights[i]=y
    }
    out.front=(heights[0]+heights[1])*.5
    out.rear=(heights[2]+heights[3])*.5
    grade=Math.atan2(out.front-out.rear,2*h)
    bank=Math.atan2((heights[1]-heights[0]+heights[3]-heights[2])*.5,2*half*Math.cos(grade))
    bank=clamp(bank,-.095,.095)
  }
  out.y=(out.front+out.rear)*.5;out.grade=grade;out.bank=bank
  const rise=.5*track*Math.sin(bank)*Math.cos(grade)
  for(let i=0;i<4;i++){
    const d=heights[i]-(i<2?out.front:out.rear)-(i%2?rise:-rise)
    residual[i]=clamp(d,-.105,.105)
    if(Math.abs(d)>.105)valid=false
  }
  out.valid=valid
  return out
}

// Bumper, flank and roof probes supplement native train, crossing and centre
// contacts. solid.push mutates only the scratch vector. Test each motion slice.
export function vanBlocked(w,oldX=w.at.x,oldZ=w.at.z){
  const {at,body,solid,face}=w,dx=at.x-oldX,dz=at.z-oldZ
  const s=Math.sin(face),c=Math.cos(face)
  const road=w.scooter?.contact
  const slope=Math.tan(road?.grade||0),cross=Math.tan(road?.bank||0)
  const sideMotion=dz*s-dx*c
  const dir=w.pace<0?-1:1
  // Sample both tyres across a short longitudinal interval. Comparing the two
  // samples rather than the chassis height allows sloping bridge approaches.
  for(let i=-1;i<=1;i+=2){
    const side=i*vanSpec.track*.5,along=dir*1.30
    const x=at.x+s*along-c*side,z=at.z+c*along+s*side
    const h=at.y+along*slope+side*cross
    const y=Math.max(w.ground(x,z),solid.floor(x,z,h+.32))
    if(y>h+vanSpec.step){
      const u=x-dir*.32*s,v=z-dir*.32*c
      const earlier=Math.max(w.ground(u,v),solid.floor(u,v,h+.32))
      if(y>earlier+vanSpec.step)return true
    }
  }
  for(let row=-1;row<=1;row++){
    const f=row*dir*1.01
    const x=at.x+f*s,z=at.z+f*c,h=at.y+f*slope
    if(row===1&&solid.ceiling?.(x,z,h+.95)<h+vanSpec.dimensions[2])return true
    for(let layer=0;layer<2;layer++){
      const radius=layer?.60:.73
      body.set(x,h+(layer?1.275:.86),z)
      if(solid.push(body,radius)>.001&&(body.x-x)*dx+(body.z-z)*dz<=0)return true
    }
  }
  for(let side=-1;side<=1;side+=2){
    // Square front corners missed by the rounded flank probes.
    for(let end=1;end>=-1;end-=2){
      if(end<0&&side*sideMotion<=0)continue
      const f=1.46*dir*end,r=.513*side
      const x=at.x+s*f-c*r,z=at.z+c*f+s*r
      body.set(x,at.y+f*slope+r*cross+.43,z)
      if(solid.push(body,.226)>.001&&(body.x-x)*dx+(body.z-z)*dz<=0)return true
    }
  }
  return false
}

// Extra clearance for the longer front overhang, with lane and height checks
// to avoid stopping for vehicles on a different bridge deck.
export function vanHeadway(traffic,w,dt){
  const {at,face,pace}=w
  if(!traffic||!(dt>0&&pace>0))return pace
  const s=Math.sin(face),c=Math.cos(face)
  let cap=pace
  for(let i=0;i<traffic.cars.length;i++){
    const car=traffic.cars[i]
    if(car.gone)continue
    const lane=traffic.lanes[car.lane]
    if(!lane)continue
    const [cx,cz,r]=lane.box
    if(Math.abs(cx-at.x)>r+62||Math.abs(cz-at.z)>r+62)continue
    const [x,z]=traffic.point(car,car.s)
    const dx=x-at.x,dz=z-at.z,d=dx*s+dz*c
    if(d<=0||d>60||Math.abs(dx*c-dz*s)>1.68)continue
    const [a,b]=traffic.point(car,car.s+.5)
    const n=Math.hypot(a-x,b-z)
    if(n<.001)continue
    const cosine=((a-x)*s+(b-z)*c)/n
    if(cosine<.70||Math.abs(dx*(b-z)-dz*(a-x))>1.84*n)continue
    const deck=traffic.rcDeck?traffic.rcDeck(lane,x,z):lane.deck
    const y=(deck==null?null:traffic.overpasses?.height(deck,x,z))
      ??traffic.ramps?.at(x,z)??(traffic.terrain.roadAt(x,z)??w.ground?.(x,z))+(lane.rcApron?.([x,z])??0)
    if(!Number.isFinite(y)||Math.abs(y-at.y)>Math.min(3.4,.55+d*.105))continue
    const front=Math.max(0,(car.v??car.speed??0)*cosine)
    const gap=Math.max(0,d-(car.half??2)-vanSpec.dimensions[0]*.5-1.5)
    if(gap<=.1&&front<.05)return 0
    const desired=front+(gap-pace*.96)/1.25
    cap=Math.min(cap,Math.max(desired,pace-dt*5.4),Math.sqrt(front*front+9*gap),gap/dt)
  }
  return cap<.035&&cap<pace?0:cap
}
