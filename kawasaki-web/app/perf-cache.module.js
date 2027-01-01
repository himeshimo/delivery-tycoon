// Cache the original room buffers outside the driving loop. No renderer, map
// origin or district identifiers are required. Keep provider licensing on outputs.
const MAGIC=0x33524352
export function unpack(buffer,THREE,lit){
  const meta=new Uint32Array(buffer,0,8)
  if(meta[0]!==MAGIC||meta[1]!==lit.length||meta[2]!==buffer.byteLength)throw Error('Interior cache header')
  let offset=32,start=0
  const next=(Type,n)=>{
    const array=new Type(buffer,offset,n)
    offset+=array.byteLength
    offset+=(-offset)&3
    return array
  }
  const out=[4,6].map(i=>{
    const n=meta[i],count=meta[i+1],geometry=new THREE.BufferGeometry()
    const set=(name,array,size,norm=false)=>geometry.setAttribute(name,new THREE.BufferAttribute(array,size,norm))
    set('position',next(Float32Array,n*3),3)
    set('uv',next(Float32Array,n*2),2)
    set('color',next(Uint8Array,n*3),3,true)
    set('lit',lit.subarray(start,start+=n*3),3,true)
    geometry.setIndex(new THREE.BufferAttribute(next(n>65535?Uint32Array:Uint16Array,count),1))
    return geometry
  })
  if(start!==lit.length||offset!==buffer.byteLength)throw Error('Interior cache size')
  return out
}

// One candidate per update. Keep the actual visibility decision in the engine.
export function predictor(last,here,now,radius,loaded) {
  if(!last)return null
  const dt=(now-last.time)*.001
  if(!(dt>0&&dt<=2))return null
  const x=here.x-last.x,z=here.z-last.z,step=Math.hypot(x,z)
  if(step<.5||step>dt*65)return null
  const lead=Math.min(radius*.5,step*4/dt),ux=x*lead/step,uz=z*lead/step
  let best=radius*radius,choice
  return {
    offer(brand,at,d){
      if(d<radius||d>radius+lead||loaded.has(brand))return
      const dx=at.x-here.x-ux,dz=at.z-here.z-uz,q=dx*dx+dz*dz
      if(q<best){choice=brand;best=q}
    },
    commit(rooms){if(choice&&!loaded.has(choice))rooms.ready(choice,true)}
  }
}
