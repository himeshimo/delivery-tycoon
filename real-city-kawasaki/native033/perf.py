"""Apply the 0.3.3 driving changes to a fresh, licensed build only."""
from pathlib import Path
import shutil, subprocess

HERE=Path(__file__).resolve().parent

def once(s,a,b):
    if s.count(a)!=1: raise ValueError('0.3.3 performance adapter: '+a[:64])
    return s.replace(a,b)

def apply(d):
    app=Path(d)/'app'
    rooms,shops,main=[app/(x+'.js') for x in ('rooms','shops','main')]
    get=lambda p:p.read_text(encoding='utf8')
    s=get(rooms)
    # Construct the original, bit-checked buffers once during the private build.
    subprocess.run(['node',HERE/'perf-bake.mjs',app,app/'data/rooms'],check=True)
    shutil.copy2(HERE/'perf-cache.mjs',app/'perf-cache.mjs')
    a=s.index('    this.light.get(name).then((all) => {')
    b=s.index('      entry.meshes = ',a)
    if 'make(brand)' not in s[a:b]:raise ValueError('changed interior generator')
    s=s[:a]+"""    const cached = fetch(new URL('data/rooms/rc-'+brand+'.bin?v=033',import.meta.url)).then(r=>{
      if (!r.ok) throw Error('Interior mesh '+brand+' '+r.status)
      return r.arrayBuffer()
    })
    entry.complete = Promise.all([this.light.get(name),cached]).then(([all,buffer])=>{
      const [solid,floor]=rcUnpack(buffer,THREE,all), looks=this.#looks()
"""+s[b:]
    s='import {unpack as rcUnpack} from "./perf-cache.mjs";\n'+s
    # Recompute the aggregate bound after each shop placement. The floor
    # reflection is computed in the vertex shader, outside the native geometry.
    s=once(s,'      entry.meshes = [[solid,',"""      solid.computeBoundingBox()
      const box=solid.boundingBox
      box.min.y=Math.min(box.min.y,2*LIFT-box.max.y)
      box.max.y=Math.max(box.max.y,2*LIFT-box.min.y)
      solid.boundingSphere=box.getBoundingSphere(new THREE.Sphere())
      entry.meshes = [[solid,""")
    s=once(s,'mesh.instanceMatrix.needsUpdate = true; }',"""mesh.instanceMatrix.needsUpdate = true
      if (mesh.visible) {
        mesh.computeBoundingBox()
        mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(mesh.boundingSphere??new THREE.Sphere())
        mesh.boundingSphere.radius+=0.01
        mesh.frustumCulled=true
      }
    }""")
    shop=get(shops)
    shop='import {predictor as rcPredictor} from "./perf-cache.mjs";\n'+shop
    shop=once(shop,'    this.at = { x: here.x, z: here.z };',"""    const rcAhead=rcPredictor(this.rcPrior,here,now,ROOM,this.rooms.made)
    this.rcPrior={x:here.x,z:here.z,time:now}
    this.at = { x: here.x, z: here.z };""")
    shop=once(shop,'      if (d < this.kinds.get(item.kind).reach)',"""      if (rcAhead && this.kinds.get(item.kind).dim) rcAhead.offer(item.kind.split(":")[0],item,d)
      if (d < this.kinds.get(item.kind).reach)""")
    shop=once(shop,'      if (shown) (inside.get(brand)',"""      if (rcAhead) rcAhead.offer(brand,at,d)
      if (shown) (inside.get(brand)""")
    shop=once(shop,'    this.#collide(hulls);',"""    this.#collide(hulls);
    rcAhead?.commit(this.rooms)""")
    # Use native mesh/material preparation and texture upload for opening rooms too.
    m=once(get(main),'  await prepare(.58,{here,free:true,s:along(here),ahead:()=>here})',"""  if (!TABLET) shops.update(here,null,performance.now())
  await prepare(.58,{here,free:true,s:along(here),ahead:()=>here})
  if (!TABLET) {
    await Promise.all([...shops.rooms.made.values()].map(v=>v.complete))
    shops.at=null
  }""")
    forest=app/'forest.js'
    trees=once(get(forest),'  #plant(i, k) {',"""  #plant(i, k) {
    // The last random sample in a row may lie outside SECTION by less
    // than GAP. Reject a whole cell only if NO sample can pass #hilly.
    const size=this.terrain.cell*BLOCK,{w,h,list}=this.relief
    const px=i*SECTION-this.terrain.x,pz=k*SECTION-this.terrain.z
    let possible=false
    const right=Math.min(w-1,Math.floor((px+SECTION+GAP)/size)+1)
    const bottom=Math.min(h-1,Math.floor((pz+SECTION+GAP)/size)+1)
    for(let row=Math.max(0,Math.floor(pz/size)-1);row<=bottom&&!possible;row++)
      for(let col=Math.max(0,Math.floor(px/size)-1);col<=right;col++)
        if(list[row*w+col]>=RELIEF){possible=true;break}
    if(!possible)return []""")
    trees=once(trees,'  yield() {','  yield() {\n    this.rcSettled=null')
    trees=once(trees,'  update({ x, z }, budget = 1) {',"""  update({ x, z }, budget = 1) {
    if(this.rcSettled?.x===x && this.rcSettled.z===z)return
    this.rcSettled=null""")
    trees=once(trees,'      this.#dress(this.cells.get(key), level);\n    }',"""      this.#dress(this.cells.get(key), level);
    }
    if(!wanted.length)this.rcSettled={x,z}""")
    scenery=app/'scenery.js'
    town=once(get(scenery),'    this.chunks.clear();',"""    this.chunks.clear();
    for (const item of this.rcDetached?.values()??[]) dispose(item.group)
    this.rcDetached=new Map()""")
    town=once(town,'        dispose(group);\n        this.chunks.delete(index);',"""        const old=this.chunks.get(index)
        this.chunks.delete(index)
        if (index===first-1||index===last+1){
          group.removeFromParent()
          this.rcDetached.set(index,old)
        }else dispose(group)""")
    town=once(town,'    const order = [];\n    for (let index = here - 2 * way;',"""    for (const [id,cache] of this.rcDetached) if (id<first-1||id>last+1) {
      this.rcDetached.delete(id)
      dispose(cache.group)
    }
    if (budget>0 && this.chunks.size<last-first+1) {
    const order = [];
    for (let index = here - 2 * way;""")
    town=once(town,'      const chunk = buildChunk(this, index);',"""      const chunk = this.rcDetached.get(index)??buildChunk(this, index)
      this.rcDetached.delete(index)""")
    town=once(town,'      budget--;\n    }\n    if (sight > SIGHT)', '      budget--;\n    }\n    }\n    if (sight > SIGHT)')
    for f,value in [(rooms,s),(shops,shop),(main,m),(forest,trees),(scenery,town)]:
        f.write_text(value,encoding='utf8',newline='\n')
