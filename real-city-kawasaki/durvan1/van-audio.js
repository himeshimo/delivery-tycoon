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
