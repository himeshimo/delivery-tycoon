const fs=require('node:fs'),url=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 fs.mkdirSync('preview',{recursive:true});
 const b=await require('playwright').chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1430,height:914},offline:true});
  const net=[],errors=[];
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(url.pathToFileURL(path.resolve('景観比較.html')).href,{timeout:90000});
  await p.waitForSelector('#stage',{timeout:15000});
  assert.equal(await p.locator('#nav section').count(),5);
  assert.equal(await p.locator('#spot option').count(),20);
  assert.equal(await p.locator('#nav button').count(),20);
  const images=await p.evaluate(async()=>{
   let cnt=0;
   for(let i=0;i<chosen.length;i++){
    pos=i;
    for(mode of ['a','d','c']){
     paint();await Promise.all([$('new').decode(),$('old').decode()]);
     for(const img of [$('old'),$('new')]){
      if(img.naturalWidth!==1536||img.naturalHeight!==864)throw Error('image size mismatch');
     }
     if(!$('stem').textContent||$('spot').selectedIndex!==i)throw Error('inconsistent captions');
     if(!$('launch').href.endsWith('REAL-CITY-TOKACHI-0.1.8-R.html#place='+destination(chosen[i],mode)+'&view='+mode))throw Error('broken launch link');
     if(!$('photo').href.startsWith('https://maps.gsi.go.jp/#17/')||!$('source').href.startsWith('https://'))throw Error('missing external references');
     cnt+=2;
    }
   }
   pos=0;mode='c';paint();return cnt;
  });
  assert.equal(images,120);
  await p.click('#prev');assert.equal(await p.locator('#spot').inputValue(),'19');
  await p.keyboard.press('ArrowRight');assert.equal(await p.locator('#spot').inputValue(),'0');
  await p.click('#right');assert.equal(await p.locator('#split').inputValue(),'0');
  await p.click('#left');assert.equal(await p.locator('#split').inputValue(),'100');
  await p.click('#half');assert.equal(await p.locator('#split').inputValue(),'50');
  await p.locator('#nav button').nth(12).click();assert.equal(await p.locator('#spot').inputValue(),'12');
  await p.setViewportSize({width:390,height:844});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1430,height:914});
  await p.locator('#spot').selectOption('4');await p.click('[data-v="d"]');await p.click('[data-v="c"]');
  await p.evaluate(async()=>{await Promise.all([$('new').decode(),$('old').decode()]);window.scrollTo(0,0)});
  await p.screenshot({path:'preview/controls.jpg',quality:91});
  await p.click('#launch');
  await p.waitForFunction(()=>window.ready,null,{timeout:90000});
  const loc=await p.evaluate(()=>[S.area,S.cab,S.air,stops[S.area][0],document.title]);
  assert.deepEqual(loc.slice(0,3),[96,true,false]);assert(loc[4].endsWith('TOKACHI 0.1.8-R'));
  const r={images,loc,errors,net};console.log(r);
  fs.writeFileSync('gallerytest.json',JSON.stringify(r)+'\n');assert(!errors.length&&!net.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
