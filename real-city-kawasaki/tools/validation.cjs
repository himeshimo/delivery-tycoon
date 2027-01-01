const assert=require('node:assert/strict');
module.exports=async({page,wait,snap,task,result,save,which})=>{
 const click=q=>page.click(q),scene=s=>click('[data-scene="'+s+'"]'),read=()=>page.evaluate(()=>CityDemo.status());
 const check=(label,ok)=>{assert(ok,label);(result.checks??=[]).push(label)};
 if(task==='east'){
  const key=code=>page.keyboard.press(code),advanced=()=>page.locator('#progress');
  await snap('overview',400);
  await key('Digit9');await snap('facade',900);check('Station shortcut',(await read()).choice==='I');
  await page.selectOption('#location',{label:'宿河原・列車停車'});await snap('entry',2200);
  await page.waitForFunction(()=>CityDemo.status().rail.trains.some(q=>q.station?.includes('宿河原')),null,{timeout:17500});
  result.stop=await read();await snap('dwell',400);
  await page.waitForFunction(()=>!CityDemo.status().rail.trains.some(q=>q.station?.includes('宿河原')),null,{timeout:22000});
  check('Shukugawara departure',!!result.stop);
  await page.selectOption('#location',{label:'宿河原・ホーム全景'});await snap('fullStation');
  await key('Digit0');await snap('startDrive');let a=await read();check('East trip active',a.driver&&a.eastTrip==='J');
  result.checkpoints=[];
  for(const d of [210,492,980,1215,1335,1380,1415,1460,1504]){
   await advanced().evaluate((el,d)=>{el.value=d;el.dispatchEvent(new Event('input'))},d);
   await snap('east'+d,750);let a=await read();result.checkpoints.push([d,a.dist,a.x,a.y]);check('East trip '+d,Math.abs(a.dist-d)<.3&&a.paused&&a.driver)
  }
  await key('k');await snap('streetEast',1050);
  const samples=await page.evaluate(async()=>{let s=[],t=performance.now();while(performance.now()-t<18000){
   let a=CityDemo.status();s.push({x:a.x,y:a.y,d:a.dist,alt:__QA.cam.position.y});if(a.x<1004)break;await new Promise(r=>setTimeout(r,75))}return s});
  result.cross=samples;
  check('Driver crosses old x=1024 edge',samples[0].x>1090&&samples.at(-1).x<1010&&samples.every((q,i)=>i===0||q.d>=samples[i-1].d));
  await snap('streetWest',70);await key('Space');await click('#day');await snap('cockpitNight');
  await key('v');await snap('chaseNight');await click('#day');await snap('chase');check('Follow K',!(await read()).driver);
  await page.selectOption('#location',{label:'宿河原・東側の街'});await snap('eastBird');check('Eastern overview',(await read()).x>1250);
  await page.selectOption('#location',{label:'街全体'});await snap('all',1050);return
 }
 if(task==='route'){
  await scene('G');await click('#cab');await wait(320);
  const slider=page.locator('#progress');
  result.points=[];
  for(const pos of [11,80,156,238,315,390,475,546,636,717,797,885,964,1016]){
   await slider.evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'))},pos);
   await snap('p'+pos,1000);
   const a=await read();
   check('Station '+pos,Math.abs(a.dist-pos)<.5&&a.driver&&a.paused);
   result.points.push({pos,x:a.x,y:a.y,grade:a.grade})
  }
  return
 }
 if(task==='camera'){
  await scene('F');for(let [name,time] of [['start',630],['warn',2000],['lower',2300],['waiting',4050],['pass',3000]])await snap(name,time);return
 }
 if(task==='tour'||task==='short'){
  const lite=task==='short';
  await snap('overview');await page.selectOption('#location',{label:'街全体'});await snap('citywide');
  await click('#reset');await page.mouse.move(694,338);await page.mouse.down({button:'right'});await page.mouse.move(735,395,{steps:8});await page.mouse.up();await page.mouse.wheel(0,-330);await snap('orbit');
  for(let id of ['A','B','C','D','E','F','G']){
   await scene(id);await snap(id,lite?400:920);
   let a=await read();check('Scene '+id,a.choice===id&&a.rail.trains.length===2&&a.rail.crossings.length===10);
   if(id==='C'){
    await page.keyboard.down('w');await wait(1390);await page.keyboard.up('w');let b=await read();check('WASD ground travel',Math.hypot(a.x-b.x,a.y-b.y)>4);
    await snap('climb');await click('#day');await snap('night');await click('#day')
   }
   if(id==='E'&&!lite){
    await page.waitForFunction(()=>CityDemo.status().rail.trains[0].station,{},{timeout:12000});
    result.dwell=await read();await snap('stopped');
    await page.waitForFunction(()=>CityDemo.status().rail.trains[0].kmh>1,{},{timeout:20000});check('Station stop and departure',(await read()).rail.trains[0].kmh>1)
   }
   if(id==='F'){
    await snap('warning',1750);await snap('lowering',2400);await snap('train',6400);
    if(!lite){await snap('raising',7500);await snap('reopened',3950)}
   }
   if(id==='G'){
    await click('#pause');let b=await read();await wait(300);check('Pause',(await read()).dist===b.dist);await page.keyboard.press('Space');await wait(400);check('Resume',(await read()).dist>b.dist);
    await page.mouse.wheel(0,-270);await snap('follow');await click('#day');await snap('followNight');await click('#day')
   }
  }
  await page.selectOption('#location',{label:'小田急線・電車'});await snap('odakyu',4750);
  await page.selectOption('#location',{label:'船島踏切・地上'});await snap('crossingRoad',570);
  await scene('A');await scene('H');await snap('light');check('Lite',!(await page.isChecked('#enhance')));await scene('H');await snap('detail');check('Detailed',await page.isChecked('#enhance'));
  await page.selectOption('#location',{label:'多摩水道橋'});await snap('waterbridge');
  await click('#visit');await snap('southShops');check('Storefront tour',(await read()).mode===1);
  await click('#day');await snap('shopNight');await click('#day');await click('#visit');await snap('matsuya');
  await scene('G');await click('#cab');await snap('driver',1150);check('Driver camera',(await read()).driver);
  await page.keyboard.press('Space');const now=(await read()).dist;await wait(380);check('Pause',(await read()).dist===now);
  await page.keyboard.press('Space');await wait(390);check('Resume',(await read()).dist>now);
  await page.keyboard.press('v');check('Follow camera',!(await read()).driver);
  await click('#reset');await click('#layers');await page.uncheck('#rails');await snap('railOff');await page.check('#rails');await click('#layers');
  await click('#info');await snap('information');await click('#close');
  await page.reload();await page.waitForSelector('#map[data-ready=true]',{state:'attached'});check('Offline reload',(await read()).integrity.active);return
 }
 if(task==='drive'||task==='extra'){
  result.phases=[];
  const run=async(name,duration)=>{let a=await page.evaluate(duration=>new Promise(resolve=>{
   let prev=null,start=performance.now(),frames=[],samples=[],calls=[],chunks=[];
   function step(t){
    const q=__QA.show(),ms=t-start;
    if(prev!=null&&ms>650){frames.push(t-prev);calls.push(q.calls)}
    if(!samples.length||ms-samples.at(-1).ms>68)samples.push({ms,...CityDemo.status()});
    prev=t;if(ms<duration)requestAnimationFrame(step);else resolve({frames,calls,samples,heap:q.heap,times:q.times})
   }
   requestAnimationFrame(step)
  }),duration);
  const sorted=a.frames.slice().sort((a,b)=>a-b),avg=v=>v.reduce((k,t)=>k+t,0)/v.length,m=avg(sorted);
  result.phases.push({name,duration,meanFPS:1000/m,sigma:Math.sqrt(avg(sorted.map(v=>(v-m)**2))),samples:sorted.length,p95:sorted[Math.floor(.95*sorted.length)],low1:1000/avg(sorted.slice(-Math.ceil(sorted.length/100))),max:sorted.at(-1),calls:Math.max(...a.calls),heap:a.heap,chunkCount:a.times.length,chunkMax:Math.max(...a.times)});
  console.log(name,result.phases.at(-1));save('frames-'+name,{frames:a.frames,samples:a.samples});return a.samples};
  if(task==='drive'){
   await scene('F');const rows=await run('crossing',24800);
   let states=[...new Set(rows.map(q=>q.rail.state))];result.states=states;console.log(states);
   check('Gate sequence',['接近','警報','下降','遮断','通過','上昇','開放'].every(n=>states.includes(n)));
   const waiting=rows.filter(q=>q.rail.waiting),passing=rows.filter(q=>q.rail.train);
   check('Van stopped during passage',waiting.length>25&&passing.length>10&&passing.every(q=>q.dist<80.2&&q.rail.gate>.96&&q.rail.waiting));
   check('Resumed after opening',rows.at(-1).dist>95&&!rows.at(-1).rail.closed);
   check('WebAudio unlocked with gain',rows.some(q=>q.rail.audio&&q.rail.audible>.05));
   result.proof={waiting:waiting[0],train:passing[0],resumed:rows.at(-1)};
   check('Front centre matches rail',rows.every(q=>q.rail.trains.every(t=>t.offset<.05)));
   await scene('F');await wait(2600);await click('#mute');await wait(350);check('Mute',(await read()).rail.audible===0);
   await page.locator('#volume').evaluate(e=>{e.value='65';e.dispatchEvent(new Event('input'))});await wait(370);check('Volume',(await read()).rail.audible>.1);
   await scene('E');await run('station',8400);await scene('G');await run('followHD',9500);
   await scene('H');await run('followLite',8100);await scene('H');await click('#cab');await run('driver',9200);
   await scene('J');await run('toShuku',5200);await scene('K');await run('shopping',16200);
  }else{
   await scene('C');await run('hill',6100);
   await scene('A');await run('stationFront',6000);
   await page.selectOption('#location',{label:'小田急登戸・デッキ'});await run('deck',5000);
  }
 }
}
