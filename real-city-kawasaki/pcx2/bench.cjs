const {chromium}=require('playwright'), fs=require('fs')
const out='work/pcx2/tests/'
fs.mkdirSync(out,{recursive:true})
const old=process.argv[2]==='old',base='http://127.0.0.1:'+(old?9098:9102)+'/'
async function go(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const log={errors:[],version:b.version(),tests:[]}
 const save=()=>fs.writeFileSync(out+(old?'old':'new')+'.json',JSON.stringify(log,null,2))
 const fail=e=>{if(log.errors.length<4)console.error(String(e).slice(0,500));log.errors.push(String(e));save()}
 p.on('pageerror',e=>fail(e.stack))
 p.on('console',m=>{if(m.type()==='error')fail(m.text())})
 p.on('response',r=>{if(r.status()>=400)fail(r.url())})
 try{
 const start=Date.now()
 await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:150000})
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:210000})
 log.ready=Date.now()-start
 await p.evaluate(()=>RCViews.visit('road','ground'))
 await p.waitForTimeout(1800)
 await p.keyboard.press('5')
 await p.waitForTimeout(2400)
 console.log('ready',log.ready)
 const test=async(quality,audio,warm=false)=>{
  const report=await p.evaluate(async({quality,audio,warm})=>{
   const w=RC031.walker, r=window.RideKit
   if(r){
    r.settings.quality=quality;r.muteTest=!audio
    if(audio&&!r.sound.on)await r.setSound(true)
   }
   if(!window.begin)window.begin=[w.at.x,w.at.y,w.at.z,w.face]
   w.place(...begin);w.mount(true);w.far=w.near=.35;w.yaw=w.face;w.pitch=.36;w.pace=0
   // Fix translation for both versions. No tuning of the render pipeline.
   const frame=()=>new Promise(ok=>requestAnimationFrame(ok))
   for(let i=0;i<14;i++)await frame()
   if(audio&&(!r.sound.ready||!r.audio||r.disconnected))throw Error("audio unavailable")
   if(!w.riding||RCViews.state().mode!=='driver')throw Error('driver required'); const real=w.update
   w.update=function(dt,t){
    this.pace=4;this.keys.delete('KeyW')
    real.call(this,dt,t)
   }
   const t0=await frame(), times=[],heap=()=>performance.memory?.usedJSHeapSize
   const before=heap()
   let t=t0,mirror=r?.mirrors?.frames||0
   try{while(t-t0<(warm?3100:7000)){let a=await frame();times.push(a-t);t=a}}
   finally{w.update=real;w.pace=0}
   times.sort((a,b)=>b-a)
   const slow=times.slice(0,Math.ceil(times.length*.01))
   return {quality,audio,fps:times.length*1000/(t-t0),low:slow.length*1000/slow.reduce((s,v)=>s+v,0),max:times[0],over100:times.filter(v=>v>100).length,meters:Math.hypot(begin[0]-w.at.x,begin[2]-w.at.z),before,after:heap(),mirrors:(r?.mirrors?.frames||0)-mirror}
  },{quality,audio,warm})
  if(!warm){log.tests.push(report);console.log(JSON.stringify(report));save()}
 }
 await test('off',false,true)
 for(let pass=0;pass<2;pass++){
  const cases=old?[['off',false]]:[['off',false],['off',true],['standard',true],['high',true]]
  for(const c of pass?cases.reverse():cases)await test(...c)
 }
 if(!old){
  log.obstacles=await p.evaluate(()=>{
   const w=RC031.walker, ground=w.ground,solid=w.solid,push=solid.push
   const [x,y,z,yaw]=window.begin
   const ahead=(a,b)=>(a-x)*Math.sin(yaw)+(b-z)*Math.cos(yaw)
   const results={}
   try{
    for(const mode of ['low','curb','wall']){
     w.place(x,y,z,yaw);w.mount(true);w.keys.clear()
     w.ground=(a,b)=>ground.call(w,a,b)+(ahead(a,b)>3?(mode==='low'?.035:mode==='curb'?.145:0):0)
     solid.push=function(p,r){
      if(mode==='wall'&&ahead(p.x,p.z)+r>=3){
       const d=ahead(p.x,p.z)+r-3
       p.x-=Math.sin(yaw)*d;p.z-=Math.cos(yaw)*d
       return d
      }
      return push.call(this,p,r)
     }
     w.keys.add('KeyW')
     for(let i=0;i<136;i++)w.update(1/60,performance.now()+i*1000/60)
     results[mode]=[ahead(w.at.x,w.at.z),w.pace]
     w.keys.clear();w.ground=ground;solid.push=push
    }
   }finally{w.ground=ground;solid.push=push;w.keys.clear()}
   return results
  })
  console.log(log.obstacles);save()
  await p.keyboard.press('3');await p.waitForTimeout(1400)
  log.hill=await p.evaluate(require('./hill.cjs'))
  console.log(log.hill);save()
  await p.waitForTimeout(4800);await p.keyboard.press('5');await p.waitForTimeout(1800)
  const where=()=>p.evaluate(()=>{const w=RC031.walker,b=w.scooter;return {x:w.at.x,z:w.at.z,y:w.at.y,addr:RCViews.state().address,
    valid:b.contact.valid,grade:b.contact.grade,kph:b.drive.speed*3.6,dial:b.bike.K.dial.userData.readout.speed}})
  log.hill.start=await where()
  await p.keyboard.down('w');await p.waitForTimeout(1540)
  log.hill.moving=await where();await p.keyboard.up('w')
  await p.screenshot({path:out+'ikuta-moving.jpg',quality:90})
  await p.keyboard.down('Space');await p.waitForTimeout(2200);await p.keyboard.up('Space')
  log.hill.stop=await where();console.log(log.hill);save()
 }
 }finally{save();await b.close()}
}
go().catch(e=>{console.error(e);process.exitCode=1})
