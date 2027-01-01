// node native032u/compare.cjs PORT old|up|r|u [keys,for,retakes]
// Four local builds, one fixed lens per scene. "Night" belongs to REAL CITY only.
const {test}=require('../native031/test.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const poses=require('./poses.json')
const port=Number(process.argv[2]),tag=process.argv[3],subset=process.argv[4]?.split(',')
assert.ok(Number.isInteger(port)&&port>0&&port<65536)
assert.ok(['old','up','r','u'].includes(tag))
const city=tag==='r'||tag==='u',updated=tag==='up'||tag==='u'
const dir=path.resolve(__dirname,'../work/native032u/tests')
fs.mkdirSync(dir,{recursive:true})
const file=id=>path.join(dir,id+'.json')
const load=id=>fs.existsSync(file(id))?JSON.parse(fs.readFileSync(file(id),'utf8')):{views:{}}
const targets=poses.filter(x=>(city||!x.night)&&(!subset||subset.includes(x.key)))
assert.ok(targets.length&&(!subset||targets.length===subset.length))
const info=subset?load(tag):{views:{}}
const ref={day:tag==='old'?null:load('old'),night:tag==='u'?load('r'):null}
test(port,async(p,run)=>{
  await p.addStyleTag({content:'body>*:not(canvas),#minimap{display:none!important}'})
  await p.waitForFunction(()=>!RC031.current().busy,null,{timeout:120000})
  const setup=await p.evaluate(async()=>{
    const r=RC031,g=r.renderer.getContext(),extension=g.getExtension('WEBGL_debug_renderer_info')
    performance.setResourceTimingBufferSize(4000)
    r.pace.fixed=true
    r.setGrade(0)
    await r.startWalk()
    return {size:[g.drawingBufferWidth,g.drawingBufferHeight],gpu:extension&&g.getParameter(extension.UNMASKED_RENDERER_WEBGL),
      mode:r.current().view,shadow:r.post.shading}
  })
  assert.equal(setup.mode,'walk')
  Object.assign(info,{browser:run.browser,tag,setup,errors:run.errors})
  for(const spec of targets){
    const {key,night}=spec,reference=ref[night?'night':'day']?.views[key]
    const data=await p.evaluate(async({spec,reference,updated})=>{
      const r=RC031,w=r.world,c=r.camera,V=r.THREE.Vector3,walker=r.walker
      if(window.restoreCamera)window.restoreCamera()
      if(window.RealCity)window.RealCity.night(spec.night)
      const station=r.lines.stations.find(t=>t.name==='宿河原')
      // Local station coordinates use the curved railway axis, not a tangent at the station centre.
      const point=([u,h,v])=>{
        const s=station.middle+v,q=r.route.at(s),yaw=r.route.angle(s)
        const x=spec.world?u:q.x+u*Math.cos(yaw),z=spec.world?v:q.z-u*Math.sin(yaw)
        return new V(x,(spec.rail?q.h:r.terrain.at(x,z)-.6)+h,z)
      }
      const eye=reference?new V(...reference.eye):point(spec.eye)
      const axis=reference?new V(...reference.axis):point(spec.target).sub(eye).normalize()
      const target=eye.clone().add(axis)
      const tick=()=>new Promise(done=>requestAnimationFrame(done))
      const turn=Math.atan2(axis.x,axis.z),pitch=-Math.asin(axis.y)
      const floor=r.terrain.at(eye.x,eye.z)-.6
      const move=()=>{walker.far=.35;walker.place(eye.x,floor+.18,eye.z,turn);walker.pitch=pitch}
      const jump=Math.hypot(walker.at.x-eye.x,walker.at.z-eye.z)>80
      move()
      if(jump){await r.prepare(0);w.updateMatrixWorld(true);move()}
      const render=r.post.render
      // Keep the actual town, weather, station, sky and shadow passes. Only pin camera pose at draw.
      r.post.render=function(...args){
        c.position.copy(w.localToWorld(eye.clone()))
        c.lookAt(w.localToWorld(target.clone()))
        c.fov=spec.fov
        c.updateProjectionMatrix();c.updateMatrixWorld()
        return render.apply(this,args)
      }
      window.restoreCamera=()=>{r.post.render=render}
      const name=spec.room&&'data/rooms/'+(spec.room==='lawson'?'store':spec.room)+'.bin'
      const loaded=()=>name&&performance.getEntriesByType('resource').some(e=>e.name.includes(name)&&e.responseEnd>0)
      const until=performance.now()+10000
      for(let i=0;i<(jump?55:28);i++)await tick()
      if(name&&updated&&spec.room!=='lawson'){
        while(!loaded()&&performance.now()<until)await tick()
        for(let i=0;i<12;i++)await tick()
      }
      const fixture=r.shops?.inlaid?.find(t=>t.brand===spec.room)
      return {eye:w.worldToLocal(c.position.clone()).toArray(),
        axis:c.getWorldDirection(new V()).transformDirection(w.matrixWorld.clone().invert()).toArray(),
        fov:c.fov,grade:r.current().grade,night:Boolean(window.rcNight),shadow:r.post.shading,
        room:spec.room||null,roomFetched:!!loaded(),roomShown:fixture?fixture.meshes.every(m=>m.visible):null}
    },{spec,reference,updated})
    if(spec.room){
      const suffix='app/data/rooms/'+(spec.room==='lawson'?'store':spec.room)+'.bin'
      data.roomFetched ||= [...run.requests].some(url=>url.split('?')[0]===suffix)
    }
    assert.equal(data.grade,0,key)
    assert.equal(data.night,night,key)
    assert.equal(data.fov,spec.fov,key)
    if(reference){
      data.delta=Math.max(...['eye','axis'].flatMap(f=>data[f].map((n,i)=>Math.abs(reference[f][i]-n))))
      assert.ok(data.delta<1e-8&&data.fov===reference.fov&&data.shadow===reference.shadow,key)
    }
    info.views[key]=data
    await p.screenshot({path:path.join(dir,tag+'-'+key+'.jpg'),quality:94,timeout:35000})
    fs.writeFileSync(file(tag),JSON.stringify(info,null,2)+'\n')
    console.log(tag,key,'pin',data.delta??'base','room',data.roomFetched,data.roomShown)
  }
  for(const {key,room} of targets)if(updated&&room){
    const row=info.views[key]
    assert.ok(row.roomFetched&&row.roomShown!==false,'Check storefront interior '+key)
  }
},{width:1600,height:900}).catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1})
