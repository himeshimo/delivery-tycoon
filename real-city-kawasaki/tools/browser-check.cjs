// Real-browser release tests. Run from project root. Playwright is a development dependency only.
'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const [test='smoke',channel='msedge',folder='work/results']=process.argv.slice(2);
assert(['smoke','bench','tour','lite','drive'].includes(test));
const output=path.resolve(folder), prefix=channel+'-'+test;
const viewport={width:1600,height:900};
fs.mkdirSync(output,{recursive:true});
const result={test,channel,viewport,os:[os.platform(),os.release(),os.arch()],cpu:os.cpus()[0].model,
 ramGiB:+(os.totalmem()/2**30).toFixed(2),startUTC:new Date().toISOString(),headless:!process.argv.includes('--visible'),
 externalRequests:[],requests:[],errors:[],checks:[]};
const save=(name,obj)=>fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(obj,null,2));
async function main(){
 const child=spawn(process.env.REALCITY_PYTHON||(process.platform==='win32'?'python':'python3'),
   ['-X','utf8','-B','serve.py','--no-open','--port','5317'],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});
 let browser;
 try{
  const url=await new Promise((resolve,reject)=>{
   let body='';const timer=setTimeout(()=>reject(Error(body)),15000);
   child.stdout.on('data',data=>{
    body+=data.toString();
    if(body.includes('Local HTTP check passed')){
     clearTimeout(timer);result.portFallback=body.includes('Preferred port unavailable');
     resolve(body.match(/http:\/\/127\.0\.0\.1:\d+\//)[0]);
    }
   });
   child.stderr.on('data',()=>{});
   child.on('error',reject);
   child.on('exit',()=>{clearTimeout(timer);reject(Error('Server stopped'))});
  });
  console.log(test,channel,url);
  const origin=new URL(url).origin;
  browser=await chromium.launch({channel,headless:result.headless,args:['--enable-precise-memory-info']});
  result.browserVersion=browser.version();
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,locale:'ja-JP',serviceWorkers:'block'});
  await ctx.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin){result.externalRequests.push(u.hostname);return route.abort()}
   return route.continue();
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>result.errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())});
  page.on('response',r=>result.requests.push([new URL(r.url()).pathname,r.status()]));
  const sleep=ms=>page.waitForTimeout(ms);
  const txt=sel=>page.locator(sel).innerText();
  const click=async(sel,delay=180)=>{await page.click(sel,{timeout:6000});await sleep(delay)};
  const mode=n=>click('[data-mode="'+n+'"]',440);
  const select=async(label)=>{await page.selectOption('#location',{label});await sleep(420)};
  const check=(name,ok)=>{assert(ok,name);result.checks.push(name);console.log('pass',name)};
  async function shot(name){
   await page.mouse.move(780,550);await sleep(220);
   await page.screenshot({path:path.join(output,name+'.jpg'),quality:95,timeout:8000});
  }
  const ready=async()=>{
   await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:15000});
   await page.waitForFunction(()=>document.querySelector('#coords').innerText.includes('16 / 16'));
   assert.equal(await txt('#region'),'川崎市 多摩区');
  };
  await page.goto(url+(test==='lite'?'?lite':''));await ready();
  result.gpu=await page.evaluate(()=>{
   const el=document.querySelector('#map canvas'),gl=el.getContext('webgl2')||el.getContext('webgl');
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
    vendor:gl.getParameter(gl.VENDOR),version:gl.getParameter(gl.VERSION),size:[el.width,el.height],lost:gl.isContextLost()}
  });
  check('WebGL',!result.gpu.lost);
  check('3 local JSON files',result.requests.filter(([u,c])=>u.startsWith('/data/')&&c===200).length===3);
  check('16 cells',(await txt('#coords')).includes('16 / 16'));
  await sleep(900);
  result.startup=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>({item:new URL(r.name).pathname,ms:+r.duration.toFixed(1),bytes:r.decodedBodySize})));
  if(test==='drive'){
   check('detailed route',await page.isChecked('#enhance'));
   await click('[data-mode="2"]',0);
   result.route=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const slider=document.querySelector('#progress'),start=performance.now();
    let last=0,previous=0,peak=0,dt=[],warmup=[],longFrames=[];
    function frame(t){
     const elapsed=t-start,value=+slider.value;
     if(elapsed>155000||document.hidden)return reject(Error('Drive timed out or tab hidden'));
     if(last){
      const gap=t-last;
      if(elapsed>1400){
       dt.push(gap);
       if(gap>=50)longFrames.push({ms:+gap.toFixed(2),nearMeters:value});
      }else warmup.push(gap)
     }
     if(value<previous&&previous>1000){
      const seconds=dt.reduce((a,b)=>a+b,0)*.001;dt.sort((a,b)=>a-b);
      return resolve({warmupMaxMs:Math.max(...warmup),seconds,samples:dt.length,
       meanFPS:dt.length/seconds,p95ms:dt[Math.floor(dt.length*.95)],p99ms:dt[Math.floor(dt.length*.99)],
       maxMs:dt.at(-1),longFrames,peakJSBytes:peak,loopMs:elapsed,furthestObservedMeters:previous});
     }
     peak=Math.max(peak,performance.memory?.usedJSHeapSize||0);
     previous=value;last=t;requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
   }));
   check('route loop',result.route.furthestObservedMeters>1010);
   console.log(result.route);
  }else if(test==='bench'){
   await click('#info');
   const file=page.waitForEvent('download',{timeout:55000});await click('#bench');
   const dl=await file, report=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
   check('5 measured phases',report.results.length===5&&report.results.every(r=>r.samples>0&&r.meanFPS>0));
   check('PLATEAU measurements',!report.testData&&report.stats.buildings===8325&&report.source==='PLATEAU'&&report.routeMeters>1017);
   save(channel+'-performance',report);
   console.log(JSON.stringify(report.results));await shot(channel+'-report');
  }else{
   const stations=await page.locator('.tag.station:visible').allTextContents();
   check('Noborito & Mukogaoka-Yuen',stations.some(t=>t.includes('登戸駅'))&&stations.some(t=>t.includes('向ヶ丘遊園駅')));
   if(test==='tour'){
    await shot('01-overview');
    const from=await txt('#coords');
    for(const [x,y] of [[540,322],[662,526],[730,410],[486,315],[632,702],[524,361]]){
     await page.mouse.click(x,y);if(await page.isVisible('#inspection'))break
    }
    check('building inspection',await page.isVisible('#inspection')&&(await txt('#usage')).includes('m'));
    result.building=await txt('#inspection');await shot('02-building');await click('#dismiss');
    const drag=async button=>{
     await page.mouse.move(740,470);await page.mouse.down({button});
     await page.mouse.move(804,523,{steps:12});await page.mouse.up({button});await sleep(300);
    };
    await drag('left');check('pan',(await txt('#coords'))!==from);
    const needle=()=>page.locator('#needle').getAttribute('style');
    const startAngle=await needle();await drag('right');check('orbit',(await needle())!==startAngle);
    await click('#north',300);check('north',(await needle()).includes('rotate(0rad)'));
    await click('#reset',500);
    const scale=()=>page.locator('.tag.station:visible').filter({hasText:'向ヶ丘遊園駅'}).first().boundingBox({timeout:4000});
    const a=await scale();await page.mouse.move(800,450);await page.mouse.wheel(0,200);await sleep(330);
    const b=await scale();check('zoom',a&&b&&Math.abs(a.x-b.x)>15);await click('#minus');await click('#plus');await click('#reset');
    await select('登戸駅');await shot('03-noborito');await mode(1);await shot('04-street');
    const ground=await txt('#coords');await page.keyboard.down('w');await sleep(650);await page.keyboard.up('w');await sleep(180);
    check('ground W',ground!==await txt('#coords'));await drag('left');
    await select('住宅街');await shot('05-residential');await select('幹線道路');await shot('06-arterial');
    await select('坂道');await shot('07-hill');
    const z=async()=>parseFloat((await txt('#coords')).match(/標高 ([\d.]+)/)[1]);
    result.hill=[await z()];await page.keyboard.down('w');await sleep(1900);await page.keyboard.up('w');await sleep(160);
    result.hill.push(await z());check('uphill',result.hill[1]>result.hill[0]);
    await mode(0);await select('向ヶ丘遊園駅');await click('#layers');await click('#food');await click('#layers');
    result.pois=await page.locator('.tag.food:visible').allTextContents();
    check('restaurant names',result.pois.length>0);await shot('08-yuen-poi');
    await click('#layers');await click('#food');await click('#grid');await click('#relief');
    await click('#buildings',450);check('buildings unloaded',(await txt('#coords')).includes('　0 / 16'));
    await click('#roads');await click('#rails');await click('#stations');check('labels off',await page.locator('.tag:visible').count()===0);
    await click('#roads');await click('#rails');await click('#stations');await click('#layers');await select('街全体');await shot('09-terrain');
    await click('#layers');await click('#buildings');await click('#grid');await click('#relief');await click('#enhance');await click('#layers');await sleep(540);
    check('rebuilt 16 cells',(await txt('#coords')).includes('16 / 16'));await shot('10-lite');
    result.corners=[];
    for(let [x,y] of [[5,5],[160,5],[5,160],[160,160]]){
     await page.locator('#mini').click({position:{x,y}});await sleep(650);result.corners.push(await txt('#coords'))
    }
    check('4 corners',new Set(result.corners).size===4&&result.corners.every(c=>!c.includes('16 / 16')));
    await click('#layers');await click('#enhance');await click('#layers');await click('#reset');
   }else if(test==='lite')check('lightweight startup',!(await page.isChecked('#enhance')));
   await mode(2);await sleep(1120);await page.keyboard.press('Space');await sleep(300);
   const trip=await txt('#trip');await sleep(450);
   check('route paused',trip.includes('1017 m')&&trip===await txt('#trip'));
   if(test==='tour'){await shot('11-follow');await click('#day');await shot('12-night');await click('#day')}
   await page.keyboard.press('Space');await sleep(620);check('resume',trip!==await txt('#trip'));
   await page.locator('#progress').focus();await page.keyboard.press('End');await sleep(400);
   check('seek to destination',(await txt('#trip')).includes('1017 / 1017'));
   await click('#reset',600);await click('#info');
   result.summary=await txt('#summary');check('data count',result.summary.includes('8325')&&result.summary.includes('2105'));
   if(test==='tour'){
    for(let id of ['capture','export']){
     let event=page.waitForEvent('download');await click('#'+id);const file=await event;
     const bytes=fs.readFileSync(await file.path());
     check('download '+id,id==='capture'?bytes.toString('hex',0,8)==='89504e470d0a1a0a':JSON.parse(bytes).plateau.buildings.length===8325)
    }
   }
   await click('#close');await page.reload();await ready();check('uncached reload',true);
  }
  check('no external requests',result.externalRequests.length===0);
  check('local responses OK',result.requests.every(([,c])=>c===200));
  check('no runtime errors',!result.errors.length);
  result.pass=true;
 }finally{
  if(browser)await browser.close();child.kill();
  result.endUTC=new Date().toISOString();save(prefix,result);
 }
}
main().catch(e=>{console.error(e);console.error(result.errors);process.exitCode=1});
