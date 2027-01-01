const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const out='work/pcx2/tests/'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.error(e.stack))
 await p.goto('http://127.0.0.1:9102/course.html?playtest=1')
 await p.waitForFunction(()=>window.runCourse!=null,null,{timeout:30000})
 const tests={}
 for(const [key,g,v,a] of [['full',0,104.8,'brake'],['low',0,30,'brake'],['mid',0,60,'brake'],['up',.06,60,'brake'],['down',-.06,60,'brake'],['release',0,60,'coast'],['slowTurn',0,10,'turn'],['fastTurn',0,95,'turn'],['end',0,104.8,'barrier']]){
  const r=tests[key]=await p.evaluate(([g,v,a])=>runCourse(g,v,a),[g,v,a])
  console.log(key,r.peak.toFixed(2),r.braking?.toFixed(2),r.contact,r.blocked,r.angle.toFixed(3),r.meter?.speed)
  fs.writeFileSync(out+'course.json',JSON.stringify(tests))
  if(key==='end'||key==='full')await p.screenshot({path:out+key+'.jpg',quality:90})
 }
 assert.ok(tests.full.peak>=100&&tests.full.peak<=105.01&&tests.end.blocked&&tests.end.z<=1999)
 assert.ok(tests.up.braking<tests.mid.braking&&tests.down.braking>tests.mid.braking&&tests.mid.braking>tests.low.braking)
 assert.ok(Math.abs(tests.slowTurn.angle)>Math.abs(tests.fastTurn.angle))
 assert.ok(Object.values(tests).every(t=>!t.contact))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
