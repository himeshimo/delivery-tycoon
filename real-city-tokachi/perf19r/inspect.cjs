'use strict';
// Auxiliary experiment. A separate browser, never mixed into the road benchmark.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');

// Transient trace. Persist only durations for the tested renderer's main thread.
// Nested V8 tasks must not double-count their containing pause.
function gcReport(entries,thresholds){
 const start=entries.find(e=>e.name==='obo-start'),end=entries.find(e=>e.name==='obo-end');
 if(!start||!end)return {available:false};
 const intervals=[];
 for(const e of entries){
   if(e.pid!==start.pid||e.tid!==start.tid||e.ts<start.ts||e.ts>end.ts||!e.dur||!(/^(?:V8\.GC|MinorGC|MajorGC)/.test(e.name)))continue;
   intervals.push([(e.ts-start.ts)/1000,(e.ts+e.dur-start.ts)/1000]);
 }
 intervals.sort((a,b)=>a[0]-b[0]);
 const union=[];
 for(const [l,r] of intervals){
   const prev=union.at(-1);
   if(prev&&prev[1]>=l)prev[1]=Math.max(prev[1],r);
   else union.push([l,r]);
 }
 const durations=union.map(([a,b])=>[+a.toFixed(2),+(b-a).toFixed(2)]).sort((a,b)=>b[1]-a[1]);
 const overlap=thresholds.map(([end,d])=>union.reduce((s,[a,b])=>s+Math.max(0,Math.min(b,end)-Math.max(a,end-d)),0));
 return {available:intervals.length>0,duration:(end.ts-start.ts)/1000,entries:intervals.length,intervals:union.length,
   total:+durations.reduce((s,c)=>s+c[1],0).toFixed(2),longest:durations.slice(0,8),longFrames:thresholds.length,
   overlap:+overlap.reduce((a,b)=>a+b,0).toFixed(2),peakOverlap:+Math.max(0,...overlap).toFixed(2)};
}
(async()=>{
 const [html,label]=process.argv.slice(2);
 assert(['previous','candidate','control','release'].includes(label));
 const sha256=createHash('sha256').update(fs.readFileSync(html)).digest('hex');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try{
  const viewport={width:1360,height:768},p=await b.newPage({viewport,offline:true});
  let errors=0,requests=0;
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests++});
  p.on('pageerror',()=>errors++);
  p.on('console',m=>{if(m.type()==='error')errors++});
  await p.goto(pathToFileURL(path.resolve(html)).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const report={title:await p.title(),sha256,edge:b.version(),viewport};
  // No tracing or synchronous WebGL readback while evaluating the terminal.
  report.terminal=await p.evaluate(async()=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve)),m=engine17.metrics;
    const recorded=[];
    for(const index of [106,89,90,91,92,93,94,95,89,106,89,90,91,92,93,94,95,89,106]){
      const t=performance.now();
      const peaks={blocks:0,facility:0,submit:0};
      m.probe=()=>{
        peaks.blocks=Math.max(peaks.blocks,m.blocks);
        peaks.facility=Math.max(peaks.facility,m.facilities);
        peaks.submit=Math.max(peaks.submit,m.submit)
      };
      selectSpot(index,false);
      const sync=performance.now()-t;
      let first=0,last=t,peakHeap=0;
      const frames=[],calls=[],tri=[];
      let i=0;
      do{
        dirty=true;
        await tick();i++;
        const now=performance.now();
        if(i===1)first=now-t;
        frames.push(now-last);last=now;
        calls.push(renderer.info.render.calls);tri.push(renderer.info.render.triangles);
        peakHeap=Math.max(peakHeap,performance.memory.usedJSHeapSize);
      }while((i<48||queue.length)&&i<640);
      const waiting=queue.length;
      const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
      recorded.push({index,name:stops[index][0],sync,first,peaks,frames:i,waiting,elapsed:last-t,median:median(frames),
       max:Math.max(...frames),over50:frames.filter(d=>d>50).length,peakHeap,
       calls:median(calls.slice(-18)),triangles:median(tri.slice(-18)),...renderer.info.memory,programs:renderer.info.programs.length});
    }
    m.probe=null;return recorded
  });
  // Hold position. All comparisons use the same controls, light and scene.
  // Only change the specific object's visibility. AO is the post-pass, not sun shadows.
  report.ablation=await p.evaluate(async()=>{
    const post=engine17.post,baseline=post?.shading;
    const groups={signal:[],foliage:[],shops:[]},results=[];
    world.traverseVisible(o=>{
      if(o.name.startsWith('signal19.'))groups.signal.push(o);
      if(o.name.startsWith('nature16/'))groups.foliage.push(o);
    });
    for(const area of staticAreas)if(area.mesh?.visible&&/=>store\(/.test(String(area.fn)))groups.shops.push(area.mesh);
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
    for(const item of ['base','signal','shops','foliage','AO','base']){
      const group=groups[item]||[];
      for(const o of group)o.visible=false;
      if(post)post.shading=item==='AO'?false:baseline;
      fullRender=true;
      const frames=[],calls=[],tri=[],submits=[];
      engine17.metrics.probe=()=>{};
      let last=performance.now();
      for(let i=0;i<55;i++){
        dirty=true;await tick();const now=performance.now();
        if(i>=9){frames.push(now-last);calls.push(renderer.info.render.calls);tri.push(renderer.info.render.triangles);submits.push(engine17.metrics.submit)}
        last=now
      }
      engine17.metrics.probe=null;
      results.push({item,objects:group.length,shading:post?.shading,frame:median(frames),cpuSubmit:median(submits),calls:median(calls),triangles:median(tri)});
      for(const o of group)o.visible=true;
    }
    if(post)post.shading=baseline;fullRender=true;dirty=true;return results
  });
  // Trace only a separate short drive after the terminal and control tests.
  const cdp=await p.context().newCDPSession(p),entries=[];
  cdp.on('Tracing.dataCollected',({value})=>{
    for(const {name,pid,tid,ts,dur} of value)if(/^(?:obo-(?:start|end)$|V8\.GC|MinorGC|MajorGC)/.test(name))entries.push({name,pid,tid,ts,dur});
  });
  await cdp.send('Tracing.start',{categories:'v8,blink.user_timing',options:'record-continuously',transferMode:'ReportEvents'});
  const times=await p.evaluate(async()=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    mode12(true);beginTour(0,false);S.rate=1;
    for(let i=0;i<100&&(queue.length||i<5);i++)await tick();
    const t=performance.mark('obo-start').startTime,a=[];
    let prev=t;
    S.run=true;
    while(performance.now()-t<15000){
      await tick();const now=performance.now();
      if(now-prev>50)a.push([now-t,now-prev]);
      prev=now;
    }
    S.run=false;performance.mark('obo-end');return a;
  });
  const drained=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
  await cdp.send('Tracing.end');await drained;
  report.gc=gcReport(entries,times);
  assert(!errors&&!requests);
  report.errors=errors;report.requests=requests;
  fs.writeFileSync(path.join(__dirname,label+'-inspect.json'),JSON.stringify(report,null,1)+'\n');
  console.log('terminal first',report.terminal.map(x=>+x.first.toFixed(1)),'ablation',report.ablation.map(x=>[x.item,x.objects,x.calls,x.triangles]),'GC',report.gc)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
