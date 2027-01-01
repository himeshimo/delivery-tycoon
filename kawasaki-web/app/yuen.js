import {footbridge} from "./rail-kawasaki.module.js";
// 向ヶ丘遊園駅の跨線橋と、北口・南口の駅舎。並びは駅の構内図、形と色は駅の中と外を歩く動画と写真、置く場所は航空写真から決め、寸法は推定。
// 座標は x = 線路からの横位置（南が正）、z = 駅の中心からの距離（小田原の側が正）、高さは足元の地面から。会社の標章は入れない。
import { STEEL, bar, flight, slope } from "./plaza.js?v=90";
import { mat, panel, write } from "./shukugawara.js?v=90";
import { board, cells, shopfront, ticketing } from "./kawasaki.js?v=90";
import { sleek } from "./scenery.js?v=90";
import { wickets } from "./wickets.js?v=90";
import { drinks } from "./drinks.js?v=90";
import { EXIT, box, descend, spans, hung, lamps, notices, parapet, platformSign, wall } from "./ways.js?v=90";

const GROUND = -0.6, LOW = GROUND + 0.08; // 北口の床
const PLASTER = "#f3efe3", TIMBER = "#4a3427", CREAM = "#efe6cf", BROWN = "#a8937c", GREEN = "#8fae9c", CEILING = "#e9e4d6", BASE = "#8b8a84";
const LIFT = () => board([[null, "エレベーター", "Elevator"]], 1.7, 0.36, "#1d2b52", "#ffffff");

/** 焦げ茶の板に白い字の駅名。 */
const nameSign = () => panel(1040, 200, (g, w, h) => {
  g.fillStyle = "#35261c"; g.fillRect(0, 0, w, h);
  write(g, "向ヶ丘遊園駅", w / 2, 84, 'bold 112px "BIZ UDPGothic", "Yu Gothic", sans-serif', "#f6f2e6", "center", w - 60);
  write(g, "Mukōgaoka-yūen Station", w / 2, 166, '44px "BIZ UDPGothic", "Yu Gothic", sans-serif', "#e6dcc6", "center", w - 60);
});

/** 表と裏のある、平らな四角い板。点は [x, y, z] を順に並べる。 */
function sheet(b, points, tint, under = tint, thick = 0.12, kind = "plain") {
  const sub = (p, q) => p.map((v, i) => v - q[i]), e = sub(points[1], points[0]), f = sub(points[2], points[0]);
  let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1), p = n[1] < 0 ? points.toReversed() : points;
  n = n.map((v) => v / l);
  const q = p.map((v) => v.map((c, i) => c - n[i] * thick));
  b.face(kind, [p[0], p[1], p[2], p[0], p[2], p[3]], n, null, tint);
  b.face("plain", [q[0], q[2], q[1], q[0], q[3], q[2]], n.map((v) => -v), null, under);
  p.forEach((a, i) => {
    const c = p[(i + 1) % 4], d = sub(c, a), m = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], k = Math.hypot(...m);
    b.face("plain", [a, q[i], q[(i + 1) % 4], a, q[(i + 1) % 4], c], m.map((v) => v / k), null, tint);
  });
}
/** 腰折れ屋根の断面。棟から横へ t、軒から上へ h。 */
const profile = (half, high) => [[-half, 0], [-half * 0.66, high * 0.68], [0, high], [half * 0.66, high * 0.68], [half, 0]];
/** 棟が x に沿う腰折れ屋根。表は out の側の妻で、焦げ茶の縁と、頂部の木組みと、アーチの窓が付く。 */
function gambrel(b, back, front, z, half, y, high, { arch = true, roof = GREEN } = {}) {
  const out = Math.sign(front - back), eave = 0.55, over = front + out * eave, ring = profile(half, high), wide = profile(half + 0.35, high + 0.22);
  for (let i = 0; i < 4; i++) {
    const [[t0, h0], [t1, h1]] = [wide[i], wide[i + 1]];
    sheet(b, [[back, y + h0, z + t0], [over, y + h0, z + t0], [over, y + h1, z + t1], [back, y + h1, z + t1]], roof, CEILING, 0.14, "ribs");
    const [[r0, s0], [r1, s1]] = [ring[i], ring[i + 1]]; // 妻の縁の、焦げ茶の板
    for (const x of [front + out * 0.06, over]) sheet(b, [[x - 0.07, y + s0 + 0.06, z + r0], [x + 0.07, y + s0 + 0.06, z + r0], [x + 0.07, y + s1 + 0.06, z + r1], [x - 0.07, y + s1 + 0.06, z + r1]], TIMBER, TIMBER, 0.24);
  }
  for (const [x, n] of [[front, out], [back, -out], [front - out * 0.12, -out], [back + out * 0.12, out]]) { // 妻の壁
    const p = ring.map(([t, h]) => [x, y + h, z + t]);
    for (const [i, j, k] of [[0, 1, 3], [0, 3, 4], [1, 2, 3]]) b.face("plain", n > 0 ? [p[j], p[k], p[i]] : [p[i], p[k], p[j]], [n, 0, 0], null, PLASTER);
  }
  const x = front + out * 0.05, put = (z0, z1, y0, y1, tint, d = 0.05, kind) => box(b, Math.min(x, x + out * d), Math.max(x, x + out * d), y + y0, y + y1, z0, z1, tint, kind);
  const collar = high * 0.7, w = half * 0.62; // 頂部の木組み
  put(z - w, z + w, collar, collar + 0.16, TIMBER, 0.1);
  put(z - 0.08, z + 0.08, collar, high - 0.1, TIMBER, 0.1);
  for (const s of [-1, 1]) b.tube([x + out * 0.05, y + collar + 0.1, z + s * w * 0.6], [x + out * 0.05, y + high * 0.9, z + s * 0.05], 0.06, TIMBER, 6);
  if (!arch) return;
  const r = 0.62, m = high * 0.3; // アーチの窓
  put(z - r, z + r, m - 0.75, m, "#53656d");
  for (let i = 0; i < 12; i++) {
    const [a, c] = [i, i + 1].map((k) => (k / 12) * Math.PI), at = (t, q, d) => [x + out * d, y + m + Math.sin(t) * q, z + Math.cos(t) * q], f = [[x + out * 0.05, y + m, z], at(a, r, 0.05), at(c, r, 0.05)];
    b.face("plain", out > 0 ? [f[0], f[2], f[1]] : f, [out, 0, 0], null, "#53656d");
    b.tube(at(a, r + 0.05, 0.05), at(c, r + 0.05, 0.05), 0.06, TIMBER, 6);
  }
  for (const [z0, z1, y0, y1] of [[z - r - 0.1, z - r, m - 0.8, m], [z + r, z + r + 0.1, m - 0.8, m], [z - r - 0.2, z + r + 0.2, m - 0.9, m - 0.78], [z - 0.03, z + 0.03, m - 0.78, m + r], [z - r, z + r, m - 0.03, m + 0.03]]) put(z0, z1, y0, y1, TIMBER, 0.1);
}
/** 改札の列と、その両脇の柵、上の案内板。line の out の側が改札の外。 */
function gates(b, sign, line, out, [g0, g1], y, ceil, lanes) {
  const m = (g0 + g1) / 2;
  wickets(b, { along: "x", from: line - out * 0.8, dir: -out, across: [g0, g1], y: y + 0.008, guide: m, lanes });
  hung(b, sign, [null, EXIT()], 1.9, 0.4, line + out * 0.4, y + 2.75, m, [out, 0], ceil);
  mat(b, Math.min(line, line + out * 6), Math.max(line, line + out * 6), m - 0.15, m + 0.15, y + 0.02, "guideX", 0.3);
}
/** エレベーター。doors は [階の床, 扉の向き (z)] の並び。 */
function lift(b, sign, x, z, doors, y1, tint) {
  const W = 2.1, L = 2.2;
  b.box(x, GROUND, z, W, y1 - GROUND, L, tint);
  for (const [y, face] of doors) {
    const at = z + face * (L / 2);
    b.box(x, y, at + face * 0.01, 1.14, 2.2, 0.03, "#7f878b");
    for (const s of [-1, 1]) b.box(x + s * 0.225, y + 0.03, at + face * 0.025, 0.44, 2.08, 0.03, "#d5dadc", "brushed");
    b.box(x + 0.8, y + 0.95, at + face * 0.02, 0.16, 0.3, 0.04, "#33383b");
    sign(LIFT(), 1.7, 0.36, x, y + 2.42, at + face * 0.03, [0, face]);
  }
}
const BROWN_ROOF = "#4f3d31"; // 写真では、アーチ状の屋根は濃い茶色
const Z0 = 10, Z1 = 16, WEST = -28.6, EAST = 23.2; // 跨線橋の範囲
const LANE = 3.3;

