// From real-city-tokachi: node gate3/audio-test.cjs
// Exercise both source files with a recording Web Audio stub. No speakers required.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const voices=[],contexts=[];
class StubContext extends EventTarget {
  constructor() {
    super();this.state='running';this.currentTime=3;this.sampleRate=48000;
    this.destination={};contexts.push(this);
  }
  resume(){return Promise.resolve()}
  createGain(){
    return {context:this,gain:{setTargetAtTime(v){this.value=v}},connect(out){this.out=out}};
  }
  createBuffer(ch,length,rate){
    assert.equal(ch,1);
    const data=new Float32Array(length);
    return {duration:length/rate,sampleRate:rate,getChannelData(i){assert.equal(i,0);return data}};
  }
  createBufferSource(){
    return {
      playbackRate:{value:1},
      connect(out){this.out=out},disconnect(){this.out=null},
      start(at){this.at=at;voices.push(this)}
    };
  }
}
const code=['station16/audio.js','air18/boardingAudio.js']
  .map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n')+'\n[GateAudio16,BoardingAudio]';
let pending;
const load=AudioContext=>vm.runInNewContext(code,{
  AudioContext,
  setTimeout(fn,ms){assert.equal(ms,200);pending=fn;return 1},
  clearTimeout(id){assert.equal(id,1);pending=null}
});
const [,silent]=load(undefined);
silent.unlock();silent.play('ok');
const [station,gate]=load(StubContext);
gate.play('ok');
assert.equal(voices.length,0);
gate.unlock();gate.unlock();
assert.equal(contexts.length,1);
const ctx=contexts[0],bus=station.output;
assert(bus && bus.context===ctx && bus.out===ctx.destination);
const cache={},stats={};
for(const [name,seconds] of Object.entries({ok:.19,error:.36,open:.42,close:.42})){
  const before=voices.length;
  gate.play(name);
  assert.equal(voices.length,before+1);
  const voice=voices.at(-1);
  assert.equal(voice.out,bus);assert.equal(voice.at,ctx.currentTime);
  assert.equal(voice.buffer.duration,seconds);assert.equal(voice.playbackRate.value,1);
  const data=voice.buffer.getChannelData(0);
  const peak=data.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
  const rms=Math.sqrt(data.reduce((p,v)=>p+v*v,0)/data.length);
  assert(peak<.8 && rms>.03 && rms<.3);
  assert(Math.abs(data[0])<1e-6 && Math.abs(data.at(-1))<1e-6);
  stats[name]={ms:1000*seconds,peak:+peak.toFixed(3),rms:+rms.toFixed(3)};
  cache[name]=voice.buffer;
  voice.onended();assert.equal(voice.out,null);
  gate.play(name);
  assert.equal(voices.at(-1).buffer,voice.buffer);
}
assert.notDeepEqual(cache.open.getChannelData(0),cache.close.getChannelData(0));
gate.play('close',.35);
assert.equal(cache.close.duration/voices.at(-1).playbackRate.value,.35);
const count=voices.length;
station.setMuted(true);
assert.equal(bus.gain.value,0);
gate.unlock();gate.play('error');
assert.equal(voices.length,count);
station.setMuted(false);
assert.equal(bus.gain.value,.32);
gate.play('unknown');
assert.equal(voices.length,count);
ctx.state='suspended';
gate.play('ok');
assert.equal(voices.length,count);
ctx.state='running';
ctx.dispatchEvent(new Event('statechange'));
ctx.dispatchEvent(new Event('statechange'));
assert.equal(voices.length,count+1);
assert.equal(pending,null);
ctx.state='suspended';
gate.play('open');
pending();
ctx.state='running';
ctx.dispatchEvent(new Event('statechange'));
assert.equal(voices.length,count+1);
ctx.state='closed';
gate.play('close');
assert.equal(voices.length,count+1);
gate.unlock();gate.play('ok');
assert.equal(contexts.length,2);
assert.notEqual(voices.at(-1).buffer,cache.ok);
assert.equal(voices.at(-1).out,station.output);
assert.deepEqual(voices.at(-1).buffer.getChannelData(0),cache.ok.getChannelData(0));
console.log('PASS',JSON.stringify(stats));
