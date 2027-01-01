// Isolate repeated drive stalls. Decouple the measurement from the benchmark.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true}),errors=[];
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url.pathToFileURL(path.resolve('REAL-CITY-0.2.4-Play.html')).href);
  await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:60000});
  const rows=[];
  for(let i=0;i<2;i++){
   await p.keyboard.press('Digit0');await p.waitForTimeout(1550);
   const r=await p.evaluate(async()=>{
    const frame=()=>new Promise(ok=>requestAnimationFrame(ok));
    const report=()=>{
     const {x,y,dist}=CityDemo.status(),{blocks,paint,resident}=CityDemo.fusion();
     return {x:+x.toFixed(1),y:+y.toFixed(1),metres:+dist.toFixed(1),cell:[Math.floor(x/64),Math.floor(y/64)].join('/'),tiles:resident.join(),built:blocks.built,evicted:blocks.evictions,paint:+paint.at(-1)?.toFixed(3)}
    };
    const events=[],times=[],start=report();
    let prev=await frame(),t=prev,last=start,next=0,lag=0;
    while(t-prev<25800){
     const tick=await frame(),a=report(),ms=tick-t;
     if(a.cell!==last.cell||a.tiles!==last.tiles||a.paint!==last.paint||a.built!==last.built||a.evicted!==last.evicted||ms>16.7||next){
      events.push({ms:+ms.toFixed(2),time:Math.round(tick-prev),...a});
      next=a.cell!==last.cell||a.tiles!==last.tiles||a.paint!==last.paint?2:Math.max(0,next-1)
     }
     if(ms>50.01)lag++;last=a;t=tick;times.push(ms)
    }
    times.sort((a,b)=>a-b);
    const fps=a=>+(a.length*1000/a.reduce((x,y)=>x+y,0)).toFixed(2);
    return {start,last,events,frames:times.length,mean:fps(times),low:fps(times.slice(-Math.ceil(times.length*.01))),p95ms:+times[Math.floor(times.length*.95)].toFixed(2),maxMs:+times.at(-1).toFixed(2),above50:lag}
   });
   rows.push(r);console.log(i,r.mean,r.low,r.maxMs,r.above50,r.start.metres,r.last.metres)
  }
  fs.writeFileSync('work/fusion/repeat.json',JSON.stringify({rows,errors},null,2)+'\n');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
