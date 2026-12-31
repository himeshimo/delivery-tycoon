// Test the actual release path and keyboard controls. Do not jump while validating movement.
const {test,dir}=require('./test.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const port=+process.argv[2]||8932
test(port,async(p,run)=>{
 const proof={errors:run.errors,elapsed:0,locations:{}},save=()=>fs.writeFileSync(path.join(dir,port+'-play.json'),JSON.stringify(proof,null,2))
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:130000})
 proof.elapsed=Date.now()-run.time
 const screenshot=async name=>{
  await p.waitForTimeout(2600)
  const actual=await p.evaluate(()=>{
   const w=RC031.walker,r=RC031,m=r.renderer.info.memory
   return {feet:w.at.toArray(),riding:w.riding,night:window.rcNight,quality:r.current().grade,materials:r.renderer.info.programs.length,activeCars:r.streetcars.cars.length,geometries:m.geometries,textures:m.textures,shops:!!window.rcShops}
  })
  console.log(name,actual.feet,actual.riding,actual.night,actual.shops)
  proof.locations[name]=actual
  await p.screenshot({path:path.join(dir,port+'-play-'+name+'.jpg'),quality:94})
  proof.resources=run.requests.size
  save()
  return actual
 }
 await screenshot('start')
 await p.keyboard.press('v')
 await screenshot('follow')
 await p.keyboard.press('v')
 await p.locator('#guide').click()
 await p.locator('#credits').click()
 assert(await p.locator('#licenses').isVisible())
 await p.keyboard.press('Escape')
 await p.locator('#guide').click()
 for(const key of ['road','entry','arcade','hall','north','south','shuku']){
  await p.selectOption('#jump',key)
  await p.waitForFunction(()=>!RC031.current().busy,null,{timeout:120000})
  const spot=await screenshot(key)
  if(key==='road'){
   await p.keyboard.press('r')
   await p.keyboard.down('w')
   await p.waitForTimeout(2600)
   await p.keyboard.up('w')
   const end=await screenshot('ride')
   proof.travelled=Math.hypot(...spot.feet.map((v,i)=>v-end.feet[i]))
   await p.keyboard.press('r')
  }
  if(['arcade','north','south'].includes(key)){
   await p.locator('#time').click()
   await screenshot(key+'-night')
   await p.locator('#time').click()
  }
 }
 save()
 assert(proof.travelled>1)
 assert(proof.locations.arcade.shops)
 assert(proof.locations['south-night'].night)
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack?.slice(-600));process.exitCode=1})
