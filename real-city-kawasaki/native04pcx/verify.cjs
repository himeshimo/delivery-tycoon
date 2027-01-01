// Browser integration probe. Travel inputs use the regular keyboard.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(+process.argv[2]||9098)+'/',out='work/native04pcx/tests/'
fs.mkdirSync(out,{recursive:true})
const result={errors:[],cases:[]}
const save=()=>fs.writeFileSync(out+'test.json',JSON.stringify(result,null,2))
async function test(){
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 const error=e=>{if(result.errors.length<4)console.log(e);result.errors.push(String(e));save()}
 p.on('pageerror',e=>error(e.stack))
 p.on('console',m=>{if(m.type()==='error')error(m.text().slice(0,300))})
 p.on('response',r=>{if(r.status()>=400)error(r.status()+' '+r.url())})
 await p.route('**/*',r=>{if(r.request().url().startsWith(base))return r.continue();error('external');return r.abort()})
 await p.addInitScript(()=>{window.bad=[];addEventListener('error',e=>bad.push(String(e.message)));addEventListener('unhandledrejection',e=>bad.push(String(e.reason)))})
 const start=Date.now()
 await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:120000})
 await p.waitForFunction(()=>bad.length||document.body.dataset.ready==='1',null,{timeout:210000})
 assert.deepEqual(await p.evaluate(()=>bad),[])
 result.ms=Date.now()-start;console.log('ready',result.ms)
 const mode=async(k,id)=>{
  await p.keyboard.press(k)
  await p.waitForFunction(id=>RCViews.state().mode===id&&!RCViews.state().changing,id,{timeout:30000})
  await p.waitForTimeout(500)
 }
 const shot=k=>p.screenshot({path:out+k+'.jpg',quality:92,timeout:45000})
 for(const key of ['road','viaduct','tamaJunction','seki']){
  assert.ok(await p.evaluate(k=>RCViews.visit(k,'ground'),key))
  await p.waitForTimeout(1500)
  await mode('5','driver')
  await shot(key+'-eye')
  await p.evaluate(key=>{
   const {THREE:T,walker:w,world,camera}=RC031,b=w.scooter
   const tyres=['WheelF','WheelR'].map(k=>b.bike.axles[k].node.children.find(o=>o.name.startsWith('RadialTyre')))
   const a=window.samples=[]
   const pt=new T.Vector3(),m=new T.Matrix4()
   function tick(){
    if(!window.record)return
    const {front,rear,grade,valid,bank}=b.contact
    const roadErrors=[]
    const residuals=tyres.map((mesh,i)=>{
     m.copy(world.matrixWorld).invert().multiply(mesh.matrixWorld)
     const v=mesh.geometry.attributes.position
     let min=Infinity,tx,ty,tz
     for(let j=0;j<v.count;j++){
      pt.fromBufferAttribute(v,j).applyMatrix4(m)
      const dx=pt.x-w.at.x,dz=pt.z-w.at.z
      const d=Math.sin(w.face)*dx+Math.cos(w.face)*dz
      const x=-Math.cos(w.face)*dx+Math.sin(w.face)*dz
      const gap=pt.y-(i?rear:front)-(d+(i?1:-1)*b.base*.5*Math.cos(grade))*Math.tan(grade)-x*Math.tan(bank)/Math.cos(grade)
      if(gap<min){min=gap;tx=pt.x;ty=pt.y;tz=pt.z}
     }
     const surface=key==='viaduct'?RC031.overpasses.height(19,tx,tz):RC031.terrain.roadAt(tx,tz)
     roadErrors.push(Number.isFinite(surface)?ty-surface:null)
     return min
    })
    const eye=b.eye(pt).applyMatrix4(world.matrixWorld).distanceTo(camera.position)
    a.push({x:w.at.x,z:w.at.z,grade,bank,valid,residuals,roadErrors,eye,speed:w.pace,driver:RCViews.state().mode==='driver'&&!RCViews.state().changing})
    requestAnimationFrame(tick)
   }
   window.record=true;requestAnimationFrame(tick)
  },key)
  await p.keyboard.down('w');await p.waitForTimeout(2600)
  await p.keyboard.up('w');await mode('4','follow')
  await shot(key+'-chase')
  await p.keyboard.down('Space');await p.waitForTimeout(1400);await p.keyboard.up('Space')
  const samples=await p.evaluate(()=>{window.record=false;return samples})
  const valid=samples.filter(x=>x.valid)
  const dist=Math.hypot(samples.at(-1).x-samples[0].x,samples.at(-1).z-samples[0].z)
  const rec={key,frames:samples.length,valid:valid.length,dist,gradeMax:Math.max(...samples.map(x=>Math.abs(x.grade))),
   residualMM:[0,1].map(i=>1000*Math.max(...valid.map(x=>Math.abs(x.residuals[i])))),
   noSurface:samples.filter(x=>x.roadErrors.some(y=>y===null)).length,
   actualMM:[0,1].map(i=>1000*Math.max(...samples.filter(x=>x.roadErrors[i]!==null).map(x=>Math.abs(x.roadErrors[i])))),
   eyeMM:1000*Math.max(...samples.filter(x=>x.driver).map(x=>x.eye))}
  console.log(rec);result.cases.push(rec);save()
  fs.writeFileSync(out+key+'.json',JSON.stringify(samples))
  await mode('3','ground')
  assert.ok(await p.evaluate(()=>!RC031.walker.riding&&!RC031.walker.scooter.root.visible))
 }
 await p.evaluate(()=>RealCity.night(true))
 await mode('5','driver')
 await p.keyboard.down('a');await p.waitForTimeout(800)
 await shot('night-steer')
 assert.ok(await p.evaluate(()=>RC031.walker.bend>.1))
 await p.keyboard.up('a')
 await mode('3','ground')
 result.done=true;save()
 for(const q of result.cases){
  assert.ok(q.frames>10&&q.valid===q.frames&&q.dist>2)
  assert.ok(q.noSurface===0&&q.actualMM.every(d=>d<40)&&q.eyeMM===0)
 }
 assert.deepEqual(result.errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
