'use strict';
// Revisit the two groups of spikes independently, recording both intervals
// and CPU time in the original callback. Sample the Node event loop as a control.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try {
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  const errors=[],net=[],segments=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.addInitScript(()=>{
   window.timing={cpu:0,hidden:0};
   const native=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>native(t=>{
    const start=performance.now();
    try{return fn(t)}
    finally{timing.cpu+=performance.now()-start}
   });
   document.addEventListener('visibilitychange',()=>{if(document.hidden)timing.hidden++});
  });
  await p.goto(pathToFileURL(process.argv[2]).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  for(const [from,to] of [[440,670],[2540,2770]]){
   await p.evaluate(from=>{mode12(true);beginTour(from,false);S.rate=1},from);
   await p.waitForFunction(()=>!queue.length,null,{timeout:90000});
   let last=Date.now(),maxTimer=0,minFree=os.freemem(),samples=0;
   const interval=setInterval(()=>{const t=Date.now();maxTimer=Math.max(t-last,maxTimer);last=t;minFree=Math.min(minFree,os.freemem());samples++},100);
   let m;
   try {
    m=await p.evaluate(async to=>{
     const tick=()=>new Promise(r=>requestAnimationFrame(r));
     await tick();await tick();
     let last=performance.now(),begin=last,prev=timing.cpu,intervals=[],cpu=[],worst=[],q=0;
     S.run=true;
     while(S.s<to){
      await tick();
      const t=performance.now(),gap=t-last,inside=timing.cpu-prev;
      if(t-begin>150000)throw Error('section timeout');
      if(gap>16.67)worst.push({gap,inside,metres:S.s,pending:queue.length,hidden:document.hidden});
      intervals.push(gap);cpu.push(inside);prev=timing.cpu;last=t;q=Math.max(q,queue.length)
     }
     S.run=false;
     const stats=a=>{a.sort((a,b)=>a-b);return {p99:a[Math.floor(.99*a.length)],max:a.at(-1),over50:a.filter(t=>t>50).length}};
     return {count:intervals.length,elapsed:last-begin,frames:stats(intervals),callbacks:stats(cpu),worst:worst.sort((a,b)=>b.gap-a.gap).slice(0,5),hidden:timing.hidden,q,err:renderer.getContext().getError()}
    },to)
   }finally{clearInterval(interval)}
   segments.push({from,to,...m,maxTimer,minFree,samples});
   assert.equal(m.err,0);
   console.log(from,m.frames,m.callbacks,maxTimer,Math.round(minFree/1048576))
  }
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  fs.writeFileSync(process.argv[3],JSON.stringify({segments,errors,net},null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
