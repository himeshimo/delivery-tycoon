import {pcx} from './profiles.module.js'
export {pcx,profiles} from './profiles.module.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const ease=(a,b,k,t)=>a+(b-a)*(-Math.expm1(-k*t))
export class Drive{
  constructor(spec=pcx){
    if(spec.drive!=='CVT'||!spec.base||!spec.sound)throw new TypeError('A complete CVT profile is required')
    this.spec=spec;this.km=0;this.reset()
  }
  reset(){
    Object.assign(this,{gas:0,brake:0,dive:0,load:0,rpm:0,steer:0,lean:0,spin:0,stopping:false,
      turn:'off',horn:false,beam:false,braking:false,elapsed:0,flash:false,speed:0,travel:0,distance:0,heading:0,freeSpeed:0,side:0,forward:0})
  }
  advance(speed,dt,{throttle,brake,back,steer,slow,grade=0}){
    const p=this.spec,cap=p.maxKmh/3.6
    // S brakes to a stop. Release and press again to push backwards.
    if(!back)this.stopping=false
    if(back&&speed>.03)this.stopping=true
    const stop=brake||this.stopping||back&&speed>0||throttle&&speed<0
    // Integrate local displacement before collision sampling, independently of render cadence.
    let v=speed,spin=speed*Math.tan(this.steer)/p.base
    let sideX=0,forwardZ=0,heading=0,distance=0
    for(let left=dt;left>1e-8;){
      const t=Math.min(left,1/120),previous=v;left-=t
      this.elapsed+=t
      this.gas=ease(this.gas,!stop&&throttle?1:0,throttle?4.8:8,t)
      this.brake=ease(this.brake,stop?1:0,stop?12:15,t)
      const u=Math.abs(v),ratio=u/p.curveSpeed,hill=9.80665*Math.sin(clamp(grade,-.25,.25))
      const clutch=clamp((this.gas-.06)/.82,0,1)
      const target=slow?30/3.6:cap
      const force=p.power*clutch*(1+.1*Math.sin(Math.min(ratio*5,Math.PI))-.57*ratio**1.6)
      const loss=.14+p.drag*u*u+p.coast*(1-this.gas)*Math.min(u,1.6)
      const braking=p.brake*this.brake*(.5+.5*Math.min(1,u/2.4))
      if(v<0||back&&!stop){
        v=stop?Math.min(0,v+t*(braking+.85)):back?Math.max(-1.15,v-t*1.12):Math.min(0,v+t*1.4)
      }else{
        const a=(stop?0:force)*p.referenceMass/(p.kg+p.riderKg)-loss-hill-braking
        const governed=v>target?Math.min(a,-1.65):Math.min(a,Math.max(0,(target-v)*1.65))
        v=clamp(v+t*governed,0,cap)
        if((stop||!throttle&&this.gas<.08)&&v<.055)v=0
      }
      const side=Math.min(p.turn,Math.atan2(p.base*p.grip,Math.max(.02,v*v)))
      this.steer=clamp(ease(this.steer,-steer*side,steer?7-3*ratio:10,t),-side,side)
      this.spin=v*Math.tan(this.steer)/p.base
      const ds=(previous+v)*.5*t,turn=(spin+this.spin)*.5*t,mid=heading+.5*turn
      sideX+=ds*Math.sin(mid);forwardZ+=ds*Math.cos(mid)
      distance+=ds;heading+=turn;spin=this.spin
      this.lean=ease(this.lean,p.bank?Math.atan2(v*this.spin,9.80665):0,7,t)
      this.dive=ease(this.dive,.027*this.brake*clamp(u/2.7,0,1),10,t)
      this.load=ease(this.load,clamp(this.gas*(1+.28*hill-.25*ratio),0,1),6,t)
      const cvt=p.sound.idle+(p.sound.cruise-p.sound.idle)*Math.min(1,u/10)+
        this.gas*(3750-1450*Math.min(1,u/9))+2350*ratio**3+this.load*420
      this.rpm=ease(this.rpm,Math.min(p.sound.red,cvt),this.gas>.2?6:3.6,t)
    }
    this.braking=!!stop
    this.flash=this.elapsed%.74<.39
    this.side=sideX;this.forward=forwardZ;this.heading=heading;this.distance=distance;this.freeSpeed=v
    return v
  }
  // Walker moves by velocity*dt, but needs instantaneous pace for the next frame.
  // Apply any regional headway cap before movement and never exceed remaining clearance.
  move(w,dt){
    if(!(dt>0)){w.velocity.x=w.velocity.z=0;return}
    const sin=Math.sin(w.face),cos=Math.cos(w.face)
    let x=this.side,z=this.forward,yaw=this.heading
    if(w.pace>=0&&w.pace<this.freeSpeed&&this.distance>0){
      const ratio=Math.min(w.pace/this.freeSpeed,w.pace*dt/this.distance)
      this.distance*=ratio;yaw*=ratio
      x=this.distance*Math.sin(yaw*.5);z=this.distance*Math.cos(yaw*.5)
    }
    if(w.grounded)w.face+=yaw
    else{x=0;z=this.distance}
    w.velocity.x=(cos*x+sin*z)/dt;w.velocity.z=(cos*z-sin*x)/dt
  }
}
