// REAL CITY 0.3 — 川崎版の駅設備。1 unit = 1 m, Y up, public side at +Z.
// Adapted with the author's permission from Himeyama/nambu-simulator
// f55cace443171e3b6fa390d719c99397c9f08187, app/{wickets,passage,sellers,shukugawara,sound}.js.
// See docs/wickets03.md for the scope, modifications and remaining estimates.
'use strict';
window.Wickets03 = function Wickets03(THREE) {
const source = window.NambuRail;
if (source && (!source.wickets || !source.sellers || !source.Builder || !source.Turnstiles))
  throw Error('改札機・券売機の原本が未接続です。');
const MATERIALS = {
  brushed: new THREE.MeshStandardMaterial({vertexColors:true, roughness:.34, metalness:.34}),
  enamel: new THREE.MeshStandardMaterial({vertexColors:true, roughness:.56, side:THREE.DoubleSide}),
  paper: new THREE.MeshStandardMaterial({color:0xf3d7b7, roughness:.8})
};
const products = new Set();
let ctx, gateSound, disposed = false;
async function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (disposed || !Audio) return false;
  try {
    ctx ??= new Audio();
    if (ctx.state === 'suspended') await ctx.resume();
    if (source && !gateSound) {
      const gate = ctx.createGain();
      gate.connect(ctx.destination);
      const noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
      // Use the original door movement and denial sounds. The separately
      // licensed IC sample is not packaged. Never request it from the web.
      gateSound = Object.assign(new source.Sound(),{ctx,on:true,noise,bus:{gate},touch:Promise.resolve(null)});
    }
    return ctx.state === 'running';
  } catch { return false; }
}
// Gate refusal follows sound.js tap(false). Positive and dispenser tones
// are synthesized locally in place of importing sound recordings or MIDI.
function beep(kind, volume) {
  if (ctx?.state !== 'running' || !(volume > 0)) return;
  const at = ctx.currentTime, level = Math.min(volume,1);
  if (gateSound && (kind==='accepted'||kind==='denied')) {
    gateSound.setLevel('gate',level);
    gateSound.tap(kind==='accepted');
    if (kind==='denied') return;
  }
  const tones = kind === 'denied' ? [[0,.5,392]] :
    kind === 'accepted' ? [[0,.048,1318],[.069,.05,1318]] :
    kind === 'ticket' ? [[0,.065,880],[.36,.12,1175]] : [[0,.09,880],[.34,.1,1047],[.46,.12,1318]];
  const harmonics = kind === 'denied' ? [[1,.2],[2,.08],[3,.06]] : [[1,.11],[2,.014]];
  for (const [wait,length,frequency] of tones) for (const [times,loud] of harmonics) {
    const osc = ctx.createOscillator(), amp = ctx.createGain(), t = at + wait;
    osc.frequency.value = frequency * times;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(loud*level, t + 0.004);
    amp.gain.setValueAtTime(loud*level, t + length - 0.012);
    amp.gain.linearRampToValueAtTime(0, t + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.01);
  }
}

// Emit one non-indexed buffer per material. The passage mechanism depends
// on the order and the marker triangle of every 87-vertex moving leaf.
function builder(group) {
  const parts = new Map();
  function part(kind) {
    if (!parts.has(kind)) parts.set(kind,{position:[],normal:[],color:[],uv:[]});
    return parts.get(kind);
  }
  function face(kind, corners, normal, uv, tint) {
    const p = part(kind), c = new THREE.Color(tint);
    for (let i=0; i<corners.length; i++) {
      p.position.push(...corners[i]);
      p.normal.push(...normal);
      p.color.push(c.r,c.g,c.b);
      if (uv) p.uv.push(...uv[i]);
    }
  }
  function append(geo,tint,kind) {
    const {position,normal} = geo.attributes, p = part(kind), c = new THREE.Color(tint);
    p.position.push(...position.array);
    p.normal.push(...normal.array);
    for (let i=0; i<position.count; i++) p.color.push(c.r,c.g,c.b);
    geo.dispose();
  }
  function box(x,y,z,w,h,d,tint,kind) {
    append(new THREE.BoxGeometry(w,h,d).toNonIndexed().translate(x,y+h/2,z),tint,kind);
  }
  function tube(a,b,r,tint,segments) {
    const from = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(from);
    const mid = from.addScaledVector(delta,.5), [base,top] = Array.isArray(r) ? r : [r,r];
    const geo = new THREE.CylinderGeometry(top,base,delta.length(),segments).toNonIndexed();
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize()));
    append(geo.translate(mid.x,mid.y,mid.z),tint,'enamel');
  }
  function finish() {
    for (const [kind,data] of parts) {
      const geo = new THREE.BufferGeometry();
      for (const [key,values] of Object.entries(data)) if (values.length)
        geo.setAttribute(key,new THREE.Float32BufferAttribute(values,key==='uv'?2:3));
      const mat = MATERIALS[kind], mesh = new THREE.Mesh(geo,mat);
      mesh.name = kind;
      group.add(mesh);
      mat.userData.made?.(mesh);
    }
    parts.clear();
  }
  return {part,face,box,tube,finish,readers:new Map()};
}

// Close the two side panels, top, base and back of the vending machine
// without covering the sloping screen or recessed inlet geometry.
function extrude(b, path, z0, z1, [mat,tint], edge) {
  const triangles = THREE.ShapeUtils.triangulateShape(path.map(p=>new THREE.Vector2(...p)),[]);
  for (const s of [-1,1]) for (const triangle of triangles) {
    const ids = s>0 ? triangle : triangle.slice().reverse();
    b.face(mat,ids.map(i=>[...path[i],s>0?z1:z0]),[0,0,s],null,tint);
  }
  for (let i=0; i<path.length; i++) {
    if (!edge(i)[0] && i!==path.length-1) continue;
    const a = path[i], d = path[(i+1)%path.length];
    const n = new THREE.Vector3(a[1]-d[1],d[0]-a[0],0).normalize();
    const corners = [[...a,z0],[...a,z1],[...d,z1],[...d,z0]];
    b.face(mat,[0,1,2,0,2,3].map(j=>corners[j]),n.toArray(),null,tint);
  }
}

function product(name,size,group,control) {
  group.name = name;
  function dispose() {
    if (!products.delete(dispose)) return;
    group.removeFromParent();
    group.traverse(node=>node.geometry?.dispose());
    group.clear();
  }
  products.add(dispose);
  return {group,size,...control,dispose};
}
function dispose() {
  if (disposed) return;
  disposed = true;
  for (const remove of products) remove();
  const textures = new Set();
  for (const mat of Object.values(MATERIALS)) {
    if (mat.map) textures.add(mat.map);
    if (mat.emissiveMap) textures.add(mat.emissiveMap);
    mat.dispose();
  }
  for (const texture of textures) texture.dispose();
  if (ctx) ctx.close().catch(()=>{});
}


// ---- wickets.js / Himeyama
// 自動改札機。長さの単位は m。
// 長さ 1.6・幅 0.175・本体の高さ 0.87・上の枠の高さ 1.0・台座 0.05 は、メーカーが公表している寸法（日本信号 GX-7）。通路の幅は 0.55、車いすなどが通る広い通路は 0.9。
// 形・色・表示・扉は、JR東日本の改札機の写真（Wikimedia Commons の JR-East-ticket-gate-machine 01〜10）から、公表寸法を基準に測った値。会社の標章は入れない。

const LENGTH = 1.6, WIDTH = 0.175, SHELL = 0.13, LANE = 0.55, BROAD = 0.9, TALL = 1; // SHELL は本体の幅。残りが、上へ回り込む枠
const LEAVES = new Set(), LEAF = 87; // できたばかりの扉の形と、扉1枚の頂点の数。動かすのは passage.js
const STEEL = "#a3a6a7", BASE = "#2b2e31", DOOR = "#0c7a39", GUARD = "#8d9396"; // DOOR は JR の緑の扉、GUARD は私鉄の灰色の扉
const LOOKS = { black: { shell: "#1e2023", hoop: ["brushed", "#cfd2d3"] }, green: { shell: "#57a044", hoop: ["enamel", "#468f34"] }, steel: { shell: "#c3c7c9", kind: "brushed", hoop: ["brushed", "#dcdfe0"] } }; // きっぷも入る黒い機械と、IC 専用の緑の機械（どちらも JR）、私鉄のステンレス色の機械
const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", sans-serif';

