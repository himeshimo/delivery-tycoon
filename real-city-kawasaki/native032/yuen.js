// Legacy storefronts are already in the unrotated native scene coordinates.
// Keep the ground sampled by the native road and by the avatar.
export async function district(T, world, terrain, light) {
  await window.Signage.ready;
  const H=(x,y)=>terrain.at(x,-y)-.6;
  const land={foundation(p) {
    let sum=0;
    for (let i=0; i<p.length; i+=2) sum+=H(p[i],p[i+1]);
    return {datum:sum*2/p.length};
  }};
  const shops=Storefronts.create({T,scene:world,buildings,land,H});
  light.adopt(shops.solid);

  // Use the approved road-atlas arrow, cut into triangles on the local DEM.
  const positions=[], indices=[];
  const arrow=[[-.13,-1.25],[.13,-1.25],[.13,.36],[.51,.13],[0,1.38],[-.51,.13],[-.13,.36]];
  for(const [x,z,yaw,offset] of directions){
    const c=Math.cos(yaw),s=Math.sin(yaw),i0=positions.length/3;
    for(const [x0,v] of arrow) {
      const u=x0+offset, px=x+c*u+s*v, pz=z+s*u-c*v;
      positions.push(px,terrain.at(px,pz)-.584,pz);
    }
    for(const t of [0,1,2,0,2,6,2,3,4,6,2,4,6,4,5]) indices.push(i0+t);
  }
  if(indices.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({color:0xdeddd4,roughness:.88,side:T.DoubleSide});
    const arrows=new T.Mesh(geo,material);
    arrows.name="川崎 / 遊園・宿河原 進行方向";
    arrows.receiveShadow=true;
    arrows.renderOrder=-.36;
    light.adopt(material);
    world.add(arrows);
  }
  window.rcDistrict={zones:shops.zones,arrows:directions.length,buildings:Object.keys(buildings).length};
  const cam={position:new T.Vector3()};
  const mode={enabled:true,full:true,night:false};
  return here=>{
    cam.position.set(here.x,here.y??0,here.z);
    mode.night=!!window.rcNight;
    shops.update(cam,mode);
  };
}
