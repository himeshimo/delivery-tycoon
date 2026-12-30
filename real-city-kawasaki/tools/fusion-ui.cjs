const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const out='work/fusion/';
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const result={version:b.version(),offline:true,errors:[]};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',e=>result.errors.push(e.message));p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push('external request')});
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,250))});
  const load=async name=>p.goto(url.pathToFileURL(path.resolve(name)).href,{timeout:65000});
  const shot=async name=>p.screenshot({path:out+name+'.jpg',quality:93});
  await load('urban/sample.html');
  await p.waitForSelector('body[data-ready=true]');await shot('sample');
  const ids=await p.locator('#asset option').evaluateAll(el=>el.map(a=>a.value).filter(Boolean));
  assert.equal(ids.length,24);
  for(const id of ids){await p.selectOption('#asset',id);assert((await p.textContent('#info')).includes(id))}
  await p.selectOption('#asset','shop.mart');await p.selectOption('#brand','yoshi');await shot('part');
  result.library=ids.length;
  await load('REAL-CITY-0.2.4-Play.html');await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:50000});
  await p.waitForTimeout(900);await shot('start');
  await p.keyboard.press('t');assert.equal(await p.evaluate(()=>CityDemo.fusion().time),'evening');
  await p.click('#layers');await p.click('[data-sky=morning]');await p.uncheck('#life');await p.uncheck('#enhance');await p.waitForTimeout(1000);
  const s=result.light=await p.evaluate(()=>CityDemo.fusion());
  assert.equal(s.time,'morning');assert(!s.traffic.visible&&!s.people.visible&&!s.blocks.active);
  await p.check('#life');await p.check('#enhance');await p.click('[data-sky=day]');await p.waitForTimeout(1100);await shot('menu');
  const t=await p.evaluate(()=>CityDemo.fusion());
  assert(t.traffic.visible&&t.people.visible&&t.blocks.active);
  assert.equal(await p.evaluate(()=>UrbanLibrary.list().length),24);
  result.reenabled=true;
  if(fs.existsSync(out+'REAL-CITY-0.2.4-Compare.html')){
   await load(out+'REAL-CITY-0.2.4-Compare.html');await p.waitForTimeout(500);await shot('compare');
   const cards=p.locator('#cards button'),n=await cards.count();assert.equal(n,6);
   for(let i=0;i<n;i++){
    await cards.nth(i).click();
    const lens=p.locator('#lens button');
    for(let j=0;j<await lens.count();j++)await lens.nth(j).click()
   }
   await p.click('#airButton');await p.click('#closeAir');result.comparison=n
  }
  assert.deepEqual(result.errors,[]);console.log('UI OK',result.library,result.comparison)
 }finally{fs.writeFileSync(out+'ui.json',JSON.stringify(result,null,2)+'\n');await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
