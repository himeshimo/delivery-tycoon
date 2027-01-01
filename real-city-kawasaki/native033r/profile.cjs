// Extra instrumentation only for diagnostic runs. No CDP tracing in the 9-leg comparison.
const assert=require('node:assert/strict')
async function begin(p,cdp,variant){
 await p.evaluate(variant=>{
  const r=RC031,v=r.renderer
  const save=window.rcEnabled??={rcReuse:v.rcReuse,rcRanges:v.rcRanges,rcScope:v.rcScope}
  for(const [key,option] of Object.entries({rcReuse:'noReuse',rcRanges:'noRanges',rcScope:'noHidden'}))
    v[key]=variant===option?null:save[key]
  window.rcPauseHold=variant==='noHold'
  window.rcPauseAhead=variant==='noAhead'
 },variant)
 const probe=require('./opt-probe.cjs')
 const major=[],minor=[],times=[]
 function trace(chunk){
  for(const e of chunk.value){
   if(e.ph!=='X'||!e.dur||!['MajorGC','MinorGC','V8.GC_SCAVENGER','V8.GC_MARK_COMPACTOR'].includes(e.name))continue
   const a=e.name.includes('Major')||e.name.includes('COMPACT')?major:minor
   if(e.dur<50)continue
   a.push([e.pid,e.tid,e.name,e.ts/1000,e.dur/1000])
  }
 }
 cdp.on('Tracing.dataCollected',trace)
 await cdp.send('Tracing.start',{categories:'v8',transferMode:'ReportEvents'})
 const rd=()=>p.evaluate(()=>{const v=RC031.renderer;return {stats:{...v.rcOpt},build:RC031.terrain.rcBuild,shaders:v.rcPreparation}})
 const before=await rd()
 await probe.start(p)
 return async row=>{
  const info=await probe.stop(p)
  const end=new Promise(ok=>cdp.once('Tracing.tracingComplete',ok))
  await cdp.send('Tracing.end');await end
  cdp.off('Tracing.dataCollected',trace)
  const after=await rd()
  const opt=Object.fromEntries(Object.entries(after.stats).map(([k,v])=>[k,v-before.stats[k]]))
  const gc={}
  for(const [pid,tid,name,t,dur] of major.concat(minor)){
   const a=gc[name]??={count:0,max:0,ms:0}
   a.count++;a.ms+=dur;a.max=Math.max(a.max,dur)
  }
  return {variant,opt,info,gc,build:after.build,shaders:after.shaders}
 }
}
module.exports={begin}
