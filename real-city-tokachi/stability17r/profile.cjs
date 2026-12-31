'use strict';
// Real Edge, offline, fixed initial 5 km, instrumentation separate from the benchmark.
const {chromium}=require('playwright'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try {
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  let faults=[];
  p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url())});
  await p.goto(pathToFileURL(process.argv[2]).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const data=await p.evaluate(async()=>{
   const tick=()=>new Promise(r=>requestAnimationFrame(r)), stamp=()=>performance.now();
   const now={},acc={},peak={};
   function probe(o,k,name=k){
    const fn=o[k];
    o[k]=function(...args){
     const t=stamp(),v=fn.apply(this,args),ms=stamp()-t;
     now[name]=(now[name]||0)+ms;
     acc[name]=(acc[name]||0)+ms;
     peak[name]=Math.max(peak[name]||0,ms);
     return v
    }
   }
   for(const k of ['step','hud','land','around','overlay','build','park','visit'])probe(Tokachi17,k);
   for(const k of ['update','drain'])probe(engine17.city,k);
   probe(Batch.prototype,'finish');probe(engine17.post,'render');probe(engine17.light,'update','sun');
   probe(renderer,'render','gl');probe(world,'traverseVisible','adopt');
   const clear=()=>{for(const k in now)now[k]=0};
   mode12(true);beginTour(0,false);S.rate=16;
   for(let i=0;i<260&&(queue.length||i<5);i++)await tick();
   clear();for(const k in acc)acc[k]=peak[k]=0;
   const frames=[],start=stamp();
   S.run=true;
   let last=start,count=0,over=0;
   while(S.s<5000&&S.run){
    await tick();
    const t=stamp(),ms=t-last;
    count++;
    if(ms>20){over++;frames.push({ms:+ms.toFixed(1),at:Math.round(S.s),q:queue.length,heap:Math.round(performance.memory.usedJSHeapSize/1048576),...Object.fromEntries(Object.entries(now).filter(([k,n])=>n>.6).map(([k,n])=>[k,+n.toFixed(1)]))})}
    if(t-start>260000)throw Error('timeout');
    clear();last=t
   }
   S.run=false;
   return {title:document.title,count,elapsed:last-start,over,peak,acc,worst:frames.sort((a,b)=>b.ms-a.ms).slice(0,18),visibility:renderer.rcVisibility,error:renderer.getContext().getError()}
  });
  assert.deepEqual(faults,[]);assert(!data.error);
  fs.writeFileSync(process.argv[3],JSON.stringify(data,null,2)+'\n');
  console.log(data.title,data.count,data.over,JSON.stringify(data.worst.slice(0,3)),JSON.stringify(data.peak))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
