const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:9105/',mode=process.argv[3]||'movie',out='work/durvan1/'+mode+'/'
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
 // Sample immediately after the final WebGL pass, before the swap chain is cleared.
 if(mode==='movie'||mode==='release')await p.route('**/app/main.js*',async route=>{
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
      calls:r.info.render.calls,device:r.getContext().getParameter(37446)}
  })
  results.cockpit=await probe();console.log(JSON.stringify(results.cockpit).slice(0,1100));save()
  await shot('cockpit')
  await hold('Space',1100)
  await p.evaluate(()=>RideKit.drive.setGear('P'))
  await sleep(600)
  await shot('parked')
  await record()
  await p.evaluate(async()=>{
    const w=RC031.walker
    w.drag={x:0,y:0};const t0=performance.now()
    await new Promise(ok=>{
     function sweep(){
      const t=Math.min(1,(performance.now()-t0)/13100)
      w.yaw=w.face+2*Math.PI*(t-Math.sin(2*Math.PI*t)*.085)
      w.pitch=.098+.045*Math.sin(Math.PI*t)**2
      if(t<1)requestAnimationFrame(sweep);else ok()
     }
     sweep()
    })
    w.yaw=w.face;w.drag=null
  })
  await finish('cabin')
  await key('k');await key('k');await key('k')
  assert.equal(await p.evaluate(()=>typeof RC031.streetcars.rcRear),'function')
  await record()
  await key('z')
  await p.keyboard.down('w')
  await sleep(2050);await key('x')
  await p.keyboard.up('w')
  for(const a of [.69,.28,0,-.35,0]){
    await p.evaluate(async angle=>{
      const w=RC031.walker
      const start=w.yaw-w.face,t0=performance.now()
      w.drag={x:0,y:0}
      await new Promise(ok=>{
       function pan(){
        const u=Math.min(1,(performance.now()-t0)/530)
        w.yaw=w.face+start+(angle-start)*(.5-.5*Math.cos(Math.PI*u))
        if(u===1)ok();else requestAnimationFrame(pan)
       }
       pan()
      })
    },a)
    await sleep(900);await shot('mirror'+a)
  }
  await p.evaluate(()=>RC031.walker.drag=null)
  await hold('Space',1700)
  results.mirrors=await probe();await finish('mirrors')
  await key('3');await wait('ground');await visit('viaduct')
  await key('5');await wait('driver')
  await record()
  await key('c');await sleep(600);await hold('b',140)
  await p.keyboard.down('w');await sleep(1250);await key('x')
  await sleep(2850);await shot('bridge')
  results.bridge=await probe()
  await sleep(2580);await p.keyboard.up('w')
  await sleep(650);await hold('Space',2800)
  await finish('bridge')
  await key('4');await wait('follow');await shot('outside')
  await key('3');await wait('ground');await visit('road')
  await p.evaluate(()=>RealCity.night(true))
  await key('5');await wait('driver');await sleep(1800)
  await record()
  await shot('night');await key('y');await key('o')
  await hold('w',3500);await key('y');await key('o')
  await sleep(1300);await hold('Space',2450)
  await finish('night')
  console.log('mirror frames',results.mirrors.frames,'bridge m/s',results.bridge.speed)
  await key('3');await wait('ground')
  await p.locator('#ride-menu').click()
  await p.locator('[name=vehicle]').selectOption('pcx')
  await p.waitForFunction(()=>!RideKit.drive.gear)
  await key('Escape');await key('5');await wait('driver');await hold('w',1700)
  results.pcx=await probe()
  await shot('pcx')
  console.log('PCX m/s',results.pcx.speed)
  await key('3');await wait('ground')
  await p.locator('#ride-menu').click()
  await p.locator('[name=vehicle]').selectOption('durvan')
  await p.waitForFunction(()=>!!RideKit.drive.gear)
  await key('Escape')
  await p.evaluate(()=>RealCity.night(false))
  // Reuse the same warmed road and the same 30 m of lane, no area reloads.
  await key('3');await wait('ground');await visit('viaduct')
  await key('5');await wait('driver')
  await p.evaluate(()=>{
    const w=RC031.walker
    window.pos=w.at.clone();window.direction=w.face
  })
  for(const quality of ['standard','off','off','standard']){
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

  await mem()
  console.log('errors',results.errors.length)
  assert.equal(results.errors.length,0)
 }catch(e){await shot('failed').catch(()=>{});throw e}
 finally{save();await b.close()}
})().catch(e=>{fail(e.stack);process.exitCode=1})
