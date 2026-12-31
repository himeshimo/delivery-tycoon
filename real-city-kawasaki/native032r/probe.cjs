// Separate from the clean 360-frame run. Sampling and extra timings are diagnostic only.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const port=+process.argv[2],tag=process.argv[3],dir=path.resolve(__dirname,'../work/native032r/tests')
fs.mkdirSync(dir,{recursive:true})
const base='http://127.0.0.1:'+port+'/'
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1600,height:900}}),errors=[]
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Performance.enable')
 await cdp.send('Profiler.enable')
 await cdp.send('Profiler.setSamplingInterval',{interval:1500})
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async route=>{
   const url=route.request().url()
   if(!url.startsWith(base))return route.abort()
   if(new URL(url).pathname!=='/app/main.js')return route.continue()
   const response=await route.fetch(),source=await response.text(),start='const rcAvatar = walker.load'
   assert(source.includes(start))
   const add='window.probe({city,land,suburbs,shops,forest,overpasses,terrain,town,walker,streetcars,light,post,renderer,grass,rides,others,people,THREE});\n'
   return route.fulfill({response,body:source.replace(start,add+start)})
 })
 await p.addInitScript(()=>{
   const now=()=>performance.now(),spans=window.spans=[],long=window.long=[]
   new PerformanceObserver(l=>{for(const e of l.getEntries())long.push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})
   window.probe=ob=>{
     function add(obj,key,label,threshold=3){
       if(typeof obj?.[key]!=='function')return
       const f=obj[key]
       obj[key]=function(...args){
         const start=now()
         try{return f.apply(this,args)}
         finally{const end=now();if(end-start>=threshold)spans.push({start,end,name:label+'.'+key})}
       }
     }
     for(const [label,obj] of Object.entries(ob)){
       for(const k of ['update','settle','extend','yield','load','render','refresh','initTexture','install','setTrain'])add(obj,k,label)
     }
     for(const ride of ob.rides)for(const k of Object.getOwnPropertyNames(Object.getPrototypeOf(ride)))if(k!=='constructor')add(ride,k,'ride')
     const gl=ob.renderer.getContext()
     for(const k of ['bufferData','bufferSubData','texImage2D','texSubImage2D','compileShader','linkProgram','getProgramParameter','drawElementsInstanced','drawElements'])add(gl,k,'gl',5)
     add(ob.THREE.BufferGeometry.prototype,'dispose','geometry')
     const root=ob.renderer.shadowMap
     add(root,'render','shadow')
   }
 })
 await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:180000})
 await p.waitForFunction(()=>window.spans.length>0||window.RC031||document.querySelector('#loading.error'),null,{timeout:210000})
 await cdp.send('Profiler.start')
 await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading.error'),null,{timeout:250000})
 console.log('sampling',tag)
 const data=await p.evaluate(async()=>{
    const r=RC031,w=r.walker,yaw=w.yaw,tick=()=>new Promise(done=>requestAnimationFrame(done))
    const stamps=[],ready=performance.now()
    for(let i=0;i<272;i++){
      if(i>50)w.yaw=yaw+.48*Math.sin(2*Math.PI*(i-51)/360)
      stamps.push(await tick())
    }
    return {stamps,ready,spans,long,grade:r.current().grade,stats:r.renderer.info.memory,prepared:r.renderer.rcPreparation}
 })
 const {profile}=await cdp.send('Profiler.stop')
 const metrics=await cdp.send('Performance.getMetrics')
 const origin=metrics.metrics.find(m=>m.name==='NavigationStart').value*1e6
 const funcs=new Map(profile.nodes.map(n=>[n.id,n.callFrame]))
 const frames=[],counts=new Map()
 let t=profile.startTime
 profile.samples.forEach((id,i)=>{
   t+=profile.timeDeltas[i]
   const cf=funcs.get(id)
   frames.push([(t-origin)/1000,cf.functionName+'@'+cf.url.split('/').pop().split('?')[0].slice(0,40)+':'+(cf.lineNumber+1)])
 })
 const {frameTrial,traceSummary}=await import('../engine-prep/performance.mjs')
 const trial=frameTrial(data.stamps.length-1)
 for(const ts of data.stamps)trial.tick(ts)
 data.worst=trial.finish()
 const overlap=traceSummary({begin:0,ready:data.ready,spans:data.spans},data.worst)
 const top=a=>Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,12)
 data.hitches=data.stamps.slice(1).map((end,i)=>{
   const start=data.stamps[i],ms=end-start
   if(ms<70)return
   const fns={},tasks={}
   for(const [ms,key] of frames)if(ms>=start&&ms<end)fns[key]=(fns[key]||0)+1
   for(const s of data.spans)if(s.start<end&&s.end>start)tasks[s.name]=(tasks[s.name]||0)+Math.round(Math.min(s.end,end)-Math.max(s.start,start))
   return {frame:i+1,start,ms,top:top(fns),tasks:top(tasks)}
 }).filter(Boolean).sort((a,b)=>b.ms-a.ms)
 data.longest=top(Object.fromEntries(overlap.tasks.filter(a=>a.worstOverlapMs>0).map(a=>[a.name,a.worstOverlapMs])))
 data.errors=errors
 fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify(data))
 fs.writeFileSync(path.join(dir,tag+'-cpu.json'),JSON.stringify({profile,origin}))
 console.log('ready',data.ready,data.worst,JSON.stringify(data.hitches.slice(0,4)).slice(0,1680),errors)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,750));process.exitCode=1})
