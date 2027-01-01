// node bake19r3/qa/compare.cjs <report folder> [base full lite]
// R3_SCOUT=1 captures draft views without measurements. No calls to the network.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),{createInterface}=require('node:readline');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const poses=require('./poses.json');
const [dir,...modes]=process.argv.slice(2);
const viewport={width:1440,height:900}, scout=process.env.R3_SCOUT==='1';
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const round=n=>+n.toFixed(3);
function monitor(){
  const samples=[],t0=Date.now();
  const child=spawn('nvidia-smi',['--id=0','--query-gpu=utilization.gpu,memory.used,memory.total',
    '--format=csv,noheader,nounits','--loop-ms=500'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
  let phase='launch';
  child.on('error',()=>{});
  createInterface({input:child.stdout}).on('line',line=>{
    const values=line.split(',').map(Number);
    if(values.length===3&&values.every(Number.isFinite))samples.push([Date.now()-t0,phase,...values])
  });
  return {set:label=>phase=label,stop:()=>{if(child.exitCode===null)child.kill();return samples}}
}
async function place(page,config,mode){
  return page.evaluate(async({id,camera:cam,place,mode})=>{
    const [x,h,z,u,t,v]=cam,[X,Z]=Air18.point(x,z),[U,V]=Air18.point(u,v);
    const tick=()=>new Promise(requestAnimationFrame), start=performance.now();
    jump(place,false);pose(X,h,Z,U,t,V);refresh(true);draw();
    const initial=performance.now()-start;
    let maps,stable=0;
    for(;stable<3;){
      if(performance.now()-start>90000)throw Error('scene timeout '+id+' q='+queue.length+' '+JSON.stringify(maps));
      dirty=true;
      await tick();
      maps=mode==='base'?{mode,ready:true,error:'',bytes:0,gpuBytes:0}:(window.BakeR3||BakeR3).status();
      if(maps.error||maps.mode!==mode)throw Error('map state '+JSON.stringify(maps));
      stable=(!queue.length&&maps.ready&&TerminalKit.library.size>0)?stable+1:0;
    }
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const fitted=performance.now()-start;
    // Force completion of actual GPU work in this probe only. No readbacks inside timed pans.
    const pixel=new Uint8Array(4);gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const loaded=performance.now()-start;
    const {calls,triangles}=renderer.info.render;
    return {id,initial,fitted,loaded,bake:{mode:maps.mode,ready:maps.ready,bytes:maps.bytes,gpuBytes:maps.gpuBytes,width:maps.width,loadMs:maps.loadMs,loaded:maps.loaded,parts:maps.parts},
      camera:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov].map(x=>+x.toFixed(7)),
      local:[...Air18.uv(),S.h,S.yaw,S.pitch].map(x=>+x.toFixed(7)),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      calls,triangles,tex:renderer.info.memory.textures,models:TerminalKit.library.size,grade:engine17.grade,
      heap:performance.memory.usedJSHeapSize,gl:gl.getError(),lost:gl.isContextLost(),low,inside:Air18.inside(),
      gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,credit:!!$('credit').getClientRects().length}
  },{...config,mode})
}
async function pan(page,ms){
  return page.evaluate(async duration=>{
    const tick=()=>new Promise(requestAnimationFrame);
    for(let i=0;i<32;i++){dirty=true;await tick()}
    const yaw=S.yaw,m=engine17.metrics,delta=[],first=m.rendered,grade=engine17.grade;
    let calls=0,triangles=0,maxCalls=0,maxTriangles=0,heap=0,maxQueue=0;
    const t0=performance.now();
    let last=t0;
    while(last-t0<duration){
      S.yaw=yaw+.28*Math.sin((last-t0)*Math.PI/2000);dirty=true;
      await tick();const now=performance.now();
      delta.push(now-last);last=now;
      maxQueue=Math.max(maxQueue,queue.length);
      const r=renderer.info.render;
      calls+=r.calls;triangles+=r.triangles;
      maxCalls=Math.max(maxCalls,r.calls);maxTriangles=Math.max(maxTriangles,r.triangles);
      heap=Math.max(heap,performance.memory.usedJSHeapSize);
      if(grade!==engine17.grade||low)throw Error('quality changed');
    }
    const count=delta.length,frames=m.rendered-first,elapsed=last-t0;
    S.yaw=yaw;dirty=true;
    delta.sort((a,b)=>a-b);
    const q=p=>delta[Math.ceil(count*p)-1];
    return {elapsed,frames,ticks:count,fps:frames*1000/elapsed,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),
      over50:delta.filter(dt=>dt>50).length,over1000:delta.filter(dt=>dt>1000).length,
      calls:calls/count,triangles:triangles/count,maxCalls,maxTriangles,heap,maxQueue,grade,gl:renderer.getContext().getError()}
  },ms)
}
async function run(mode){
  assert(['base','full','lite'].includes(mode));
  const folder=path.resolve(dir,'views','r3');fs.mkdirSync(folder,{recursive:true});
  const file=mode==='base'?'REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html':'REAL-CITY-TOKACHI-0.1.9-R3.html';
  const results={mode,file,sha256:sha(file),htmlBytes:fs.statSync(file).size,viewport,scout,images:[],pans:[],issues:[]};
  if(mode==='base')assert.equal(results.sha256,'4209826ab087765e45faf0edd5e4ce9c14843436b69dcb82ef45dcd129016995');
  const gpu=monitor();
  let browser;
  try{
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
    results.edge=browser.version();
    const p=await browser.newPage({viewport,offline:true,deviceScaleFactor:1});
    p.on('pageerror',e=>{results.issues.push(e.message.slice(0,320));console.log(e.message.slice(0,320))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))results.issues.push('network')});
    p.on('console',m=>{if(m.type()==='error'){results.issues.push(m.text().slice(-260));console.log(results.issues.at(-1))}});
    await p.addInitScript(()=>{
      const mark=()=>{if(window.ready){window.startupR3=performance.now();return}requestAnimationFrame(mark)};
      requestAnimationFrame(mark)
    });
    gpu.set('boot');
    await p.goto(pathToFileURL(path.resolve(file)).href+(mode==='base'?'':'#bake='+mode),{timeout:150000});
    await p.waitForFunction(()=>window.startupR3,null,{timeout:150000});
    results.boot=await p.evaluate(()=>{hideUI(true,false);return window.startupR3});
    console.log(mode,'boot',results.boot);
    for(const cfg of poses){
      gpu.set('setup-'+cfg.id);
      const sample=await place(p,cfg,mode);
      const image=path.join(folder,cfg.id+'-'+mode+'.jpg');
      assert(!sample.low&&!sample.lost&&!sample.gl&&!sample.grade&&sample.inside&&sample.credit,JSON.stringify(sample));
      assert.deepEqual(sample.size,[viewport.width,viewport.height]);assert.deepEqual(results.issues,[]);
      if(mode!=='base')assert(sample.bake.bytes>0&&sample.bake.gpuBytes>0);
      if(!scout&&['gate','lounge'].includes(cfg.id)){
        gpu.set('pan-'+cfg.id);
        const r=await pan(p,cfg.id==='gate'?20000:10000);
        assert(r.frames>0&&r.gl===0&&Math.abs(r.frames-r.ticks)<=2);
        results.pans.push({id:cfg.id,...r});
        console.log(mode,cfg.id,'fps',round(r.fps),'p99',round(r.p99),'max',round(r.max));
        gpu.set('settle-'+cfg.id);
        await place(p,cfg,mode)
      }
      gpu.set('photo-'+cfg.id);
      await p.screenshot({path:image,quality:97,timeout:45000});
      results.images.push({...sample,sha256:sha(image)});
      console.log(mode,cfg.id,round(sample.loaded),sample.calls,sample.triangles)
    }
    assert.deepEqual(results.issues,[]);assert.equal(sha(file),results.sha256);
  }finally{
    results.gpuSamples=gpu.stop();if(browser)await browser.close()
  }
  if(!scout)assert(results.gpuSamples.length,'NVIDIA probe unavailable');
  fs.writeFileSync(path.resolve(dir,mode+'.json'),JSON.stringify(results,(k,v)=>typeof v==='number'&&k!=='camera'?+v.toFixed(7):v,1)+'\n')
}
(async()=>{
  if(!dir)throw Error('Expected fresh output path');
  for(const mode of modes.length?modes:['base','full','lite'])await run(mode)
})().catch(e=>{console.error(e);process.exitCode=1});