// ---------- 絵 ----------
const ATLAS = [2048, 1024];
const PLACES = {
  accepted: [1170, 875, 320, 140], denied: [1500, 875, 320, 140],
  card: [0, 0, 380, 400], stop: [390, 0, 380, 400], slot: [780, 0, 380, 240], ticket: [780, 250, 380, 210], words: [780, 470, 380, 480],
  enter: [1170, 0, 330, 330], refuse: [1510, 0, 330, 330], only: [1170, 340, 330, 330], caution: [1510, 340, 330, 300], tape: [1850, 0, 96, 890],
  title: [0, 410, 380, 110], fare: [0, 530, 380, 200], pane: [390, 410, 380, 150], grille: [390, 570, 380, 60],
};
const plateCell = (n,flip) => [(n<6?1170:10)+(n%6)*110,(n<6?690:750)+flip*90,100,80];
const SOLID = { ink: [1960, 10, 60, 60], yellow: [1960, 90, 60, 60], white: [1960, 170, 60, 60], door: [1960, 250, 60, 60], guard: [1960, 330, 60, 60] }; // PLATE は番号の札の並び。上の段が左、下の段が右を指す
function draw(g, lit) {
  const fill = (color, ...r) => { g.fillStyle = color; g.fillRect(...r); };
  const text = (value, x, y, size, color, width) => { Object.assign(g, { fillStyle: color, font: `bold ${size}px ${GOTHIC}`, textAlign: "center", textBaseline: "middle" }); g.fillText(value, x, y, width); };
  const round = (color, x, y, w, h, r) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const at = (name, back) => { const [x, y, w, h] = PLACES[name]; fill(lit ? "#000" : back, x, y, w, h); return [x, y, w, h, x + w / 2, y + h / 2]; };
  fill("#000", 0, 0, ...ATLAS);
  /** 光の粒で描く表示。on(横, 縦) は -1〜1 */
  const dots = (name, tint, on, n = 25) => {
    const [, , w, , m, c] = at(name, "#0b0b0c"), step = (w - 30) / n;
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) / ((n - 1) / 2), v = (r - (n - 1) / 2) / ((n - 1) / 2);
      if (on(u, v)) { g.fillStyle = tint; g.beginPath(); g.arc(m + u * (w / 2 - 22), c + v * (w / 2 - 22), step * 0.42, 0, 7); g.fill(); }
      else if (!lit) { g.fillStyle = "#1b1a19"; g.beginPath(); g.arc(m + u * (w / 2 - 22), c + v * (w / 2 - 22), step * 0.36, 0, 7); g.fill(); }
    }
  };
  dots("enter", "#7dff2a", (u, v) => (Math.abs(u) < 0.2 && v > -0.55 && v < 0.85) || (v < 0.22 && v > -0.85 && Math.abs(Math.abs(u) - (v + 0.8)) < 0.26 && Math.abs(u) < 0.92));
  dots("refuse", "#ff3a1c", (u, v) => u * u + v * v < 0.86 && !(Math.abs(v) < 0.17 && Math.abs(u) < 0.62));
  dots("only", "#ff4a26", (u, v) => Math.abs(v) < 0.62 && ((u > -0.82 && u < -0.5) || (u > -0.32 && Math.hypot((u - 0.28) / 0.6, v / 0.62) < 1.02 && Math.hypot((u - 0.28) / 0.33, v / 0.36) > 1 && !(u > 0.3 && Math.abs(v) < 0.2))));
  { // IC カードを当てる所。角の丸い水色の面に、中心を指す矢印
    const [x, y, w, , m] = at("card", "#131417"), c = y + 160;
    const glow = g.createRadialGradient(m, c, 60, m, c, 185);
    glow.addColorStop(0, "#36e6ff"); glow.addColorStop(0.72, "#1fd0fb"); glow.addColorStop(1, "#1a49f0");
    round("#2444ff", m - 142, c - 122, 284, 244, 104);
    g.fillStyle = glow; g.beginPath(); g.roundRect(m - 132, c - 112, 264, 224, 98); g.fill();
    g.fillStyle = "#e9a9b4"; g.beginPath(); g.ellipse(m, c, 62, 44, 0, 0, 7); g.fill();
    text("IC", m, c + 3, 54, "#c33a52");
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = "#1486b8"; g.beginPath(); g.moveTo(m + u * 66, c + v * 54); g.lineTo(m + u * 92, c + v * 58); g.lineTo(m + u * 76, c + v * 78); g.fill(); }
    if (!lit) { round("#b9bfc4", x + 46, y + 318, w - 92, 56, 14); text("しっかりタッチ", m, y + 348, 38, "#4c4a35", w - 120); }
  }
  { // 入れない向きの、当てる所
    const [, y, w, , m] = at("stop", "#1b2c47");
    if (!lit) {
      text("STOP!", m, y + 62, 76, "#f3f4f4", 340);
      Object.assign(g, { strokeStyle: "#d8332a", lineWidth: 30 }); g.beginPath(); g.moveTo(m - 90, y + 120); g.lineTo(m + 90, y + 230); g.moveTo(m + 90, y + 120); g.lineTo(m - 90, y + 230); g.stroke();
      text("一方通行", m, y + 290, 74, "#e8913a", w - 30);
      text("通行できません", m, y + 356, 42, "#f3f4f4", w - 30);
    }
  }
  for (const [name,label,color] of [['accepted','通行できます','#69efb4'],['denied','お通りになれません','#ff743d']]) {
    const [x,y,w,h] = PLACES[name];
    fill(lit?'#000':'#f0d01c',x,y,w,h);
    fill('#101515',x+18,y+18,w-36,h-36);
    text(label,x+w/2,y+h/2,45,color,w-48);
  }
  if (lit) { const [x, y] = PLACES.fare; text("ＩＣカード", x + 190, y + 80, 44, "#ff8a1c", 300); text("をタッチ", x + 190, y + 130, 44, "#ff8a1c", 300); return; }
  { // きっぷの入口。斜めに引っ込んだ奥に、黄色い口
    const [x, y, w, h] = at("slot", "#0c0d0e"), face = (tint, ...p) => { g.fillStyle = tint; g.beginPath(); p.forEach(([u, v], i) => g[i ? "lineTo" : "moveTo"](x + u * w, y + v * h)); g.fill(); };
    face("#2a2c30", [0, 0], [1, 0], [0.8, 0.36], [0.24, 0.36]); face("#151619", [0, 0], [0.24, 0.36], [0.24, 0.72], [0, 1]); face("#1b1d20", [1, 0], [0.8, 0.36], [0.8, 0.72], [1, 1]); face("#33363a", [0, 1], [0.24, 0.72], [0.8, 0.72], [1, 1]);
    fill("#e8c313", x + w * 0.24, y + h * 0.34, w * 0.56, h * 0.36); fill("#b8950a", x + w * 0.24, y + h * 0.34, w * 0.56, h * 0.07);
    for (const u of [0.36, 0.56]) round("#6b5606", x + w * u, y + h * 0.5, w * 0.13, h * 0.05, 4);
    fill("#1b1705", x + w * 0.24, y + h * 0.68, w * 0.56, h * 0.045);
  }
  { // きっぷを入れる手の絵と文字
    const [x, y] = at("ticket", "#111214");
    round("#f2f3f2", x + 36, y + 22, 66, 118, 4);
    Object.assign(g, { strokeStyle: "#17181a", lineWidth: 8, lineJoin: "miter" }); g.beginPath(); g.moveTo(x + 69, y + 84); g.lineTo(x + 69, y + 36); g.moveTo(x + 50, y + 56); g.lineTo(x + 69, y + 36); g.lineTo(x + 88, y + 56); g.stroke();
    g.fillStyle = "#f2f3f2"; g.beginPath(); g.moveTo(x + 58, y + 104); g.quadraticCurveTo(x + 69, y + 84, x + 82, y + 104); g.lineTo(x + 84, y + 130); g.quadraticCurveTo(x + 144, y + 122, x + 140, y + 168); g.quadraticCurveTo(x + 124, y + 200, x + 58, y + 194); g.fill(); g.stroke();
    text("きっぷ", x + 262, y + 82, 66, "#f2f3f2", 200); text("TICKET", x + 262, y + 146, 40, "#f2f3f2", 200);
  }
  { // IC 専用
    const [, y, w, , m] = at("words", "#418c33"); text("IC", m, y + 190, 270, "#f7f8f6", w - 60); text("専用", m, y + 390, 128, "#f7f8f6", w - 90);
  }
  { // 「扉にご注意」の札
    const [x, y, w, h, m] = at("caution", "#f2b61b");
    fill("#17181a", x, y + h * 0.7, w, h * 0.3); text("扉にご注意", m + 26, y + h * 0.8, 44, "#f2b61b", w - 90); text("CAUTION", m + 26, y + h * 0.93, 24, "#f2b61b", w - 120);
    const mark = (cx, cy, r) => { g.fillStyle = "#f2b61b"; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy + r * 0.8); g.lineTo(cx - r, cy + r * 0.8); g.fill(); fill("#17181a", cx - 3, cy - r * 0.35, 6, r * 0.65); fill("#17181a", cx - 3, cy + r * 0.45, 6, 6); };
    mark(x + 34, y + h * 0.85, 24);
    Object.assign(g, { strokeStyle: "#17181a", lineWidth: 24, lineCap: "round", lineJoin: "round" }); g.fillStyle = "#17181a"; g.beginPath(); g.arc(m + 46, y + 40, 21, 0, 7); g.fill();
    g.beginPath(); g.moveTo(m + 26, y + 72); g.lineTo(m - 14, y + 118); g.lineTo(m + 34, y + 142); g.lineTo(m + 12, y + 184); g.moveTo(m - 14, y + 118); g.lineTo(m - 50, y + 152); g.lineTo(m - 92, y + 146); g.moveTo(m + 22, y + 76); g.lineTo(m + 62, y + 100); g.lineTo(m + 94, y + 82); g.moveTo(m + 20, y + 74); g.lineTo(m - 36, y + 66); g.lineTo(m - 58, y + 98); g.stroke();
    fill("#17181a", m - 118, y + 20, 9, h * 0.6);
  }
  { // 枠の帯。字を縦に並べる
    const [x, y, w, , m] = at("tape", "#f4c41c");
    fill("#f7f7f4", x, y, w, 104); Object.assign(g, { strokeStyle: "#d42a22", lineWidth: 9 }); g.beginPath(); g.arc(m, y + 52, 36, 0, 7); g.moveTo(m - 25, y + 27); g.lineTo(m + 25, y + 77); g.stroke();
    [..."かけこみ禁止"].forEach((c, i) => text(c, m, y + 144 + i * 62, 60, "#17181a")); fill("#17181a", x, y + 482, w, 86); text("▲", m, y + 522, 66, "#f4c41c"); text("!", m, y + 528, 40, "#17181a");
    [..."扉にご注意"].forEach((c, i) => text(c, m, y + 610 + i * 59, 58, "#17181a"))
  }
  { const [, , w, , m, c] = at("title", "#f0d01c"); text("残額表示", m, c - 12, 62, "#1b1b1b", w - 60); text("Balance", m, c + 34, 24, "#1b1b1b"); }
  { const [x, y, w, h] = at("fare", "#f0d01c"); fill("#14110d", x + 26, y + 26, w - 52, h - 52); text("ＩＣカード", x + 190, y + 80, 44, "#a85a18", 300); text("をタッチ", x + 190, y + 130, 44, "#a85a18", 300); }
  { const [x, y, w, h] = at("pane", "#0a0b0c"); g.strokeStyle = "#3b3f42"; g.lineWidth = 6; g.strokeRect(x + 12, y + 12, w - 24, h - 24); }
  { const [x, y, w] = at("grille", STEEL); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) round("#26282a", x + 14 + k * (w - 20) / 9, y + 8 + r * 18, 30, 8, 4); }
  for (let n = 0; n < 12; n++) for (const flip of [0, 1]) {
    const [x,y] = plateCell(n,flip), p = [[2, 40], [24, 2], [98, 2], [98, 78], [24, 78]];
    fill("#1e2023", x, y, 100, 80); g.fillStyle = "#c9cdcf"; g.beginPath(); p.forEach(([u, v], i) => g[i ? "lineTo" : "moveTo"](x + (flip ? 100 - u : u), y + v)); g.fill();
    text(String(n + 1), x + (flip ? 40 : 60), y + 44, 62, "#1b1c1e",58);
  }
  for (const [name, tint] of [["ink", "#0c0d0e"], ["yellow", "#f2dd1f"], ["white", "#ffffff"], ["door", DOOR], ["guard", GUARD]]) fill(tint, ...SOLID[name]);
}
const sheet = (lit) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = ATLAS;
  const g=canvas.getContext("2d");
  draw(g, lit);
  if (source) {
    // Retain the extra lane numbers and the two status cells in unused
    // regions. All original operator artwork comes from the source canvas.
    const atlas=source.MATERIALS.wicket[lit?'emissiveMap':'map'].image;
    for (const [x,y,w,h] of [[0,0,2048,750],[690,750,1358,125],[1820,875,228,149]])
      g.drawImage(atlas,x,y,w,h,x,y,w,h);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
function initWicket() {
if (MATERIALS.wicket) return;
MATERIALS.wicket = new THREE.MeshStandardMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: "#ffffff", emissiveIntensity: 1.6, vertexColors: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
MATERIALS.flap = MATERIALS.wicket.clone(); // 扉。動くので、ほかと分ける
Object.assign(MATERIALS.flap, { roughness: 0.62, userData: { made: (mesh) => LEAVES.add(mesh) } });
}

// ---------- 形 ----------
/** 楕円の弧。角度は度で、0 が手前、90 が上。 */
const bow = (cl, ch, rl, rh, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cl - Math.cos(a) * rl, ch + Math.sin(a) * rh]; });
const FOOT = bow(0.09, 0.15, 0.09, 0.09, -80, 0, 5); // 足元の丸み
/** 横から見た本体の輪郭の、手前の半分 [奥へ, 高さ]。READER は、当てる面の奥が残額表示で盛り上がる側。PLAIN は、出てくる側。 */
const READER = [...FOOT, ...bow(0.22, 0.6, 0.22, 0.24, 0, 70, 9), [0.345, 0.899], [0.362, 0.922], [0.38, 0.938], [0.47, 0.958], [0.5, 0.957], [0.55, 0.938], [0.61, 0.902], [0.67, 0.877], [0.8, 0.868]];
const PLAIN = [...FOOT, ...bow(0.22, 0.6, 0.22, 0.23, 0, 78, 9), [0.34, 0.853], [0.5, 0.864], [0.8, 0.868]];
const HOOP = [...FOOT, ...bow(0.32, 0.7, 0.32, 0.3, 0, 90, 12), [0.8, TALL]];
const INNER = [...FOOT, ...bow(0.32, 0.7, 0.292, 0.274, 0, 90, 12), [0.8, TALL - 0.026]]; // 枠の内側
const whole = (near, far) => [...near, ...far.slice().reverse().slice(1).map(([l, h]) => [LENGTH - l, h])];
/** 輪郭を長さ s でたどる。s は、手前の面で高さと同じになるように測る。 */
class Outline {
  constructor(points) {
    this.points = points;
    this.at = [points[0][1]];
    for (let i = 1; i < points.length; i++) this.at.push(this.at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const front = this.at[5] - points[5][1]; // 足元の丸みの終わり
    this.at = this.at.map((s) => s - front);
    const flat = points.slice(1).map((p, i) => { const l = p[0] - points[i][0], h = p[1] - points[i][1], n = Math.hypot(l, h) || 1; return [-h / n, l / n]; });
    this.bend = points.map((_, i) => { const [a, c] = [flat[Math.max(0, i - 1)], flat[Math.min(flat.length - 1, i)]], n = Math.hypot(a[0] + c[0], a[1] + c[1]) || 1; return [(a[0] + c[0]) / n, (a[1] + c[1]) / n]; });
  }
  spot(s, lift = 0) {
    let i = 1;
    while (i < this.at.length - 1 && s > this.at[i]) i++;
    const t = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]), mix = (list, k) => list[i - 1][k] + (list[i][k] - list[i - 1][k]) * t, n = [mix(this.bend, 0), mix(this.bend, 1)], size = Math.hypot(...n);
    return { l: mix(this.points, 0) + (n[0] / size) * lift, h: mix(this.points, 1) + (n[1] / size) * lift, n: n.map((v) => v / size) };
  }
  stops(s0, s1) { return [s0, ...this.at.filter((s) => s > s0 + 0.004 && s < s1 - 0.004), s1]; }
}
const LINES = { reader: new Outline(READER), plain: new Outline(PLAIN), hoop: new Outline(HOOP) };

