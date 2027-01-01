// Run from the module. Compares the actual UI path, including deferred work.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const report={edge:browser.version(),errors:[],net:[],versions:[]};
  const targets=process.env.CURRENT_ONLY?[]:[process.env.BEFORE||'REAL-CITY-TOKACHI-0.1.6-open.html'];
  targets.push(process.env.OUT||'REAL-CITY-TOKACHI-0.1.7.html');
  for(const target of targets){
   const p=await browser.newPage({offline:true,viewport:{width:1360,height:768}});
   p.on('pageerror',e=>report.errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
   p.on('request',r=>{if(/^https?:/.test(r.url()))report.net.push(r.url())});
   const launch=Date.now();
   await p.goto(pathToFileURL(resolve(target)).href,{timeout:90000});
   await p.waitForFunction(()=>window.ready,null,{timeout:90000});
   const entry={title:await p.title(),bootMS:Date.now()-launch,results:[]};
   const current=target===targets.at(-1);
   assert(entry.title.endsWith(current?'0.1.7':'0.1.6-open'));
   await p.evaluate(()=>{mode12(true);draw()});
   for(const i of [1,44,3,0,55,49,52,4,1]){
    const row=await p.evaluate(async i=>{
     const gl=renderer.getContext(),px=new Uint8Array(4);
     function fence(){gl.readPixels(234,378,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}
     fence();
     const start=performance.now();
     selectSpot(i,false);draw();fence();
     const firstMS=performance.now()-start,pending=queue.length,initial=active.size;
     let frames=0;
     while(queue.length&&frames++<500)await new Promise(r=>requestAnimationFrame(r));
     fence();
     const settledMS=performance.now()-start,complete=active.size;
     // Test jump cancellation and full LOD convergence against the same camera.
     const lods=()=>Array.from(active,([k,m])=>[k,m.lod]).sort((a,b)=>a[0]-b[0]);
     const asyncTiles=JSON.stringify(lods());
     refresh(true);draw();fence();
     return {i,firstMS,settledMS,frames,initial,pending,complete,converged:asyncTiles===JSON.stringify(lods()),
       err:gl.getError(),lost:gl.isContextLost(),cab:S.cab,area:S.area};
    },i);
    assert(row.cab&&row.area===i&&row.converged&&!row.err&&!row.lost&&row.initial>0);
    entry.results.push(row);
   }
   if(current){
    entry.engine=await p.evaluate(async()=>{
     for(let i of [0,4,1,3,44,55,1,12])selectSpot(i,false);
     let n=0;
     while(queue.length&&n++<500)await new Promise(r=>requestAnimationFrame(r));
     const {post,light}=engine17;
     const dimensions=()=>[renderer.domElement.width,renderer.domElement.height,post.color.width,post.color.height];
     const original=dimensions();
     const gpu=renderer.getContext();
     return {original,area:S.area,pending:queue.length,cache:cache16,count:recent16.size,
       shadows:light.csm.lights.length,env:!!scene.environment,halos:post.halos.length,
       exposure:!!post.last,samples:post.color.samples,err:gpu.getError(),lost:gpu.isContextLost()};
    });
    const e=entry.engine;
    assert(e.area===12&&!e.pending&&e.cache.hits>0&&e.cache.bytes<=e.cache.limit&&e.count<=48);
    assert(!e.err&&!e.lost&&e.shadows===3&&e.env&&e.halos===5&&e.exposure);
    assert.deepEqual(e.original,[1360,768,1360,768]);
    await p.setViewportSize({width:960,height:540});
    await p.waitForFunction(()=>engine17.post.shade.width===960);
    await p.evaluate(()=>{$('help').click();$('quality').click();draw()});
    assert(await p.evaluate(()=>low&&!renderer.shadowMap.enabled&&renderer.getContext().getError()===0));
    await p.evaluate(()=>{$('help').click();$('quality').click();draw()});
    assert(await p.evaluate(()=>!low&&renderer.shadowMap.enabled&&engine17.post.color.height===540&&renderer.getContext().getError()===0));
   }
   console.log(entry.title, entry.bootMS,entry.results.map(r=>[r.i,Math.round(r.firstMS),Math.round(r.settledMS)]));
   report.versions.push(entry);
   await p.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.net,[]);
  fs.writeFileSync('fusion.json',JSON.stringify(report,null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
