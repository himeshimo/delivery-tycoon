'use strict';
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');

(async()=>{
 const html=path.resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.7-R.html');
 const out=path.resolve(process.argv[3]||'atlas-preview');
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 const run={browser:browser.version(),offline:true,external:[],errors:[],views:[]};
 try{
  const page=await browser.newPage({viewport:{width:1360,height:820},offline:true});
  page.on('request',r=>{if(/^https?:/.test(r.url()))run.external.push(r.url().split('?')[0])});
  page.on('pageerror',e=>run.errors.push(e.message));
  await page.goto(pathToFileURL(html).href,{timeout:120000});
  await page.waitForFunction(()=>window.ready,null,{timeout:100000});
  const click=id=>page.locator('#'+id).click({timeout:45000});
  const press=key=>page.keyboard.press(key);
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const inspect=async (action,save=false)=>{
   await settle();
   const state=await page.evaluate(()=>{
    const v=Atlas17R.snapshot(),b=$('big').getBoundingClientRect();
    const rects=[],bad=[],labels={city:[],spot:[],town:[],road:[]};
    for(const {kind,name,x,z,rect} of v.drawn){
     const [a,t,c,d]=rect;
     if(a<0||t<0||c>v.w||d>v.h||rects.some(([l,u,r,m])=>l<c&&u<d&&a<r&&t<m))bad.push(name);
     rects.push(rect);labels[kind].push(name);
     if(kind==='town'&&Address17.lookup(x,z).split(' ')[1]!==name)bad.push(name);
     if(kind==='city'&&Address17.lookup(x,z).split(' ')[0]!==name)bad.push(name)
    }
    const target=v.pin?[v.pin.x,v.pin.z]:focus();
    const visible=$('atlas').open&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&
       $('atlas').scrollWidth<=$('atlas').clientWidth+1&&$('pinName').scrollWidth<=$('pinName').clientWidth+1;
    return {visible,labels,bad,center:[v.cx,v.cz],mpp:1/v.k,borders:v.borders,mode:v.mode,
       address:$('pinName').textContent,expected:Address17.lookup(...target),hud:$('address').textContent,
       focus:focus(),selected:v.pin,road:v.road,enabled:!$('pinGo').disabled}
   });
   assert(state.visible,action+' clipped');assert.deepEqual(state.bad,[],action+' invalid label or overlap');
   assert.equal(state.address,state.expected,action+' wrong address');
   if(!state.selected)assert.equal(state.address,state.hud,action+' HUD');
   assert.equal(state.enabled,!!state.road);
   if(save)await page.locator('#atlas').screenshot({path:path.join(out,action+'.jpg'),quality:90});
   run.views.push({action,...state});console.log(action,state.address,'labels',Object.values(state.labels).flat().length);return state
  };
  const box=()=>page.locator('#big').boundingBox();
  async function pick(x,z){
   const [u,v]=await page.evaluate(([x,z])=>{
    const {cx,cz,k}=Atlas17R.snapshot(),b=$('big').getBoundingClientRect();
    return [b.x+b.width/2+(x-cx)*k,b.y+b.height/2+(z-cz)*k]
   },[x,z]);await page.mouse.click(u,v)
  }
  await click('openMap');
  const wide=await inspect('city',true);
  for(const name of ['帯広市','幕別町'])assert(wide.labels.city.includes(name),name);
  assert(wide.labels.road.includes('国道38号'));assert(wide.borders);
  await click('mapHere');const here=await inspect('station',true);
  assert.equal(here.address,'帯広市 西2条南12丁目');assert(here.labels.town.some(n=>n.includes('丁目')));
  await click('city');await pick(3015,292);const h=await inspect('hokuei-selected');
  assert.equal(h.address,'幕別町 札内北栄町');assert(h.enabled);assert.deepEqual(h.focus,wide.focus);
  for(let i=0;i<4;i++)await click('mapPlus');
  const zoomed=await inspect('hokuei',true);assert.deepEqual(zoomed.center,[h.selected.x,h.selected.z]);
  assert(zoomed.labels.town.length>0);assert.equal(zoomed.address,h.address);
  await click('mapNames');await click('mapBorders');
  const blank=await inspect('hidden');assert.equal(Object.values(blank.labels).flat().length,0);assert(!blank.borders);
  await click('mapNames');await click('mapBorders');
  const b=await box(),x=b.x+b.width/2,y=b.y+b.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+28,{steps:5});await page.mouse.up();
  const pan=await inspect('drag');assert(pan.center[0]<zoomed.center[0]);assert.deepEqual(pan.selected,h.selected);
  await page.mouse.wheel(0,-128);
  await page.waitForFunction(m=>1/Atlas17R.snapshot().k<m,pan.mpp);
  const wheel=await inspect('wheel');assert(wheel.mpp<pan.mpp);
  await page.locator('#big').focus();await press('ArrowRight');await press('Enter');
  const key=await inspect('keyboard');assert(key.center[0]>wheel.center[0]);
  assert.deepEqual(key.center,[key.selected.x,key.selected.z]);
  await click('corridor');await inspect('corridor',true);await pick(1080,20850);
  const air=await inspect('airport-selected');assert.equal(air.address,'帯広市 泉町');assert(air.enabled);
  await page.mouse.click(b.x+110,b.y+b.height/2);
  const outside=await inspect('outside');assert.equal(outside.address,'住所データ外');assert(!outside.enabled);
  await pick(1080,20850);await settle();
  const destination=await page.evaluate(()=>Atlas17R.snapshot().road);assert(destination);
  await click('pinGo');
  await page.waitForFunction(()=>!$('atlas').open);
  const distance=await page.evaluate(([x,z])=>hypot(focus()[0]-x,focus()[1]-z),destination);assert(distance<.01);
  await click('openMap');await click('mapHere');const arrival=await inspect('airport',true);
  assert.equal(arrival.address,'帯広市 泉町');
  await page.setViewportSize({width:390,height:844});await click('city');await inspect('mobile',true);
  await click('mapHere');await inspect('mobile-detail',true);
  await press('Escape');await page.waitForFunction(()=>!$('atlas').open);
  assert.deepEqual(run.errors,[]);assert.deepEqual(run.external,[]);
  fs.writeFileSync(path.join(out,'map17r.json'),JSON.stringify(run,null,2)+'\n');
  console.log(run.views.length,'map checks OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
