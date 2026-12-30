// Use the five factories without a city, local train simulation, or preloaded data.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true});
  for(const src of ['vendor/three.min','engine/led03','engine/wickets03','engine/escalator03','engine/station-kit03'])
   await p.addScriptTag({path:path.resolve(src+'.js')});
  const result=await p.evaluate(()=>{
   const kit=StationKit03.create(THREE),scene=new THREE.Scene();
   const list=StationKit03.list();
   for(const {id} of list){
    const unit=kit.make(id,{operator:'odakyu',station:'宿河原',rise:3.5,run:6.06});
    scene.add(unit.group);
    unit.update?.(.016)
   }
   kit.led.update(.016,{phase:'night'});
   const n=scene.children.length;
   kit.dispose();
   return {n,remaining:scene.children.length}
  });
  console.log(result);assert.deepEqual(result,{n:5,remaining:0})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
