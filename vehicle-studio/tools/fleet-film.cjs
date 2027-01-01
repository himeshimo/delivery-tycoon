'use strict';
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {chromium}=require('playwright');
(async()=>{
 const out=path.resolve(process.argv[2]),browser=await chromium.launch({channel:'msedge',headless:true});
 const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','12','-c:v','mjpeg','-i','pipe:0','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-b:v','1300k','-pix_fmt','yuv420p',out],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const finished=once(encoder,'close');
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1120,height:740}});
  await p.goto(pathToFileURL(path.resolve('Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);
  const action=selector=>p.locator(selector).evaluate(e=>e.click());
  const canvas=await p.evaluateHandle(()=>{const c=document.createElement('canvas');c.width=960;c.height=480;return c});
  async function clip(label,frames){
   for(let i=0;i<frames;i++){
    const data=await p.evaluate(({canvas,label})=>{
     const s=TransitStudio;s.renderer.render(s.world,s.camera);
     const c=canvas.getContext('2d');c.drawImage(s.renderer.domElement,0,0,960,480);
     c.fillStyle='#13252deb';c.fillRect(0,433,960,47);c.font='600 20px sans-serif';c.fillStyle='#fff';c.fillText(label,22,464);
     return canvas.toDataURL('image/jpeg',.86).split(',')[1];
    },{canvas,label});
    if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain');
    await p.waitForTimeout(60);
   }
   console.log(label,frames);
  }
  await p.selectOption('#fleet','kawasaki');await clip('川崎市バス S-3469　前扉から乗車',10);await action('#board');
  await clip('前扉から客席へ',52);await p.waitForFunction(()=>TransitStudio.state.passenger==='seated');await action('#request-stop');await clip('着席と降車要求',15);
  await action('[data-mode=rail]');await action('#formation');await action('#play');await action('#seek');await clip('特急とかち　基本4両の発車',45);
  await action('[data-mode=air]');await p.selectOption('#fleet','ana');await action('#play');await clip('ANA 737-800　搭乗橋を接続',42);
  while(await p.evaluate(()=>TransitStudio.state.phase!=='上昇'))await action('#seek');
  await clip('ANA 737-800　離陸後の上昇',36);
 }finally{encoder.stdin.end();await browser.close()}
 const [code]=await finished;if(code!==0)throw Error('Video encoding failed '+code);
})().catch(e=>{console.error(e);process.exitCode=1});
