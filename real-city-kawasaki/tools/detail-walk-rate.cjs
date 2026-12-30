const fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url.pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.2.3-Detail1-Play.html')).href+'#exit');
 await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:50000});
 await p.waitForTimeout(1600);await p.keyboard.press('m');
 const a=await p.evaluate(async()=>{
  let ti=performance.now(),last=ti,intervals=[],data=[],segments=[],from=0,t0=ti;
  const sample=(end,dist)=>{
   const times=data.slice().sort((a,b)=>a-b);
   segments.push({start:from,to:dist,frames:times.length,p95ms:times[Math.floor(times.length*.95)],fps:times.length*1000/(end-t0)});
   data=[];t0=end;from=dist;
  };
  for(;;){
   const t=await new Promise(f=>requestAnimationFrame(f));
   const {walking,walkPos}=CityDemo.noboritoInfo();
   if(t>last){data.push(t-last);intervals.push(t-last)}
   last=t;
   if(walkPos>from+10 && from<89 || !walking)sample(t,walkPos);
   if(!walking||t-ti>150000)break;
  }
  intervals.sort((a,b)=>a-b);
  return {seconds:(last-ti)/1000,frames:intervals.length,fps:intervals.length*1000/(last-ti),p95ms:intervals[Math.floor(intervals.length*.95)],slowFrames:intervals.filter(x=>x>16.7).length,maxMs:intervals.at(-1),segments}
 });
 assert(a.segments.at(-1).to>101);assert.deepEqual(errors,[]);
 fs.writeFileSync('evidence/detail/walk-rate.json',JSON.stringify({...a,version:b.version(),errors},null,2));
 console.log(a.fps,a.p95ms,a.slowFrames,a.maxMs,Math.min(...a.segments.map(s=>s.fps)));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
