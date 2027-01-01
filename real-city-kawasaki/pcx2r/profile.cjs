// Run separately per release from real-city-kawasaki. Temporary instrumentation only in the test page.
const {chromium}=require('playwright'),fs=require('fs')
const [version='r',mode='normal']=process.argv.slice(2)
const port={one:9098,two:9102,r:9103}[version],diag=mode==='diag'
const out='work/pcx2r/tests/'
fs.mkdirSync(out,{recursive:true})
const log={version,mode,tests:[],errors:[]}
const save=()=>fs.writeFileSync(out+version+'-'+mode+'.json',JSON.stringify(log,null,2))
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-precise-memory-info']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 log.edge=b.version()
 const fail=e=>{if(!log.errors.length)console.error(String(e).slice(0,360));log.errors.push(String(e));save()}
 p.on('pageerror',e=>fail(e.stack));p.on('console',m=>{if(m.type()==='error')fail(m.text())})
 p.on('response',r=>{if(r.status()>=400)fail(r.url())})
 try{
 const start=Date.now()
 await p.goto('http://127.0.0.1:'+port+'/?playtest=1',{waitUntil:'domcontentloaded',timeout:180000})
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:300000})
 log.ready=Date.now()-start
 await p.evaluate(()=>RCViews.visit('road','ground'))
 await p.waitForTimeout(1800);await p.keyboard.press('5');await p.waitForTimeout(2400)
 log.setup=await p.evaluate(async diag=>{
  const {renderer:r,walker:w,scene,camera}=RC031,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const bike=w.scooter.bike,kit=window.RideKit
  if(kit&&!kit.sound.on)await kit.setSound(true)
  if(!kit&&document.querySelector('#noise').textContent.includes('入れる'))document.querySelector('#noise').click()
  if(kit)for(let i=0;i<30&&!kit.audio;i++)await new Promise(requestAnimationFrame)
  if(!w.riding)throw Error('mount')
  window.begin=[w.at.x,w.at.y,w.at.z,w.face]
  window.metrics={}
  const counts={meshes:0,triangles:0},mats=new Set()
  bike.root.traverse(o=>{if(o.isMesh){counts.meshes++;counts.triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;mats.add(o.material)}})
  if(diag){
   const watch=(obj,key,name=key)=>{const original=obj[key];if(!original)return
    obj[key]=function(...a){const z=performance.now();const result=original.apply(this,a)
     const m=window.metrics,s=m[name]??=[0,0,0],t=performance.now()-z
     s[0]++;s[1]+=t;s[2]=Math.max(s[2],t);return result}}
   watch(bike,'apply');watch(bike.K,'setSpeed');watch(w.scooter,'control');watch(w.scooter,'step')
   watch(w,'update','walker');watch(w.solid,'push');watch(w.solid,'floor');watch(w,'ground')
   watch(kit,'update','kit');watch(kit.mirrors,'update','mirror')
   watch(kit.audio,'update','audio')
   for(const key of ['texImage2D','texSubImage2D','bufferData','bufferSubData','linkProgram','compileShader'])watch(gl,key)
   // Read completed GPU queries on later frames, never gl.finish() or spin-wait.
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending=[]
   function gpuStart(main){
    if(!ext)return
    const invalid=gl.getParameter(ext.GPU_DISJOINT_EXT)
    while(pending.length&&(invalid||gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE))){
     const {query,name,stats}=pending.shift()
     if(!invalid){
      const t=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6,slot=stats[name]??=[0,0,0]
      slot[0]++;slot[1]+=t;slot[2]=Math.max(slot[2],t)
     }
     gl.deleteQuery(query)
    }
    if(pending.length>=10||gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return
    const query=gl.createQuery()
    pending.push({query,name:main?'gpu':'gpuRear',stats:window.metrics})
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query);return true
   }
   const render=r.render
   r.render=function(s,cam){
    if(s!==scene)return render.apply(this,arguments)
    const t=performance.now(),main=cam===camera,vis=bike.root.visible
    if(window.variant==='model')bike.root.visible=false
    if(window.variant==='scene'&&main)return
    const measured=gpuStart(main)
    const result=render.apply(this,arguments)
    if(measured)gl.endQuery(ext.TIME_ELAPSED_EXT)
    bike.root.visible=vis
    const m=window.metrics,z=m[main?'render':'rear']??=[0,0,0,0,0],dt=performance.now()-t
    z[0]++;z[1]+=dt;z[2]=Math.max(z[2],dt);z[3]+=r.info.render.calls;z[4]+=r.info.render.triangles
    return result
   }
  }
  return {batch:bike.batch,gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),...counts,materials:mats.size,shadow:r.shadowMap.enabled,viewport:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 },diag)
 console.log(log.ready,log.setup);save()
 const cases=diag?['off','model','contact','collide','pose','solidPaint','dial','mute','shadow','scene','standard','high','off','model','off']:
 version==='one'?['off','off','night','night']:['off','standard','high','high','standard','off','night','night']
 for(const variant of ['warm',...cases]){
  const res=await p.evaluate(async({variant,diag})=>{
   const w=RC031.walker,kit=window.RideKit,r=RC031.renderer,scoot=w.scooter,bike=scoot.bike
   const profile=variant==='night'?'standard':['standard','high'].includes(variant)?variant:'off'
   if(kit){kit.settings.quality=profile;kit.muteTest=variant==='mute'}
   if(variant==='night'&&!window.nightTrial){RealCity.night(true);window.nightTrial=true}
   window.variant=variant
   w.place(...begin);w.mount(true);w.far=w.near=.35;w.yaw=w.face;w.pitch=.36;w.pace=0
   const frame=()=>new Promise(ok=>requestAnimationFrame(ok))
   for(let i=0;i<14;i++)await frame()
   if(!w.riding||RCViews.state().mode!=='driver')throw Error('driver')
   if(kit&&variant!=='mute'&&(!kit.audio||!kit.sound.ready))throw Error('audio')
   const undo=[],replace=(obj,key,fn)=>{const old=obj[key];obj[key]=fn;undo.push(()=>obj[key]=old)}
   if(variant==='shadow') {replace(r.shadowMap,'autoUpdate',false);replace(r.shadowMap,'needsUpdate',false)}
   if(variant==='solidPaint'){
    const mat=new RC031.THREE.MeshBasicMaterial({color:0x999999,side:RC031.THREE.DoubleSide})
    undo.push(()=>mat.dispose())
    bike.root.traverse(o=>{if(o.isMesh)replace(o,'material',mat)})
    for(let i=0;i<5;i++)await frame()
   }
   if(variant==='pose')replace(bike,'apply',()=>{})
   if(variant==='dial')replace(bike.K,'setSpeed',()=>{})
   if(variant==='contact')replace(scoot,'step',()=>{})
   if(variant==='collide'){replace(w.solid,'push',()=>0);replace(w.solid,'floor',()=>-Infinity)}
   const real=w.update
   replace(w,'update',function(dt,t){
    this.pace=4;this.keys.delete('KeyW')
    real.call(this,dt,t)
   })
   const t0=await frame(),times=[],heap=()=>performance.memory?.usedJSHeapSize
   const before=heap(),tex=r.info.memory.textures,programs=r.info.programs.length
   let t=t0,mirror=kit?.mirrors.frames||0
   window.metrics={}
   try{while(t-t0<(variant==='warm'?3100:diag?4000:7000)){const a=await frame();times.push(a-t);t=a}}
   finally{for(const f of undo)f();w.pace=0}
   times.sort((a,b)=>b-a)
   const slow=times.slice(0,Math.ceil(times.length*.01))
   return {variant,fps:times.length*1000/(t-t0),low:slow.length*1000/slow.reduce((s,v)=>s+v,0),max:times[0],stops:times.filter(v=>v>100).length,meters:Math.hypot(begin[0]-w.at.x,begin[2]-w.at.z),before,after:heap(),tex,programs,mirror:(kit?.mirrors.frames||0)-mirror,frames:times.length,metrics:window.metrics}
  },{variant,diag})
  log.tests.push(res);save();console.log(variant,res.fps.toFixed(2),res.max.toFixed(1),res.stops,res.mirror)
 }
 }finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
