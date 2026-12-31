// Pin poses in local metres in the same detailed walking world.
const {test}=require('../native031/test.cjs'),path=require('path'),fs=require('fs')
const port=+process.argv[2],tag=process.argv[3],dir=path.resolve(__dirname,'../work/native032r/tests')
fs.mkdirSync(dir,{recursive:true})
const original=require('../native032/scenes.json')
const poses={
 bridge:['登戸陸橋','登戸','road',-9548,-7468,-.873,0,-.42],
 approach:['橋の進入方向','登戸','road',-9470,-7535,-.873,0,-.42],
 under:['線路側','登戸','road',-9576,-7446,0,0,-.42],
 north:original.north,close:['遊園北口近接','向ヶ丘遊園','odakyu',-41.5,-9.5,1.570796,-.24,-.42],
 south:original.south,retail:original.retail,life:original.life,market:original.market,
 jr:['JR改札','登戸','jr',-2.5,-24.5,0,-.11,6.4],transfer:['JR乗換','登戸','jr',-2.5,-9,Math.PI,-.11,6.4],
 od:['小田急改札','登戸','odakyu',-8.4,62.9,Math.PI,-.115,5],
 northDark:original.north,southDark:original.south,retailDark:original.retail,marketDark:original.market,
 jrDark:['JR改札','登戸','jr',-2.5,-24.5,0,-.11,6.4]
}
test(port,async(p,run)=>{
 await p.addScriptTag({path:path.resolve(__dirname,'../native031/position.js')})
 await p.addStyleTag({content:'body>*:not(canvas),#minimap{display:none!important}'})
 await p.evaluate(async()=>{await RC031.startWalk()})
 const info={views:{},errors:run.errors}
 const ref=tag==='old'?{}:require(path.join(dir,'old.json')).views
 for(const [key,spec] of Object.entries(poses)){
   if(process.argv[4]&&!process.argv[4].split(',').includes(key))continue
   const data=await p.evaluate(async({key,spec,prev})=>{
    const r=RC031,w=r.world,c=r.camera,V=r.THREE.Vector3,night=key.endsWith('Dark')
    if(window.resetPose)window.resetPose()
    RealCity.night(night)
    await standAt(r,spec)
    const q=r.route.at(558.5),q0=r.route.at(509)
    const fixed={
      bridge:[[-9552,q.g+47,-7387],[q.x,q.g+4,q.z]],
      approach:[[-9440,q.g+22,-7560],[-9559,q.g+6.4,-7460]],
      under:[[q0.x,q0.h+3.4,q0.z],[q.x,q.h+3.7,q.z]]
    }[key]
    if(prev||fixed){
      const eye=new V(...(prev?.eye||fixed[0])),target=prev?eye.clone().add(new V(...prev.axis)):new V(...fixed[1])
      const old=r.post.render
      r.post.render=function(...args){
        c.position.copy(w.localToWorld(eye.clone()))
        c.lookAt(w.localToWorld(target.clone()));c.fov=prev?.fov||50
        c.updateProjectionMatrix();c.updateMatrixWorld()
        return old.apply(this,args)
      }
      window.resetPose=()=>r.post.render=old
    }
    for(let i=0;i<35;i++)await new Promise(requestAnimationFrame)
    const signs={},north=[]
    w.traverse(o=>{const m=o.material;if(m?.userData?.railSign){const {operator,role}=m.userData.railSign,k=operator+' '+role; signs[k]=(signs[k]||0)+1}
      if(o.name?.includes('odNorth'))north.push([o.name,m?.color?.getHex()])})
    const s=window.rcDistrict?.signs
    return {eye:w.worldToLocal(c.position.clone()).toArray(),axis:c.getWorldDirection(new V()).transformDirection(w.matrixWorld.clone().invert()).toArray(),fov:c.fov,night:window.rcNight,grade:r.current().grade,signs,north,shops:s?[s.fronts?.length,s.poles?.length,s.blades?.length,s.atlas]:null}
   },{key,spec,prev:ref[key]})
   info.views[key]=data
   await p.screenshot({path:path.join(dir,tag+'-'+key+'.jpg'),quality:94})
   fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify(info,null,2))
   console.log(key,data.grade,data.night,data.shops)
 }
},{width:1600,height:900}).catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
