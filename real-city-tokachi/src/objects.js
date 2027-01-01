// 木・生垣・植え込み。南武線シミュレーターの Props と Grass を十勝の区画に接続。
// Himeyama/nambu-simulator f55cace, app/{props,grass,surface}.js → nature16/README.md
const nature16 = (() => {
const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// ---------- 木 ----------
/** 小枝についた葉の束の絵。 */
function leafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d"), rng = seeded(5);
  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2, r = 112 * Math.sqrt(rng()), size = 6 + rng() * 6, light = 150 + rng() * 105;
    g.save();
    g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    g.rotate(rng() * Math.PI * 2);
    g.fillStyle = `rgb(${light * 0.95},${light},${light * 0.82})`;
    g.beginPath();
    g.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** 半径 1・高さ 1 の木の葉。面の向きを樹冠の外向きにそろえて、丸く柔らかい陰影にする。 */
function foliage(seed, cards) {
  const rng = seeded(seed), position = [], normal = [], uv = [], color = [];
  const lumps = Array.from({ length: 7 }, () => {
    const a = rng() * Math.PI * 2, y = rng() * 1.5 - 0.6, r = Math.sqrt(Math.max(0, 1 - y * y)) * 0.5;
    return new THREE.Vector3(Math.cos(a) * r, y * 0.55, Math.sin(a) * r);
  });
  const at = new THREE.Vector3(), way = new THREE.Vector3(), turn = new THREE.Quaternion(), corner = new THREE.Vector3();
  for (let i = 0; i < cards; i++) {
    way.set(rng() - 0.5, rng() - 0.42, rng() - 0.5).normalize();
    at.copy(lumps[i % 7]).addScaledVector(way, 0.42 + rng() * 0.12);
    turn.setFromEuler(new THREE.Euler(rng() * 6.3, rng() * 6.3, rng() * 6.3));
    const size = 0.32 + rng() * 0.14, depth = 0.5 + 0.5 * THREE.MathUtils.smoothstep(at.length() + at.y * 0.45, 0.2, 1.1);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      corner.set((u - 0.5) * 2 * size, (v - 0.5) * 2 * size, 0).applyQuaternion(turn).add(at);
      position.push(corner.x, 0.63 + corner.y * 0.37, corner.z);
      corner.setY(corner.y + 0.25).normalize();
      normal.push(corner.x, corner.y, corner.z);
      uv.push(u, v);
      color.push(depth, depth, depth);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["color", color, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}
/** 遠くの木の樹冠。葉のかたまりの凹凸と、ぎざぎざした輪郭は、CROWN のシェーダーで描く。 */
function lump(seed, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, rng = seeded(seed), color = [], normal = [];
  const waves = Array.from({ length: 6 }, () => new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(9));
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const bump = 0.86 + waves.reduce((n, w) => n + Math.sin(v.dot(w)) * 0.045, 0), shade = 0.3 + 0.34 * (v.y + 1) / 2;
    p.setXYZ(i, v.x * bump, 0.63 + v.y * bump * 0.37, v.z * bump);
    color.push(shade, shade, shade);
    normal.push(v.x, v.y * 0.8 + 0.12, v.z);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)); // 面ごとの角を見せない
  g.normalizeNormals();
  return g;
}
/** 樹冠を、葉のかたまりの集まりに見せる GLSL。輪郭に近い所は、葉のすき間を抜く。 */
const CROWN = {
  head: "\nvarying float luck_;",
  vertex: `
    #ifdef USE_INSTANCING
      luck_ = fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.291)));
    #else
      luck_ = 0.0;
    #endif`,
  pars: `
    varying float luck_;
    vec2 wrap_(vec3 p) { return vec2(atan(p.x, p.z) * 1.6, (p.y - 0.63) * 2.7) + luck_ * 37.0; }
    /** 葉のかたまりの高さ。真上は、上から見た座標へなめらかに替える。 */
    float tuft_(vec3 p, float fine) {
      float top = smoothstep(0.86, 0.95, p.y);
      vec2 a = wrap_(p), b = p.xz * 2.4 + luck_ * 37.0;
      float v = 0.0;
      if (top < 1.0) v += (1.0 - top) * (noise(a * 3.1) * 0.55 + noise(a * 7.7) * 0.3 + mix(0.5, noise(a * 21.0), fine) * 0.25);
      if (top > 0.0) v += top * (noise(b * 3.1) * 0.55 + noise(b * 7.7) * 0.3 + mix(0.5, noise(b * 21.0), fine) * 0.25);
      return v;
    }
    float lift_ = 0.0;`,
  paint: `
    float fine = 1.0 - smoothstep(160.0, 420.0, vViewPosition.z), rim = abs(dot(normalize(vNormal), normalize(vViewPosition)));
    lift_ = tuft_(local, fine);
    if (rim < 0.62 * lift_ - 0.02) discard;
    diffuseColor.rgb *= mix(0.42, 1.5, smoothstep(0.25, 0.85, lift_)) * mix(vec3(1.0), vec3(1.12, 1.04, 0.8), noise(wrap_(local) * 1.3));`,
  bump: `
    vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition);
    float dx = dFdx(lift_), dy = dFdy(lift_), size = max(length(across), length(down));
    vec3 lean = (across * dx + down * dy) / max(size * size, 1e-6);
    normal = normalize(normal - clamp(lean * 1.4, -0.9, 0.9));`,
  shade: "reflectedLight.indirectDiffuse *= mix(0.45, 1.1, smoothstep(0.25, 0.8, lift_));",
};

const trunk = () => {
  const limbs = [new THREE.CylinderGeometry(0.035, 0.06, 0.6, 7).translate(0, 0.3, 0)];
  for (let i = 0; i < 4; i++) limbs.push(new THREE.CylinderGeometry(0.012, 0.03, 0.42, 5).translate(0, 0.21, 0).rotateZ(0.55).rotateY(i * 1.6).translate(0, 0.38, 0));
  const geometry = new THREE.BufferGeometry();
  const parts = limbs.map(part => part.toNonIndexed());
  for (const key of ["position", "normal"]) {
    const values = parts.flatMap(part => Array.from(part.getAttribute(key).array));
    geometry.setAttribute(key, new THREE.Float32BufferAttribute(values, 3));
  }
  return geometry;
};
const GREENS = ["#5f7a3c", "#4e6d36", "#6f8344", "#46643a", "#7a8648", "#577345"];

const LEAN = 0.4; // 板の先を外へ倒す量
const LAWN = ["#8d9a55", "#7b8f4a", "#a09a5c", "#6f8644", "#b0a568"];

const UP = new THREE.Vector3(0, 1, 0), yaw = new THREE.Quaternion();
/** 根元から扇のように広がる、細長い葉の絵。 */
function blades() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext("2d"), rng = seeded(3);
  for (let i = 0; i < 90; i++) {
    const x = 20 + rng() * 216, lean = (rng() - 0.5) * 56, tall = 50 + rng() * 74, wide = 2.2 + rng() * 2.6, light = 120 + rng() * 135;
    const shade = g.createLinearGradient(0, 128, 0, 128 - tall);
    shade.addColorStop(0, `rgb(${light * 0.5},${light * 0.5},${light * 0.45})`);
    shade.addColorStop(1, `rgb(${light},${light},${light * 0.9})`);
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(x - wide, 128);
    g.quadraticCurveTo(x - wide + lean * 0.2, 128 - tall * 0.6, x + lean, 128 - tall);
    g.quadraticCurveTo(x + wide + lean * 0.2, 128 - tall * 0.6, x + wide, 128);
    g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** 根元から外へ倒した3枚の板を、三方に向けた高さ 1 の株。面の向きは上にそろえ、地面と同じ明るさにする。aOut は、板を倒す向き。 */
function tuft() {
  const position = [], normal = [], uv = [], out = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      position.push((u * 2 - 1) * c - s * LEAN * v, v, (u * 2 - 1) * s + c * LEAN * v);
      normal.push(0, 1, 0);
      uv.push(u, v);
      out.push(-s * v, c * v);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["aOut", out, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}

// Three r160 の標準マテリアルに、葉裏への透過光・遠木の凹凸・草丈の遷移を移植。
function material(options, kind) {
  const m = new THREE.MeshStandardMaterial(options);
  m.customProgramCacheKey = () => 'nature16/' + kind;
  m.onBeforeCompile = s => {
    if (kind === 'lump') {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 local;' + CROWN.head)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nlocal = position;' + CROWN.vertex);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 local;' + NOISE + CROWN.pars)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + CROWN.paint)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + CROWN.bump)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + CROWN.shade);
      return;
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= 0.85;
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.05, 0.06, 0.015);`);
    if (kind === 'tuft') {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aOut;' + NOISE)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 root_ = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float far_ = length(root_), above_ = smoothstep(0.25, 0.85, dot(-root_ / max(far_, 0.001), normalize((modelViewMatrix * instanceMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
          vec2 spot_ = instanceMatrix[3].xz;
          float end_ = 145.0 - 60.0 * hash(spot_);
          float tall_ = 1.0 - smoothstep(end_ - 50.0, end_, far_);
          transformed.xz = (transformed.xz + aOut * 0.7 * above_) * (0.4 + 0.6 * tall_);
          transformed.y *= tall_ * (1.0 - 0.65 * above_);
        #endif`);
    }
  };
  return m;
}

// Stretch Nambu's actual leaf cards and far CROWN in the same normalized
// frame, to form a narrow windbreak. No supplementary foliage maps.
function windbreak(geometry){
 const p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const y=(p.getY(i)-.26)/.74;
  const r=1.22-.72*Math.max(0,Math.min(1,y));
  p.setXYZ(i,p.getX(i)*r,.17+.83*y,p.getZ(i)*r)
 }
 return geometry
}
let shared;
function shapes() {
  if (shared) return shared;
  const leaf = material({ map: leafTexture(), vertexColors: true, alphaTest: .45, side: THREE.DoubleSide, roughness: .85 }, 'leaf');
  shared = {
    trunk: [trunk(), new THREE.MeshStandardMaterial({ color: '#5b4f45', roughness: .95 })],
    leaf1: [foliage(1, 110), leaf],
    leaf2: [foliage(2, 110), leaf],
    leaf3: [foliage(3, 110), leaf],
    lump: [lump(1, 1), material({ vertexColors: true, roughness: .95 }, 'lump')],
    grass: [tuft(), material({ map: blades(), alphaTest: .4, side: THREE.DoubleSide, roughness: .95 }, 'tuft')]
  };
  shared.shelter=[windbreak(foliage(17,146)),leaf];
  shared.shelterFar=[windbreak(lump(17,1)),shared.lump[1]];
  for (const [geo] of Object.values(shared)) geo.userData.shared13 = true;
  return shared;
}

