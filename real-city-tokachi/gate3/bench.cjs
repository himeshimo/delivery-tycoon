// Production gate view, warm scene, continuous camera motion. No time scaling.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
(async()=>{
 const report=[];
 for(const name of ['REAL-CITY-TOKACHI-0.1.9-R2.html','REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html']){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
  try{
   const viewport={width:1360,height:768},p=await b.newPage({viewport,offline:true}),issues=[];
   p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
   await p.goto(pathToFileURL(path.resolve(name)).href,{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   const sample=await p.evaluate(async()=>{
    const tick=()=>new Promise(requestAnimationFrame);
    const [x,z]=Air18.point(42,-27),[u,v]=Air18.point(42,-32.44);
    jump(135,false);pose(x,6.29,z,u,6.42,v);refresh(true);draw();
    for(let i=0;i<120&&(queue.length||i<40);i++)await tick();
    const base=S.yaw,dt=[],m=engine17.metrics,t0=performance.now(),start=m.rendered;
    let prev=t0,maxHeap=0,calls=0,tris=0;
    while(prev-t0<20000){
      S.yaw=base+.28*Math.sin((prev-t0)*Math.PI/2000);dirty=true;
      await tick();const n=performance.now();dt.push(n-prev);prev=n;
      maxHeap=Math.max(maxHeap,performance.memory.usedJSHeapSize);
      calls=Math.max(calls,renderer.info.render.calls);tris=Math.max(tris,renderer.info.render.triangles)
    }
    dt.sort((a,b)=>a-b);
    const ms=prev-t0,frames=m.rendered-start;
    return {ms,frames,ticks:dt.length,fps:frames*1000/ms,percentiles:[.5,.95,.99,1].map(q=>dt[Math.ceil(dt.length*q)-1]),
     over50:dt.filter(x=>x>50).length,maxHeapMiB:maxHeap/1048576,maxCalls:calls,maxTriangles:tris,webgl:renderer.getContext().getError()}
   });
   assert.deepEqual(issues,[]);assert(sample.frames>0&&sample.webgl===0);
   report.push({name,edge:b.version(),viewport,sha256:createHash('sha256').update(fs.readFileSync(name)).digest('hex'),...sample});
   console.log(report.at(-1))
  }finally{await b.close()}
 }
 fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1});