/**
 * 改札機の列。通る向きは along（"x" か "z"）で、from が入る側の端、dir がその奥の向き（＋1 か −1）。
 * across は並びの範囲、guide は広い通路の中心を合わせたい位置（点字ブロックの線）。lanes は通路の数の上限。余った幅は柵でふさぐ。
 * cards は、IC 専用の緑の機械を混ぜるか。steel は、私鉄のステンレス色の機械にするか（省くと b.steel に従う）。
 */
function wickets(b, { along, from, dir, across: [w0, w1], y, guide = (w0 + w1) / 2, lanes = 6, cards = false, steel = false, opening = 0.9, direction = 0, plateNo = 1 }) {
  const BROAD = opening;
  const total = (n) => WIDTH * 2 * n + BROAD + (n - 1) * LANE;
  let n = 1;
  while (n < lanes && total(n + 1) <= w1 - w0) n++;
  // 広い通路を何番目に置けば、点字ブロックの線に合い、列が端に寄らないか
  const starts = Array.from({ length: n }, (_, k) => guide - (WIDTH + k * (LANE + WIDTH * 2) + BROAD / 2)), fits = starts.map((s, k) => [Math.abs(s + total(n) / 2 - (w0 + w1) / 2), k, s]).filter(([, , s]) => s >= w0 - 0.01 && s + total(n) <= w1 + 0.01).sort((p, q) => p[0] - q[0]);
  const [, wide, start] = fits[0] ?? [0, n >> 1, (w0 + w1 - total(n)) / 2];
  const turn = along === "x";
  const spot = (l, h, w) => (turn ? [from + dir * l, y + h, w] : [w, y + h, from + dir * l]), way = (l, h, w) => (turn ? [l * dir, h, w] : [w, h, l * dir]);
  /** 四角や多角形を、表が normal を向くように積む。normals は頂点ごとの向き。 */
  const put = (kind, corners, normal, tint, uv = null, normals = null) => {
    const p = corners.map((q) => spot(...q)), facing = way(...normal), e = p[1].map((v, k) => v - p[0][k]), f = p[2].map((v, k) => v - p[0][k]);
    const up = (e[1] * f[2] - e[2] * f[1]) * facing[0] + (e[2] * f[0] - e[0] * f[2]) * facing[1] + (e[0] * f[1] - e[1] * f[0]) * facing[2] > 0, base = p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], order = up ? base : base.slice().reverse();
    const part = b.part(kind), first = part.normal.length;
    b.face(kind, order.map((i) => p[i]), facing, uv && order.map((i) => uv[i]), tint);
    if (normals) order.forEach((i, k) => { const v = way(...normals[i]); for (let c = 0; c < 3; c++) part.normal[first + k * 3 + c] = v[c]; });
  };
  const region = ([x, t, w, h], a = 0, c = 1) => { const v = (k) => 1 - (t + h * (1 - k)) / ATLAS[1]; return [[x / ATLAS[0], v(a)], [(x + w) / ATLAS[0], v(a)], [(x + w) / ATLAS[0], v(c)], [x / ATLAS[0], v(c)]]; };
  const box = (l0, l1, h0, h1, a, c, tint, kind = "enamel") => {
    for (const [l, s] of [[l0, -1], [l1, 1]]) put(kind, [[l, h0, a], [l, h0, c], [l, h1, c], [l, h1, a]], [s, 0, 0], tint);
    for (const [w, s] of [[a, Math.sign(a - c)], [c, Math.sign(c - a)]]) put(kind, [[l0, h0, w], [l1, h0, w], [l1, h1, w], [l0, h1, w]], [0, 0, s], tint);
    for (const [h, s] of [[h0, -1], [h1, 1]]) put(kind, [[l0, h, a], [l1, h, a], [l1, h, c], [l0, h, c]], [0, s, 0], tint);
  };
  /** 輪郭に沿って曲がる帯。丸い所は、向きをなめらかにつなぐ。 */
  const band = (points, a, c, kind, tint) => {
    const line = points.map((p, i) => { const q = points[Math.min(points.length - 1, i + 1)], r = points[Math.max(0, i - 1)], n = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return [-(q[1] - r[1]) / n, (q[0] - r[0]) / n, 0]; });
    for (let i = 1; i < points.length; i++) { const [p, q] = [points[i - 1], points[i]]; put(kind, [[...p, a], [...p, c], [...q, c], [...q, a]], line[i - 1].map((v, k) => v + line[i][k]), tint, null, [line[i - 1], line[i - 1], line[i], line[i]]); }
  };
  /** 輪郭の中を埋める板。 */
  const plate = (points, w, s, kind, tint) => { for (const t of THREE.ShapeUtils.triangulateShape(points.map((p) => new THREE.Vector2(...p)), [])) put(kind, t.map((i) => [...points[i], w]), [0, 0, s], tint); };

  /** 閉じた扉。hinge は軸の [奥行き, 横]、reach は横へ伸びる長さ、end は手前の端の向き。初めの三角形は、軸・通路の手前の端・奥の端の位置を passage.js へ伝え、色の赤と緑が、手前と奥のそれぞれから入れるかを表す。 */
  const leaf = ([l, side], reach, end, middle, near, far) => {
    const [x, t] = SOLID[steel ? "guard" : "door"], plain = Array(4).fill([(x + 30) / ATLAS[0], 1 - (t + 30) / ATLAS[1]]), edge = end > 0 ? 0 : LENGTH;
    b.face("flap", [spot(l, 0, side), spot(edge, 0, middle), spot(LENGTH - edge, 0, middle)], [0, 1, 0], plain.slice(1), new THREE.Color().setRGB(near ? 1 : 0, far ? 1 : 0, 0));
    // 詰め物の入った、縁の丸い板
    const w = [side, side + reach], h = [0.4, 0.68], half = 0.017, IN = 0.014, mid = [(w[0] + w[1]) / 2, (h[0] + h[1]) / 2];
    const outer = [[h[0], w[0]], [h[0], w[1]], [h[1], w[1]], [h[1], w[0]]], inner = outer.map(([p, q]) => [p + Math.sign(mid[1] - p) * IN, q + Math.sign(mid[0] - q) * IN]);
    for (const f of [-1, 1]) {
      put("flap", inner.map(([p, q]) => [l + f * half, p, q]), [f, 0, 0], "#ffffff", plain);
      for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, o = [(outer[i][0] + outer[k][0]) / 2 - mid[1], (outer[i][1] + outer[k][1]) / 2 - mid[0]], n = [f * 0.6, Math.abs(o[0]) > 0.1 && Math.abs(o[1]) < 0.01 ? Math.sign(o[0]) * 0.8 : 0, Math.abs(o[1]) > 0.01 ? Math.sign(o[1]) * 0.8 : 0]; put("flap", [[l + f * half, ...inner[i]], [l + f * half, ...inner[k]], [l + f * half * 0.45, ...outer[k]], [l + f * half * 0.45, ...outer[i]]], n, "#ffffff", plain); }
    }
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, flat = outer[i][0] === outer[k][0]; put("flap", [[l - half * 0.45, ...outer[i]], [l - half * 0.45, ...outer[k]], [l + half * 0.45, ...outer[k]], [l + half * 0.45, ...outer[i]]], [0, flat ? Math.sign(outer[i][0] - mid[1]) : 0, flat ? 0 : Math.sign(outer[i][1] - mid[0])], "#ffffff", plain); }
  };

  // 通路ごとの、入れる向き。広い通路は両方、ほかは入口と出口が交互。扉は、通り抜ける先の端だけにある1組が閉じる
  const ways = [direction], width = (k) => (k === wide ? BROAD : LANE);
  const looks = ways.map((v, k) => (steel ? "steel" : cards ? "green" : "black"));
  let w = start;
  for (let k = 0; k <= n; k++) {
    for (const [lane, side, o] of [[k - 1, w, 1], [k, w + WIDTH * ((k > 0) + (k < n)), -1]]) { // side は通路に面した面、o は機械の奥へ向かう向き
      if (lane < 0 || lane >= n) continue;
      const alone = k === 0 || k === n, look = LOOKS[looks[lane]], s = -o, rim = side + o * SHELL, back = side + o * WIDTH, mine = turn ? s * -dir : s * dir; // mine は、当てる所のある端（＋1 が入る側）
      const near = mine > 0 ? whole(READER, PLAIN) : whole(PLAIN, READER);
      box(0.13, LENGTH - 0.13, 0, 0.09, side + o * 0.012, back - o * 0.012, BASE);
      band(near, side, rim, look.kind ?? "enamel", look.shell);
      plate(near, side, s, "brushed", STEEL);
      const hoop = whole(HOOP, HOOP), inside = whole(INNER, INNER);
      band(hoop, rim, back, ...look.hoop);
      for (let i = 1; i < hoop.length; i++) { const f = [[...hoop[i - 1], rim], [...hoop[i], rim], [...inside[i], rim], [...inside[i - 1], rim]]; if (Math.hypot(hoop[i][0] - inside[i][0], hoop[i][1] - inside[i][1]) > 1e-4 || Math.hypot(hoop[i - 1][0] - inside[i - 1][0], hoop[i - 1][1] - inside[i - 1][1]) > 1e-4) put(look.hoop[0], f, [0, 0, s], look.hoop[1]); }
      plate(inside, rim + o * 0.006, s, "enamel", "#121416"); // 枠の内側の、黒い樹脂の板
      if (alone) plate(hoop, back, o, "brushed", STEEL);

      // 通路に面した側の板。継ぎ目・取っ手・音の出る穴・点検の窓
      const skin = side + s * 0.0015, mark = (l0, l1, h0, h1, name = "ink", tint = "#ffffff") => put("wicket", [[l0, h0, skin], [l1, h0, skin], [l1, h1, skin], [l0, h1, skin]], [0, 0, s], tint, region(SOLID[name] ?? PLACES[name]));
      const long = width(lane) / 2 - 0.025, hinge = Math.max(0.35, long + 0.055), door = ways[lane] < 0 ? 1 : -1; // door は、扉が閉じる端
      for (const h of [0.385, 0.7]) mark(0.012, LENGTH - 0.012, h, h + 0.0025);
      if (hinge < 0.6) for (const h of [0.55]) mark(hinge + 0.03, LENGTH - hinge - 0.03, h, h + 0.0025);
      for (const l of [0.56, 1.04]) { mark(l, l + 0.0025, 0.1, 0.385); mark(l - 0.03, l + 0.05, 0.585, 0.605, "grille"); }
      mark(0.755, 0.845, 0.775, 0.815); mark(0.763, 0.837, 0.788, 0.812, "white", "#85898b");
      for (const end of [1, -1]) { // 入る側の端と、奥の端
        const q = (d) => (end > 0 ? d : LENGTH - d), span = (d0, d1) => [Math.min(q(d0), q(d1)), Math.max(q(d0), q(d1))], shuts = end === door;
        mark(...span(hinge - 0.03 - long, hinge + 0.03), 0.392, 0.688, shuts ? "ink" : "white", shuts ? "#ffffff" : "#3a3d3f"); // 扉をしまう、へこんだ所
        box(...span(hinge + 0.002, hinge + 0.026), 0.392, 0.688, side - s * 0.002, side + s * 0.016, "#d3d6d6", "brushed"); // 軸
        if (shuts) leaf([q(hinge - 0.017), side + s * 0.02], s * (long - 0.024), end, side + s * (width(lane) / 2), ways[lane] === 0 || ways[lane] === end, ways[lane] === 0 || ways[lane] === -end);
        else { // しまったままの扉。面とほぼそろう
          const [a, c] = span(hinge - 0.017 - long + 0.02, hinge - 0.004), deep = side + s * 0.008;
          put("wicket", [[a + 0.01, 0.41, deep], [c - 0.01, 0.41, deep], [c - 0.01, 0.67, deep], [a + 0.01, 0.67, deep]], [0, 0, s], "#ffffff", region(SOLID[steel ? "guard" : "door"]));
          for (const [l0, l1, nl] of [[a, a + 0.01, -1], [c, c - 0.01, 1]]) put("wicket", [[l0, 0.4, skin], [l1, 0.41, deep], [l1, 0.67, deep], [l0, 0.68, skin]], [nl * 0.6, 0, s * 0.8], "#ffffff", region(SOLID[steel ? "guard" : "door"]));
          for (const [h0, h1, nh] of [[0.4, 0.41, -1], [0.68, 0.67, 1]]) put("wicket", [[a, h0, skin], [c, h0, skin], [c - 0.01, h1, deep], [a + 0.01, h1, deep]], [0, nh * 0.6, s * 0.8], "#ffffff", region(SOLID[steel ? "guard" : "door"]));
        }

        // 端の面。輪郭に沿って絵を貼る。u は本体の幅の中の 0〜1 で、端に向かって立つ人から見て左から
        const shape = LINES[end === mine ? "reader" : "plain"], right = turn ? end * dir : -end * dir, [low, high] = [Math.min(side, rim), Math.max(side, rim)], across = (u) => (right > 0 ? low + u * SHELL : high - u * SHELL);
        const on = (line, sAt, lift) => { const p = line.spot(sAt, lift); return { p: [q(p.l), p.h], n: [end * p.n[0], p.n[1], 0] }; };
        const patch = (name, s0, s1, u0 = 0.04, u1 = 0.96, { line = shape, tint = "#ffffff", lift = 0.0015, at = across, cell = PLACES[name] ?? SOLID[name] } = {}) => {
          const cuts = line.stops(s0, s1);
          for (let i = 1; i < cuts.length; i++) { const [a, c] = [on(line, cuts[i - 1], lift), on(line, cuts[i], lift)], v = (x) => (x - s0) / (s1 - s0); put("wicket", [[...a.p, at(u0)], [...a.p, at(u1)], [...c.p, at(u1)], [...c.p, at(u0)]], a.n.map((x, j) => x + c.n[j]), tint, region(cell, v(cuts[i - 1]), v(cuts[i])), [a.n, a.n, c.n, c.n]); }
        };
        for (const seam of [0.385, 0.665]) { patch("ink", seam, seam + 0.0025, 0, 1); patch("ink", seam, seam + 0.0025, 0, 1, { line: LINES.hoop, at: (u) => rim + (back - rim) * u, tint: "#777777" }); }
        const number = (flip, u0, u1) => patch(null, 0.17, 0.205, u0, u1, { cell: plateCell((plateNo - 1) % 12, Number(flip)) });
        if (end !== mine) { number(true, 0.36, 0.7); patch("pane", 0.9, 0.98, 0.06, 0.94); continue; }
        const open = ways[lane] === 0 || ways[lane] === end, ticket = looks[lane] !== "green";
        number(false, 0.32, 0.66);
        patch("caution", 0.255, 0.35, 0.14, 0.86);
        patch(open ? (ticket ? "enter" : "only") : "refuse", 0.47, 0.585, 0.06, 0.94);
        if (ticket) {
          patch("ticket", 0.675, 0.742, 0.06, 0.94);
          patch("slot", 0.763, 0.832, 0.13, 0.87, { lift: 0.0025 });
          // きっぷの入口の、浮き出した黄色い枠
          const ring = (size) => Array.from({ length: 20 }, (_, i) => { const a = ((i + 0.5) / 20) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(d)) ** 0.82; return [0.5 + c * k * (0.44 - size / SHELL), 0.7975 + d * k * (0.043 - size)]; }), rings = [[ring(0), 0.001], [ring(0.001), 0.006], [ring(0.0075), 0.006], [ring(0.009), 0.002]].map(([list, lift]) => list.map(([u, t]) => { const v = on(shape, t, lift); return { p: [...v.p, across(u)], n: v.n }; }));
          for (let r = 1; r < 4; r++) for (let i = 0; i < 20; i++) { const j = (i + 1) % 20; put("wicket", [rings[r - 1][i].p, rings[r - 1][j].p, rings[r][j].p, rings[r][i].p], rings[1][i].n, r === 2 ? "#ffffff" : "#d8d8d8", region(SOLID.yellow)); }
        } else patch("words", 0.685, 0.85, 0.06, 0.94);
        patch(open ? "card" : "stop", 0.885, 1.022, 0.03, 0.97);
        const hump = shape.at[READER.findIndex(([l]) => l === 0.345)];
        patch("title", hump + 0.004, hump + 0.046, 0.04, 0.96);
        const first = b.part('wicket').uv.length;
        patch("fare", hump + 0.052, hump + 0.142, 0.04, 0.96);
        b.readers.set(end,{first,base:b.part('wicket').uv.slice(first)});
      }
      // 枠の上の、人を見つける黒い目と、黄色い帯
      for (const end of [1, -1]) {
        const q = (d) => (end > 0 ? d : LENGTH - d), m = (rim + back) / 2;
        box(Math.min(q(0.36), q(0.52)), Math.max(q(0.36), q(0.52)), TALL - 0.001, TALL + 0.011, m - 0.013, m + 0.013, "#15171a");
        if (end !== mine) continue;
        const right = turn ? end * dir : -end * dir, [low, high] = [Math.min(rim, back), Math.max(rim, back)], line = LINES.hoop, cuts = line.stops(0.66, 0.93), v = (x) => (x - 0.66) / 0.27, at = (u) => (right > 0 ? low + u * (high - low) : high - u * (high - low));
        for (let i = 1; i < cuts.length; i++) { const [a, c] = [cuts[i - 1], cuts[i]].map((x) => { const p = line.spot(x, 0.0015); return { p: [q(p.l), p.h], n: [end * p.n[0], p.n[1], 0] }; }); put("wicket", [[...a.p, at(0.16)], [...a.p, at(0.84)], [...c.p, at(0.84)], [...c.p, at(0.16)]], a.n.map((x, j) => x + c.n[j]), "#ffffff", region(PLACES.tape, v(cuts[i - 1]), v(cuts[i])), [a.n, a.n, c.n, c.n]); }
      }
    }
    w += WIDTH * ((k > 0) + (k < n)) + (k < n ? width(k) : 0);
  }
  // 余った幅をふさぐ、ステンレスの柵
  for (const [a, c] of [[w0, start], [start + total(n), w1]]) {
    if (c - a < 0.12) continue;
    const l = LENGTH / 2;
    for (const h of [0.12, 0.95]) box(l - 0.02, l + 0.02, h, h + 0.04, a, c, "#c4c8c9", "brushed");
    for (let k = 0, count = Math.max(1, Math.round((c - a) / 0.12)); k <= count; k++) { const at = a + 0.02 + ((c - a - 0.04) * k) / count; box(l - 0.012, l + 0.012, k % count ? 0.14 : 0, 0.97, at - 0.012, at + 0.012, "#c4c8c9", "brushed"); }
  }
}

