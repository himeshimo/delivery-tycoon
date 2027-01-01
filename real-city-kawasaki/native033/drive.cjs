// Usage: node native033/drive.cjs PORT LABEL RUNS [--video] [--distance=160]
// A single real browser context per call. No camera interpolation, time scaling,
// scene culling overrides or traffic resets. The only input on each leg is W.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {test}=require('../native031/test.cjs')
const [,,portArg,label,countArg,...flags]=process.argv
const port=Number(portArg), count=Number(countArg), video=flags.includes('--video')
const distance=Number(flags.find(s=>s.startsWith('--distance='))?.split('=')[1]??160)
assert(/^[a-z0-9_-]+$/i.test(label)&&Number.isInteger(port)&&port>0&&port<65536)
assert(Number.isInteger(count)&&count>0&&distance>=60&&distance<=175&&(!video||count===1))
const out=path.resolve(__dirname,'../work/native033/tests')
fs.mkdirSync(out,{recursive:true})
const file=path.join(out,label+'.json')
const spots=require('../native031/spots.json')
const start=spots.road.slice()
// Native lane axis: the centreline is 1.2 m left of the old start and drifts
// to -0.1 m by the second junction. Stay in the left-hand lane at both.
start[3]+=3.1*Math.cos(start[5])
start[4]-=3.1*Math.sin(start[5])
start[5]-=.009

