// Independent local preview at the new stop; use from the project directory.
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process'),assert=require('assert/strict');
const out=process.argv[2]||'work/shuku-train';
const server=spawn(process.platform==='win32'?'python':'python3',['-X','utf8','-B','serve.py','--no-open','--port','0'],{windowsHide:true,stdio:['ignore','pipe','ignore']});
fs.mkdirSync(out,{recursive:true});
let browser;
(async()=>{
 const url=await new Promise((resolve,reject)=>{
  let s='',timer=setTimeout(()=>reject(Error(s)),12000);
  server.stdout.on('data',data=>{s+=data;if(s.includes('Local HTTP check passed')){clearTimeout(timer);resolve(s.match(/http:\/\/127\.0\.0\.1:\d+\//)[0])}});
 });
 const errors=[];browser=await chromium.launch({channel:'msedge',headless:true});
 const p=await browser.newPage({viewport:{width:1600,height:900}});
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
  let u=r.request().url();if(!u.startsWith(url)){errors.push('external request');return r.abort()}
  if(u===url+'city.js'){
   let res=await r.fetch(),s=await res.text();
   s=s.replace(' const phases='," window.__pose=v=>{[x,y,yaw,pitch,eye]=v};\n const phases=");
   return r.fulfill({response:res,body:s})
  }
  return r.continue()
 });
 await p.goto(url);await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:35000});
 await p.keyboard.press('Escape');
 await p.selectOption('#location',{label:'宿河原・列車停車'});
 await p.waitForFunction(()=>CityDemo.status().rail.trains[0].station==='宿河原',null,{timeout:30000});
 const state=await p.evaluate(()=>CityDemo.status().rail.trains[0]);
 assert.equal(state.kmh,0);
 await p.addStyleTag({content:'#controls,#tags,header,aside{display:none!important}'});
 const cameras=[[980,-54,2.04,.005,21.8],[975,-45.6,2.14,-.015,21.9],[961,-38.9,2.15,-.005,21.9],[949,-33,2.105,-.01,21.79],[984.31,-50.62,2.345,-.016,21.9],[976,-48.13,2.215,-.002,21.8]];
 for(let [i,v] of cameras.entries()){
  await p.evaluate(v=>__pose(v),v);await p.waitForTimeout(320);
  await p.screenshot({path:out+'/view'+i+'.jpg',quality:91})
 }
 await p.waitForFunction(()=>CityDemo.status().rail.trains[0].kmh>1,null,{timeout:18000});
 const departed=await p.evaluate(()=>CityDemo.status().rail.trains[0]);
 console.log('arrived',state,'departure',departed.kmh,'errors',errors);
 fs.writeFileSync(out+'/station.json',JSON.stringify({state,departed,errors,cameras},null,2));
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.kill()});
