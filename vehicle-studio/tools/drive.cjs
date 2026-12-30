'use strict';
// Test-only city view, invoked by city-test.cjs with --film. No source changes to the city.
const fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
module.exports=async function drive(p,results){
 const output='../VEHICLE-STUDIO-0.3-City.mp4';
 if(fs.existsSync(output))throw Error('Choose a new movie path');
 await p.addStyleTag({content:'body > *:not(#map,main), main > *:not(#map) {visibility:hidden!important} #map,#map canvas {visibility:visible!important}'});
 await p.evaluate(()=>{
  const label=document.createElement('div'),credit=document.createElement('div'); label.id='povInfo';
  label.style.cssText='position:fixed;right:22px;top:18px;z-index:900000;visibility:visible!important;font:600 16px/1.5 "Yu Gothic UI",sans-serif;border-left:4px solid #ff6237;letter-spacing:.7px;color:white;background:#131a22ce;padding:9px 20px';
  credit.style.cssText='position:fixed;right:15px;bottom:10px;z-index:900000;visibility:visible!important;font:500 13px "Yu Gothic UI",sans-serif;color:#eee;background:#101419b5;padding:5px 10px;border-radius:3px';
  credit.textContent='REAL CITY 0.2.2 Signs　 /　 © OpenStreetMap contributors (ODbL)　国土地理院 標高タイル 加工　川崎市・国土交通省 PLATEAU 加工 CC BY 4.0';
  document.body.append(label,credit)
 });
 const frames=[],chapters=[],c=await p.context().newCDPSession(p);
 let start;
 c.on('Page.screencastFrame',evt=>{
  c.send('Page.screencastFrameAck',{sessionId:evt.sessionId}).catch(()=>{});
  start??=evt.metadata.timestamp;frames.push({time:evt.metadata.timestamp-start,data:Buffer.from(evt.data,'base64')})
 });
 await p.evaluate(()=>__test.start(5,15,21,true,true,'G'));await p.waitForTimeout(1350);
 for(let [i,tour,s,duration,label] of [[5,'G',25,14700,'GYRO CANOPY　 /　 登戸 → 向ヶ丘遊園'],[5,'K',15,9100,'GYRO CANOPY　 /　 宿河原駅周辺'],[1,'G',57,7500,'PCX 125　 /　 登戸 → 向ヶ丘遊園'],[3,'G',49,8500,'DURVAN　 /　 登戸 → 向ヶ丘遊園']]){
  await p.evaluate(([i,tour,s,label])=>{document.getElementById('povInfo').textContent=label;__test.start(i,15,s,false,true,tour)},[i,tour,s,label]);
  chapters.push({title:label,time:frames.at(-1)?.time||0});
  if(!frames.length)await c.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1600,maxHeight:900,everyNthFrame:2});
  await p.waitForTimeout(duration)
 }
 await c.send('Page.stopScreencast');
 frames.sort((a,b)=>a.time-b.time);
 const fps=30,duration=frames.at(-1).time;
 if(duration<34||frames.length<500||results.errors.length)throw Error('Movie capture interrupted');
 const ff=spawn('ffmpeg.exe',['-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-threads','6','-preset','veryfast','-crf','17','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-metadata','title=VEHICLE STUDIO 0.3 | REAL CITY driving test',output],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const result=once(ff,'close');let prev=-1,unique=0;
 for(let i=0,j=0;i<duration*fps;i++){
  while(j+1<frames.length&&(frames[j+1].time+frames[j].time)*.5<=i/fps)j++;
  if(j!==prev)unique++;
  prev=j;if(!ff.stdin.write(frames[j].data))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await result)[0])throw Error('ffmpeg failed');
 console.log('city video',duration,unique);
 fs.writeFileSync('evidence/drive.json',JSON.stringify({duration,unique,fps,chapters,source:results.source,bytes:fs.statSync(output).size},null,2))
}
