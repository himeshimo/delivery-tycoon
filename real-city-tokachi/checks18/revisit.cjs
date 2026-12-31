'use strict';
// Repeat station and airport transitions with actual RAFs and no network.
// First visible frame and drain of the visible scenery queue are separate.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const {createHash}=require('node:crypto');
(async()=>{
 const html=path.resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.8-R.html');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  const errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto(pathToFileURL(html).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const events=await p.evaluate(async()=>{
   S.cab=false;
   const tick=()=>new Promise(r=>requestAnimationFrame(r)),result=[];
   const now=()=>performance.now(),mem=()=>performance.memory.usedJSHeapSize;
   for(let pass=1;pass<=3;pass++){
    for(const idx of [55,101,102,103,90,92,93,94]){
     await tick();
     const times=[],info=engine17.metrics;
     let frames=0,peak=mem(),first=0;
     const keys=['move','blocks','terrain','facilities','render','other'];
     const phases=Object.fromEntries(keys.map(x=>[x,[0,0]]));
     const record=(k,v)=>{phases[k][0]+=v;phases[k][1]=max(phases[k][1],v)};
     info.probe=(a,b,c)=>{
      const {blocks,facilities,submit}=info;
      [a,blocks,b-blocks,facilities,submit,c-facilities-submit].forEach((v,j)=>record(keys[j],v))
     };
     const start=now();
     selectSpot(idx,false);
     const sync=now()-start;
     let last=start;
     do{
      await tick();
      const t=now();
      if(!frames)first=t-start;
      times.push(t-last);last=t;peak=max(peak,mem());frames++;
      if(t-start>60000)throw Error('streaming timeout')
     }while(frames<42||queue.length);
     info.probe=null;
     const elapsed=last-start;
     times.sort((a,b)=>a-b);
     const q=v=>times[floor(times.length*v)];
     result.push({pass,idx,location:stops[idx][0],sync,first,elapsed,frames,peak,end:mem(),phases,
      fps:1000*frames/elapsed,p50:q(.5),p95:q(.95),p99:q(.99),max:times.at(-1),over50:times.filter(n=>n>50).length,
      over100:times.filter(n=>n>100).length,transfer:!$('transferScreen').hidden,help:$('connectHelp').open,
      gl:renderer.getContext().getError(),stationary:!S.drive&&!S.air&&!S.cab,geometries:renderer.info.memory.geometries})
    }
   }
   return result
  });
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  assert(events.every(e=>e.stationary&&!e.gl&&!e.transfer&&!e.help));
  const record={edge:b.version(),sha256:createHash('sha256').update(fs.readFileSync(html)).digest('hex'),net,errors,events};
  fs.writeFileSync(process.argv[3]||'evidence/revisit18r.json',JSON.stringify(record,(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2)+'\n');
  console.log(events.length,'visits, max ms',Math.max(...events.map(e=>e.max)))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
