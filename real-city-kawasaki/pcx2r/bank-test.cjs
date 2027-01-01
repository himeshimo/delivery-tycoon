// Run against the camera preview only. Use an empty Edge profile, never a player's profile.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const base='http://127.0.0.1:9104/',course=base+'course.html?playtest=1'
const out='work/pcx2r/camera-tests/'
fs.mkdirSync(out,{recursive:true})
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'kawasaki-camera-'))
const open=()=>chromium.launchPersistentContext(profile,{channel:'msedge',headless:true,viewport:{width:1280,height:720}})
const control='select[name=cameraBank]',errors=[]
function inspect(p){
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
}
async function run(){
  let ctx=await open()
  const result={}
  try{
    let p=ctx.pages()[0];inspect(p)
    await p.goto(course);await p.waitForSelector(control)
    await p.waitForFunction(()=>!!window.runCourse)
    assert.equal(await p.inputValue(control),'on')
    await p.selectOption(control,'off')
    await ctx.close()
    ctx=await open()
    p=ctx.pages()[0];inspect(p)
    // Read private state only in this isolated validation page.
    await p.route('**/app/vehicle/course.js',async route=>{
      const response=await route.fetch()
      await route.fulfill({response,body:await response.text()+'\nwindow.sampleCamera=()=>({w,bike,camera})'})
    })
    await p.goto(course);await p.waitForSelector(control)
    await p.waitForFunction(()=>!!window.runCourse)
    assert.equal(await p.inputValue(control),'off')
    result.restarted=true
    const turn=async value=>{
      await p.selectOption(control,value)
      // Start with fresh suspension and steering nodes on both runs.
      await p.reload()
      await p.waitForFunction(()=>!!window.runCourse && !!window.sampleCamera)
      assert.equal(await p.inputValue(control),value)
      return p.evaluate(async()=>{
        const r=await runCourse(.06,16,'turn')
        const {w,bike,camera}=sampleCamera()
        const e=camera.matrixWorld.elements
        return {roll:Math.atan2(e[1],e[5]),state:{x:w.at.x,z:w.at.z,face:w.face,lean:w.lean,
          attitude:bike.lean.quaternion.toArray(),steer:w.bend,front:bike.contact.front,rear:bike.contact.rear,
          valid:bike.contact.valid,contact:r.contact,rows:r.rows,meter:r.meter.speed}}
      })
    }
    const off=await turn('off'),on=await turn('on')
    assert.deepEqual(off.state,on.state)
    assert.ok(Math.abs(off.state.lean)>.01&&off.state.valid&&off.state.contact===0)
    assert.ok(Math.abs(off.roll)<1e-6&&Math.abs(on.roll-on.state.lean*.16)<1e-6)
    result.course={off:off.roll,on:on.roll,lean:on.state.lean,ground:on.state.valid}
    console.log('course',result.course)
    await p.selectOption(control,'off')
    await p.goto(base+'?playtest=1',{waitUntil:'domcontentloaded',timeout:180000})
    await p.waitForFunction(()=>document.body.dataset.ready==='1'&&window.RideKit,null,{timeout:260000})
    const wait=ms=>p.waitForTimeout(ms)
    const key=k=>p.keyboard.press(k)
    const mode=async m=>{
      await p.waitForFunction(m=>RCViews.state().mode===m&&!RCViews.state().changing,m)
      await wait(300)
    }
    const shot=name=>p.screenshot({path:out+name+'.jpg',quality:91})
    const setting=async(expected,next)=>{
      await p.locator('#ride-menu').click()
      assert.equal(await p.inputValue(control),expected)
      const other=()=>p.evaluate(()=>JSON.stringify(RideKit.settings))
      const before=await other()
      await p.selectOption(control,next)
      assert.equal(await other(),before)
      assert.equal(await p.locator('[data-bank] [role=status]').isVisible(),false)
      assert.equal(await p.evaluate(()=>localStorage.getItem('real-city:vehicle:camera-bank:1')),next)
      if(next==='off')await shot('bank-settings')
      await key('Escape')
    }
    await setting('off','on')
    const visit=async()=>{
      assert.ok(await p.evaluate(()=>RCViews.visit('viaduct','ground')))
      await mode('ground');await key('5');await mode('driver')
    }
    await visit()
    const heading=()=>p.evaluate(()=>RCViews.state().heading)
    const h=await heading()
    for(let i=0;i<3;i++){
      await p.mouse.move(240,320);await p.mouse.down();await p.mouse.move(990,320,{steps:6});await p.mouse.up()
    }
    result.look=Math.abs((await heading())-h)
    assert.ok(result.look>2*Math.PI)
    const ride=async(name,k,gain)=>{
      await p.evaluate(()=>{
        window.stats=[]
        const collect=()=>{
          const {walker:w,camera:c}=RC031,e=c.matrixWorld.elements
          if(!window.stats)return
          stats.push({lean:w.lean,bank:w.scooter.lean.rotation.z,roll:Math.atan2(e[1],e[5]),
            speed:w.pace,contact:w.scooter.contact.valid,mirror:RideKit.mirrors.frames})
          requestAnimationFrame(collect)
        }
        requestAnimationFrame(collect)
      })
      await p.keyboard.down('w');await wait(1600);await p.keyboard.down(k);await wait(450)
      await p.keyboard.up(k);await p.keyboard.up('w')
      const row=await p.evaluate(()=>{
        const best=stats.reduce((a,b)=>Math.abs(a.lean)>Math.abs(b.lean)?a:b)
        window.stats=null;return best
      })
      console.log(name,row)
      result[name]=row
      assert.ok(Math.abs(row.lean)>.01&&Math.abs(row.bank)>.01&&row.contact&&row.speed>0)
      assert.ok(Math.abs(row.roll-row.lean*gain)<1e-5)
      await p.keyboard.down('Space');await wait(2300);await p.keyboard.up('Space')
    }
    await visit()
    await ride('driverOn','a',.17)
    await setting('on','off')
    await visit()
    await ride('driverOff','d',0)
    await visit()
    await key('4');await mode('follow');await ride('followOff','a',0)
    for(const [k,m] of [['3','ground'],['1','wide'],['2','district'],['6','free'],['3','ground']]){
      await key(k);await mode(m)
    }
    result.views=true
    const test=await ctx.newPage();inspect(test)
    await test.goto(course);await test.waitForSelector(control);await test.waitForFunction(()=>!!window.runCourse)
    assert.equal(await test.inputValue(control),'off')
    await test.selectOption(control,'on')
    await p.waitForFunction(()=>document.querySelector('select[name=cameraBank]').value==='on')
    result.crossTab=true
    const denied=await ctx.newPage();inspect(denied)
    await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked in test')}}))
    await denied.goto(course);await denied.waitForFunction(()=>!!window.runCourse)
    await denied.selectOption(control,'off')
    assert.equal(await denied.inputValue(control),'off')
    assert.ok(await denied.locator('small[role=status]').isVisible())
    result.denied=true
    assert.deepEqual(errors,[])
    console.log('PASS',result.look,result.views,result.crossTab)
  }finally{
    fs.writeFileSync(out+'bank.json',JSON.stringify({result,errors},null,2))
    await ctx.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
