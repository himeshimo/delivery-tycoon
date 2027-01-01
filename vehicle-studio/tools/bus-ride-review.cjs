'use strict';
// Windows / Edge. Run with the extracted R2, current library, stills and public-media directories.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [before,after,shots,media]=process.argv.slice(2).map(f=>path.resolve(f));
async function open(page,dir){
 await page.goto(pathToFileURL(path.join(dir,'Library.html')).href);
 await page.waitForFunction(()=>window.TransitStudio?.active);
 await page.addStyleTag({content:'#scene{height:720px!important}'});
}
async function photographs(page,dir,out,views){
 await open(page,dir);fs.mkdirSync(out,{recursive:true});
 for(const [name,spec] of Object.entries(views)){
  if(name==='boarding'){await page.click('#board');await page.waitForFunction(()=>TransitStudio.state.doors>.99)}
  const jpg=await page.evaluate(async v=>{
   await new Promise(requestAnimationFrame);
   const s=TransitStudio,c=new THREE.PerspectiveCamera(v.fov,16/9,.04,4000),root=s.active.root;
   c.position.copy(root.localToWorld(new THREE.Vector3(...v.eye)));c.lookAt(root.localToWorld(new THREE.Vector3(...v.look)));
   s.renderer.render(s.world,c);return s.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1];
  },spec);
  fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(jpg,'base64'));
 }
}
async function recordRide(page){
 const dir=fs.mkdtempSync(path.join(shots,'ride-frames-')),frames=[];
 await page.exposeFunction('storeRideFrame',(ms,jpg)=>{
  const name=String(frames.length).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(dir,name),Buffer.from(jpg,'base64'));frames.push({name,ms});
 });
 await page.evaluate(()=>{
  const s=TransitStudio,c=document.createElement('canvas');c.width=960;c.height=600;
  const ctx=c.getContext('2d'),old=s.renderer.render.bind(s.renderer);let writes=Promise.resolve();
  window.finishVideo=async()=>{s.renderer.render=old;await writes};
  const names={outside:'停留所',boarding:'中扉から乗車',seated:'着席',alighting:'離席・前扉から降車'};
  let frame=-Infinity;window.rideSamples=[];
  s.renderer.render=function(scene,camera){
   old(scene,camera);const now=performance.now();if(now-frame<65)return;frame=now;
   const x=s.state;ctx.drawImage(this.domElement,0,0,960,540);ctx.fillStyle='#173035';ctx.fillRect(0,540,960,60);
   ctx.fillStyle='#fff';ctx.font='bold 21px "Yu Gothic UI",sans-serif';ctx.fillText(names[x.passenger]+'　'+x.phase+'　'+Math.round(x.velocity*3.6)+' km/h',20,566);
   ctx.font='17px "Yu Gothic UI",sans-serif';ctx.fillStyle=x.stopRequested?'#ffbb84':'#cfdfd9';
   ctx.fillText((x.stopRequested?'● 次とまります　':'')+'次は '+x.busService.nextStop+'　　　前扉 '+Math.round(x.frontDoor*100)+'％　中扉 '+Math.round(x.middleDoor*100)+'％',20,591);
   const jpg=c.toDataURL('image/jpeg',.85).split(',')[1];writes=writes.then(()=>window.storeRideFrame(now,jpg));
   window.rideSamples.push({speed:x.velocity,front:x.frontDoor,middle:x.middleDoor,index:x.index,passenger:x.passenger,request:x.stopRequested,next:x.busService.nextStop});
  };
 });
 await page.click('[data-view=platform]');await page.waitForTimeout(800);
 await page.click('#board');await page.waitForFunction(()=>TransitStudio.state.passenger==='seated');
 await page.click('#play');await page.waitForFunction(()=>TransitStudio.state.velocity>2);
 await page.click('#request-stop');await page.waitForFunction(()=>TransitStudio.state.stopRequested);
 await page.selectOption('#inspect','front');await page.waitForTimeout(2400);
 await page.click('[data-view=passenger]');await page.waitForFunction(()=>TransitStudio.state.index===1&&TransitStudio.state.frontDoor>.97,null,{timeout:65000});
 await page.waitForTimeout(1200);await page.click('#leave');await page.waitForFunction(()=>TransitStudio.state.passenger==='outside');
 await page.waitForTimeout(1100);
 await page.evaluate(()=>window.finishVideo());fs.mkdirSync(media,{recursive:true});
 assert(frames.length>250,'Insufficient actual rendered frames: '+frames.length);
 const timeline=frames.map((f,i)=>"file '"+f.name+"'\nduration "+(i+1<frames.length?(frames[i+1].ms-f.ms)/1000:1/15)).join('\n');
 fs.writeFileSync(path.join(dir,'frames.txt'),timeline+"\nfile '"+frames.at(-1).name+"'\n");
 const cp=require('node:child_process'),video=path.join(media,'boarding.webm');
 cp.execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-safe','1','-i','frames.txt','-vf','fps=24','-an','-c:v','libvpx','-pix_fmt','yuv420p','-deadline','good','-cpu-used','6','-threads','4','-crf','8','-b:v','1800k','-g','48','-cluster_time_limit','1000',video],{cwd:dir});

 const result=await page.evaluate(()=>{
  const a=window.rideSamples;
  return {sampleCount:a.length,movingWithOpenDoor:a.filter(s=>s.speed>.05&&Math.max(s.front,s.middle)>.04).length,
   middleOnly:a.some(s=>s.passenger==='boarding'&&s.middle>.98&&s.front<.01),
   inMotionRequest:a.some(s=>s.passenger==='seated'&&s.speed>2&&s.request),
   nextStops:[...new Set(a.map(s=>s.next))],frontAtDestination:a.some(s=>s.index===1&&s.front>.98&&s.request),
   alighted:a.some(s=>s.index===1&&s.passenger==='outside'&&!s.request),endView:TransitStudio.state.view};
 });
 for(const k of ['middleOnly','inMotionRequest','frontAtDestination','alighted'])assert(result[k],k);
 assert.equal(result.nextStops.length,2);assert.equal(result.movingWithOpenDoor,0);assert.equal(result.endView,'platform');
 result.durationSeconds=Number(require('node:child_process').execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path.join(media,'boarding.webm')],{encoding:'utf8'}).trim());assert(result.durationSeconds>24);
 return result;
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[],network=[];
 try{
  const pg=await browser.newPage({offline:true,viewport:{width:1280,height:960},deviceScaleFactor:1});
  pg.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});pg.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await open(pg,after);
  const views=await pg.evaluate(()=>structuredClone(TransitStudio.active.meta.layout.views));
  views.boarding={eye:[-2.85,1.63,.38],look:[.95,1.14,.67],fov:72};
  await photographs(pg,before,path.join(shots,'previous'),views);
  await photographs(pg,after,path.join(shots,'current'),views);
  await open(pg,after);const ride=await recordRide(pg);
  await pg.selectOption('#detail',{index:1});await pg.click('#reset');
  await pg.click('#board');await pg.waitForFunction(()=>TransitStudio.state.passenger==='seated');
  await pg.click('#request-stop');await pg.waitForFunction(()=>TransitStudio.state.stopRequested);
  await pg.selectOption('#detail',{index:0});assert(await pg.evaluate(()=>TransitStudio.state.stopRequested));
  await pg.click('#reset');assert.equal(await pg.evaluate(()=>TransitStudio.state.stopRequested),false);
  await pg.click('#dest');await pg.waitForFunction(()=>TransitStudio.state.busService.via[0]==='大樹');
  assert.deepEqual(await pg.evaluate(()=>TransitStudio.state.busService.via),['大樹','中札内']);
  await pg.click('#dest');await pg.waitForFunction(()=>TransitStudio.state.busService.via[0]==='中札内');
  await pg.goto(pathToFileURL(path.join(media,'boarding.webm')).href);
  const player=pg.locator('video');await player.evaluate(v=>{v.muted=true;return v.play()});
  await pg.waitForFunction(()=>document.querySelector('video').currentTime>2);
  for(const fraction of [.15,.52,.87]){
   const t=await player.evaluate((v,f)=>{const t=v.duration*f;v.currentTime=t;return t},fraction);
   await pg.waitForFunction(t=>{const v=document.querySelector('video');return !v.error&&!v.seeking&&v.currentTime>=t+.45},t);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  fs.writeFileSync(path.join(shots,'ride.json'),JSON.stringify({browser:browser.version(),offline:true,views,ride,lowDetailBoardAndRequest:true,errors,network},null,2)+'\n');
  console.log(JSON.stringify(ride));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
