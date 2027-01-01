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
    this.createVan=()=>new VanAudio(this,gain,wave,noise)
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
  update(state,settings,listener){
    if(state.gear){
      if(this.muted)return
      this.van??=this.createVan()
      return this.van.update(state,settings,listener)
    }
    if(this.van?.active)this.van.release()
    const {on,mode,distance,pan,traffic,road,bump}=listener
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

// DURVAN audio extension — original, sample-free synthesis. Constructed once
// on first selection. The two rides share a context, listener, traffic, noise
// buffer, road outputs, master limiter and volume controls.
class VanAudio{
  constructor(host,gain,wave,noise){
    this.a=host
    const c=host.ctx,filter=this.cabin=c.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=2100;filter.Q.value=-3
    filter.connect(host.pan)
    this.engine=gain(filter)
    this.controls=gain(host.pan)
    const harmonic=(coeffs)=>{
      const v=wave('sine',this.engine)
      v.node.setPeriodicWave(c.createPeriodicWave(new Float32Array(coeffs.length),Float32Array.from(coeffs)))
      return v
    }
    // Three combustion events per two crank revolutions. Emphasise higher
    // harmonics at idle so the beat remains audible on small speakers.
    this.firing=harmonic([0,.38,1,.64,.33,.28,.13,.19,.09,.06,.053,.044,.02])
    this.crank=harmonic([0,.3,.4,.15,.27,.22,.09])
    this.gearbox=wave('sine',this.engine)
    this.intake=noise(this.engine,340,1.65,1.44)
    this.starter=wave('triangle',this.engine)
    this.cranking=noise(this.engine,745,1.1,.56)
    this.relay=noise(this.controls,1580,2.5,1.31)
    this.lever=noise(this.controls,220,1.4,.97)
    this.wipe=noise(this.controls,740,1.7,2.07)
    this.blade=noise(this.controls,276,1.1,2.18)
    this.horn=[wave('triangle',this.engine),wave('triangle',this.engine)]
    this.active=this.running=this.tick=this.honking=false
    this.next=this.phase=this.last=0
    this.gear=null
  }
  release(){
    const a=this.a,t=a.ctx.currentTime
    smooth(this.engine.gain,0,t)
    smooth(this.controls.gain,0,t)
    for(const v of this.horn)smooth(v.level,0,t)
    smooth(this.wipe.level,0,t)
    a.next=0;a.until=t+.48;a.on=false
    this.active=this.running=this.tick=this.honking=false
    this.gear=null
    this.phase=this.next=0
  }
  update(d,volume,{on,mode,distance,pan,traffic,road,bump}){
    const a=this.a,t=a.ctx.currentTime
    const driver=on&&mode==='driver',follow=on&&mode==='follow'
    const running=on&&d.running,change=!this.active||running!==this.running||mode!==this.mode||a.on!==on
    if(!this.active){
      // Leave the PCX graph intact for a later switch. Retire any held horn.
      smooth(a.engine.gain,0,t)
      for(const v of a.horn)smooth(v.level,0,t)
      a.honking=a.tick=false
      this.last=d.elapsed
      this.active=true
    }
    if(change){
      if(on)a.routeEngine(true)
      a.until=on?Infinity:t+.55
      a.on=on
      this.mode=mode
    }
    if(this.running!==running){
      this.running=running
      a.pulse(this.starter,running?.073:.038,running?.55:.29,running?53:92)
      this.starter.hz.exponentialRampToValueAtTime(running?147:29,t+(running?.47:.25))
      a.pulse(this.cranking,running?.155:.084,running?.4:.19,running?790:236)
    }

    // Cabin events must remain responsive even between periodic mix updates.
    if(this.gear&&this.gear!==d.gear&&on)a.pulse(this.lever,.18,.122,d.gear==='P'?213:326)
    this.gear=d.gear
    const signalling=on&&d.turn!=='off',tick=signalling&&d.flash
    if(signalling&&this.tick!==tick)a.pulse(this.relay,tick?.094:.068,.053,tick?1820:1250)
    this.tick=tick
    const horn=on&&d.horn
    if(this.honking!==horn){
      this.honking=horn
      set(this.horn[0],390,horn?.132:0,t)
      set(this.horn[1],488,horn?.115:0,t)
    }
    // The Studio blade takes 1/0.83 s per round trip and returns to park at
    // 1.35 cycles/s. Use simulation time, not an independent wall clock.
    const dt=Math.max(0,d.elapsed-this.last)
    this.last=d.elapsed
    const before=this.phase
    this.phase=!on?0:d.wiper?(before+dt*.83)%1:Math.min(1,before+dt*1.35)%1
    if(on&&(before>=.5)!==(this.phase>=.5))a.pulse(this.blade,.069,.082)
    if(on&&Math.abs(d.speed)>.45&&bump>.022&&t>(a.nextBump||0)){
      a.pulse(a.bump,.135,.18);a.nextBump=t+.16
    }
    if(!change&&t<this.next)return
    this.next=t+.025
    const outside=driver?.56:1
    smooth(a.ambient.gain,volume.ambient*outside,t)
    smooth(a.sound.out.gain,.7*volume.ambient*outside,t)
    smooth(a.traffic.pan,traffic.pan,t)
    set(a.cars,(410+traffic.speed*24)*(driver?.65:1),.11*traffic.level,t)
    set(a.pass,53+traffic.speed*4,.048*traffic.level,t)
    if(!on&&t>=a.until){
      a.routeEngine(false)
      return
    }
    const near=driver?1:follow?.94:mode==='wide'?.025:Math.min(.8,6/(5+distance))
    smooth(a.pan.pan,driver||follow?0:pan,t)
    smooth(this.engine.gain,volume.engine*near,t)
    smooth(this.controls.gain,volume.engine*near*(driver?1:.21),t)
    smooth(a.road.gain,volume.road*near,t)
    smooth(this.cabin.frequency,driver?1430:6800,t)
    const live=Number(running),v=Math.min(1,Math.abs(d.speed)/(d.spec.maxKmh/3.6))
    const crank=Math.max(8,d.rpm/60),fire=crank/d.spec.sound.cycles
    const load=d.load,gas=d.gas,lift=(1-gas)*Math.min(v*3,1)
    set(this.firing,fire,live*(.067+.115*load+.029*lift)*(driver?.65:1.17),t)
    set(this.crank,crank,live*(.025+.022*gas),t)
    set(this.gearbox,92+v*818,live*v*(d.gear==='R'?.084:.008),t)
    set(this.intake,205+crank*4.6,live*(.018+.082*load+.026*lift),t)
    const sweep=Math.abs(Math.sin(Math.PI*2*this.phase))
    set(this.wipe,410+368*sweep,this.phase?.023+.046*sweep:0,t)
    const rolling=Number(on)*Math.sqrt(v)
    const rough=road==='rough',deck=road==='deck'
    set(a.wind,(driver?241:365)+v*355,rolling*v*(driver?.156:.24),t)
    set(a.tyre,((rough?1050:deck?433:705)+260*v)*(driver?.75:1),
      rolling*(rough?.142:deck?.093:.071)*(driver?.8:1),t)
  }
}
