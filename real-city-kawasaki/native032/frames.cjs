// Pin optical poses in native world coordinates, including FOV and eye height.
const fs=require('fs'),path=require('path'),{test}=require('../native031/test.cjs')
const dir=path.resolve(__dirname,'../work/native032/tests'),port=+process.argv[2],tag=process.argv[3]
fs.mkdirSync(dir,{recursive:true})
const specs=require('./scenes.json'),file=path.join(dir,'before-world.json')
const reference=tag==='before'?{}:JSON.parse(fs.readFileSync(file,'utf8'))
test(port,async(p,run)=>{
 await p.addScriptTag({path:path.resolve(__dirname,'../native031/position.js')})
 await p.addStyleTag({content:'body>*:not(canvas),#minimap{display:none!important}'})
 await p.evaluate(async()=>{await RC031.startWalk()})
 const data={}
 for(const [key,spec] of Object.entries(specs)){
  const details=await p.evaluate(async({spec,ref})=>{
   const r=RC031,c=r.camera,w=r.world,T=r.THREE
   if(window.resetPose)window.resetPose()
   const point=await standAt(r,spec)
   if(ref){
    const old=r.post.render
    r.post.render=function(...args){
     c.position.copy(w.localToWorld(new T.Vector3(...ref.eye)))
     c.lookAt(w.localToWorld(new T.Vector3(...ref.eye).add(new T.Vector3(...ref.axis))))
     c.fov=ref.fov;c.updateProjectionMatrix();c.updateMatrixWorld()
     return old.apply(this,args)
    }
    window.resetPose=()=>r.post.render=old
   }
   for(let i=0;i<48;i++)await new Promise(requestAnimationFrame)
   return {eye:w.worldToLocal(c.position.clone()).toArray(),axis:c.getWorldDirection(new T.Vector3()).transformDirection(w.matrixWorld.clone().invert()).toArray(),fov:c.fov,feet:r.walker.at.toArray(),address:window.RCViews?.state().address||null,grade:r.current().grade}
  },{spec,ref:reference[key]})
  console.log(tag,key,details.address,details.eye[1].toFixed(2))
  data[key]=details
  await p.screenshot({path:path.join(dir,tag+'-'+key+'.jpg'),quality:95})
  fs.writeFileSync(path.join(dir,tag+'-world.json'),JSON.stringify(data,null,2))
 }
},{width:1600,height:900}).catch(e=>{console.error(e.stack.slice(0,520));process.exitCode=1})
