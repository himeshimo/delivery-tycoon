// Original procedural Web Audio voices. No sample files or network requests.
function smooth(p,value,t,tau=.045){p.setTargetAtTime(value,t,tau)}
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
  }
  pulse(voice,level,seconds,frequency){
    const t=this.ctx.currentTime,g=voice.level
    g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.linearRampToValueAtTime(level,t+.007)
    g.exponentialRampToValueAtTime(.0001,t+seconds)
    if(frequency)voice.hz.setValueAtTime(frequency,t)
  }
  update(state,settings,{on,mode,distance,pan,traffic,road,bump}){
    const t=this.ctx.currentTime,follow=mode==='follow',driver=mode==='driver'
    const near=driver?1:follow?.85:mode==='wide'?.025:Math.min(.8,6/(5+distance))
    const v=Math.min(1,Math.abs(state.speed)/30),load=state.load
    const fire=Math.max(10,state.rpm/(60*state.spec.sound.cycles))
    const set=(v,hz,volume)=>{smooth(v.hz,hz,t);smooth(v.level,volume,t)}
    smooth(this.pan.pan,driver||follow?0:pan,t)
    smooth(this.engine.gain,settings.engine*near,t)
    smooth(this.road.gain,settings.road*near,t)
    smooth(this.ambient.gain,settings.ambient,t)
    smooth(this.sound.out.gain,.7*settings.ambient,t)
    if(on!==this.on){
      this.pulse(this.start,on?.105:.055,on?.56:.28,on?94:69)
      this.start.hz.exponentialRampToValueAtTime(on?285:28,t+(on?.48:.26))
      this.on=on
    }
    const pulse=state.turn!=='off'&&state.flash&&on
    if(pulse!==this.tick&&on&&state.turn!=='off')this.pulse(this.click,.08,.045,pulse?1230:870)
    this.tick=pulse
    const live=Number(on)
    set(this.exhaust,fire,live*(.09+.13*load)*(follow?1.45:1))
    set(this.motor,fire*2.006,live*(.045+.047*state.gas))
    set(this.belt,fire*5.98,live*(.003+.015*v))
    set(this.intake,175+fire*2.4,live*(.017+.144*load))
    set(this.wind,260+460*v,live*v**1.65*(driver?.34:.14))
    const bridge=road==='deck',rough=road==='rough'
    set(this.tyre,(bridge?480:rough?1350:850)+330*v,live*Math.sqrt(v)*(rough?.135:bridge?.088:.062))
    if(on&&v>.015&&bump>.022&&t>(this.nextBump||0)){
      this.pulse(this.bump,.16,.17);this.nextBump=t+.16
    }
    for(let i=0;i<2;i++)set(this.horn[i],i?510:408,on&&state.horn?.15:0)
    smooth(this.traffic.pan,traffic.pan,t)
    set(this.cars,410+traffic.speed*24,.11*traffic.level)
    set(this.pass,53+traffic.speed*4,.048*traffic.level)
  }
}
