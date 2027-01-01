const path=require('path'), fs=require('fs'), assert=require('assert/strict')
const {pathToFileURL}=require('url'), {chromium}=require('playwright')
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../work/native032/comparison'))
async function verify(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1520,height:973}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
  async function ready(n){
   await p.waitForFunction(n=>document.images.length===n&&[...document.images].every(i=>i.complete&&i.naturalWidth===1600),n,{timeout:12000})
  }
  await ready(4)
  assert.equal(await p.locator('#selector').inputValue(),'1')
  await p.screenshot({path:path.join(dir,'overview.jpg'),quality:90,fullPage:true})
  for(const [tab,count] of [['compare',4],['normal',1]]){
   await p.click('#'+tab)
   assert.equal(await p.locator('#selector option').count(),13)
   for(let i=0;i<13;i++){
    await p.selectOption('#selector',String(i))
    await ready(count)
   }
  }
  await p.click('#compare')
  await p.click('[data-mode=pair]')
  await p.selectOption('#source','legacy')
  await ready(2)
  await p.click('[data-mode=stack]')
  await p.selectOption('#source','nambu')
  await ready(2)
  await p.setViewportSize({width:390,height:844})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  for(const file of ['walk.mp4','controls.mp4']){
   assert(fs.statSync(path.join(dir,file)).size>1e6)
   assert.equal(await p.locator('a[href="'+file+'"]').count(),1)
  }
  assert.deepEqual(errors,[])
  console.log('65 images, 2 video paths, 3 layouts, narrow viewport OK')
 }finally{await b.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
