// Launch isolated local preview; core sources on disk remain byte-identical.
// Usage: node tools/compare.cjs project-folder output-folder shots|bench|tour|drive|look
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process'),{chromium}=require('playwright');
const [project='.',out='work/validation',task='shots',which='']=process.argv.slice(2);
const dir=path.resolve(out),channel=process.env.CHANNEL||'msedge',width=task==='aerial'?1080:1600,height=task==='aerial'?810:900;
const save=(n,v)=>fs.writeFileSync(path.join(dir,n+'.json'),JSON.stringify(v,null,2));
const result={task,channel,width,height,cpu:os.cpus()[0].model,ramGiB:os.totalmem()/2**30,system:os.version()+' '+os.release(),date:new Date().toISOString(),external:[],errors:[],files:[],images:[]};
fs.mkdirSync(dir,{recursive:true});
const server=spawn(process.env.REALCITY_PYTHON||(process.platform==='win32'?'python':'python3'),['-X','utf8','-B','serve.py','--no-open','--port','0'],{cwd:path.resolve(project),windowsHide:true,stdio:['ignore','pipe','ignore']});
let browser;
async function main(){
 const url=await new Promise((resolve,reject)=>{
  let body='',timer=setTimeout(()=>reject(Error(body)),12000);
  server.stdout.on('data',d=>{body+=d;if(body.includes('Local HTTP check passed')){clearTimeout(timer);resolve(body.match(/http:\/\/127\.0\.0\.1:\d+\//)[0])}});
  server.on('error',reject);
 });
 browser=await chromium.launch({channel,headless:true,args:['--enable-precise-memory-info']});result.version=browser.version();
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'});
 await ctx.route('**/*',async r=>{
  const req=r.request().url();if(!req.startsWith(url)){result.external.push(req);return r.abort()}
  result.files.push(req.slice(url.length));
  if(req===url+'city.js'&&task!=='tour'){
   const res=await r.fetch();let src=await res.text();
   // Identical fixed world-space camera in both releases, independent of new surface heights.
   src=src.replace(' const phases=',` window.__QA={pose(o){change(1,false);[x,y,yaw,pitch]=o;window.zFixed=o[4];},cam,renderer,scene,show:()=>({x,y,yaw,pitch,mode,dist,first,ready,times,night,full:$('enhance').checked,heap:performance.memory?.usedJSHeapSize,calls:renderer.info.render.calls,gpu})};
 const phases=`).replace('  sky(cam,night);',`  if(window.zFixed!=null){cam.position.set(x,zFixed,-y);cam.lookAt(x+sin(yaw)*cos(pitch),zFixed+sin(pitch),-y-cos(yaw)*cos(pitch))}
  if(window.aerial){
   const [,cx,cy,sx,sy]=window.aerial;
   cam.position.set(cx,165,-cy);cam.up.set(0,0,-1);cam.lookAt(cx,0,-cy);
   cam.projectionMatrix.makeOrthographic(-sx/2,sx/2,sy/2,-sy/2,.2,6500);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  sky(cam,night);`).replace(/results.push\(\{(?:low1FPS:.*?,phase:|phase:)/,`results.push({framesMs:p.frames,low1:1000/(sorted.slice(-Math.ceil(sorted.length/100)).reduce((a,b)=>a+b,0)/Math.ceil(sorted.length/100)),sigma:Math.sqrt(p.frames.reduce((a,b)=>a+(b-total/p.frames.length)**2,0)/p.frames.length),phase:`);
   return r.fulfill({response:res,body:src});
  }
  return r.continue()
 });
 const page=await ctx.newPage();page.on('pageerror',e=>{console.log(e.message);result.errors.push(e.stack)});page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,450));result.errors.push(m.text())}});
 await page.goto(url);await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:41000}).catch(async()=>{throw Error(await page.locator('#log').innerText())});
 const wait=n=>page.waitForTimeout(n),snap=async(n,delay=620)=>{await wait(delay);await page.mouse.move(0,0);await page.screenshot({path:path.join(dir,n+'.jpg'),quality:93});result.images.push(n)};
 await wait(600);
 if(task!=='tour')result.initial=await page.evaluate(()=>__QA.show());
 if(task==='aerial'){
  await page.addStyleTag({content:'#controls,#tags,header,aside,footer{display:none!important}'});
  for(const [i,v] of [['宿河原',...require('./shuku-air.json')]].entries()){
   await page.evaluate(o=>{window.aerial=o;__QA.pose([o[1],o[2],0,-1.56,165])},v);await snap('tile'+(i+1),1180)
  }
 }else if(task==='shots'||task==='look'||task==='night'){
  const H=require('./prepare').heightFn(require('../data/dem.json'));
  if(task==='night') await page.click('#day');
  if(task!=='look')await page.addStyleTag({content:'#controls, #tags,header,aside{display:none!important}'});
  if(which.includes('odakyu')){await page.selectOption('#location',{label:'小田急線・電車'},{force:true});await wait(4200)}
  const views=fs.existsSync(which)&&which.endsWith('.json')?JSON.parse(fs.readFileSync(which)):require('./views.json');
  for(let [name,v] of Object.entries(views)){
   if(which&&!which.endsWith('.json')&&!which.split(',').includes(name))continue;
   await page.evaluate(o=>__QA.pose(o),[...v.slice(0,4),v[4]??H(...v)+2.30]);await snap((task==='night'?'night-':'')+name,610);
  }
 }else if(task==='bench'){
  await page.click('#info');let dl=page.waitForEvent('download',{timeout:95000});await page.click('#bench');
  await (await dl).saveAs(path.join(dir,'measure.json'));const m=JSON.parse(fs.readFileSync(path.join(dir,'measure.json')));
  console.log(m.firstRenderMs,m.results.map(r=>[r.phase,r.meanFPS,r.low1.toFixed(1),r.maxFrameMs,r.warmupMaxMs,r.drawCallsMax]));
 }else await require('./validation.cjs')({page,wait,snap,task,result,save,which});
 if(task==='debug'||task==='shots')result.invalid=await page.evaluate(()=>{let bad=[];__QA.scene.traverse(m=>{if(!m.geometry)return;let a=m.geometry.attributes.position?.array;if(a?.some(x=>!Number.isFinite(x))||m.instanceMatrix?.array.some(x=>!Number.isFinite(x)))bad.push([m.name,m.id,m.type,a?.length]);});return bad});
 if(result.invalid?.length)console.log('invalid',result.invalid);
 if(result.external.length||result.errors.length||result.invalid?.length)throw Error('Unexpected request or browser error');
 console.log(task,result.images.length,'images. Browser errors:',result.errors.length,'External requests:',result.external.length)
}
main().catch(e=>{console.error(e);result.failure=String(e);process.exitCode=1}).finally(async()=>{save(task,result);await browser?.close();server.kill()})
