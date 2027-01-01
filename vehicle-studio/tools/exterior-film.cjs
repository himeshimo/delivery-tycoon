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
  for(const [id,label] of Object.entries({kawasaki:'川崎市バス S-3469',tokyu:'東急バス AO1622',odakyu:'小田急バス 16-F9377',takushoku:'北海道拓殖バス 60号車'})){
   await p.selectOption('#fleet',id);await action('[data-view=outside]');await clip(label+'　前方・乗降側',14);
   await action('#door');await clip(label+'　乗降扉開閉',27);await action('#door');
   await p.selectOption('#inspect','side');await clip(label+'　側面行先表示',14);
  }
  await action('[data-mode=air]');
  for(const id of ['jal','ana']){
   await p.selectOption('#fleet',id);await action('[data-view=marking]');await clip(id.toUpperCase()+' 737-800　機体表記',16);
   await action('[data-view=platform]');await action('#play');await clip(id.toUpperCase()+' 737-800　搭乗橋・駐機',24);
   for(let i=0;i<20 && await p.evaluate(()=>TransitStudio.state.phase!=='上昇');i++)await action('#seek');
   if(await p.evaluate(()=>TransitStudio.state.phase!=='上昇'))throw Error('上昇フェーズに到達しませんでした');
   await action('[data-view=outside]');await clip(id.toUpperCase()+' 737-800　離陸後',26);
  }
 }finally{encoder.stdin.end();await browser.close()}
 const [code]=await finished;if(code!==0)throw Error('Video encoding failed '+code);
})().catch(e=>{console.error(e);process.exitCode=1});
