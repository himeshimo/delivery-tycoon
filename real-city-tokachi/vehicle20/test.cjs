const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const dir=process.argv[2]||'../../t020/qa';fs.mkdirSync(dir,{recursive:true});
const url=require('url').pathToFileURL(path.resolve('REAL-CITY-TOKACHI-0.2.1.html')).href;
let browser,page;const log=(...args)=>console.log(...args),errors=[];
const wait=ms=>page.waitForTimeout(ms), ev=(f,a)=>page.evaluate(f,a),press=key=>page.keyboard.press(key);
async function open(hash=''){
 if(!browser)browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--enable-precise-memory-info','--disable-background-timer-throttling']});
 page=await browser.newPage({viewport:{width:1366,height:768},offline:true});
 page.on('pageerror',e=>{if(errors.length<4)log(e.stack?.slice(0,460)||e.message);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error'&&errors.length<4)log(m.text().slice(0,260))});
 await page.goto(url+hash,{timeout:120000});
 await page.waitForFunction(()=>window.ready,null,{timeout:120000});
 await wait(600)
}
const shot=async(name,ui=false)=>{
 if(!ui)await ev(()=>hideUI(true,false));
 await wait(120);
 await page.screenshot({path:path.join(dir,name+'.jpg'),quality:92,timeout:20000});
 if(!ui)await ev(()=>hideUI(false))
};
const save=(name,obj)=>fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(obj,null,2));
const visit=async(id,ms=1080)=>{await ev(k=>V20.visit(k),id);await wait(ms)};
function run(task){task().then(()=>{if(errors.length)throw new Error(errors.length+' errors')}).catch(e=>{console.error(String(e.stack).slice(0,660));process.exitCode=1}).finally(()=>browser?.close())}
module.exports={run,open,visit,shot,save,wait,ev,press,get page(){return page},dir,errors}
