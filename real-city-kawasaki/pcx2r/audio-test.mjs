// Node test for graph reuse and automation traffic. A fake AudioParam counts
// scheduled targets, not DSP time. Playback and sound quality require a browser.
import assert from 'node:assert/strict'
import fs from 'node:fs'
async function measure(file,current){
  const code=fs.readFileSync(new URL(file,import.meta.url))
  const {RideAudio}=await import('data:text/javascript;base64,'+code.toString('base64'))
  let calls=0,nodes=0
  class Param{
    value=0
    setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v;calls++}
    setValueAtTime(v){this.value=v}
    cancelScheduledValues(){}
    linearRampToValueAtTime(v){this.value=v}
    exponentialRampToValueAtTime(v){this.value=v}
  }
  const create=()=>{
    nodes++
    return {gain:new Param(),pan:new Param(),frequency:new Param(),Q:new Param(),
      connect(dest){this.dest=dest;return dest},disconnect(){this.dest=null},
      start(){},setPeriodicWave(){}}
  }
  const ctx={currentTime:0,sampleRate:48000,createGain:create,createStereoPanner:create,createOscillator:create,
    createBufferSource:create,createBiquadFilter:create,createPeriodicWave(){},
    createBuffer:(n,len)=>({getChannelData:()=>new Float32Array(len)})}
  const host={ctx,limiter:create(),out:create()},a=new RideAudio(host),initialNodes=nodes
  const d={spec:{sound:{cycles:2}},turn:'off',flash:false,horn:false,load:0,gas:0,speed:0,rpm:1580}
  const event={on:true,mode:'driver',pan:0,distance:0,bump:0,road:'asphalt',traffic:{pan:0,speed:0,level:0}}
  const prefs={engine:.75,road:.62,ambient:.7}
  const tick=(delta=1/60)=>{ctx.currentTime+=delta;a.update(d,prefs,event)}
  for(let i=0;i<360;i++)tick()
  const idle=calls
  for(let i=0;i<360;i++){
    d.gas=d.load=1;d.rpm=1580+16*i;d.speed=i/16;event.traffic.level=.1
    tick()
  }
  const ride=calls-idle
  assert.ok(a.cars.level.value>0&&a.wind.level.value>0&&a.motor.level.value>0)
  if(current){
    d.horn=true;d.turn='left';d.flash=true;tick(.001)
    assert.ok(a.horn[0].level.value>0);assert.equal(a.click.hz.value,1230)
    d.horn=false;tick(.001);assert.equal(a.horn[0].level.value,0)
    a.setMuted(true);assert.equal(a.pan.dest,null);assert.equal(a.ambient.dest,null)
    a.setMuted(false);assert.equal(a.pan.dest,host.limiter);assert.equal(a.ambient.dest,host.limiter)
    event.on=false;tick();tick(.8)
    assert.equal(a.pan.dest,null);assert.equal(a.ambient.dest,host.limiter)
    event.on=true;tick()
    assert.equal(a.pan.dest,host.limiter)
    prefs.engine=prefs.road=prefs.ambient=0;tick(.05)
    assert.equal(a.engine.gain.value+a.road.gain.value+a.ambient.gain.value,0)
  }
  assert.equal(nodes,initialNodes)
  return {idle,ride,nodes}
}
const base=await measure('../pcx2/ride-audio.js',false),optimized=await measure('./ride-audio.js',true)
console.log({base,optimized})
assert.ok(optimized.idle<base.idle*.02&&optimized.ride<base.ride*.5)
