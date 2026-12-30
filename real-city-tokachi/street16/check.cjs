/* Playwright + Edge, launch from module root after assemble.py final.
   The single-file distribution and all images stay local. */
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1080,height:608},offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.6.html')).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{timeout:90000});
  const stops=await page.evaluate(()=>{
   const results=[];
   for(const one of [false,true])for(const s of [-1,1]){
    const lines=[],g={line:(...a)=>lines.push(a)},L={point:(u,v)=>[u,v]};
    street16.crossing(g,L,0,s,4,one,false);
    const stop=lines.find(a=>a[4]===.38);
    results.push(stop?[stop[1],stop[3],stop[7]]:null)
   }
   return results
  });
  assert.deepEqual(stops,[[0,-3.75,25],[0,3.75,25],[-3.75,3.75,25],null]);
  for(const name of ['札内北栄町','柏林台・国道38号案内','西17条北・信号','札内北栄町']){
   const counts=await page.evaluate(name=>{
    const index=stops.findIndex(s=>s[0]===name);
    if(index<0)throw Error(name);
    hideUI(true,false);S.cab=name.includes('38');jump(index,false);draw();
    let near=0,far=0,wires=0,invalid=0;
    scene.traverseVisible(m=>{
     if(!m.name.startsWith('utility16.'))return;
     if(m.name.endsWith('wires'))wires+=m.count;
     else if(m.name.endsWith('far'))far+=m.count;
     else near+=m.count;
     if(!m.geometry.userData.shared13||!m.instanceMatrix.array.every(Number.isFinite))invalid++;
    });
    return {near,far,wires,invalid}
   },name);
   console.log(name,counts);
   assert.equal(counts.invalid,0);
   if(name==='札内北栄町')assert(counts.near>0&&counts.far>0&&counts.wires>0);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
