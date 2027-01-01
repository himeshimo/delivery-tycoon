const qa=require('../vehicle20/test.cjs'),{ev,open,wait,visit,run,shot,save}=qa;
run(async()=>{
 await open();
 let data={edge:qa.page.context().browser().version(),cases:[]};
 for(const id of ['van','rail','railSeat','airJal','airAna','airDeck','airLounge','airPush','airDoor']){
   await visit(id,1350);
   if(id==='railSeat')await ev(()=>{for(let i=0;i<640;i++)advanceTokachi17(.05)});
   await shot(id);
   const drive=id==='van';
   if(drive)await qa.page.keyboard.down('w');
   const result=await ev(async id=>{
     const frames=[],start=performance.now(),first=engine17.metrics.rendered;
     let prev=0;
     do{
       dirty=true;
       await new Promise(requestAnimationFrame);
       const t=performance.now();if(prev)frames.push(t-prev);prev=t
     }while(prev-start<8200);
     const f=v=>+v.toFixed(2),total=frames.reduce((s,x)=>s+x,0);
     frames.sort((a,b)=>a-b);const p=a=>f(frames[Math.floor(a*frames.length)]);
     return {id,n:frames.length,draws:engine17.metrics.rendered-first,fps:f(1000*frames.length/total),p50:p(.5),p95:p(.95),p99:p(.99),max:f(frames.at(-1)),over50:frames.filter(x=>x>50).length,heap:Math.round(performance.memory.usedJSHeapSize/1048576),calls:engine17.renderer.info.render.calls,triangles:engine17.renderer.info.render.triangles,low}
   },id);
   if(drive)await qa.page.keyboard.up('w');
   data.cases.push(result);save('perf',data);console.log(id,result.fps,result.p99,result.max)
 }
})
