// Aggregate automated runs. Do not publish the capture directory or system traces.
const fs=require('node:fs')
const out='work/pcx2r/tests/'
const read=file=>JSON.parse(fs.readFileSync(out+file+'.json','utf8'))
const fmt=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'—'
const mb=x=>Math.round(x/1e6)
const round=(x,n=1)=>fmt(x,n)
for(const name of ['one','two','r']){
 const run=read(name+'-normal')
 console.log(name,run.ready,run.errors.length)
 for(const v of run.tests){
  console.log([v.variant,fmt(v.fps),fmt(v.low),round(v.max),v.stops,round(v.meters),mb(v.after),v.mirror].join(' | '))
 }
}
const diag=read('r-diag')
for(const v of diag.tests){
 const m=v.metrics
 const mean=k=>m[k]?fmt(m[k][1]/m[k][0]):'—'
 const calls=k=>m[k]?Math.round(m[k][3]/m[k][0]):0
 console.log([v.variant,fmt(v.fps),mean('gpu'),mean('gpuRear'),calls('render'),calls('rear'),mean('walker'),mean('audio'),m.compileShader?.[0]||0,m.linkProgram?.[0]||0].join(' | '))
}
if(!fs.existsSync(out+'city.json'))process.exit(0)
const city=read('city'),runs=city.stability||[]
console.log('city',city.done,city.errors.length)
for(const r of city.runs)console.log([r.id,fmt(r.dist),round(r.peak),r.frames,r.dialErrors,r.missing,r.mirrors,...r.contact.map(x=>fmt(x))].join(' | '))
let km=city.beforeKm
for(const r of runs){
 console.log([r.night?'night':'day',round((r.km-km)*1000),fmt(r.fps),fmt(r.low),round(r.max),r.stops,mb(r.heap),r.geometries,r.textures].join(' | '))
 km=r.km
}
if(!city.done)process.exit(0)
const trace=read('gc')
const overlaps=city.slowFrames.filter(([a,b])=>trace.some(ev=>ev.time-city.traceZero<b&&ev.time-city.traceZero+ev.duration>a))
console.log({seconds:runs.at(-1).seconds,km:km-city.beforeKm,slow:city.slowFrames.length,
 overlapping:overlaps.length,gcMax:trace.reduce((x,y)=>Math.max(x,y.duration),0)})