// ---- passage.js / Himeyama
// 改札機の扉と、IC カードのタッチ。扉はどれも閉じていて、歩く人がカードを当てると開き、通り終えると閉じる。
// 扉の形は wickets.js の leaf が、描く形の中へ積む。ここでは、できあがった形から扉を探して回す。

const SWING = 0.16; // 扉が開ききるまでの時間 (秒)
const REACH = 0.85, TOUCH = 0.28; // 手を伸ばし始める所と、カードが当たる所。改札機の端までの距離 (m)
const PAD = [0.25, 0.89]; // カードを当てる面の、端からの奥行きと高さ (m)
const own = new THREE.Matrix4(), v = new THREE.Vector3();

class Turnstiles {
  /** beep(通れるか) は、カードを当てたときに呼ぶ。 */
  constructor(world, beep) { Object.assign(this, { world, beep, lanes: new Map(), slow: false, tap: null }); }

  /** できた形から、扉を通路ごとにまとめる。まだ街に置かれていない形は、次に回す。 */
  #gather() {
    for (const mesh of LEAVES) {
      let root = mesh;
      while (root.parent && root !== this.world) root = root.parent;
      if (root !== this.world) continue;
      LEAVES.delete(mesh);
      mesh.updateWorldMatrix(true, false);
      own.copy(this.world.matrixWorld).invert().multiply(mesh.matrixWorld);
      const { position, normal, color } = mesh.geometry.attributes, made = new Set(), point = (i) => new THREE.Vector3().fromBufferAttribute(position, i);
      for (let i = 0; i < position.count; i += LEAF) {
        const [hinge, near, far] = [0, 1, 2].map((k) => point(i + k)), pass = [color.getX(i) > 0.5, color.getY(i) > 0.5];
        const a = near.clone().applyMatrix4(own), b = far.clone().applyMatrix4(own), id = [a, b].map((p) => `${Math.round(p.x*10)},${p.y.toFixed(1)},${p.z.toFixed(1)}`).sort().join("|");
        let lane = this.lanes.get(id);
        if (!lane) this.lanes.set(id, (lane = { ends: [a, b], pass: [false, false], leaves: [], wide: 0, inset: 0, open: false, turn: 0, used: false, geometry: mesh.geometry }));
        lane.pass = pass;
        const back = near.clone().sub(far).setY(0).normalize(), side = near.clone().sub(hinge).setY(0); // back = 開いたときに扉が向く、手前の端の向き
        lane.inset = side.dot(back);
        side.addScaledVector(back, -lane.inset);
        lane.wide = side.length() + 0.02;
        side.normalize();
        const rest = [];
        for (let k = i + 3; k < i + LEAF; k++) {
          const p = point(k).sub(hinge), n = new THREE.Vector3().fromBufferAttribute(normal, k);
          rest.push([k, p.dot(side), p.dot(back), p.y, n.dot(side), n.dot(back), n.y]);
        }
        for (const k of [1, 2]) position.setXYZ(i + k, hinge.x, hinge.y, hinge.z); // 位置を伝えるだけの三角形は、つぶす
        lane.leaves.push({ hinge, side, back, rest, position, normal });
        made.add(id);
      }
      position.needsUpdate = true;
      mesh.geometry.boundingSphere ??= (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
      mesh.geometry.addEventListener("dispose", () => { for (const id of made) if (this.lanes.get(id)?.geometry === mesh.geometry) this.lanes.delete(id); });
    }
  }

