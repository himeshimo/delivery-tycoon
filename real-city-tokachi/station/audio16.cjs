const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.resolve(__dirname, '../src/station16/audio.js'),'utf8');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({offline:true});
  const err=[];
  p.on('pageerror',e=>err.push(e.message));
  p.on('request',r=>err.push(r.url()));
  const rows=[];
  for(let i=0;i<4;i++){
   const r=await p.evaluate(async({src,i})=>{
    const rate=48000;
    const ctx=new OfflineAudioContext(1,rate*.65,rate);
    const Native=globalThis.AudioContext;
    let alloc=0;
    globalThis.AudioContext=function(){alloc++;return new Proxy(ctx,{get(t,k){
      if(k==='state')return 'running';
      const value=Reflect.get(t,k);
      return typeof value==='function'?value.bind(t):value
    }})};
    const gate=(new Function(src+'\nreturn GateAudio16'))();
    gate.play(true);
    if(alloc)throw Error('No playback before gesture');
    gate.unlock();gate.unlock();
    if(i>1)gate.setMuted(true);
    if(i===3)gate.setMuted(false);
    gate.play(i!==1);
    globalThis.AudioContext=Native;
    const wave=(await ctx.startRendering()).getChannelData(0);
    const slice=(a,b)=>wave.slice(rate*a,rate*b);
    const rms=(a,b)=>Math.sqrt(slice(a,b).reduce((s,x)=>s+x*x,0)/((b-a)*rate));
    const hz=(a,b,f)=>{
      let re=0,im=0;
      slice(a,b).forEach((x,j)=>{
        const angle=2*Math.PI*j*f/rate;
        re+=Math.cos(angle)*x;
        im+=Math.sin(angle)*x;
      });
      return Math.hypot(re,im)*2/((b-a)*rate);
    };
    return {mode:i,alloc,muted:gate.muted,peak:Math.max(...wave.map(Math.abs)),first:hz(.02,.10,2974),second:hz(.14,.22,2974),reject:hz(.02,.49,392),gap:rms(.121,.129),tail:rms(.535,.605)};
   },{src,i});
   assert.equal(r.alloc,1);
   assert(r.peak<.13 && r.tail===0);
   if(i===2)assert(r.peak===0 && r.muted);
   if(i===1)assert(r.reject>.055&&r.first<.001);
   if(i===0||i===3)assert(!r.muted&&r.first>.06 && r.second>.06 && r.gap<.01);
   rows.push(r);
  }
  assert.deepEqual(err,[]);
  console.log(JSON.stringify({edge:b.version(),err,rows},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
