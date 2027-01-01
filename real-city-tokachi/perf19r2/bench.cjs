'use strict';
// Same route, frame timing and camera as checks18/drive.cjs, no virtual time.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
(async()=>{
 const [html,out,...durations]=process.argv.slice(2);
 const sha256=createHash('sha256').update(fs.readFileSync(html)).digest('hex');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try{
  const viewport={width:1360,height:768},p=await b.newPage({viewport,offline:true});
  let errors=0,requests=0;
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests++});
  p.on('pageerror',()=>errors++);
  p.on('console',m=>{if(m.type()==='error')errors++});
  const start=Date.now();
  const vehicles=process.env.TOKACHI_BENCH_VEHICLES==='off'?'off':'on';
  await p.goto(pathToFileURL(path.resolve(html)).href+(vehicles==='off'?'#vehicles=off':''),{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  // A second comparison may pin the original grade 0 on both builds.
  // Only the automatic grade controller reads this predicate.
  const fixed=process.env.FIXED_QUALITY==='1';
  if(fixed)await p.evaluate(()=>{engine17.quality();Tokachi17.moving=()=>false});
  const fromMetres=Number(process.env.TOKACHI_BENCH_FROM||0);
  assert(fromMetres>=0&&fromMetres<24000);
  const report={fromMetres,vehicles,fixed,title:await p.title(),sha256,edge:b.version(),viewport,boot:Date.now()-start,runs:[]};
  for(const duration of durations){
   assert(Number(duration)>0);
   const sinceLaunch=Date.now()-start;
   const r=await p.evaluate(async ([duration,fixed,fromMetres])=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null;
    const heap=()=>performance.memory.usedJSHeapSize;
    mode12(true);beginTour(fromMetres,false);S.rate=1;
    for(let i=0;i<100&&(queue.length||i<5);i++)await tick();
    const m=engine17.metrics,city=engine17.city;
    const phases=['movement','blocks','terrain','facilities','render','other','outside'].map(name=>({name,sum:0,max:0}));
    const frames=[],events=[],tasks=[],grades=new Set(),lods=new Set(),programs=new Set();
    const snapshots=()=>({optimization:{...renderer.rcOpt},...('retired' in cache16?{cache:{...cache16},visibility:{...renderer.rcVisibility}}:{})});
    const initial=snapshots(),before={...city.stats},startHeap=heap(),startFrame=m.rendered;
    const transfers={};
    const wrap=(obj,name,key=name)=>{
      if(typeof obj[name]!=='function')return;
      const original=obj[name],metric=transfers[key]={n:0,sum:0,max:0};
      obj[name]=function(...args){
        const t=performance.now(),out=original.apply(this,args),ms=performance.now()-t;
        metric.n++;metric.sum+=ms;metric.max=Math.max(metric.max,ms);return out
      };
      return ()=>obj[name]=original
    };
    const restore=['texImage2D','texSubImage2D','texStorage2D','compressedTexImage2D','compileShader','linkProgram','deleteBuffer','deleteTexture','bufferData'].map(n=>wrap(gl,n));
    restore.push(wrap(city.map,'park'));
    const observe=list=>{for(const e of list)tasks.push([Math.round(e.startTime-begin),Math.round(e.duration)])};
    const watch=new PerformanceObserver(list=>observe(list.getEntries()));
    watch.observe({entryTypes:['longtask']});
    let step=0,world=0,drawMs=0,calls=0,tri=0,peakCalls=0,peakTri=0,lastHeap=startHeap,drops=0,maxDrop=0,peakHeap=0,maxQueue=0,peakGeo=0,peakTex=0,missing=0,last=0;
    m.probe=(a,b,c)=>{step=a;world=b;drawMs=c};
    const begin=performance.now();let old=begin;
    // Additional paired fixed-grade drive only. Sample the actual WebGL
    // command interval without blocking for results or forcing a finish.
    const timer=fixed&&gl.getExtension('EXT_disjoint_timer_query_webgl2'),post=engine17.post;
    const samples=[],pending=[],wall=[],renderPost=post?.render;
    let passes=0,disjoint=0;
    if(timer&&post)post.render=function(){
      if(++passes%8||pending.length>=24)return renderPost.call(this);
      if(gl.getParameter(timer.GPU_DISJOINT_EXT)){
        disjoint++;
        for(const q of pending)gl.deleteQuery(q);
        pending.length=0
      }
      while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
        const q=pending.shift();
        samples.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
        gl.deleteQuery(q)
      }
      const query=gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      const start=performance.now();
      try{return renderPost.call(this)}
      finally{wall.push(performance.now()-start);gl.endQuery(timer.TIME_ELAPSED_EXT);pending.push(query)}
    };
    S.run=true;
    while(S.run&&old-begin<duration*1000){
      await tick();
      const now=performance.now(),ms=now-old;
      frames.push(ms);old=now;
      const {blocks=0,facilities=0,submit=0}=m;
      const costs=[step,blocks,world-blocks,facilities,submit,drawMs-facilities-submit,ms-step-world-drawMs];
      for(let i=0;i<phases.length;i++){phases[i].sum+=costs[i];phases[i].max=Math.max(phases[i].max,costs[i])}
      const h=heap(),drop=lastHeap-h;lastHeap=h;
      peakHeap=Math.max(peakHeap,h);maxDrop=Math.max(maxDrop,drop);
      if(drop>1048576)drops++;
      const {memory,render}=renderer.info;
      calls+=render.calls;tri+=render.triangles;
      peakCalls=Math.max(peakCalls,render.calls);peakTri=Math.max(peakTri,render.triangles);
      peakGeo=Math.max(peakGeo,memory.geometries);peakTex=Math.max(peakTex,memory.textures);
      if(ms>50)events.push([Math.round(now-begin),+S.s.toFixed(1),+ms.toFixed(2),queue.length,...costs.map(v=>+v.toFixed(2)),Math.max(0,drop),render.calls,render.triangles]);
      const id=key(S.x,S.z);
      if(!active.has(id)&&![...active.keys()].some(k=>abs(k-id)<2||abs(abs(k-id)-2000)<2))missing++;
      if(last!==city.last){last=city.last;for(const {lod:d} of active.values())lods.add(d)}
      grades.add(engine17.grade);programs.add(renderer.info.programs.length);maxQueue=Math.max(maxQueue,queue.length);
    }
    S.run=false;m.probe=null;observe(watch.takeRecords());watch.disconnect();
    for(const fn of restore)if(fn)fn();
    if(timer&&post)post.render=renderPost;
    for(const q of pending)gl.deleteQuery(q);
    function dist(list){
      if(!list.length)return null;
      list.sort((a,b)=>a-b);
      return {count:list.length,median:list[Math.floor(list.length*.5)],p95:list[Math.floor(list.length*.95)],max:list.at(-1)}
    }
    const timing=fixed?{gpu:dist(samples),submit:dist(wall),disjoint,pending:pending.length}:null;
    const count=frames.length,seconds=(old-begin)/1000;
    frames.sort((a,b)=>a-b);
    const q=p=>frames[Math.floor(count*p)];
    return {fleet:window.V20?.status().loads,gpu,timing,seconds,frames:count,fps:count/seconds,p50:q(.5),p95:q(.95),p99:q(.99),max:frames.at(-1),
      over50:events.length,over100:frames.filter(x=>x>100).length,over1000:frames.filter(x=>x>1000).length,
      worst:events.sort((a,b)=>b[2]-a[2]).slice(0,16),longTasks:tasks.length,longest:tasks.sort((a,b)=>b[1]-a[1]).slice(0,12),
      initial,final:snapshots(),before,after:{...city.stats},transfers,phases,rendered:m.rendered-startFrame,calls:calls/count,triangles:tri/count,peakCalls,peakTri,
      heap:[startHeap,peakHeap,lastHeap],drops,maxDrop,missing,maxQueue,peakGeo,peakTex,programs:[...programs],
      grades:[...grades],lods:[...lods],distance:S.s,cab:S.cab,low,lost:gl.isContextLost(),error:gl.getError()}
   },[Number(duration),fixed,fromMetres]);
   assert(r.cab&&!r.low&&!r.missing&&!r.error&&!r.lost);
   if(fixed)assert.deepEqual(r.grades,[0]);
   assert(r.seconds>=Number(duration)&&r.distance>0);
   assert(!errors&&!requests);
   console.log(report.title,r.distance,r.frames,r.fps,r.p95,r.p99,r.max,r.over50);
   report.runs.push({sinceLaunch,...r});
   fs.writeFileSync(out,JSON.stringify({...report,errors,requests},null,1)+'\n');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
