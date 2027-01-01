// All inputs are personal, on-device logs. Export only numeric test summaries.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {summarize} from '../engine-prep/performance.mjs'
const get=name=>JSON.parse(readFileSync(new URL('../work/'+name+'.json',import.meta.url),'utf8'))
const old=get('native032/tests/refineBase'),current=get('native032/tests/refineRelease')
const keys=['station','road','inside','wide','ride']
const round=n=>+n.toFixed(2)
function report(trial){
  assert.equal(trial.n,360)
  assert.equal(trial.errors.length,0)
  const result={browser:trial.browser,readyMs:trial.ms,requests:trial.requests}
  for(const k of keys){
    const x=trial.cases[k], p=x.perf, m=x.monitor
    assert.equal(p.times.length,360)
    assert.equal(x.setup.grade,0)
    assert.equal(x.setup.shading,true)
    assert.deepEqual(x.setup.size,old.cases[k].setup.size)
    assert.deepEqual(x.setup.pose.pose,old.cases[k].setup.pose.pose)
    assert.equal(x.setup.gpu,old.cases[k].setup.gpu)
    const stats=summarize(p.times)
    assert.ok(Math.abs(p.average-stats.fps)<.0001 && Math.abs(p.low-stats.low)<.0001)
    const gpu=m.gpu.map(s=>s.split(',').map(a=>Number.parseFloat(a.trim())))
    result[k]={...Object.fromEntries(Object.entries(stats).map(([a,b])=>[a,round(b)])),
      longestIndex:p.times.indexOf(stats.maxMs)+1,metres:round(p.move),triangles:x.tri,calls:x.calls,
      shadow:x.totals.shadow,mainThreadPct:round(m.mainThreadBusy*100),renderMs:round(x.ms),
      gpuPct:gpu.length?round(gpu.reduce((s,a)=>s+a[1],0)/gpu.length):null,
      vramMiB:gpu.length?Math.max(...gpu.map(a=>a[2])):null,
      jsMiB:round(m.post.JSHeapUsedSize/1048576)}
  }
  return result
}
const images=get('native032r/tests/new'), refs=get('native032r/tests/old')
const matches=Object.keys(images.views)
assert.deepEqual(matches,Object.keys(refs.views))
assert.equal(matches.length,17)
let error=0
for(const key of matches) {
  const v=images.views[key],r=refs.views[key]
  assert.ok(v.fov===r.fov&&v.grade===r.grade&&v.grade===0&&v.night===r.night)
  assert.deepEqual(v.shops,[8,4,2,'ready'])
  if(key==='north'||key==='northDark')assert.ok(v.north.some(([id,c])=>id==='駅名標 / odNorth'&&c===0))
  for(const f of ['eye','axis'])v[f].forEach((n,i)=>{error=Math.max(error,Math.abs(n-r[f][i]))})
}
assert.ok(error<1e-9)
const drive=get('native032r/tests/drive'), crossing=get('native032r/tests/cross-run')
assert.ok(drive.ride.passed&&drive.lookup.pick.road.bridge&&crossing.result.shared>0)
function diagnostic(tag){
  const src=get('native032r/tests/'+tag+'-diagnostic')
  assert.deepEqual(src.errors,[])
  return {frames:src.worst.frames,over100:src.worst.over100,readyMs:round(src.ready),
    hitches:src.hitches.slice(0,2).map(x=>({frame:x.frame,ms:round(x.ms),top:x.top.slice(0,4),tasks:x.tasks.slice(0,6)})),
    stages:src.spans.filter(x=>['shops.settle','forest.yield','land.refresh','overpasses.extend'].includes(x.name))
      .map(x=>({name:x.name,start:round(x.start),ms:round(x.end-x.start)}))}
}
assert.equal(crossing.setup.dead+crossing.setup.gates,0)
assert.equal(drive.ride.missed,0)
assert.deepEqual(drive.errors,[])
const result={baseline:report(old),revision:report(current),comparison:{matches,maxCoordinateError:error},
  diagnostic:{baseline:diagnostic('old'),revision:diagnostic('new')},
  prep:drive.start.programs,driving:{metres:round(drive.ride.travel),maxGapM:drive.ride.gap,brakeFrames:drive.ride.brakeFrames,frames:drive.frames,recordedMs:drive.ms},
  crossingSetup:crossing.setup,bridge:crossing.result,walks:{}}
// Only the original test run has the intermediate build without frontLimit.
if(process.argv.includes('--include-prototype'))result.beforeFollowing=report(get('native032/tests/refineFirst'))
for(const name of ['jr','west','north','shuku']) {
  const x=get('native031/walk032r/'+(name==='jr'?'':name+'-')+'report')
  assert.ok(x.success&&!x.errors.length&&!x.external.length)
  result.walks[name]={distance:x.distance,passed:x.success,checks:x.checks}
}
writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
for(const k of keys)console.log(k, ...[result.baseline[k],result.revision[k]].map(x=>[x.fps,x.low,x.p95ms,x.maxMs,x.over100,x.mainThreadPct,x.renderMs,x.jsMiB,x.vramMiB]))
console.log('PASS',matches.length,'paired cameras. Error:',error)
