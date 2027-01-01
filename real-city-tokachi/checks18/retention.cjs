// Diagnostic only. requestGC is deliberately excluded from the timing runs.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex');
(async()=>{
 const html=path.resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.9-R.html'),sha256=hash(html);
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:768},offline:true});
  const issues=[],passes=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
  await page.goto(pathToFileURL(html).href,{timeout:120000});
  await page.waitForFunction(()=>window.ready,null,{timeout:120000});
  const snapshot=()=>page.evaluate(()=>({
   js:performance.memory.usedJSHeapSize,...renderer.info.memory,programs:renderer.info.programs.length,
   jobs:queue.length,gl:renderer.getContext().getError()
  }));
  await page.requestGC();
  const initial=await snapshot();
  for(let pass=1;pass<=6;pass++){
   const visits=await page.evaluate(async()=>{
    const tick=()=>new Promise(r=>requestAnimationFrame(r)),visits=[];
    for(const idx of [55,101,102,103,90,92,93,94]){
     const before=renderer.info.programs.length,tex=renderer.info.memory.textures;
     const start=performance.now();
     S.cab=false;selectSpot(idx,false);
     await tick();
     const firstFrame=performance.now()-start;
     let frames=1;
     while(frames<42||queue.length){
      await tick();frames++;
      if(performance.now()-start>60000)throw Error('world load timeout')
     }
     visits.push({idx,firstFrame,programDelta:renderer.info.programs.length-before,
      textureDelta:renderer.info.memory.textures-tex,js:performance.memory.usedJSHeapSize})
    }
    return visits
   });
   const before=await snapshot();
   await page.requestGC();
   const after=await snapshot();
   passes.push({pass,visits,before,after});
   assert.equal(after.gl,0);
   console.log(pass,before.js,after.js,after.programs,after.textures,after.geometries)
  }
  assert.equal(hash(html),sha256);assert.deepEqual(issues,[]);
  const result={edge:browser.version(),sha256,initial,passes,issues};
  fs.writeFileSync(process.argv[3]||'evidence/retention19r.json',JSON.stringify(result,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
