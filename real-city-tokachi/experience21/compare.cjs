// Run with the preserved 0.2.0 HTML as second argument after the output directory.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const out=process.argv[2],old=process.argv[3]||'REAL-CITY-TOKACHI-0.2.0.html';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
 for(const [version,file] of [['before',old],['after','REAL-CITY-TOKACHI-0.2.1.html']]){
   const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
   p.on('pageerror',e=>console.error(e.message));
   await p.goto(require('node:url').pathToFileURL(path.resolve(file)).href+'#vehicle=rail',{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   await p.waitForTimeout(1800);
   await p.evaluate(()=>{hideUI(true,false);renderer.setAnimationLoop(null)});
   for(const [key,coords] of [['edge',[174.1,10.49,235.84,175,9.419,237.06]],['station',[164,11.02,228,141,10.2,215]]]){
     await p.evaluate(c=>{pose(...c);dirty=fullRender=true;draw()},coords);
     await p.waitForTimeout(260);
     await p.screenshot({path:path.join(out,version+'-'+key+'.jpg'),quality:97})
   }
   await p.close();console.log(version)
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
