const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
try{
 let page=await b.newPage({viewport:{width:+process.env.W||1152,height:+process.env.H||684},offline:true});
 page.on('pageerror',e=>console.error(e.stack));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,2000))});
 let t=Date.now();
 page.setDefaultTimeout(10000);await page.goto(require('url').pathToFileURL(path.join(__dirname,process.env.OUT||'test.html')).href,{timeout:90000});
 await page.waitForFunction(()=>window.ready,null,{polling:50,timeout:45000});
 console.log('boot',Date.now()-t,await page.evaluate(()=>[window.ready,renderer.info.render.triangles,signs.size,active.size,document.querySelector('#world').getContext('webgl2').getParameter(37446)]));
 let shots=process.argv.slice(2);
 for(let id of shots){
  t=Date.now();
  let result=await page.evaluate(id=>{
    S.cab=id.endsWith('c');if(id==='ui'){}else{
    if(typeof hideUI==='function')hideUI(true,false);
    if(id.startsWith('t')){beginTour(+id.slice(1),false)}else jump(parseInt(id),id.endsWith('a'));
    fullRender=true;draw();if(typeof hud==='function')hud(true)}
    return [renderer.info.render.triangles,signs.size,active.size,S.x,S.z];
  },id);
  await page.screenshot({path:path.join(__dirname,'preview/'+(process.env.PRE||'')+id+'.jpg'),quality:94,timeout:90000});
  console.log(id,Date.now()-t,result)
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
