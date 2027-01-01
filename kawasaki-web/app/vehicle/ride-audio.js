// Original procedural Web Audio voices. No sample files or network requests.
// Schedule target changes, not every displayed frame. Let the audio clock
// interpolate while rendering stalls. Never suppress an actual fade to zero.
const targets=new WeakMap()
function smooth(param,value,t,epsilon=.0001){
  const old=targets.get(param)
  if(old===value||(value!==0&&Math.abs(old-value)<epsilon))return
  targets.set(param,value)
  param.setTargetAtTime(value,t,.045)
}
function set(voice,hz,volume,t){
  smooth(voice.hz,hz,t,.08)
  smooth(voice.level,volume,t)
}
export class RideAudio{
  constructor(sound){
    this.source=sound
    const c=this.ctx=sound.ctx
    const gain=(dest,v=0)=>{const g=c.createGain();g.gain.value=v;g.connect(dest);return g}
    this.pan=c.createStereoPanner();this.pan.connect(sound.limiter)
    this.engine=gain(this.pan);this.road=gain(this.pan);this.ambient=gain(sound.limiter)
    this.traffic=c.createStereoPanner();this.traffic.connect(this.ambient)
    const wave=(type,to)=>{
      const node=c.createOscillator(),level=gain(to)
      node.type=type;node.connect(level);node.start()
      return {level:level.gain,hz:node.frequency,node}
    }
    const re=new Float32Array(25),im=new Float32Array(25)
    for(let i=1;i<im.length;i++)im[i]=(i===2?.75:1)*Math.exp(-i*.126)
    this.exhaust=wave('sine',this.engine)
    this.exhaust.node.setPeriodicWave(c.createPeriodicWave(re,im))
    this.motor=wave('triangle',this.engine)
    this.belt=wave('sine',this.engine)
    this.start=wave('triangle',this.engine)
    this.horn=[wave('triangle',this.engine),wave('sine',this.engine)]
    this.click=wave('sine',this.engine)
    this.pass=wave('triangle',this.traffic)
    const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const data=buffer.getChannelData(0)
    let seed=143
    for(let i=0;i<data.length;i++){seed=(1664525*seed+1013904223)>>>0;data[i]=seed/2147483648-1}
    const noise=(to,hz,q,offset)=>{
      const n=c.createBufferSource(),f=c.createBiquadFilter(),v=gain(to)
      n.buffer=buffer;n.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.value=hz
      n.connect(f).connect(v);n.start(0,offset)
      return {level:v.gain,hz:f.frequency}
    }
    this.wind=noise(this.road,420,.64,0)
    this.tyre=noise(this.road,900,1.1,.66)
    this.intake=noise(this.engine,630,1.5,.3)
    this.bump=noise(this.road,105,2,1.9)
    this.cars=noise(this.traffic,550,.9,2.3)
    this.sound=sound;this.on=false;this.tick=false
    this.connected=true;this.muted=false;this.until=0;this.next=0;this.honking=false
  }
  // Keep the shared context, pooled voices and all train/ambient buses alive.
  routeEngine(active){
    if(active===this.connected)return
    if(active)this.pan.connect(this.sound.limiter)
    else this.pan.disconnect()
    this.connected=active
  }
  setMuted(mute){
    if(this.muted===mute)return
    this.muted=mute
    this.routeEngine(!mute&&this.on)
    if(mute)this.ambient.disconnect()
    else this.ambient.connect(this.sound.limiter)
    this.next=0
  }
  pulse(voice,level,seconds,frequency){
    const t=this.ctx.currentTime,g=voice.level
    g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(level,t+.007)
    g.exponentialRampToValueAtTime(.0001,t+seconds)
    if(frequency){voice.hz.cancelScheduledValues(t);voice.hz.setValueAtTime(frequency,t)}
  }
  update(state,settings,{on,mode,distance,pan,traffic,road,bump}){
    if(this.muted)return
    const t=this.ctx.currentTime
    const changed=on!==this.on
    if(changed){
      this.routeEngine(true)
      this.until=on?Infinity:t+.65
      this.pulse(this.start,on?.105:.055,on?.56:.28,on?94:69)
      this.start.hz.exponentialRampToValueAtTime(on?285:28,t+(on?.48:.26))
      this.on=on
    }
    // Latency-sensitive controls and one-shot events bypass the rate limit.
    const pulse=state.turn!=='off'&&state.flash&&on
    if(pulse!==this.tick&&on&&state.turn!=='off')this.pulse(this.click,.08,.045,pulse?1230:870)
    this.tick=pulse
    if(on&&Math.abs(state.speed)>.45&&bump>.022&&t>(this.nextBump||0)){
      this.pulse(this.bump,.16,.17);this.nextBump=t+.16
    }
    const horn=on&&state.horn
    if(this.honking!==horn){
      this.honking=horn
      for(let i=0;i<2;i++)set(this.horn[i],i?510:408,horn?.15:0,t)
    }
    if(!changed&&t<this.next)return
    this.next=t+.025
    smooth(this.ambient.gain,settings.ambient,t)
    smooth(this.sound.out.gain,.7*settings.ambient,t)
    smooth(this.traffic.pan,traffic.pan,t)
    set(this.cars,410+traffic.speed*24,.11*traffic.level,t)
    set(this.pass,53+traffic.speed*4,.048*traffic.level,t)
    if(!on&&t>=this.until){
      this.routeEngine(false)
      return
    }
    const follow=mode==='follow',driver=mode==='driver'
    const near=driver?1:follow?.85:mode==='wide'?.025:Math.min(.8,6/(5+distance))
    const v=Math.min(1,Math.abs(state.speed)/30),load=state.load
    const fire=Math.max(10,state.rpm/(60*state.spec.sound.cycles))
    smooth(this.pan.pan,driver||follow?0:pan,t)
    smooth(this.engine.gain,settings.engine*near,t)
    smooth(this.road.gain,settings.road*near,t)
    const live=Number(on)
    set(this.exhaust,fire,live*(.09+.13*load)*(follow?1.45:1),t)
    set(this.motor,fire*2.006,live*(.045+.047*state.gas),t)
    set(this.belt,fire*5.98,live*(.003+.015*v),t)
    set(this.intake,175+fire*2.4,live*(.017+.144*load),t)
    set(this.wind,260+460*v,live*v**1.65*(driver?.34:.14),t)
    const bridge=road==='deck',rough=road==='rough'
    set(this.tyre,(bridge?480:rough?1350:850)+330*v,live*Math.sqrt(v)*(rough?.135:bridge?.088:.062),t)
  }
}
