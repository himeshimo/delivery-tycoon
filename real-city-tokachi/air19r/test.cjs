// Offline QA for the packaged gallery, direct links, fit-out geometry and LOD bookkeeping.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const poses=require('./poses.json'),html=process.argv[2],logs=process.argv[3];
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},offline:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('network')});
  const toURL=f=>pathToFileURL(path.resolve(f)).href;
  const gallery=toURL('空港内装比較.html');
  if(html.endsWith('0.1.9-R.html')&&fs.existsSync('空港内装比較.html')){
   await p.goto(gallery);
   for(const item of poses){
    await p.selectOption('#spot',item.id);
    await p.evaluate(async()=>{
     await Promise.all(['new','old'].map(id=>document.getElementById(id).decode()))
    });
    for(const [id,side] of [['new','post'],['old','pre']]){
     const info=await p.locator('#'+id).evaluate(el=>[el.src,el.naturalWidth,el.naturalHeight]);
     assert.equal(info[0],toURL('views/airport19r/'+item.id+'-'+side+'.jpg'));
     assert(info[1]>960&&info[2]>540)
    }
    assert.equal(await p.locator('#launch').evaluate(el=>el.href),toURL(html)+'#place='+item.place+'&view=d');
    if(item.url)assert.equal(await p.locator('#source').evaluate(el=>el.href),item.url)
   }
   await p.click('#next');
   assert.equal(await p.inputValue('#spot'),'checkin');
   await p.focus('#split');await p.keyboard.press('End');assert.equal(await p.inputValue('#split'),'100');
   await p.keyboard.press('Home');assert.equal(await p.inputValue('#split'),'0');
   await p.goto(gallery+'?view=1');
   await p.locator('#new').evaluate(el=>el.decode());
   await p.screenshot({path:path.join(logs,'gallery.jpg')});
   await p.setInputFiles('#local','views/airport19r/lobby-post.jpg');
   await p.waitForSelector('#reference[open]');
   await p.locator('#photo').evaluate(el=>el.decode());await p.keyboard.press('Escape');
   await p.locator('#models button').first().click();
   const products=new Set();
   for(let i=0;i<8;i++){
    await p.locator('#product').evaluate(el=>el.decode());
    products.add(await p.locator('#product').evaluate(el=>el.src));
    await p.click('#nextModel')
   }
   assert.equal(products.size,8);
   await p.keyboard.press('Escape');
   await p.setViewportSize({width:390,height:844});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.setViewportSize({width:1440,height:900});
   console.log('Gallery passed',poses.length,products.size);
  }
  await p.goto(toURL(html)+'#place=133&view=d',{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const check=await p.evaluate(async()=>{
   const initial=[S.area,S.air,S.drive,S.cab,Air18.inside()];
   const visits=[];
   for(const index of [133,124,132,139,137,125,133,0,133]){
    if(visits.length)jump(index,false);
    for(let j=0;j<4;j++)await new Promise(requestAnimationFrame);
    draw();
    const counts={},invalid=[];
    for(const {items,pair,parent} of TerminalKit.batches){
     if(!parent.visible)continue;
     const name=pair[0].name.split('/')[1].split(' ')[0];
     const value=counts[name]??=[0,0];
     if(items.length!==pair[0].count+pair[1].count)invalid.push(name);
     pair.forEach((inst,i)=>{
       value[i]+=inst.count;
       if(inst.count!==0&&!inst.visible)invalid.push(name+' hidden');
       if(!Number.isFinite(inst.boundingSphere.radius))invalid.push(name+' radius')
     });
    }
    visits.push({index,counts,invalid,lib:TerminalKit.library.size,batches:TerminalKit.batches.length,
       calls:renderer.info.render.calls,err:renderer.getContext().getError()})
   }
   return {initial,visits}
  });
  assert.deepEqual(check.initial,[133,false,false,false,true]);
  for(const v of check.visits){assert.equal(v.err,0);assert.deepEqual(v.invalid,[]);assert(v.calls>0)}
  const seen=new Set(check.visits.flatMap(v=>Object.keys(v.counts)));
  for(const model of ['reader','chair','counter','column','baggage','strip','case','stanchion'])assert(seen.has(model),model);
  const last=check.visits.at(-1);
  assert.equal(last.batches,check.visits[4].batches);
  assert.deepEqual(last.counts,check.visits.at(-3).counts);
  assert.deepEqual(check.visits.at(-2).counts,{});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(check));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
