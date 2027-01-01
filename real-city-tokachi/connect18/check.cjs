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
   const launch=base+"#gate3=left";
   await p.goto(launch,{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   assert(await p.evaluate(()=>stops[S.area][0]==="搭乗口3・左レーン"&&!S.cab&&!S.air&&Math.hypot(...Air18.uv().map((v,i)=>v-[40.72,-30.62][i]))<.2));
   await p.keyboard.press('e');
   const trip=await p.evaluate(()=>{
     function visit(i){selectSpot(stops.findIndex(s=>s[0]===Air18.stops()[i][0]),false);draw()}
     function go(u,v){
       const [x,z]=Air18.point(u,v);
       Mobility17.stop();Mobility17.key('KeyW',true);
       for(let j=0;j<700&&Math.hypot(x-S.x,z-S.z)>.08;j++){
         S.yaw=Math.atan2(z-S.z,x-S.x);
         advanceTokachi17(.05);
       }
       Mobility17.key('KeyW',false);Mobility17.stop();
       if(Math.hypot(x-S.x,z-S.z)>.08)throw Error(JSON.stringify({target:[u,v],actual:Air18.uv(),h:S.h}));
     }
     for(let j=0;j<16;j++)advanceTokachi17(.05);
     go(40.72,-34.9);
     if(!Pier18R.armed()||Air18.canTransfer()||$('transferChoice').open)throw Error('left lane');
     visit(6);
     const deck=Air18.canTransfer();
     visit(5);
     go(42,-53);go(26,-74);go(24.76,-74);
     const jumped=Air18.canTransfer();
     visit(4);
     // Use the right-hand lane here. The offline keyboard test uses the left.
     go(43.28,-29.5);go(43.28,-30.6);
     Boarding3.interact();
     for(let j=0;j<16;j++)advanceTokachi17(.05);
     go(43.28,-34.9);
     if(!Pier18R.armed()||Air18.canTransfer()||$('transferChoice').open)throw Error('gate 3');
     go(42,-43);go(42,-53);
     const fixed=Air18.canTransfer();
     go(26,-74);go(25.64,-74);
     S.pitch=-.1;draw();
     return {deck,jumped,fixed,beforeDoor:Air18.canTransfer(),prompted:$('transferChoice').open,loading:!$('transferScreen').hidden}
   });
   assert(Object.values(trip).every(v=>v===false));
   await shot('pbb');
   const dialog=p.getByRole('dialog',{name:'川崎へ移動しますか？'});
   const enterDoor=async()=>{
     await p.keyboard.down('w');
     try{await dialog.waitFor({state:'visible',timeout:8000})}
     finally{await p.keyboard.up('w')}
     assert(await p.evaluate(()=>Air18.canTransfer()&&modal()&&!$('connectHelp').open&&$('transferScreen').hidden))
   };
   await enterDoor();
   await shot('confirm');
   await dialog.getByRole('button',{name:'キャンセル'}).click();
   await p.waitForTimeout(600);
   assert.equal(p.url(),launch);
   assert(await p.evaluate(()=>!modal()&&$('transferScreen').hidden&&Air18.canTransfer()));
   await p.keyboard.down('s');
   try{await p.waitForFunction(()=>Air18.uv()[0]>25.5,null,{timeout:6000})}
   finally{await p.keyboard.up('s')}
   await p.waitForFunction(()=>Math.abs(S.v)<.01,null,{timeout:3000});
   await enterDoor();
   const started=Date.now();
   await Promise.all([p.waitForURL(base+'arrival',{waitUntil:'domcontentloaded',timeout:60000}),
     dialog.getByRole('button',{name:'移動する'}).click()]);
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
   console.log(JSON.stringify({edge:browser.version(),loadMs:Date.now()-started,trip,cancelledAndReentered:true,result,remote,issues}));
   assert.equal(result.station,'京急川崎');assert(result.walk&&result.view==='walk'&&result.ready==='1'&&result.focus);
   assert(Math.abs(result.fromCenter-95)<2&&Math.abs(result.offset+2.8)<1&&Math.abs(result.relativeY+.36)<1.2);
   assert.equal(result.staleHint,false);assert.match(result.stationMenu,/京急川崎駅/);
   assert.equal(remote,0);assert.deepEqual(issues,[]);
 }finally{
   try{await browser?.close()}finally{server.kill()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