  #swing(lane) {
    const s = lane.turn * lane.turn * (3 - 2 * lane.turn) * (Math.PI / 2), sin = Math.sin(s), cos = Math.cos(s);
    for (const { hinge, side, back, rest, position, normal } of lane.leaves) {
      for (const [k, a, d, y, na, nd, ny] of rest) {
        v.copy(hinge).addScaledVector(side, a * cos - d * sin).addScaledVector(back, a * sin + d * cos);
        position.setXYZ(k, v.x, hinge.y + y, v.z);
        v.set(0, ny, 0).addScaledVector(side, na * cos - nd * sin).addScaledVector(back, na * sin + nd * cos);
        normal.setXYZ(k, v.x, v.y, v.z);
      }
      position.needsUpdate = normal.needsUpdate = true;
    }
  }

  /** 毎フレーム呼ぶ。at は歩く人の足元、velocity はその速さ。歩いていなければ at は null。 */
  update(dt, at, velocity, valid=true) {
    if (LEAVES.size) this.#gather();
    this.slow = false;
    this.tap = null;
    for (const lane of this.lanes.values()) {
      const [a, b] = lane.ends;
      let inside = false;
      if (at && Math.abs(at.x - a.x) < 5 && Math.abs(at.z - a.z) < 5 && Math.abs(at.y - a.y) < 1) {
        const long = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long, l = (at.x - a.x) * dx + (at.z - a.z) * dz, w = (at.z - a.z) * dx - (at.x - a.x) * dz; // w は、a から見て右が正
        inside = Math.abs(w) < lane.wide + 0.15 && l > -REACH - 0.2 && l < long + REACH + 0.2;
        if (inside) {
          const go = velocity.x * dx + velocity.z * dz, end = lane.used ? lane.end : go > 0 ? 0 : 1, way = end ? -1 : 1, rest = end ? l - long : -l; // rest は、手前の端までの距離
          if (Math.abs(w) < lane.wide) this.slow = true;
          if (!lane.used && rest < REACH && rest > -0.35 && go * way > 0.001 && Math.abs(w) < lane.wide) {
            this.tap = this.#pad(lane, end, dx * way, dz * way);
            if (rest < TOUCH) { Object.assign(lane, { used: true, end, hold: 0.32, open: valid && lane.pass[end] }); this.beep(lane.open); }
          } else if (lane.used && lane.hold > 0) { lane.hold -= dt; this.tap = this.#pad(lane, end, dx * way, dz * way); }
          if (lane.used && lane.open && (end ? -l : l - long) > 0.4) lane.open = false; // 通り終えた
        }
      }
      if (!inside && lane.used) lane.open = lane.used = false;
      const to = lane.open ? 1 : 0;
      if (lane.turn !== to) { lane.turn = THREE.MathUtils.clamp(lane.turn + Math.sign(to - lane.turn) * (dt / SWING), 0, 1); this.#swing(lane); }
    }
  }
  /** 端 end から (dx, dz) へ進む人の右にある、カードを当てる面。 */
  #pad(lane, end, dx, dz) {
    const p = lane.ends[end], side = lane.wide + 0.085;
    return new THREE.Vector3(p.x + dx * PAD[0] - dz * side, p.y + PAD[1], p.z + dz * PAD[0] + dx * side);
  }

  /** (x, z) の近くの、閉じている扉。ホームドアと同じ形 [{ x, y, z, angle, half }] で返す。 */
  closed(x, z) {
    const list = [];
    for (const { ends: [a, b], wide, inset, open } of this.lanes.values()) {
      if (open || Math.abs(x - a.x) > 5 || Math.abs(z - a.z) > 5) continue;
      const long = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long;
      list.push({ x: a.x + dx * inset, y: a.y, z: a.z + dz * inset, angle: Math.atan2(-dz, dx), half: wide });
    }
    return list;
  }
}

