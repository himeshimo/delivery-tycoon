const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:900,height:560},offline:true});let errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{let fn;window.requestAnimationFrame=f=>{fn=f;return 1};window.stepTick=t=>fn(t)});
 await p.goto(require('url').pathToFileURL(path.join(__dirname,process.env.OUT||'test.html')).href);
 await p.waitForFunction(()=>window.ready,null,{polling:50,timeout:45000});
 const lite=!!process.env.LITE;
 const result=await p.evaluate(async lite=>{
   if(lite){$('help').click();$('quality').click()}
   mode12(true);
   $('go').click();$('rate').click();$('rate').click();
   if(S.rate!==16||!S.run)throw Error('start');
   let spans=0,before=0,maxstep=0,renders=0,missing=[],sectors=[],minFaces=999999,mem=0;
   while(S.run&&spans<2400){
    window.stepTick(90*(spans+1));spans++;let id=key(S.x,S.z);
    if(!active.has(id)&&!Array.from(active.keys()).some(k=>abs(k-id)<2||abs(abs(k-id)-2000)<2))missing.push([S.s,S.x,S.z]);
    if(S.s<before)throw Error('backwards');
    maxstep=max(maxstep,S.s-before);before=S.s;
    renders=renderer.info.render.frame;
    minFaces=min(minFaces,renderer.info.render.triangles);mem=max(mem,renderer.info.memory.geometries);
    let st=travelName();if(st!==sectors.at(-1))sectors.push(st);
    if(spans%90===0)await new Promise(k=>setTimeout(k,5));
   }
   return {low,cab:S.cab,metres:S.s,running:S.run,spans,maxstep,renders,missing,sectors,minFaces,peakGeometries:mem,contextLost:renderer.getContext().isContextLost()}
 },lite);
 result.errors=errors;console.log(JSON.stringify(result).slice(0,1000));
 fs.writeFileSync(path.join(__dirname,lite?'through-lite.json':'through.json'),JSON.stringify(result,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
