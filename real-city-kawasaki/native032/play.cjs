// Play the packaged page with normal controls. No scene overrides or remote requests.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{test}=require('../native031/test.cjs')
const dir=path.resolve(__dirname,'../work/native032/tests'),frames=path.join(dir,'controls')
fs.mkdirSync(frames,{recursive:true})
test(+(process.argv[2]||9035),async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1'||window.rcErrors.length,null,{timeout:180000})
 assert.deepEqual(await p.evaluate(()=>window.rcErrors),[])
 const results={startupMs:Date.now()-run.time,browser:run.browser,states:{},errors:run.errors}
 const state=()=>p.evaluate(()=>RCViews.state())
 const save=()=>fs.writeFileSync(path.join(dir,'controls.json'),JSON.stringify(results,null,2))
 const wait=async(mode)=>{
  await p.waitForFunction(m=>{const s=RCViews.state();return s.mode===m&&!s.changing},mode,{timeout:20000})
  await p.waitForTimeout(350)
 }
 const shot=async key=>{
  const s=results.states[key]=await state()
  console.log(key,s.mode,s.address,s.riding,s.onTrain)
  await p.screenshot({path:path.join(dir,'ui-'+key+'.jpg'),quality:94,timeout:40000})
  save()
 }
 const mode=async (n,id)=>{await p.keyboard.press(''+n);await wait(id)}
 const hold=async(key,t)=>{await p.keyboard.down(key);await p.waitForTimeout(t);await p.keyboard.up(key)}
 const cdp=await p.context().newCDPSession(p)
 const timeline=[]
 cdp.on('Page.screencastFrame',e=>{
   cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
   const t=e.metadata.timestamp||Date.now()/1000
   if(t-(timeline.at(-1)??0)<.075)return
   fs.writeFileSync(path.join(frames,timeline.length+'.jpg'),Buffer.from(e.data,'base64'))
   timeline.push(t)
 })
 const start=()=>cdp.send('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:1440,maxHeight:810,everyNthFrame:1})
 async function stop(){
  await cdp.send('Page.stopScreencast')
  fs.writeFileSync(path.join(frames,'frames.txt'),timeline.map((t,i)=>"file '"+i+".jpg'\nduration "+Math.max(.04,((timeline[i+1]||t+.4)-t)).toFixed(6)).join('\n')+'\n')
  results.frames=timeline.length;save()
 }
 await mode(1,'wide')
 results.wide=await p.evaluate(async()=>{
   const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve)),dt=[]
   for(let i=0;i<45;i++)await tick()
   let t=await tick()
   for(let i=0;i<180;i++){const q=await tick();dt.push(q-t);t=q}
   dt.sort((a,b)=>b-a)
   return {fps:180000/dt.reduce((a,b)=>a+b,0),low:2000/(dt[0]+dt[1]),max:dt[0]}
 })
 await mode(3,'ground')
 await start()
 try{
   await shot('ground')
   for(const [n,id] of [[1,'wide'],[2,'district'],[6,'free']]){
    await mode(n,id)
    if(n===6){const s=await state();await hold('e',1050);results.lift=(await state()).eye[1]-s.eye[1]}
    await shot(id)
   }
   await mode(3,'ground')
   await p.keyboard.press('u')
   await p.waitForSelector('#rc-atlas[open]')
   await p.waitForTimeout(800)
   await p.evaluate(()=>RCViews.pick(-9095,-7228))
   await shot('map')
   assert.ok(await p.evaluate(()=>RCViews.visit(null,'ground')))
   await wait('ground')
   await mode(5,'driver')
   const initial=await state()
   await hold('w',1950)
   await shot('driver')
   await mode(4,'follow')
   await hold('w',1700)
   await shot('follow')
   await hold('Space',900)
   const end=await state()
   results.ride=Math.hypot(end.x-initial.x,end.z-initial.z)
   await mode(3,'ground')
 }finally{await stop()}
 for(const id of ['north','south','shuku','arcade','hall']){
   assert.ok(await p.evaluate(k=>RCViews.visit(k),id))
   await wait('ground')
   await p.waitForTimeout(1350)
   await shot(id)
   if(id==='south'){
    await p.evaluate(()=>RealCity.night(true))
    await p.waitForTimeout(1400)
    await shot('night')
    await p.evaluate(()=>RealCity.night(false))
   }
 }
 results.requests=run.requests.size
 results.errors.push(...await p.evaluate(()=>window.rcErrors))
 save()
 console.log('recorded',results.frames,results.lift,results.ride,results.wide)
 assert(resultOK(results))
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack.slice(0,620));process.exitCode=1})
function resultOK({states:s,lift,ride,errors}){
 return lift>.25&&ride>2&&s.map.mapOpen&&s.driver.riding&&s.follow.riding&&
  s.shuku.address.includes('宿河原')&&s.ground.address.includes('登戸')&&s.north.address.includes('多摩区')&&!errors.length
}
