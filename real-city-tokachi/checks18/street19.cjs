// Exercise the same keyboard handler as the trial, including reverse wrap,
// switching from the directory and keyboard input while a dialog owns focus.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  await p.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2])).href);
  await p.waitForFunction(()=>window.ready,null,{timeout:90000});
  await p.click('#openStores');
  const count=await p.locator('#shoplist button').count();
  assert.equal(count,168);
  await p.fill('#query','スターバックス');
  const match=p.locator('#shoplist button').filter({hasText:'稲田'}).first();
  await match.click({timeout:6000});
  const initial=await p.evaluate(()=>S.area);
  assert.equal(initial,13);
  const seen=[];
  for(let i=0;i<22;i++){
   const key=i===1?'Shift+j':'j';
   await p.keyboard.press(key);
   const idx=i===1?123:104+Math.max(0,i-2);
   await p.waitForFunction(j=>S.area===j&&!S.air&&!S.drive&&queue.length===0,idx,{timeout:25000});
   seen.push(await p.evaluate(()=>[S.area,renderer.getContext().getError()]));
  }
  assert.equal(new Set(seen.map(a=>a[0])).size,20);
  assert(seen.every(([,gl])=>!gl));
  const stats=await p.evaluate(()=>({nodes:pave17.stats.nodes,legs:pave17.stats.legs,markers:Edge19.winter,
   airportFloors:world.children.filter(o=>/^OBO · [12]F$/.test(o.name)&&!o.visible).length}));
  assert.equal(stats.airportFloors,2);assert(stats.nodes>8000);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({count,initial,seen,...stats,errors}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
