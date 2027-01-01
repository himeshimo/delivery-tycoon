const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true});
try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:850}});
 const direct=process.argv.includes('--rail');
 const errors=[],http=[],dir=direct?'work/direct/check/':'work/fittings/';
 fs.mkdirSync(dir,{recursive:true});
 p.on('pageerror',e=>{errors.push(e.stack);console.log(e.stack.slice(0,500))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 await p.goto(pathToFileURL(path.resolve(direct?'work/portable-check/REAL-CITY-0.3-Rail-Play.html':'work/portable-check/REAL-CITY-0.3-Play.html')).href,{waitUntil:'load',timeout:70000});
 await p.waitForFunction(()=>window.CityDemo?.equipment&&document.querySelector('#map').dataset.ready==='true',null,{timeout:44000});
 const wait=n=>p.evaluate(n=>new Promise(done=>{function step(){if(--n<=0)done();else requestAnimationFrame(step)}requestAnimationFrame(step)}),n);
 const stats=()=>p.evaluate(()=>CityDemo.equipment.stats());
 const visit=async(id,spot='gate')=>{assert.ok(await p.evaluate(([id,spot])=>CityDemo.equipment.visit(id,spot),[id,spot]),id);await wait(6)};
 const snap=name=>p.screenshot({path:dir+name+'.jpg',quality:91});
 await wait(4);
 const original=await stats();console.log(JSON.stringify(original.platforms));
 const results=[];
 const sum=h=>h.gates.reduce((n,g)=>n+g.passed,0);
 const press=k=>p.keyboard.press(k);
 const run=async (fn,timeout=5700)=>{
  await p.keyboard.down('w');
  try{await p.waitForFunction(fn,null,{timeout})}finally{await p.keyboard.up('w')}
  await wait(4)
 };
 await press('g');await wait(6);
 assert.equal((await stats()).active,'jr');
 assert.equal(await p.evaluate(()=>RealCity.stationAssets().length),5);
 for(const id of ['jr','shuku','od','south','north']){
  await visit(id);await snap(id);
  const hall=async()=> (await stats()).halls.find(h=>h.id===id);
  const before=sum(await hall());
  await p.click('#stationPass');
  assert.equal((await stats()).access,'none');
  await run(()=>CityDemo.equipment.stats().halls.some(h=>h.gates.some(g=>g.blocked)));
  const rejected=await hall();console.log(id,'blocked',(await stats()).walk);
  assert.ok(rejected.gates.some(g=>g.denied>0));
  assert.equal(before,sum(rejected));
  await p.click('#stationMachine');await wait(5);
  assert.equal((await stats()).device,'ticket');
  await press('e');await p.waitForTimeout(470);await snap(id+'-ticket');
  assert.equal((await stats()).access,'ticket');
  await p.click('#stationGate');await wait(5);
  await run(()=>CityDemo.equipment.stats().inside);
  const paid=await hall();assert.equal(sum(paid),before+1);
  await p.click('#stationMachine');await wait(6);
  assert.equal((await stats()).device,'fare');
  await p.click('#stationUse');await p.waitForTimeout(520);await snap(id+'-fare');
  assert.equal((await stats()).access,'settled');
  await p.click('#stationGate');await wait(5);
  await run(()=>!CityDemo.equipment.stats().inside);
  assert.equal(sum(await hall()),before+2);
  assert.equal((await stats()).access,'none');
  await p.click('#stationPass');
  await p.click('#stationGate');await wait(4);
  await run(()=>CityDemo.equipment.stats().inside);
  assert.equal(sum(await hall()),before+3);
  results.push({id,passed:3,rejected:true,gates:paid.gates.length,machines:paid.machines.length});
  console.log(id,'pass',JSON.stringify(results.at(-1)))
 }
 for(const id of ['jr','shuku','od','yuen']){
  await visit('track-'+id);await snap('track-'+id)
 }
 await p.evaluate(()=>CityDemo.light('night'));
 await visit('od');await wait(8);await snap('night');
 const night=await stats();
 assert.equal(night.led.phase,'night');assert.match(night.led.clock,/^20:/);
 console.log(night.led.boards,'boards');
 assert.equal(night.led.boards,direct?5:13);
 if(direct)assert.equal(await p.evaluate(()=>CityDemo.fusion().platforms.reduce((n,b)=>n+b.boards,0)),13);
 await p.evaluate(()=>CityDemo.light('day'));
 const rides=[];
 for(const [id,key] of [['esc','odakyu'],['jrUp','jrUp'],['jrDown','jrDown']]){
  await visit(id);await snap(id);
  const start=await p.evaluate(()=>CityDemo.noboritoInfo().eye);
  await run(()=>CityDemo.equipment.stats().esc.riding);
  const entered=await stats();console.log('aboard',id);
  assert.ok(entered.esc.runs.find(t=>t.id===key).riding);
  if(process.argv.includes('--short'))continue;
  await p.waitForTimeout(8200);await snap(id+'-riding');
  await p.waitForFunction(key=>CityDemo.equipment.stats().esc.runs.find(t=>t.id===key).arrivals>0,key,{timeout:85000});
  await wait(12);const end=await p.evaluate(()=>CityDemo.noboritoInfo().eye);
  await snap(id+'-end');
  console.log(id,start,end);
  assert.ok((end[2]-start[2])*(id==='jrDown'?-1:1)>5.8);
  rides.push({id,start,end})
 }
 await press('Escape');await wait(3);
 await press('l');await wait(5);
 await p.evaluate(()=>CityDemo.light('night'));await wait(7);await snap('south-night');
 await press('Shift+l');await wait(6);await snap('north-night');
 fs.writeFileSync(dir+'tested.json',JSON.stringify({browser:b.version(),results,rides,http,errors},null,2));
 console.log('done',b.version(),errors.length,http.length);
 assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
