// Direct excerpts from Himeyama/nambu-simulator f55cace443171e3b6fa390d719c99397c9f08187.
// Creator permission for this project. See railwater17/README.md for source spans,
// adaptations, licenses and Tokachi controls. Local closure replaces ES module imports.
const railwater17 = (() => {
// app/surface.js — load baked JPEGs from the offline package.
const tiles = {};
let MATERIALS;
const NOISE = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** Blender で焼いた、繰り返し使える絵 (scripts/bake_textures.py)。 */
const loader = new THREE.TextureLoader();
function baked(name) {
  const map = tiles[name];
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  if (!name.endsWith("normal")) map.colorSpace = THREE.SRGBColorSpace;
  return { value: map };
}
/** 頂点の座標を渡し（foot があれば、高さはその足元の地面から測る）、色を決める GLSL (paint) と、面の向きを変える GLSL (bump)、間接光を弱める GLSL (shade) を差し込む。 */
function detail(material, name, { head = "", vertex = "", tail = "", pars = "", paint = "", shade = "", bump = "", uniforms = {} }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float foot;\nvarying vec3 local, facing_;${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nlocal = position - vec3(0.0, foot, 0.0); facing_ = normal;${vertex}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${tail}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 local, facing_;${NOISE}${pars}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n{${paint}\n}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{${bump}\n}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n{${shade}\n}`);
  };
  material.customProgramCacheKey = () => name;
  return material;
}

/** 地面に重ねて描く面を、見た目の位置を変えずに、奥行きだけ手前へずらす。地面の三角形との、わずかな高さの違いで欠けないようにする。 */
const OVERLAY = `
#ifndef DECK // 橋の床は、地面に重ねないので、手前へ寄せない
  float before_ = mvPosition.z * 0.96;
  gl_Position.z = (projectionMatrix[2][2] * before_ + projectionMatrix[3][2]) / 0.96;
#endif
`;

// Concrete on the original custom structures keeps its Tokachi surface.
// This fallback serves the rail web, points and exposed bank faces.
const plain = () => new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.93 });
/** 砕石。同じ絵の繰り返しが目立たないように、大きさと向きの違う2枚を、むらに合わせて混ぜる。 */
const ballast = () => detail(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), "ballast", {
  uniforms: { stones_: baked("ballast"), slant_: baked("ballast-normal") },
  pars: `
    uniform sampler2D stones_, slant_;
    uniform mat3 normalMatrix;
    float swap_(vec2 at) { return smoothstep(0.42, 0.58, noise(at * 0.7)); }
    /** 模様を貼る座標。盛土の縁の立った面では、縦に伸びないように、高さも使う。 */
    vec3 lay_(vec3 p) {
      vec3 w = abs(cross(dFdx(p), dFdy(p)));
      return w.y * 1.2 > max(w.x, w.z) ? vec3(p.xz, 1.0) : vec3(w.x > w.z ? p.z : p.x, p.y, 0.0);
    }
    vec2 other_(vec2 at) { return vec2(at.x * 0.8 - at.y * 0.6, at.x * 0.6 + at.y * 0.8) / 2.9; }`,
  paint: `
    vec2 at = lay_(local).xy;
    vec3 stone = mix(texture2D(stones_, at / 2.5).rgb, texture2D(stones_, other_(at)).rgb, swap_(at));
    float rust = noise(at * 0.5);
    diffuseColor.rgb *= stone * 5.4 * mix(vec3(1.0), vec3(0.94, 0.86, 0.79), rust * 0.6);`,
  bump: `
    vec3 lay = lay_(local);
    vec2 at = lay.xy;
    vec3 slant = texture2D(slant_, at / 2.5).xyz * 2.0 - 1.0, turned = texture2D(slant_, other_(at)).xyz * 2.0 - 1.0;
    turned.xy = vec2(turned.x * 0.8 + turned.y * 0.6, turned.y * 0.8 - turned.x * 0.6); // 回して貼った分を戻す
    slant = mix(slant, turned, swap_(at));
    float keep = smoothstep(40.0, 8.0, vViewPosition.z) * 0.8 * lay.z;
    normal = normalize(mix(normal, normalize(normalMatrix * vec3(slant.x, slant.z, slant.y)), keep));`,
});

/** 枕木と砕石を1枚に焼いた、ほかの路線の線路。 */
const sleepers = () => new THREE.MeshStandardMaterial({ map: baked("track").value, normalMap: baked("track-normal").value, vertexColors: true, color: new THREE.Color(1.25, 1.22, 1.16), roughness: 1 });

/** 車輪で磨かれたレールの上面。 */
const steel = () => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.3 });

// app/scenery.js — Builder for rail ribbons
const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const color = new THREE.Color();
/** 材質ごとに頂点をまとめ、少ない描画回数で済むようにする。 */
class Builder {
  constructor() { this.parts = {}; }

  part(kind) {
    return (this.parts[kind] ??= { position: [], normal: [], uv: [], color: [], foot: [] });
  }

  /** 底面の中心が (x, y, z) の箱。bay は壁の絵1枚分の幅と高さ。 */
  box(x, y, z, w, h, d, tint, kind = "plain", bay = [3.2, 3]) {
    const out = this.part(kind);
    const { position, normal, uv } = BOX.attributes;
    color.set(tint);
    const across = Math.max(1, Math.round(w / bay[0]));
    const along = Math.max(1, Math.round(d / bay[0]));
    const floors = Math.max(1, Math.round(h / bay[1]));
    for (let i = 0; i < position.count; i++) {
      out.position.push(x + position.getX(i) * w, y + (position.getY(i) + 0.5) * h, z + position.getZ(i) * d);
      out.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      const flat = Math.abs(normal.getY(i)) > 0.5;
      const count = Math.abs(normal.getX(i)) > 0.5 ? along : across;
      out.uv.push(flat ? 0.01 : uv.getX(i) * count, flat ? 0.01 : uv.getY(i) * floors);
      out.color.push(color.r, color.g, color.b);
    }
  }

  /** 材質別に三角形を登録する。 */
  face(kind, points, normal, uvs, tint) {
    const out = this.part(kind);
    color.set(tint);
    points.forEach((p, i) => {
      out.position.push(...p);
      out.normal.push(...normal);
      out.uv.push(...(uvs?.[i] ?? [0.01, 0.01]));
      out.color.push(color.r, color.g, color.b);
    });
  }
  build(shadow = true) {
    const group = new THREE.Group();
    for (const [kind, data] of Object.entries(this.parts)) {
      const geometry = new THREE.BufferGeometry();
      for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3]]) {
        geometry.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
      }
      if (data.move) geometry.setAttribute("move", new THREE.Float32BufferAttribute(data.move, 3)); // 動く踏段 (escalators.js)
      if (data.chart) geometry.setAttribute("chart", new THREE.BufferAttribute(data.chart, 2)); // 焼いた絵の中の位置 (roomlight.js)
      if (data.foot.length * 3 === data.position.length) geometry.setAttribute("foot", new THREE.Float32BufferAttribute(data.foot, 1));
      const mesh = new THREE.Mesh(geometry, MATERIALS[kind]);
      mesh.castShadow = shadow && !MATERIALS[kind].userData.flat;
      mesh.receiveShadow = true;
      MATERIALS[kind].userData.made?.(mesh);
      group.add(mesh);
    }
    return group;
  }
}

// app/turnouts.js — Junctions, narrow gauge. 1.067 m clear at the inside of the heads.
// 分岐と、線路どうしの交差。線路の位置関係から、トングレール・レールのすき間（クロッシング）・ガードレールの形を求める。
// 横位置はどれも、自分の線路の中心から測る。g は、相手の線路の中心の横位置。
const RAIL = 0.5665; // 線路の中心から、レールの頭の中心まで (m)
const HEAD = 0.033; // レールの頭の幅の半分
const FLANGE = 0.06; // 車輪のつばが通るすき間
const THROW = 0.1; // 開いている側のトングレールと、外側のレールの間隔
const BLADE = 8; // トングレールの長さ
const GUARD = RAIL - HEAD * 2 - FLANGE; // ガードレールの中心の横位置
const CROSS = RAIL * 2; // 相手とこれだけ離れた所で、内側のレールどうしが交わる
const REACH = 1.35; // 相手の線路がこれより近い所では、レールの形が変わる
const EASY = 1.3; // 分かれ始めの曲線が終わる所での、本線との間隔
const FULL = [-1, 1].map((side) => [side * RAIL - HEAD, side * RAIL + HEAD]);

/** 分かれ始めの曲線。本線との間隔 gap(x)（x は、線路の端から内側への距離）から、曲線が終わる位置 x と間隔・傾き・先端までの長さを決める。room は、端より先へ延ばせる長さ、least は傾きの下限。 */
function lead(gap, room, reach = 90, least = 0.045) {
  for (let G = EASY; G > 0.25; G -= 0.1) {
    let x = 0;
    while (x < reach && Math.abs(gap(x) ?? 0) < G) x += 0.5;
    const near = gap(x), far = gap(x + 6);
    if (x >= reach || near === null || far === null) return null;
    const slope = Math.max(least, (Math.abs(far) - Math.abs(near)) / 6), length = (2 * Math.abs(near)) / slope;
    if (length - x <= room || G < 0.36) return { x, gap: near, length: Math.min(length, x + Math.max(0, room)) };
  }
  return null;
}

/** 区間 [lo, hi] から [a, b] を除いた残りの、広いほう。 */
function without([lo, hi], a, b) {
  if (b <= lo || a >= hi) return [lo, hi];
  return a - lo > hi - b ? [lo, a] : [b, hi];
}

/** レールの頭の、左右の端の横位置。レールの無い所なら null。side は 1 が左。near は、近くの線路 { g, x, branch }。x は分岐の先端からの距離（分岐の間柄でなければ null）、branch は自分が分かれる側か。rail は、線路の中心からレールまで。 */
function head(side, near, rail = RAIL) {
  let span = [side * rail - HEAD, side * rail + HEAD];
  for (const { g, x, branch } of near) {
    const facing = x !== null;
    if (facing && side * g > 0) { // 相手のレールの内側を通る、先の細いトングレール
      const wide = Math.min(HEAD * 2, Math.abs(g) + (branch ? 0.01 : 0));
      if (wide < 0.012) return null;
      const inner = side * (rail - HEAD - (branch ? THROW * Math.max(0, 1 - x / BLADE) : 0)), outer = inner + side * wide;
      span = [Math.min(inner, outer), Math.max(inner, outer)];
    }
    for (const other of facing ? [-side] : [-side, side]) {
      const a = g + other * (rail - HEAD - FLANGE), b = g + other * (rail - HEAD);
      span = without(span, Math.min(a, b), Math.max(a, b));
    }
    if (span[1] - span[0] < 0.008) return null;
  }
  return span;
}

/** 自分の線路に付くガードレール [始まり, 終わり, 横位置を返す関数]。list は、相手の線路の近くを細かく区切った { at, g }。 */
function guards(list) {
  const out = [];
  const add = (from, to, d, flareFrom, flareTo) => out.push([from, to, (at) => Math.sign(d) * (Math.abs(d) - 0.07 * Math.max(flareFrom ? 1 - (at - from) / 0.45 : 0, flareTo ? 1 - (to - at) / 0.45 : 0, 0))]);
  for (let i = 1; i < list.length; i++) {
    const p = list[i - 1], q = list[i], a = Math.abs(p.g), b = Math.abs(q.g);
    if ((a < CROSS) === (b < CROSS) || Math.sign(p.g) !== Math.sign(q.g)) continue;
    const side = Math.sign(q.g), way = b > a ? 1 : -1, at = p.at + ((CROSS - a) / (b - a)) * (q.at - p.at); // way は、線路が離れていく向き
    const slope = Math.max(0.03, Math.abs(b - a) / (q.at - p.at)), throat = at - (way * 0.126) / slope, tip = at + way * 1.8;
    add(Math.min(throat, tip), Math.max(throat, tip), side * GUARD, way < 0, way > 0); // 交点の先まで沿うウイングレール
    add(at - 1.8, at + 1.8, -side * GUARD, true, true); // 向かい側のガードレール
  }
  return out;
}
/** 南武線のほかの路線の分岐。線路は [x, y, z, x, y, z, …] の折れ線で、位置は、線路の始まりからの長さ t で表す。 */
class Junctions {
  constructor(tracks) {
    this.tracks = tracks.map((flat) => this.#measure(Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(i * 3, i * 3 + 3))));
    this.toes = [];
    this.#join();
    this.#index();
    this.#single();
    this.#index();
    this.tracks.forEach((t, i) => { for (const end of [0, 1]) this.#attach(i, end); });
    this.#even();
    this.#level();
    this.#index();
  }

  #measure(pts) {
    const t = [0];
    for (let i = 1; i < pts.length; i++) t.push(t[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
    return { pts, t, length: pts.length ? t.at(-1) : -1 }; // 空の線路の長さは -1
  }
  /** 近くの線路を探すための索引を作る。 */
  #index() {
    this.cells = new Map();
    this.keys = [];
    for (const n of this.tracks.keys()) this.#file(n);
  }
  /** 線路 n の形を変えたら、その分だけ索引を作り直す。 */
  #file(n) {
    for (const key of this.keys[n] ?? []) this.cells.set(key, this.cells.get(key).filter(([m]) => m !== n));
    const { pts } = this.tracks[n], keys = (this.keys[n] = new Set());
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], parts = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 4) || 1, seen = new Set();
      for (let k = 0; k <= parts; k++) for (const dx of [-2, 2]) for (const dz of [-2, 2]) seen.add(`${Math.floor((p[0] + ((q[0] - p[0]) * k) / parts + dx) / 8)},${Math.floor((p[2] + ((q[2] - p[2]) * k) / parts + dz) / 8)}`);
      for (const key of seen) { if (!this.cells.has(key)) this.cells.set(key, []); this.cells.get(key).push([n, i]); keys.add(key); }
    }
  }

  /** 区切られた線路を、まっすぐ続くものどうしでつなぐ。まとめられた側の番号には、空の線路を残す。 */
  #join() {
    const { tracks } = this, pairs = [], used = new Set();
    /** 線路 n の端の点と、外へ出る向き。 */
    const tip = (n, end) => {
      const list = end ? tracks[n].pts.toReversed() : tracks[n].pts, p = list[0], q = list.find((v) => Math.hypot(v[0] - p[0], v[2] - p[2]) > 2) ?? list.at(-1), l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1;
      return { p, u: [(p[0] - q[0]) / l, (p[2] - q[2]) / l] };
    };
    const tips = tracks.flatMap((_, n) => [0, 1].map((end) => ({ n, end, ...tip(n, end) })));
    tips.forEach((a, i) => tips.slice(i + 1).forEach((b) => {
      if (a.n === b.n || Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) > 0.3 || Math.abs(a.p[1] - b.p[1]) > 0.5) return;
      const straight = -(a.u[0] * b.u[0] + a.u[1] * b.u[1]);
      if (straight > 0.985) pairs.push({ a, b, straight });
    }));
    const links = new Map(), key = (t) => `${t.n} ${t.end}`;
    for (const { a, b } of pairs.sort((p, q) => q.straight - p.straight)) if (!links.has(key(a)) && !links.has(key(b))) { links.set(key(a), b); links.set(key(b), a); }
    for (const first of tracks.keys()) for (const start of [0, 1]) {
      if (used.has(first) || links.has(`${first} ${start}`) || !links.has(`${first} ${1 - start}`)) continue;
      const pts = [], chain = [];
      for (let n = first, from = start; ;) {
        const list = from ? tracks[n].pts.toReversed() : tracks[n].pts;
        pts.push(...(pts.length ? list.slice(1) : list));
        used.add(n);
        chain.push(n);
        const next = links.get(`${n} ${1 - from}`);
        if (!next || used.has(next.n)) break;
        [n, from] = [next.n, next.end];
      }
      const keep = Math.min(...chain); // 長い線路の番号ではなく、いつも同じ番号に残す
      for (const n of chain) tracks[n] = this.#measure(n === keep ? pts : []);
    }
  }
  /** 同じ線路が二重に入っている区間を、片方から除く。残した端は、もう片方に付く分岐になる。 */
  #single() {
    const SAME = 0.6, LONG = 30, size = this.tracks.length;
    for (let n = 0; n < size; n++) {
      const track = this.tracks[n], cuts = [];
      let run = null;
      for (let t = 0; track.pts.length > 1 && t <= track.length; t += 2) {
        const { p, u } = this.at(n, t), twin = this.near(n, p, u, SAME, 2.5).find((q) => { const o = this.at(q.n, q.t); return Math.abs(o.u[0] * u[0] + o.u[1] * u[1]) > 0.998 && (this.tracks[q.n].length > track.length || (this.tracks[q.n].length === track.length && q.n > n)); });
        if (twin) { run ??= { from: t }; run.to = t; }
        if (run && (!twin || t + 2 > track.length)) { if (run.to - run.from > LONG) cuts.push([run.from < 6 ? 0 : run.from, run.to > track.length - 6 ? track.length : run.to]); run = null; }
      }
      if (!cuts.length) continue;
      const pieces = [];
      let at = 0;
      for (const [from, to] of [...cuts, [track.length, track.length]]) { if (from - at > 10) pieces.push([at, from]); at = to; }
      const made = pieces.map(([from, to]) => this.#measure([this.at(n, from).p, ...track.pts.filter((_, i) => track.t[i] > from + 0.05 && track.t[i] < to - 0.05), this.at(n, to).p]));
      this.tracks[n] = made.shift() ?? this.#measure([]);
      this.#file(n);
      for (const t of made) this.#file(this.tracks.push(t) - 1);
    }
  }

  /** 渡り線が交わる所（両渡り）の、並んだ2本の線路の高さを、中ほどの高さにそろえる。前後 EASE (m) で元の高さへ戻す。 */
  #even() {
    const EASE = 80, spans = new Map();
    for (const [n, track] of this.tracks.entries()) {
      const ends = this.toes.filter((q) => q.branch === n);
      if (ends.length !== 2 || track.length > 200 || ends[0].host === ends[1].host) continue;
      const key = ends.map((q) => q.host).sort((a, b) => a - b).join(" ");
      if (!spans.has(key)) spans.set(key, []);
      spans.get(key).push(...ends.map((q) => [q.host, q.t]));
    }
    this.shifts = []; // 高さを変える線路 { n, from, to, list }。list は、5 m ごとの変える量
    for (const [key, marks] of spans) if (marks.length === 4) {
      const pair = key.split(" ").map(Number);
      for (const n of pair) {
        const ts = marks.filter(([m]) => m === n).map(([, t]) => t), [low, high] = [Math.min(...ts), Math.max(...ts)], from = Math.max(0, low - EASE), to = Math.min(this.tracks[n].length, high + EASE);
        const list = Array.from({ length: Math.ceil((to - from) / 5) + 1 }, (_, i) => {
          const t = Math.min(to, from + i * 5), { p, u } = this.at(n, t), other = this.near(n, p, u, 6, 3).find((q) => pair.includes(q.n)), k = Math.min(1, Math.max(0, 1 - Math.max(low - t, t - high) / EASE));
          return other ? ((this.at(other.n, other.t).p[1] - p[1]) / 2) * k * k * (3 - 2 * k) : 0;
        });
        this.shifts.push({ n, from, to, list });
      }
    }
    for (const key of spans.keys()) { // 長い線路に渡り線でつながる短い側線は、全体を長いほうの高さに合わせる
      const [n, long] = key.split(" ").map(Number).sort((a, b) => this.tracks[a].length - this.tracks[b].length), { length } = this.tracks[n];
      if (length > 400 || this.tracks[long].length < 1000 || this.shifts.some((s) => s.n === n)) continue;
      let last = 0;
      const list = Array.from({ length: Math.ceil(length / 5) + 1 }, (_, i) => {
        const { p, u } = this.at(n, Math.min(length, i * 5)), other = this.near(n, p, u, 6, 4).find((q) => q.n === long);
        return (last = other ? this.at(long, other.t).p[1] - p[1] : last);
      });
      this.shifts.push({ n, from: 0, to: length, list });
    }
    for (const { n, from, to } of this.shifts) {
      const { t } = this.tracks[n], marks = [...t, ...Array.from({ length: Math.ceil((to - from) / 5) + 1 }, (_, i) => Math.min(to, from + i * 5)).filter((v) => !t.some((w) => Math.abs(w - v) < 0.3))].sort((a, b) => a - b); // もとの点は、曲線の形なので残す
      this.tracks[n] = this.#measure(marks.map((v) => { const { p } = this.at(n, v); return [p[0], p[1] + this.#shift(n, v), p[2]]; }));
    }
  }
  #shift(n, t) {
    const s = this.shifts.find((q) => q.n === n && t >= q.from && t <= q.to), k = s && (t - s.from) / 5, i = Math.floor(k);
    return s ? s.list[i] + ((s.list[i + 1] ?? s.list[i]) - s.list[i]) * (k - i) : 0;
  }
  /** 高さをそろえた線路の上の点 p なら、変えた量を返す。reach は、線路の中心から離れてよい距離。 */
  shift(p, reach = 1) {
    return this.shifts.length ? this.#shift(...(([q]) => (q ? [q.n, q.t] : [-1, 0]))(this.near(-1, p, [0, 1], reach, 2).filter((q) => this.shifts.some((s) => s.n === q.n)).sort((a, b) => a.far - b.far))) : 0;
  }

  /** 2本の線路をつなぐ渡り線の高さを、両側の線路に合わせる。ずれていると、渡り線の床が、隣の線路や、交わる渡り線を覆ってしまう。 */
  #level() {
    const SHORT = 200;
    for (const [n, track] of this.tracks.entries()) {
      const [first, last] = [0, 1].map((end) => this.toes.find((q) => q.branch === n && q.end === end));
      if (!first || !last || track.length > SHORT) continue;
      const high = (toe, x) => this.at(toe.host, Math.min(this.tracks[toe.host].length, Math.max(0, toe.t + toe.way * x))).p[1], steps = Math.ceil(track.length / 2);
      this.tracks[n] = this.#measure(Array.from({ length: steps + 1 }, (_, i) => {
        const k = i / steps, s = track.length * k, [x, , z] = this.at(n, s).p;
        return [x, high(first, s) + (high(last, track.length - s) - high(first, s)) * k * k * (3 - 2 * k), z];
      }));
    }
  }

  /** 線路 n の、始まりから t の点と向き。 */
  at(n, t) {
    const track = this.tracks[n];
    let a = 0, b = track.t.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (track.t[m] <= t) a = m; else b = m; }
    const [p, q] = [track.pts[a], track.pts[b]], l = track.t[b] - track.t[a] || 1, k = (t - track.t[a]) / l;
    return { p: p.map((v, i) => v + (q[i] - v) * k), u: [(q[0] - p[0]) / l, (q[2] - p[2]) / l] };
  }

  /** 点 p の近くを通る、線路 n 以外の線路 { n, t, g }。g は、向き u から見て左が正。 */
  near(n, p, u, reach = REACH, rise = 0.5) {
    const best = new Map();
    for (const [m, i] of this.cells.get(`${Math.floor(p[0] / 8)},${Math.floor(p[2] / 8)}`) ?? []) {
      if (m === n) continue;
      const track = this.tracks[m], [a, b] = [track.pts[i - 1], track.pts[i]], dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz;
      if (l < 1e-6) continue;
      const k = ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / l, c = Math.min(1, Math.max(0, k)), x = a[0] + dx * c - p[0], z = a[2] + dz * c - p[2], far = Math.hypot(x, z);
      if ((i === 1 && k < -1e-3) || (i === track.pts.length - 1 && k > 1.001) || far > reach || Math.abs(a[1] + (b[1] - a[1]) * c - p[1]) > rise) continue;
      if (!best.has(m) || far < best.get(m).far) best.set(m, { n: m, t: track.t[i - 1] + (track.t[i] - track.t[i - 1]) * c, g: x * u[1] - z * u[0], far });
    }
    return [...best.values()];
  }

  /** 線路 n の端が、ほかの線路の途中に付いていれば、接するように延ばす。 */
  #attach(n, end) {
    const track = this.tracks[n], inner = (x) => (end ? track.length - x : x);
    if (track.length < 12) return;
    const start = this.at(n, inner(0)), host = this.near(n, start.p, start.u, 1).filter(({ n: m, t }) => t > 3 && t < this.tracks[m].length - 3 && !this.toes.some((q) => q.host === n && q.branch === m)).sort((a, b) => a.far - b.far)[0];
    if (!host) return;
    /** 端から x だけ内側の点の、相手の線路での位置と間隔。 */
    const place = (x) => {
      if (x > track.length) return null;
      const { p } = this.at(n, inner(x)), around = Array.from({ length: 60 }, (_, i) => host.t + (i / 59 - 0.5) * 2 * (x + 3)).filter((t) => t >= 0 && t <= this.tracks[host.n].length);
      let t = around.reduce((b, v) => { const q = this.at(host.n, v).p, d = Math.hypot(q[0] - p[0], q[2] - p[2]); return d < b[1] ? [v, d] : b; }, [0, Infinity])[0], g = 0;
      for (let i = 0; i < 3; i++) { const { p: q, u } = this.at(host.n, t), dx = p[0] - q[0], dz = p[2] - q[2]; t += dx * u[0] + dz * u[1]; g = dx * u[1] - dz * u[0]; }
      return { t, g };
    };
    const inside = place(Math.min(12, track.length)), out = Math.sign(host.t - inside.t), room = out > 0 ? this.tracks[host.n].length - host.t : host.t;
    const gap = (x) => place(x)?.g ?? null, curve = lead(gap, Math.min(40, room - 1), Math.min(90, track.length - 7)) ?? (track.length > 250 ? lead(gap, 0, 200, 0.02) : null); // ごく浅い角度で寄る線路は、長くとる
    if (!curve || !out) return;
    const from = place(curve.x), toe = from.t + out * curve.length, bend = [], steps = Math.ceil(curve.length);
    for (let i = 0; i <= steps; i++) {
      const k = i / steps, { p, u } = this.at(host.n, toe + (from.t - toe) * k), g = from.g * k * k;
      bend.push([p[0] + u[1] * g, p[1], p[2] - u[0] * g]);
    }
    const rest = track.pts.filter((_, i) => (end ? track.length - track.t[i] : track.t[i]) > curve.x + 1);
    this.tracks[n] = this.#measure(end ? [...rest, ...bend.toReversed()] : [...bend, ...rest]);
    this.#file(n);
    for (const q of this.toes) if (q.host === n && !end) q.t += this.tracks[n].length - track.length; // 始まりの側を延ばすと、そこから数えた位置もずれる
    this.toes.push({ host: host.n, branch: n, t: toe, end, way: -out, side: Math.sign(from.g) });
  }

  /** 線路 n の点を並べ、点ごとのレールの頭の端と、ガードレールを返す。ほかの線路に近い所は 0.5 m ごと、ほかは 24 m ごとに区切る。 */
  lay(n, rail = RAIL) {
    const track = this.tracks[n], marks = new Set(track.t);
    if (track.pts.length < 2) return { points: [], guards: [] };
    const close = (t) => { const { p, u } = this.at(n, t); return this.near(n, p, u, 1.8).length > 0; };
    for (let i = 1; i < track.t.length; i++) { const l = track.t[i] - track.t[i - 1], k = Math.ceil(l / 24); for (let j = 1; j < k; j++) marks.add(track.t[i - 1] + (l * j) / k); }
    for (let t = 0; t < track.length; t += 2) if (close(t)) for (let k = -4; k <= 4; k++) if (t + k * 0.5 > 0 && t + k * 0.5 < track.length) marks.add(t + k * 0.5);
    const ts = [...marks].sort((a, b) => a - b).filter((t, i, list) => !i || t - list[i - 1] > 0.05), runs = new Map(), points = [];
    for (const t of ts) {
      const { p, u } = this.at(n, t), near = this.near(n, p, u).map((q) => {
        const toe = this.toes.find((v) => (v.host === n && v.branch === q.n) || (v.host === q.n && v.branch === n)), x = !toe ? null : toe.branch === n ? (toe.end ? track.length - t : t) : Math.abs(t - toe.t);
        if (!runs.has(q.n)) runs.set(q.n, []);
        runs.get(q.n).push({ at: t, g: q.g });
        return { g: q.g, x: x !== null && x < 80 ? x : null, branch: toe?.branch === n };
      });
      points.push({ t, p, heads: near.length ? [-1, 1].map((side) => head(side, near, rail)) : rail === RAIL ? FULL : FULL.map((span, i) => span.map((v) => v + (i * 2 - 1) * (rail - RAIL))) });
    }
    const rails = [...runs.values()].flatMap((list) => {
      const parts = [[]];
      for (const v of list) { if (parts.at(-1).length && v.at - parts.at(-1).at(-1).at > 1.5) parts.push([]); parts.at(-1).push(v); }
      return parts.flatMap(guards);
    }).filter(([a, b]) => a > 0 && b < track.length);
    return { points, guards: rails };
  }
}

// app/rails.js — non-electrified. Tokachi owns platforms, bridges and viaducts.
const Rails = (() => {
const GROUND = -0.083, CELL = 400;
/** 折れ線に沿う帯。横位置 left〜right、高さ y〜y+h（線路の高さから）。down に地形を渡すと、下の端を地面に付ける。left・right は点ごとの値の並びでもよく、null の所には作らない。run は、絵の始まりの位置。wall は、横の面だけを変えるときの [材質, 色]。 */
function along(b, pts, left, right, y, h, tint, { kind = "plain", skin = null, size = 1, under = false, down = null, run = 0, wall = null } = {}) {
  const side = (d, i) => (typeof d === "number" ? d : d[i]);
  const corner = (i, d, top) => {
    const p = pts[i], a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], dx = c[0] - a[0], dz = c[2] - a[2], l = Math.hypot(dx, dz) || 1;
    return [p[0] + (dz / l) * d, top === null ? Math.min(p[1] - 0.3, GROUND + down.at(p[0], p[2])) : p[1] + top, p[2] - (dx / l) * d];
  };
  const [flank, shade] = wall ?? [kind, tint];
  for (let i = 1; i < pts.length; i++) {
    const n = i - 1, length = Math.hypot(pts[i][0] - pts[n][0], pts[i][2] - pts[n][2]), low = down ? null : y;
    const [ln, li, rn, ri] = [side(left, n), side(left, i), side(right, n), side(right, i)];
    if (length < 0.01 || ln === null || li === null) { run += length; continue; }
    const [a, c, d, e] = [corner(n, ln, y + h), corner(i, li, y + h), corner(i, ri, y + h), corner(n, rn, y + h)];
    const uv = skin && [[0, run / size], [0, (run + length) / size], [1, (run + length) / size], [1, run / size]];
    b.face(skin ?? kind, [a, d, c, a, e, d], [0, 1, 0], uv && [uv[0], uv[2], uv[1], uv[0], uv[3], uv[2]], tint);
    if (h > 0.001 || down) {
      const [p, q, r, s] = [corner(n, ln, low), corner(i, li, low), corner(i, ri, low), corner(n, rn, low)];
      const nx = (pts[i][2] - pts[n][2]) / length, nz = -(pts[i][0] - pts[n][0]) / length;
      b.face(flank, [p, c, q, p, a, c], [nx, 0, nz], null, shade);
      b.face(flank, [s, r, d, s, d, e], [-nx, 0, -nz], null, shade);
      if (under) b.face(kind, [p, q, r, p, r, s], [0, -1, 0], null, tint);
    }
    run += length;
  }
}

/** 並んで盛土の上を走る線路どうしの間に溝ができないよう、線路ごとの砕石の幅を決める関数を返す。返す関数は、点 p・向き u の [左, 右] の端の横位置を求める。 */
function beds(tracks) {
  const SIZE = 10, HALF = 2.2, FAR = 9, cells = new Map(), key = (x, z) => `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
  for (const { pts } of tracks) for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.5) || 1;
    for (let k = 0; k < n; k++) { const at = p.map((v, j) => v + ((q[j] - v) * k) / n), c = key(at[0], at[2]); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(at); }
  }
  return ([x, y, z], u) => {
    let left = Infinity, right = Infinity;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const q of cells.get(key(x + a * SIZE, z + c * SIZE)) ?? []) {
      const dx = q[0] - x, dz = q[2] - z, g = dx * u[1] - dz * u[0];
      if (Math.abs(dx * u[0] + dz * u[1]) > 1 || Math.abs(q[1] - y) > 0.9 || Math.abs(g) < 1.5) continue;
      if (g > 0) left = Math.min(left, g); else right = Math.min(right, -g);
    }
    const reach = (g) => (g < FAR ? Math.max(HALF, g / 2 + 0.03) : HALF);
    return [reach(left), -reach(right)];
  };
}
class Rails {
  constructor(...parts) { this.steps = this.#build(...parts); }
  /** 作るのに時間がかかるので、区切りごとに中断できるようにする。steps を最後まで進めてから使う。 */
  *#build(world, tracks, terrain) {
    this.cells = new Map();
    const cell = (x, z) => {
      const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      if (!this.cells.has(key)) this.cells.set(key, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, b: new Builder() });
      return this.cells.get(key).b;
    };
    const junctions = new Junctions(tracks), bed = beds(junctions.tracks), layouts = [];
    yield;
    for (const n of junctions.tracks.keys()) {
      const layout = junctions.lay(n);
      layouts.push(layout);
      yield;
    }
    for (const n of junctions.tracks.keys()) {
      const { points, guards } = layouts[n], all = points.map(({ p }) => p), under = junctions.toes.some((q) => q.branch === n) ? 0.006 : 0; // 分かれる側の枕木は、本線のものの下に隠す
      for (let i = 0; i < all.length - 1; i += 6) {
        yield;
        const pts = all.slice(i, i + 7), b = cell(pts[0][0], pts[0][2]), high = Math.max(...pts.map((p) => p[1] - terrain.at(p[0], p[2])));
        along(b, pts, 1.35, -1.35, -0.2 - under, 0, "#ffffff", { skin: "sleepers", size: 2.5, run: points[i].t });
        for (const k of [0, 1]) {
          const [right, left] = [0, 1].map((e) => points.slice(i, i + 7).map(({ heads }) => heads[k]?.[e] ?? null));
          along(b, pts, left, right, -0.17, 0.155, "#5a4438");
          along(b, pts, left, right, -0.015, 0.015, "#c9ccce", { skin: "steel" });
        }

        // Above the road or water the existing deck top is 0.42–0.45 m below the rail.
        // Cap the shoulders at the original bridge width. No solid embankment in the opening.
        if (high > 1.2) {
          along(b, pts, 1.62, -1.62, -0.51, 0.26, "#8b8781", { kind: "ballast" });
        } else {
          const sides = high > 0.3 ? points.slice(i, i + 7).map(({ t, p }) => bed(p, junctions.at(n, t).u)) : null;
          along(b, pts, sides?.map((s) => s[0]) ?? 2.2, sides?.map((s) => s[1]) ?? -2.2, -0.25, 0, "#8b8781", { kind: "ballast", down: terrain, wall: high > 0.9 ? ["plain", "#a9adb0"] : null });
        }
      }
    }
    // ガードレールと転てつ機
    const spot = (n, t, d) => { const { p, u } = junctions.at(n, t); return [p[0] + u[1] * d, p[1], p[2] - u[0] * d]; };
    for (const n of junctions.tracks.keys()) for (const [from, to, d] of layouts[n].guards) {
      const steps = Math.ceil((to - from) / 0.45), line = Array.from({ length: steps + 1 }, (_, i) => { const t = from + ((to - from) * i) / steps; return spot(n, t, d(t)); });
      along(cell(line[0][0], line[0][2]), line, 0.03, -0.03, -0.17, 0.168, "#6d5b4f");
    }
    for (const { host, t, way, side } of junctions.toes) {
      const at = t + way * 0.6, line = (a, c, y, h, wide, tint) => { const p = spot(host, at, a); along(cell(p[0], p[2]), [p, spot(host, at, c)], wide, -wide, y, h, tint); };
      line(side * 0.53, -side * 1.7, -0.14, 0.04, 0.025, "#3c4042");
      line(-side * 1.68, -side * 2.12, -0.2, 0.32, 0.4, "#5f676a");
    }
    this.junctions = junctions;
    this.masts = []; // 根室本線は非電化。
    for (const c of this.cells.values()) {
      yield;
      c.group = c.b.build(false);

      for (const mesh of c.group.children) compact(mesh.geometry, false, mesh.material === MATERIALS.sleepers);
      c.b = null;
      world.add(c.group);
    }
  }
  update({ x, z }, sight) {
    for (const c of this.cells.values()) c.group.visible = Math.hypot(c.x - x, c.z - z) < sight + 300;
  }
}
return Rails;
})();

