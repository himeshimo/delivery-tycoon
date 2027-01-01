const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:9105/',mode=process.argv[3]||'check',out='work/durvan1/'+mode+'/'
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
      calls:r.info.render.calls,device:r.getContext().getExtension('WEBGL_debug_renderer_info')?r.getContext().getParameter(37446):null}
  })
  results.cockpit=await probe();console.log(JSON.stringify(results.cockpit).slice(0,1100));save()
  await shot('cockpit')
  await hold('w',2200)
  results.forward=await probe()
  await hold('Space',2100);await key('j')
  await p.locator('#ride-menu').click()
  await p.locator('input[name=height]').fill('2')
  await p.locator('input[name=fov]').fill('74')
  assert.equal(await p.evaluate(()=>RC031.walker.scooter.fov),74)
  await p.locator('input[name=height]').fill('0')
  await p.locator('input[name=fov]').fill('71')
  await shot('menu')
  await p.locator('[name=vehicle]').selectOption('pcx')
  await p.waitForFunction(()=>RC031.walker.scooter.id==='pcx',null,{timeout:30000})
  await key('Escape');await sleep(850)
  results.pcx=await probe()
  await shot('pcx')
  await p.locator('#ride-menu').click()
  const bank=p.locator('[name=cameraBank]')
  await bank.selectOption('off')
  assert.equal(await p.evaluate(()=>localStorage.getItem('real-city:vehicle:camera-bank:1')),'off')
  await bank.selectOption('on')
  await p.locator('[name=vehicle]').selectOption('durvan')
  await p.waitForFunction(()=>RC031.walker.scooter.id==='durvan',null,{timeout:20000})
  await key('Escape');await sleep(600)
  await key('y');await key('o');await key('l')
  await p.evaluate(()=>RealCity.night(true));await sleep(1300)
  results.night=await probe()
  await shot('night')
  console.log('driven',results.forward.speed,'PCX',results.pcx.frames,'DURVAN',results.night.frames)
  assert.ok(results.forward.speed>1)
  if(mode==='staged'||mode==='steady'){
    await p.evaluate(()=>RealCity.night(false))
  // Reuse the same warmed road and the same 30 m of lane, no area reloads.
  await key('3');await wait('ground');await visit('viaduct')
  await key('5');await wait('driver')
  await p.evaluate(()=>{
    const w=RC031.walker
    window.pos=w.at.clone();window.direction=w.face
  })
  for(const quality of ['standard','off','high','light','light','high','off','standard']){
    const test=await p.evaluate(async q=>{
      const w=RC031.walker,d=RideKit.drive,m=RideKit.mirrors
      w.keys.clear();w.at.copy(window.pos);w.face=w.yaw=window.direction
      w.pace=0;w.velocity.set(0,0,0);d.reset();d.setGear('P')
      RideKit.settings.quality=q
      await new Promise(ok=>setTimeout(ok,1050))
      const times=[],f=m.frames
      d.setGear('D')
      w.keys.add('KeyW');w.keys.add('ShiftLeft')
      let last=performance.now(),start=last
      await new Promise(ok=>{
        function sample(){
          const now=performance.now();times.push(now-last);last=now
          if(w.at.distanceTo(window.pos)<30&&now-start<12000)requestAnimationFrame(sample)
          else ok()
        }
        requestAnimationFrame(sample)
      })
      w.keys.clear();w.keys.add('Space')
      const n=Math.ceil(times.length*.01)
      times.sort((a,b)=>b-a)
      return {q,n:times.length,meters:w.at.distanceTo(window.pos),fps:1000*times.length/(last-start),
        low:1000*n/times.slice(0,n).reduce((s,t)=>s+t,0),max:times[0],stops:times.filter(t=>t>100).length,
        frames:m.frames-f,heap:performance.memory.usedJSHeapSize}
    },quality)
    results.runs.push(test);save()
    console.log(test.q,test.meters.toFixed(1),test.fps.toFixed(2),test.low.toFixed(2),test.max.toFixed(1),test.stops)
  }
  await p.evaluate(()=>{RC031.walker.keys.clear();RideKit.settings.quality='standard'})
  }
  await mem()
  console.log('errors',results.errors.length)
  assert.equal(results.errors.length,0)
 }catch(e){await shot('failed').catch(()=>{});throw e}
 finally{save();await b.close()}
})().catch(e=>{fail(e.stack);process.exitCode=1})
