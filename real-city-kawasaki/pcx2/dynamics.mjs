// Metres, seconds, radians. These are gameplay parameters, not a road speed limit.
export const pcx={
  code:'pcx',dimensions:[1.935,.740,1.125],kg:133,riderKg:65,
  drive:'CVT',engine:'single4',maxKmh:105,base:1.315,axles:[-.6575,.6575],
  radius:[.2548,.2561],eye:[0,1.432,.287],seat:[0,.764,.238],fov:69,
  power:3.55,brake:6.7,coast:.52,drag:.00125,grip:4.2,turn:.60,bank:true,
  mirrors:{angle:.25,down:.146,fov:38,steer:.48,convex:.18},
  sound:{idle:1580,cruise:4500,red:8650,cycles:2},lamps:['head','tail','brake','left','right'],cluster:'DigitalCluster'
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const ease=(a,b,k,t)=>a+(b-a)*(-Math.expm1(-k*t))
export class Drive{
  constructor(spec=pcx){this.spec=spec;this.km=0;this.reset()}
  reset(){
    Object.assign(this,{gas:0,brake:0,dive:0,load:0,rpm:0,steer:0,lean:0,spin:0,stopping:false,
      turn:'off',horn:false,beam:false,braking:false,elapsed:0,flash:false,speed:0})
  }
  advance(speed,dt,{throttle,brake,back,steer,slow,grade=0}){
    const p=this.spec,cap=p.maxKmh/3.6
    // S brakes to a stop. Release and press again to push backwards.
    if(!back)this.stopping=false
    if(back&&speed>.03)this.stopping=true
    const stop=brake||this.stopping||back&&speed>0||throttle&&speed<0
    let v=speed
    for(let left=dt;left>1e-8;){
      const t=Math.min(left,1/90);left-=t
      this.elapsed+=t
      this.gas=ease(this.gas,!stop&&throttle?1:0,throttle?4.8:8,t)
      this.brake=ease(this.brake,stop?1:0,stop?12:15,t)
      const u=Math.abs(v),ratio=u/cap,hill=9.80665*Math.sin(clamp(grade,-.25,.25))
      const clutch=clamp((this.gas-.06)/.82,0,1)
      const target=slow?30/3.6:cap
      const force=p.power*clutch*(1+.1*Math.sin(Math.min(ratio*5,Math.PI))-.57*ratio**1.6)
      const loss=.14+p.drag*u*u+p.coast*(1-this.gas)*Math.min(u,1.6)
      const braking=p.brake*this.brake*(.5+.5*Math.min(1,u/2.4))
      if(v<0||back&&!stop){
        v=stop?Math.min(0,v+t*(braking+.85)):back?Math.max(-1.15,v-t*1.12):Math.min(0,v+t*1.4)
      }else{
        const a=(stop?0:force)*198/(p.kg+p.riderKg)-loss-hill-braking
        const governed=v>target?Math.min(a,-1.65):Math.min(a,Math.max(0,(target-v)*1.65))
        v=clamp(v+t*governed,0,cap)
        if((stop||!throttle&&this.gas<.08)&&v<.055)v=0
      }
      const side=Math.min(p.turn,Math.atan2(p.base*p.grip,Math.max(.02,v*v)))
      this.steer=clamp(ease(this.steer,-steer*side,steer?7-3*ratio:10,t),-side,side)
      this.spin=v*Math.tan(this.steer)/p.base
      this.lean=ease(this.lean,p.bank?Math.atan2(v*this.spin,9.80665):0,7,t)
      this.dive=ease(this.dive,.027*this.brake*clamp(u/2.7,0,1),10,t)
      this.load=ease(this.load,clamp(this.gas*(1+.28*hill-.25*ratio),0,1),6,t)
      const cvt=p.sound.idle+(p.sound.cruise-p.sound.idle)*Math.min(1,u/10)+
        this.gas*(3750-1450*Math.min(1,u/9))+2350*ratio**3+this.load*420
      this.rpm=ease(this.rpm,Math.min(p.sound.red,cvt),this.gas>.2?6:3.6,t)
    }
    this.braking=!!stop
    this.flash=this.elapsed%.74<.39
    return v
  }
}
