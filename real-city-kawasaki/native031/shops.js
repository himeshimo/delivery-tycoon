// Mount the approved Kawasaki underpass as part of the native station's
// geometry, floor and wall grid. No independent player or fallback floors.
export function* noboritoArcade(T, group, route, middle, origin) {
  const kit = createPassage(), site = {group: new T.Group(), near: new T.Group()};
  site.group.name = '登戸 小田急マルシェ / Kawasaki';
  site.group.add(site.near);
  const {PI, cos, sin, hypot, min, max} = Math;
  const colorCache = new Map(), luminous = [];
  const batches = Array.from({length: 4}, () => ({p: [], c: [], i: []}));
  const lit = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide});
  const plain = new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness:.82, metalness:.03,
    emissive:0x251f17, emissiveIntensity:.55
  });

  // RC u runs from the crossing to the plaza, v towards Shinjuku.
  // The original shop hall's (-7.18,19.45) hits the native foot (-15.6,55.89).
  const world = ([u,v,h]) => [u-8.42, h-20.27-.34, 75.34-v];
  const H = u => 20.27-.097+.729-.946*min(1,max(0,(-19.83-u)/6.57,(u-12)/8.3));
  const pose = (x,y,z) => {
    const p=route.at(middle+z), a=route.angle(middle+z);
    return {x:p.x+Math.cos(a)*x, y:p.g+y, z:p.z-Math.sin(a)*x};
  };
  const at=(u,v,h=0)=>pose(...world([u,v,h+20.27]));
  // RC_STATION_HELPERS
  const art = window.StationArt.mount(T,world,face);
  const plate=(...args)=>art.panel(site.near,...args);
  const lighting=()=>{
    const night=!!window.rcNight;
    kit.update?.(night);
    art.update(night);
    plain.emissiveIntensity=night?.24:.55;
  };
  const record={at,group:site.group};
  const release=()=>{
    window.removeEventListener("rc-light",lighting);
    if (window.rcShops===record) delete window.rcShops;
    const all=new Set([lit,plain]);
    site.group.traverse(mesh=>{if(mesh.material) all.add(mesh.material)});
    for(const material of all){material.map?.dispose(); material.dispose()}
  };
  group.addEventListener("removed",release);
  // Wait for the two local image atlases, without blocking other frames.
  let decoded=false,failed;
  Promise.all([window.StationArt.ready,window.Signage.ready]).then(()=>decoded=true,e=>failed=e);
  while(!decoded){ if(failed) throw failed; yield; }
  yield* kit.mount({T,site,H,frame,box,face,beam,plate,panel,world,glassFront});
  finish();
  yield;

  // Bend every vertex by the same world transform as Builder.bend. Include
  // decals, panes and studs; capping the old roof avoids the native concourse.
  const meshes=[], poses=new Map(), v=new T.Vector3();
  site.group.traverse(o=>{if(o.isMesh) meshes.push(o)});
  for(const mesh of meshes){
    mesh.updateMatrix();
    const geom=mesh.geometry, attr=geom.getAttribute('position');
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrix);
      const {x,z}=v;
      let row=poses.get(z);
      if(!row){
        const a=route.angle(middle+z);
        row={...route.at(middle+z),c:cos(a),s:sin(a)};
        poses.set(z,row);
      }
      const y=x < -27.3 ? v.y : min(4.59,v.y);
      attr.setXYZ(i,row.x-origin.x+row.c*x,row.g+y,row.z-origin.z-row.s*x);
    }
    mesh.matrix.identity(); mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    if(attr.count>10000) yield;
  }
  record.doors=Object.fromEntries(Object.entries(kit.doors).map(([k,[u,v]])=>
    [k,at(u,v, k==='hidakaya'||k==='yoshiSide'?0:.729)]));
  window.rcAdopt?.(site.group);
  group.add(site.group);
  window.rcShops=record;
  window.addEventListener("rc-light",lighting);
  lighting();
}