// 区画の寿命と合わせる。地植えの草は斜面法線に沿わせ、花壇では土の高さに置く。
const spot = new THREE.Object3D(), slope = new THREE.Vector3(), tint = new THREE.Color();
function attach(parent, cells, cast) {
  for (const [kind, places] of Object.entries(cells)) {
    const [geometry, mat] = shapes()[kind], mesh = new THREE.InstancedMesh(geometry, mat, places.length);
    mesh.name = 'nature16/' + kind;
    places.forEach(([x, z, width, h, turn, color, shade, base = 0], n) => {
      spot.position.set(x, ground(x, z) + base - (kind === 'grass' ? .025 : .08), z);
      spot.quaternion.setFromAxisAngle(UP, turn);
      if (kind === 'grass' && !base) {
        const E = .28;
        slope.set(ground(x-E,z)-ground(x+E,z), 2*E, ground(x,z-E)-ground(x,z+E)).normalize();
        spot.quaternion.setFromUnitVectors(UP, slope).multiply(yaw.setFromAxisAngle(UP, turn));
      }
      spot.scale.set(width, h, width);
      spot.updateMatrix();
      mesh.setMatrixAt(n, spot.matrix);
      if (kind !== 'trunk') mesh.setColorAt(n, tint.set(color).multiplyScalar(shade));
    });
    mesh.castShadow = cast && kind !== 'grass' && kind !== 'lump' && kind !== 'shelterFar';
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

function place(g, kind, item) {
  const cells = g.grove16 ||= {};
  (cells[kind] ||= []).push(item);
}
function canopy(g, x, z, h, green, lod) {
  // 旧遠木と同じ回数だけ区画の生成乱数を進め、後続の配置を維持する。
  if (lod) for (let i = 0; i < 16; ++i) rnd();
  const rng = seeded((x * 3367 + z * 19741) | 0);
  const w = h * (.24 + rng() * .11), angle = rng() * Math.PI * 2;
  const color = GREENS[Math.floor(rng() * GREENS.length)];
  const item = [x, z, w, h, angle, color, 1.08 + rng() * .48];
  if (!lod) {
    contact12(g, x, z, w*1.26, w*1.26, angle, .086, .27);
    place(g, 'trunk', item);
  }
  place(g, lod ? 'lump' : 'leaf' + (1 + Math.floor(rng() * 3)), item);
}
function grass(g, x, z, radius, height, base = 0) {
  const rng = seeded((x * 4123 + z * 12671) | 0);
  place(g, 'grass', [x, z, radius, height, rng()*6.28, LAWN[Math.floor(rng()*LAWN.length)], .86 + .32*rng(), base]);
}
function hedge(g, F, at, v, w, h) {
  const [x,z] = F.point(at,v), [X,Z] = F.point(at+1,v), a = Math.atan2(Z-z, X-x);
  const rng = seeded((x * 19741 - z * 3367) | 0), n = Math.ceil(w/.60);
  F.box(at,h*.39,v,w*.96,h*.60,.27,0x384b2a);
  contact12(g,x,z,w*1.16,.97,a,.084,.32);
  for (const j of [-1,1]) {
    const [u,b] = F.point(at+j*w*.49,v);
    treeSpray12(g,u,h*.54,b,.76,1.08*h,a+Math.PI*.5,j*.19,0xf2ffdd,2);
  }
  for (let i = 0; i < n; ++i) {
    const [u,b] = F.point(at + w*((i+.5)/n-.5), v), height = h*(.92+.16*rng());
    const t = Math.floor(rng()*4);
    for (const j of [-1,1]) {
      const offset = (.16 + .06*rng()) * j;
      treeSpray12(g, u-offset*Math.sin(a), height*.55, b+offset*Math.cos(a), 1.26, height*1.1, a+j*.14, -j*(.09+rng()*.15), 0xebfbd6, t);
    }
    treeSpray12(g,u,height*.92,b,1.16,.83,a,Math.PI*.5+.28*(rng()-.5),0xf7ffdc,t);
    if (rng() < .68) {
      const k = rng() < .5 ? -.26 : .26;
      grass(g, u-k*Math.sin(a), b+k*Math.cos(a), .18+.17*rng(), .15+.13*rng());
    }
  }
}
function row(g,x,z,h,lod){
 const rng=seeded((x*3367+z*19741)|0);
 const item=[x,z,h*(.163+.047*rng()),h,rng()*6.283,
  [0x4d733f,0x466537,0x537746,0x47603d][Math.floor(rng()*4)],1.15+rng()*.3];
 if(!lod)contact12(g,x,z,h*.275,h*.275,item[4],.082,.23);
 place(g,'trunk',item);
 place(g,lod?'shelterFar':'shelter',item)
}
return { row, canopy, hedge, grass, attach, leaves: () => shapes().leaf1[1] };
})();
const leafSprays12 = nature16.leaves, canopy12 = nature16.canopy, hedge12 = nature16.hedge;
let leafMat12;
function treeSpray12(g,x,y,z,w,h,angle,tilt,col,t){
 const base=ground(x,z),l=g.leaves||(g.leaves={p:[],c:[],uv:[],n:[],idx:[]}),i=l.p.length/3;
 let a=cos(angle),b=sin(angle),shade=paint(col),leaf=paint([0x657c39,0x5a7436,0x718449,0x506940][t&3]);
 for(let k=0;k<4;k++){
  let j=k===1||k===2?1:0,u=w*(j-.5),v=h*((k>1?1:0)-.5);
  l.p.push(x+u*a-v*b*sin(tilt),base+y+v*cos(tilt),z+u*b+v*a*sin(tilt));
  l.uv.push(t&1?1-j:j,k>1?1:0);
  l.n.push(-b*.35,.93,a*.35);const light=k>1?1.32:.52;l.c.push(shade.r*leaf.r*light,shade.g*leaf.g*light,shade.b*leaf.b*light)
 }
 l.idx.push(i,i+1,i+2,i+2,i+3,i)
}
