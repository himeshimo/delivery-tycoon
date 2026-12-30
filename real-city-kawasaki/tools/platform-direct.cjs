// Windows Edge acceptance run on the actual offline, extracted HTML.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const dir='work/direct/inspect/',viewport={width:1440,height:900};
  fs.mkdirSync(dir,{recursive:true});
  const page=await browser.newPage({offline:true,viewport});
  const errors=[],http=[],platforms=[],rooms=[],clock=Date.now();
  page.on('console',m=>{if(m.type()==='error'||/を読めませんでした/.test(m.text()))errors.push(m.text().slice(0,520))});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  await page.goto(pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.3-Rail-Play.html')).href,{timeout:80000});
  await page.waitForSelector('#map[data-ready="true"]',{state:'attached',timeout:60000});
  const elapsed=Date.now()-clock;
  const shot=name=>page.screenshot({path:dir+name+'.jpg',quality:93});
  const visit=async id=>{
   assert(await page.evaluate(key=>CityDemo.equipment.visit(key),id),id);
   await page.waitForTimeout(650)
  };
  await page.evaluate(()=>NambuRail.surfaces);
  const first=await page.evaluate(()=>({
    trains:CityDemo.fusion().trains,
    stations:CityDemo.fusion().platforms.length,signals:CityDemo.status().rail.directSignals.length,
    track:CityDemo.status().rail.directTrack,detail:document.getElementById('enhance').checked,
    escalators:CityDemo.equipment.stats().esc.runs.map(r=>r.source)
  }));
  assert.equal(first.stations,4);assert.equal(first.signals,2);
  assert.equal(first.track.ways,71);
  assert.deepEqual(first.trains.map(t=>t.doorCars),[6,10]);
  assert.deepEqual(first.escalators,Array(3).fill('Escalators'));
  await shot('start');
  for(const name of ['jr','od','north','south','shuku']){
   const id='inside-'+name;
   await visit(id);
   const info=()=>page.evaluate(()=>CityDemo.equipment.stats().interior);
   const begin=await info();
   assert.ok(begin.meshes>=16&&begin.lanes>=4);
   if(name==='jr'||name==='od'){
    assert.ok(begin.charted>30);
    await page.waitForFunction(index=>CityDemo.equipment.stats().interior.baked[index]>1,name==='jr'?0:1);
   }
   await shot(id);
   await page.keyboard.down('w');
   try{await page.waitForFunction(()=>{const s=CityDemo.equipment.stats().interior;return s.open&&s.position>s.length+.08},null,{timeout:15000})}
   finally{await page.keyboard.up('w')}
   const end=await info();assert.equal(end.taps,begin.taps+1);
   rooms.push({id,charted:begin.charted,lanes:begin.lanes,meshes:begin.meshes,passed:true});
   console.log(id,end.position,end.taps)
  }
  for(const name of ['jr','shuku','od','yuen']){
   const id='track-'+name;
   await visit(id);await shot(id);
   await page.waitForFunction(name=>{
    const p=CityDemo.fusion().platforms.find(p=>p.id===name);
    const t=CityDemo.status().rail.trains.find(t=>t.station===p.cityName);
    return t?.motion==='Journey'&&t.doorOpen>.99&&(p.open===null||p.open>.99)&&p.next
   },name,{timeout:36000});
   const entry=await page.evaluate(async name=>{
    const p=CityDemo.fusion().platforms.find(p=>p.id===name),led=CityDemo.equipment.stats().led.stations[p.cityName];
    const frames=[];
    for(let i=0;i<75;i++)frames.push(await new Promise(r=>requestAnimationFrame(r)));
    return {id:name,board:p.next,due:led.departure,gate:p.open,fps:+(74000/(frames[74]-frames[0])).toFixed(1),
      triangles:CityDemo.noboritoInfo().triangles,drawCalls:CityDemo.noboritoInfo().drawCalls}
   },name);
   console.log(id,entry.fps,entry.board);assert(entry.board.startsWith(entry.due+'/'));
   platforms.push(entry);
   await page.mouse.move(600,446);await page.mouse.down();
   await page.mouse.move(name==='jr'||name==='shuku'?935:265,514,{steps:6});
   await page.mouse.up();await page.waitForTimeout(320);await shot(id+'-doors')
  }
  await page.evaluate(()=>CityDemo.light('night'));await visit('track-jr');
  await page.waitForFunction(()=>CityDemo.fusion().platforms[0].next.startsWith('20:'));
  await shot('night');await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>CityDemo.equipment.stats().interior),null);
  const record={browser:browser.version(),offline:true,viewport,readyMs:elapsed,first,rooms,platforms,http,errors};
  fs.writeFileSync(dir+'result.json',JSON.stringify(record,null,2)+'\n');
  console.log('ms',elapsed,'errors',errors.slice(0,2),'HTTP',http.length);
  assert.deepEqual(errors,[]);assert.deepEqual(http,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
