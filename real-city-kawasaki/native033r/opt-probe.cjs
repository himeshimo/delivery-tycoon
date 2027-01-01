// Separate diagnostic window. The main comparison does not need any of these hooks.
// No blocking GPU reads, no finish(), no forced collection and no gameplay changes.
async function start(p){
 return p.evaluate(()=>{
  if(window.__rcDrivingProbe)throw Error('Probe active')
  const r=window.RC031,renderer=r.renderer,g=renderer.getContext()
  const ext=g.getExtension('EXT_disjoint_timer_query_webgl2')
  const undo=[],stages={},changes={},pending=[],gpu={supported:!!ext,post:[],shadow:[],invalid:0,late:0}
  const state={frames:0,shadows:0,bufferBytes:0,textureTexels:0,roomLoads:0,predictiveLoads:0,roadMiss:0}
  const opt={...renderer.rcOpt},snap=()=>({...renderer.info.memory,programs:renderer.info.programs.length,
    chunks:r.town?.chunks.size,tiles:r.land?.tiles.size,rooms:r.shops?.rooms?.made.size,detached:r.town?.rcDetached?.size})
  const before=snap(),clock=performance.now(),stamp=()=>performance.now()-clock
  const make=k=>stages[k]??(stages[k]={n:0,ms:0,max:0,peakAt:0})
  function record(entry,t){
    const dt=performance.now()-t
    entry.n++
    entry.ms+=dt
    if(dt>entry.max){entry.max=dt;entry.peakAt=t-clock}
  }
  function hook(o,k,wrap){
    if(typeof o?.[k]!=='function')return
    const own=Object.getOwnPropertyDescriptor(o,k),fn=o[k],instrumented=wrap(fn)
    Object.defineProperty(o,k,{configurable:true,writable:true,value:instrumented})
    undo.push(()=>{if(own)Object.defineProperty(o,k,own);else delete o[k]})
  }
  function stage(o,k,name){
    if(typeof o?.[k]!=='function')return
    const entry=make(name)
    hook(o,k,fn=>function(){
      const t=performance.now(),v=fn.apply(this,arguments)
      record(entry,t);return v
    })
  }
  // WebGL2 permits only one TIME_ELAPSED query at a time. Alternate post
  // and shadow passes. Disjoint or pending results are never treated as zero.
  function poll(){
    if(!pending.length)return
    const bad=g.getParameter(ext.GPU_DISJOINT_EXT)
    if(bad){gpu.invalid+=pending.length;gpu.post.length=0;gpu.shadow.length=0}
    while(pending.length){
      const a=pending[0]
      if(!bad&&!g.getQueryParameter(a.q,g.QUERY_RESULT_AVAILABLE))break
      if(!bad)gpu[a.name].push(g.getQueryParameter(a.q,g.QUERY_RESULT)/1e6)
      g.deleteQuery(a.q);pending.shift()
    }
  }
  let owned=false,inside=false
  function measure(name,fn,self,args){
    if(!ext||owned||pending.length>8||g.getQuery(ext.TIME_ELAPSED_EXT,g.CURRENT_QUERY))return fn.apply(self,args)
    const q=g.createQuery()
    if(!q)return fn.apply(self,args)
    g.beginQuery(ext.TIME_ELAPSED_EXT,q);owned=true
    try{return fn.apply(self,args)}
    finally{g.endQuery(ext.TIME_ELAPSED_EXT);owned=false;pending.push({q,name})}
  }
  const post=make('post'),shadow=make('shadow'),color=make('scene')
  hook(r.post,'render',fn=>function(){
    state.frames++
    if(state.frames%4===0)poll()
    const t=performance.now()
    inside=true
    try{return state.frames%8===1?measure('post',fn,this,arguments):fn.apply(this,arguments)}
    finally{inside=false;record(post,t)}
  })
  hook(renderer,'render',fn=>function(scene){
    if(scene!==r.scene)return fn.apply(this,arguments)
    const t=performance.now(),v=fn.apply(this,arguments)
    record(color,t);return v
  })
  hook(renderer.shadowMap,'render',fn=>function(lights,scene){
    if(scene!==r.scene)return fn.apply(this,arguments)
    let maps=0
    for(let j=0;j<lights.length;j++){
      const s=lights[j].shadow
      if(s&&(s.autoUpdate||s.needsUpdate))maps++
    }
    state.shadows+=maps
    const t=performance.now()
    try{return inside&&state.frames%8===5?measure('shadow',fn,this,arguments):fn.apply(this,arguments)}
    finally{record(shadow,t)}
  })
  stage(r.scene,'updateMatrixWorld','matrices')
  for(const k of ['others','rails','streetcars','people','walker','gates','escalators','signals','crossings','light','townLight','town','land','city','forest','shops'])stage(r[k],'update',k)
  for(const ride of r.rides||[])stage(ride,'update','rides')
  stage(r.walker,'ground','ground')
  for(const k of ['build','update','floor','ceiling','push','clear'])stage(r.walker.solid,k,'solid.'+k)
  const contact=make('roadAt')
  hook(r.terrain,'roadAt',fn=>function(){
    const t=performance.now(),v=fn.apply(this,arguments)
    record(contact,t);if(v==null)state.roadMiss++;return v
  })
  const rooms=make('ready')
  hook(r.shops?.rooms,'ready',fn=>function(brand,ahead){
    if(!this.made.has(brand)){
      state.roomLoads++
      if(ahead===true)state.predictiveLoads++
    }
    const t=performance.now(),v=fn.apply(this,arguments)
    record(rooms,t);return v
  })
  for(const [key,map] of Object.entries({chunks:r.town?.chunks,tiles:r.land?.tiles,detached:r.town?.rcDetached,city:r.city?.cells,forest:r.forest?.cells})){
    if(!(map instanceof Map))continue
    const counts=changes[key]={add:0,remove:0}
    for(const method of ['set','delete'])hook(map,method,fn=>function(){
      const n=this.size,v=fn.apply(this,arguments)
      if(n<this.size)counts.add++
      if(n>this.size)counts.remove++
      return v
    })
  }
  for(const k of ['compileShader','linkProgram','generateMipmap'])stage(g,k,'gl.'+k)
  for(const k of ['bufferData','bufferSubData']){
    const a=make('gl.'+k),index=k==='bufferData'?1:2
    hook(g,k,fn=>function(){
      const src=arguments[index]
      if(src?.byteLength!=null){
        const step=src.BYTES_PER_ELEMENT||1
        state.bufferBytes+=arguments[4]?arguments[4]*step:src.byteLength-(arguments[3]||0)*step
      }
      const t=performance.now(),v=fn.apply(this,arguments)
      record(a,t);return v
    })
  }
  for(const k of ['texImage2D','texSubImage2D','texImage3D','texSubImage3D','compressedTexImage2D','compressedTexSubImage2D']){
    const a=make('gl.'+k),sub=k.includes('Sub'),vol=k.endsWith('3D'),dim=sub?(vol?5:4):3
    hook(g,k,fn=>function(){
      const src=arguments[arguments.length-1]
      if(arguments.length>=9||k.startsWith("compressed"))state.textureTexels+=arguments[dim]*arguments[dim+1]*(vol?arguments[dim+2]:1)
      else if(src?.width&&src?.height)state.textureTexels+=src.width*src.height
      const t=performance.now(),v=fn.apply(this,arguments)
      record(a,t);return v
    })
  }
  window.__rcDrivingProbe=()=>{
    const elapsed=stamp()
    for(let i=undo.length-1;i>=0;i--)undo[i]()
    poll()
    for(const {q} of pending){g.deleteQuery(q);gpu.late++}
    const after=snap(),delta={}
    for(const k of Object.keys(opt))delta[k]=renderer.rcOpt[k]-opt[k]
    for(const row of Object.values(stages))for(const k of ['ms','max','peakAt'])row[k]=+row[k].toFixed(3)
    for(const k of ['post','shadow'])gpu[k]=gpu[k].map(ms=>+ms.toFixed(3))
    return {elapsedMs:+elapsed.toFixed(3),...state,before,after,changes,opt:delta,gpu,stages}
  }
  return !!ext
 })
}
async function stop(p){
 return p.evaluate(()=>{
  if(!window.__rcDrivingProbe)throw Error('No active probe')
  try{return window.__rcDrivingProbe()}finally{delete window.__rcDrivingProbe}
 })
}
module.exports={start,stop}
