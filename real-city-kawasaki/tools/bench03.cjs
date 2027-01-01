// Windows Edge. Frame cadence from unmodified offline instances, no cap override.
const fs=require('node:fs'),{chromium}=require('playwright'),path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const current='work/portable-check/REAL-CITY-0.3-Play.html',out='work/v03';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true});
 const result={browser:b.version(),os:require('node:os').version(),viewport:[1440,900],offline:true,errors:[],versions:[]};
 try{
 for(const f of (process.argv.slice(2).length?process.argv.slice(2):[current])){
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',e=>result.errors.push(e.message));
  p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push(r.url().split('?')[0])});
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,300))});
  const start=Date.now();
  await p.goto(url.pathToFileURL(path.resolve(f)).href);
  await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:60000});
  const test={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex'),file:path.basename(f),readyMs:Date.now()-start,scenes:[]};
  result.versions.push(test);
  Object.assign(test,await p.evaluate(()=>{
   const gl=document.querySelector('#map canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),detail:document.getElementById('enhance').checked,dpr:devicePixelRatio}
  }));
  console.log(test);
  for(let [label,key,duration] of [['deck',2],['passage',10],['yuen','B'],['shuku','I'],['hill','C'],['plaza',1,6500],['drive','J',25800],['repeat','J',25800],...f.includes('0.3-Play')?[['kosugi','武蔵小杉',13500],['kosugiRepeat','武蔵小杉',13500],['housing','菅生',6100]]:[]]){
   await p.evaluate(k=>typeof k==='number'?CityDemo.noborito(k):k.length>1?CityDemo.wide.go(k,2):CityDemo.scene(k),key);
   await p.waitForTimeout(1550);
   const row=await p.evaluate(async ([label,duration])=>{
    const frame=()=>new Promise(ok=>requestAnimationFrame(ok)),a=[],edges=[];
    const point=()=>{let {x,y,dist,driver}=CityDemo.status();return {x,y,dist,driver,cell:[Math.floor(x/64),Math.floor(y/64)].join('/')}};
    let t=await frame(),prev=t,first=point(),last=first,edgeNext=false,high=0;
    const before=CityDemo.fusion?.()?.blocks;
    while(prev-t<duration){
     const tick=await frame(),ms=tick-prev,pos=point();a.push(ms);
     if(edgeNext)edges.at(-1).nextMs=+ms.toFixed(2);
     if(edgeNext=pos.cell!==last.cell)edges.push({cell:pos.cell,atMs:Math.round(tick-t),ms:+ms.toFixed(2)});
     if(a.length%10===1)high=Math.max(high,performance.memory.usedJSHeapSize);
     prev=tick;last=pos
    }
    const g=CityDemo.noboritoInfo(),f=CityDemo.fusion?.();
    a.sort((a,b)=>a-b);
    const dec=n=>+n.toFixed(2),mean=v=>v.reduce((x,y)=>x+y,0)/v.length,q=k=>dec(a[Math.ceil(k*a.length)-1]);
    return {label,wide:f?.district,frames:a.length,durationMs:Math.round(prev-t),fps:dec(1000/mean(a)),low1:dec(1000/mean(a.slice(-Math.ceil(a.length*.01)))),meanMs:dec(mean(a)),p95ms:q(.95),p99ms:q(.99),maxMs:q(1),over50:a.filter(n=>n>50.01).length,edges,heapHighMiB:dec(high/1048576),triangles:g.triangles,calls:g.drawCalls,first,last,added:f?.blocks.built-before?.built||0,evicted:f?.blocks.evictions-before?.evictions||0,geometries:f?.geometries,textures:f?.textures,paintMs:f?.paint}
   },[label,duration||3800]);
   test.scenes.push(row);console.log(label,row.fps,row.low1,row.maxMs,row.over50,row.edges.length);
   fs.writeFileSync(out+(process.argv[2]&&!process.argv[3]?'/baseline.json':'/benchmark.json'),JSON.stringify(result,null,2)+'\n')
  }
  const drive=test.scenes.find(r=>r.label==='drive');
  assert(test.detail&&drive.first.driver&&drive.edges.length&&drive.last.dist>drive.first.dist);
  await p.close()
 }
 assert.deepEqual(result.errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
