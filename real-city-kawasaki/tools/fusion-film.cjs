// Capture only the WebGL canvas of the local release. No camera or audio.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const folder='work/fusion/';
(async()=>{
 fs.mkdirSync(folder,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true});
 const err=[];
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:810},deviceScaleFactor:1});
  p.on('pageerror',e=>err.push(e.message));
  p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,200))});
  await p.goto(url.pathToFileURL(path.resolve('REAL-CITY-0.2.4-Play.html')).href);
  await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:60000});
  await p.waitForTimeout(1700);
  await p.evaluate(()=>{
   const stream=document.querySelector('#map canvas').captureStream(30);
   const r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:12000000}),chunks=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   window.finishFilm=()=>new Promise(done=>{r.onstop=async()=>{window.filmBlob=new Blob(chunks);done(filmBlob.size)};r.stop()});
   window.epoch=performance.now();r.start(500)
  });
  const cards=[];
  async function cut(label,scene,time,delay,walk=false){
   const ms=await p.evaluate(([scene,time])=>{
    if(typeof scene==='number')CityDemo.noborito(scene);else if(scene)CityDemo.scene(scene);
    CityDemo.light(time);return performance.now()-epoch
   },[scene,time]);
   cards.push([ms,label]);
   if(walk)await p.keyboard.down('w');
   await p.waitForTimeout(delay);
   if(walk)await p.keyboard.up('w')
  }
  await cut('01　登戸駅前　｜　朝のデッキ',null,'morning',3300);
  await cut('02　ロータリー　｜　乗降場へ進入',1,'day',10400);
  await cut('03　住宅街　｜　坂道を歩く','C','day',4000,true);
  await cut('04　向ヶ丘遊園駅　｜　北口','B','day',2700,true);
  await cut('05　登戸から宿河原へ　｜　運転席','J','day',8900);
  await cut('06　宿河原駅　｜　駅前の歩行者','I','evening',3500,true);
  await cut('07　小田急登戸駅　｜　高架下通路',10,'day',2900,true);
  await cut('08　小下がり　｜　日高屋と吉野家',5,'night',3300);
  await cut('09　交通広場　｜　夜景',2,'night',3200);
  const [size,stop]=await p.evaluate(async()=>[await finishFilm(),performance.now()-epoch]);
  const file=folder+'tour.webm';fs.writeFileSync(file,Buffer.alloc(0));
  for(let i=0;i<size;i+=768000){
   const data=await p.evaluate(async i=>new Promise(ok=>{let reader=new FileReader;reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(window.filmBlob.slice(i,i+768000))}),i);
   fs.appendFileSync(file,Buffer.from(data,'base64'))
  }
  const stamp=ms=>'0:'+new Date(ms).toISOString().slice(14,22);
  const style=fs.readFileSync('tools/film23.ass','utf8').split('Dialogue:')[0];
  const credit='REAL CITY 0.2.4　 © OpenStreetMap contributors (ODbL)　｜　川崎市・PLATEAU (CC BY 4.0)・国土地理院 加工　｜　Himeyama 南武線シミュレーター 改変';
  const line=(start,end,k,text)=>['Dialogue: 0',stamp(start),stamp(end),k,'',0,0,0,'',text].join(',')+'\n';
  fs.writeFileSync(folder+'tour.ass',style+line(0,stop,'Credit',credit)+cards.map(([start,label],i)=>line(start,Math.min(start+4200,(cards[i+1]?.[0]??stop)-65),'Title',label)).join(''));
  console.log({size,stop,err});assert.deepEqual(err,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
