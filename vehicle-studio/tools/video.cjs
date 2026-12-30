'use strict';
// CDP capture of the shipped offline page, sampled at output times. No synthetic frames.
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
const output=path.resolve(process.argv[2]||'../VEHICLE-STUDIO-0.3.mp4');
if(fs.existsSync(output))throw Error('Select a new output filename.');
const fps=30,frames=[],chapters=[],w=1440,h=900;
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:w,height:h},offline:true,deviceScaleFactor:1,locale:'ja-JP'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const c=await p.context().newCDPSession(p);
 const nap=t=>p.waitForTimeout(t),click=async s=>{await p.click(s,{timeout:5000});await p.mouse.move(0,0)},type=key=>p.keyboard.press(key);
 const mode=n=>click('[data-mode="'+n+'"]'),view=n=>click('[data-cam="'+n+'"]');
 const adjust=(k,x)=>p.locator('#'+k).evaluate((o,x)=>{o.value=x;o.dispatchEvent(new Event('input'))},x);
 const mark=title=>{const time=+(frames.at(-1)?.time||0).toFixed(2);chapters.push({time,title});console.log(title,time)};
 await p.goto(pathToFileURL(path.resolve('../VEHICLE-STUDIO-0.3-Play.html')).href);await p.waitForSelector('body[data-ready=true]');
 await nap(900);let start;
 c.on('Page.screencastFrame',evt=>{
  c.send('Page.screencastFrameAck',{sessionId:evt.sessionId}).catch(()=>{});
  start??=evt.metadata.timestamp;frames.push({time:evt.metadata.timestamp-start,data:Buffer.from(evt.data,'base64')})
 });
 await c.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:w,maxHeight:h,everyNthFrame:2});
 mark('GYRO CANOPY　外観');await nap(2060);await click('#rotate');await nap(5880);await click('#rotate');
 await view('side');await nap(1760);await view('front');await nap(1410);
 mark('後輪を接地したまま左右へスイング');await adjust('speed',28);await click('#swingDemo');await nap(6860);
 await view('front');await nap(4700);await click('#swingDemo');await adjust('speed',0);await view('rear');
 await click('#brake');await click('[data-signal=hazard]');await nap(2150);await click('#reset');
 mark('操作部と可動メーター');await view('driver');await nap(1660);await click('[data-inspect=cockpit]');await nap(2220);
 await click('[data-inspect=detail]');await nap(1200);
 await p.evaluate(async()=>{for(let i=0;i<=64;i++){
  for(let [name,x] of [['speed',i*.78],['fuel',82-i]]){
   const el=document.getElementById(name);el.value=Math.round(x);el.dispatchEvent(new Event('input'))
  }
  await new Promise(r=>setTimeout(r,44))
 }});await nap(990);await mode('night');await nap(1790);
 mark('ワイパーと走行');await click('#reset');await click('#extra');await view('front');await nap(2490);await click('#test');await nap(3890);
 await view('driver');await type('h');await nap(8600);await type('h');await click('#extra');
 mark('カーブ・上り');await view('chase');await nap(6510);await view('driver');await type('h');await nap(5590);
 mark('夜間走行');await p.evaluate(()=>Studio.lighting('night'));await nap(5310);await type('h');await view('chase');await nap(2650);
 mark('DURVAN　縫い目の修正');await click('#studio');await type('2');await click('#reset');await view('driver');await click('[data-inspect=cockpit]');await type('h');await nap(2850);await type('h');await type('m');await nap(1870);
 mark('PCX 125');await type('1');await click('#reset');await nap(1750);await type('3');await click('#reset');await nap(2480);
 await c.send('Page.stopScreencast');if(errors.length)throw Error(errors.join(' '));
 }finally{await b.close()}
 frames.sort((a,b)=>a.time-b.time);
 const duration=frames.at(-1).time;if(duration<56||frames.length<510)throw Error('Capture interrupted');
 const ff=spawn('ffmpeg.exe',['-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','6','-preset','veryfast','-crf','17','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-metadata','title=VEHICLE STUDIO 0.3 | GYRO CANOPY',output],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const result=once(ff,'close');let previous=-1,kept=0;
 for(let i=0,j=0;i<duration*fps;i++){
  while(j+1<frames.length&&(frames[j+1].time+frames[j].time)*.5<=i/fps)j++;
  if(j!==previous)kept++;
  previous=j;if(!ff.stdin.write(frames[j].data))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await result)[0])throw Error('ffmpeg error');
 if(kept<duration*19)throw Error('Sampling discontinuity: '+kept);
 const log={duration,width:w,height:h,fps,captured:frames.length,kept,chapters,size:fs.statSync(output).size};
 fs.writeFileSync('evidence/video.json',JSON.stringify(log,null,2));console.log(duration,log.size,kept)
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
