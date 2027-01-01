// Run the report from disk with the browser offline. External references are links only.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'), assert=require('node:assert/strict')
async function run(){
  const file=process.argv[2] || path.join(__dirname,'../work/native032r/comparison/index.html')
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(path.resolve(file)).href)
    assert.equal(await p.locator('#site option').count(),17)
    const names=new Set()
    for(let i=0;i<17;i++){
      await p.selectOption('#site',{index:i})
      const pair=await p.locator('#pictures img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
        await img.decode()
        return [img.src.split('/').at(-1),img.naturalWidth,img.naturalHeight]
      })))
      assert.equal(pair.length,2)
      assert.equal(pair[0][0].slice(4),pair[1][0].slice(4))
      for(const [name,w,h] of pair){
        assert.ok(w>=1280 && h>=720)
        names.add(name)
      }
    }
    assert.equal(names.size,34)
    await p.click('#next')
    assert.equal(await p.locator('#site').evaluate(o=>o.selectedIndex),0)
    await p.click('#expand')
    assert.equal(await p.locator('#pictures').getAttribute('class'),'stack')
    await p.click('[data-tab=drive]')
    const duration=await p.locator('video').evaluate(async v=>{
      await v.play()
      v.pause()
      v.currentTime=v.duration/2
      await new Promise(r=>v.addEventListener('seeked',r,{once:true}))
      return v.duration
    })
    assert.ok(duration>8)
    await p.click('[data-tab=perf]')
    assert.equal(await p.locator('#rows tr').count(),5)
    await p.setViewportSize({width:390,height:840})
    for(const tab of ['compare','drive','perf']){
      await p.click('[data-tab='+tab+']')
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,tab)
    }
    assert.deepEqual(errors,[])
    console.log('PASS offline comparison',names.size,'photos, video seconds',duration,'and 5 scenarios')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
