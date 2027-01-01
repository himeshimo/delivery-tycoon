const {chromium}=require('playwright'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'..');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});let server;
 const errors=[];
 try{
  const p=await b.newPage({viewport:{width:1420,height:900},offline:true});
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(dir,'docs/station-signs.html')).href);
  await p.locator('figure img').evaluate(im=>im.decode());
  await p.screenshot({path:'evidence/gallery.jpg',quality:94});
  const count=await p.locator('nav button').count();
  assert.equal(count,6);
  await p.keyboard.press('ArrowLeft');
  assert((await p.locator('#sub').innerText()).includes('北口'));
  await p.keyboard.press('ArrowRight');
  assert((await p.locator('#sub').innerText()).includes('南口'));
  for(let i=0;i<count;i++){
    await p.locator('nav button').nth(i).click();
    for(let k of [0,1,2]){
     await p.locator('.switch button').nth(k).click();
     await p.locator('figure img').evaluate(im=>im.decode());
     assert(await p.locator('figure img').evaluate(im=>im.naturalWidth>=1600));
    }
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:7000}),p.click('#download')]);
    if(i===5)assert.equal(dl.suggestedFilename(),'odNorth.png');
    assert.deepEqual(fs.readFileSync(await dl.path()),fs.readFileSync(path.join(dir,'assets/station',dl.suggestedFilename())));
  }
  await p.close();
  console.log('offline gallery',count*3,'views,',count,'downloads');
  server=spawn(process.env.PYTHON||'python',['-X','utf8','-B','serve.py','--no-open','--port','0'],{cwd:dir,windowsHide:true});
  const url=await new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error('Local preview timeout')),10000);
    server.on('error',reject);server.stdout.on('data',line=>{const m=(''+line).match(/http:\/\/127\.0\.0\.1:\d+\//);if(m){clearTimeout(t);resolve(m[0])}})
  });
  const g=await b.newPage({viewport:{width:1366,height:768}});
  await g.route('**/*',route=>{if(route.request().url().startsWith(url))return route.continue();errors.push(route.request().url());return route.abort()});
  g.on('pageerror',e=>errors.push(e.message));
  await g.goto(url);await g.waitForSelector('#map[data-ready=true]',{state:'attached'});
  await g.screenshot({path:'evidence/http.jpg'});
  for(let v=0;v<8;v++){
   await g.locator('#nobPlaces button').nth(v).click();
   if((await g.evaluate(()=>CityDemo.noboritoInfo().nob))!==v)throw Error('HTTP scene '+v)
  }
  for(let i=0;i<count;i++){
    await g.keyboard.press('l');await g.waitForTimeout(350);
    assert((await g.locator('#location').evaluate(e=>e.selectedOptions[0].label)).startsWith('駅看板 '+(i+1)));
    if(i===5)await g.screenshot({path:'evidence/server.jpg',quality:94});
  }
  await g.keyboard.press('p'); await g.keyboard.press('l');assert(await g.locator('#plateTour').isHidden());
  await g.keyboard.press('Escape'); assert(await g.locator('#plateTour').isVisible());
  assert.deepEqual(errors,[]);
  fs.writeFileSync('evidence/gallery-and-http.json',JSON.stringify({edge:b.version(),gallery:count*3,saved:count,httpViews:count,httpNoborito:8,photoMode:true,errors},null,2));console.log('HTTP',count,'views and photo mode OK')
 }finally{if(server)server.kill();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
