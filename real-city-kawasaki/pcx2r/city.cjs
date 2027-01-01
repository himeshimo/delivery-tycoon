const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const base='http://127.0.0.1:9103/',out='work/pcx2r/tests/'
fs.mkdirSync(out,{recursive:true})
const results={errors:[],runs:[],memory:[]}
const save=()=>fs.writeFileSync(out+'city.json',JSON.stringify(results,null,2))
const fail=e=>{if(results.errors.length<3)console.error(e);results.errors.push(String(e));save()}
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>fail(e.stack));p.on('console',m=>{if(m.type()==='error')fail(m.text())})
 p.on('response',r=>{if(r.status()>=400)fail(r.url())})
 const shot=k=>p.screenshot({path:out+k+'.jpg',quality:92,timeout:60000})
 const key=k=>p.keyboard.press(k)
 const wait=async id=>{await p.waitForFunction(m=>RCViews.state().mode===m&&!RCViews.state().changing,id,{timeout:45000});await sleep(550)}
 const hold=async(k,ms)=>{await p.keyboard.down(k);await sleep(ms);await p.keyboard.up(k)}
 const mem=async()=>{results.memory.push(await p.evaluate(()=>[performance.now(),performance.memory.usedJSHeapSize,RC031.renderer.info.memory.geometries,RC031.renderer.info.memory.textures]));save()}
 const visit=async id=>{
  if(id==='ikuta')await p.evaluate(require('../pcx2/hill.cjs'))
  else if(!await p.evaluate(id=>RCViews.visit(id,'ground'),id))throw Error(id)
  await wait('ground');await sleep(1100)
 }
 // Sample immediately after the final WebGL pass, before the swap chain is cleared.
 await p.route('**/app/main.js*',async route=>{
  const response=await route.fetch({timeout:100000})
  const body=(await response.text()).replace('post.render();rideKit','post.render();window.captureRide?.();rideKit')
  await route.fulfill({response,body})
 })
 const record=async()=>{
  await p.evaluate(async()=>{
   const a=RideKit.audio
   if(!a||!a.sound.ready)throw Error('No ride audio')
   const dest=a.ctx.createMediaStreamDestination()
   a.sound.limiter.connect(dest)
   const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus'})
   const chunks=[],c=document.createElement('canvas'),ctx=c.getContext('2d',{alpha:false})
   c.width=1280;c.height=720
   rec.ondataavailable=e=>chunks.push(e.data)
   const frames=window.framesRide=[]
   const t0=performance.now()
   window.captureRide=()=>{
    const t=performance.now()-t0
    if(frames.length&&t-frames.at(-1).t<62)return
    ctx.drawImage(RC031.renderer.domElement,0,0,c.width,c.height)
    frames.push({t,img:c.toDataURL('image/jpeg',.89).split(',')[1]})
   }
   window.finish=()=>new Promise(ok=>{
    const end=performance.now()-t0;delete window.captureRide
    rec.onstop=async()=>{
     a.sound.limiter.disconnect(dest);dest.stream.getTracks().forEach(t=>t.stop())
     const r=new FileReader()
     r.onload=()=>ok({audio:r.result.split(',')[1],times:frames.map(f=>f.t),end})
     r.readAsDataURL(new Blob(chunks))
    };rec.stop()
   })
   rec.start(500)
  })
 }
 const finish=async name=>{
  const {audio,times,end}=await p.evaluate(()=>window.finish())
  fs.writeFileSync(out+name+'-audio.webm',Buffer.from(audio,'base64'))
  console.log(name,times.length,end,audio.length)
  const folder=out+name+'-frames/'
  fs.mkdirSync(folder,{recursive:true})
  for(let i=0;i<times.length;i+=12){
   const imgs=await p.evaluate(i=>framesRide.slice(i,i+12).map(f=>f.img),i)
   imgs.forEach((data,k)=>fs.writeFileSync(folder+(i+k)+'.jpg',Buffer.from(data,'base64')))
  }
  fs.writeFileSync(folder+'frames.txt',times.map((t,i)=>"file '"+i+".jpg'\nduration "+(((times[i+1]??end)-(i?t:0))/1000).toFixed(5)).join('\n')+"\nfile '"+(times.length-1)+".jpg'\n")
  await p.evaluate(()=>{delete window.framesRide})
  assert.ok(times.length>20&&audio.length>10000)
 }
 try{
  await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:160000})
  await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:240000})
  console.log('loaded')
  await visit('road');await key('5');await wait('driver');await sleep(1500)
  if(!await p.evaluate(()=>RideKit.sound.on))await p.locator('#noise').click()
  await sleep(1200)
  console.log(await p.evaluate(()=>[RideKit.sound.on,RideKit.sound.ctx?.state,!!RideKit.audio]))
  await p.waitForFunction(()=>RideKit.sound.ready&&!!RideKit.audio,null,{timeout:10000})
  await shot('cockpit')
  await p.locator('#ride-menu').click()
  await p.locator('[name=quality]').selectOption('light');await shot('menu')
  await p.locator('[name=quality]').selectOption('standard');await key('Escape')
  await key('3');await wait('ground')
  await mem()
  for(const id of ['viaduct','road','nobSignal','tamaJunction','seki','ikuta']){
   try{await visit(id)}catch(e){if(id!=="ikuta")throw e;fail(e.message);continue}
   if(id==='road'||id==='seki')await p.evaluate(()=>RealCity.night(true))
   if(id==='viaduct'||id==='road')await record()
   await key('5');await wait('driver')
   await p.evaluate(()=>{
    const {walker:w,terrain,overpasses,world,THREE:T,camera}=RC031
    const r=RideKit,d=r.drive,b=w.scooter,tyres=['WheelF','WheelR'].map(k=>b.bike.axles[k].node.children.find(o=>o.name.startsWith('RadialTyre')))
    const vec=new T.Vector3(),mt=new T.Matrix4()
    const log=window.samples=[]
    window.track=true
    function tick(){
     if(!window.track)return
     const errors=tyres.map(mesh=>{
      const attr=mesh.geometry.attributes.position
      mt.copy(world.matrixWorld).invert().multiply(mesh.matrixWorld)
      let best=1e6,x,z,y
      for(let i=0;i<attr.count;i++){
       vec.fromBufferAttribute(attr,i).applyMatrix4(mt)
       const h=vec.y-(vec.x-w.at.x)*Math.sin(w.face)*Math.tan(b.contact.grade)-(vec.z-w.at.z)*Math.cos(w.face)*Math.tan(b.contact.grade)
       if(h<best){best=h;x=vec.x;z=vec.z;y=vec.y}
      }
      const g=terrain.roadAt(x,z),deck=overpasses.height(19,x,z)
      const h=deck!=null&&Math.abs(deck-w.at.y)<.3?deck:g
      return Number.isFinite(h)?(y-h)*1000:null
     })
     const dial=b.bike.K.dial.userData.readout
     log.push({t:performance.now(),x:w.at.x,z:w.at.z,kph:d.speed*3.6,rpm:d.rpm,dial:dial.speed,clock:dial.clock,errors,
      beam:dial.blue,signal:dial.left||dial.right,grade:b.contact.grade,frames:r.mirrors.frames,brake:w.braking,traffic:r.audio?.cars.level.value})
     requestAnimationFrame(tick)
    }
    tick()
   })
   if(id==='viaduct'||id==='road'){
    await key('z');await sleep(1050);await key('x')
    await key('l');await hold('b',180);await sleep(350)
   }
   await p.keyboard.down('w')
   if(id==='viaduct')await p.keyboard.down('Shift')
   await sleep(id==='viaduct'?5000:2000)
   await shot(id+'-moving')
   if(id==='viaduct'){await sleep(4800);await p.keyboard.up('Shift')}
   await p.keyboard.up('w');await sleep(800);await hold('Space',2450)
   await sleep(500)
   const s=await p.evaluate(()=>{window.track=false;return samples})
   const summary={id,frames:s.length,dist:Math.hypot(s.at(-1).x-s[0].x,s.at(-1).z-s[0].z),
    moving:s.filter(x=>x.kph>1).length,peak:Math.max(...s.map(x=>x.kph)),contact:[0,1].map(i=>Math.max(...s.map(x=>Math.abs(x.errors[i])))),
    missing:s.filter(x=>x.errors.includes(null)).length,maxGrade:Math.max(...s.map(x=>Math.abs(x.grade))),
    dialErrors:s.filter(x=>Math.round(Math.abs(x.kph))!==x.dial).length,
    traffic:s.some(x=>x.traffic>0),beam:s.some(x=>x.beam),blink:s.some(x=>x.signal),mirrors:s.at(-1).frames-s[0].frames,address:await p.evaluate(()=>RCViews.state().address)}
   results.runs.push(summary);fs.writeFileSync(out+id+'.json',JSON.stringify(s));save();console.log(JSON.stringify(summary))
   await key('4');await wait('follow')
   const n=await p.evaluate(()=>RideKit.mirrors.frames);await sleep(680)
   assert.equal(await p.evaluate(()=>RideKit.mirrors.frames),n)
   await key('3');await wait('ground')
   if(id==='viaduct'||id==='road')await finish(id)
   await p.evaluate(()=>RealCity.night(false));await mem()
  }
  const stability=results.stability=[]
  const session=await p.context().newCDPSession(p),pauses=[]
  session.on('Tracing.dataCollected',({value})=>{
   for(const e of value)if(e.ph==='X'&&e.dur>1000&&/GC|Scavenge|MarkCompact/.test(e.name))pauses.push({name:e.name,duration:e.dur/1000,time:e.ts/1000,tid:e.tid})
  })
  await session.send('Tracing.start',{categories:'v8,disabled-by-default-v8.gc',transferMode:'ReportEvents'})
  results.offset=await p.evaluate(()=>performance.now())
  const metric=async()=>{const m=await session.send('Performance.getMetrics');return m.metrics.find(m=>m.name==='Timestamp').value*1000}
  await session.send('Performance.enable')
  results.traceZero=(await metric())-results.offset
  // Capture unrecorded frame intervals separately. Actual route includes traffic.
  await p.evaluate(()=>{
    window.gaps=[];window.slowFrames=[]
    let last
    function tick(t){if(last&&window.inRun){gaps.push(t-last);if(t-last>100)slowFrames.push([last,t])}last=t;requestAnimationFrame(tick)}
    requestAnimationFrame(tick)
  })
  results.beforeKm=await p.evaluate(()=>RideKit.drive.km)
  const t0=Date.now()
  for(let i=0;i<12;i++){
   await visit('viaduct');await key('5');await wait('driver')
   await p.evaluate(i=>{RealCity.night(i%4>=2);window.inRun=true;gaps.length=0},i)
   await p.keyboard.down('Shift');await hold('w',12800);await p.keyboard.up('Shift')
   await hold('Space',1850)
   const frame=await p.evaluate(()=>{
    window.inRun=false;const d=gaps.sort((a,b)=>b-a),avg=q=>1000*q.length/q.reduce((s,x)=>s+x,0)
    return {frames:d.length,fps:avg(d),low:avg(d.slice(0,Math.ceil(d.length*.01))),max:d[0],stops:d.filter(v=>v>100).length,at:RCViews.state(),km:RideKit.drive.km,heap:performance.memory.usedJSHeapSize,
      textures:RC031.renderer.info.memory.textures,geometries:RC031.renderer.info.memory.geometries}})
   stability.push({night:i%4>=2,seconds:(Date.now()-t0)/1000,...frame});save()
   await key('3');await wait('ground')
  }
  const complete=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve))
  await session.send('Tracing.end');await complete
  results.slowFrames=await p.evaluate(()=>slowFrames)
  results.trace=pauses.length
  fs.writeFileSync(out+'gc.json',JSON.stringify(pauses))
  results.done=true;save()
 }catch(e){process.exitCode=1;fail(e.stack);await shot('failure')}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
