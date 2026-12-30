const fs=require('fs'),url=require('url'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 fs.mkdirSync('preview',{recursive:true});
 const b=await require('playwright').chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1430,height:914},offline:true});
 let net=[],errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(url.pathToFileURL(path.resolve('景観比較.html')).href,{timeout:90000});
 await p.waitForSelector('#stage',{timeout:15000});
 let images=await p.evaluate(async ()=>{
  let cnt=0;for(let i=0;i<chosen.length;i++){
   pos=i;
   for(mode of ['a','d','c']){
    paint();await Promise.all([$ ('new').decode(),$('old').decode()]);
    if($('new').naturalWidth!==1536||$('old').naturalWidth!==1536)throw Error('image size mismatch');cnt+=2
   }
  }
  pos=1;mode='d';paint();return cnt
 });
 assert.equal(images,144);await p.click('#right');assert.equal(await p.locator('#split').inputValue(),'0');
 await p.click('#half');await p.locator('#spot').selectOption('5');await p.click('[data-v="c"]');
 await p.screenshot({path:'preview/controls.jpg',quality:91});
 await p.click('#launch');
 await p.waitForFunction(()=>window.ready,null,{timeout:50000});
 let loc=await p.evaluate(()=>[S.area,S.cab,S.air,stops[S.area][0],document.title]);assert.deepEqual(loc.slice(0,3),[48,true,false]);
 const r={images,loc,errors,net};console.log(r);fs.writeFileSync('gallerytest.json',JSON.stringify(r));assert(!errors.length&&!net.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