function gate({operator='jr',wide=true,number=1,direction=0,cards=false}={}) {
  if (disposed) throw new Error('Disposed Wickets03 kit');
  if (![-1,0,1].includes(direction)) throw new RangeError('gate direction');
  initWicket();
  const inside = wide ? BROAD : LANE, half = inside/2+WIDTH, end = LENGTH/2;
  const group = new THREE.Group(), b = source ? new source.Builder() : builder(group);
  const options={along:'z',from:end,dir:-1,across:[-half,half],y:0,guide:0,lanes:1,
    opening:inside,steel:operator==='odakyu',cards,direction,plateNo:number};
  if (source) {
    b.readers = new Map();
    b.realCityLane={opening:inside,direction,readers:b.readers,plate:flip=>plateCell((number-1)%12,flip)};
    source.wickets(b,options);
    const made=b.build();
    if (b.readers.size!==2) throw Error('Missing REAL CITY gate connection');
    for (const mesh of made.children) {
      if (mesh.material===source.MATERIALS.wicket) {mesh.name='wicket';mesh.material=MATERIALS.wicket}
      if (mesh.material===source.MATERIALS.flap) {
        mesh.name='flap';
        // The isolated local origin would otherwise generate separate lane
        // identifiers for "-0.0" and "0.0" in passage.js. Align marker
        // triangles only. All visible door vertices retain source positions.
        const pos=mesh.geometry.attributes.position;
        for (let start=0;start<pos.count;start+=source.LEAF) {
          pos.setX(start+1,0);
          pos.setX(start+2,0);
        }
      }
    }
    group.add(made);
  } else {
    wickets(b,options);
    b.finish();
  }
  let event = null, volume = 0, accepted = 0, denied = 0, passed = 0, approach = 0;
  // Change only this reader's UV patch. Every lane shares a single atlas.
  const readers = b.readers, uv = group.getObjectByName('wicket').geometry.attributes.uv;
  let display = 0, remaining = 0;
  function readout(side,kind) {
    if (display) {
      const {first,base} = readers.get(display);
      uv.array.set(base,first);
    }
    display = side;
    if (side) {
      const {first,base} = readers.get(side);
      const [u,v,w,h] = PLACES.fare, [a,d,width,height] = PLACES[kind];
      for (let i=0; i<base.length; i+=2) {
        uv.array[first+i]=(a+(base[i]*ATLAS[0]-u)*width/w)/ATLAS[0];
        uv.array[first+i+1]=1-(d+((1-base[i+1])*ATLAS[1]-v)*height/h)/ATLAS[1];
      }
      remaining = 1.1;
    }
    uv.needsUpdate = true;
  }
  let previous = null, blocked = false;
  const Motor = source ? source.Turnstiles : Turnstiles;
  const motor = new Motor(group,ok=>{
    if (ok) { event='accepted'; accepted++; }
    else { event='denied'; denied++; }
    beep(event,volume);
  });
  motor.update(0,null,null);
  const lane = motor.lanes.values().next().value;
  if (!lane || motor.lanes.size!==1 || lane.leaves.length!==2)
    throw new Error('Wickets03 gate must have a single aisle and paired leaves');
  // Folded leaves can project outside the initial bounding sphere.
  lane.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,.54,0),1.2);
  const stats = ()=>({accepted,denied,passed,blocked,slow:motor.slow,open:lane.open,turn:lane.turn,
    tap:motor.tap,leaves:lane.leaves.length,direction});
  function update(dt,{x,z,valid=true,volume:gain=0}={}) {
    event = null;
    volume = gain;
    blocked = false;
    const seconds = Math.max(0,dt);
    if (display && (remaining-=seconds)<=0) readout(0);
    const nearby = Number.isFinite(x) && Number.isFinite(z) && Math.abs(x)<=half && Math.abs(z)<end+REACH+.2;
    if (!nearby) {
      motor.update(seconds,null,null);
      previous = null;
      approach = 0;
      return {...stats(),event,x,z};
    }
    // Collision belongs to this module only inside its own footprint.
    // Outside a gate's width, a neighbouring gate handles the same pedestrian.
    const margin = inside/2-.055, barrier = end+.035;
    const entry = Math.sign(previous?.z ?? z) || 1;
    if (Math.abs(x)>margin && Math.abs(z)<barrier) {
      if (previous && Math.abs(previous.z)<barrier && Math.abs(previous.x)<=margin)
        x = Math.sign(x)*margin;
      else z = entry*barrier;
      blocked = true;
    }
    const speed = previous ? (z-previous.z)/Math.max(.001,seconds) : 0;
    const at = Math.abs(x)<=margin ? {x,y:0,z} : null;
    // A previously rejected card can be retried after backing away.
    if (lane.used && Math.abs(z)>end+REACH && !lane.open) lane.used=false;
    // A fresh touch is needed after reversing at either end, even if
    // the pair of leaves hasn't completed its closing motion.
    if (lane.used && previous && approach===0 && Math.abs(previous.z)>end &&
        ((lane.open && speed*previous.z<0) || (Math.abs(previous.z)>end+.4 && speed*previous.z<0))) {
      lane.open=lane.used=false;
    }
    // Temporary credential restrictions belong to this visitor only.
    const permission=lane.pass;
    if (source&&!valid) lane.pass=[false,false];
    try { motor.update(seconds,at,{x:0,z:speed},valid); }
    finally { lane.pass=permission; }
    if (event) readout(entry,event);
    if (event==='accepted') approach=entry;
    if (!lane.used) approach=0;
    if (at && !lane.open && Math.abs(z)<barrier) {
      z = entry*barrier;
      blocked = true;
    }
    if (approach && z*approach < -end) {
      event='passed';
      passed++;
      approach=0;
    }
    if (approach && z*approach>end+TOUCH && z*speed>0) {
      lane.open=lane.used=false;
      approach=0;
    }
    previous = {x,z};
    return {...stats(),event,x,z};
  }
  return product('gate-'+operator+'-'+number,[half*2,1.011,LENGTH],group,{update,stats});
}


