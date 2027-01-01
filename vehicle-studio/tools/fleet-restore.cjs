'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('url');
(async()=>{
 const [base,report]=process.argv.slice(2),pRoot=path.resolve(base),errors=[],remote=[];
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
  await p.goto(pathToFileURL(path.join(pRoot,'Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);
  const seen=[];
  for(const [mode,ids] of Object.entries({bus:['','kawasaki','tokyu','odakyu','takushoku'],rail:[''],air:['','jal','ana']})){
   await p.click('[data-mode='+mode+']');
   for(const id of ids){
    if(id)await p.selectOption('#fleet',id);if(mode==='rail')await p.click('#formation');
    for(const low of [false,true]){
     await p.selectOption('#detail',{index:Number(low)});seen.push(await p.evaluate(()=>({mode:TransitStudio.state.mode,low:TransitStudio.state.low,name:TransitStudio.active.meta.name,length:TransitStudio.active.meta.length})));
     assert(await p.evaluate(()=>TransitStudio.renderer.info.render.triangles>1000));
    }
   }
  }
  const adapter=await p.evaluate(()=>{
   const r={at:s=>({x:75*Math.sin(s/75),h:.02*s,z:75*Math.cos(s/75)}),angle:s=>Math.PI/2+s/75};
   const poses=TransitFleet.placeOnNambuRoute(r,100,()=>1.8),axis=new THREE.Vector3(0,0,-1);
   const endpoint=(i,end)=>{const p=poses[i],u=axis.clone().applyEuler(new THREE.Euler(p.pitch,p.yaw,0,'YXZ'));return new THREE.Vector3(...p.position).addScaledVector(u,TransitFleet.tokachiConsist[i].length/2*end*(p.reverse?-1:1))};
   return {cars:poses.map(c=>c.car),gapM:poses.slice(1).map((_,i)=>endpoint(i,-1).distanceTo(endpoint(i+1,1)))};
  });assert.deepEqual(adapter.cars,[4,3,2,1]);assert(adapter.gapM.every(g=>g<.00001));
  await p.click('[data-mode=road]');const f=p.frameLocator('#legacy');await f.locator('body[data-ready=true]').waitFor();
  for(const id of ['pcx','gyro','van']){await f.locator('[data-car='+id+']').click();assert.equal(await f.locator('body').evaluate(el=>el.ownerDocument.defaultView.Studio.state.id),id);seen.push(id)}
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  fs.writeFileSync(report,JSON.stringify({browser:b.version(),offline:true,seen,adapter,errors,remote},null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
