// Offline checks against the isolated, licensed R build. No GPU or network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {getEventListeners} from 'node:events'

const dir=resolve(process.argv[2] || 'work/native032r/fused')
const source=file=>readFileSync(join(dir,file))
const mod=file=>import('data:text/javascript;base64,'+source(file).toString('base64'))
const T=await mod('vendor/three.module.js')
const calls=[]
const ctx={
  save(){}, restore(){}, scale(){}, fillRect(){}, translate(){}, rotate(){},
  createLinearGradient(){return {addColorStop(){}}},
  beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},roundRect(){},
  drawImage(image,...args){calls.push({image,args})},
  fillText(str,x,y,w){assert.ok(Number.isFinite(x+y+w)&&w>0);calls.push({str})}
}
globalThis.window=new EventTarget()
globalThis.document={createElement(){return {getContext(){return ctx}}}}
globalThis.Image=class {
  set src(url) {
    const png=Buffer.from(url.split(',')[1],'base64')
    this.naturalWidth=this.width=png.readUInt32BE(16)
    this.naturalHeight=this.height=png.readUInt32BE(20)
  }
  async decode() {}
}
await mod('app/station-art.js')
const art=window.StationArt
await art.ready
const face=(key)=>{
  const group=new T.Group()
  const kit=art.mount(T,p=>p,()=>{})
  kit.panel(group,(x,y,z)=>[x,z,-y],key,0,0,0,5,.7,.03,0x28231f,-.057)
  return {group,kit}
}
const n=face('odNorth'),s=face('odYuen')
const day=s.group.children[0].material.map
for (const on of [false,true,false]) {
  n.kit.update(on);s.kit.update(on)
  assert.equal(n.group.children[0].material.color.getHex(),0)
  assert.equal(s.group.children[0].material.color.getHex(),on?0xffffff:0)
  assert.equal(s.group.children[1].visible,on)
  assert.equal(s.group.children[0].material.map===day,!on)
}
const {gateFace,trackFace,footbridge,stationFace}=await import(pathToFileURL(join(dir,'app/rail-kawasaki.mjs')))
const panel=(w,h,draw)=>{
  assert.ok(w>0&&w<=2560&&h>0)
  draw(ctx,w,h)
  return new T.MeshBasicMaterial()
}
for(const [name,w,h,logo] of [['jrEntry',11,.74,'jrWall'],['jrExit',11,.74,'odGlass'],['odEntry',8,.72,'odGlass'],['odExit',8,.72,'jrWall']]){
  calls.length=0
  const material=gateFace(panel,name,w,h)
  const stamps=calls.filter(c=>c.image)
  assert.equal(stamps.length,1)
  assert.equal(stamps[0].image,art.logoSource(logo))
  const [x,y,sx,sy]=stamps[0].args
  assert.ok(x>=0&&y>=0&&x+sx<=stamps[0].image.width&&y+sy<=stamps[0].image.height)
  if(name.endsWith('Entry')) {
    const labels=calls.map(c=>c.str)
    assert.ok(labels.includes(name==='jrEntry'?'JN':'OH'))
    assert.ok(labels.includes(name==='jrEntry'?'14':'18'))
  }
  assert.equal(material.color.r,.88)
  window.rcNight=true;window.dispatchEvent(new Event('rc-light'))
  assert.equal(material.color.r,1.08)
  window.rcNight=false
  material.dispose()
}
trackFace(panel,'1・2','小田原方面','for Odawara').dispose()
footbridge(panel,'北口','left').dispose()
assert.equal(getEventListeners(window,'rc-light').length,0)
const sample={name:'登戸',mark:'OH',names:{登戸:['18','のぼりと','Noborito']}}
for(const [look,code] of [[undefined,'JN14'],[sample,'OH18'],[{mark:'KK'},undefined]]) {
  const native=(...args)=>({args,userData:{}})
  const mat=stationFace(native,'登戸','A','B','right',look,{登戸:['14','のぼりと','Noborito']})
  assert.deepEqual(mat.args,['登戸','A','B','right',look])
  assert.equal(mat.userData.railSign?.number,code)
}
console.log('PASS north and south masks (day/night/day), gate marks, track and exit, native sign forwarding, listener cleanup')
