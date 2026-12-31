'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const testGsi=process.argv.includes('--gsi');
  const p=await browser.newPage({viewport:{width:1360,height:820},offline:!testGsi});
  const errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto(pathToFileURL(path.resolve('実景照合.html')).href);
  const count=await p.locator('#place option').count();
  assert.equal(count,20);
  for(let i=0;i<count;i++){
   await p.selectOption('#place',String(i));
   await p.evaluate(()=>Promise.all(['base','game'].map(id=>document.getElementById(id).decode())));
  }
  await p.selectOption('#place','4');
  assert.deepEqual(net,[]);
  if(testGsi){
   await p.click('#load');
   await p.waitForFunction(()=>document.querySelector('#tiles img')||document.querySelector('#status').textContent.includes('取得できない'));
   assert(await p.locator('#tiles img').count()>=6);
   assert(net.every(url=>url.startsWith('https://maps.gsi.go.jp/xyz/seamlessphoto/')));
   await p.click('#load');
   assert.equal(await p.locator('#tiles img').count(),0)
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({count,errors,testGsi,requestedTiles:net.length}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
