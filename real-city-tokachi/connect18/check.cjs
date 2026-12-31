// Verify the live departure action, Kawasaki adapter and Keikyu Central Exit.
// Run from the module root. No browser profile, remote requests or save files.
'use strict';
const {chromium}=require('playwright'),{spawn}=require('node:child_process');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const server=spawn('python',['-B','connect18/start.py','--port','0',...process.argv.slice(2)],{windowsHide:true,stdio:['ignore','pipe','inherit']});
 let browser;
 try{
   const base=await new Promise((resolve,reject)=>{
     server.once('error',reject);server.once('exit',()=>reject(Error('local server exited')));
     server.stdout.once('data',line=>resolve(line.toString().trim()))
   });
   assert(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(base));
   assert.equal((await fetch(base,{method:'HEAD'})).status,200);
   assert.equal((await fetch(base+'city/README.md',{method:'HEAD'})).status,404);
   browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
   const p=await browser.newPage({viewport:{width:1360,height:768}});
   let remote=0,issues=[];
   await p.route('**/*',r=>{
     const url=r.request().url();
     if(url.startsWith(base)||!/^https?:/.test(url))return r.continue();
     remote++;return r.abort();
   });
   p.on('pageerror',e=>{console.error(e.message.slice(0,180));issues.push('script')});
   p.on('response',r=>{if(!r.ok()){issues.push(r.status());console.error(r.status(),r.url().replace(base,'').slice(0,100))}});
   const shot=async name=>{
     if(process.env.PREVIEW)await p.screenshot({path:path.join(process.env.PREVIEW,name+'.jpg'),quality:93})
   };
   await p.goto(base,{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   await p.evaluate(()=>selectSpot(stops.findIndex(s=>s[0]===Air18.stops().at(-1)[0]),false));
   await p.locator('#toKawasaki').waitFor();
   const started=Date.now();
   await Promise.all([p.waitForURL(base+'arrival',{waitUntil:'domcontentloaded',timeout:60000}),p.click('#toKawasaki')]);
   assert((await p.title()).includes('京急川崎'));
   await shot('connection');
   await p.waitForFunction(()=>document.body.dataset.arrival,null,{timeout:260000});
   const status=await p.evaluate(()=>document.body.dataset.arrival);
   await shot('keikyu');
   assert.equal(status,'ready');
   const result=await p.evaluate(()=>{
     const doc=document.querySelector('iframe'),r=doc.contentWindow.RC031;
     const {lines,route}=r.rides.find(t=>t.id==='keikyu'),station=lines.stations[0];
     const [x,y,z]=r.walker.at.toArray(),s=route.nearest(x,z),at=route.at(s);
     const a=route.angle(s),u=Math.cos(a)*(x-at.x)-Math.sin(a)*(z-at.z);
     return {station:station.name,fromCenter:s-station.middle,offset:u,relativeY:y-at.g,
       view:r.current().view,walk:r.walker.on,ready:doc.contentDocument.body.dataset.ready,focus:document.activeElement===doc,
       stationMenu:doc.contentDocument.getElementById('jump')?.selectedOptions[0]?.textContent,
       staleHint:doc.contentDocument.getElementById('message')?.textContent.includes('エスカレーター')}
   });
   console.log(JSON.stringify({edge:browser.version(),loadMs:Date.now()-started,result,remote,issues}));
   assert.equal(result.station,'京急川崎');assert(result.walk&&result.view==='walk'&&result.ready==='1'&&result.focus);
   assert(Math.abs(result.fromCenter-95)<2&&Math.abs(result.offset+2.8)<1&&Math.abs(result.relativeY+.36)<1.2);
   assert.equal(result.staleHint,false);assert.match(result.stationMenu,/京急川崎駅/);
   assert.equal(remote,0);assert.deepEqual(issues,[]);
 }finally{
   try{await browser?.close()}finally{server.kill()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
