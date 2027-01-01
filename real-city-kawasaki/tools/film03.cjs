// Side-by-side clips from the local releases. Records WebGL output only.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),{samples,code,oldFile,newFile}=require('./pairs03.cjs');
const [, ,old=oldFile,latest=newFile,out='work/v03']=process.argv;
const dir=path.join(out,'film'),video='REAL-CITY-0.3-Tour.mp4';
const clips=[
 ['jr',5.3,'宿河原駅　南武線の到着','立川行きの表示、運転台の窓、車体下の台車'],
 ['oda',5.3,'小田急登戸駅　ホームから','前面の貫通扉、灯具、側面の青い帯'],
 ['south',2.5,'向ヶ丘遊園駅　南口の昼景','庇の上に並ぶ黒い切り文字'],
 ['southnight',2.5,'向ヶ丘遊園駅　南口の夜景','駅名文字と周囲の明暗'],
 ['drive',6.8,'登戸から宿河原方面へ','運転席から見た沿道の建物と路面'],
 ['wide',10,'0.3　武蔵小杉周辺を走る','広域試作区間']
];
const pose=code.replace('=>pairStep(0,...rest);','=>pairStep(window.filmActive?dt:0,...rest);')
 .replace('window.CityDemo={',`
 window.prepareShot=(id,s)=>{
  window.filmActive=false;
  if(s){
   window.pairPose(s);
   if(s.train!=null)rail.cue(s.train?'odakyu':'shuku')
  }else{
   light('day');
   if(id==='drive')CityDemo.scene('J');
   else CityDemo.wide.go('武蔵小杉',2);
   paused=true;
   const start=sample(0),end=sample(9);
   yaw=Math.atan2(end[0]-start[0],end[1]-start[1]);
  }
 };
 window.startShot=()=>{window.filmActive=true;paused=false};
 window.CityDemo={`);
