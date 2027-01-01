const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const out='work/pcx2r/tests/'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 await p.goto('http://127.0.0.1:9103/course.html?playtest=1')
 await p.waitForFunction(()=>window.runCourse!=null,null,{timeout:30000})
 const tests={}
 for(const [key,g,v,a] of [['full',0,97.8,'brake'],['low',0,30,'brake'],['mid',0,60,'brake'],['up',.06,60,'brake'],['down',-.06,60,'brake'],['release',0,60,'coast'],['slowTurn',0,10,'turn'],['fastTurn',0,95,'turn'],['end',0,97.8,'barrier']]){
  const r=tests[key]=await p.evaluate(([g,v,a])=>runCourse(g,v,a),[g,v,a])
  console.log(key,r.peak.toFixed(2),r.braking?.toFixed(2),r.contact,r.blocked,r.angle.toFixed(3),r.meter?.speed)
  fs.writeFileSync(out+'course.json',JSON.stringify(tests))
  if(key==='end'||key==='full')await p.screenshot({path:out+key+'.jpg',quality:90})
 }
 assert.ok(tests.full.peak>=97.8&&tests.full.peak<=98.001&&tests.end.blocked&&tests.end.z<=1999)
 assert.ok(tests.end.peak<=98.001&&tests.end.peak>97.99)
 assert.ok(tests.up.braking<tests.mid.braking&&tests.down.braking>tests.mid.braking&&tests.mid.braking>tests.low.braking)
 assert.ok(Math.abs(tests.slowTurn.angle)>Math.abs(tests.fastTurn.angle)&&Math.abs(tests.fastTurn.angle)>0)
 assert.ok(Math.abs(tests.fastTurn.lean)>.05&&Math.abs(tests.slowTurn.lean)>.05)
 assert.deepEqual(errors,[])
 assert.ok(Object.values(tests).every(t=>!t.contact))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