/** 跨線橋の中心の z で、南北の駅舎を裏返すための和。構内図と写真では、北口が新宿の側、南口が小田原の側にある。 */
const MIRROR = Z0 + Z1;
const mark = (town) => Object.fromEntries(Object.entries(town.parts).map(([kind, part]) => [kind, part.position.length]));
/** mark の後に積んだ頂点を、z の向きに裏返す（法線と、三角形の向きも）。 */
function flip(town, marks) {
  for (const [kind, part] of Object.entries(town.parts)) {
    const from = marks[kind] ?? 0, count = part.position.length / 3;
    for (let i = from; i < part.position.length; i += 3) { part.position[i + 2] = MIRROR - part.position[i + 2]; part.normal[i + 2] = -part.normal[i + 2]; }
    for (let v = from / 3; v + 2 < count; v += 3) for (const [list, n] of [[part.position, 3], [part.normal, 3], [part.uv, 2], [part.color, 3]]) for (let k = 0; k < n; k++) { const p = (v + 1) * n + k, q = (v + 2) * n + k; [list[p], list[q]] = [list[q], list[p]]; }
  }
}

export function* yuen(town, sign0, plate, onRoad, bounds, { deck, heads }) {
  const sign = sign0, b = sleek(town), rooms = (town.rooms ??= []), outerRooms = rooms;
  /** 裏返す前の向きで書いた部分から、看板・人・部屋を置く。 */
  const flipped = {
    sign: (face, w, h, x, y, z, [nx, nz], ...rest) => sign0(face, w, h, x, y, MIRROR - z, [nx, -nz], ...rest),
    stand: (x, y, z, yaw) => (town.crowd ??= []).push([x, y, MIRROR - z, Math.PI - yaw]),
    rooms: (list) => list.map(([x0, x1, z0, z1, y0, y1]) => [x0, x1, MIRROR - z1, MIRROR - z0, y0, y1]),
  };
  const rail = deck(13) - 1.1, SLAB = rail + 6.35, FLOOR = rail + 6.75, CEIL = FLOOR + 2.75, TOP = CEIL + 0.3, glass = [FLOOR + 1.05, FLOOR + 2.3], high = FLOOR + 2.5;
  const stand = (x, y, z, yaw) => (town.crowd ??= []).push([x, y, z, yaw]);
  const put = (face, w, h, x, y, z, facing) => sign(face, w, h, x, y, z, { "x+": [1, 0], "x-": [-1, 0], "z+": [0, 1], "z-": [0, -1] }[facing]);

  // ---------- 跨線橋 ----------
  rooms.push([WEST, EAST, Z0, Z1, FLOOR - 0.1, CEIL + 0.1], [15.5, EAST, Z1, MIRROR - 3, FLOOR - 0.1, CEIL + 0.1]);
  const north = -20.5 - LANE / 2, south = 15.7 + LANE / 2; // 地上へ下りる階段の中心
  const HEAD = 3, FS = GROUND + 0.5; // 南口の階段の上端と、南口の床。駅前より3段ほど高い
  const joined = heads.map((s) => ({ ...s, face: s.dir > 0 ? Z0 : Z1 })), across = [WEST, EAST];
  box(b, WEST, EAST, SLAB, FLOOR, Z0, Z1, "#7d6a59");
  mat(b, WEST, EAST, Z0, Z1, FLOOR + 0.008, "pavers", 2.4);
  box(b, WEST, EAST, CEIL, CEIL + 0.08, Z0, Z1, CEILING);
  box(b, WEST - 0.35, EAST + 0.35, TOP, TOP + 0.16, Z0 - 0.35, Z1 + 0.35, GREEN);
  { // 南の端から小田原の側へ張り出す廊下。新宿の側へ書いて、あとで裏返す
    const marks = mark(town);
    box(b, south - LANE / 2 - 0.1, EAST, SLAB, FLOOR, HEAD, Z0, "#7d6a59");
    mat(b, south - LANE / 2 - 0.1, EAST, HEAD, Z0, FLOOR + 0.008, "pavers", 2.4);
    box(b, south - LANE / 2 - 0.1, EAST, CEIL, CEIL + 0.08, HEAD, Z0, CEILING);
    lamps(b, south - 1, EAST - 0.4, HEAD + 0.5, Z0, CEIL);
    wall(b, "z", EAST - 0.08, HEAD, Z0, SLAB, TOP, BROWN, { glass });
    wall(b, "z", south - LANE / 2 - 0.02, HEAD, Z0, SLAB, TOP, BROWN, { glass });
    flip(town, marks);
  }
  lamps(b, WEST + 0.4, EAST - 0.4, Z0 + 0.6, Z1 - 0.6, CEIL);
  const mouth = (face) => joined.filter((s) => s.face === face).map((s) => [s.x - s.half - 0.04, s.x + s.half + 0.04]);
  // Fit both rows of handrails only on solid parts of the wall.
  for (const [edge, inward, exit] of [
    [Z0, 1, [north - LANE/2 + 0.1, north + LANE/2 - 0.1]],
    [Z1, -1, [south - LANE/2 + 0.05, EAST - 0.1]],
  ]) {
    const holes = [...mouth(edge), exit], z = edge + inward * 0.2;
    wall(b, "x", edge + inward * 0.08, WEST, EAST, SLAB, TOP, BROWN, { holes, high, glass });
    for (const [a,c] of [[WEST+5,WEST+7],[-2.5,0.2],[EAST-4,EAST-1.4]]) {
      for (const [p,q] of spans(a,c,holes)) box(b,p,q,FLOOR+0.84,FLOOR+0.89,z-0.025,z+0.025,STEEL);
    }
  }
  wall(b, "z", WEST + 0.08, Z0, Z1, SLAB, TOP, BROWN, { glass });
  wall(b, "z", EAST - 0.08, Z0, Z1, SLAB, TOP, BROWN, { glass });
  for (const s of joined) { // ホームへの階段との間の踊り場
    const [p, q] = s.dir > 0 ? [s.z, s.face] : [s.face, s.z], n = s.dir, z = s.face + n * 0.22;
    box(b, s.x - s.half - 0.1, s.x + s.half + 0.1, SLAB, FLOOR, p, q, "#7d6a59");
    box(b, s.x - s.half - 0.2, s.x + s.half + 0.2, high, high + 0.13, p, q, GREEN);
    for (const k of [-1, 1]) wall(b, "z", s.x + k * (s.half + 0.07), p, q, FLOOR, high, BROWN, { glass, thick: 0.1 });
    sign(platformSign(s.number, "down"), 1.9, 0.4, s.x, high + 0.02, z, [0, n]);
    mat(b, s.x - s.half, s.x + s.half, Math.min(z, z + n * 0.3), Math.max(z, z + n * 0.3), FLOOR + 0.02, "tactile", 0.3);
    mat(b, s.x - 0.15, s.x + 0.15, Math.min(z + n * 0.3, 13), Math.max(z + n * 0.3, 13), FLOOR + 0.018, "guideZ", 0.3);
  }
  mat(b, north, south, 12.85, 13.15, FLOOR + 0.017, "guideX", 0.3);
  hung(b, sign, [footbridge(panel,"北口","left"), footbridge(panel,"南口","right")], 1.9, 0.4, -4.2, FLOOR + 2.42, 13, [1, 0], CEIL);
  hung(b, sign, [footbridge(panel,"南口","up"), footbridge(panel,"北口","up")], 1.9, 0.4, 13.6, FLOOR + 2.42, 13, [-1, 0], CEIL);
  hung(b, sign, [footbridge(panel,"南口","up"), footbridge(panel,"北口","up")], 1.9, 0.4, -17.6, FLOOR + 2.42, 13, [-1, 0], CEIL);
  for (const x of [-19.95, 15.55, 22.6]) for (const z of [Z0 + 0.4, Z1 - 0.4]) box(b, x - 0.25, x + 0.25, GROUND, SLAB, z - 0.25, z + 0.25, BROWN); // 橋の脚
  for (const [x, z, y] of [[-5, 12.4, 1.6], [4.6, 13.7, -1.5], [19.5, 6.5, 0.2]]) stand(x, FLOOR, z, y);
  yield;

  // ---------- 北口 ----------
  {
    const marks = mark(town), later = [], { sign, stand } = flipped, rooms = [], put = (face, w, h, x, y, z, facing) => sign(face, w, h, x, y, z, { "x+": [1, 0], "x-": [-1, 0], "z+": [0, 1], "z-": [0, -1] }[facing]);
    const [x0, x1] = [north - LANE / 2, north + LANE / 2], foot = descend(b, north, Z1, 1, LANE - 0.36, FLOOR, LOW), BACK = -20.4, LINE = -27.4, FRONT = -33.4, A = 29, C = 42, H = GROUND + 3.3;
    rooms.push([x0, x1, Z1, A, LOW - 0.1, CEIL + 0.1], [WEST, x0, 14, A, LOW - 0.1, LOW + 2.8], [FRONT, BACK, A, C, LOW - 0.1, H + 0.1]);
    box(b, FRONT - 7.4, BACK, GROUND - 0.1, LOW, Z0, 52, "#a9a7a0"); // 駅の中と駅前の床
    mat(b, FRONT, BACK, Z1 - 1.6, C, LOW + 0.008, "pavers", 2.4);
    // 階段の棟
    mat(b, x0 + 0.2, x1 - 0.2, Z1 - 0.32, Z1 - 0.02, FLOOR + 0.02, "tactile", 0.3);
    mat(b, x0 + 0.2, x1 - 0.2, foot + 0.1, foot + 0.4, LOW + 0.02, "tactile", 0.3);
    for (const x of [x0 + 0.05, x1 - 0.05]) { wall(b, "z", x, Z1, A, GROUND, FLOOR - 0.4, PLASTER, { thick: 0.1 }); wall(b, "z", x, Z1, A, FLOOR - 0.4, TOP, BROWN, { glass: [FLOOR - 0.2, FLOOR + 1.9], thick: 0.1 }); }
    box(b, x0 - 0.2, x1 + 0.2, TOP, TOP + 0.16, Z1, A + 0.2, GREEN);
    box(b, x0, x1, CEIL, CEIL + 0.08, Z1, A, CEILING);
    box(b, x0, x1, H - 0.05, TOP, A - 0.1, A + 0.1, BROWN);
    for (let i = 1; i < 6; i++) { const z = Z1 + ((foot - Z1) * i) / 6; b.box(x0 + 0.2, FLOOR - ((FLOOR - LOW) * i) / 6 + 2.4, z, 0.08, 0.12, 1.3, "#ffffff", "tube"); }
    // エレベーター2基と、線路に沿う通路
    for (const x of [-25.15, -27.3]) lift(b, sign, x, 12.9, [[LOW, 1], [FLOOR, 1]], TOP + 1.1, "#dfe3dd");
    wall(b, "z", WEST + 0.08, 11.8, A, GROUND, LOW + 2.7, PLASTER, { glass: [LOW + 1, LOW + 2.2] });
    wall(b, "x", 11.9, WEST, -24, GROUND, SLAB, PLASTER, {});
    box(b, WEST - 0.2, x0, LOW + 2.7, LOW + 2.85, Z1 + 0.02, A, GREEN);
    box(b, WEST, x0, LOW + 2.62, LOW + 2.7, 14, A, CEILING);
    lamps(b, WEST + 0.4, x0 - 0.2, 14.3, A, LOW + 2.62);
    notices(b, x0 - 0.01, -1, LOW - 0.1, 18, 27);
    // 駅舎。白い漆喰の腰折れ屋根を通りに向ける
    const G = [31, 37.2], ceil = H - 0.1, OPEN = [30.2, 41.2];
    for (const [z, holes] of [[A, [[WEST + 0.1, x1 - 0.1]]], [C, []]]) wall(b, "x", z, FRONT, BACK, GROUND, H, PLASTER, { holes, high: LOW + 2.62 });
    wall(b, "z", BACK - 0.08, A, C, GROUND, H, PLASTER);
    box(b, BACK - 0.2, BACK - 0.16, LOW, LOW + 0.9, A, C, TIMBER);
    wall(b, "z", LINE + 0.1, G[1], C, LOW, H, PLASTER); // 改札の脇の事務室
    box(b, LINE - 0.05, LINE, LOW + 1, LOW + 2.1, G[1] + 0.9, C - 1, "#86a4ae");
    box(b, LINE - 0.1, LINE, LOW, LOW + 0.9, G[1], C, TIMBER);
    wall(b, "z", LINE + 0.1, A, G[0], LOW, H, PLASTER);
    wall(b, "z", FRONT + 0.1, A, C, LOW, H, PLASTER, { holes: [OPEN], high: LOW + 2.6 });
    box(b, FRONT, BACK, ceil, H, A, C, TIMBER);
    for (let x = FRONT + 0.7; x < BACK; x += 0.9) box(b, x - 0.05, x + 0.05, ceil - 0.1, ceil, A + 0.1, C - 0.1, "#38271d"); // 天井の桟
    for (const z of [33.2, 38]) for (let x = FRONT + 0.9; x < LINE; x += 1.9) { b.box(x + 0.9, ceil - 0.2, z, 1.85, 0.1, 0.24, "#dfe2e1"); b.box(x + 0.9, ceil - 0.23, z, 1.75, 0.03, 0.16, "#ffffff", "tube"); }
    lamps(b, LINE + 0.4, BACK - 0.4, A + 0.4, C - 0.4, ceil - 0.1);
    later.push(() => gates(b, sign0, LINE, -1, [MIRROR - G[1], MIRROR - G[0]], LOW, ceil, 6)); // 文字や表示のある機械は、裏返さずに置く
    mat(b, LINE + 1.5, north, 33.95, 34.25, LOW + 0.018, "guideX", 0.3);
    mat(b, north - 0.15, north + 0.15, foot + 0.4, 34.1, LOW + 0.019, "guideZ", 0.3);
    box(b, FRONT + 0.6, LINE - 0.5, GROUND, H, A, A + 0.28, PLASTER); // 券売機の並ぶ左の壁
    later.push(() => ticketing(b, (FRONT + LINE) / 2 - 0.2, MIRROR - (A + 0.3), -1, 4, LOW));    for (const [x, z] of [[FRONT + 0.2, OPEN[0]], [FRONT + 0.2, 34.1], [FRONT + 0.2, 37.6], [FRONT + 0.2, OPEN[1]]]) box(b, x - 0.15, x + 0.15, LOW, H, z - 0.15, z + 0.15, TIMBER);
    gambrel(b, BACK + 0.2, FRONT, 35.5, 6.7, H, 5.2, { arch:false, roof: BROWN_ROOF });
    // 横に長いひさしと、その上の小さな投光器
    const far = FRONT - 2.1, eave = LOW + 2.62;
    slope(b, [FRONT, 38.3], [far, 38.3], 21.4, [eave + 0.32, eave + 0.55], [eave + 0.04, eave + 0.24], TIMBER);
    box(b, far - 0.08, far + 0.08, eave, eave + 0.34, 27.6, 49, TIMBER);
    for (const z of [27.9, 31.2, 34.5, 37.8, 41.1, 45, 48.7]) { box(b, far + 0.02, far + 0.26, GROUND, eave + 0.05, z - 0.12, z + 0.12, TIMBER); b.tube([far + 0.14, eave - 0.55, z], [far + 0.9, eave + 0.1, z], 0.05, TIMBER, 6); }
    for (const z of [31, 34, 37, 40]) { b.box(far + 0.25, eave + 0.34, z, 0.12, 0.2, 0.12, "#2c2a28"); b.box(far + 0.36, eave + 0.52, z, 0.2, 0.16, 0.28, "#3c3a37"); }
    rcGable(b,sign,FRONT,35.5,H,true);
    // 右に続く低い棟。店と、駅前の自動販売機
    box(b, FRONT + 0.9, BACK, GROUND, GROUND + 3.3, C + 0.08, 51.6, PLASTER);
    for (const [p, q, h0, h1] of [[FRONT - 0.2, -27, GROUND + 3.3, GROUND + 4.9], [BACK + 0.2, -27, GROUND + 3.3, GROUND + 4.9]]) sheet(b, [[p, h0, C - 0.4], [p, h0, 52], [q, h1, 52], [q, h1, C - 0.4]], "#6d5a4a", TIMBER);
    for (const [z, n] of [[51.6, 1]]) { const f = [[FRONT, GROUND + 3.3, z], [BACK, GROUND + 3.3, z], [-27, GROUND + 4.8, z]]; b.face("plain", n > 0 ? f : f.toReversed(), [0, 0, n], null, PLASTER); }
    shopfront(b, "z", FRONT + 0.05, -1, C + 0.6, 49, { y: LOW, high: 2.5, tint: TIMBER });
    for (const k of [0, 1.15]) drinks(b, put, FRONT + 0.5, LOW, 50 + k * 0.95, "x-", k ? "blue" : "red");
    mat(b, FRONT - 7.4, LINE - 6, 33.95, 34.25, LOW + 0.02, "guideX", 0.3);
    for (const [x, z, y] of [[-31, 31, 3], [-29.6, 39.4, -1.2], [-24, 33, -1.6], [-36.8, 37, 0.6]]) stand(x, LOW, z, y);
    flip(town, marks);
    outerRooms.push(...flipped.rooms(rooms));
    later.forEach((run) => run());
  }
  yield;

  // ---------- 南口 ----------
  {
    const marks = mark(town), later = [], { sign, stand } = flipped, rooms = [], put = (face, w, h, x, y, z, facing) => sign(face, w, h, x, y, z, { "x+": [1, 0], "x-": [-1, 0], "z+": [0, 1], "z-": [0, -1] }[facing]);
    const [x0, x1] = [south - LANE / 2, south + LANE / 2], foot = descend(b, south, HEAD, -1, LANE - 0.36, FLOOR, FS), LINE = 21.6, FRONT = 28.6, A = -21.5, C = 7.6, H = FS + 3.05;
    const HALL = [-19.4, -7.2], G = [-16.6, -10.4], MID = (HALL[0] + HALL[1]) / 2;
    rooms.push([x0, x1, foot - 0.4, HEAD, FS - 0.1, CEIL + 0.1], [x0, EAST, HALL[0], HEAD - 2.1, FS - 0.1, H + 0.1], [LINE, FRONT, HALL[0], HALL[1], FS - 0.1, H + 4.6]);
    box(b, x0, FRONT + 0.2, GROUND - 0.1, FS, A, Z0 - 0.4, "#a9a7a0");
    mat(b, x0, FRONT + 0.2, A, Z0 - 0.4, FS + 0.008, "pavers", 2.4);
    // 階段の棟
    mat(b, x0 + 0.2, x1 - 0.2, HEAD + 0.02, HEAD + 0.32, FLOOR + 0.02, "tactile", 0.3);
    mat(b, x0 + 0.2, x1 - 0.2, foot - 0.4, foot - 0.1, FS + 0.02, "tactile", 0.3);
    parapet(b, [x1, HEAD], [EAST - 2.4, HEAD], FLOOR, 1.1, BROWN);
    const END = foot - 0.3;
    wall(b, "z", x0 + 0.06, A, HEAD, GROUND, FS + 3, PLASTER, { thick: 0.12 });
    wall(b, "z", x0 + 0.06, END, HEAD, FS + 3, TOP, BROWN, { glass: [FLOOR - 0.2, FLOOR + 1.9], thick: 0.12 });
    wall(b, "z", x1, foot + 2.4, HEAD, FS, FS + 3, PLASTER, { thick: 0.1 }); // 下り口の側は、広間へ歩き出せるよう開ける
    wall(b, "z", x1, END, HEAD, FS + 3, TOP, BROWN, { glass: [FLOOR - 0.2, FLOOR + 1.9], thick: 0.1 });
    box(b, x0, x1, FS + 2.7, TOP, END - 0.1, END + 0.1, BROWN);
    box(b, x0 - 0.2, x1 + 0.2, TOP, TOP + 0.16, END - 0.3, HEAD, GREEN);
    box(b, x0, x1, CEIL, CEIL + 0.08, END, HEAD, CEILING);
    box(b, x0 - 0.3, EAST + 0.3, TOP, TOP + 0.16, HEAD - 0.3, Z0, GREEN);
    wall(b, "x", HEAD + 0.06, x1, EAST - 2.3, SLAB, TOP, BROWN, { glass });
    for (let i = 1; i < 6; i++) { const z = HEAD + ((foot - HEAD) * i) / 6; b.box(x0 + 0.2, FLOOR - ((FLOOR - FS) * i) / 6 + 2.4, z, 0.08, 0.12, 1.3, "#ffffff", "tube"); }
    // 白と緑のエレベーター塔。上は廊下、下は改札の中へ開く
    lift(b, sign, EAST - 1.2, HEAD - 1.05, [[FLOOR, 1], [FS, -1]], TOP + 1.6, "#eef0ea");
    for (const x of [EAST - 2.27, EAST - 0.13]) box(b, x - 0.02, x + 0.02, FS + 3.2, TOP + 1.6, HEAD - 1.75, HEAD - 0.5, "#8fb5a2");
    box(b, EAST - 2.4, EAST, TOP + 1.6, TOP + 1.8, HEAD - 2.3, HEAD + 0.15, "#5f9a83");
    // 改札の中。階段の下り口と、エレベーターへの通路
    wall(b, "x", HEAD - 2.1, x1, EAST - 2.25, FS, H, PLASTER);
    wall(b, "z", EAST, HALL[1], HEAD - 2.1, FS, H, PLASTER, { thick: 0.12 });
    lamps(b, x1 + 0.2, LINE - 0.4, HALL[1], HEAD - 2.3, H - 0.1);
    lamps(b, x0 + 0.4, LINE - 0.2, HALL[0], END, H - 0.1);
    // 広間。クリーム色の壁と、吹き抜けの黒い木組み
    for (const [z, from] of [[HALL[0], x0], [HALL[1], EAST]]) { wall(b, "x", z, from, FRONT, FS, H, CREAM); box(b, from, FRONT, FS, FS + 0.95, z - 0.1, z + 0.1, "#b79f7d"); }
    box(b, LINE - 0.08, LINE + 0.08, FS + 2.95, H + 0.6, HALL[0], HALL[1], PLASTER); // 改札の上の垂れ壁
    for (const [p, q] of [[HALL[0], G[0]], [G[1], HALL[1]]]) { wall(b, "z", LINE, p, q, FS, H, PLASTER); box(b, LINE + 0.08, LINE + 0.12, FS + 1, FS + 2.1, p + 0.5, q - 0.5, "#86a4ae"); }
    box(b, x1, LINE, H - 0.1, H, A, HEAD - 2.1, CEILING);
    box(b, x0, x1, H - 0.1, H, A, END, CEILING); // 階段の棟の上は、下り口の先だけ。階段が天井を突き抜けないように
    box(b, LINE, EAST, H - 0.1, H, HALL[1], HEAD - 2.1, CEILING);
    later.push(() => gates(b, sign0, LINE, 1, [MIRROR - G[1], MIRROR - G[0]], FS, H + 0.6, 6));
    mat(b, south, LINE - 1.4, -13.65, -13.35, FS + 0.018, "guideX", 0.3);
    later.push(() => ticketing(b, (LINE + FRONT) / 2 + 0.3, MIRROR - (HALL[0] + 0.12), -1, 4, FS));    for (const k of [0, 1.15]) drinks(b, put, FRONT - 1.4 - k, FS, HALL[1] - 0.5, "z-", k ? "blue" : "red");
    const half = (HALL[1] - HALL[0]) / 2 + 0.5, RISE = 4.4;
    gambrel(b, x1 + 0.1, FRONT, MID, half, H, RISE, { arch: false, roof: BROWN_ROOF }); // 階段の棟（x0〜x1）には屋根をかけない。階段が突き抜ける
    box(b, x0 - 0.1, x1 + 0.1, H, H + 0.16, HALL[0] - 0.2, END, BROWN_ROOF); // 階段の下り口の先の、低い屋根
    box(b, x1, EAST + 0.1, H, H + 0.16, HALL[1] - 0.1, HEAD - 2.0, BROWN_ROOF); // 改札の中の通路の屋根
    for (let x = LINE + 1.2; x < FRONT - 0.5; x += 2) { // 小屋組
      const ring = profile(half - 0.25, RISE - 0.2), at = ([t, h]) => [x, H + h, MID + t];
      box(b, x - 0.1, x + 0.1, H - 0.05, H + 0.2, HALL[0], HALL[1], "#2a211c");
      box(b, x - 0.08, x + 0.08, H + 0.2, H + RISE - 0.3, MID - 0.1, MID + 0.1, "#2a211c");
      for (let i = 0; i < 4; i++) b.tube(at(ring[i]), at(ring[i + 1]), 0.1, "#2a211c", 6);
      for (const s of [-1, 1]) { b.tube([x, H + 0.3, MID + s * 0.1], at(ring[s < 0 ? 1 : 3]), 0.08, "#2a211c", 6); b.box(x, H - 0.2, MID + s * 2.6, 0.5, 0.09, 0.5, "#fff6e2", "glow"); b.box(x, H - 0.12, MID + s * 2.6, 0.03, 0.1, 0.03, "#2a211c"); }
    }
    // 正面。濃い焦げ茶の太い柱と、低く横に長い屋根
    const OPEN = [HALL[0] + 0.5, HALL[1] - 0.5], far = FRONT + 2.6, eave = GROUND + 3.15;
    wall(b, "z", FRONT - 0.08, HALL[0], HALL[1], FS, H, PLASTER, { holes: [OPEN], high: FS + 2.75 });
    rcGable(b,sign,FRONT,MID,H,false);
    rcCanopyLetters(b,sign,far,eave,MID);
    slope(b, [FRONT, (A + C) / 2], [far, (A + C) / 2], C - A + 0.8, [eave + 0.45, eave + 0.65], [eave + 0.05, eave + 0.25], GREEN);
    box(b, far - 0.08, far + 0.1, eave, eave + 0.34, A - 0.4, C + 0.4, TIMBER);
    for (const z of [-21.2, -17.2, -13.3, -9.4, -5.4, -1.4, 2.8, 7.2].map((v) => v)) box(b, far - 0.5, far - 0.1, GROUND, eave + 0.06, z - 0.2, z + 0.2, TIMBER);
    // 両脇の低い棟。左は事務室、右は店と銀行の ATM
    box(b, x0, FRONT, GROUND, H, A, HALL[0] - 0.08, PLASTER);
    box(b, EAST + 0.06, FRONT - 0.95, GROUND, H, HALL[1] + 0.08, C, PLASTER);
    for (const [p, q] of [[HALL[1] + 0.08, -4.4], [C - 0.6, C]]) box(b, FRONT - 0.95, FRONT, GROUND, H, p, q, PLASTER);
    box(b, FRONT - 0.95, FRONT, FS + 2.86, H, -4.4, C - 0.6, PLASTER);
    shopfront(b, "z", FRONT, 1, -4.2, C - 0.8, { y: FS, high: 2.5, tint: "#e8e3d6", look: 0 });
    box(b, FRONT, FRONT + 0.06, FS + 0.2, FS + 2.2, HALL[1] + 0.5, -4.8, "#e5e9ea");
    sign(board([[null, "ATM", ""]], 1.4, 0.4, "#20386f", "#ffffff"), 1.4, 0.4, FRONT + 0.08, FS + 2.45, -5.7, [1, 0]);
    for (const [z0, z1] of [[A, HALL[0]], [HALL[1], C]]) {
      const back = z0 === A ? x0 : EAST;
      sheet(b, [[back, H + 1.1, z0 - 0.3], [back, H + 1.1, z1 + 0.3], [FRONT + 0.1, H + 0.15, z1 + 0.3], [FRONT + 0.1, H + 0.15, z0 - 0.3]], GREEN, TIMBER);
      for (const z of [z0 + 0.02, z1 - 0.02]) b.face("plain", (z < (z0 + z1) / 2 ? [[back, H, z], [back, H + 1, z], [FRONT, H + 0.1, z]] : [[back, H, z], [FRONT, H + 0.1, z], [back, H + 1, z]]), [0, 0, z < (z0 + z1) / 2 ? -1 : 1], null, PLASTER);
      box(b, back, back + 0.1, H, H + 1, z0, z1, PLASTER);
    }
    // 駅前へは3段ほど下りる。端にスロープ
    for (let i = 1; i < 3; i++) box(b, FRONT + 0.2, FRONT + 0.2 + i * 0.36, GROUND - 0.1, FS - (i * (FS - GROUND)) / 3, HALL[0], HALL[1], "#b9bab5");
    slope(b, [FRONT + 1.2, HALL[1]], [FRONT + 1.2, HALL[1] + 7], 2, [GROUND - 0.1, FS], [GROUND - 0.1, GROUND + 0.02], "#b5b4ae");
    box(b, FRONT + 0.2, FRONT + 2.2, GROUND - 0.1, FS, HALL[1] - 1.8, HALL[1], "#b5b4ae");
    slope(b, [FRONT + 2.2, HALL[1]], [FRONT + 2.2, HALL[1] + 7], 0.05, [FS + 0.85, FS + 0.9], [GROUND + 0.87, GROUND + 0.92], STEEL);
    for (const t of [0, 0.33, 0.66, 1]) box(b, FRONT + 2.17, FRONT + 2.23, GROUND, GROUND + 0.02 + (FS - GROUND) * (1 - t) + 0.86, HALL[1] + 7 * t - 0.03, HALL[1] + 7 * t + 0.03, STEEL);
    mat(b, LINE + 6, FRONT + 0.2, -13.65, -13.35, FS + 0.02, "guideX", 0.3);
    for (const [x, z, y] of [[24.6, -17.4, 3], [26.4, -10, -1.4], [18.4, -13, 1.5]]) stand(x, FS, z, y);
    flip(town, marks);
    outerRooms.push(...flipped.rooms(rooms));
    later.forEach((run) => run());
  }
  rcAprons(b);
}

