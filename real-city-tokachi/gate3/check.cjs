// Flight gate integration checks. Edge in offline mode, no visiting other sites.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const [file,dir,baseline]=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const results={edge:b.version(),html:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),issues:[]};
 try{
   const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
   p.on('pageerror',e=>{results.issues.push(e.message);console.error(e.stack?.slice(0,360))});
   p.on('request',r=>{if(/^https?:/.test(r.url()))results.issues.push('network')});
   p.on('console',m=>{if(m.type()==='error'){results.issues.push(m.text().slice(0,230));console.log(results.issues.at(-1))}});
   await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   const aim=async(x,z,u,h,v)=>p.evaluate(async([x,z,u,h,v])=>{
     hideUI(true,false);
     const [X,Z]=Air18.point(x,z),[U,V]=Air18.point(u,v);
     jump(135,false);pose(X,6.29,Z,U,h,V);refresh(true);draw();
     if(window.BakeR3){
       await BakeR3.load();
       if(!BakeR3.status().ready)throw Error(BakeR3.status().error)
     }
     for(let i=0;i<4||queue.length&&i<80;i++)await new Promise(requestAnimationFrame);
     draw()
   },[x,z,u,h,v]);
   const shot=async id=>{await p.screenshot({path:path.join(dir,id+'.jpg'),quality:95});console.log(id)};
   await aim(42,-27,42,6.42,-32.44);
   results.view=await p.evaluate(()=>[...Air18.uv(),S.h,S.pitch,camera.fov,renderer.getContext().getError()]);
   await shot(baseline?'before':'front');
   if(baseline){assert.deepEqual(results.issues,[]);fs.writeFileSync(path.join(dir,'before.json'),JSON.stringify(results));return}
   await aim(40.72,-30.81,41.03,5.78,-32.44);await shot('detail');
   await aim(39.75,-28.2,42.08,6.32,-32.44);await shot('angle');
   if(process.env.PREVIEW_ONLY)return;
   await p.evaluate(()=>{
     window.starts=[];window.events3=[];
     const start=AudioBufferSourceNode.prototype.start,play=BoardingAudio.play;
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.buffer?.sampleRate===24000)starts.push([this.buffer.duration,this.context.state,Math.max(...this.buffer.getChannelData(0).map(Math.abs))]);
       return start.apply(this,args)
     };
     BoardingAudio.play=function(id,...args){events3.push(id);return play(id,...args)}
   });
   const jumpTo=i=>p.evaluate(i=>{hideUI(false);jump(i,false);draw()},i);
   const state=()=>p.evaluate(()=>({at:Air18.uv(),g:Boarding3.state(),prompt:$('transferChoice').open,armed:Pier18R.armed(),events:[...events3]}));
   const button=p.locator('#gate3Tap');
   await aim(42,-30.4,42,6.04,-32.44);await p.keyboard.press('e');
   await p.waitForFunction(()=>events3.includes('error'));
   assert((await state()).g.every(l=>!l.open));await shot('denied');
   results.lanes=[];
   for(let i=0;i<2;i++){
     await jumpTo(143+i);await button.waitFor({state:'visible'});
     const closed=await state();assert(closed.g.every(l=>!l.open));assert(!closed.armed);
     if(i===0){
       await p.keyboard.down('w');
       try{await p.waitForFunction(()=>Air18.uv()[1]<-31.8)}finally{await p.keyboard.up('w')}
       await p.waitForFunction(()=>Math.abs(S.v)<.01);
       const at=await state();assert(at.at[1]>-32.01&&!at.armed);
       await jumpTo(143);await button.waitFor({state:'visible'});await shot('play')
     }
     if(i)await button.click();else await p.keyboard.press('e');
     await p.waitForFunction(i=>Boarding3.state()[i].turn===1,i);
     const opened=await state();assert(!opened.g[1-i].open&&!opened.armed&&!opened.prompt);
     if(!i){await p.evaluate(()=>hideUI(true,false));await shot('open')}
     await p.keyboard.down('w');
     try{await p.waitForFunction(()=>Air18.uv()[1]<-34.13)}finally{await p.keyboard.up('w')}
     await p.waitForFunction(i=>Boarding3.state()[i].turn===0&&!Boarding3.state()[i].used,i);
     const passed=await state();
     assert(passed.armed&&!passed.prompt);
     assert.deepEqual(passed.events.slice(-3),['ok','open','close']);
     results.lanes.push({closed,opened,passed});
   }
   await p.waitForFunction(()=>starts.length>=7,null,{timeout:4000});
   results.audio=await p.evaluate(()=>starts);
   assert.deepEqual(results.audio.map(a=>a[0]),[.36,.19,.42,.42,.19,.42,.42]);
   assert(results.audio.every(a=>a[1]==='running'&&a[2]>.01&&a[2]<1));
   assert.deepEqual(results.issues,[]);
   fs.writeFileSync(path.join(dir,'check.json'),JSON.stringify(results,null,2)+'\n');
   console.log('PASS left E, right button, closed, reject, reset, auth, passage, autoclose, no early transfer',results.audio)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
