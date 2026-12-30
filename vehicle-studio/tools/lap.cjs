'use strict';
const fs=require('fs'),{chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true}),r={time:new Date(),browser:b.version(),network:[],errors:[],laps:[]};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1600,height:900}});
  p.on('request',a=>{if(a.url().startsWith('http'))r.network.push(a.url())});
  p.on('pageerror',e=>r.errors.push(String(e)));
  await p.goto(pathToFileURL(path.resolve('../VEHICLE-STUDIO-0.3-Play.html')).href);
  await p.waitForSelector('body[data-ready=true]');
  for(let id of (process.argv.includes('--repeat')?['pcx']:['gyro','pcx','van'])){
   await p.click('[data-car='+id+']');await p.click('#reset');await p.click('#test');
   const res=await p.evaluate(id=>new Promise((done,fail)=>{
    const by=k=>document.querySelector(k),range=by('#speed');
    range.value=60;range.dispatchEvent(new Event('input'));
    const v=Studio.active,point=new THREE.Vector3(),ticks=[],longFrames=[],intervals=[];
    const start=performance.now(),m0=Studio.state.mirrorFrames;
    let last=0,wrap=false,stop=false,mode=0,frames=0,maxStep=0,maxRoll=0,peak=0,up=0,down=0,gap=0,prev=null;
    function f(t){
     try{
      if(t-start>115000)throw Error('Timeout');
      let a=Studio.state,s=a.drive.s,xyz=v.root.position;
      if(![...xyz.toArray(),...Studio.camera.matrixWorld.elements,a.control.steer,a.control.lean].every(Number.isFinite))throw Error('Invalid transform');
      if(prev!=null){intervals.push(t-prev);if(t-prev>30)longFrames.push({s,mode:a.mode,cam:a.cam,gap:t-prev});gap=Math.max(gap,t-prev)}prev=t;
      if(frames)maxStep=Math.max(maxStep,point.distanceTo(xyz));point.copy(xyz);
      if(!mode&&s>55){by('[data-cam=driver]').click();mode++}
      if(mode===1&&s>199){by('[data-mode=night]').click();mode++}
      if(mode===2&&s>380){by('[data-cam=chase]').click();mode++}
      if(mode===3&&s>498){by('[data-mode=day]').click();mode++}
      if(last>550&&s<3)wrap=true;
      if(a.drive.stop>0&&a.control.speed===0)stop=true;
      peak=Math.max(peak,a.control.speed);maxRoll=Math.max(maxRoll,Math.abs(a.control.lean));
      let grade=Math.tan(Studio.course.sample(s).pitch)*100;up=Math.max(up,grade);down=Math.min(down,grade);
      if(frames++%72===0)ticks.push([+(t-start).toFixed(1),+s.toFixed(2),+a.control.speed.toFixed(2),+grade.toFixed(3),a.cam,a.mode]);
      last=s;
      if(wrap&&s>=5)done({id,stop,wrap,frames,mode,peak,maxRoll,maxStep,up,down,p95ms:intervals.slice().sort((a,b)=>a-b)[Math.floor(.95*intervals.length)],under60:intervals.filter(x=>x>1000/60).length,gapMs:gap,timeMs:t-start,rearPasses:a.mirrorFrames-m0,ticks,longFrames});
      else requestAnimationFrame(f)
     }catch(e){fail(e)}
    }
    requestAnimationFrame(f)
   }),id);
   assert(res.mode===4&&res.peak>59&&res.stop&&res.wrap&&res.rearPasses>0&&res.up>9&&res.down< -8);
   r.laps.push(res);console.log(id,res.frames,res.gapMs,res.rearPasses,res.maxStep);
   await p.click('#brake');await p.waitForFunction(()=>Studio.state.drive.speed===0,null,{timeout:10000});
   await p.click('#brake');await p.waitForFunction(()=>Studio.state.drive.speed>0);
   res.manualBrakeRelease=true;await p.click('#studio');
  }
  assert(!r.errors.length&&!r.network.length);
  fs.writeFileSync(process.argv.includes('--repeat')?'evidence/lap-repeat.json':'evidence/lap.json',JSON.stringify(r,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(String(e));process.exitCode=1});

