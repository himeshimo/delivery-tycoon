// Host-neutral, r170 compile traversal only. Preserve every material identity and
// shader variant (instancing, skin, geometry, morph and vertex attributes).
// Unusual meshes, arrays and shader materials stay on the native path.
export function compileSet(scene) {
  const materials=new Map(), list=[]
  let total=0
  scene.traverse(o=>{
    if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return
    ++total
    const m=o.material,g=o.geometry
    if(!m||Array.isArray(m)||m.isShaderMaterial||!g||o.isBatchedMesh||o.isSkinnedMesh||
       Object.keys(g.morphAttributes).length||o.morphTexture||!o.isMesh){
      list.push(o);return
    }
    const key=[o.type,!!o.isInstancedMesh,!!o.instanceColor,!!o.receiveShadow,
      ...Object.entries(g.attributes).map(([k,a])=>k+'='+a.itemSize)].join('|')
    let variants=materials.get(m)
    if(!variants){variants=new Set();materials.set(m,variants)}
    if(!variants.has(key)){variants.add(key);list.push(o)}
  })
  // Third argument of compileAsync is the full target scene. All lights
  // already belong to that scene. Never reparent the selected objects.
  return {total,unique:list.length,traverse:fn=>list.forEach(fn),traverseVisible(){}}
}

export async function preparePrograms(renderer,scene,camera,target,revision) {
  const previous=renderer.getRenderTarget(), start=performance.now()
  let group=scene,ready
  try {
    renderer.setRenderTarget(target)
    if(String(revision)==='170')group=compileSet(scene)
    ready=renderer.compileAsync(group,camera,scene)
  } finally {renderer.setRenderTarget(previous)}
  await ready
  // A single material can have more than one linked program. r170's native
  // promise watches its last currentProgram. Check every prepared variant
  // asynchronously when the extension is available, never spin the main loop.
  const parallel=String(revision)==='170'&&renderer.extensions.has('KHR_parallel_shader_compile')
  const snapshot=parallel?[...renderer.info.programs]:[]
  let pending=snapshot.filter(p=>p.program&&typeof p.isReady==='function'&&!p.isReady())
  const extra=pending.length,deadline=performance.now()+5000
  while(pending.length&&performance.now()<deadline&&!renderer.getContext().isContextLost()){
    await new Promise(done=>setTimeout(done,10))
    pending=pending.filter(p=>p.program&&!p.isReady())
  }
  return {total:group.total,unique:group.unique,parallel,extra,remaining:pending.length,ms:performance.now()-start}
}

// Split dependency stages while the opening area is assembled. No simulated
// time passes here. Never call scene update routines from the middle of a draw.
export async function sequence(tasks) {
  for (const task of tasks) {
    await task()
    if(globalThis.scheduler?.yield)await scheduler.yield()
    else await new Promise(done=>setTimeout(done,0))
  }
}
