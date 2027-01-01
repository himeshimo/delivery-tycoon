'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict'),{chromium}=require('playwright');
async function main(){
 const base=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'evidence/transit-review');fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'msedge'}),errors=[],network=[],records=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(path.join(base,'Library.html')).href);await page.waitForFunction(()=>!!window.TransitStudio);
  const contextInfo=await page.evaluate(()=>{const gl=TransitStudio.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],ua:navigator.userAgent}});
  for(const mode of ['bus','rail','air']){
   await page.click('[data-mode='+mode+']');
   for(const low of [false,true]){
    await page.selectOption('#detail',{index:Number(low)});
    await page.waitForTimeout(380);
    if(!low){
     await page.locator('#scene').screenshot({path:path.join(out,mode+'-exterior.jpg'),quality:90});
     if(mode!=='air'){
      await page.click('#door');await page.waitForFunction(()=>TransitStudio.state.doors>.96);
      await page.click('#board');await page.waitForTimeout(5200);
      await page.locator('#scene').screenshot({path:path.join(out,mode+'-passenger.jpg'),quality:90});
      await page.click('[data-view=driver]');await page.locator('#scene').screenshot({path:path.join(out,mode+'-driver.jpg'),quality:85});
      await page.click('#dest');assert.equal(await page.evaluate(()=>TransitStudio.state.dest),1);
      await page.click('#leave');await page.waitForFunction(()=>TransitStudio.state.view==='platform');
      if(mode==='rail'){
       await page.click('#pair');await page.waitForFunction(()=>TransitStudio.world.children.filter(o=>o.name===TransitStudio.active.root.name).length===2);
       await page.click('#pair')
      }
      await page.click('#reset')
     }else{
      await page.click('[data-view=platform]');await page.locator('#scene').screenshot({path:path.join(out,'air-deck.jpg'),quality:90});
      for(let i=0;i<15;++i){await page.click('#seek');if(await page.evaluate(()=>TransitStudio.state.phase.includes('上昇')))break}
      await page.click('[data-view=outside]');await page.locator('#scene').screenshot({path:path.join(out,'air-flight.jpg'),quality:90});
      await page.click('#reset')
     }
     await page.click('#light');assert(await page.evaluate(()=>TransitStudio.state.night));await page.click('#light');
     await page.selectOption('#paint',{index:1});await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>TransitStudio.state.paint),1);
     await page.selectOption('#paint',{index:0});await page.click('[data-view=outside]')
    }
    await page.click('#play');await page.click('#seek');await page.click('#seek');
    if(mode==='air'){for(let n=0;n<9;n++){await page.click('#seek');if(await page.evaluate(()=>TransitStudio.state.phase==='上昇'))break}}
    await page.waitForFunction(()=>TransitStudio.state.velocity>1);
    const metric=await page.evaluate(async()=>{
     const samples=[];let previous=await new Promise(requestAnimationFrame);
     for(let i=0;i<135;i++){
      const now=await new Promise(requestAnimationFrame);if(i>=15)samples.push(now-previous);previous=now
     }
     const mean=samples.reduce((a,b)=>a+b)/samples.length;samples.sort((a,b)=>a-b);
     const r=TransitStudio.renderer.info.render;
     return {fps:1000/mean,p95ms:samples[Math.floor(samples.length*.95)],worstMs:samples.at(-1),triangles:r.triangles,drawCalls:r.calls}
    });assert(metric.triangles>1000&&metric.fps>0);records.push({mode,low,...metric});console.log(mode,low,metric.fps.toFixed(1));
    await page.click('#play');await page.click('#reset')
   }
  }
  const flight=await page.evaluate(()=>{
   const duration=TransitFlight.duration,dt=.05;let prev=TransitFlight(0),maxStep=0,minY=Infinity,gearMin=1,gearMax=0,maxAcceleration=0;
   for(let t=dt;t<=duration+dt;t+=dt){const p=TransitFlight(t);
    maxStep=Math.max(maxStep,Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z));maxAcceleration=Math.max(maxAcceleration,Math.abs(p.speed-prev.speed)/dt);
    minY=Math.min(minY,p.y);gearMin=Math.min(gearMin,p.gear);gearMax=Math.max(gearMax,p.gear);prev=p}
   return {duration,dt,maxStep,minY,gearMin,gearMax,maxAcceleration,phases:TransitFlight.phases}
  });assert(flight.maxStep<6&&flight.minY>=0&&flight.gearMin===0&&flight.gearMax===1);
  await page.click('[data-mode=road]');const legacy=page.frameLocator('#legacy');await legacy.locator('body[data-ready=true]').waitFor();
  for(const [key,id] of [['1','pcx'],['2','van'],['3','gyro']]){
   await legacy.locator('[data-car="'+id+'"]').click();assert.equal(await legacy.locator('body').evaluate(el=>el.ownerDocument.defaultView.Studio.state.id),id)
  }
  await legacy.locator('#test').click();await page.waitForTimeout(500);assert(await legacy.locator('body').evaluate(el=>el.ownerDocument.defaultView.Studio.state.drive.speed>0));
  await page.click('[data-mode=bus]');await page.selectOption('#detail',{index:0});await page.screenshot({path:path.join(out,'studio.jpg'),quality:92});
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({browser:browser.version(),...contextInfo,framesPerCase:120,results:records,flight,legacy:['pcx','van','gyro','gyro-course'],errors,network},null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
