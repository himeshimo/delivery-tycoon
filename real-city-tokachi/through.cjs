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
   const carHits=[],sample=new T.Vector3(),inv=new T.Matrix4();
   let spans=0,before=0,maxstep=0,renders=0,missing=[],sectors=[],minFaces=999999,mem=0;
   while(S.run&&spans<2400){
    window.stepTick(90*(spans+1));spans++;let id=key(S.x,S.z);
    if(!active.has(id)&&!Array.from(active.keys()).some(k=>abs(k-id)<2||abs(abs(k-id)-2000)<2))missing.push([S.s,S.x,S.z]);
    // Inspect all nearby instanced vehicles along the travelled interval.
    const here=S.s;
    const cars=[];
    scene.traverseVisible(o=>{
     if(o.userData.cars13)for(const car of o.userData.cars13)
      if(hypot(car.x-S.x,car.z-S.z)<32)cars.push(car)
    });
    if(cars.length)for(let step=before;step<=here;step+=.5){
     S.s=step;setTourPose();
     for(const car of cars){
      if(hypot(car.x-S.x,car.z-S.z)>4)continue;
      const [w,,d]=fleet13.kinds[car.kind].size;
      sample.set(S.x,ground(S.x,S.z),S.z).applyMatrix4(inv.copy(car.transform).invert());
      if(abs(sample.x)<w/2&&abs(sample.z)<d/2)carHits.push([S.s,car.x,car.z])
     }
    }
    S.s=here;setTourPose();
    if(S.s<before)throw Error('backwards');
    maxstep=max(maxstep,S.s-before);before=S.s;
    renders=renderer.info.render.frame;
    minFaces=min(minFaces,renderer.info.render.triangles);mem=max(mem,renderer.info.memory.geometries);
    let st=travelName();if(st!==sectors.at(-1))sectors.push(st);
    if(spans%90===0)await new Promise(k=>setTimeout(k,5));
   }
   return {low,carHits,cab:S.cab,metres:S.s,running:S.run,spans,maxstep,renders,missing,sectors,minFaces,peakGeometries:mem,contextLost:renderer.getContext().isContextLost()}
 },lite);
 result.errors=errors;console.log(JSON.stringify(result).slice(0,1000));
 fs.writeFileSync(path.join(__dirname,lite?'through-lite.json':'through.json'),JSON.stringify(result,null,2));
 if(result.carHits.length||errors.length||result.missing.length||result.running||result.contextLost||Math.abs(result.metres-24772.16)>.01)throw Error("Incomplete route or obstruction");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
