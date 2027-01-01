// OfflineAudioContext regression. No user sound devices or network access.
// Run with NODE_PATH pointing at playwright and optionally EDGE_PATH.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const source=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):execFileSync(process.env.PYTHON||'python',['-B','-c',`
from tempfile import TemporaryDirectory
from pathlib import Path
from shutil import copy
import sys
from sound import apply
with TemporaryDirectory() as tmp:
    dest = Path(tmp)
    p = dest / 'ride-audio.js'
    copy('../pcx2r/ride-audio.js',p)
    apply(dest)
    one = p.read_bytes()
    apply(dest)
    assert one == p.read_bytes()
    sys.stdout.buffer.write(one)
`],{cwd:__dirname,encoding:'utf8'})

async function run(){
  const executablePath=process.env.EDGE_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined)
  const browser=await chromium.launch({headless:true,executablePath})
  try{
    const page=await browser.newPage()
    const result=await page.evaluate(async script=>{
      const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
      const {RideAudio}=await import(url)
      URL.revokeObjectURL(url)
      const sr=48000,c=new OfflineAudioContext(2,sr*11,sr)
      const host={ctx:c,out:c.createGain(),limiter:c.createDynamicsCompressor()}
      host.out.connect(host.limiter).connect(c.destination)
      let sources=0
      for(const method of ['createOscillator','createBufferSource']){
        const original=c[method].bind(c)
        c[method]=(...args)=>{sources++;return original(...args)}
      }
      const a=new RideAudio(host)
      const settings={engine:.75,road:.62,ambient:.7}
      const e={on:true,mode:'driver',distance:0,pan:0,road:'asphalt',bump:0,traffic:{speed:0,pan:0,level:0}}
      const d={spec:{sound:{cycles:2/3},maxKmh:140},turn:'off',flash:false,horn:false,gear:'D',running:true,
        speed:0,load:0,gas:0,rpm:875,elapsed:0,wiper:false}
      const pcx={...d,gear:undefined,spec:{sound:{cycles:2}},rpm:1580}
      const step=(state=d)=>{state.elapsed=c.currentTime;a.update(state,settings,e)}
      step(pcx)
      const pcxSources=sources
      function check(cond,message){if(!cond)throw Error(message)}
      check(!a.van,'PCX graph must be lazy')
      let playing
      async function next(t){
        const p=c.suspend(t)
        if(!playing)playing=c.startRendering()
        else await c.resume()
        await p
      }
      await next(.75);step()
      const total=sources,van=a.van
      check(van.active&&van.running,'switch to van')
      await next(1.73);step()
      await next(1.75);Object.assign(d,{rpm:4430,gas:.8,load:.91,speed:21,wiper:true});step()
      const cabin=van.cabin.frequency.value
      await next(2.02);step()
      check(van.phase>.1,'wiper sweep')
      await next(2.37);e.mode='follow';step()
      await next(2.67);step()
      check(van.cabin.frequency.value>cabin*3,'external engine filter')
      await next(2.95);e.mode='driver';e.road='deck';e.bump=.06;step()
      await next(3.3);e.bump=0;e.road='rough';d.wiper=false;step()
      await next(3.74);step()
      check(!van.phase,'wiper park')
      await next(3.8);Object.assign(d,{gear:'R',speed:-2,load:.2,rpm:1340,turn:'hazard',flash:true});step()
      check(van.gear==='R'&&van.tick,'reverse + hazard')
      await next(4.1);d.horn=true;d.flash=false;step()
      await next(4.54);Object.assign(d,{speed:0,load:0,gas:0,turn:'off',horn:false,gear:'P',running:false});step()
      await next(5.4);step()
      check(!van.running&&a.connected&&!van.honking,'engine shutdown')
      await next(5.75);d.turn='hazard';d.flash=true;step()
      await next(6.15);d.gear='N';d.turn='off';step()
      await next(6.5);d.running=true;step()
      await next(7.35);step(pcx)
      check(!van.active&&a.on,'back to PCX')
      await next(8.25);step()
      check(van===a.van&&sources===total,'voice reuse')
      await next(8.9);a.setMuted(true);step()
      await next(9.35);a.setMuted(false);step()
      await next(9.8);e.on=false;step()
      await next(10.55);step()
      check(!a.connected&&!van.running,'dismount release')
      await c.resume()
      const buffer=await playing,x=buffer.getChannelData(0)
      function rms(start,end){
        let ss=0
        for(let i=Math.round(start*sr);i<Math.round(end*sr);i++)ss+=x[i]*x[i]
        return +Math.sqrt(ss/(sr*(end-start))).toFixed(6)
      }
      let peak=0
      for(const sample of x)peak=Math.max(peak,Math.abs(sample))
      return {pcxSources,total,peak,cabin,pcx:rms(.55,.73),idle:rms(1.42,1.7),load:rms(1.95,2.35),
        outside:rms(2.68,2.93),horn:rms(4.25,4.51),stopped:rms(5.44,5.7),hazard:rms(5.75,5.8),
        shift:rms(6.15,6.25),restored:rms(8.02,8.23),muted:rms(9.05,9.27),exit:rms(10.8,10.99)}
    },source)
    console.log(result)
    assert.ok(result.peak<.99&&result.peak>.01)
    for(const key of ['pcx','idle','load','outside','horn','hazard','shift','restored'])assert.ok(result[key]>.0001,key)
    for(const key of ['stopped','muted','exit'])assert.ok(result[key]<.0001,key)
    assert.ok(result.load>result.idle&&result.outside>result.load)
    assert.ok(result.pcxSources>0&&result.total>result.pcxSources)
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
