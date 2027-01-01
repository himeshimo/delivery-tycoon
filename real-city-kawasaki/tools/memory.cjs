// Windows-only, fresh Edge process tree. Sample the loaded ZIP's offline copy.
const {chromium}=require('playwright'),fs=require('node:fs'),{execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']});
 const out={version:browser.version(),viewport:[1600,900],date:new Date().toISOString(),samples:[],errors:[]};
 try{
 const cdp=await browser.newBrowserCDPSession(),ctx=await browser.newContext({offline:true,viewport:{width:1600,height:900}}),page=await ctx.newPage();
 page.on('pageerror',e=>out.errors.push(e.message));
 page.on('request',r=>{if(r.url().startsWith('http'))out.errors.push('external request')});
 const sample=async(name)=>{
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const ids=processInfo.map(p=>p.id).filter(x=>Number.isInteger(x)&&x>0);
  if(!ids.length)throw Error('Missing Edge process group');
  const result=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
    '$p=Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Where-Object {$_.ProcessName -eq "msedge"}; [PSCustomObject]@{count=@($p).Count;working=($p | Measure-Object WorkingSet64 -Sum).Sum;privateBytes=($p | Measure-Object PrivateMemorySize64 -Sum).Sum} | ConvertTo-Json -Compress'],{windowsHide:true,encoding:'utf8'}));
  result.js=await page.evaluate(()=>performance.memory?.usedJSHeapSize);result.name=name;
  if(!result.count)throw Error('No browser process matched');
  out.samples.push(result);console.log(result)
 };
 await sample('blank');
 await page.goto(pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.2.2-Play.html')).href);
 await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
 await page.waitForTimeout(3000);await sample('overview');
 await page.click('#visit');await page.waitForTimeout(2100);await sample('stores');
 await page.keyboard.press('Digit7');await page.keyboard.press('v');await page.waitForTimeout(5100);await sample('driver');
 await page.click('#day');await page.waitForTimeout(6000);await sample('night');
 await page.keyboard.press('Digit9');await page.waitForTimeout(1000);await sample('shuku');
 await page.keyboard.press('k');await page.waitForTimeout(5400);await sample('shukuDriver');
 await page.screenshot({path:'evidence/driver-night.jpg',quality:92});
 fs.writeFileSync('evidence/memory.json',JSON.stringify(out,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