function machine({operator='jr',kind='ticket'}={}) {
  if (disposed) throw new Error('Disposed Wickets03 kit');
  const odakyu = operator==='odakyu', fare = kind==='fare';
  const sellerKey = 'seller-'+operator+'-'+kind;
  const group = new THREE.Group(), body = new THREE.Group(), b = source ? new source.Builder() : builder(body);
  group.add(body);
  body.rotation.y = -Math.PI/2;

// ---- sellers.js / Himeyama
// JR の駅の券売機。長さの単位は m。
// 形・色・部品の割合は、正面から撮った写真で測った値。大きさは、幅を 0.72 と見積もって決めた。会社や IC カードの標章は入れない。
// 正面の絵は写真と同じ並びの1枚で、面ごとに、写真での位置（px）に当たる所を貼る。

const LEFT = 85, RIGHT = 665, TOP = 28, BOTTOM = 1070; // 写真の中の、機械の範囲 (px)
const WIDTH = 0.72;
const UNIT = WIDTH / (RIGHT - LEFT);
/** 正面の輪郭 [写真の y, 床からの高さ, 壁からの出]。上から、看板・画面・操作盤・投入口。 */
const PROFILE = [[TOP, 1.87, 0.25], [293, 1.55, 0.13], [640, 1.13, 0.2], [745, 1, 0.345], [BOTTOM, 0.6, 0.36]];
const CREAM = "#d6d5c9", GRAY = "#8d8e8c", BLACK = "#1d1e20";
const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", sans-serif', LATIN = 'Arial, "Helvetica Neue", sans-serif';
/** 引っ込んだ所 [x0, y0, x1, y1, 深さ, 中の色]。 */
const HOLES = [[176, 796, 270, 842, 0.05, BLACK], [313, 770, 415, 852, 0.07, BLACK], [471, 767, 648, 838, 0.07, "#8e8163"], [112, 886, 438, 1038, 0.15, GRAY]];

// ---------- 絵 ----------
const SCALE = 1.25;
function draw(g, lit) {
  const fill = (color, x0, y0, x1, y1, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.fill(); };
  const text = (value, x, y, size, color, align = "left", font = GOTHIC, width = 400) => { Object.assign(g, { font: `bold ${size}px ${font}`, fillStyle: color, textAlign: align, textBaseline: "middle" }); g.fillText(value, x, y, width); };
  const dark = (color) => (lit ? "#000" : color); // 光らない所
  g.scale(SCALE, SCALE);
  g.translate(-LEFT, -TOP);
  fill(dark(CREAM), LEFT, TOP, RIGHT, BOTTOM);

  // 看板。左は灰色、右は黒
  fill(dark("#e4e3db"), LEFT, TOP, RIGHT, 293);
  fill(dark(fare?"#ba821a":odakyu?"#1988b9":"#5b585b"), 97, 38, 262, 291);
  fill(dark(fare?"#7a4f10":odakyu?"#005282":"#262425"), 262, 38, 653, 291);
  const ink = lit ? "#77787a" : "#f1f1ef";
  text(fare?"自動精算機":odakyu?"小田急線":"定期券・Suica", 280, 82, 47, ink, "left", GOTHIC, 352);
  text(fare?"のりこし精算":"きっぷ・チャージ", 280, 143, 43, ink, "left", GOTHIC, 310);
  fill(lit ? "#8a6f86" : "#e7c4de", 270, 184, 640, 194);
  (fare?["Fare Adjustment","IC Card","Tickets"]:["Commuter Pass", odakyu?"PASMO":"Suica", "Tickets, Charge"]).forEach((v, i) => text(v, 288, 217 + i * 29, 23, lit ? "#5a5b5d" : "#d8d8d6", "left", LATIN, 164));
  if (!lit) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 13; c++) fill("#1e1d1f", 142 + c * 7.6, 224 + r * 8.4, 145.4 + c * 7.6, 227.4 + r * 8.4, 2); // 声の出る穴
    text("防犯カメラ作動中", 456, 206, 9, "#cfcfcd");
    fill("#0f1011", 456, 218, 514, 277);
    const mirror = g.createLinearGradient(0, 219, 0, 277); // 後ろが見える鏡
    for (const [t, c] of [[0, "#d9d8c9"], [0.45, "#8f948d"], [0.55, "#5c6262"], [1, "#a9aaa2"]]) mirror.addColorStop(t, c);
    fill("#e9e8e0", 520, 217, 611, 279, 5); fill(mirror, 524, 221, 607, 275, 4);
  }

  // 画面
  fill(dark("#aeb0a9"), 203, 332, 586, 633, 6);
  fill(dark("#101214"), 210, 337, 579, 627);

  if (fare) {
    const accent = odakyu ? '#0069a3' : '#356643';
    fill('#f7f9f6',217,346,571,620);
    fill(accent,217,346,571,389);
    text('のりこし精算',393,369,22,'#fff','center');
    text('きっぷ または ICカードを',394,423,18,'#162a36','center');
    text('お入れください',394,451,21,'#162a36','center');
    fill('#fff1b0',263,490,523,579,8);
    text('↓',393,516,38,'#75451d','center');
    text('Ticket or IC card',393,556,16,'#75451d','center',LATIN);
  } else if (odakyu) {
    // app/shukugawara.js machine() LCD grid, fitted to the seller mesh.
    fill('#26333b',217,346,571,620);
    text('きっぷをお選びください',394,368,16,'#fff','center');
    const values = [140,170,200,230,260,290,320,360,400,440,480,520,560,600,640,680];
    for (let y=0; y<4; y++) for (let x=0; x<4; x++) {
      g.fillStyle = (x+y)%3 ? '#9ed0e6' : '#f3d36b';
      g.fillRect(228+x*84,390+y*47,78,41);
      text(String(values[y*4+x]),267+x*84,411+y*47,23,'#26333b','center',LATIN);
    }
    text('駅名検索　　チャージ　　特急券',394,598,16,'#fff','center');
  } else {
  fill("#dfe4e6", 217, 346, 571, 620);
  fill("#eef1f0", 217, 346, 571, 372);
  fill("#d3d9dc", 217, 372, 271, 620);
  fill("#79b04b", 217, 384, 273, 413); text("きっぷ", 222, 399, 13, "#fff");
  text("グリーン券", 221, 444, 10, "#3a4044"); text("購入", 221, 550, 10, "#3a4044"); text("チャージ", 221, 562, 10, "#3a4044"); text("定期券", 221, 581, 10, "#3a4044");
  fill("#f0b72c", 217, 596, 271, 620); text("払いもどし", 220, 608, 10, "#3a3020");
  text("ご希望のボタンを押してください。", 284, 400, 11, "#7e8890");
  fill("#f0bd3c", 507, 395, 555, 420, 2); text("駅名検索", 531, 408, 10, "#5a4210", "center");
  [150, 190, 200, 240, 330, 420, 510, 590, 680, 770, 860, 990, 1170, 1340, 1520, 1690].forEach((v, i) => {
    const x = 283 + (i % 6) * 46, y = 428 + Math.floor(i / 6) * 31.5;
    fill("#23272a", x, y, x + 44, y + 25, 1); text(String(v), x + 22, y + 11, 14, "#fff", "center", LATIN);
  });
  [["東京山手線内", 1980], ["大井町・川崎方面", 2310], ["東神奈川・横浜方面", 2640], ["大船・鎌倉方面", 3080], ["新木場・舞浜方面", 2310], ["赤羽・十条方面", 1980]].forEach(([to, fare], i) => {
    const x = 281 + (i % 3) * 93, y = 523 + Math.floor(i / 3) * 33;
    fill("#23272a", x, y, x + 91, y + 26, 1); text(to, x + 45, y + 9, 9.5, "#fff", "center", GOTHIC, 86); text(String(fare), x + 45, y + 20, 9, "#fff", "center", LATIN);
  });
  fill("#23272a", 517, 589, 562, 614, 1); text("入場券", 539, 597, 9, "#fff", "center"); text("150", 539, 608, 10, "#fff", "center", LATIN);
  }
  // 画面の左の、枚数のボタン
  fill(lit ? "#8a4c18" : "#e9a052", 146, 480, 168, 510, 2); fill(lit ? "#6a2a22" : "#e6b7a8", 142, 536, 167, 566, 2); fill(dark("#c5c6c0"), 139, 594, 162, 624, 2);
  if (!lit) {
    for (const [x, y, c] of [[157, 488, "#fff"], [154, 544, "#c2382c"]]) { fill(c, x - 3, y - 4, x + 3, y + 2, 3); fill(c, x - 4, y + 3, x + 4, y + 14, 1); }
    text("領収書", 150, 609, 7, "#4a4c4d", "center");
  }

  // 操作盤
  fill(dark("#c6c5bb"), 100, 652, 440, 738, 10);
  fill(dark("#cfcec4"), 527, 652, 655, 738, 8);
  if (!lit) {
    text("よびだし", 112, 676, 10, "#333"); text("Call", 112, 687, 8, "#333", "left", LATIN); text("とりけし", 186, 676, 10, "#333"); text("Cancel", 186, 687, 8, "#333", "left", LATIN);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) fill("#b9b8ae", 548 + c * 10, 676 + r * 11, 551 + c * 10, 679 + r * 11, 2); // 点字
  }
  fill(dark("#3b3d3f"), 258, 671, 435, 705, 2);
  text("投入金額", 266, 679, 9, lit ? "#444" : "#e6e6e2"); text("Total Amount", 266, 690, 8, lit ? "#444" : "#d0d0cc", "left", LATIN); text("円", 405, 696, 10, lit ? "#444" : "#e6e6e2");
  fill(dark("#a7a9a6"), 452, 668, 520, 736, 4);
  [1, 2, 3, 4, 5, 6, 7, 8, 9, "＊", 0, "#"].forEach((v, i) => { const x = 467 + (i % 3) * 19, y = 681 + Math.floor(i / 3) * 14; fill(dark("#53585a"), x - 7, y - 5, x + 7, y + 5, 5); if (!lit) text(String(v), x, y, 9, "#fff", "center", LATIN); });

  // 投入口の黄色い灯と、中の札。引っ込んだ所の絵は、その奥の面に貼る
  for (const [x0, x1] of [[164, 271], [311, 414], [471, 580]]) fill("#e6f21c", x0, 749, x1, 760, 3);
  if (!lit) {
    g.strokeStyle = "#b3b2a7"; g.lineWidth = 2;
    for (const r of [[166, 786, 114, 66], [304, 764, 120, 98]]) { g.beginPath(); g.roundRect(...r, 5); g.stroke(); }
    fill("#1b1c1e", 176, 796, 270, 842); fill("#eceae0", 190, 812, 256, 836, 2); text("↑", 223, 818, 12, "#1b1b1b", "center"); text("カード・定期", 223, 829, 10, "#1b1b1b", "center");
    fill("#1b1c1e", 313, 770, 415, 852); fill("#eceae0", 326, 800, 402, 842, 2); text("↑ 紙幣", 364, 815, 15, "#1b1b1b", "center"); text("まとめて挿入できます", 364, 833, 7.5, "#1b1b1b", "center");
    const well = g.createLinearGradient(471, 0, 648, 0); // 硬貨の入口
    for (const [t, c] of [[0, "#7d7053"], [0.3, "#a99a76"], [0.5, "#6e6248"], [1, "#b5a887"]]) well.addColorStop(t, c);
    fill(well, 471, 767, 648, 838); fill("#0c0c0c", 508, 796, 523, 832);
    fill("#e9e8df", 580, 772, 634, 830, 2); text("Coin", 600, 780, 9, "#222", "center", LATIN); text("← ¥", 607, 797, 18, "#222", "center"); text("硬貨はまとめて", 607, 814, 7, "#222", "center"); text("投入できます", 607, 823, 7, "#222", "center");
    for (const x of [222, 364]) { fill("#e4e3da", x - 26, 862, x + 26, 881, 2); text("▽", x, 872, 13, "#333", "center"); }
    // 受け取り口
    fill("#85868a", 112, 886, 438, 1038);
    for (const [x0, x1] of [[196, 286], [306, 428]]) { fill("#dcdcd4", x0 - 8, 902, x1, 910, 2); fill("#0e0f10", x0, 914, x1 - 4, 950, 2); }
    fill("#141517", 116, 916, 162, 966, 6);
    fill("#6c6d70", 298, 962, 432, 1030, 14); fill("#96979a", 190, 966, 284, 1030, 4);
    g.strokeStyle = "#a9a89d"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(540, 892, 103, 124, 6); g.stroke();
    g.beginPath(); g.arc(615, 1035, 10, 0, 7); g.stroke(); fill("#6c6d6b", 613, 1030, 617, 1040);
    fill("#2a2a2b", LEFT, 1047, RIGHT, BOTTOM);
  }
}
const sheet = (lit) => {
  const canvas = document.createElement("canvas");
  canvas.width = (RIGHT - LEFT) * SCALE;
  canvas.height = (BOTTOM - TOP) * SCALE;
  draw(canvas.getContext("2d"), lit);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
if (!source||odakyu||fare)
  MATERIALS[sellerKey] ??= new THREE.MeshStandardMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: "#ffffff", emissiveIntensity: 0.9, vertexColors: true, roughness: 0.45 });
