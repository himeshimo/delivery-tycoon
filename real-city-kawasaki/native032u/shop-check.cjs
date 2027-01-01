// Run from real-city-kawasaki after build.py. Only read the local personal build.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const work = path.resolve(__dirname, '../work/native032u')
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(work, 'fused')
const read = name => fs.readFileSync(path.join(root, 'app', name), 'utf8').replaceAll('\r\n','\n')
const data = name => JSON.parse(read('data/'+name+'.json'))
const load = src => import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const part = (src, a, b) => {
  const start=src.indexOf(a), end=src.indexOf(b,start)
  assert.ok(start >= 0 && end > start, a)
  return src.slice(start,end)
}
function unchanged(file) {
  const local=fs.readFileSync(path.join(root,'app',file))
  assert.ok(local.equals(fs.readFileSync(path.join(work,'input/app',file))),file)
  return local.length
}

async function test() {
  unchanged('data/storefronts.json')
  unchanged('data/storefronts-cut.json')
  const {cut,drop,add}=data('storefronts-cut')
  const filter=read('cut.js')
  const {kept,carve}=await load('const {cut,drop}='+JSON.stringify({cut,drop})+';\n'+
    filter.slice(filter.indexOf('export const carve')))
  const buildings=Object.values(data('buildings')).flat()
  const hits=buildings.filter(b=>Object.hasOwn(cut,b.slice(0,8).join(',')))
  assert.equal(hits.length,18)
  assert.equal(new Set(hits.map(b=>b.slice(0,8).join(','))).size,18)
  assert.equal(carve(hits).length,13)
  const scenery=read('scenery.js')
  assert.match(scenery,/for \(const \[index, source\] of list\.entries\(\)\) for \(const \[code, size, \.\.\.steps\] of carve\(\[source\]\)\)/)
  assert.ok(scenery.includes('front: source.rcFacade') && scenery.includes('tops?.[index]'))
  // Neither an omitted footprint nor a split lot may shift the roof/facade of its neighbour.
  const empty=hits.find(b=>carve([b]).length===0),split=hits.find(b=>carve([b]).length>1)
  assert.ok(empty&&split)
  const ordinary=buildings.find(b=>!hits.includes(b))
  const parcelList=[empty,split,Object.assign([...ordinary],{rcFacade:true})]
  const out=parcelList.flatMap((parcel,i)=>carve([parcel]).map(ring=>[i,!!parcel.rcFacade,ring]))
  assert.deepEqual(out.map(p=>p[2]),carve(parcelList))
  assert.deepEqual(out.at(-1).slice(0,2),[2,true])
  assert.ok(out.slice(0,-1).every(([i,flag])=>i===1&&!flag))
  const shops=read('shops.js')
  assert.match(shops,/data\.items\.filter\(kept\)/)
  const before=JSON.parse(fs.readFileSync(path.join(work,'../native032r/fused/app/data/shops.json'),'utf8'))
  const after=data('shops')
  assert.equal(after.items.length,before.items.length)
  const changed=after.items.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(before.items[i]))
  assert.equal(changed.length,1)
  assert.equal(changed[0][0],'lawson')
  assert.equal(kept(changed[0]),false)
  const hidden=after.items.filter(x=>!kept(x)).map(x=>x[0]).sort()
  assert.deepEqual(hidden,['atm','atm:smbc','atm:yucho','box','lawson','post'])
  assert.deepEqual(add.map(x=>x[0]),['box:0'])
  const station=read('shukugawara.js')
  assert.doesNotMatch(station,/rcApron\(|(?:smbc|familymart)\.svg/)
  assert.match(station,/plaza\(b, street, sign\);/)
  assert.match(station,/storefronts\(b, sign, street\);/)
  const facades=data('storefronts'), src=read('storefronts.js')
  const {cells,patches}=await load(part(src,'const VERSION','const read =')+
    part(src,'function cells(','export function storefronts(')+'export {cells,patches}')
  let shades=0, windows=0
  const rooms=[],boards=new Set()
  for (const [key,shop] of Object.entries(facades)) {
    let count=0
    const step=()=>count++
    for(const box of shop.boxes) cells(box,step)
    for(const [quad,,,uv,bend] of shop.faces) patches(quad,uv,bend,step)
    assert.equal(unchanged('data/storefronts/'+key+'.bin'),count,key)
    shades+=count
    if(shop.room) {rooms.push(shop.room[0]);windows+=shop.open.length}
    for (const [id] of shop.boards) boards.add(id)
  }
  assert.deepEqual(rooms.sort(),['lawson','mybasket','shukupost'])
  assert.equal(windows,9)
  assert.equal(Object.keys(facades).length,13)
  for(const k of ['mybasket','shukupost']) unchanged('data/rooms/'+k+'.bin')
  for(const name of boards) unchanged('signs/'+name+'.webp')
  for(const k of ['lawson_band','smbc_front','post_name','mybasket_letters']) assert.ok(boards.has(k))

  // Inspect real district geometry on a flat test floor. The canvas is a
  // recorder for atlas transfers, not a replacement for the browser comparison.
  const T=await load(fs.readFileSync(path.join(root,'vendor/three.module.js'),'utf8'))
  const {signFaces}=await load(read('rc-shop-faces.js'))
  const {cellUV}=await load('const S=2048;'+part(shops,'const CELLS = ','};')+'};\n'+
    shops.split('\n').find(line=>line.startsWith('export const cellUV')))
  const assets=new Set(['famima','arches','milk','seven'])
  const sheet={image:{width:2048,height:2048},rcLogoStatus:Promise.resolve(assets)}
  const noop=()=>{}, transfers=[]
  const context=new Proxy({
    createLinearGradient:()=>({addColorStop:noop}),
    drawImage:(source,...args)=>{assert.equal(source,sheet.image);transfers.push(args)}
  },{get:(o,k)=>o[k]??noop})
  const {specs}=await load('export '+part(read('rc-shops.js'),'const specs=','};')+'};')
  Object.assign(globalThis,{window:globalThis,shopSheet:()=>sheet,cellUV,signFaces,
    document:{createElement:()=>({getContext:()=>context})},Signage:{ready:Promise.resolve(),paint:()=>true,specs}})
  const {district}=await load(read('rc-district.js').replace(/^import .*$/gm,''))
  const world=new T.Group()
  const update=await district(T,world,{at:()=>20},{adopt:noop})
  const {zones,signs:{fronts,poles,blades,atlas}}=window.rcDistrict
  const panel=zones[2].meshes[1], shader={uniforms:{},fragmentShader:'#include <map_fragment>'}
  panel.material.onBeforeCompile(shader)
  for(const night of [false,true,false]){
    window.rcNight=night
    update({x:-8197,y:20,z:-6662})
    assert.equal(shader.uniforms.signNight.value,+night)
    assert.equal(panel.visible,true)
  }
  assert.equal(fronts.length,7)
  assert.equal(new Set(fronts.map(f=>f.wall)).size,7)
  assert.ok(!fronts.some(f=>f.wall==='3549/0/0'))
  assert.deepEqual(poles.map(f=>f.id).sort(),[3237,5631,6975,9766])
  assert.deepEqual(blades.map(f=>f.id).sort(),[1194,3549])
  assert.equal(atlas,'ready')
  assert.equal(transfers.length,4)
  assert.ok(transfers.flat().every(Number.isFinite))

  // Follow the real railway spline, then compare the old cabinet with the
  // mounting post of the new row in the horizontal plane.
  const {Route}=await load(part(read('curve.js'),'export const hermite',';\n')+';\n'+
    part(read('route.js'),'export class Route','export async function loadRoute'))
  const axis=data('route'),route=new Route({...axis,g:axis.h.map(()=>0)})
  const {at:[u,v],n:[nx,nz],boxes}=facades.row
  const pillar=boxes.find(b=>b[0]<-.45 && b[1]>-.45 && b[2]<4.21 && b[3]>4.21)
  const s=(pillar[0]+pillar[1])/2, d=pillar[5]+.115+.43/2
  const x=u+nz*s+nx*d,z=v-nx*s+nz*d
  const middle=axis.stations.find(([name])=>name==='宿河原')[1]
  const pt=route.at(middle+z),theta=route.angle(middle+z)
  const [cx,,cz]=blades.find(f=>f.id===3549).centre
  const deviation=Math.hypot(cx-pt.x-Math.cos(theta)*x,cz-pt.z+Math.sin(theta)*x)
  assert.ok(deviation<.002)
  // Inlaid interiors use one matrix per shop, while exterior panes follow
  // the curved rail axis. Bound this difference at both ends of every pane.
  const inlaid=Object.keys(facades).filter(name=>facades[name].room).map(name=>({name}))
  const {make}=await load('export function make(SHOPS,THREE){return {'+
    part(shops,'  inlay(at) {','\n  }')+'\n  }\n}}')
  const project=(u,v)=>{
    const a=route.at(middle+v),angle=route.angle(middle+v)
    return [a.x+Math.cos(angle)*u,0,a.z-Math.sin(angle)*u]
  }
  make(facades,T).inlay.call({inlaid},project)
  const paneDeltaM={}
  for(const {name,matrix} of inlaid){
    const {at:[u,v],n:[nx,nz],open}=facades[name]
    paneDeltaM[name]=Math.max(...open.flatMap(([left,right,,,d])=>[left,right].map(s=>{
      const [x,,z]=project(u+nz*s+nx*d,v-nx*s+nz*d)
      const center=new T.Vector3(s,0,d).applyMatrix4(matrix)
      return Math.hypot(x-center.x,z-center.z)
    })))
    assert.ok(paneDeltaM[name]<.05,name)
  }
  console.log('PASS', {cut:hits.length,hidden: hidden.length,facades:Object.keys(facades).length,shades,
    rooms,windows,paneDeltaM,boards:boards.size,fronts:fronts.length,poles:poles.length,blades:blades.length,atlas,
    attachmentPlanDeltaM:deviation,boxes:zones.reduce((n,z)=>n+z.meshes[0].count,0),
    panels:zones.reduce((n,z)=>n+z.meshes[1].geometry.attributes.position.count/4,0)})
}
test().catch(e=>{console.error(e.message.slice(0,250));process.exitCode=1})