// app/water.js — Water. Local DEM mesh is drawn 83 mm below road datum.
const GROUND = -0.083, CELL = 100, PIECE = 20; // PIECE は、地形に沿わせるために水面を分ける大きさ (m)
const DEEP = 0.95; // 地面から水面までの深さ (m)
const KERB = 0.04; // 護岸が地面から出る高さ。線路の砕石 (0.33 m) より低くする

const unpack = (flat) => {
  const out = [];
  for (let i = 0, x = 0, z = 0; i < flat.length; i += 2) out.push([(x += flat[i]) / 10, (z += flat[i + 1]) / 10]);
  return out;
};
const inside = (ring, x, z) => {
  let odd = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[k];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
};

/** 平らな多角形を、一定の間隔の線で分ける。axis は 0 が x、1 が z。 */
function slices(polygon, axis) {
  const values = polygon.map((p) => p[axis]), first = Math.floor(Math.min(...values) / PIECE), last = Math.ceil(Math.max(...values) / PIECE), out = [];
  const cut = (points, at, way) => points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], a = (p[axis] - at) * way, b = (q[axis] - at) * way, list = a >= 0 ? [p] : [];
    if (a * b < 0) list.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    return list;
  });
  for (let i = first; i < last; i++) {
    const part = cut(last - first > 1 ? cut(polygon, i * PIECE, 1) : polygon, (i + 1) * PIECE, -1);
    if (part.length > 2) out.push(part);
  }
  return out;
}

