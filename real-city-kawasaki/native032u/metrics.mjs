// Collect numeric diagnostics for Git. Detailed traces and rendered frames stay local.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {summarize} from '../engine-prep/performance.mjs'
const json=n=>JSON.parse(readFileSync(new URL(n+'.json',import.meta.url),'utf8'))
const get=n=>json('../work/native032u/tests/'+n),poses=json('poses')
const entries=['old','up','r','u'].map(get)
const [old,up,r,u]=entries
assert.equal(poses.length,18)
let error=0,frames=0
for(const build of entries){
  assert.equal(build.browser,old.browser)
  assert.deepEqual(build.setup,old.setup)
  assert.deepEqual(build.errors,[])
  const isNative=build===old||build===up
  const rows=poses.filter(x=>!x.night||!isNative)
  assert.equal(Object.keys(build.views).length,rows.length)
  for(const {key,night,fov,room} of rows){
    const a=build.views[key],b=(night?r:old).views[key]
    assert.equal(a.grade,0)
    assert.ok(a.shadow&&a.night===night&&a.fov===fov,key)
    for(const k of ['eye','axis'])a[k].forEach((n,i)=>{error=Math.max(error,Math.abs(n-b[k][i]))})
    if(room&&(build===u||build===up))assert.ok(a.roomFetched&&(!isNative?a.roomShown===true:true),key)
    ++frames
  }
}
assert.ok(error<1e-8)
console.log('Matched cameras',frames,error)
const round=v=>+v.toFixed(2)
const fixed=['station','road','inside','wide','ride']
const full=[...fixed,'shuku','post','grocery']
function compare(a,b,keys){
  const result={}
  for(const [id,run] of [['r',a],['u',b]]){
    assert.ok(run.n===360&&run.browser===old.browser&&!run.errors.length)
    const perf=result[id]={readyMs:run.ms,requests:run.requests}
    for(const k of keys){
      const x=run.cases[k],ref=a.cases[k],p=x.perf,m=x.monitor
      assert.equal(p.times.length,360)
      assert.ok(x.setup.shading&&x.setup.grade===0)
      assert.equal(x.setup.gpu,old.setup.gpu)
      assert.deepEqual(x.setup.size,old.setup.size)
      assert.deepEqual(x.setup.pose.pose,ref.setup.pose.pose)
      const stats=summarize(p.times)
      assert.ok(Math.abs(stats.fps-p.average)<.0001 && Math.abs(stats.low-p.low)<.0001)
      const gpu=m.gpu.map(t=>t.split(',').map(x=>parseFloat(x)))
      perf[k]={fps:round(stats.fps),low:round(stats.low),maxMs:round(stats.maxMs),
        over100:stats.over100,p95:round(stats.p95ms),calls:x.calls,triangles:x.tri,
        moveM:round(p.move),renderMs:round(x.ms),jsMiB:round(m.post.JSHeapUsedSize/1048576),
        mainBusy:round(100*m.mainThreadBusy),gpuPct:gpu.length?round(gpu.reduce((s,r)=>s+r[1],0)/gpu.length):null,
        maxVideoMiB:gpu.length?Math.max(...gpu.map(r=>r[2])):null}
    }
  }
  console.log('Ready',a.ms,b.ms)
  for(const k of keys)console.log(k,...['r','u'].map(t=>{const p=result[t][k];return [p.fps,p.low,p.maxMs,p.over100].join('/')}))
  return result
}
const initial=compare(json('../work/native032/tests/updateR'),json('../work/native032/tests/updateU'),fixed)
const observations={browser:old.browser,setup:old.setup,frames,error,initial,walks:{}}
for(const name of ['jr','west','north','shuku']){
  const x=json('../work/native031/walk032u/'+(name==='jr'?'':name+'-')+'report')
  assert.ok(x.success&&!x.external.length&&!x.errors.length,name)
  observations.walks[name]={passed:x.success,distance:x.distance,checks:x.checks}
}
const controls=get('controls'),{setup,result}=get('cross-run')
const list=['ground','district','free','wide','driver','follow','map','north','south','night','shuku','arcade','hall']
for(const k of list)assert.ok(controls.states[k],k)
assert.ok(controls.lift>.25&&controls.ride>2&&controls.states.map.mapOpen&&!controls.errors.length)
assert.ok(controls.states.shuku.address.includes('宿河原')&&controls.states.ground.address.includes('登戸'))
assert.ok(controls.assets.fonts.every(([,count,ok])=>count>0&&ok))
assert.deepEqual(controls.assets.interfaces,[7,4,2,'ready'])
assert.ok(setup.dead+setup.gates+setup.nearCrossings.length===0&&result.shared>0&&result.maxGap<.25)
observations.controls={moved:round(controls.ride),lift:round(controls.lift),frames:controls.frames,
  addresses:Object.fromEntries(list.map(k=>[k,controls.states[k].address])),assets:controls.assets}
observations.bridge={segments:setup.lanes,gates:setup.gates,blocked:setup.dead,deckM:setup.crossingHeight,railM:setup.rail,
  sharedFrames:result.shared,travel:round(result.travel),otherCar:round(result.carEnd-result.carStart),maxGap:result.maxGap}
observations.paired=compare(get('district-9052'),get('district-9053'),full)
writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(observations,null,2)+'\n')
console.log('PASS four builds, eight measurements, controls, station routes and road bridge')
