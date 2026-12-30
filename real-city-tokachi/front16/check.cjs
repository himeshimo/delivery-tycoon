// Run from real-city-tokachi/ after assembling an offline build.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const page=await browser.newPage({offline:true,viewport:{width:1080,height:608}});
  const errors=[];
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,400))});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  const file=process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-station.html';
  await page.goto(pathToFileURL(resolve(file)).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{timeout:90000});
  const result=await page.evaluate(()=>{
   const seen=new Set(),places=[];
   const descriptors=Object.entries(Front16);
   for(const i of [24,13,12,47,37,6]){
    jump(i,false);draw();
    const used=new Set();
    scene.traverseVisible(o=>{
     if(o.material!==mat)return;
     const uv=o.geometry.attributes.uv.array;
     for(let k=0;k<uv.length;k+=2){
      if(uv[k]<48*512)continue;
      const id=Math.floor(uv[k]/512);
      used.add(id);seen.add(id);
     }
    });
    places.push([stops[i][0],used.size]);
   }
   return {places,cells:descriptors.map(x=>x[1]),seen:descriptors.filter(x=>seen.has(x[1])).map(x=>x[0])};
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(result.cells,Array.from({length:20},(_,i)=>48+i));
  assert(result.places.every(x=>x[1]>0));
  for(const name of ['officeHall','apartmentDoor','dinerRoom','coffeeRoom','storeRoom','goodsRoom'])assert(result.seen.includes(name),name);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
