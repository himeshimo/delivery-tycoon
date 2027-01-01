const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:9105/',mode=process.argv[3]||'performance',out='work/durvan1/'+mode+'/'
fs.mkdirSync(out,{recursive:true})
const results={errors:[],runs:[],memory:[]}
const save=()=>fs.writeFileSync(out+'city.json',JSON.stringify(results,null,2))
const fail=e=>{if(results.errors.length<3)console.error(e);results.errors.push(String(e));save()}
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>fail(e.stack));p.on('console',m=>{if(m.type()==='error')fail(m.text())})
 p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes("ABORTED"))console.log("Failed",r.url().slice(-100))});p.on('response',r=>{if(r.status()>=400)fail(r.url())})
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
 try{
  const start=Date.now()
  await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:150000})
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||window.__error,null,{timeout:180000})
  results.boot=Date.now()-start
  console.log('loaded',results.boot,await p.title())
  await visit('road');await key('5');await wait('driver');await sleep(1500)
  if(!await p.evaluate(()=>RideKit.sound.on))await p.locator('#noise').click()
  await sleep(900)
  const probe=()=>p.evaluate(()=>{
    const {walker:w,renderer:r}=RC031, car=w.scooter, d=car.drive
    return {id:car.id,gear:d.gear,x:w.at.x,z:w.at.z,pose:car.contact,speed:d.speed,
      audio:RideKit.sound.on,frames:RideKit.mirrors.slots.map(m=>m.frames),batch:car.bike.batch,
      nav:car.cockpit?.controls.nav.userData.display,dial:car.bike.K.dial.userData.readout,
      calls:r.info.render.calls,device:r.getContext().getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
  })
  results.cockpit=await probe();console.log(JSON.stringify(results.cockpit).slice(0,1100));save()
  await shot('cockpit')
  const ground=async()=>{
    if(await p.evaluate(()=>RCViews.state().mode!=='ground')){await key('3');await wait('ground')}
  }
  async function choose(id,quality){
    await p.locator('#ride-menu').click()
    await p.locator('[name=vehicle]').selectOption(id)
    await p.waitForFunction(id=>!document.querySelector('[name=vehicle]').disabled&&RideKit.drive.spec.code===id||id==='pcx'&&!RideKit.drive.gear,id,{timeout:30000})
    await p.locator('[name=quality]').selectOption(quality)
    await key('Escape')
  }
  const result=async(id,ms=6200,limited=true)=>{
    const one=await p.evaluate(async ({id,ms,limited})=>{
      const w=RC031.walker,b=w.scooter,d=b.drive
      const {mirrors:m}=RideKit,c=b.contact
      const start=w.at.clone(),frames0=m.frames,keys=w.keys
      let last=performance.now(),t0=last,invalid=0,dialMismatch=0,maxV=0,grade=0
      const ts=[]
      keys.add('KeyW')
      if(limited)keys.add('ShiftLeft')
      await new Promise(ok=>{
        function frame(t){
          const now=performance.now()
          ts.push(now-last);last=now
          if(!c.valid)invalid++
          if(Math.round(Math.abs(d.speed)*3.6)!==b.bike.K.dial.userData.readout.speed)dialMismatch++
          maxV=Math.max(maxV,Math.abs(d.speed)*3.6);grade=Math.max(grade,Math.abs(c.grade))
          if(last-t0<ms)requestAnimationFrame(frame);else ok()
        }
        requestAnimationFrame(frame)
      })
      keys.clear();keys.add('Space')
      const time=last-t0
      ts.sort((a,b)=>b-a)
      const n=Math.max(1,Math.ceil(ts.length*.01))
      return {id,name:b.id,quality:RideKit.settings.quality,night:window.rcNight,address:RCViews.state().address,
       ms:time,frames:ts.length,FPS:1000*ts.length/time,low:1000*n/ts.slice(0,n).reduce((a,b)=>a+b,0),
       max:ts[0],stalls:ts.filter(t=>t>100).length,invalid,dialMismatch,meters:w.at.distanceTo(start),grade,maxV,reflections:m.frames-frames0}
    },{id,ms,limited})
    results.runs.push(one);save()
    console.log(one.id,one.name,one.quality,...['FPS','low','max','stalls','meters','invalid'].map(k=>one[k].toFixed(2)))
    await sleep(1300);await p.evaluate(()=>RC031.walker.keys.clear())
    return one
  }
  for(const vehicle of ['durvan','pcx']){
    for(const quality of (vehicle==='durvan'?['standard','off','high','light']:['standard'])){
      await ground();await choose(vehicle,quality)
      for(let i=0;i<2;i++){
        await ground();await visit('viaduct')
        await key('5');await wait('driver');await sleep(850)
        const one=await result('viaduct')
        if(quality==='off')assert.equal(one.reflections,0)
        else assert.ok(one.reflections>0)
      }
      await mem()
    }
  }
  await ground();await choose('durvan','standard')
  for(const id of ['road','nobSignal','tamaJunction','seki','ikuta']){
    await ground();await visit(id)
    if(id==='seki')await p.evaluate(()=>RealCity.night(true))
    await key('5');await wait('driver')
    await result(id,2900,false);await shot(id)
    await key('4');await wait('follow')
    const n=await p.evaluate(()=>RideKit.mirrors.frames)
    await sleep(400);assert.equal(await p.evaluate(()=>RideKit.mirrors.frames),n)
    await p.evaluate(()=>RealCity.night(false))
  }
  await ground();await visit('road');await key('5');await wait('driver')
  await hold('Space',1700)
  await p.evaluate(()=>RideKit.drive.setGear('R'))
  await hold('w',1500);results.reverse=await probe()
  await hold('Space',1800)
  await p.evaluate(()=>RideKit.drive.setGear('D'))
  for(const turn of ['a','d']){
    await p.keyboard.down(turn);await hold('w',1560)
    results[turn]=await p.evaluate(()=>[RideKit.drive.speed,RideKit.drive.steer,RC031.walker.face])
    await p.keyboard.up(turn);await hold('Space',1500)
  }
  await ground()
  for(const id of ['wide','free','ground']){
    await p.evaluate(m=>RCViews.set(m),id);await wait(id)
    results[id]=await p.evaluate(()=>RCViews.state())
  }
  console.log('reverse, steer',results.reverse.speed,results.a,results.d)
  await mem()
  console.log('errors',results.errors.length)
  assert.equal(results.errors.length,0)
 }catch(e){await shot('failed').catch(()=>{});throw e}
 finally{save();await b.close()}
})().catch(e=>{fail(e.stack);process.exitCode=1})
