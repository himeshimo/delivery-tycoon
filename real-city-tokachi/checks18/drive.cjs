'use strict';
// Realtime frames (no mocked RAF), with the same cabin, 16x full tour or 300 s at 1x.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
(async()=>{
 const errors=[],requests=[],runs=[];
 const rate=Number(process.argv[3]||16);
 assert([1,16].includes(rate));
 for(const version of [process.argv[2].endsWith('9-R.html')?'0.1.9-R':process.argv[2].endsWith('9.html')?'0.1.9':process.argv[2].endsWith('8-R.html')?'0.1.8-R':process.argv[2].endsWith('8.html')?'0.1.8':process.argv[2].endsWith('7-R.html')?'0.1.7-R':'0.1.7']){
  const name=process.argv[2];
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
  try{
   const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
   p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
   const start=Date.now();
   await p.goto(pathToFileURL(path.resolve(name)).href,{timeout:90000});
   await p.waitForFunction(()=>window.ready,null,{timeout:90000});
   const boot=Date.now()-start;
   assert((await p.title()).endsWith(version));
   const result=await p.evaluate(async rate=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null;
    const heap=()=>performance.memory?.usedJSHeapSize??null;
    mode12(true);beginTour(0,false);S.rate=rate;
    for(let i=0;i<100&&(queue.length||i<5);i++)await tick();
    let old=performance.now(),begin=old,at=0,peak=0,peakGeo=0,init=heap(),lod=new Set(),tiles=0,maxQueue=0,missing=0;
    const times=['movement','blocks','terrain','facilities','render','other','outside'].map(name=>({name,sum:0,max:0})),frames=[],events=[],everyKm=[],lastGrade=new Set();
    let step=0,world=0,drawMs=0;
    engine17.metrics.probe=(a,b,c)=>{step=a;world=b;drawMs=c};
    S.run=true;
    while(S.run&&(rate===16||old-begin<300000)){
      await tick();
      const now=performance.now(),ms=now-old;
      frames.push(ms);old=now;
      const {blocks=0,facilities=0,submit=0}=engine17.metrics;
      const phases=[step,blocks,world-blocks,facilities,submit,drawMs-facilities-submit,ms-step-world-drawMs];
      for(let i=0;i<phases.length;i++){times[i].sum+=phases[i];times[i].max=max(times[i].max,phases[i])}
      if(ms>50)events.push([+S.s.toFixed(2),+ms.toFixed(1),queue.length,...[step,world,drawMs,ms-step-world-drawMs,blocks,facilities,submit,heap()].map(v=>+v.toFixed(2))]);
      if(!Number.isFinite(S.s)||now-begin>420000)throw Error('route stalled');
      const id=key(S.x,S.z);
      if(!active.has(id)&&![...active.keys()].some(k=>abs(k-id)<2||abs(abs(k-id)-2000)<2))missing++;
      const last=engine17.city.last;
      if(last!==at){
       at=last;tiles++;
       for(const {lod:d} of active.values())lod.add(d)
      }
      lastGrade.add(engine17.grade);
      maxQueue=max(maxQueue,queue.length);
      peak=max(peak,heap()||0);
      peakGeo=max(peakGeo,renderer.info.memory.geometries);
      if(S.s>=everyKm.length*1000)everyKm.push([round(S.s),active.size,queue.length,heap(),renderer.info.memory.geometries]);
    }
    // Keep the 300 s protocol intact. Continue in the same session, retaining
    // the same GPU resources and block state. Sort only after the last frame.
    const baseline={grade:engine17.grade,geo:renderer.info.memory.geometries,distance:S.s,endHeap:heap(),lod:[...lod],cache:{...cache16},stats:{...engine17.city.stats},visibility:{...renderer.rcVisibility}};
    let tail=null;
    if(rate===1){
     const samples=[],start=old;
     let prev=start,peak=0,offs=0;
     engine17.metrics.probe=null;
     while(S.run&&prev-start<90000){
      await tick();
      const t=performance.now();
      samples.push(t-prev);prev=t;
      peak=max(peak,heap());if(!active.size)offs++
     }
     samples.sort((a,b)=>a-b);
     const p=x=>samples[floor(samples.length*x)];
     tail={seconds:(prev-start)/1000,from:baseline.distance,to:S.s,frames:samples.length,
      fps:1000*samples.length/(prev-start),p50:p(.5),p95:p(.95),p99:p(.99),max:samples.at(-1),
      over50:samples.filter(t=>t>50).length,peak,offs};
     if(offs||tail.seconds<90||tail.to<=tail.from)throw Error('continuation stalled')
    }
    frames.sort((a,b)=>a-b);
    const percentile=n=>frames[floor(frames.length*n/100)];
    return {gpu,rate,times,programs:engine17.metrics.programs,tail,visibility:baseline.visibility,stats:baseline.stats,distance:baseline.distance,frames:frames.length,seconds:(old-begin)/1000,fps:frames.length*1000/(old-begin),
      p50:percentile(50),p95:percentile(95),p99:percentile(99),max:frames.at(-1),
      over50:events.length,over100:events.filter(e=>e[1]>100).length,
      worst:events.sort((a,b)=>b[1]-a[1]).slice(0,12),tiles,missing,maxQueue,peakGeo,heap:[init,peak,baseline.endHeap],everyKm,
      grades:[...lastGrade],lod:[...lod],cache:baseline.cache,lost:gl.isContextLost(),error:gl.getError(),cab:S.cab,low};
   },rate);
   assert(result.cab&&!result.low&&!result.missing&&!result.error&&!result.lost);
   assert((rate===16?Math.abs(result.distance-24772.16)<.01:result.seconds>=300&&result.distance>2000)&&result.lod.length===3);
   runs.push({version,edge:b.version(),boot,sha256:createHash('sha256').update(fs.readFileSync(name)).digest('hex'),...result});
   console.log(version,result.frames,result.fps,result.p95,result.p99,result.max,result.over50);
   fs.writeFileSync(process.argv[4],JSON.stringify({errors,requests,runs},null,2)+'\n');
  }finally{await b.close()}
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
})().catch(e=>{console.error(e);process.exitCode=1})
