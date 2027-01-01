// Confirm that all comparisons and sound samples work in the offline release.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const [dir,preview]=process.argv.slice(2),b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const file=name=>pathToFileURL(path.resolve(dir,name)).href;
 try{
  const p=await b.newPage({offline:true,viewport:{width:1320,height:910}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.failure()?.errorText));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  for(const guide of ['試遊ガイド.html','実景比較.html']){
   if(guide==='実景比較.html'&&!fs.existsSync(path.resolve(dir,guide)))continue;
   await p.goto(file(guide));
   await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
   for(const w of [390,1320]){
    await p.setViewportSize({width:w,height:910});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w)
   }
   if(preview&&guide==='試遊ガイド.html')await p.screenshot({path:preview,quality:88,fullPage:true});
   await p.evaluate(()=>{
    window.bufferStarts=[];
    const s=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...a){bufferStarts.push(this.buffer.duration);return s.apply(this,a)}
   });
   for(const k of ['before','detail','open','denied','confirm','front']){
    await p.locator('[data-img='+k+']').click();
    await p.evaluate(()=>document.querySelector('#scene').decode());
    assert((await p.locator('#scene').getAttribute('src')).endsWith('/'+k+'.jpg'))
   }
   for(const k of ['ok','error','open','close']){
    await p.locator('[data-snd='+k+']').click();await p.waitForTimeout(480)
   }
   assert.deepEqual(await p.evaluate(()=>bufferStarts),[.19,.36,.42,.42]);
   const local=await p.locator('a').evaluateAll(aa=>aa.map(a=>a.href).filter(h=>h.startsWith('file:')));
   for(const link of local)assert(fs.existsSync(new URL(link)),link);
   console.log('PASS',guide,'6 views, 4 sounds, 390/1320,',local.length,'links')
  }
  await p.locator('.go').first().click({timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  await p.locator('#gate3Tap').waitFor({state:'visible',timeout:60000});
  const start=await p.evaluate(()=>Air18.uv());
  assert(Math.abs(start[0]-40.72)<.02&&Math.abs(start[1]+30.62)<.02);
  await p.locator('#gate3Tap').click();
  await p.waitForFunction(()=>Boarding3.state()[0].turn===1);
  assert.deepEqual(errors,[]);console.log('PASS launch at left reader, open, offline',start)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