async function prepare(pose) {
 const r=RC031,w=r.walker,tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 if(w.riding)RCViews.set('ground')
 await standAt(r,pose)
 if(!await RCViews.set('driver')||!w.riding)throw Error('Driver camera unavailable')
 w.pitch=.115
 for(let i=0;i<50;i++)await tick()
 while(RCViews.state().changing)await tick()
 const state=RCViews.state(),g=r.renderer.getContext()
 if(!state.riding||state.mode!=='driver'||r.current().grade!==0||!r.post.shading)throw Error('Detail, shadows and driver required')
 return {start:w.at.toArray(),heading:w.face,pitch:w.pitch,fov:r.camera.fov,address:state.address,
   shadows:r.post.shading,grade:r.current().grade,size:[g.drawingBufferWidth,g.drawingBufferHeight],
   gpu:g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
}

async function drive({distance,video}){
 const r=RC031,w=r.walker,tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const orig=w.at.clone(),fx=Math.sin(w.face),fz=Math.cos(w.face),position=()=>fx*(w.at.x-orig.x)+fz*(w.at.z-orig.z)
 const memory=r.renderer.info.memory
 const stages=['town','land','city','forest','shops','streetcars','walker','post']
 const sums=new Float64Array(stages.length),undo=[]
 const marks=['ms','clock','m','y','pace','chunks','tiles','geometries','textures','programs','heapMiB','cars',...stages]
 const cap=11000,stride=marks.length,rows=new Float64Array(cap*stride)
 const tasks=[]
 const watch=!video&&new PerformanceObserver(list=>{for(const {startTime,duration} of list.getEntries())tasks.push([startTime,duration])})
 const snapshot=(i,ms)=>{
   const a=stride*i
   rows[a]=ms;rows[a+1]=performance.now();rows[a+2]=position();rows[a+3]=w.at.y;rows[a+4]=w.pace
   rows[a+5]=r.town.chunks.size;rows[a+6]=r.land.tiles.size;rows[a+7]=memory.geometries;rows[a+8]=memory.textures
   rows[a+9]=r.renderer.info.programs.length;rows[a+10]=(performance.memory?.usedJSHeapSize||0)/1048576
   rows[a+11]=r.streetcars.cars.length
   rows.set(sums,a+12);sums.fill(0)
 }
 let n=0,side=0,worstY=0,air=0,stall=0
 try{
   if(!video){
    watch.observe({type:'longtask'})
    stages.forEach((name,k)=>{
     const obj=r[name],key=name==='post'?'render':'update',fn=obj[key]
     const own=Object.hasOwn(obj,key)
     if(typeof fn!=='function')throw Error('Unavailable stage '+name)
     obj[key]=function(...args){
       const a=performance.now(),v=fn.apply(this,args)
       sums[k]+=performance.now()-a
       return v
     }
     undo.push(()=>{if(own)obj[key]=fn;else delete obj[key]})
    })
   }
   const t0=await tick()
   let then=t0,lastY=w.at.y
   snapshot(0,0)
   w.key('KeyW',true)
   do{
     const now=await tick()
     if(n>=cap-1||now-t0>65000)throw Error('Incomplete route at '+position().toFixed(2)+' m')
     snapshot(++n,now-then)
     side=Math.max(side,Math.abs(fz*(w.at.x-orig.x)-fx*(w.at.z-orig.z)))
     worstY=Math.max(worstY,Math.abs(w.at.y-lastY))
     if(!w.grounded)air++
     if(now-t0>2000&&w.pace<.1)stall++
     lastY=w.at.y;then=now
   }while(position()<distance)
 }finally{
   w.key('KeyW',false)
   w.key('Space',true)
   for(const restore of undo)restore()
   if(watch){for(const {startTime,duration} of watch.takeRecords())tasks.push([startTime,duration]);watch.disconnect()}
 }
 const state=RCViews.state()
 const result={finish:w.at.toArray(),observedM:position(),mode:state.mode,riding:state.riding,address:state.address,side,worstY,air,stall}
 const intervals=[],spikes=[],worst=[],sample=[]
 const row=i=>Object.fromEntries(marks.map((k,j)=>[k,+rows[i*stride+j].toFixed(3)]))
 for(let i=1;i<=n;i++){
   const dt=rows[i*stride]
   intervals.push(dt)
   if(dt>100)spikes.push(i)
   if(i%60===0&&i<n)sample.push(row(i))
 }
 const idx=intervals.indexOf(Math.max(...intervals))+1
 const near=new Set()
 for(const i of new Set([...spikes,idx]))for(let j=Math.max(0,i-2);j<=Math.min(n,i+2);j++)near.add(j)
 for(const i of [...near].sort((a,b)=>a-b))worst.push({i,...row(i)})
 const totals={}
 for(const [k,name] of stages.entries()){
   let max=0,total=0
   for(let i=1;i<=n;i++){const ms=rows[i*stride+12+k];max=Math.max(max,ms);total+=ms}
   totals[name]={max,mean:total/n}
 }
 return {...result,intervals,spikes,idx,worst,tasks,sample,first:row(0),last:row(n),totals}
}

function recorder(cdp) {
 const frames=path.join(out,label+'-frames'),times=[]
 fs.mkdirSync(frames,{recursive:true})
 cdp.on('Page.screencastFrame',e=>{
   cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   const time=e.metadata.timestamp??Date.now()/1000
   if(times.length&&time-times.at(-1)<.025)return
   fs.writeFileSync(path.join(frames,times.length+'.jpg'),Buffer.from(e.data,'base64'))
   times.push(time)
 })
 return {
   start:()=>cdp.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:1600,maxHeight:900,everyNthFrame:1}),
   async stop(){
     await cdp.send('Page.stopScreencast')
     assert(times.length>=20)
     const list=times.map((t,i)=>"file '"+i+".jpg'\nduration "+((times[i+1]??t+.15)-t).toFixed(6)).join('\n')
     fs.writeFileSync(path.join(frames,'frames.txt'),list+"\nfile '"+(times.length-1)+".jpg'\n")
     return {frames:times.length,seconds:times.at(-1)-times[0]}
   },
   encode(){
     execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','concat','-safe','1','-i','frames.txt','-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2,fps=30','-an','-c:v','libx264','-preset','veryfast','-threads','3','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',path.join(out,label+'.mp4')],{cwd:frames,windowsHide:true})
   }
 }
}
let movie
test(port,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})
 const report={readyMs:Date.now()-run.time,title:await p.title(),browser:run.browser,distance,start,video,runs:[],errors:run.errors}
 const save=()=>fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n')
 const {summarize}=await import('../engine-prep/performance.mjs')
 await p.addScriptTag({path:path.resolve(__dirname,'../native031/position.js')})
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.filter(o=>['TaskDuration','ScriptDuration','Timestamp','JSHeapUsedSize'].includes(o.name)).map(o=>[o.name,o.value]))
 if(video)movie=recorder(cdp)
 for(let i=0;i<count;i++){
   await p.evaluate(()=>RC031.walker.key('Space',false))
   const setup=await p.evaluate(prepare,start)
   if(i)assert.deepEqual(setup,report.runs[0].setup)
   if(movie)await movie.start()
   const before=await metrics()
   const row=await p.evaluate(drive,{distance,video})
   const after=await metrics()
   if(movie){await p.waitForTimeout(750);report.movie=await movie.stop()}
   if(!movie)row.stats=summarize(row.intervals)
   row.setup=setup
   row.monitor={before,after,mainBusyPct:100*(after.TaskDuration-before.TaskDuration)/(after.Timestamp-before.Timestamp)}
   report.runs.push(row)
   report.requests=run.requests.size
   report.errors.push(...await p.evaluate(()=>window.rcErrors))
   save()
   console.log(label,i+1,row.observedM,row.side,row.air,row.stats||report.movie,row.monitor.mainBusyPct,after.JSHeapUsedSize/1048576)
   assert(row.mode==='driver'&&row.riding&&row.observedM>=distance&&row.observedM<distance+2&&row.side<.4)
   assert.deepEqual(report.errors,[])
 }
},{width:1600,height:900},'?playtest=1').then(()=>movie?.encode()).catch(e=>{console.error(e.stack);process.exitCode=1})
