// Verify the real menu and road-height lookup. Capture a short personal preview
// separately from both performance and the controlled train encounter.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{test}=require('../native031/test.cjs')
const dir=path.resolve(__dirname,'../work/native032r/tests'),frames=path.join(dir,'movie')
fs.mkdirSync(frames,{recursive:true})
test(+process.argv[2]||9041,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:150000})
 const timeline=[]
 await p.exposeFunction('shot',(t,jpeg)=>{
   fs.writeFileSync(path.join(frames,timeline.length+'.jpg'),Buffer.from(jpeg,'base64'))
   timeline.push(t)
 })
 await p.selectOption('#jump','viaduct')
 await p.waitForFunction(()=>!RC031.current().busy&&RC031.walker.at.x < -9450,null,{timeout:60000})
 await p.keyboard.press('5')
 await p.waitForFunction(()=>RCViews.state().mode==='driver'&&RCViews.state().riding&&!RCViews.state().changing)
 const start=await p.evaluate(()=>{
  const {renderer,post,walker,overpasses}=RC031,deck=overpasses.chains.find(c=>c.rcFlare)
  const start=walker.at.clone()
  const real=post.render
  let next=0,pending=Promise.resolve(),sending=false,count=0
  const stats=window.drive032r={gap:0,travel:0,passed:false,brakeFrames:0,missed:0}
  const originalLimit=walker.rcFrontLimit
  walker.rcFrontLimit=(rider,dt)=>{
    const speed=originalLimit(rider,dt)
    if(speed<rider.pace)stats.brakeFrames++
    return speed
  }
  post.render=function(...args){
    real.apply(this,args)
    const t=performance.now(),q=walker.at
    const deckY=overpasses.height(deck.id,q.x,q.z)
    if(deckY===null)stats.missed++
    else stats.gap=Math.max(stats.gap,Math.abs(q.y-deckY))
    stats.travel=start.distanceTo(q)
    if(Math.hypot(q.x+9576.133,q.z+7445.572)<6&&q.y>28)stats.passed=true
    if(!sending&&t>=next){
      sending=true;next=t+75
      pending=window.shot(t,renderer.domElement.toDataURL('image/jpeg',.89).split(',')[1]).finally(()=>sending=false)
    }
  }
  window.stopDrive=async()=>{post.render=real;walker.rcFrontLimit=originalLimit;await pending;return {...stats,end:walker.at.toArray()}}
  return {pose:start.toArray(),mode:RCViews.state().mode,programs:renderer.rcPreparation}
 })
 console.log(start)
 await p.keyboard.down('w')
 try {await p.waitForFunction(()=>drive032r.travel>166,null,{timeout:43000})}
 catch(e){console.log('Incomplete',await p.evaluate(()=>drive032r))}
 finally{await p.keyboard.up('w')}
 const ride=await p.evaluate(()=>window.stopDrive())
 fs.writeFileSync(path.join(frames,'frames.txt'),timeline.map((t,i)=>"file '"+i+".jpg'\nduration "+(((timeline[i+1]||t+90)-t)/1000).toFixed(6)).join('\n')+'\n')
 const lookup=await p.evaluate(async()=>{
   const mark=RCViews.pick(-9576.133,-7445.572)
   await RCViews.visit(null,'ground')
   for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)
   return {pick:mark,spot:RC031.walker.at.toArray(),mode:RCViews.state().mode}
 })
 const data={start,ride,lookup,frames:timeline.length,ms:Math.round(timeline.at(-1)-timeline[0]),errors:run.errors}
 fs.writeFileSync(path.join(dir,'drive.json'),JSON.stringify(data,null,2))
 console.log(data)
 assert.ok(ride.gap<.25&&ride.passed&&ride.missed===0&&ride.travel>160)
 assert.ok(lookup.pick.road.bridge&&Math.abs(lookup.spot[1]-29.597)<.25)
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
