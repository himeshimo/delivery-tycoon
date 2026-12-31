const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
async function check(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1200,height:820}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'work/native031/comparison/index.html')).href)
  const pairs=await p.locator('#spots button').all()
  assert.equal(pairs.length,7)
  for(const btn of pairs){
   await btn.click()
   assert(await p.evaluate(async()=>{const data=[document.querySelector('#a'),document.querySelector('#b')];await Promise.all(data.map(i=>i.decode()));return data.every(i=>i.naturalWidth===1600)}))
  }
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('video')).every(v=>v.readyState>=1))
  const proof=await p.evaluate(()=>({videos:[...document.querySelectorAll('video')].map(v=>[v.videoWidth,v.duration]),pictures:[...document.images].filter(i=>i.naturalWidth>0).length}))
  assert.deepEqual(errors,[]);assert.equal(proof.pictures,10)
  console.log(proof)
 }finally{await b.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