function one(b, x, out, y, z) {
  /** 写真の (px, py) に当たる、正面の上の点。inward は、面から奥へ引っ込める量。 */
  const spot = (px, py, inward = 0) => {
    const i = Math.min(PROFILE.length - 1, Math.max(1, PROFILE.findIndex(([v]) => v >= py))), [v0, h0, d0] = PROFILE[i - 1], [v1, h1, d1] = PROFILE[i], t = (py - v0) / (v1 - v0);
    return [x + out * (d0 + (d1 - d0) * t - inward), y + h0 + (h1 - h0) * t, z - out * (px - (LEFT + RIGHT) / 2) * UNIT];
  };
  const put = (kind, points, hint, uvs, tint) => {
    const [p, q, r] = points, e = q.map((v, k) => v - p[k]), f = r.map((v, k) => v - p[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n), s = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? -1 : 1, order = s < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    b.face(kind, order.map((k) => points[k]), n.map((v) => (v * s) / l), uvs && order.map((k) => uvs[k]), tint);
  };
  /** 正面の四角。絵の同じ所を貼る。 */
  const patch = (x0, y0, x1, y1, inward = 0) => {
    const list = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
    put(sellerKey, list.map(([px, py]) => spot(px, py, inward)), [out, 0, 0], list.map(([px, py]) => [(px - LEFT) / (RIGHT - LEFT), 1 - (py - TOP) / (BOTTOM - TOP)]), "#ffffff");
  };
  const side = PROFILE.map(([, h, d]) => [x + out * d, y + h]);
  extrude(b, [[x, y + PROFILE[0][1]], ...side, [x, y + PROFILE.at(-1)[1]]], z - WIDTH / 2, z + WIDTH / 2, ["enamel", CREAM], (i) => (i === 0 || i === side.length ? ["enamel", CREAM] : [null]), { turn: true });
  b.box(x + out * 0.15, y, z, 0.3, 0.6, WIDTH - 0.04, "#7b7c7e", "enamel"); // 下の台
  for (let i = 1; i < PROFILE.length - 1; i++) patch(LEFT, PROFILE[i - 1][0], RIGHT, PROFILE[i][0]);
  // 投入口の面。引っ込んだ所を空けて張る
  const cuts = (k, from, to) => [...new Set([from, to, ...HOLES.flatMap((h) => [h[k], h[k + 2]])])].sort((p, q) => p - q), xs = cuts(0, LEFT, RIGHT), ys = cuts(1, 745, BOTTOM);
  for (let j = 1; j < ys.length; j++) for (let i = 1, from = 0; i < xs.length; i++) {
    const open = (k) => HOLES.some(([x0, y0, x1, y1]) => xs[k - 1] >= x0 && xs[k] <= x1 && ys[j - 1] >= y0 && ys[j] <= y1);
    if (open(i)) { from = i; continue; }
    if (i === xs.length - 1 || open(i + 1)) patch(xs[from], ys[j - 1], xs[i], ys[j]);
  }
  for (const [x0, y0, x1, y1, deep, tint] of HOLES) {
    patch(x0, y0, x1, y1, deep);
    const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    [[0, -1, 0], [0, 0, out], [0, 1, 0], [0, 0, -out]].forEach((n, i) => { const [p, q] = [ring[i], ring[(i + 1) % 4]]; put("enamel", [spot(...p), spot(...q), spot(...q, deep), spot(...p, deep)], n, null, tint); });
  }
  // 操作盤から出ているボタン
  const [, h0, d0] = PROFILE[2], [, h1, d1] = PROFILE[3], l = Math.hypot(h0 - h1, d1 - d0), n = [(out * (h0 - h1)) / l, (d1 - d0) / l, 0];
  for (const [px, py, r, high, tint] of [[162, 695, 10, 0.012, "#c9231d"], [221, 694, 10, 0.012, "#c9231d"], [171, 666, 19, 0.006, "#eceae2"]]) {
    const p = spot(px, py), at = (k) => p.map((v, j) => v + n[j] * k), radius = r * UNIT;
    b.tube(at(0), at(high), radius, tint, 14);
    b.tube(at(high), at(high + 0.001), [radius, 0.0005], tint, 14);
  }
  // 受け取り口の縁
  const lip = spot(275, 1038);
  b.box(lip[0] + out * 0.004, lip[1], lip[2], 0.02, 0.03, 326 * UNIT, "#77787b", "enamel");
}

  if (source) {
    source.sellers(b,{x:-.18,out:1,y:0,z:0,count:1,back:null});
    const made=b.build();
    for (const mesh of made.children) if (mesh.material===source.MATERIALS.seller) {
      mesh.name=sellerKey;
      if (odakyu||fare) mesh.material=MATERIALS[sellerKey];
    }
    body.add(made);
  } else {
    one(b,-.18,1,0,0);
    b.finish();
  }

  // A temporary slip emerges from the recessed tray, modelled separately
  // so one nearby machine never changes a neighbour's emissive texture.
  const paper = new THREE.Mesh(new THREE.BoxGeometry(.082,.002,.112),MATERIALS.paper);
  paper.name = 'dispensed-slip';
  paper.rotation.x = .06;
  paper.position.set(-.168,.757,.052);
  paper.visible = false;
  group.add(paper);
  let uses=0,clock=0;
  function use({volume=0}={}) {
    if (clock>0) return false;
    uses++;
    clock=1.65;
    beep(kind,volume);
    return true;
  }
  const stats = ()=>({operator,kind,uses,busy:clock>0,dispensed:paper.visible});
  function update(dt) {
    if (clock>0) {
      clock=Math.max(0,clock-Math.max(0,dt));
      paper.visible = clock>0 && clock<1.32;
      paper.position.z = .007+.131*THREE.MathUtils.clamp((1.32-clock)/.33,0,1);
    }
    return stats();
  }
  return product(sellerKey,[.72,1.87,.36],group,{use,stats,update});
}

return {gate,machine,unlock,beep,dispose};
};
