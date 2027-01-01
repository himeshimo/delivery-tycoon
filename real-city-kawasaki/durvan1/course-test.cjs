const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 const p=await b.newPage()
 const results=[]
 try{
  p.on('pageerror',console.error)
  for(const [vehicle,speed] of [['durvan',140],['pcx',98]]){
   await p.goto((process.argv[2]||'http://127.0.0.1:9105/')+'course.html?playtest=1&vehicle='+vehicle)
   await p.waitForFunction(()=>!!window.runCourse)
   const test=await p.evaluate(top=>runCourse(0,top-.001,'brake'),speed)
   console.log(vehicle,test.peak,test.contact,test.braking)
   results.push({vehicle,...test})
   assert.ok(test.peak>speed-.01&&test.peak<speed+.01&&test.contact===0&&test.braking>0)
  }
  fs.writeFileSync('work/durvan1/course.json',JSON.stringify(results))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
