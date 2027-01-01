// Repeatable native scene measurements. No capture, timers or GL readback in measured loops.
const {test}=require('../native031/test.cjs'),fs=require('fs'),path=require('path'),{execFile}=require('child_process'),os=require('os')
const dir=path.resolve(__dirname,'../work/native032/tests')
fs.mkdirSync(dir,{recursive:true})
const port=Number(process.argv[2]||9031),label=process.argv[3]||'before',n=Number(process.argv[4]||360)
const spots=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../native031/spots.json'),'utf8').replace(/^\uFEFF/,''))
const target=path.join(dir,label)
const gpu=()=>new Promise(resolve=>execFile('nvidia-smi',['--query-gpu=name,utilization.gpu,memory.used,memory.total','--format=csv,noheader,nounits'],{windowsHide:true,timeout:6000},(_,s)=>resolve(s?.trim()||null)))
async function measure({n,kind,spec}){
 const r=RC031,w=r.walker,rnd=r.renderer,p=r.post,c=r.camera
 const tick=()=>new Promise(done=>requestAnimationFrame(done))
 const raw=p.render
 if(w.riding)w.mount(false)
 const point=await standAt(r,spec)
 if(kind==='wide'||kind==='district'){
  // Render a matched virtual aerial camera in both builds (031 has no aerial UI).
  const origin=new r.THREE.Vector3(-9077,20.4,-7255)
  const h=kind==='wide'?790:175
  p.render=function(...args){
   const at=r.world.localToWorld(origin.clone())
   c.position.copy(r.world.localToWorld(origin.clone().add(new r.THREE.Vector3(0,h,.60*h))))
   c.lookAt(at);c.updateMatrixWorld()
   return raw.apply(this,args)
  }
 }
 if(kind==='ride')w.mount(true)
 for(let i=0;i<50;i++)await tick()
 const start=w.at.clone(),yaw=w.yaw, times=[]
 const m=rnd.info.memory,g=rnd.getContext(),debug=g.getExtension('WEBGL_debug_renderer_info')
 const setup={gpu:g.getParameter(debug.UNMASKED_RENDERER_WEBGL),size:[g.drawingBufferWidth,g.drawingBufferHeight],grade:r.current().grade,shading:p.shading,pose:point,models:r.world.children.length,geometry:m.geometries,textures:m.textures,heap:performance.memory?.usedJSHeapSize}
 const ride=kind==='ride'
 if(ride)w.key('KeyW',true)
 let prev=await tick()
 for(let i=0;i<n;i++){
  if(!ride)w.yaw=yaw+.48*Math.sin(2*Math.PI*i/n)
  const now=await tick()
  times.push(now-prev);prev=now
 }
 if(ride)w.key('KeyW',false)
 w.yaw=yaw
 const ms=times.slice().sort((a,b)=>b-a),mean=a=>a.reduce((s,t)=>s+t,0)/a.length
 const perf={average:1000/mean(ms),low:1000/mean(ms.slice(0,Math.ceil(ms.length*.01))),max:ms[0],p95:ms[Math.floor(.05*ms.length)],over100:ms.filter(t=>t>100).length,move:start.distanceTo(w.at),times}
 // Separate profiled window. Separate draw passes by shader and count real instances.
 const render=p.render,reset=rnd.info.autoReset,draw=rnd.renderBufferDirect
 const frames=[],buckets={},totals={},programs=new Map()
 const groups={town:new Set([...r.town.chunks.values()].map(o=>o.group)),station:new Set([...r.town.platforms.values()]),ground:new Set([...r.land.tiles.values()].map(o=>o.group||o))}
 for(const [name,list] of Object.entries(groups))for(const root of list)root?.traverse?.(o=>programs.set(o,name))
 rnd.info.autoReset=false
 let last=0
 rnd.renderBufferDirect=function(camera,scene,geometry,material,object,group){
  const info=rnd.info.render,x=info.triangles
  const ret=draw.apply(this,arguments)
  const tris=info.triangles-x,pass=material.isMeshDepthMaterial?'shadow':material.isMeshDistanceMaterial?'distance':'color'
  const name=[pass,programs.get(object)||'other',object.isInstancedMesh?'instances':material.type].join('/')
  const bucket=buckets[name]??={calls:0,tri:0};bucket.calls++;bucket.tri+=tris
  const e=totals[pass]??={calls:0,tri:0};e.calls++;e.tri+=tris
  return ret
 }
 p.render=function(...args){
  rnd.info.reset()
  const before=performance.now()
  render.apply(this,args)
  const after=performance.now()
  frames.push({ms:after-before,total:last?after-last:null,triangles:rnd.info.render.triangles,calls:rnd.info.render.calls})
  last=after
 }
 for(let i=0;i<36;i++)await tick()
 rnd.info.autoReset=reset;rnd.renderBufferDirect=draw;p.render=raw
 for(const b of [...Object.values(buckets),...Object.values(totals)]){b.calls=Math.round(b.calls/frames.length);b.tri=Math.round(b.tri/frames.length)}
 return {setup,perf,totals,buckets,ms:mean(frames.map(f=>f.ms)),interval:mean(frames.slice(1).map(f=>f.total)),tri:Math.round(mean(frames.map(f=>f.triangles))),calls:Math.round(mean(frames.map(f=>f.calls)))}
}
test(port,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})
 const result={browser:run.browser,ms:Date.now()-run.time,n,cases:{},startup:await p.evaluate(()=>window.stageLog)}
 const session=await p.context().newCDPSession(p)
 await session.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.filter(o=>['TaskDuration','ScriptDuration','Timestamp','JSHeapUsedSize'].includes(o.name)).map(o=>[o.name,o.value]))
 console.log('ready',result.ms)
 await p.addScriptTag({path:path.resolve(__dirname,'../native031/position.js')})
 await p.addStyleTag({content:'body>*:not(canvas),#minimap{display:none!important}'})
 for(const [kind,spec] of Object.entries({station:spots.station,road:spots.road,inside:['登戸改札','登戸','jr',-2.05,-17.9,0,.02,6.4],wide:spots.station,ride:spots.road})){
  const pre=await metrics(),snapshots=[]
  let pending=false
  const watch=setInterval(async()=>{if(!pending){pending=true;const stat=await gpu();if(stat)snapshots.push(stat);pending=false}},2800)
  let row
  try{row=await p.evaluate(measure,{n,kind,spec})}finally{clearInterval(watch)}
  const post=await metrics()
  row.monitor={gpu:snapshots,systemFree:os.freemem(),pre,post,mainThreadBusy:(post.TaskDuration-pre.TaskDuration)/(post.Timestamp-pre.Timestamp)}
  result.cases[kind]=row
  result.errors=run.errors;result.requests=run.requests.size
  fs.writeFileSync(target+'.json',JSON.stringify(result,null,2))
  console.log(kind,row.perf.average.toFixed(2),row.perf.low.toFixed(2),row.perf.max.toFixed(1),row.perf.move.toFixed(1),row.totals,row.ms.toFixed(1),snapshots.at(-1))
 }
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack?.slice(0,550));process.exitCode=1})
