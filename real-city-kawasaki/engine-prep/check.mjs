// From the Kawasaki module, run node engine-prep/check.mjs [--local] [--tokachi path].
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {parseArgs} from 'node:util'
import {bindRegion,prepareRenderer,renderPlan,selectArtwork} from './portable.mjs'
import {kawasaki,tokachi} from './regions.mjs'
import {summarize,frameTrial,traceSummary} from './performance.mjs'

const {values} = parseArgs({options:{local:{type:'boolean'},tokachi:{type:'string'}}})
const path = name => new URL('../'+name,import.meta.url)
const read = name => readFileSync(path(name),'utf8')
const json = name => JSON.parse(read(name))
const a = {x:-12,z:0}, b = {x:81,z:7}
const label = (x,z) => x < 0 ? 'west' : z > 0 ? 'east' : ''
const local = kawasaki({spots:{station:['','','road',a.x,a.z]}, places:{at:label}})
const remote = tokachi({stops:[['','',[0,0,0,0,0,0],[a.x,2,a.z,1,2,3]]], initial:0, address:{lookup:label}})
for (const city of [local,remote]) {
  assert.deepEqual(city.initialFocus(),a)
  assert.deepEqual(city.locate(a,b),{body:a,centre:a,labelAt:a,label:'west'})
  assert.equal(city.locate({x:0,z:0}).label,null)
  assert.throws(()=>city.locate(a,{x:Infinity,z:0},true))
}
assert.deepEqual(local.locate(a,b,true),{body:a,centre:b,labelAt:a,label:'west'})
assert.deepEqual(remote.locate(a,b,true),{body:a,centre:b,labelAt:b,label:'east'})
assert.deepEqual(remote.locateFromView(a,[81,7],true),remote.locate(a,b,true))
assert.throws(()=>remote.locateFromView(a,[81],true))
for (const label of ['住所データ外','市町村境界付近','地区（町字境界付近）']) {
  const adapter=tokachi({address:{lookup:()=>label}})
  assert.equal(adapter.locateFromView(a,null,false).label,label==='住所データ外'?null:label)
}
assert.throws(()=>bindRegion({airAddress:'player'}))
assert.throws(()=>tokachi({stops:[]}).initialFocus())
const byRail = kawasaki({spots:{station:['','S','L',5,3]}, lineFor:id=>{
  assert.equal(id,'L')
  return {lines:{stations:[{name:'S',middle:11}]},route:{at:s=>({x:s,z:8}),angle:()=>Math.PI/2}}
}})
assert.deepEqual(byRail.initialFocus(),{x:14,z:3})
const faces = {preferred:{id:'A',allowed:{personal:true}},fallback:{id:'B',allowed:{public:true}}}
assert.equal(selectArtwork(faces,'personal'),'A')
assert.equal(selectArtwork(faces,'public'),'B')
assert.equal(selectArtwork({preferred:faces.preferred},'public'),null)
assert.throws(()=>selectArtwork(faces,'unknown'))
const available = {revision:'170',instanceHook:'rcInstances-v1',cascades:4,shadowOwner:'available'}
assert.deepEqual(renderPlan(available),{compact:true,schedule:true,precompile:false})
assert.equal(renderPlan({...available,instanceHook:null}).compact,false)
assert.equal(renderPlan({...available,cascades:3}).schedule,false)
assert.equal(renderPlan({...available,shadowOwner:'host'}).schedule,false)
for (const version of [160,'170dev',171,undefined]) {
  assert.deepEqual(renderPlan({...available,revision:version}),{compact:false,schedule:false,precompile:false})
}
const stock = Object.freeze({shadowMap:{autoUpdate:false},compileAsync(){}})
const unmodified = prepareRenderer({T:{REVISION:'160'},renderer:stock,csm:{lights:[{},{},{}]},shadowOwner:'available'})
assert.deepEqual(unmodified,{plan:{compact:false,schedule:false,precompile:true},refresh:null})
assert.equal(prepareRenderer({T:{REVISION:170},renderer:stock,csm:{lights:[{},{},{},{}]},shadowOwner:'available'}).refresh,null)
assert.deepEqual(summarize([...Array(99).fill(10),110]),{frames:100,fps:1e5/1100,low:1000/110,maxMs:110,p95ms:10,over100:1})
assert.equal(summarize([...Array(99).fill(10),30,50]).low,25)
for (const invalid of [[],[0],[NaN],[-1],[Infinity]]) assert.throws(()=>summarize(invalid))
const clock = frameTrial(2)
assert.throws(()=>clock.finish())
clock.tick(0)
assert.throws(()=>clock.tick(0))
assert.throws(()=>clock.tick(10,65536))
assert.equal(clock.tick(10,5),false)
assert.equal(clock.tick(210,6),true)
assert.equal(clock.finish().worstFrame,2)
assert.equal(clock.finish().stageAtEnd,6)
assert.deepEqual(traceSummary({begin:0,ready:20,spans:[
  {name:'decode',start:5,end:40},{name:'upload',start:12,end:320}
]},clock.finish()),{readyMs:20,tasks:[
  {name:'decode',startupMs:15,worstOverlapMs:30},{name:'upload',startupMs:8,worstOverlapMs:198}
]})
assert.throws(()=>traceSummary({begin:3,ready:2,spans:[]},clock.finish()))
assert.throws(()=>clock.tick(220))
console.log('PASS region inputs, address targets, artwork permissions, renderer guards, frame statistics')

