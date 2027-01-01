// Offline validation of all map points and of the former eastern boundary.
'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const dir='work/v03/',url=f=>pathToFileURL(path.resolve(f)).href;
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true});
 const result={browser:b.version(),offline:true,points:[],errors:[]};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,240))});
  p.on('pageerror',e=>{console.error(e.message);result.errors.push(e.message)});
  p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push('external request')});
  const ready=()=>p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:60000});
  const shot=async id=>p.screenshot({path:dir+id+'.jpg',quality:94});
  const settled=async()=>{
   await p.waitForTimeout(160);
   await p.waitForFunction(()=>{const f=CityDemo.fusion();return !f.district.pending&&!f.core.pending&&!f.tracks.pending},null,{timeout:30000});
   await p.waitForTimeout(115)
  };
  const state=()=>p.evaluate(()=>{
   const f=CityDemo.fusion(),{mode,x,y,dist,driver,eastTrip}=CityDemo.status();
   return {mode,x,y,driver,dist,eastTrip,eye:CityDemo.noboritoInfo().eye,tiles:f.district.visible,evicted:f.district.evictions,errors:f.district.errors+f.core.errors+f.tracks.errors,boards:f.boards?.visible,tracks:f.tracks,geometries:f.geometries,textures:f.textures}
  });
  const play=url('work/portable-check/REAL-CITY-0.3-Play.html');
  await p.goto(play);await ready();await settled();await shot('plaza');
  const check=await p.evaluate(()=>({points:CityDemo.wide.areas(),assets:RealCity.assets().length,route:RealCity.route([183,488.15],[960.79,-92.04]).ok,stations:Region03.stations.length,shops:Region03.shops.length}));
  assert(check.route&&check.assets===27&&check.points.length===23);result.link=check;
  await p.click('#regionButton');await p.getByRole('button',{name:'宿河原',exact:true}).click();
  await shot('REAL-CITY-0.3-Atlas');await p.click('[data-visit="2"]');await settled();
  const mark=await p.evaluate(()=>{
   const t=Trips03[1],a=t.p;let dist=0;
   for(let i=2;i<a.length;i+=2){
    dist+=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1]);
    if(a[i]>=2048)return dist
   }
   throw Error('No eastern joint')
  });
  assert(mark>80);
  const seek=async m=>{await p.evaluate(m=>{const e=document.getElementById('progress');e.value=m;e.oninput()},m);await settled()};
  await seek(mark-9);const before=await state();await shot('seam-before');
  await p.keyboard.press('Space');await p.waitForFunction(m=>CityDemo.status().dist>m+12,mark,{timeout:12000});
  await p.keyboard.press('Space');const after=await state();await shot('seam-after');
  assert(before.x<2048&&after.x>2048&&before.driver&&after.driver);
  result.seam={mark,before,after};console.log('seam',before.x,after.x);
  const capture={'武蔵小杉':'kosugi','新百合ヶ丘':'yuri','川崎':'kawasaki','長沢':'nagasawa','菅生':'suga','和泉多摩川':'izumi','宿河原':'shuku','久地':'kuji'};
  for(const {name} of check.points){
   const start=Date.now();
   await p.evaluate(n=>CityDemo.wide.go(n,0),name);await settled();
   const row={name,ms:Date.now()-start,...await state()};
   assert(row.errors===0&&row.eye.every(Number.isFinite),name);
   if(capture[name])await shot(capture[name]);
   result.points.push(row)
  }
  console.log('checked',result.points.length,'sites');
  for(const [n,m,scene] of [['武蔵小杉',2,'car'],['菅生',1,'walk'],['久地',1,'nightstreet']]){
   await p.evaluate(([n,m])=>CityDemo.wide.go(n,m),[n,m]);await settled();
   if(scene==='nightstreet')await p.evaluate(()=>CityDemo.light('night'));
   const a=await state();if(m===1)await p.keyboard.down('w');await p.waitForTimeout(870);if(m===1)await p.keyboard.up('w');
   const z=await state();assert(Math.hypot(a.x-z.x,a.y-z.y)>1&&z.mode===m);result[scene]=z;await shot(scene)
  }
  await p.evaluate(()=>CityDemo.scene('B'));await settled();await p.keyboard.press('l');await p.keyboard.press('p');await p.waitForTimeout(500);await shot('south03');
  await p.keyboard.press('Shift+l');await p.waitForTimeout(500);await shot('north03');
  await p.goto(play+'?lite=1');await ready();
  assert(!await p.isChecked('#enhance'));await p.keyboard.press('u');await p.getByRole('button',{name:'和泉多摩川',exact:true}).click();
  await p.click('[data-visit="0"]');await settled();result.lite=await state();assert(result.lite.y>1024);
  await p.goto(url('work/dist/REAL-CITY-0.3-Library.html'));await p.waitForSelector('body[data-ready=true]');
  await p.selectOption('#asset','set.concourse');await p.waitForTimeout(300);await shot('sample');assert.equal(await p.locator('#asset option').count(),28);
  assert.deepEqual(result.errors,[]);console.log('offline OK')
 }finally{fs.writeFileSync(dir+'travel.json',JSON.stringify(result,null,2)+'\n');await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