// The heritage facade is generated in the same Builder as the native hall, before the z flip.
// The fitted wall carries only upper-floor trim. It adds no colliders to the entrance or stairs.
function rcGable(b, sign, front, middle, H, north) {
  const side = north ? -1 : 1;
  const height = north ? .79 : .83, anchor = north ? 4.277 : 5.14;
  const f = (u,v,h) => [front-side*v,H+(north?.88:0)+height*(h-anchor),middle+side*u];
  const box = (frame,u,v,h,w,d,l,color) => b.box(...frame(u,v,h),d,l*height,w,color);
  const beam = (a,c,w,color) => b.tube(a,c,w/2,color,6);
  const face = (color,p) => b.face("plain",side>0?p:[p[0],p[2],p[1]],[side,0,0],null,color);
  const glassFront = (frame,u,v,h,w,l,tint) => box(frame,u,v,h,w,.012,l,tint);
  const brown = 0x443933, nightglass = 0x283544;
  const {PI,cos,sin} = Math;
  // Source sections from the approved Kawasaki stations.js, checked by the packer.
  const windows=north?[0]:[-1.77,1.77];
   for(const x of windows){
    const bot=north?5.37:5.8,wh=north?1.6:1.81;
    box(f,x,-.127,bot-.13,1.32,.26,.15,0xd8cebc,1);
    box(f,x,-.09,bot,.94,.19,wh,brown,1);
    box(f,x,-.196,bot+.05,.82,.08,wh-.1,north?nightglass:0x826648,1);
    glassFront(f,x,-.238,bot+.054,.821,wh-.109,north?0x2b343e:0x664e3c,north?0x64717b:0xa58358);
    for(let j of [-1,0,1])box(f,x+j*.2,-.244,bot,.025,.026,wh,brown,1);
    for(let j=1;j<=4;j++)box(f,x,-.244,bot+wh*j/5,.86,.026,.029,brown,1);
    for(let j=0;j<12;j++){
     const a=t=>f(x+.65*cos(PI*t/12),-.075,bot+wh+.66*sin(PI*t/12));
     beam(a(j),a(j+1),.10,0xd3cabc)
    }
    for(let s of [-1,1])beam(f(x+s*.62,-.094,bot-.13),f(x,-.094,bot-.65),.10,0xd6cdbf)
   }

  if (north) {
    const chalk=0xfffbef,rim=0xe4dfd4,lintel=0xd7d0c0, iron=0x302c33;
   // Recessed central sash, three muntins and a cast-plaster roundel.
   for(const s of [-1,1]){
    box(f,s*.556,-.109,5.352,.173,.172,1.568,0xf7f2e5,1);
    box(f,s*.497,-.212,5.367,.031,.058,1.537,lintel,1);
    box(f,s*.642,-.135,6.726,.272,.205,.216,rim,1);
    box(f,s*.642,-.186,6.81,.308,.155,.043,chalk,1);
    box(f,s*3.66,-.102,4.294,.13,.092,.9,rim,1);
    box(f,s*3.66,-.09,4.239,.26,.134,.12,0xe5dfd5,1);
   }
   const ring=(x,z,r,thickness,y,col,steps=32,arc=2*PI)=>{
    const point=n=>f(x+r*cos(arc*n/steps),y,z+r*sin(arc*n/steps));
    for(let i=0;i<steps;i++)beam(point(i),point(i+1),thickness,col,1,thickness)
   };
   for(let j=0;j<24;j++){
    const a=n=>f(.711*cos(n*PI/24),-.121,6.941+.68*sin(n*PI/24));
    face(0xf7f2e5,[f(0,-.121,6.941),a(j),a(j+1)],1)
   }
   ring(0,6.947,.689,.115,-.166,chalk,24,PI);
   ring(0,7.242,.225,.041,-.182,0xddd6c5);
   ring(0,7.242,.194,.022,-.193,chalk);
   for(let s of [-1,1]){
    beam(f(0,-.194,7.109),f(s*.145,-.194,7.31),.012,lintel);
    beam(f(0,-.194,7.109),f(s*.055,-.194,7.37),.015,lintel)
   }
   box(f,0,-.151,6.932,1.533,.208,.139,chalk,1);
   box(f,0,-.21,6.929,1.571,.117,.029,lintel,1);
   box(f,0,-.169,5.21,1.431,.259,.194,chalk,1);
   box(f,0,-.212,5.393,1.462,.193,.04,0xa6a093,1);
   face(0xede9df,[f(-.642,-.104,5.21),f(.642,-.104,5.21),f(0,-.104,4.708)],1);
   for(let j=0;j<3;j++)box(f,0,-.146,5.16-.128*j,1.146-.303*j,.136,.041,rim,1);
   // Vented plaster reveal at the left of the sign.
   box(f,-3.045,-.084,3.643,.357,.048,.364,0x5c5654,1);
   for(let j=0;j<3;j++)box(f,-3.045,-.12,3.655+j*.107,.333,.07,.083,rim,1);

    // White bar behind the English line, leaving the dark letters clear of the plaster.
    box(f,.788,-.03,4.277-.286,1.949,.055,.139,0xfefdf4);
    box(f,.788,-.033,4.277-.312,1.954,.051,.026,0xaba99e);
    sign("rc:odNorth",4.186,4.186/7.42,...f(0,-.061,4.277),[-1,0],true);
  } else {
    const clock = panel(256,256,(g,W) => {
      g.translate(W/2,128);g.fillStyle='#332c26';g.beginPath();g.arc(0,0,127,0,PI*2);g.fill();
     g.fillStyle='#fff6d3';g.beginPath();g.arc(0,0,115,0,PI*2);g.fill();g.fillStyle='#2c201c';
     for(let j=0;j<12;j++){g.rotate(PI/6);g.fillRect(-4,87,8,24)}
     g.rotate(-PI*.38);g.fillRect(-7,-63,14,69);g.rotate(PI*.73);g.fillRect(-5,-95,10,106)
    }, {alphaTest:.32});
    sign(clock,1.33,1.33,...f(0,-.194,7.54),[1,0],true);
  }
}
function rcCanopyLetters(b, sign, far, eave, mid) {
  // Retain the continuous, exposed fixing rails. Fit them inside the native eave.
  const at = mid-4.25;
  for (const y of [.53,.798]) b.box(far-.01,eave+y,at,.064,.041,7.8,0x626268);
  for (let j=0;j<6;j++) {
    const z=at+(j-2.5)*1.351;
    b.box(far-.06,eave+.235,z,.06,.79,.028,0x666970);
    b.tube([far-.08,eave+.78,z],[far-.49,eave+.26,z],.024,0x666970,6);
  }
  sign("rc:odYuen",7.73,1.074,far+.074,eave+1.085,at,[1,0],true);
}