if (values.local) {
  const dir='work/native032/fused/', app=dir+'app/'
  // Use the exact release modules. No WebGL context or temporary file is needed.
  const loadES = file => import('data:text/javascript;base64,'+readFileSync(path(file)).toString('base64'))
  const T = await loadES(dir+'vendor/three.module.js')
  assert.equal(T.REVISION,'170')
  assert.match(read(dir+'vendor/three.module.js'),/this\.rcInstances\(camera,object,geometry,drawCount/)
  assert.equal(read(app+'visibility.js'),read('native032/visibility.js'))
  const hooks=await loadES(app+'visibility.js')
  const renderer={}, camera=new T.PerspectiveCamera(50,1,.1,1000)
  const csm={lights:Array.from({length:4},()=>({shadow:{}}))}
  const host={...available,T,renderer,csm,camera}
  const {plan,refresh}=prepareRenderer(host,hooks)
  assert.ok(plan.compact && plan.schedule)
  assert.equal(prepareRenderer(host,hooks).refresh,null)
  const geo=new T.BoxGeometry(1,1,1), obj=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),3)
  const ids=new T.InstancedBufferAttribute(new Float32Array([5,6,7]),1)
  geo.setAttribute('label',ids)
  for(const [i,x] of [0,200,-200].entries()) {
    obj.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,-5))
    obj.setColorAt(i,new T.Color(i+1,0,0))
  }
  const inputs=[obj.instanceMatrix,obj.instanceColor,ids], originals=inputs.map(i=>i.array.slice())
  for (const [x,wanted,index] of [[0,1,0],[200,1,1],[-200,1,2],[500,0,null]]) {
    camera.position.x=x
    camera.updateMatrixWorld()
    const sent=[]
    const n=renderer.rcInstances(camera,obj,geo,1000,attr=>sent.push(attr.array[attr===obj.instanceMatrix?12:0]))
    assert.equal(n,wanted)
    assert.deepEqual(sent,index===null?[]:[x,index+1,index+5])
    assert.deepEqual(inputs.map(i=>i.array),originals)
    assert.equal(obj.count,3)
  }
  const small=new T.InstancedMesh(geo,obj.material,2)
  assert.equal(renderer.rcInstances(camera,small,geo,4,()=>assert.fail()),2)
  assert.equal(csm.lights[0].shadow.autoUpdate,true)
  const due=(seconds,turn=0)=>{refresh(seconds,turn);return csm.lights.slice(1).map(i=>i.shadow.needsUpdate)}
  assert.deepEqual(due(0),[true,true,true])
  assert.deepEqual(due(.01),[false,false,false])
  assert.deepEqual(due(.10),[true,false,false])
  assert.deepEqual(due(.11,1),[true,true,true])
  console.log('PASS r170 release instance selection, CPU arrays, shadow clocks (CPU only)')

  const results=json('native032/results.json')
  for (const [field,file] of [['base','paired031'],['preview','final032']]) {
    const trials=json('work/native032/tests/'+file+'.json').cases
    for (const key of ['station','road','inside','wide','ride']) {
      const {times}=trials[key].perf, expected=results[field][key]
      assert.equal(times.length,360)
      const stats=summarize(times)
      for (const k of ['fps','low','maxMs','p95ms','over100']) {
        assert.ok(Math.abs(stats[k]-expected[k])<.00501,field+' '+key+' '+k)
      }
      if(field==='preview' && key==='station') {
        assert.equal(times.indexOf(stats.maxMs)+1,40)
        const trial=frameTrial(times.length)
        let now=0
        trial.tick(now)
        for(const ms of times)trial.tick(now+=ms)
        assert.equal(trial.finish().worstFrame,40)
        assert.ok(Math.abs(trial.finish().maxMs-673.2)<.01)
      }
    }
  }
  console.log('PASS 10 x 360 saved intervals vs results, station hitch #40')

  const {Places}=await loadES(app+'places.js')
  const places=new Places(json(app+'data/places.json'))
  const [x,,z]=results.preview.station.pose
  assert.match(places.at(x,z),/登戸/)
  assert.equal(places.at(1e7,0),'')
  const names=readdirSync(path(app+'logos/')).sort()
  assert.equal(names.length,32)
  assert.deepEqual(names,readdirSync(path('work/native031/ref/app/logos/')).sort())
  const sha=file=>createHash('sha256').update(readFileSync(path(file))).digest('hex')
  for(const name of names)assert.equal(sha('work/native031/ref/app/logos/'+name),sha(app+'logos/'+name))
  console.log('PASS release address grid and 32 original artwork hashes')
}

if (values.tokachi) {
  // Never run code from the other room. Only read objects in the pinned revision.
  const ref='a04133ae62c2daf771afa87c1717b65fab4cbf6e'
  const source = name => execFileSync('git',['-C',values.tokachi,'show',ref+':real-city-tokachi/'+name],
    {encoding:'utf8',maxBuffer:8*1024*1024})
  const geo=JSON.parse(source('geo17/tokachi.json'))
  assert.equal(geo.version,1)
  assert.equal(geo.frame.tile,210)
  assert.deepEqual(geo.frame.scale,[81650,-111094])
  assert.equal(Object.keys(geo.layers).length,10)
  assert.match(source('src/vendor/three.min.js'),/const e="160"/)
  assert.match(source('src/engine16/light.js'),/cascades:\s*3\b/)
  const rows=Array.from(source('src/view.js').matchAll(/^\s*\['[^']+','[^']+',\[[^\]]*\],(\[[\d., -]+\])\]/gm),
    m=>[null,null,null,JSON.parse(m[1])])
  assert.ok(rows.length>=5)
  const starts=rows.map((_,i)=>tokachi({stops:rows,initial:i}).initialFocus())
  assert.deepEqual(starts[0],{x:208.6,z:192.1})
  console.log('PASS read-only Tokachi inputs r160 / 3 shadows / 10 layers /',starts.length,'static rows sampled')
}
