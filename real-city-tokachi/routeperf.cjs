const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});let net=[],errors=[];
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(require('url').pathToFileURL(path.resolve(process.env.OUT||'test.html')).href,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:40000});
  let rows=await p.evaluate(async()=>{
   const gl=renderer.getContext(),px=new Uint8Array(4),tick=()=>new Promise(done=>requestAnimationFrame(done));
   let results=[];mode12(true);
   for(let [start,end] of [[0,685],[3050,3880],[23960,24772]]){
    beginTour(start,false);S.rate=2;
    for(let x=0;x<6;x++)await tick();
    let t=performance.now(),prev=t,history=[],stalls=[],top=0,last=key(S.x,S.z),change=0,updates=0,old=(typeof engine17==='undefined'?lastPos:engine17.city.last),miss=0;
    S.run=true;
    while(S.s<end&&S.run){
     await tick();
     gl.readPixels(640,360,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
     let now=performance.now(),dt=now-prev;prev=now;
     history.push(dt);if(dt>16.7)stalls.push([+S.s.toFixed(1),+dt.toFixed(1),queue.length]);
     top=Math.max(top,renderer.info.memory.geometries);
     let cur=key(S.x,S.z);if(last!==cur){change++;last=cur}
     if(old!==(typeof engine17==='undefined'?lastPos:engine17.city.last)){updates++;old=(typeof engine17==='undefined'?lastPos:engine17.city.last)}
     if(!active.has(cur)&&![...active.keys()].some(k=>abs(k-cur)<2||abs(abs(k-cur)-2000)<2))miss++;
    }
    S.run=false;history.sort((a,b)=>a-b);
    results.push({start,end:S.s,ms:prev-t,count:history.length,fps:history.length*1000/(prev-t),p95:history[floor(history.length*.95)],max:history.at(-1),stalls,updates,change,miss,peak:top,lost:gl.isContextLost(),err:gl.getError()})
   }
   return results
  });
  fs.writeFileSync('routeperf.json',JSON.stringify({rows,errors,net},null,2));
  for(let r of rows){console.log(r.start,r.end,r.fps,r.p95,r.max,r.stalls.length);assert(!r.err&&!r.lost&&!r.miss)}
  assert(!net.length&&!errors.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
