// Compare the archived 0.2.4 scene with native 0.3.x poses, without editing the archived HTML.
// node native032/legacy.cjs [--width=1600] [--height=900] [--check] [station north ...]
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const {pathToFileURL} = require('node:url')
const {Script} = require('node:vm')
const args = process.argv.slice(2)
const directory = path.resolve(__dirname,'../work/native032/tests')
const source = path.resolve(__dirname,'../REAL-CITY-0.2.4-Play.html')
const filename = path.join(directory, 'before-world.json')
const number = (key, value) => Number(args.find(a=>a.startsWith('--'+key+'='))?.split('=')[1] || value)
const viewport = {width:number('width',1600),height:number('height',900)}
const check = args.includes('--check')
const hash = data => crypto.createHash('sha256').update(data).digest('hex')
const anchor = 'window.CityDemo={'
const original = fs.readFileSync(source,'utf8')
const digest = hash(original)
const input = JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,''))
const keys = args.filter(a=>!a.startsWith('--'))
const selected = keys.length ? keys : Object.keys(input)
assert(selected.length, 'no input poses')

// The inverse of native031/signs-native.js rcPlaza. Native has +z south.
// Both cameras are y-up, facing the same direction in east/up/south.
// Keep the absolute eye elevation, even when a different model occludes it.
function poseFor(key){
  assert(/^[a-z0-9_-]+$/i.test(key),'unsafe key')
  const {eye,axis,fov}=input[key]
  assert(eye.length===3 && axis.length===3 && [...eye,...axis,fov].every(Number.isFinite),key)
  assert(Math.abs(Math.hypot(...axis)-1)<1e-5 && fov>1 && fov<150,key)
  const px=9195.494+eye[0]*.9992113793544003
  const py=-6767.95-eye[2]*.9999930320398419
  const heading=Math.atan2(axis[0],-axis[2])
  const tilt=Math.atan2(axis[1],Math.hypot(axis[0],axis[2]))
  const back=[(px-9195.494)/.9992113793544003,eye[1],(-6767.95-py)/.9999930320398419]
  assert(back.every((v,i)=>Math.abs(v-eye[i])<1e-6))
  return {id:key,px,py,z:eye[1],heading,tilt,fov}
}

const poseCode = [
  'window.legacyPose=s=>{',
  '  clearTour();setRoad();change(1,false);',
  '  for(const id of ["buildings","roads","rails","enhance"])$(id).checked=true;',
  '  quality();light("day");',
  '  x=s.px;y=s.py;eye=s.z;yaw=s.heading;pitch=s.tilt;',
  '  cam.fov=s.fov;cam.updateProjectionMatrix();',
  '};',
  'window.legacyRead=()=>{',
  '  const p=CityDemo.noboritoInfo();',
  '  return {eye:cam.position.toArray(),axis:p.sight,fov:p.fov,triangles:p.triangles,drawCalls:p.drawCalls,',
  '    heightAboveTerrain:cam.position.y-H(x,y),detail:$("enhance").checked,day:!night,',
  '    size:[renderer.domElement.width,renderer.domElement.height]};',
  '};'
].join('\n')+'\n'
assert.equal(original.split(anchor).length,2,'legacy API anchor')
const html = original.replace(anchor,()=>poseCode+anchor)
const cityCode=html.slice(html.lastIndexOf('function createCity('),html.indexOf('</script>',html.indexOf(anchor)))
assert(cityCode.includes(poseCode) && cityCode.includes('function clearTour('))
new Script(cityCode)
const poses = selected.map(poseFor)

async function capture(){
  const {chromium}=require('playwright')
  const temp=path.join(directory,'.legacy-'+process.pid+'.html')
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const report={source:path.basename(source),sha256:digest,browser:browser.version(),viewport,
    coordinates:'east / elevation / south in local metres, same elevation and optical axis',samples:{}}
  const failures=[]
  let written=false
  try{
    fs.writeFileSync(temp,html,{flag:'wx'});written=true
    const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:1})
    page.on('pageerror',e=>failures.push(e.message))
    page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,240))})
    await page.goto(pathToFileURL(temp).href,{timeout:180000})
    await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:180000})
    await page.addStyleTag({content:'body>*:not(#map),#map>*:not(canvas){display:none!important}'})
    for(const p of poses){
      await page.evaluate(s=>window.legacyPose(s),p)
      await page.waitForTimeout(1000)
      const state=await page.evaluate(async()=>{
        for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
        return window.legacyRead()
      })
      const expected=input[p.id], xyz=[p.px,p.z,-p.py]
      const error=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
      const delta={metres:error(state.eye,xyz),axis:error(state.axis,expected.axis),degrees:Math.abs(state.fov-expected.fov)}
      const match=delta.metres<.001 && delta.axis<1e-5 && delta.degrees<.001 && state.detail && state.day
      assert.deepEqual(state.size,[viewport.width,viewport.height],'viewport mismatch')
      const image='legacy-'+p.id+'.jpg'
      await page.screenshot({path:path.join(directory,image),quality:96})
      report.samples[p.id]={native:expected,legacy:state,image,match,delta}
      console.log(p.id,match?'aligned':'camera mismatch',state.heightAboveTerrain.toFixed(2)+' m AGL',delta)
      if(!match)failures.push('Pose mismatch '+p.id)
    }
  } finally {
    await browser.close()
    if(written)fs.unlinkSync(temp)
    assert.equal(hash(fs.readFileSync(source)),digest)
    fs.writeFileSync(path.join(directory,'legacy-world.json'),JSON.stringify({...report,failures},null,2)+'\n')
  }
  assert.deepEqual(failures,[])
}
if(check)console.log('Legacy camera hook and pose round trip OK',poses.map(p=>p.id))
else capture().catch(error=>{console.error(error);process.exitCode=1})