class Water {
  constructor({ areas, walls }) {
    this.areas = areas.map((rings) => rings.map(unpack));
    this.walls = walls.map(unpack);
    this.cells = new Map();
    for (const area of this.areas) {
      const xs = area[0].map((p) => Math.floor(p[0] / CELL)), zs = area[0].map((p) => Math.floor(p[1] / CELL));
      for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let k = Math.min(...zs); k <= Math.max(...zs); k++) {
        const key = `${i},${k}`;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(area);
      }
    }
  }

  /** (x, z) が水面の上か。 */
  at(x, z) {
    return (this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(([outer, ...holes]) => inside(outer, x, z) && !holes.some((h) => inside(h, x, z)));
  }

  /** 地面のくり抜き・水面・護岸。地面の奥行きを書いた後、道路を塗る前に描く。bare(x, z) は、道路や線路が渡る所か。 */
  build(bare, terrain) {
    const position = [];
    for (const [outer, ...holes] of this.areas) {
      const flat = (ring) => ring.map(([x, z]) => new THREE.Vector2(x, z)), all = [outer, ...holes].flat();
      for (const f of THREE.ShapeUtils.triangulateShape(flat(outer), holes.map(flat))) {
        for (const strip of slices(f.map((i) => all[i]), 0)) for (const part of slices(strip, 1)) {
          const points = part.map(([x, z]) => [x, terrain.at(x, z), z]);
          for (let i = 2; i < points.length; i++) position.push(...points[0], ...points[i - 1], ...points[i]);
        }
      }
    }
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    sheet.setAttribute("normal", new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));

    // 手前の丘に隠れず、実際に見えている水面の画素に印を付ける
    const vertexShader = `void main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${OVERLAY} }`;
    const mark = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, colorWrite: false, depthWrite: false, vertexShader, fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
      stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp,
    }));
    mark.position.y = GROUND;
    mark.renderOrder = -0.82;

    // 印の付いた所だけ、地面の奥行きを、いちばん遠くに戻す。ここから先は、低い所にある水面と護岸が見える
    const cut = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, colorWrite: false, depthFunc: THREE.AlwaysDepth, vertexShader,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.ZeroStencilOp,
      fragmentShader: "void main() { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }",
    }));
    cut.position.y = GROUND;
    cut.renderOrder = -0.8;

    const film = (name, tint, spot) => detail(new THREE.MeshStandardMaterial({ color: "#3e4d43", roughness: 0.16, envMapIntensity: 1.3 }), name, {
      // 裏向きの三角形もあるので、面の向きは常に上とする。さざ波の分だけ揺らす
      paint: `
        ${tint}
        vec2 spot = ${spot};
        float broad = noise(local.xz * 0.07), ripple = noise(spot * vec2(1.3, 2.1)) * 0.6 + noise(spot * 4.7) * 0.4;
        diffuseColor.rgb *= 0.72 + 0.4 * broad + 0.3 * ripple * smoothstep(160.0, 10.0, vViewPosition.z);`,
    });
    const level = (material) => {
      const compile = material.onBeforeCompile;
      material.side = THREE.DoubleSide;
      material.onBeforeCompile = (shader) => {
        compile(shader);
        shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
      };
      return material;
    };
    // 海面に近い所ほど、海の色にする。height は、その水面の標高
    const salt = (height) => `diffuseColor.rgb = mix(vec3(0.026, 0.068, 0.092), diffuseColor.rgb, smoothstep(0.0, 3.0, ${height}));`;
    const surface = new THREE.Mesh(sheet, level(film("water", salt(`local.y - ${(DEEP - GROUND).toFixed(2)}`), "local.xz")));
    // 街の外側の川と海 (city.js)。原点から遠いので、細かい波は 512 m ごとに繰り返す
    const sea = level(film("sea", salt("local.y"), "mod(local.xz, 512.0)"));
    surface.position.y = GROUND - DEEP;
    surface.renderOrder = -0.75;
    surface.receiveShadow = true;

    const points = [], normals = [], colors = [], stone = new THREE.Color("#9b9c96"), top = new THREE.Color("#b9bab4");
    const quad = (a, b, c, d, n, tint) => { for (const p of [a, b, c, a, c, d]) { points.push(...p); normals.push(...n); colors.push(tint.r, tint.g, tint.b); } };
    const pieces = this.walls.flatMap((line) => line.slice(1).flatMap((q, i) => {
      const p = line[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / terrain.cell)), at = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      return Array.from({ length: n }, (_, k) => [at(k), at(k + 1)]);
    }));
    for (const [[ax, az], [bx, bz]] of pieces) {
      const ga = terrain.at(ax, az), gb = terrain.at(bx, bz), l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05) continue;
      const nx = (bz - az) / l, nz = -(bx - ax) / l, high = bare((ax + bx) / 2, (az + bz) / 2) ? GROUND : GROUND + KERB, low = GROUND - DEEP - 0.1;
      for (const s of [0.12, -0.12]) quad([ax + nx * s, ga + low, az + nz * s], [bx + nx * s, gb + low, bz + nz * s], [bx + nx * s, gb + high, bz + nz * s], [ax + nx * s, ga + high, az + nz * s], [nx * Math.sign(s), 0, nz * Math.sign(s)], stone);
      quad([ax + nx * 0.12, ga + high, az + nz * 0.12], [bx + nx * 0.12, gb + high, bz + nz * 0.12], [bx - nx * 0.12, gb + high, bz - nz * 0.12], [ax - nx * 0.12, ga + high, az - nz * 0.12], [0, 1, 0], top);
    }
    const banks = new THREE.BufferGeometry();
    for (const [name, list] of [["position", points], ["normal", normals], ["color", colors]]) banks.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    const bank = new THREE.Mesh(banks, plain());
    bank.material.side = THREE.DoubleSide;
    bank.material.onBeforeCompile = ((before) => (shader) => {
      before(shader);
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
    })(bank.material.onBeforeCompile);
    bank.material.customProgramCacheKey = () => "bank";
    bank.renderOrder = -0.75;
    bank.receiveShadow = true;
    this.looks = { mark: mark.material, cut: cut.material, sea, bank: bank.material };
    return [mark, cut, surface, bank];
  }
}

