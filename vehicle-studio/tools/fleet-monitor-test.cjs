'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const output=path.resolve(process.argv[2]),root=path.resolve(__dirname,'..');
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1200,height:800}});
  const errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(path.join(root,'Library.html')).href);
  await page.waitForFunction(()=>!!window.TransitStudio);
  for(const low of [false,true]){
   await page.selectOption('#detail',{index:Number(low)});
   for(const profile of ['kawasaki','tokyu','odakyu','takushoku']){
    await page.selectOption('#monitor-profile',profile);
    await page.waitForFunction(id=>TransitStudio.active.root.getObjectByName('Cabin_Information').userData.content.profile===id,profile);
    const sample=await page.evaluate(()=>{
     const s=TransitStudio.active.root.getObjectByName('Cabin_Information'),c=s.userData.content;
     let face;s.traverse(o=>{if(o.material?.map?.image instanceof HTMLCanvasElement)face=o.material.map.image});
     return {image:face.toDataURL('image/png'),content:c};
    });
    assert.equal(sample.content.nextStop,'中札内');
    if(!low)fs.writeFileSync(path.join(output,profile+'.png'),Buffer.from(sample.image.split(',')[1],'base64'));
   }
   await page.click('#board');await page.waitForFunction(()=>TransitStudio.state.passenger==='seated');
   await page.click('#request-stop');await page.waitForFunction(()=>TransitStudio.active.root.getObjectByName('Cabin_Information').userData.content.stopRequested===true);
   await page.click('#reset');await page.selectOption('#monitor-profile','');
   await page.waitForFunction(()=>!TransitStudio.active.root.getObjectByName('Cabin_Information').userData.content.profile);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);console.log(browser.version(),'4 display profiles x 2 LODs, request and reset, offline');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
