// Run the pinned upstream through() on R roads, without avatars, WebGL or a network.
// Raw road counts precede the station footprint cuts performed inside Ground.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs'), {join}=require('node:path'), {createHash}=require('node:crypto')
const read=(build,file)=>readFileSync(join(__dirname,'../work',build,'app',file),'utf8').replace(/\r\n/g,'\n')
const r='native032r/fused',u='native032u/fused',up='native032u/baseline'
const source=build=>read(build,'ground.js').match(/^export function through\(roads\) \{[\s\S]*?^\}/m)?.[0]

async function check(){
  const code=source(up)
  assert.equal(createHash('sha256').update(code).digest('hex'),'163d231d6eb1f0decb9022fd1b55b991705da997b6225fdc33dfb08545ec537b')
  assert.equal(source(u),code)
  assert.equal(source(r),undefined)
  for(const build of [up,u]){
    assert.match(read(build,'ground.js'),/through\(marked\)/)
    assert.match(read(build,'streets.js'),/through\(this\.roads\.filter/)
  }
  const {through}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  const raw=read(r,'data/roads.json')
  assert.ok(read(u,'data/roads.json')===raw,'R road input changed')
  const roads=JSON.parse(raw).roads.flatMap(([kind,width,lanes,,a,b,...steps],index)=>{
    if(!kind)return []
    const points=[]
    let x=0,z=0
    for(let i=0;i<steps.length;i+=2)points.push([(x+=steps[i])/10,(z+=steps[i+1])/10])
    return [{index,points,width:width/10,lanes,trim:[a,b]}]
  })
  // lineHigh looks down on this road join north of the railway crossing.
  const ends=[]
  for(const road of roads)for(const side of [0,1]){
    const [x,z]=road.points.at(-side)
    if(Math.hypot(x+8366,z+6821.9)<1.3)ends.push({road,side})
  }
  const details=()=>ends.map(({road,side})=>[road.index,road.width,road.lanes,road.trim[side]/10])
  const before=details(),initial=roads.flatMap(t=>t.trim)
  assert.deepEqual(before,[[11562,7.4,2,4.5],[11563,7.4,2,4.5],[16286,3.6,1,4.5]])
  through(roads)
  const after=details(),processed=roads.flatMap(t=>t.trim)
  assert.deepEqual(after,[[11562,7.4,2,0],[11563,7.4,2,0],[16286,3.6,1,4.5]])
  assert.ok(processed.every((v,i)=>v===initial[i]||v===0))
  through(roads)
  assert.deepEqual(roads.flatMap(t=>t.trim),processed)
  // A side road as wide as the straight road must still cut the lines.
  const control=ends.map(({road})=>({...road,width:7.4,trim:[45,45]}))
  through(control)
  assert.ok(control.every((road,i)=>road.trim[ends[i].side]===45))
  const cleared=processed.filter((v,i)=>v!==initial[i]).length
  console.log('PASS through()',JSON.stringify({roads:roads.length,clearedBeforeStationCuts:cleared,before,after}))
}
check().catch(e=>{console.error(e.message.slice(0,650));process.exitCode=1})
