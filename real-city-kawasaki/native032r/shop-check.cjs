// Isolated geometry and UV check on the two personal builds. The 2D canvas
// records draw requests, not pixels. Use the browser comparison for appearance.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const read = name => fs.readFileSync(name,'utf8')
const base = path.resolve(__dirname,'../work/native032/fused')
const next = path.resolve(process.argv[2] || path.join(__dirname,'../work/native032r/fused'))
const load = src => import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))

async function verify(){
  const T = await load(read(base+'/vendor/three.module.js'))
  const {signFaces} = await load(read(next+'/app/rc-shop-faces.js'))
  const upstream = read(next+'/app/shops.js')
  const start = upstream.indexOf('const CELLS = ')
  const limits = upstream.slice(start, upstream.indexOf('};',start)+2)
  const uv = upstream.split('\n').find(s=>s.startsWith('export const cellUV'))
  const {cellUV} = await load('const S=2048;'+limits+uv)
  const assets = new Set(['famima','arches','milk','seven'])
  const sheet = {image:{width:2048,height:2048},rcLogoStatus:Promise.resolve(assets)}
  const noop = ()=>{}, transfers=[]
  const context = new Proxy({
    createLinearGradient:()=>({addColorStop:noop}),
    drawImage:(source,...args)=>{assert.equal(source,sheet.image);transfers.push(args)}
  },{get:(obj,key)=>obj[key]??noop})
  const document = {createElement:()=>({getContext:()=>context})}
  const palette = read(base+'/app/rc-shops.js').split('const specs=')[1].split('};')[0]
  const {specs} = await load('export const specs='+palette+'};')
  const Signage = {ready:Promise.resolve(),paint:()=>true,specs}
  Object.assign(globalThis,{shopSheet:()=>sheet,cellUV,signFaces,Signage,document,window:globalThis})

  async function inspect(root){
    const src = read(root+'/app/rc-district.js').replace(/^import .*$/gm,'')
    const {district} = await load(src), world = new T.Group()
    const update = await district(T,world,{at:()=>20},{adopt:noop})
    const {signs,zones} = window.rcDistrict
    const panel = zones[2].meshes[1], shader={uniforms:{},fragmentShader:'#include <map_fragment>'}
    panel.material.onBeforeCompile(shader)
    for (const night of [false,true,false]){
      window.rcNight=night
      update({x:-8197,y:20,z:-6662})
      assert.equal(shader.uniforms.signNight.value,+night)
      assert.equal(panel.visible,true)
    }
    return {
      signs,
      boxes:zones.reduce((n,z)=>n+z.meshes[0].count,0),
      panels:zones.reduce((n,z)=>n+z.meshes[1].geometry.attributes.position.count/4,0),
      meshes:world.children.length
    }
  }
  const before=await inspect(base), after=await inspect(next)
  assert.equal(before.meshes,after.meshes)
  assert.equal(before.boxes-after.boxes,24)
  assert.equal(before.panels-after.panels,16)
  const {fronts,poles,blades,atlas,badges}=after.signs
  assert.equal(fronts.length,8)
  assert.equal(new Set(fronts.map(s=>s.wall)).size,8)
  assert.deepEqual(poles.map(p=>p.id).sort(),[3237,5631,6975,9766])
  assert.deepEqual(blades.map(p=>p.id).sort(),[1194,3549])
  assert.equal(atlas,'ready')
  assert.deepEqual(new Set(badges),assets)
  assert.equal(transfers.length,4)
  assert(transfers.flat().every(Number.isFinite))
  const audit = signFaces({'1/5/0':'family'})
  assert(audit.front(1,5,3.16,'family'))
  assert(!audit.front(1,5,7.16,'family'))
  assert(!audit.front(1,5,3.16,'lawson'))
  assert(!audit.front(1,4,3.16,'family'))
  console.log(JSON.stringify({before,after},null,2))
}
verify().catch(error=>{console.error(error.message);process.exitCode=1})
