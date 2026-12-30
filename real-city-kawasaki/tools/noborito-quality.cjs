const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});const result={browser:b.version(),offline:true,view:[1440,900],errors:[],samples:[],saved:0};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});p.on('pageerror',e=>result.errors.push(e.message));
  p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push(r.url())});
  await p.goto(url.pathToFileURL(path.resolve('docs/comparison.html')).href);
  for(let i=0;i<6;i++){
   await p.locator('nav button').nth(i).click();await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())));
   await p.locator('.modes button').nth(2).click();assert(await p.locator('#slider').isHidden());
   await p.locator('.modes button').first().click();await p.locator('#slider').press('Home');await p.locator('#slider').press('End');
   assert.equal(await p.locator('#slider').inputValue(),'100');
  }
  await p.reload();await p.waitForTimeout(260);await p.screenshot({path:'evidence/compare.jpg',quality:95});result.pairs=6;
  const drive=async f=>{
   let start=Date.now();await p.goto(url.pathToFileURL(path.resolve(f)).href);
   await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:45000});return Date.now()-start
  };
  result.start=await drive('index.html');assert(p.url().includes('0.2.3-Play.html'));
  const state=()=>p.evaluate(()=>CityDemo.status());
  for(let i of [2,0,1,4,5,6,7]){
   await p.evaluate(j=>CityDemo.noborito(j),i);await p.waitForTimeout(940);
   const q=await p.evaluate(()=>new Promise(done=>{
    let a=[],first=performance.now(),prev;
    function f(t){
     if(prev)a.push(t-prev);prev=t;
     if(t-first<2300)return requestAnimationFrame(f);
     let info=CityDemo.noboritoInfo();a.sort((a,b)=>a-b);
     done({n:info.nob,frames:a.length,fps:1000*a.length/a.reduce((x,y)=>x+y),ms95:a[Math.floor(.95*a.length)],calls:info.drawCalls,triangles:info.triangles,heap:performance.memory?.usedJSHeapSize,dist:CityDemo.status().dist,walk:info.walkPos})
    }
    requestAnimationFrame(f)
   }));
   assert.equal(q.n,i);if([1,7].includes(i))assert(q.dist>0);
   result.samples.push(q);console.log(i,q.fps.toFixed(1))
  }
  const cards=['向ヶ丘遊園・松屋とガスト','向ヶ丘遊園・吉野家とマクドナルド','宿河原・駅前のローソン','登戸・駅前のコンビニ','駅看板 6　向ヶ丘遊園・北口'];
  for(let k=0;k<2;k++){
   if(k===0){await p.keyboard.press('Escape');await p.keyboard.press('1')}
   else if(fs.existsSync('../REAL-CITY-0.2.2-Signs6/REAL-CITY-0.2.2-Signs6-Play.html'))await drive('../REAL-CITY-0.2.2-Signs6/REAL-CITY-0.2.2-Signs6-Play.html');else break;
   for(let i=0;i<cards.length;i++){
    const idx=await p.locator('#location').evaluate((e,name)=>[...e.options].find(o=>o.label.includes(name))?.value,cards[i]);assert(idx!=null,cards[i]);
    await p.selectOption('#location',idx);await p.waitForTimeout(900);
    const sheet=await p.addStyleTag({content:'header,#controls,#tags,aside{display:none!important}'});await p.waitForTimeout(200);
    await p.screenshot({path:'evidence/regression-'+(k?'old':'new')+i+'.jpg',quality:95});await sheet.evaluate(e=>e.remove());
    result.saved++;
   }
  }
  assert.deepEqual(result.errors,[])
 }finally{fs.writeFileSync('evidence/quality.json',JSON.stringify(result,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