async function capture(page,version,id,seconds){
 const s=samples.find(k=>k.id===id);
 await page.evaluate(([id,s])=>prepareShot(id,s),[id,s]);
 await page.waitForTimeout(850);
 await page.waitForFunction(id=>{
  const fx=CityDemo.fusion();
  if(id==='wide')return fx.district?.pending===0&&fx.district.visible>0&&!fx.tracks?.pending;
  return !(fx.core?.pending>0)
 },id,{timeout:45000});
 const start=await page.evaluate(s=>{
  const {eastTrip,driver,dist,mode,x,y}=CityDemo.status();
  const {eye,sight,night,fov,train,detailed}=window.pairRead(s||{});
  const stream=document.querySelector('#map canvas').captureStream(30);
  const r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:12000000});
  const chunks=[];
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  window.finishClip=()=>new Promise(done=>{
   r.onstop=()=>{
    window.clipBlob=new Blob(chunks);stream.getTracks().forEach(track=>track.stop());
    const {eastTrip,driver,dist,mode,x,y}=CityDemo.status();
    const {train}=window.pairRead(s||{});
    done({size:clipBlob.size,eastTrip,driver,dist,mode,x,y,train})
   };
   r.stop()
  });
  const first={eastTrip,driver,dist,mode,x,y,eye,sight,night,fov,train,detailed,pending:CityDemo.fusion().district?.pending};
  r.start(500);window.startShot();return first
 },s||null);
 await page.waitForTimeout(seconds*1000+130);
 const end=await page.evaluate(()=>finishClip());
 assert(end.size>3000,'empty '+id);
 if(id==='wide'||id==='drive'){
  assert.equal(start.eastTrip,id==='wide'?'W':'J');
  assert(start.driver&&end.driver&&end.dist>start.dist,'no movement '+id);
  if(id==='wide')assert.equal(start.pending,0)
 }
 if(s?.train!=null){
  assert(end.train.d>start.train.d);
  if(version==='new')assert(start.detailed.some(m=>m.name.startsWith(s.train?'Odakyu 4000':'E233 Nambu')))
 }
 const name=version+'-'+id+'.webm',target=path.join(dir,name);
 fs.writeFileSync(target,Buffer.alloc(0));
 for(let i=0;i<end.size;i+=768000){
  const bytes=await page.evaluate(i=>new Promise(done=>{
   const reader=new FileReader();
   reader.onload=()=>done(reader.result.split(',')[1]);
   reader.readAsDataURL(window.clipBlob.slice(i,i+768000))
  }),i);
  fs.appendFileSync(target,Buffer.from(bytes,'base64'))
 }
 await page.evaluate(()=>{window.clipBlob=window.finishClip=null});
 console.log(name,end.size,Math.round(end.dist-start.dist)+' m');
 return {id,version,name,seconds,start,end}
}
async function record(browser,src,version){
 const html=fs.readFileSync(src,'utf8'),key='window.CityDemo={',temp=path.join(dir,'.film-'+version+'-'+process.pid+'.html');
 assert(html.includes(key));
 fs.writeFileSync(temp,html.replace(key,()=>pose));
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:810},deviceScaleFactor:1});
 const errors=[],results=[];
 try{
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  await page.goto(pathToFileURL(path.resolve(temp)).href,{timeout:90000});
  await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:90000});
  await page.waitForTimeout(1300);
  for(const [id,seconds] of clips){
   if(id==='wide'&&version==='old')continue;
   results.push(await capture(page,version,id,seconds));
   assert.deepEqual(errors,[])
  }
  return results
 }finally{await page.close();fs.unlinkSync(temp)}
}
function encode(){
 const run=(file,args)=>execFileSync(file,args,{cwd:dir,windowsHide:true,encoding:'utf8'});
 const args=['-hide_banner','-loglevel','error','-y'];
 const filters=[],outputs=[],events=[];
 const style=fs.readFileSync('tools/film23.ass','utf8').split('Dialogue:')[0];
 const stamp=seconds=>'0:'+new Date(Math.round(seconds*1000)).toISOString().slice(14,22);
 const caption=(a,b,text,key='Title')=>events.push(['Dialogue: 0',stamp(a),stamp(b),key,'',0,0,0,'',text].join(','));
 const label=(a,b,x,y,size,word,accent=false)=>caption(a,b,
  '{\\an7\\pos('+x+','+y+')\\bord0\\fs'+size+(accent?'\\1c&HCCF2A0&':'')+'}'+word);
 let elapsed=0,next=0;
 for(const [i,[id,seconds,title,detail]] of clips.entries()){
  const end=elapsed+seconds,solo=id==='wide';
  const source=(version,key)=>{
   args.push('-i',version+'-'+id+'.webm');
   filters.push('['+(next++)+':v]setpts=PTS-STARTPTS,fps=30,tpad=stop_mode=clone:stop_duration='+seconds+
    ',trim=duration='+seconds+',setpts=PTS-STARTPTS,scale='+(solo?'1440:810':'714:402')+
    ':flags=lanczos,setsar=1,format=yuv420p['+key+']')
  };
  const tag='segment'+i;
  if(solo){
   source('new',tag);caption(elapsed,end,title+'　／　'+detail)
  }else{
   source('old','a'+i);source('new','b'+i);
   filters.push('[a'+i+']pad=726:402:0:0:0x10191d[left'+i+']');
   filters.push('[left'+i+'][b'+i+']hstack,pad=1440:810:0:192:0x10191d['+tag+']');
   label(elapsed,end,35,25,20,'REAL CITY   /   KAWASAKI      '+String(i+1).padStart(2,'0'),true);
   label(elapsed,end,32,65,37,title);
   label(elapsed,end,34,142,24,'0.2.4    SouthLight');
   label(elapsed,end,753,142,24,'0.3    Engine Fusion',true);
   label(elapsed,end,34,637,26,detail);
   label(elapsed,end,34,687,19,'左右の映像は同じ視点から別々に収録しました。',true)
  }
  outputs.push('['+tag+']');elapsed=end
 }
 const credit='REAL CITY　© OpenStreetMap contributors (ODbL)　｜　川崎市・PLATEAU (CC BY 4.0)・国土地理院 加工　｜　Himeyama 南武線シミュレーター 改変';
 caption(0,elapsed,credit,'Credit');
 fs.writeFileSync(path.join(dir,'captions.ass'),style+events.join('\n')+'\n');
 filters.push(outputs.join('')+'concat=n='+outputs.length+':v=1:a=0,ass=captions.ass[out]');
 args.push('-filter_complex',filters.join(';'),'-map','[out]','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-an','../'+video);
 run('ffmpeg',args);
 const meta=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,nb_frames,duration','-of','json','../'+video]));
 const stream=meta.streams[0];
 assert.equal(meta.streams.length,1);
 assert.equal(stream.codec_name,'h264');assert.equal(stream.width,1440);assert.equal(stream.height,810);
 assert(Math.abs(+stream.duration-elapsed)<.1);
 console.log(video,stream);
 return stream
}
async function main(){
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 let before,after;
 try{
  before=await record(browser,old,'old');
  after=await record(browser,latest,'new')
 }finally{await browser.close()}
 for(const [i,a] of before.entries()){
  const b=after[i];
  assert.equal(a.id,b.id);
  for(const key of ['eye','sight'])assert(a.start[key].every((v,k)=>Math.abs(v-b.start[key][k])<1e-5),a.id+' '+key);
  for(const key of ['fov','night'])assert.equal(a.start[key],b.start[key])
 }
 const result={edge:browser.version(),before,after};
 fs.writeFileSync(path.join(out,'film.json'),JSON.stringify(result,null,2)+'\n');
 result.video=encode();
 fs.writeFileSync(path.join(out,'film.json'),JSON.stringify(result,null,2)+'\n')
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
