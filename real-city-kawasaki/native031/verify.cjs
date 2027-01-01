// Same grade, optical axis, stage and frame sampling for both builds.
const {test,dir}=require('./test.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const specs=JSON.parse(fs.readFileSync(path.join(__dirname,'spots.json'),'utf8').replace(/^\uFEFF/,''))
const port=+process.argv[2],places=process.argv.slice(3),base=path.join(dir,(process.env.REPEAT?'repeat-':'')+port+'-')
test(port,async(p,run)=>{
 const results={startup:Date.now()-run.time,browser:run.browser,samples:{}}
 await p.addStyleTag({content:'body>*:not(canvas),#minimap{display:none!important}'})
 await p.addScriptTag({path:path.join(__dirname,'position.js')})
 await p.evaluate(async()=>{const r=RC031;await r.startWalk();window.nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve))})
 for(const key of places.length?places:Object.keys(specs)){
  const [name,mode]=key.split('.')
  if(!specs[name])throw Error(name)
  const info=await p.evaluate(async({spec,mode})=>{
   const r=RC031,w=r.walker
   if(window.RealCity)RealCity.night(mode==='night')
   const pos=await standAt(r,spec)
   for(let i=0;i<45;i++)await nextPaint()
   const gl=r.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
   const c=r.camera,vehicle=r.streetcars
   const cars=vehicle.cars.map(k=>{const [x,z]=vehicle.point(k,k.s);return [Math.hypot(x-w.at.x,z-w.at.z),x,z,k.lane]}).sort((a,b)=>a[0]-b[0])
   const lanes=vehicle.lanes.map((l,i)=>{const a=vehicle.nodes[l.from],b=vehicle.nodes[l.to];return [Math.hypot((a.x+b.x)/2-w.at.x,(a.z+b.z)/2-w.at.z),i,l.length,a.x,a.z,b.x,b.z,l.kind]}).filter(t=>t[2]>28).sort((a,b)=>a[0]-b[0])
   return {...pos,eye:r.world.worldToLocal(c.position.clone()).toArray(),axis:c.getWorldDirection(new r.THREE.Vector3()).transformDirection(r.world.matrixWorld.clone().invert()).toArray(),fov:c.fov,cars:cars.length,closest:cars.slice(0,5),lanes:lanes.slice(0,8),grade:r.current().grade,shading:r.post.shading,gpu:gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],textures:r.renderer.info.memory.textures,meshes:r.renderer.info.memory.geometries}
  },{spec:specs[name],mode})
  results.samples[key]=info
  console.log(key,info.eye.map(v=>v.toFixed(2)),info.cars)
  await p.screenshot({path:base+key+'.jpg',quality:96})
  assert(info.grade===0&&info.shading)
  if(['deck','station','road'].includes(key)&&!process.env.QUICK){
   info.perf=await p.evaluate(async()=>{
    const r=RC031,w=r.walker,a=w.yaw,frames=[]
    let at=await nextPaint()
    for(let i=0;i<360;i++){
     w.yaw=a+.48*Math.sin(i*2*Math.PI/360)
     const now=await nextPaint()
     frames.push(now-at);at=now
    }
    w.yaw=a
    const ms=[...frames].sort((x,y)=>y-x),mean=a=>a.reduce((x,y)=>x+y,0)/a.length
    return {average:1000/mean(ms),low:1000/mean(ms.slice(0,Math.ceil(.01*ms.length))),max:ms[0],heap:performance.memory?.usedJSHeapSize,frames}
   })
   const {average,low,max}=info.perf;console.log(key,'FPS,low,max',average,low,max)
  }
  if(['station','road'].includes(key)&&process.env.CLIP){
   // A yaw-synchronised sequence using actual WebGL renders, independent of captureStream pacing.
   const target=base+key+'-pan'
   fs.mkdirSync(target,{recursive:true})
   for(let i=0;i<60;i++){
    const image=await p.evaluate(async([i,a])=>{
     const r=RC031,w=r.walker
     w.yaw=a+.47*Math.sin(Math.PI*i*2/60)
     return new Promise(resolve=>{
      const prev=r.post.render
      r.post.render=function(...args){
       prev.apply(this,args)
       this.render=prev
       resolve(r.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1])
      }
     })
    },[i,info.pose[3]])
    fs.writeFileSync(path.join(target,i+'.jpg'),Buffer.from(image,'base64'))
   }
  }
  results.requests=run.requests.size;results.errors=run.errors;results.warnings=run.warnings.slice(0,6)
  fs.writeFileSync(base+(process.env.CLIP?'clips':'run')+'.json',JSON.stringify(results,null,2))
 }
 if(process.env.PROFILE){
  const profile=await p.evaluate(async()=>{
   const r=RC031,info=r.renderer.info,before=r.post.render,clear=info.autoReset
   let ticks=[],prev
   info.autoReset=false
   r.post.render=function(...args){
    info.reset()
    const start=performance.now()
    before.apply(this,args)
    const end=performance.now()
    ticks.push({interval:prev?end-prev:null,render:end-start,calls:info.render.calls,triangles:info.render.triangles})
    prev=end
   }
   for(let i=0;i<65;i++)await nextPaint()
   r.post.render=before;info.autoReset=clear
   return ticks.slice(3)
  })
  fs.writeFileSync(base+'profile.json',JSON.stringify(profile))
 }
}, {width:1600,height:900}).catch(e=>{console.error(String(e.stack).slice(-600));process.exitCode=1})
