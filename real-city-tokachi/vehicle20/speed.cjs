// Edge offline, fixed physics step. Measure displacement as well as both speed readouts.
const qa=require('./test.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const {run,open,ev,visit,shot,save}=qa;
run(async()=>{
 await open();
 const evidence={sha256:crypto.createHash('sha256').update(fs.readFileSync('REAL-CITY-TOKACHI-0.2.0.html')).digest('hex'),
   baseline:require('./results/checks.json').versions[2],step:1/60,cases:[]};
 for(const [id,max] of [['van',140],['pcx',98],['gyro',60],['stock',60]]){
   await visit(id,250);
   await ev(()=>{
     // Isolate acceleration from traffic and buildings on a clear stretch south of town.
     Mobility17.stop();pose(-4400,1.61,14000,-4400,1.61,14001);
     refresh(true,true)
   });
   await qa.page.keyboard.down('w');
   const sample=seconds=>ev(t=>{
     const tick=()=>advanceTokachi17(1/60);
     for(let i=0;i<t*60;i++)tick();
     const x=S.x,z=S.z;
     let peak=0;
     for(let i=0;i<60;i++){tick();peak=Math.max(peak,S.v*3.6)}
     hud(true);
     const n=x=>+x.toFixed(4);
     return {kmh:n(S.v*3.6),peak:n(peak),metres:n(Math.hypot(S.x-x,S.z-z)),hud:$('speed').textContent,
       studio:Road20.active()?n(Road20.status().speed*3.6):null}
   },seconds);
   const full=await sample(18);
   console.log(id,full);
   if(id==='van'||id==='pcx')await shot(id,true);
   await qa.page.keyboard.down('Shift');
   const slow=await sample(18);
   await qa.page.keyboard.up('Shift');
   await qa.page.keyboard.up('w');
   await qa.page.keyboard.down('s');
   const reverse=await sample(7);
   await qa.page.keyboard.up('s');
   await ev(()=>Mobility17.stop());
   console.log(id,slow.kmh,reverse.kmh);
   for(const [s,v] of [[full,max],[slow,30],[reverse,-14.4]]){
     assert.equal(s.kmh,v);assert.equal(s.hud,Math.round(v)+' km/h');
     assert(Math.abs(s.metres-Math.abs(v)/3.6)<.02);
     if(v>0)assert.equal(s.peak,v);
     if(id!=='stock')assert.equal(s.studio,v)
   }
   evidence.cases.push({id,full,slow,reverse})
 }
 assert.equal(qa.errors.length,0);
 save('speeds',evidence)
});
