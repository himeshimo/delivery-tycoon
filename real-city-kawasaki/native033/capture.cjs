// Extract the live native Ground inputs after station cuts and upstream marking rules.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const work=path.resolve(__dirname,'../work/native033')
fs.mkdirSync(work,{recursive:true})
async function start(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 const root='http://127.0.0.1:'+(process.argv[2]||9060)+'/'
 try{
  const p=await b.newPage()
  p.on('pageerror',e=>console.error(e.message))
  await p.route('**/*',async r=>{
   const u=r.request().url()
   if(!u.startsWith(root))return r.abort()
   if(!u.includes('/app/ground.js?'))return r.continue()
   const response=await r.fetch(),src=await response.text(),mark='for (const [kind, w, count, oneway, a, b, points] of pieces) {'
   assert.equal(src.split(mark).length,2)
   return r.fulfill({response,body:src.replace(mark,'window.survey={pieces,zebras,centers,terrain}; for(;;) {yield; if(window.endSurvey) break;} '+mark)})
  })
  // Suspend the async construction before downstream models and shaders are needed.
  await p.goto(root+'?test=1',{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.survey,null,{timeout:120000})
  const data=await p.evaluate(()=>{const {pieces,zebras,centers,terrain:t}=survey;return {pieces,zebras,centers:centers.map(q=>[q.x,q.z]),meta:[t.x,t.z,t.cell,t.nx,t.nz,t.unit]}})
  fs.writeFileSync(path.join(work,'pieces.json'),JSON.stringify(data))
  console.log(data.pieces.length,data.zebras.length,data.meta,data.centers.length)
 }finally{await b.close()}
}
start().catch(e=>{console.error(e);process.exitCode=1})