function rcAprons(b) {
// Legacy (along facade, depth, height) -> native station builder (x, y, z).
  const brown=0x483932,light=0xffeed6,wood=0x503428,steel=0x635e58,
    blue=0x345f88,silver=0xbfc0bc,nightglass=0x293640;
  const box=(g,u,v,h,w,d,l,c,k)=>b.box(...g(u,v,h),d,l,w,c,k===2?"glow":"smooth");
  const beam=(a,c,w,color)=>b.tube(a,c,w*.5,color,6);
  const roundColumn=(g,u,v,h,l,r,c)=>b.tube(g(u,v,h),g(u,v,h+l),r,c,10);
  const face=(tint,[p,q,r,s])=>{
    const up=(q[2]-p[2])*(r[0]-p[0])>(q[0]-p[0])*(r[2]-p[2]);
    b.face("smooth",up?[p,q,r,p,r,s]:[p,s,r,p,r,q],[0,1,0],null,tint);
  };
  function queueShelter(f,x,y,w,base){
   box(f,x,y,base+3.05,w,2.15,.16,brown);
   box(f,x,y,base+3,w-.08,2.03,.06,0xc6a67b,1);
   for(let i=-w/2+1;i<w/2;i+=5.5){
    box(f,x+i,y+.38,base-1,.21,.21,4.04,brown,1);
    box(f,x+i,y+.26,base,.11,.04,2.89,0xad8959,1);
    beam(f(x+i,y+.38,base+2.53),f(x+i,y-.56,base+3),.09,brown)
   }
   box(f,x,y,base+2.95,w-.65,.09,.048,light,2)
  }

  {
    const z=LOW, H=()=>LOW;
    const f=(u,v,h=0)=>[-33.4+v,LOW+h,-9.5+u];
    for(let j=-8;j<=7;j++)for(let i=0;i<4;i++){
      const x=2*j,y=-1.83*i;
      face((j+i)%2?0xbcb4a6:0xc0b9ac,[[x,y],[x+2,y],[x+2,y-1.83],[x,y-1.83]].map(([u,v])=>f(u,v,.006)));
    }
    // Bronze downpipes, receptacles and slim service panels under the extended eaves.
    for(const u of [-4.626,4.595]){
     roundColumn(f,u,-.21,-.23,4.42,.063,wood);
     for(let zz of [.31,1.45,2.89])roundColumn(f,u,-.21,zz,.047,.083,steel)
    }
    for(const u of [-8.25,9.48]){
     let h=H(...f(u,-4.41))-z;
     box(f,u,-4.41,h-.04,1.36,.14,2.02,brown,1);
     box(f,u,-4.50,h+.69,1.21,.042,1.11,0xd1d4cd,1);
     for(let k=0;k<6;k++)box(f,u,-4.53,h+.76+.155*k,1.07,.026,.047,k===5?blue:0x919da2,1);
     box(f,u,-4.54,h+1.88,1.47,.44,.068,silver,1)
    }
    queueShelter(f,-9.5,-4.7,13.7,0);
    queueShelter(f,11.9,-4.7,8.3,0);
    for(let i of [-1,1]){
     const u=i*5.6;
     for(let j of [-1.48,1.48])box(f,u+j,-5.7,-.74,.068,.068,1.38,brown,1);
     for(let h of [.12,.51])box(f,u,-5.7,h,3,.069,.052,brown,1)
    }

  }
  {
    const f=(u,v,h=0)=>[28.6-v,GROUND+h,39.3-u];
    // Route map, lamps and the enclosure behind the south canopy.
    box(f,-8.277,-.212,.08,3.64,.255,3.21,0xdad5c9,1);
    box(f,-8.277,-.367,1.586,3.21,.102,1.324,0x968b7d,1);
    box(f,-8.277,-.428,1.613,3.151,.028,1.257,0xdadbd2,1);
    for(let i=0;i<6;i++){
     const v=1.82+i*.148;
     box(f,-8.303,-.454,v,2.857,.02,.019,[0xb9504c,0x996f90,0x517267,0x4578a6,0x71889b,0x53766c][i],1);
     for(let j=0;j<10;j++)box(f,-9.64+.293*j,-.468,v-.022,.035,.014,.047,0x45464b,1)
    }
    box(f,-8.27,-.49,1.446,3.161,.031,.121,0x416a8e,1);
    for(let j=0;j<3;j++){
     const a=-9.28+j*1.019;
     box(f,a,-.539,.047,.983,.58,1.381,0xadb7ba,1);
     box(f,a,-.848,.72,.84,.05,.497,nightglass,1);
     box(f,a,-.883,.81,.603,.028,.329,0x608588,1);
     box(f,a,-.905,.54,.566,.067,.11,0x35373a,1)
    }

  }
}
