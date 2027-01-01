// Offline WebGL regression runner for the local engine. All network except loopback is blocked.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../work/native031/tests')
fs.mkdirSync(dir,{recursive:true})
async function test(port,f,viewport={width:1440,height:900},url='?test=1'){
 const base='http://127.0.0.1:'+port+'/', errors=[],warnings=[],requests=new Set()
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport,deviceScaleFactor:1})
  p.on('pageerror',e=>{if(errors.length<3)console.error(e.stack);errors.push(e.message)})
  p.on('console',m=>{if(['error','warning'].includes(m.type())){let a=m.type()==='error'?errors:warnings;if(a.length<5)console.log(m.text().slice(0,300));a.push(m.text().slice(0,400))}})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,128));requests.add(r.url().slice(base.length))})
  await p.route('**/*',r=>{if(!r.request().url().startsWith(base)){errors.push(r.request().url().slice(0,180));return r.abort()}return r.continue()})
  await p.addInitScript(()=>{window.rcErrors=[];addEventListener('error',e=>rcErrors.push(String(e.message)));addEventListener('unhandledrejection',e=>rcErrors.push(String(e.reason)))})
  const time=Date.now()
  await p.goto(base+url,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>window.RC031||window.rcErrors.length||document.querySelector('#loading.error'),null,{timeout:165000})
  const status=await p.evaluate(()=>({loaded:!!window.RC031,errors:window.rcErrors,display:document.querySelector('#loading')?.innerText?.slice(0,220)}))
  console.log(port,'startup',Date.now()-time,requests.size,status)
  assert(status.loaded)
  await f(p,{time,port,base,browser:b.version(),requests,errors,warnings,dir})
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
module.exports={test,dir}
if(require.main===module)test(+(process.argv[2]||8930),async(p,run)=>{
 const status=await p.evaluate(async()=>{
  const r=RC031,c=r.current(),g=r.renderer.getContext(),info=g.getExtension('WEBGL_debug_renderer_info')
  const base={gpu:g.getParameter(info.UNMASKED_RENDERER_WEBGL),grade:c.grade,station:c.stations[c.next].name,way:c.way,shading:r.post.shading}
  await r.startWalk()
  return {...base,mode:r.current().view,w:r.walker.at.toArray(),avatar:!!r.walker.avatar}
 })
 console.log(status)
 await p.waitForTimeout(2200)
 await p.screenshot({path:path.join(dir,run.port+'-smoke.jpg'),quality:92})
 const stats=await p.evaluate(()=>{const r=RC031,c=r.current();return {view:c.view,clock:c.clock,doors:c.doorWidth,moving:r.escalators.runs.size,area:r.turnstiles.lanes.size,models:r.world.children.length}})
 console.log(stats,run.errors.length,run.warnings.length)
 fs.writeFileSync(path.join(dir,run.port+'-status.json'),JSON.stringify({status,stats,requests:[...run.requests],errors:run.errors,warnings:run.warnings},null,2))
 assert(status.avatar&&stats.view==='walk'&&stats.moving>0)
}).catch(e=>{console.error(e.message.slice(0,360));process.exitCode=1})
