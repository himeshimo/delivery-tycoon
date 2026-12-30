// Compare the same idle views on an offline Windows Edge instance. No framerate cap override.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const results={version:b.version(),resolution:[1440,900],records:[],errors:[]};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',e=>results.errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')results.errors.push(m.text().slice(0,256))});
  for(const [version,name] of [['Layout 3',process.argv[2]],['Detail 1','work/portable-check/REAL-CITY-0.2.3-Detail1-Play.html']]){
   const start=Date.now();
   await p.goto(url.pathToFileURL(path.resolve(name)).href+'#exit');
   await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:55000});
   const boot=Date.now()-start;
   for(const id of [4,10,11]){
    await p.evaluate(n=>CityDemo.noborito(n),id);
    await p.waitForTimeout(1550);
    const data=await p.evaluate(async()=>{
     const a=[],now=()=>new Promise(ok=>requestAnimationFrame(ok));
     let t=await now(),last=t;
     while(last-t<3500){const t1=await now();a.push(t1-last);last=t1}
     a.sort((a,b)=>a-b);
     const g=CityDemo.noboritoInfo(),gl=document.querySelector('#map canvas,canvas#map')?.getContext('webgl2');
     const ext=gl?.getExtension('WEBGL_debug_renderer_info');
     return {scene:g.nob,fps:+(a.length*1000/(last-t)).toFixed(1),p95ms:+a[Math.floor(.95*a.length)].toFixed(2),frames:a.length,triangles:g.triangles,calls:g.drawCalls,heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}
    });
    assert.equal(id,data.scene);
    results.records.push({version,boot,...data});console.log(version,id,boot,data.fps,data.p95ms,data.heapMiB)
   }
  }
  assert.deepEqual(results.errors,[]);
  fs.writeFileSync('evidence/detail/rate.json',JSON.stringify(results,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
