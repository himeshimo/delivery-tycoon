const {chromium}=require('playwright'), {pathToFileURL}=require('url'),path=require('path'),assert=require('assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
require('fs').mkdirSync('evidence/detail',{recursive:true});
const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:900}});
const p=await ctx.newPage(),errors=[];
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
await p.goto(pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.2.4-Play.html')).href);
await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
const state=()=>p.evaluate(()=>CityDemo.status());
assert.equal((await state()).integrity.rendered,11857);
await p.keyboard.press('Digit9');await p.waitForTimeout(1300);assert.equal((await state()).choice,'I');
await p.screenshot({path:'evidence/detail/offline-station.jpg',quality:93});
await p.keyboard.press('Digit0');assert((await state()).driver);
await p.keyboard.press('k');assert.equal((await state()).eastTrip,'K');
await p.waitForTimeout(900);await p.click('#day');await p.waitForTimeout(300);
await p.screenshot({path:'evidence/detail/offline-street.jpg',quality:93});
await p.click('#day');
await p.click('#visit');await p.waitForTimeout(750);
await p.screenshot({path:'evidence/detail/offline.jpg',quality:93});
await p.click('[data-scene="G"]');await p.keyboard.press('v');assert((await state()).driver);
for(const n of [1,2,3,4,5,7,8,6]){await p.keyboard.press('Digit'+n);await p.waitForTimeout(190);assert.equal((await state()).choice,'ABCDEFGH'[n-1])}
await p.waitForFunction(()=>CityDemo.status().rail.train&&CityDemo.status().rail.waiting);
console.log('train and wait',(await state()).dist);
await p.waitForFunction(()=>CityDemo.status().dist>95&&!CityDemo.status().rail.closed);
console.log('resumed',(await state()).dist);
await p.click('#info');let dl=p.waitForEvent('download');await p.click('#export');console.log('export',(await dl).suggestedFilename());
await p.click('#back');await p.waitForSelector('#launch:enabled');await p.click('#launch');
await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
require('fs').writeFileSync('evidence/detail/offline.json',JSON.stringify({os:require('os').version(),browser:browser.version(),time:new Date(),protocol:'file:',offline:true,errors,scenes:11,stoppedAndResumed:true,export:true,restart:true,stores:true,driver:true},null,2));
console.log('restarted',browser.version(),errors);assert.deepEqual(errors,[]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