// TOKACHI bridge. Packed source points are absolute decimetres, unlike
// Water's delta-coded rings. Preserve all survey/OSM vertices in the inputs.
function tracksOnProfile() {
  return OSM.rails.map(([id, , flat]) => {
    const track = [], vertices = Array.from({length:flat.length/2}, (_,j) => [flat[j*2]/10,flat[j*2+1]/10]);
    for (const [i, [x, z]] of vertices.entries()) {
      const [px, pz] = vertices[Math.max(0, i - 1)];
      const n = Math.ceil(Math.hypot(x - px, z - pz) / 5);
      for (let k = i ? 1 : 0; k <= n; k++) {
        const a = k ? px + (x - px) * k / n : x, b = k ? pz + (z - pz) * k / n : z;
        track.push(a, railElevation(a, b, id), b);
      }
    }
    return track;
  });
}

function waterCells() {
  const lots = new Map(), edges = new Map(), delta = (ring) => ring.map((v,i) => i < 2 ? v : v - ring[i-2]);
  for (const ring of GSI.water) {
    const [x,z] = bounds(ring);
    const key = Math.floor(x / 1200) * 10000 + Math.floor(z / 1200);
    if (!lots.has(key)) lots.set(key, { areas:[], walls:[] });
    const lot = lots.get(key);
    lot.areas.push([delta(ring)]);
    // Source polygons were clipped to 450 m tiles. Shared edges must
    // not become concrete walls across a continuous stream.
    for (let j = 0; j < ring.length; j += 2) {
      const a = ring[j], b = ring[j+1], c = ring[(j+2)%ring.length], d = ring[(j+3)%ring.length];
      if (a === c && b === d) continue;
      const edge = a < c || (a === c && b < d) ? [a,b,c,d] : [c,d,a,b];
      const id = edge.join(',');
      if (edges.has(id)) edges.delete(id);
      else edges.set(id, {lot, edge});
    }
  }
  // Adjacent pieces occasionally use different subdivisions along
  // the same border. Split at every change and retain exterior runs only.
  const borders = new Map();
  for (const {lot,edge} of edges.values()) {
    const [a,b,c,d] = edge;
    if (a !== c && b !== d) {
      lot.walls.push(delta(edge));
      continue;
    }
    const key = a === c ? 'x'+a : 'z'+b;
    if (!borders.has(key)) borders.set(key, []);
    borders.get(key).push({lot,low:a===c?b:a,high:a===c?d:c});
  }
  for (const [key,spans] of borders) {
    const marks = [...new Set(spans.flatMap(s=>[s.low,s.high]))].sort((a,b)=>a-b);
    const u = +key.slice(1);
    for (let i=1; i<marks.length; i++) {
      const a=marks[i-1], b=marks[i], visible=spans.filter(s=>s.low<=a && s.high>=b);
      if (visible.length===1) visible[0].lot.walls.push(delta(key[0]==='x'?[u,a,u,b]:[a,u,b,u]));
    }
  }
  return lots;
}

