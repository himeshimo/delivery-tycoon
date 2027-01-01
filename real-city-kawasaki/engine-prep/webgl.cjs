// Offline integration check. Independent page, no real city data, no live server.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const vendor=path.join(__dirname,'../work/native032/fused/vendor/three.module.js')
const js=fs.readFileSync(vendor,'utf8')
assert.match(js,/this\.rcInstances\(camera,object,geometry,drawCount/)
const files=new Map([
  ['/three.js',js],
  ['/portable.mjs',fs.readFileSync(path.join(__dirname,'portable.mjs'),'utf8')],
  ['/visibility.js',fs.readFileSync(path.join(__dirname,'../native032/visibility.js'),'utf8')]
])
async function run(){
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try {
    const page=await browser.newPage({serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const origin='http://127.0.0.1:9039'
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if (u.origin===origin) {
        if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>WebGL check</title>'})
        if(files.has(u.pathname))return route.fulfill({contentType:'text/javascript',body:files.get(u.pathname)})
      }
      errors.push('Blocked request')
      return route.abort()
    })
    await page.goto(origin)
    const result=await page.evaluate(async()=>{
      const [T,{prepareRenderer},hooks]=await Promise.all([import('/three.js'),import('/portable.mjs'),import('/visibility.js')])
      const renderer=new T.WebGLRenderer(), scene=new T.Scene(), camera=new T.PerspectiveCamera(50,1,.1,1000)
      const target=new T.WebGLRenderTarget(64,64)
      renderer.setRenderTarget(target)
      const obj=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),64)
      obj.frustumCulled=false
      for(let i=0;i<obj.count;i++){
        obj.setMatrixAt(i,new T.Matrix4().makeTranslation(i*10,0,-5))
        obj.setColorAt(i,new T.Color([0xff0000,0x00ff00,0x0000ff][i%3]))
      }
      scene.add(obj)
      const sample=(renderer,target)=>x=>{
        camera.position.x=x
        renderer.render(scene,camera)
        const rgba=new Uint8Array(4)
        renderer.readRenderTargetPixels(target,32,32,1,1,rgba)
        return {pixel:Array.from(rgba),triangles:renderer.info.render.triangles}
      }
      const sequence=[0,10,20,999,0]
      const before=sequence.map(sample(renderer,target))
      // Use a fresh renderer so no existing host's callbacks can be replaced.
      target.dispose()
      renderer.dispose()
      const next=new T.WebGLRenderer(), out=new T.WebGLRenderTarget(64,64)
      next.setRenderTarget(out)
      const {plan}=prepareRenderer({T,renderer:next,camera,instanceHook:'rcInstances-v1'},hooks)
      const after=sequence.map(sample(next,out))
      const stats=next.rcVisibility
      obj.dispose()
      obj.geometry.dispose()
      obj.material.dispose()
      out.dispose()
      next.dispose()
      return {revision:T.REVISION,plan,before,after,stats}
    })
    assert.deepEqual(errors,[])
    assert.equal(result.revision,'170')
    assert.equal(result.plan.compact,true)
    assert.deepEqual(result.before.map(s=>s.pixel),result.after.map(s=>s.pixel))
    assert.deepEqual(result.after.map(s=>s.pixel.slice(0,3)),[[255,0,0],[0,255,0],[0,0,255],[0,0,0],[255,0,0]])
    assert.deepEqual(result.before.map(s=>s.triangles),[768,768,768,768,768])
    assert.deepEqual(result.after.map(s=>s.triangles),[12,12,12,0,12])
    console.log('PASS Edge',browser.version(),'r170 WebGL pixel / triangle test',result.stats)
  } finally { await browser.close() }
}
run().catch(error=>{console.error(error);process.exitCode=1})
