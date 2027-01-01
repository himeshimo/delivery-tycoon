// Real WebGL canvas captured in Windows Edge. No microphone or camera.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1440,height:810},deviceScaleFactor:1});const err=[];
 p.on('pageerror',e=>err.push(e.message));await p.goto(url.pathToFileURL(path.resolve('REAL-CITY-0.2.3-Play.html')).href);
 await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:35000});
 const sleep=t=>p.waitForTimeout(t);
 await sleep(1350);
 await p.evaluate(()=>{
  const stream=document.querySelector('#map canvas').captureStream(30);
  const r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000}),chunks=[];
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  window.finishFilm=()=>new Promise(done=>{r.onstop=async()=>{window.filmBlob=new Blob(chunks);done(filmBlob.size)};r.stop()});r.start(550)
 });
 const tour=id=>p.evaluate(id=>CityDemo.noborito(id),id);
 const seek=t=>p.evaluate(t=>{const e=document.getElementById('progress');e.value=t*e.max;e.dispatchEvent(new Event('input'))},t);
 await sleep(2750);await tour(0);await sleep(2300);await tour(1);await seek(.22);await sleep(330);await p.keyboard.press('Space');await sleep(11200);
 await tour(7);await seek(.322);await sleep(420);await p.keyboard.press('Space');await sleep(8600);
 await tour(3);await sleep(2100);await tour(6);
 await p.waitForFunction(()=>!CityDemo.noboritoInfo().walking,{},{timeout:110000});
 await sleep(700);await tour(5);await sleep(3700);
 const size=await p.evaluate(()=>window.finishFilm());
 const file='work/noborito.webm';fs.writeFileSync(file,Buffer.alloc(0));
 for(let i=0;i<size;i+=768000){
  const data=await p.evaluate(async i=>new Promise(ok=>{let reader=new FileReader;reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(window.filmBlob.slice(i,i+768000))}),i);
  fs.appendFileSync(file,Buffer.from(data,'base64'))
 }
 if(err.length)throw Error(err.join(' / '));console.log('Captured',size)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