// Keep Nambu quad topology. Original vertex lists repeat two vertices per
// face. Share only within each face to preserve UVs and sharp boundaries.
// The two windings use ABC ACD or ABC ADB. No coordinate quantization.
function compact(g, bank, textured) {
  const a = g.attributes, quads = a.position.count / 6, n = quads * 4;
  const idx = n < 65536 ? new Uint16Array(quads*6) : new Uint32Array(quads*6);
  const p = new Float32Array(n*3), norm = new Int8Array(n*3), rgb = new Uint8Array(n*3);
  const uv = textured ? new Float32Array(n*2) : null;
  const standard = [0,1,2,0,2,3], flipped = [0,1,2,0,3,1], pos = a.position.array;
  for (let q=0; q<quads; q++) {
    const v=q*18+6, same=bank || (pos[v]===pos[v+6] && pos[v+1]===pos[v+7] && pos[v+2]===pos[v+8]);
    const seq = same ? standard : flipped;
    for (let k=0;k<6;k++) idx[q*6+k]=q*4+seq[k];
    for (let k=0;k<4;k++) {
      const j=q*6+(k<3?k:same?5:4), i=q*4+k;
      for(let l=0;l<3;l++) {
        p[i*3+l]=a.position.array[j*3+l];
        norm[i*3+l]=Math.round(a.normal.array[j*3+l]*127);
        rgb[i*3+l]=Math.round(a.color.array[j*3+l]*255);
      }
      if (uv) {
        uv[i*2]=a.uv.array[j*2];
        uv[i*2+1]=a.uv.array[j*2+1];
      }
    }
  }
  g.setAttribute('position',new THREE.BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.BufferAttribute(norm,3,true));
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3,true));
  if (uv) g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  else g.deleteAttribute('uv');
  g.setIndex(new THREE.BufferAttribute(idx,1));
  g.computeBoundingSphere();
}
// Near-rail detail. Use Nambu Builder.box on the sleeper and mounting plates
// from scripts/bake_textures.py:track. Match the image period and origin so
// switching detail never changes the spacing. The sleeper texture remains
// under the hardware and continues uninterrupted through the turnouts.
const tieCells = [];
function* nearTrack(junctions) {
  const piece = new Builder(), pitch = 0.625;
  piece.box(0, -0.224, 0, 2.10, .048, .24, "#a6a8a9");
  for (const side of [-1,1]) {
    const x = RAIL*side;
    piece.box(x,-.178,0,.34,.023,.13,"#7c5d46");
    for (const d of [-.095,.095]) piece.box(x+d,-.159,0,.05,.022,.061,"#484140");
  }
  const source = piece.build(false).children[0];
  const groups = new Map(), size = 120, matrix = new THREE.Matrix4();
  for (const [n,track] of junctions.tracks.entries()) {
    yield;
    const toes = junctions.toes.filter(t=>t.branch===n);
    for (let t=pitch/2; t<track.length; t+=pitch) {
      if (toes.some(q=>(q.end ? track.length-t : t)<32)) continue;
      const { p:[x,y,z], u:[dx,dz] } = junctions.at(n,t);
      if (y-ground(x,z)<.29) continue; // crossing infill is flush with the rail
      const ix=Math.floor(x/size), iz=Math.floor(z/size), key=ix*10000+iz;
      if (!groups.has(key)) groups.set(key,{x:(ix+.5)*size,z:(iz+.5)*size,poses:[]});
      groups.get(key).poses.push(x,y,z,dx,dz);
    }
  }
  for (const {x,z,poses} of groups.values()) {
    const m=new THREE.InstancedMesh(source.geometry, source.material, poses.length/5);
    for (let i=0;i<poses.length;i+=5) {
      const dx=poses[i+3], dz=poses[i+4];
      matrix.set(dz,0,dx,poses[i], 0,1,0,poses[i+1], -dx,0,dz,poses[i+2], 0,0,0,1);
      m.setMatrixAt(i/5,matrix);
    }
    m.receiveShadow=true;
    m.visible=false;
    m.computeBoundingSphere();
    tieCells.push({x,z,mesh:m});
    stats.ties+=m.count;
    world.add(m);
    yield;
  }
}
let rails;
const chunks = [], terrain = { at: ground, cell: DEM.step };
const stats = { ties:0, tracks:0, switches:0, railGroups:0, polygons:0, bankEdges:0, waterGroups:0 };
function at(x,z) {
  return chunks.some(({water,box}) => x>=box.min.x && x<=box.max.x && z>=box.min.z && z<=box.max.z && water.at(x,z));
}
function* generate() {
  const tracks = tracksOnProfile();
  rails = new Rails(world, tracks, terrain);
  yield* rails.steps;
  yield* nearTrack(rails.junctions);
  stats.tracks = tracks.length;
  stats.switches = rails.junctions.toes.length;
  stats.railGroups = rails.cells.size;
  // Same four passes and materials in every lot. Keep each mesh a
  // direct child for global terrain > mark > cut > water > road ordering.
  let shared;
  for (const data of waterCells().values()) {
    const water = new Water(data), meshes = water.build((x,z) => overRoad(x,z,2), terrain);
    compact(meshes[3].geometry, true, false);
    if (!shared) shared = meshes.map(mesh => mesh.material);
    meshes.forEach((mesh,i) => {
      if (mesh.material !== shared[i]) mesh.material.dispose();
      mesh.material = shared[i];
      mesh.visible = false;
      world.add(mesh);
    });
    water.looks.sea.dispose();
    water.looks = null;
    const sheet = meshes[2].geometry;
    sheet.computeBoundingBox();
    sheet.computeBoundingSphere();
    chunks.push({ water, meshes, box:sheet.boundingBox, sphere:sheet.boundingSphere });
    stats.polygons += data.areas.length;
    stats.bankEdges += data.walls.length;
    stats.waterGroups++;
    yield;
  }
}
async function build() {
  if (rails) throw Error('railwater17 was initialized twice');
  await Promise.all([stonesReady15, ...TRACK17.map(async (src,i) => {
    tiles[i ? "track-normal" : "track"] = await loader.loadAsync("data:image/jpeg;base64," + src);
  })]);
  tiles.ballast = stone15[2];
  tiles["ballast-normal"] = stone15[3];
  MATERIALS = { plain: plain(), ballast: ballast(), steel: steel(), sleepers: sleepers() };
  let deadline = performance.now() + 12;
  for (const step of generate()) if (performance.now() > deadline) {
    await new Promise(resolve => setTimeout(resolve,0));
    deadline = performance.now() + 12;
  }
}
function update(x,z,pad=0) {
  if (!rails) return;
  const range = low ? 810 : 1390;
  rails.update({x,z}, range+pad);
  const reach = (low ? 112 : 182)+pad;
  for (const c of tieCells) c.mesh.visible = S.h < 90 && (c.x-x)**2 + (c.z-z)**2 < reach**2;
  const sight = (low ? 1630 : 2540) + S.h * 1.6 + pad;
  for (const {sphere,meshes} of chunks) {
    const visible = (sphere.center.x-x)**2 + (sphere.center.z-z)**2 < (sight+sphere.radius)**2;
    for (const mesh of meshes) mesh.visible = visible;
  }
}
return { build, update, at, depth: DEEP, stats, tieCells, get rails(){ return rails; }, chunks };
})();
