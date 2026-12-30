// One action every 650 ms, per-vehicle tab. Measure rAF gaps spanning each action and the next frames.
'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,channel:'msedge',args:['--enable-precise-memory-info']});
 try{
  const r={browser:b.version(),time:new Date(),external:[],errors:[],rows:[]};
  for(let id of ['gyro','pcx','van']){
   const p=await b.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1,offline:true});
   p.on('pageerror',e=>r.errors.push(e.message));p.on('request',q=>{if(/^https?:/.test(q.url()))r.external.push(q.url())});
   await p.goto(pathToFileURL(path.resolve('../VEHICLE-STUDIO-0.3-Play.html')).href);
   await p.waitForSelector('body[data-ready=true]');await p.click('[data-car='+id+']');await p.waitForTimeout(880);
   const rows=await p.evaluate(async id=>{
    const frame=()=>new Promise(ok=>requestAnimationFrame(ok)),list=[];
    async function test(tag,op){
     const times=[];let t=await frame(),start=t,mark=performance.now();op();
     let elapsed=performance.now()-mark;
     while(t-start<650||times.length<20){const n=await frame();times.push(n-t);t=n}
     const sorted=times.slice().sort((a,b)=>a-b);
     list.push({id,tag,eventMs:+elapsed.toFixed(2),firstMs:times[0],maxMs:sorted.at(-1),p95Ms:sorted[Math.floor(sorted.length*.95)],under60:sorted.filter(x=>x>1000/60).length,frames:times.length,mode:Studio.state.mode,cam:Studio.state.cam,mirrors:Studio.state.mirrorCount,intervals:times.map(n=>+n.toFixed(2))})
    }
    await test('course',()=>Studio.changeMode(true));
    for(let i=0;i<2;i++){
     await test('seat-'+i,()=>Studio.preset('driver'));
     await test('night-'+i,()=>Studio.lighting('night'));
     await test('chase-'+i,()=>Studio.preset('chase'));
     await test('day-'+i,()=>Studio.lighting('day'))
    }
    return list
   },id);
   assert(rows.filter(k=>k.tag.startsWith('seat')).every(k=>k.mirrors===(id==='van'?3:2)));
   console.log(id,rows.map(k=>k.tag+' '+k.maxMs.toFixed(1)).join(' / '));r.rows.push(...rows);await p.close()
  }
  assert(!r.errors.length&&!r.external.length);
  fs.writeFileSync('evidence/switch.json',JSON.stringify(r,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})

