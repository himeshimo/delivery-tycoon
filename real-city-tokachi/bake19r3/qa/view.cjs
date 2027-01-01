// Offline viewer smoke test. Usage: node bake19r3/qa/view.cjs <report-dir> [screenshot-dir]
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const [dir,preview]=process.argv.slice(2),issues=[];
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:1030}});
  p.on('pageerror',e=>issues.push(e.message));
  p.on('requestfailed',r=>issues.push(r.failure()?.errorText));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
  await p.goto(pathToFileURL(path.resolve(dir,'ベイク比較.html')).href,{timeout:40000});
  async function loaded(){
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('.compare img')].map(im=>im.decode())));
   assert(await p.evaluate(()=>[...document.querySelectorAll('.compare img')].every(i=>i.naturalWidth===1440&&i.naturalHeight===900)))
  }
  for(const width of [1440,390,1024]){
   await p.setViewportSize({width,height:1030});
   await loaded();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow '+width);
   if(preview){fs.mkdirSync(preview,{recursive:true});await p.screenshot({path:path.join(preview,'layout-'+width+'.jpg'),quality:88,fullPage:true})}
  }
  await p.setViewportSize({width:1440,height:1030});
  assert.equal(await p.locator('#locations button').count(),12);
  for(const b of await p.locator('#locations button').all()){
   await b.click();
   for(const pair of await p.locator('#pairs button').all()){
    await pair.click();await loaded();
    assert.equal(await pair.getAttribute('aria-pressed'),'true');
    assert(await p.evaluate(()=>['Left','Right'].every(d=>document.querySelector('#original'+d).href===document.querySelector('#'+d.toLowerCase()).src)));
   }
  }
  await p.locator('#zoom').click();
  assert.equal(await p.locator('#zoom').getAttribute('aria-pressed'),'true');
  await p.locator('#ratio').press('ArrowRight');assert.equal(await p.locator('#ratio').inputValue(),'525');
  await p.locator('#center').click();assert.equal(await p.locator('#ratio').inputValue(),'500');
  for(const key of ['lounge','gate']){
   await p.locator('[data-id='+key+']').click();
   assert.equal(await p.locator('#times tr').count(),3);
   assert(!/NaN|undefined/.test(await p.locator('#metrics').innerText()))
  }
  assert.deepEqual(issues,[]);
  console.log('PASS',browser.version(),'3 viewport widths, 12 views, all comparison pairs, zoom, slider, gate and lounge stats')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
