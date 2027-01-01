// Launch the local package guide without making network requests.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const [folder,preview]=process.argv.slice(2);
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const page=await b.newPage({viewport:{width:1320,height:932},offline:true}),issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
  const file=name=>pathToFileURL(path.resolve(folder,name)).href;
  await page.goto(file('試遊ガイド.html'));
  for(const width of [1320,390]){
    await page.setViewportSize({width,height:932});
    for(const view of ['stand','sit']){
      for(const button of await page.locator('[data-view='+view+']').all())await button.click();
      const current=await page.evaluate(async()=>{
        await Promise.all([...document.images].map(img=>img.decode()));
        return {width:document.documentElement.scrollWidth,images:[...document.images].map(r=>r.src)}
      });
      assert.equal(width,current.width);
      assert.equal(current.images.length,3);
      for(const name of current.images.slice(0,2))assert(name.endsWith('-'+view+'.jpg'));
    }
    if(preview&&width===1320)await page.screenshot({path:preview,fullPage:true,quality:88})
  }
  const trial=file('REAL-CITY-TOKACHI-0.1.9-R2.html');
  const links=await page.locator('a.cta').evaluateAll(all=>all.map(a=>a.href));
  assert.deepEqual(links,[trial,...[140,141,93].map(i=>trial+'#place='+i+'&view=d')]);
  await page.setViewportSize({width:1360,height:768});
  await page.locator('a.cta').last().click({timeout:120000});
  await page.waitForFunction(()=>window.ready,null,{timeout:120000});
  const at=await page.evaluate(()=>[stops[S.area][0],S.air,S.cab,Air18.inside(),$('transferChoice').open]);
  assert.deepEqual(at,['空港 2F 搭乗口',false,false,true,false]);
  assert.deepEqual(issues,[]);console.log('Guide OK',at)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
