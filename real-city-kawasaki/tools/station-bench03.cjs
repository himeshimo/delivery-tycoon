const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
 const errors=[],http=[],dir='work/fittings/';
 fs.mkdirSync(dir,{recursive:true});
 p.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack.slice(0,500))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
 await p.addInitScript(()=>{
  const start=OscillatorNode.prototype.start;
  window.tones=[];
  OscillatorNode.prototype.start=function(...args){
   window.tones.push([this.frequency.value,this.context.state]);
   return start.apply(this,args)
  }
 });
 await p.goto(pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.3-Play.html')).href,{waitUntil:'load',timeout:70000});
 await p.waitForFunction(()=>window.CityDemo?.equipment&&document.querySelector('#map').dataset.ready==='true',null,{timeout:44000});
 const wait=n=>p.evaluate(n=>new Promise(done=>{function step(){if(--n<=0)done();else requestAnimationFrame(step)}requestAnimationFrame(step)}),n);

 const visit=async(id,spot='gate')=>{assert.ok(await p.evaluate(([id,spot])=>CityDemo.equipment.visit(id,spot),[id,spot]),id);await wait(6)};

 await wait(4);

 const result={browser:b.version(),viewport:[1440,900],scenes:[],http,errors};
 Object.assign(result,await p.evaluate(()=>{
   const gl=document.querySelector('#map canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),detail:document.getElementById('enhance').checked,dpr:devicePixelRatio}
 }));
 await p.keyboard.press('g');await wait(40);
 assert.ok(result.detail);
 for(const id of ['jr','shuku','track-jr','od','south','esc']){
  await visit(id);await p.waitForTimeout(1300);
  const r=await p.evaluate(async id=>{
   const frame=()=>new Promise(r=>requestAnimationFrame(r)),samples=[];
   let t=await frame(),last=t,heap=0;
   while(last-t<3800){let n=await frame();samples.push(n-last);last=n;heap=Math.max(heap,performance.memory.usedJSHeapSize)}
   samples.sort((a,b)=>a-b);
   const info=CityDemo.noboritoInfo();
   return {id,fps:+(1000*samples.length/(last-t)).toFixed(1),p95ms:+samples[Math.ceil(.95*samples.length)-1].toFixed(2),heapMiB:Math.round(heap/1048576),calls:info.drawCalls}
  },id);console.log(r);result.scenes.push(r)
 }
 await visit('od','machine');
 await p.evaluate(()=>window.tones.length=0);await p.keyboard.press('e');await wait(6);
 const list=await p.evaluate(()=>window.tones);
 assert.ok(list.some(([f,s])=>f===1175&&s==='running'));
 await p.click('#mute');
 await visit('shuku','machine');await p.evaluate(()=>window.tones.length=0);
 await p.keyboard.press('e');await wait(6);
 assert.equal(await p.evaluate(()=>window.tones.filter(([f])=>f===1175).length),0);
 result.sound={tones:list,muted:true};
 console.log(result.sound);
 fs.writeFileSync(dir+'perf.json',JSON.stringify(result,null,2)+'\n');
 assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
