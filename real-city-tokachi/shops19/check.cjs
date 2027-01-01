// node shops19/check.cjs input.html targetDirectory [shopId...]
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),sharp=require("sharp");
const views=require("./views.json"), [html,out,...selection]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({channel:"msedge",headless:true,args:["--disable-background-timer-throttling"]});
 try{
 const page=await b.newPage({viewport:{width:1360,height:768},offline:true});
 const errors=[];
 page.on("pageerror",e=>{console.error(e.stack);errors.push(e)});
 await page.goto(require("node:url").pathToFileURL(path.resolve(html)).href,{timeout:120000});
 await page.waitForFunction(()=>window.ready,null,{timeout:60000});
 const rows=views.filter(v=>!selection.length||selection.includes(String(v.id)));
 let audit=[],parts=[];
 fs.mkdirSync(out,{recursive:true});
 for(let [idx,v] of rows.entries()){
  let stat=await page.evaluate(camera=>{
   Object.assign(S,{air:false,drive:false,cab:false,run:false});pose(...camera);
   hideUI(true,false);refresh(true);fullRender=true;draw();
   return {triangles:renderer.info.render.triangles,labels:signs.size,heap:Math.round(performance.memory.usedJSHeapSize/1048576)}
  },v.camera);
  let jpg=await page.screenshot({type:"jpeg",quality:93,path:path.join(out,v.id+".jpg")});
  parts.push({input:await sharp(jpg).resize(480,270).jpeg().toBuffer(),left:idx%3*480,top:Math.floor(idx/3)*270});
  audit.push({id:v.id,...stat});
 }
 if(errors.length)throw errors[0];
 await sharp({create:{width:1440,height:270*Math.ceil(rows.length/3),channels:3,background:"#202429"}}).composite(parts).jpeg({quality:92}).toFile(path.join(out,"index.jpg"));
 fs.writeFileSync(path.join(out,"audit.json"),JSON.stringify(audit,null,2)+"\n");
 console.log(audit)
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
