// REAL CITY Kawasaki • 0.2.4. Source / change register in docs/people24.md.
// Adapted from Himeyama/nambu-simulator app/people.js f55cace443171e3b6fa390d719c99397c9f08187.
// Local project development permission. Recheck before redistribution.
'use strict';
window.UrbanPeople=(()=>{
const {sin,cos,PI,hypot,min,max}=Math;

// One shared, indexed vertex buffer per clothing type and detail tier.
// Avoid a dependency on BufferGeometryUtils in the standalone file.
function models(THREE){
 function joint(g,id){
  const a=new Float32Array(g.attributes.position.count);
  g.setAttribute('joint',new THREE.Float32BufferAttribute(a.fill(id),1))
 }
 function pack(parts){
  const arrays={position:[],normal:[],color:[],part:[],joint:[]},indices=[];
  for(const g of parts){
   const offset=arrays.position.length/3;
   if(!g.attributes.joint)joint(g,0);
   for(const name in arrays)arrays[name].push(...g.attributes[name].array);
   for(const n of g.index.array)indices.push(n+offset);
   g.dispose()
  }
  const g=new THREE.BufferGeometry();
  for(const name in arrays)g.setAttribute(name,new THREE.Float32BufferAttribute(arrays[name],name==='part'||name==='joint'?1:3));
  g.setIndex(indices);return g;
 }
const SKIN = "#d9a887", TOPS = 1, BOTTOMS = 2; // 部品の色。TOPS と BOTTOMS は、人ごとに変える上着とズボンの色

/** 点 [x, y, z, 横の半径, 奥の半径] を順につないだ、丸みのある筒。 */
function tube(path, sides, tint) {
  const position = [], index = [], n = path.length, t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  path.forEach(([x, y, z, rx, rz], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    u.set(1, 0, 0).addScaledVector(t, -t.x).normalize();
    v.crossVectors(t, u);
    for (let k = 0; k < sides; k++) {
      const c = Math.cos((k / sides) * Math.PI * 2) * rx, s = Math.sin((k / sides) * Math.PI * 2) * rz;
      position.push(x + u.x * c + v.x * s, y + u.y * c + v.y * s, z + u.z * c + v.z * s);
      if (i) index.push(...[[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].map(([up, on]) => (i - 1 + up) * sides + ((k + on) % sides)));
    }
  });
  for (const [ring, flip] of [[0, true], [n - 1, false]]) { // 両端をふさぐ
    for (let k = 1; k < sides - 1; k++) index.push(ring * sides, ring * sides + (flip ? k + 1 : k), ring * sides + (flip ? k : k + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return dye(g, tint);
}
function dye(g, tint) {
  const c = new THREE.Color(typeof tint === "string" ? tint : "#fff"), part = typeof tint === "string" ? 0 : tint, { count } = g.attributes.position;
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
  g.setAttribute("part", new THREE.Float32BufferAttribute(new Float32Array(count).fill(part), 1));
  return g;
}
const box = (w, h, d, x, y, z, tint, lean = 0) => dye(new THREE.BoxGeometry(w, h, d).rotateX(lean).translate(x, y, z), tint);

/**
 * 1人分。fine は細かい形か。
 * legs: "trousers" か "skirt"、hem: 上着の裾の高さ、hair: "short" "bob" "long"、bag: "case" "back" "tote"、phone: スマートフォンを見ているか、tie: ワイシャツとネクタイ
 */
function person({ legs, hem, hair, bag, phone, tie, dark = "#1d1916", shoes = "#1c1b1c" }, fine) {
  const N = fine ? 10 : 5, n = fine ? 7 : 4, parts = [], add = (path, sides, tint) => parts.push(tube(path, sides, tint));
  const skirt = legs === "skirt";
  for (const s of [-1, 1]) {
    const x = s * 0.085, w = skirt ? 0.72 : 1; // スカートの下は、細い素足
    add([[x, 0.05, -0.1, 0.03, 0.03], [x, 0.05, -0.05, 0.044, 0.048], [x, 0.045, 0.05, 0.048, 0.044], [x, 0.032, 0.13, 0.044, 0.03], [x, 0.028, 0.165, 0.022, 0.018]], n, shoes);
    add([[x, 0.05, -0.03, 0.055 * w, 0.06 * w], [x, 0.26, -0.03, 0.062 * w, 0.07 * w], [x, 0.48, 0, 0.066 * w, 0.072 * w], [x, 0.72, 0, 0.082, 0.09], [x * 0.9, 0.84, 0, 0.082, 0.088], [x * 0.7, 0.93, 0, 0.06, 0.06]], n, skirt ? "#3a2f2c" : BOTTOMS);
  }
  for (const [i,g] of parts.entries()) joint(g, i<2 ? -1:1);
  if (skirt) add([[0, 0.5, 0, 0.19, 0.16], [0, 0.7, 0, 0.18, 0.145], [0, 0.88, 0, 0.158, 0.115], [0, 1, 0, 0.13, 0.09]], N, BOTTOMS);
  // 胴。肩の丸みから首元まで
  const coat = hem < 0.8 ? [[0, hem, 0, 0.2, 0.155], [0, 0.8, 0, 0.187, 0.135]] : [[0, hem, 0, 0.183, 0.132]]; // 裾は、太ももが出ない太さにする
  add([...coat, [0, 0.96, 0, 0.164, 0.117], [0, 1.08, 0, 0.146, 0.1], [0, 1.22, 0, 0.162, 0.112], [0, 1.33, 0, 0.176, 0.108], [0, 1.4, -0.005, 0.158, 0.088], [0, 1.445, -0.008, 0.1, 0.068], [0, 1.47, -0.005, 0.062, 0.058]], N, TOPS);
  if (tie) {
    add([[0, 1.16, 0.094, 0.012, 0.014], [0, 1.32, 0.096, 0.036, 0.016], [0, 1.44, 0.056, 0.046, 0.02]], 4, "#eef0f1");
    add([[0, 1.15, 0.1, 0.01, 0.014], [0, 1.3, 0.104, 0.016, 0.016], [0, 1.43, 0.066, 0.01, 0.018]], 4, "#5a2430");
  }
  const arms=parts.length;
  // 腕。phone なら、両手を胸の前へ上げる
  for (const s of [-1, 1]) {
    const up = phone && (s > 0 || bag !== "case");
    const elbow = up ? [s * 0.225, 1.13, -0.03] : [s * 0.232, 1.12, -0.035], wrist = up ? [s * 0.075, 1.16, 0.205] : [s * 0.236, 0.88, 0.03];
    const tip = up ? [s * 0.03, 1.2, 0.27] : [s * 0.228, 0.79, 0.055];
    add([[s * 0.1, 1.405, -0.005, 0.03, 0.045], [s * 0.165, 1.385, -0.006, 0.04, 0.056], [s * 0.202, 1.33, -0.01, 0.046, 0.056], [s * 0.218, 1.23, -0.02, 0.046, 0.052], [...elbow, 0.044, 0.048], [...elbow.map((v, i) => (v + wrist[i]) / 2), 0.04, 0.042], [...wrist, 0.032, 0.036]], n, TOPS);
    add([[...wrist, 0.024, 0.028], [...wrist.map((v, i) => (v + tip[i]) / 2), 0.03, 0.04], [...tip, 0.016, 0.022]], fine ? 6 : 3, SKIN);
  }
  if (!phone) parts.slice(arms).forEach((g,i)=>joint(g,i<2?-2:2));
  if (phone) parts.push(box(0.075, 0.15, 0.012, 0, 1.235, 0.275, "#14171a", -0.6));
  // 頭。スマートフォンを見ている人は、うつむく
  const head = [], onHead = (path, sides, tint) => head.push(tube(path, sides, tint));
  onHead([[0, 1.44, -0.01, 0.052, 0.054], [0, 1.5, 0, 0.05, 0.054], [0, 1.512, 0.02, 0.05, 0.062], [0, 1.55, 0.02, 0.069, 0.086], [0, 1.6, 0.012, 0.077, 0.094], [0, 1.65, 0.004, 0.074, 0.09], [0, 1.695, 0, 0.05, 0.06]], N, SKIN);
  const back = { short: [[0, 1.53, -0.045, 0.055, 0.045]], bob: [[0, 1.46, -0.035, 0.07, 0.055], [0, 1.5, -0.034, 0.092, 0.07]], long: [[0, 1.28, -0.105, 0.05, 0.02], [0, 1.38, -0.1, 0.09, 0.036], [0, 1.48, -0.06, 0.092, 0.056]] }[hair];
  onHead([...back, [0, 1.57, -0.034, 0.085, 0.076], [0, 1.62, -0.014, 0.088, 0.096], [0, 1.67, -0.004, 0.081, 0.1], [0, 1.71, 0, 0.056, 0.07], [0, 1.728, 0, 0.018, 0.022]], N, dark);
  if (fine) onHead([[0, 1.553, 0.1, 0.01, 0.008], [0, 1.567, 0.108, 0.012, 0.012], [0, 1.6, 0.1, 0.007, 0.007]], 4, SKIN); // 鼻
  if(fine){
    // Shallow brow, eyes and ears. Avoid printed faces.
    for(let d of [-1,1]){
      head.push(box(.016,.004,.003,.032*d,1.614,.1,dark));
      head.push(box(.011,.005,.005,.032*d,1.598,.101,"#3a2d27"));
      head.push(dye(new THREE.SphereGeometry(.018,6,4).scale(.65,1.22,.68).translate(d*.077,1.568,.013),SKIN));
    }
    head.push(box(.028,.004,.004,0,1.543,.103,"#95584a"));
    for(let h of [1.05,1.165,1.278,1.384])parts.push(box(.012,.011,.01,0,h,.114,"#b0a797"));
  }
  if (phone) for (const g of head) g.translate(0, -1.46, 0).rotateX(0.38).translate(0, 1.46, 0.01);
  parts.push(...head);

  if (bag === "case") {
    parts.push(box(0.08, 0.27, 0.38, -0.235, 0.58, 0.055, "#2b2320"));
    if (fine) parts.push(box(0.025, 0.07, 0.13, -0.235, 0.745, 0.055, "#1d1816"));
  }
  if (bag === "case") for(let g of parts.slice(fine?-2:-1))joint(g,-2);
  if (bag === "tote") {
    parts.push(box(0.1, 0.27, 0.34, 0.285, 0.88, -0.02, "#8a6a4c"));
    if (fine) add([[0.27, 1, -0.14, 0.01, 0.01], [0.205, 1.41, -0.05, 0.012, 0.012], [0.27, 1, 0.1, 0.01, 0.01]], 4, "#6d523a");
  }
  if (bag === "back") {
    add([[0, 0.98, -0.155, 0.1, 0.04], [0, 1.01, -0.175, 0.135, 0.075], [0, 1.18, -0.185, 0.14, 0.085], [0, 1.35, -0.165, 0.12, 0.065], [0, 1.4, -0.14, 0.06, 0.03]], N, "#2a3036");
    if (fine) for (const s of [-1, 1]) add([[s * 0.1, 1.38, -0.12, 0.02, 0.012], [s * 0.105, 1.44, -0.01, 0.02, 0.012], [s * 0.11, 1.33, 0.103, 0.02, 0.012], [s * 0.125, 1.12, 0.09, 0.02, 0.012]], 4, "#2a3036");
  }
  return pack(parts);
}
const KINDS = [
  { legs: "trousers", hem: 0.8, hair: "short", bag: "case", tie: true }, // 背広
  { legs: "trousers", hem: 0.86, hair: "short", bag: "back", phone: true, shoes: "#d9dad6" },
  { legs: "skirt", hem: 0.94, hair: "long", bag: "tote", dark: "#2f211a" },
  { legs: "trousers", hem: 0.6, hair: "bob", phone: true }, // 長い上着
  { legs: "trousers", hem: 0.84, hair: "short", dark: "#6f6c68" }, // 年配の人
  { legs: "trousers", hem: 0.84, hair: "long", bag: "tote", phone: true, dark: "#45301f", shoes: "#c9c4ba" },
];
KINDS.push({legs:"trousers",hem:.815,hair:"short",bag:"back",shoes:"#e6dfd6"},
 {legs:"trousers",hem:.81,hair:"long",bag:"tote",dark:"#674537",shoes:"#dbe1dd"},
 {legs:"trousers",hem:.78,hair:"bob",dark:"#291d1a"},
 {legs:"trousers",hem:.82,hair:"short",dark:"#231a16",shoes:"#f4efe1"});
const SUITS = ["#1b2130", "#23262b", "#3a3d42", "#2b2f3d"], JACKETS = ["#23272e", "#5b6b7c", "#dad7cf", "#7d8a6c", "#8f3f3a", "#c8b698", "#3f5f88", "#ececea", "#b07a86", "#4b4f4a", "#d1a84a"], PANTS = ["#22252b", "#2d3a55", "#4a5a78", "#6b665d", "#a39a88", "#38393b"];

/** 人ごとの上着とズボンの色を、頂点の色に掛ける。 */
function cloth() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float part,joint; attribute vec3 pace;\nattribute vec3 upper, lower;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvColor *= part < 0.5 ? vec3(1.0) : part < 1.5 ? upper : lower;");
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',walk);
  };
  material.customProgramCacheKey = () => "kawasaki/walker24";
  return material;
}


// Feet move back at walking speed while on the ground. At toe-off the heel
// rises, the knee swings forward and the foot rolls down before contact.
// Stance fraction derives from WALK.duty in app/gait.js. Distances in m.
const walk=`
  vec3 transformed=position;
  float p=fract(pace.x+(joint<0.?.5:0.));
  float a=pace.y;
  float cadence=cos(6.2831853*pace.x);
  float sway=sin(6.2831853*pace.x);
  float bounce=.016*(1.-cos(12.5663706*pace.x))*a;
  if(abs(joint)==1.){
    float flight=clamp((p-.61)/.39,0.,1.);
    float swing=sin(flight*3.14159265);
    float stepZ=pace.z*(.305-p+flight*flight*(3.-2.*flight));
    float sole=1.-smoothstep(.085,.9,position.y);
    float knee=1.-smoothstep(.0,.43,abs(position.y-.47));
    transformed.y+=sole*(.105*swing+.067*sin(6.2831853*flight)*position.z)*a;
    transformed.z+=a*(stepZ*sole+.159*knee*swing);
    transformed.y+=bounce*(1.-sole);
  }else{
    transformed.y+=bounce;
    if(abs(joint)==2.){
      float arm=(1.-smoothstep(.77,1.37,position.y))*(joint<0.?1.:-1.);
      transformed.z-=a*arm*.192*(cadence*.92+sway*.35);
      transformed.y+=.028*a*abs(arm*cadence);
    }
  }
  float torso=smoothstep(.25,1.15,position.y);
  transformed.x+=torso*.017*a*sway;
  transformed.z+=torso*(position.x*cadence*.066*a+.019*a);
  transformed.y+=smoothstep(1.06,1.61,position.y)*.003*sin(pace.x*6.2831853);
`;
return {cloth,person,KINDS,JACKETS,PANTS,SUITS,pack,box};
}

// Neutral mesh for use outside the map. Coordinates are metres, forward +Z.
function actor(T,variant=0,fine=true){
 const {person,KINDS,JACKETS,PANTS}=models(T);
 const type=Math.abs(variant|0)%KINDS.length;
 const g=person(KINDS[type],fine),c=g.attributes.color;
 const tones=[null,new T.Color(JACKETS[type]),new T.Color(PANTS[type])];
 for(let i=0;i<c.count;i++){const tint=tones[g.attributes.part.getX(i)];if(tint)c.setXYZ(i,tint.r,tint.g,tint.b)}
 return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}))
}

// Portable version of plaza-garden.js bench(). No duplication of the built-in bays.
function bench(T){
 const {pack,box}=models(T),slats=[],part=(...a)=>slats.push(box(...a));
 for(const s of [-.665,.665]){
  part(.093,.393,.396,s,.1965,0,'#454849');
  part(.062,.046,.46,s,.603,-.02,'#604b39');
  part(.046,.23,.046,s,.494,.19,'#454849');
  part(.046,.698,.046,s,.5,-.216,'#454849');
 }
 for(let i=0;i<5;i++)part(1.75,.062,.096,0,.415,i*.105-.21,i%2?'#966044':'#c79065');
 for(let i=0;i<3;i++)part(1.75,.09,.055,0,.575+i*.105,-.232,'#99634d');
 const m=new T.Mesh(pack(slats),new T.MeshStandardMaterial({vertexColors:true,roughness:.74}));
 m.castShadow=m.receiveShadow=true;return m
}

// District-specific lane survey. Reuse approved bases and walking surfaces.
// Each oval follows a tested clear strip. Opposing lanes are 2r metres apart.
function kawasaki({H,plaza}){
 const tracks=[],waiting=[];
 const frame=(x,y,dx,dy)=>{const q=hypot(dx,dy);return (u,v)=>[x+(u*dx-v*dy)/q,y+(u*dy+v*dx)/q]};
 const level=h=>(x,y)=>H(x,y)+h;
 function station(key,at,floor){
  return {
   lane:(a,b,r,count,speed)=>tracks.push({key,start:at(...a),end:at(...b),r,count,speed,floor}),
   wait:(x,y,yaw,style)=>waiting.push({key,xy:at(x,y),yaw,style,floor})
  }
 }
 if(plaza){
  const p=station('noborito.bay',plaza.xy,level(.176));
  p.lane([775,523.5],[925,486],.53,5,1.29);
  p.lane([950,469.75],[1100,432.25],.53,4,1.38);
  p.lane([725,566],[825,541],.53,3,1.12);
  p.lane([790,880],[863,915],.57,3,1.08);
  p.lane([559,669],[552.5,786],.64,4,1.2);
  p.wait(1006,496,.6,1);p.wait(995,498,.5,3);
  p.wait(1235,707,-1.94,5);p.wait(1234,716,-1.91,0);
  p.wait(808,852,-.25,1);p.wait(821,857,-.11,4)
 }
 const pa=window.NoboritoPassage;
 if(pa?.eye&&pa.path){
  const concourse=station('noborito.retail',(u,v)=>pa.from(u,v).slice(0,2),(x,y)=>(pa.eye(x,y)??H(x,y)+1.64)-1.64+.022);
  concourse.lane([.16,9.66],[10.03,9.66],.56,3,1.16);
  concourse.lane([13.72,13.71],[13.72,21.3],.55,2,1.03);
  concourse.wait(-2.79,18.01,1.03,1)
 }
 const north=station('yuen.north',frame(-335.23,178.24,-13.8,-7.4),level(.081));
 north.lane([-4.61,-3.83],[7.17,-3.83],.51,4,1.21);
 north.wait(-6.36,-1.36,2.69,3);
 const south=station('yuen.south',frame(-359.24,101.17,13.6,7.5),level(.018));
 south.lane([-8,-3.61],[2.02,-3.61],.55,3,1.15);
 south.wait(-6.64,-1.31,-.29,5);
 const shuku=station('shukugawara.apron',frame(983.4,-79.2,.90196,-.4319),level(.081));
 shuku.lane([1.43,-3.69],[15.11,-3.69],.57,4,1.25);
 shuku.wait(5.6,-1.01,.22,0);shuku.wait(10.03,-1.39,-.63,1);
 return {tracks,waiting}
}

function oval({start,end,r}){
 const dx=end[0]-start[0],dy=end[1]-start[1],d=hypot(dx,dy),u=dx/d,v=dy/d,half=d+PI*r;
 return {length:2*half,at(s){
  s%=2*half;const reverse=s>=half;if(reverse)s-=half;
  const a=max(0,s-d)/r,ac=cos(a),as=sin(a),x=min(d,s)+r*as,y=-r*ac;
  const q=reverse?-1:1,ref=reverse?end:start;
  return [ref[0]+q*(u*x-v*y),ref[1]+q*(v*x+u*y),Math.atan2(q*(u*ac-v*as),-q*(v*ac+u*as))]
 }};
}

function create({T,scene,H,plaza,district}){
 const {cloth,person,KINDS,JACKETS,PANTS,SUITS}=models(T);
 const {tracks,waiting}=district||kawasaki({H,plaza});
 let seed=240023,elapsed=0;
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pick=a=>new T.Color(a[Math.floor(rng()*a.length)]).multiplyScalar(.83+rng()*.33);
 const crowd=[],group=new T.Group();group.name='Station pedestrians';scene.add(group);
 function add(source,type,curve,offset){
  const suit=KINDS[type].tie?pick(SUITS):null,size=.91+rng()*.144;
  crowd.push({source,type,curve,offset,upper:suit||pick(JACKETS),lower:suit||pick(PANTS),size,
   stride:(.93+.31*rng())*size,breath:rng()})
 }
 for(const track of tracks){
  const curve=oval(track),gap=curve.length/track.count;
  for(let j=0;j<track.count;j++){
   const identity=[0,2,4,6,7,8,9][Math.floor(rng()*7)];
   add(track,identity,curve,(j+.15+.54*rng())*gap)
  }
 }
 for(const source of waiting)add(source,source.style,null,0);
 const mat=cloth(),limit=crowd.length||1;
 const pairs=KINDS.map(kind=>[true,false].map(fine=>{
  const g=person(kind,fine);
  for(const id of ['upper','lower','pace'])g.setAttribute(id,new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage));
  const m=new T.InstancedMesh(g,mat,limit);
  m.frustumCulled=false;m.receiveShadow=true;m.count=0;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;
 }));
 const spots=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const u=((i%64)-31.5)/32,v=((i>>6)-31.5)/32;
  spots[4*i+3]=Math.round(141*max(0,1-u*u-v*v)**2)
 }
 const tex=new T.DataTexture(spots,64,64);tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1.16,1.58).rotateX(-PI/2),
   new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1.2}),limit);
 shadow.frustumCulled=false;shadow.count=0;group.add(shadow);
 const dummy=new T.Object3D();
 let visible=0,near=0,walking=0;
 function update(dt,cam,{enabled=true,night=false,full=true}={}){
  group.visible=enabled;visible=near=walking=0;
  if(!enabled)return;
  elapsed+=dt;
  for(const m of group.children)m.count=0;
  const range=full?152:75,detail=full?39:17,eye=cam.position;
  for(let i=0;i<crowd.length;i++){
   const o=crowd[i],r=o.source;
   if(night && i%3===2)continue;
   const d=o.curve?o.offset+r.speed*elapsed:0;
   const [x,y,yaw]=o.curve?o.curve.at(d):[...r.xy,r.yaw+.092*sin(elapsed*.723+i)];
   const away=hypot(x-eye.x,y+eye.z);
   if(away>range)continue;
   const z=r.floor(x,y);
   if(!Number.isFinite(z)||Math.abs(z-eye.y)>range||away<1.16&&Math.abs(z-eye.y)<2.55)continue;
   const fine=away<detail,m=pairs[o.type][fine?0:1],n=m.count++,a=m.geometry.attributes;
   dummy.position.set(x,z,-y);dummy.rotation.set(0,yaw,0);dummy.scale.setScalar(o.size);
   dummy.updateMatrix();m.setMatrixAt(n,dummy.matrix);
   o.upper.toArray(a.upper.array,3*n);o.lower.toArray(a.lower.array,3*n);
   a.pace.setXYZ(n,o.curve?(d/o.stride)%1:(o.breath+elapsed*.23)%1,o.curve?1:0,o.stride/o.size);
   dummy.position.y+=.014;
   dummy.updateMatrix();shadow.setMatrixAt(shadow.count++,dummy.matrix);
   visible++;if(fine)near++;if(o.curve)walking++;
  }
  for(const m of group.children){
   m.visible=m.count>0;
   if(!m.visible)continue;
   m.instanceMatrix.needsUpdate=true;
   if(m!==shadow)for(const id of ['upper','lower','pace'])m.geometry.attributes[id].needsUpdate=true
  }
 }
 function dispose(){
  scene.remove(group);for(const m of group.children){m.geometry.dispose();m.dispose()}
  mat.dispose();shadow.material.dispose();tex.dispose();
 }
 return {update,dispose,stats:()=>({total:crowd.length,visible,near,walking,waiting:visible-walking,tracks:tracks.length})}
}
return {create,actor,bench,kawasaki,oval};
})();
