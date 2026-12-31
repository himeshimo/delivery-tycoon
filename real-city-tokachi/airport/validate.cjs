// Run from the module root with OUT pointing to an assembled HTML.
const {chromium}=require('playwright'), path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1160,height:650},offline:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(require('node:url').pathToFileURL(path.resolve(process.env.OUT||'test.html')).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{timeout:60000});
  const data=await page.evaluate(()=>{
   const g=new Batch();airport(g);
   const geo=g.finish().children.find(m=>m.geometry?.attributes.level12).geometry;
   const p=geo.attributes.position.array,level=geo.attributes.level12.array;
   const a=Math.atan2(2448,922.5),c=Math.cos(a),s=Math.sin(a);
   function count(x,y,z,w,h,d){
    let n=0;
    for(let i=0;i<p.length;i+=3){
     const X=p[i]-1024,Z=p[i+2]-20860;
     if(Math.abs(X*c+Z*s-x)<w&&Math.abs(level[i/3]-y)<h&&Math.abs(Z*c-X*s-z)<d)n++;
    }
    return n;
   }
   return {finite:p.every(Number.isFinite)&&level.every(Number.isFinite),faces:geo.index.count/3,roof:count(-53,7.8,56,31,.21,21),
    clerestory:count(10.7,13.7,-35,18,2.5,.9),laneObstructions:count(-26,2,18.2,74,1.62,1.47),
    skybridges:[-32,42].map(u=>count(u,6.3,-44,3,2.65,10))};
  });
  console.log(JSON.stringify(data));assert(data.finite&&data.roof>100&&data.clerestory>50&&data.skybridges.every(n=>n>20));
  assert.equal(data.laneObstructions,0);
  for(const [i,air] of [[0,false],[1,false],[1,true],[0,true],[2,false]]){
   await page.evaluate(({i,air})=>{
    const stop=i===2?stops[4]:window.airportStops13()[i];
    const id=stops.findIndex(s=>s[0]===stop[0]);
    if(id<0)throw new Error('Airport viewpoint missing');
    jump(id,air);draw();
   },{i,air});
   if(process.env.PREVIEW)await page.locator('#world').screenshot({path:path.join(process.env.PREVIEW,'airport'+i+(air?'a':'g')+'.jpg'),quality:92});
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
