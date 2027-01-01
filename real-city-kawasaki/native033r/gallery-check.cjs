// Validate all comparison combinations after copying the local gallery.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const poses=require('../work/native033r/tests/points.json')
const file=path.resolve(process.argv[2]||'work/native033r/comparison/index.html')
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1400,height:890}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
  await p.context().setOffline(true)
  await p.goto(require('node:url').pathToFileURL(file).href)
  const decode=async selector=>p.locator(selector).evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
   await img.decode()
   if(img.naturalWidth<1000||img.naturalHeight<550)throw Error(img.src)
   return img.src.split('/').at(-1)
  })))
  const count=await p.locator('#point option').count()
  assert.equal(count,30)
  await p.screenshot({path:'work/native033r/tests/home.jpg',quality:90})
  await p.click('#split')
  await p.locator('#cut').fill('36')
  assert.equal(await p.locator('#grid').getAttribute('class'),'wipe')
  await p.click('#split')
  await p.locator('#sections button').last().click()
  let names=new Set()
  for(let i=0;i<count;i++){
   await p.selectOption('#point',{index:i})
   for(const name of await decode('#grid img'))names.add(name)
  }
  assert.equal(names.size,60)
  for(const v of poses)for(const tag of ['r','u'])assert.ok(names.has(tag+'-'+v.key+'.jpg'))
  await p.click('#next')
  assert.equal(await p.locator('#point').inputValue(),'0')
  await p.click('[data-panel=controls]')
  assert.equal(await p.locator('#route option').count(),18)
  let duration=0;for(let j=0;j<4;j++){
  await p.selectOption("#route",{index:j});duration=await p.locator('video').evaluate(async v=>{
    await v.play(); v.pause();v.currentTime=v.duration*.5
    await new Promise(done=>v.addEventListener('seeked',done,{once:true}))
    return v.duration
  })
  assert.ok(duration>3)}
  for(let i=4;i<18;i++){
   await p.selectOption('#route',{index:i})
   const rows=await decode('#capture')
   assert.equal(rows[0],await p.inputValue('#route')+'.jpg')
  }
  await p.click('[data-panel=perf]')
  assert.equal(await p.locator('#numbers tr').count(),3);assert.equal(await p.locator('#allRuns tr').count(),27)
  for(const [trial,num] of [['initial','U1'],['final','U5']]){
   await p.selectOption('#trial',trial)
   assert.equal(await p.locator('#allRuns tr').count(),27)
   assert.ok((await p.locator('#allRuns tr').first().textContent()).includes(num))
   assert.ok((await p.locator('#start').textContent()).includes('GPU'))
  }
  await p.setViewportSize({width:390,height:844})
  for(const tab of ['views','controls','perf']){
   await p.click('[data-panel='+tab+']')
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,tab)
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline',names.size,'scene images, 14 controls, video',duration,'seconds, drive runs')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
