// Based on Himeyama/nambu-simulator app/fleet.js (f55cace), with permission.
// Original vehicle shapes by Mint, CC0. See ASSETS.md.
let fleet13;
async function unpackFleet13(){
  const bytes=Uint8Array.from(atob(FLEET_DATA.body),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const loader=new THREE.TextureLoader();
  const [data,map,look,shade]=await Promise.all([
    new Response(stream).arrayBuffer(),
    ...FLEET_DATA.maps.map(v=>loader.loadAsync('data:image/jpeg;base64,'+v))
  ]);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, look, shade]) { t.flipY = false; t.anisotropy = 4; }

  const length = new DataView(data).getUint32(0, true), kinds = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length)));
  let at = 4 + length;
  for (const kind of kinds) {
    kind.levels = kind.levels.map(([points, corners]) => {
      const raw = new Int16Array(data, at, points * 8), bytes = new Int8Array(data, at, points * 16), marks = new Uint16Array(data, at, points * 8);
      const position = new Float32Array(points * 3), normal = new Int8Array(points * 3), uv = new Uint16Array(points * 2);
      for (let i = 0; i < points; i++) {
        for (let k = 0; k < 3; k++) { position[i * 3 + k] = raw[i * 8 + k] / 1e4; normal[i * 3 + k] = bytes[i * 16 + 8 + k]; }
        uv[i * 2] = marks[i * 8 + 6]; uv[i * 2 + 1] = marks[i * 8 + 7];
      }
      at += points * 16;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(normal, 3, true));
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(data, at, corners), 1));
      at += Math.ceil(corners / 2) * 4;
      return g;
    });
  }
  // look の赤は車体の色を付ける割合、緑は粗さ、青は金属らしさ。境目が白く浮かないように、半分まで来たら色を付けきる
  const material = new THREE.MeshStandardMaterial({ map, roughnessMap: look, metalnessMap: look, roughness: 1, metalness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.shade_ = { value: shade };
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D shade_;");
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float shade13=texture2D(shade_,vRoughnessMapUv).r;
     outgoingLight*=.53+.47*shade13;
     vec3 sky13=reflect(-normalize(vViewPosition),normal);
     float upper13=clamp((vec4(sky13,0.)*viewMatrix).y*2.7+.12,0.,1.);
     outgoingLight+=mix(vec3(.015,.017,.021),vec3(.21,.33,.46),upper13)*max(.0,.82-roughnessFactor)*.52;
     #include <opaque_fragment>
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= mix(vec3(1.0), vColor, smoothstep(0.02, 0.45, texture2D(roughnessMap, vRoughnessMapUv).r));");
  };
  return { kinds, material, index: Object.fromEntries(kinds.map((k, i) => [k.name, i])) };
}


// One set of instance buffers shared by all visible tiles.
function registerCar13(g,x,z,a,body,taxi=false){
 const hash=abs(round(x*1071-z*311));
 const kind=taxi?6:[0,4,7,2,5,3,0,7,5,4,1,2][hash%12];
 const [w,h,d]=fleet13.kinds[kind].size;
 const scale=min(1,4.31/d,1.93/w);
 const elevation=(g.offset||ground)(x,z)+.105;
 const rake=(ground(x-sin(a),z+cos(a))-ground(x+sin(a),z-cos(a)))/2;
 const roll=(ground(x+cos(a),z+sin(a))-ground(x-cos(a),z-sin(a)))/2;
 const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(-rake,-a,roll,'YXZ'))
  .scale(new T.Vector3(scale,scale,scale)).setPosition(x,elevation,z);
 contact12(g,x,z,w*1.72,d*1.36,a,.132,.76);
 const axis=local(g,x,z,a);
 for(const side of [-1,1])for(const end of [-1,1]){
  const [u,v]=axis.point(side*w*.39*scale,end*d*.303*scale);
  contact12(g,u,v,.47,.82,a,.134,.83)
 }
 (g.cars13??=[]).push({kind,x,z,transform,body:kind===1||kind===3?0xe1e6e8:body})
}
let parkingDirty13=true;
// Filled by the same root admission/removal path as the render batches.
// A cell may contain multiple groups, with their own visibility gates.
const parkingGroups17=new Map();
function registerParking17(root){
 const groups=[];
 root.traverse(o=>{if(o.userData.cars13)groups.push(o)});
 if(groups.length){parkingGroups17.set(root,groups);parkingDirty13=true}
}
function parking13(){
 const f=fleet13,pos=camera.position;
 if(!parkingDirty13&&f.last&&f.last.distanceToSquared(pos)<9&&low===f.light)return;
 parkingDirty13=false;f.last=pos.clone();f.light=low;
 const visible=[];
 for(const [root,groups] of parkingGroups17){
  if(!root.visible)continue;
  nextGroup: for(const m of groups){
   for(let a=m;a!==root;a=a.parent)if(!a.visible)continue nextGroup;
   for(const car of m.userData.cars13){
   const d=hypot(car.x-pos.x,car.z-pos.z,car.transform.elements[13]-pos.y);
   if(d<(low?235:495)||S.air&&d<S.h*2.5)visible.push({car,d})
   }
  }
 }
 f.pool??=new Map();
 for(const m of f.pool.values())m.count=0;
 for(const {car,d} of visible.sort((a,b)=>a.d-b.d)){
  let i=car.kind;
  for(let lod=d<(low?12:31)?0:d<(low?48:98)?1:2;lod<3;lod++){
   const key=i*3+lod;
   if(!f.pool.has(key)){
    const m=new T.InstancedMesh(f.kinds[i].levels[lod],f.material,[14,45,310][lod]);
    m.count=0;m.castShadow=lod<2;m.receiveShadow=true;
    f.pool.set(key,m);world.add(m)
   }
   const m=f.pool.get(key);if(m.count===m.instanceMatrix.count)continue;
   m.setMatrixAt(m.count,car.transform);m.setColorAt(m.count++,paint(car.body));break
  }
 }
 for(const m of f.pool.values()){
  m.visible=m.count>0;
  if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere()}
 }
}
decoded.push(unpackFleet13().then(f=>{fleet13=f}));
