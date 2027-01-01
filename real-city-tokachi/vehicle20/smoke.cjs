// Local ZIP/clone smoke test. Open the actual gallery link in an offline context.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
   const page=await browser.newPage({offline:true,viewport:{width:1360,height:768}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
   await page.goto(pathToFileURL(resolve('vehicle20/index.html')).href);
   const links=await page.evaluate(async()=>{
     const list=[];
     for(const tab of document.querySelectorAll('nav button')){
       tab.click();
       for(const card of document.querySelectorAll('#list button')){
         card.click();
         const img=document.querySelector('#main');await img.decode();
         if(img.naturalWidth!==1366||img.naturalHeight!==768)throw Error('missing photo '+img.alt);
         list.push(document.querySelector('#launch').hash.slice(9))
       }
     }
     document.querySelector('nav button').click();return list
   });
   assert.equal(links.length,29);
   if(process.argv[2])await page.screenshot({path:process.argv[2],fullPage:true});
   await page.click('#launch',{timeout:90000});
   await page.waitForFunction(()=>window.ready,null,{timeout:120000});
   assert(await page.evaluate(ids=>Bus20.stopSide()&&ids.every(id=>[Bus20,Rail20,Air20,Road20].some(m=>m.choices.some(c=>id===c[0]))),links));
   await page.keyboard.press('e');
   await page.waitForFunction(()=>Bus20.status().passenger==='seated',null,{timeout:30000});
   await page.keyboard.press('b');
   assert(await page.evaluate(()=>Bus20.status().requested===1));
   await page.keyboard.press('t');await page.locator('#vTabs button').nth(1).click();
   await page.click('[data-vehicle=railSeat]');
   await page.waitForFunction(()=>!Bus20.onboard()&&Rail20.status().seated);
   await page.keyboard.press('Escape');
   assert(await page.evaluate(()=>!V20.riding()));
   assert.deepEqual(errors,[]);
   console.log('PASS',browser.version(),links.length,'photos, offline bus link, ride, bell request, rail seat, exit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
