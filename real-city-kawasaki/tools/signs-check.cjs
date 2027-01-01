// Windows regression and photo-angle captures. Playwright and Edge or Brave, all networking disabled.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),file=path.resolve(process.argv[2]||path.join(root,'REAL-CITY-0.2.3-Play.html'));
const dest=path.resolve(process.argv[3]||path.join(root,'evidence','signs'));fs.mkdirSync(dest,{recursive:true});
const channel=process.argv[4]||'msedge';
(async()=>{
 const b=await chromium.launch(channel==='brave'?{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true}:{channel,headless:true});
 const result={channel,version:b.version(),offline:true,errors:[],views:[],date:new Date()};
 try{
  let c=await b.newContext({viewport:{width:1600,height:900},offline:true,deviceScaleFactor:1}),p=await c.newPage();
  p.on('pageerror',e=>{console.error(e.message);result.errors.push(e.message)});
  p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push(r.url())});
  await p.goto(require('url').pathToFileURL(file).href,{waitUntil:'commit'});
  await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:34000});
  const get=()=>p.evaluate(()=>CityDemo.status());
  const s=await get();assert(s.integrity.active&&s.rail.trains.length===2&&s.rail.crossings.length===10);
  const capture=async(name,delay=420)=>{await p.waitForTimeout(delay);await p.mouse.move(2,2);await p.screenshot({path:path.join(dest,name+'.jpg'),quality:96})};
  await p.keyboard.press('Shift+l');
  assert((await p.locator('#location').evaluate(e=>e.selectedOptions[0].label)).includes('北口'));
  for(let phase of ['day','night']){
   if(phase==='night')await p.click('#day');
   for(let i=1;i<=6;i++){
    if(i===1)await p.click('#plateTour');else await p.keyboard.press('l');
    let label=await p.locator('#location').evaluate(e=>e.selectedOptions[0].label);assert(label.startsWith('駅看板 '+i),label);
    if(i===6)assert(label.includes('北口'));const a=await get();result.views.push({phase,label,x:a.x,y:a.y});
    await capture(phase+'UI'+i,i===1?920:460);
    await p.keyboard.press('p');assert(await p.locator('#plateTour').isHidden());
    await capture(phase+i,150);await p.keyboard.press('p');assert(await p.locator('#plateTour').isVisible())
   }
  }
  await p.keyboard.press('Escape');assert(await p.locator('#hud').isVisible());
  await p.click('#day');for(let k of ['1','2','9','5']){await p.keyboard.press('Digit'+k);await capture('scene'+k)}
  await p.keyboard.press('k');await p.waitForTimeout(760);assert((await get()).driver);
  assert.equal((await get()).eastTrip,'K');await p.keyboard.press('l');assert(!(await get()).driver);
  assert.deepEqual(result.errors,[]);
  fs.writeFileSync(path.join(dest,'checks.json'),JSON.stringify(result,null,2));
  console.log(channel,'OK',result.views.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
