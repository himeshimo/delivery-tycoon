const qa=require('./test.cjs'),{open,run,visit,shot,save,wait,ev,press}=qa;
run(async()=>{
 await open();await shot('start',true);
 await press('t');await shot('menu',true);
 await qa.page.click('[data-vehicle="bus"]',{timeout:5000});await wait(650);
 await shot('board',true);
 console.log(await ev(()=>V20.status().bus));
 await press('e');await wait(5100);await shot('inside');
 console.log(await ev(()=>V20.status().bus));
 const ids=process.argv.slice(3);
 for(const id of ids.length?ids:await ev(()=>[Bus20,Rail20,Air20,Road20].flatMap(f=>f.choices.map(c=>c[0])))){
    await visit(id,id==='airRise'?2750:1330);await shot(id);
    console.log(id,await ev(()=>[Math.round(S.x),Math.round(S.z),renderer.info.render.calls]));
    if(['pcx','gyro','van'].includes(id)){await visit('outside',450);await shot(id+'-side');await visit('outside',70)}
 }
 save('status',await ev(()=>V20.status()))
})
