'use strict';
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),{pathToFileURL}=require('url');
(async()=>{
 const out=path.resolve(process.argv[2]),browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:820}});
  await p.goto(pathToFileURL(path.resolve('Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);
  await p.selectOption('#fleet','kawasaki');
  const data=await p.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=960;canvas.height=480;
   const ctx=canvas.getContext('2d'),stream=canvas.captureStream(25),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:2200000});
   const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);const done=new Promise(r=>rec.onstop=r);
   let label='',raf;const view=document.querySelector('#viewport');
   function draw(){ctx.drawImage(view,0,0,960,480);ctx.fillStyle='#13252deb';ctx.fillRect(0,433,960,47);ctx.font='600 20px sans-serif';ctx.fillStyle='#fff';ctx.fillText(label,22,464);raf=requestAnimationFrame(draw)}
   const pause=ms=>new Promise(r=>setTimeout(r,ms)),click=id=>document.getElementById(id).click(),set=id=>document.querySelector('[data-mode='+id+']').click();
   rec.start();draw();label='川崎市バス S-3469　前扉から乗車';await pause(800);click('board');await pause(5500);click('request-stop');label='着席と次停留所の案内';await pause(1300);
   set('rail');click('formation');click('play');click('seek');label='特急とかち　基本4両の発車';await pause(4800);
   set('air');const fleet=document.getElementById('fleet');fleet.value='ana';fleet.dispatchEvent(new Event('change'));click('play');label='ANA 737-800　駐機位置で搭乗橋を接続';await pause(3500);for(let i=0;i<6;i++)click('seek');label='ANA 737-800　離陸後の上昇';await pause(4200);
   rec.stop();await done;cancelAnimationFrame(raf);stream.getTracks().forEach(t=>t.stop());
   return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))});
  });fs.writeFileSync(out,Buffer.from(data,'base64'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
