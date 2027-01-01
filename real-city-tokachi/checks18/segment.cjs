// Isolate the 3 km approach. Distinguish JS callbacks from time outside
// the observed step. A heartbeat is a scheduling clue, not a GPU timer.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const html=path.resolve(process.argv[4]||'REAL-CITY-TOKACHI-0.1.9-R.html');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info']});
 const issues=[];let timer;
 try{
  const p=await b.newPage({offline:true,viewport:{width:1360,height:768}});
  p.on('pageerror',e=>issues.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('external request')});
  await p.goto(pathToFileURL(html).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const from=Number(process.argv[3]||2660);
  await p.evaluate(async start=>{
   mode12(true);beginTour(start,false);S.rate=1;
   for(let i=0;i<180&&(i<10||queue.length);i++)await new Promise(requestAnimationFrame)
  },from);
  const beats=[];let then=Date.now();
  timer=setInterval(()=>{const now=Date.now();if(now-then>50)beats.push({at:now,dt:now-then});then=now},15);
  const stats=await p.evaluate(async()=>{
   let peak=0,cost=0,world=0;
   const ts=[],worst=[],tasks=[];
   const phases=['movement','blocks','terrain','facilities','render','other'].map(name=>({name,sum:0,max:0}));
   const watch=new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([e.startTime,e.duration])});
   watch.observe({entryTypes:['longtask']});
   engine17.metrics.probe=(a,b,c)=>{cost=a+b+c;world=b;
    const {blocks=0,facilities=0,submit=0}=engine17.metrics;
    const t=[a,blocks,b-blocks,facilities,submit,c-facilities-submit];
    for(let i=0;i<t.length;i++){phases[i].sum+=t[i];phases[i].max=Math.max(phases[i].max,t[i])}};
   const start=performance.now(),epoch=Date.now();
   let last=start;
   S.run=true;
   while(last-start<60000){
    await new Promise(requestAnimationFrame);
    const now=performance.now(),dt=now-last;last=now;ts.push(dt);
    if(dt>24)worst.push([Date.now()-epoch,S.s,dt,cost,world,queue.length]);
    peak=Math.max(peak,performance.memory.usedJSHeapSize)
   }
   S.run=false;watch.disconnect();ts.sort((a,b)=>a-b);
   const q=p=>ts[Math.floor(ts.length*p)];
   return {epoch,phases,to:S.s,frames:ts.length,fps:ts.length*1000/(last-start),p50:q(.5),p95:q(.95),p99:q(.99),
    max:ts.at(-1),peak,over50:ts.filter(t=>t>50).length,over100:ts.filter(t=>t>100).length,
    worst:worst.sort((a,b)=>b[2]-a[2]).slice(0,10),tasks:tasks.map(([a,t])=>[a-start,t]).sort((a,b)=>b[1]-a[1]).slice(0,10)}
  });
  assert.deepEqual(issues,[]);assert(stats.to>from+175);
  const late=beats.filter(x=>x.at>=stats.epoch).map(x=>[x.at-stats.epoch,x.dt]).sort((a,b)=>b[1]-a[1]).slice(0,10);
  delete stats.epoch;
  const output={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(html)).digest('hex'),edge:b.version(),from,...stats,late};
  fs.writeFileSync(process.argv[2]||'evidence/segment19.json',JSON.stringify(output,null,2)+'\n');
  console.log(stats.to,stats.fps,stats.p95,stats.p99,stats.max,stats.over50,late.length)
 }finally{clearInterval(timer);await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
