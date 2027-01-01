// REAL CITY TOKACHI 0.1.7 — Nambu mobility and traffic
// Direct extracts of Himeyama/nambu-simulator at f55cace443171e3b6fa390d719c99397c9f08187.
// Author permission, local adapters and limitations documented in mobility17/README.md.
// One classic script for file://. Module scopes isolate upstream private names.
const Mobility17 = (() => {
'use strict';
const THREE=T;
const Solid = (() => {
// 歩く人のための当たり判定。描いてある街の三角形をそのまま使い、近くの分だけを 2 m のマス目に分けて覚えておく。
// 座標は、地図の座標（街を入れるグループ world の中の座標）。

const CELL = 2, RADIUS = 48; // マス目の大きさと、覚えておく範囲 (m)
const MOVED = 16; // 覚えた範囲の中心からこれだけ離れたら、集め直す (m)
const SLICE = 3; // 1フレームに集める時間 (ms)
const key = (i, k) => i * 1048576 + k;
const sphere = new THREE.Sphere(), matrix = new THREE.Matrix4(), v = new THREE.Vector3();

class Solid {
  /** skip(物) が true の物と、その中の物には当たらない。 */
  constructor(world, skip) { Object.assign(this, { world, skip, grid: null, job: null, checked: 0, mark: 0 }); }

  /** 範囲 radius にかかる形と、地図の座標への変換。 */
  #meshes(x, z, radius) {
    const list = [];
    const visit = (o, parent) => {
      if (this.skip(o) || o.isInstancedMesh || o.isSkinnedMesh || o.isSprite || o.isPoints) return;
      if (o.matrixAutoUpdate) o.updateMatrix();
      const own = parent ? parent.clone().multiply(o.matrix) : o.matrix.clone();
      if (o.isMesh && o.geometry.attributes.position) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        sphere.copy(o.geometry.boundingSphere).applyMatrix4(own);
        if (Math.hypot(sphere.center.x - x, sphere.center.z - z) < sphere.radius + radius) list.push([o.geometry, own]);
      }
      for (const c of o.children) visit(c, own);
    };
    for (const c of this.world.children) visit(c, null);
    return list;
  }

  /** (x, z) の周りの三角形を集める。途中で中断できる。 */
  *#collect(x, z, radius) {
    const list = this.#meshes(x, z, radius), grid = { x, z, radius, tris: [], cells: new Map(), stamps: null, sign: list.reduce((n, [g]) => n + g.id, 0) };
    const { tris, cells } = grid, [x0, x1, z0, z1] = [x - radius, x + radius, z - radius, z + radius];
    let work = 0;
    for (const [geometry, own] of list) {
      const { index, attributes: { position } } = geometry, count = index ? index.count : position.count, p = new Float32Array(9);
      matrix.copy(own);
      const e = matrix.elements.slice();
      for (let i = 0; i < count; i += 3) {
        if (++work % 4000 === 0) yield;
        for (let c = 0; c < 3; c++) {
          const n = index ? index.getX(i + c) : i + c, a = position.getX(n), b = position.getY(n), d = position.getZ(n);
          p[c * 3] = e[0] * a + e[4] * b + e[8] * d + e[12];
          p[c * 3 + 1] = e[1] * a + e[5] * b + e[9] * d + e[13];
          p[c * 3 + 2] = e[2] * a + e[6] * b + e[10] * d + e[14];
        }
        const low = Math.min(p[0], p[3], p[6]), high = Math.max(p[0], p[3], p[6]), near = Math.min(p[2], p[5], p[8]), far = Math.max(p[2], p[5], p[8]);
        if (high < x0 || low > x1 || far < z0 || near > z1) continue;
        const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], wx = p[6] - p[0], wy = p[7] - p[1], wz = p[8] - p[2];
        if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 1e-7) continue; // つぶれた三角形は、近い点が求まらない
        const id = tris.length / 9;
        tris.push(...p);
        for (let q = Math.floor(Math.max(low, x0) / CELL); q <= Math.floor(Math.min(high, x1) / CELL); q++) for (let r = Math.floor(Math.max(near, z0) / CELL); r <= Math.floor(Math.min(far, z1) / CELL); r++) {
          const at = key(q, r), cell = cells.get(at);
          if (cell) cell.push(id);
          else cells.set(at, [id]);
        }
      }
    }
    grid.stamps = new Uint32Array(tris.length / 9);
    return grid;
  }

  /** (x, z) の周りを、すぐに集める。 */
  build(x, z, radius = RADIUS) {
    const job = this.#collect(x, z, radius);
    let step = job.next();
    while (!step.done) step = job.next();
    this.grid = step.value;
    this.job = null;
  }

  /** 毎フレーム呼ぶ。動いたときや、周りの街が作り足されたときに、少しずつ集め直す。 */
  update(x, z, now) {
    const { grid } = this;
    if (!grid || Math.hypot(grid.x - x, grid.z - z) > grid.radius - 8) return this.build(x, z);
    if (!this.job) {
      const moved = Math.hypot(grid.x - x, grid.z - z) > MOVED;
      if (!moved && now - this.checked < 1000) return;
      this.checked = now;
      if (!moved && this.#meshes(grid.x, grid.z, grid.radius).reduce((n, [g]) => n + g.id, 0) === grid.sign) return;
      this.job = this.#collect(x, z, RADIUS);
    }
    for (const start = performance.now(); performance.now() - start < SLICE; ) {
      const step = this.job.next();
      if (step.done) { this.grid = step.value; this.job = null; return; }
    }
  }

  /** (x, z) の真上と真下にある、上に乗れる面（walk）か、すべての面の高さを visit に渡す。 */
  #column(x, z, walk, visit) {
    const { tris, cells } = this.grid;
    for (const id of cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const n = id * 9, ax = tris[n], ay = tris[n + 1], az = tris[n + 2], bx = tris[n + 3] - ax, by = tris[n + 4] - ay, bz = tris[n + 5] - az, cx = tris[n + 6] - ax, cy = tris[n + 7] - ay, cz = tris[n + 8] - az;
      const flat = bx * cz - bz * cx;
      if (Math.abs(flat) < 1e-7) continue;
      const s = ((x - ax) * cz - (z - az) * cx) / flat, t = (bx * (z - az) - bz * (x - ax)) / flat;
      if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
      if (walk && Math.abs(flat) < 0.5 * Math.hypot(by * cz - bz * cy, flat, bx * cy - by * cx)) continue; // 60°より急な面には立てない
      visit(ay + by * s + cy * t);
    }
  }
  /** top 以下でいちばん高い床。なければ -Infinity。 */
  floor(x, z, top) {
    let best = -Infinity;
    this.#column(x, z, true, (y) => { if (y <= top && y > best) best = y; });
    return best;
  }
  /** from より上で、いちばん低い面。なければ Infinity。 */
  ceiling(x, z, from) {
    let best = Infinity;
    this.#column(x, z, false, (y) => { if (y > from && y < best) best = y; });
    return best;
  }

  /** 中心 p、半径 r の球が壁にめり込んでいれば、水平に押し戻す。動かした距離を返す。 */
  push(p, r) {
    const { tris, cells, stamps } = this.grid, mark = ++this.mark;
    let moved = 0;
    for (let i = Math.floor((p.x - r) / CELL); i <= Math.floor((p.x + r) / CELL); i++) for (let k = Math.floor((p.z - r) / CELL); k <= Math.floor((p.z + r) / CELL); k++) for (const id of cells.get(key(i, k)) ?? []) {
      if (stamps[id] === mark) continue;
      stamps[id] = mark;
      const n = id * 9;
      if (Math.max(tris[n + 1], tris[n + 4], tris[n + 7]) < p.y - r || Math.min(tris[n + 1], tris[n + 4], tris[n + 7]) > p.y + r) continue;
      closest(tris, n, p);
      const dx = p.x - v.x, dy = p.y - v.y, dz = p.z - v.z, d = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz);
      if (d >= r || flat < 0.35 * d || flat < 1e-6) continue; // 真上や真下の面は、床と天井として扱う
      const out = Math.sqrt(Math.max(0, r * r - dy * dy)) - flat;
      p.x += (dx / flat) * out;
      p.z += (dz / flat) * out;
      moved += out;
    }
    return moved;
  }

  /** from から向き (dx, dy, dz) へ、何にも当たらずに進める距離。reach より先は調べない。 */
  clear(from, dx, dy, dz, reach) {
    const { tris, cells, stamps } = this.grid, mark = ++this.mark;
    let best = reach;
    for (let d = 0; d <= reach + 0.5; d += 0.5) for (const id of cells.get(key(Math.floor((from.x + dx * d) / CELL), Math.floor((from.z + dz * d) / CELL))) ?? []) {
      if (stamps[id] === mark) continue;
      stamps[id] = mark;
      const n = id * 9, bx = tris[n + 3] - tris[n], by = tris[n + 4] - tris[n + 1], bz = tris[n + 5] - tris[n + 2], cx = tris[n + 6] - tris[n], cy = tris[n + 7] - tris[n + 1], cz = tris[n + 8] - tris[n + 2];
      const px = dy * cz - dz * cy, py = dz * cx - dx * cz, pz = dx * cy - dy * cx, det = bx * px + by * py + bz * pz;
      if (Math.abs(det) < 1e-9) continue;
      const sx = from.x - tris[n], sy = from.y - tris[n + 1], sz = from.z - tris[n + 2], s = (sx * px + sy * py + sz * pz) / det;
      if (s < 0 || s > 1) continue;
      const qx = sy * bz - sz * by, qy = sz * bx - sx * bz, qz = sx * by - sy * bx, t = (dx * qx + dy * qy + dz * qz) / det, far = (cx * qx + cy * qy + cz * qz) / det;
      if (t >= 0 && s + t <= 1 && far > 0 && far < best) best = far;
    }
    return best;
  }
}

const tri = new THREE.Triangle();
/** 三角形の中で、p にいちばん近い点を v に入れる。 */
function closest(tris, n, p) {
  tri.a.fromArray(tris, n);
  tri.b.fromArray(tris, n + 3);
  tri.c.fromArray(tris, n + 6);
  tri.closestPointToPoint(p, v);
}
return Solid;
})();
// app/walker.js. Map yaw 0 is south. The adapter converts the Tokachi camera.
const Walker = (() => {
const BASE=2.60; // wheelbase of the Tokachi car (m)
const GRAVITY = 9.80665; // 地球の標準重力 (m/s²)
const WALK = 6 / 3.6, RUN = 25 / 3.6; // 歩きは 6 km/h、走りは 25 km/h (m/s)
const RADIUS = 0.27, TALL = 1.62; // 体の半径と背の高さ (m)
const STEP = 0.42; // 跳ばずに上がれる段の高さ (m)
const ROLL = 0.24; // 車両で越えられる段の高さ (m)
const { clamp, lerp } = THREE.MathUtils;
const MOVES = { KeyW: [1, 0], KeyS: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] };

class Walker {

  constructor(world, keys, ground, wet, turnstiles) {
    Object.assign(this,{world,keys,ground,wet,turnstiles});
    this.solid = new Solid(world, () => false);
    // Air18 has its own local floor model and uses the same treads in resolve().
    this.escalators={under:at=>at.z<1000&&typeof Lift18R!=='undefined'?Lift18R.under(at):null};
    this.at = new THREE.Vector3(); // 足元
    this.velocity = new THREE.Vector3();
    this.body = new THREE.Vector3();
    this.grounded = true;
    this.riding = false; // 車両に乗っているか
    this.pace = this.bend = this.lean = this.tilt = 0; // 車両の速さ (m/s)・ハンドルの向き・傾き・坂の傾き
    this.shown = 0; // 描く足元の高さ。階段でがたつかないように、少し遅れて付いてくる

  }
  /** (x, z) の、高さ y に近い床に立たせる。 */
  place(x, y, z, yaw) {
    this.at.y = y; // 地下にいるかどうかを、移った先の高さで決める
    this.solid.build(x, z);
    this.at.set(x, Math.max(this.solid.floor(x, z, y + 0.6), this.ground(x, z)), z);
    this.velocity.set(0, 0, 0);
    this.shown = this.at.y;
    this.yaw = this.face = yaw;
    this.grounded = true; this.bend=0;
  }
  /** キーを使ったら true。 */
  key(code, down) {
    if (!(code in MOVES) && !["ShiftLeft", "ShiftRight", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(code)) return false;
    if (down) this.keys.add(code);
    else this.keys.delete(code);
    return true;
  }

  /** (x, z) に立てるか。y は足元の高さ。壁や低い天井があれば false。 */
  fits(x, y, z) {
    if (this.solid.ceiling(x, z, y + 0.3) < y + 2.2) return false;
    return [0.6, 1.1].every((h) => this.solid.push(this.body.set(x, y + h, z), 0.45) === 0);
  }

  #ground(x, z, top) {
    let best = this.ground(x, z);
    for (const [dx, dz] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) best = Math.max(best, this.solid.floor(x + dx, z + dz, top));
    return best;
  }

  #collide() {
    const { at, body, solid } = this;
    const vehicle = this.riding && typeof Road20!=='undefined' && Road20.dimensions();
    const reach = this.riding ? (vehicle ? vehicle.collision.size[0]*.5 : .84) : RADIUS;
    const end = vehicle ? Math.max(0,vehicle.collision.size[2]*.5-reach) : 0;
    const dx = end*Math.sin(this.face), dz = end*Math.cos(this.face);
    for (let round = 0; round < 3; round++) {
      let moved = 0;
      for (const h of [(this.riding ? ROLL : STEP) + reach + 0.02, (STEP + TALL) / 2 + 0.05, TALL - RADIUS]) {
        moved += solid.push(body.set(at.x, at.y + h, at.z), reach);
        at.x = body.x;
        at.z = body.z;
      }
      if(end){
        for(let sign=-1;sign<=1;sign+=2){
          moved += solid.push(body.set(at.x+sign*dx,at.y+ROLL+reach+.02,at.z+sign*dz),reach);
          at.x=body.x-sign*dx;
          at.z=body.z-sign*dz;
        }
      }
      if(typeof Road20!=='undefined')moved+=Road20.pushParked(at,reach);
      if (moved < 0.001) break;
    }

  }
  update(dt, now) {
    const { at, velocity, keys, solid } = this;
    solid.update(at.x, at.z, now);
    const held = (...codes) => codes.some((c) => keys.has(c));
    if (!this.riding) this.yaw += ((held("ArrowLeft") ? 1 : 0) - (held("ArrowRight") ? 1 : 0)) * dt * 1.9;
    // Keep ↑/↓ as forward/back and use ←/→ for steering while driving.
    // 進みたい向き。カメラの向きを前とする
    let ahead = 0, right = 0;
    for (const [code, [f, r]] of Object.entries(MOVES)) if (keys.has(code)) { ahead += f; right += r; }

    if (!keys.has("KeyW") && held("ArrowUp")) ahead++;
    if (!keys.has("KeyS") && held("ArrowDown")) ahead--;
    if (this.riding) {
      if (!keys.has("KeyA") && held("ArrowLeft")) right--;
      if (!keys.has("KeyD") && held("ArrowRight")) right++;
    }
    const long = Math.hypot(ahead, right) || 1, top = held("ShiftLeft", "ShiftRight") && !this.turnstiles.slow ? RUN : WALK, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = ((ahead * sin - right * cos) / long) * top, wz = ((ahead * cos + right * sin) / long) * top;
    const step = this.riding ? ROLL : STEP, began = [at.x, at.z];
    if (this.riding) this.#steer(dt, ahead, right, held("ShiftLeft", "ShiftRight"), false);
    else {
      const grip = 1 - Math.exp(-dt * (this.grounded ? 11 : 1.5)); // 空中では、ほとんど向きを変えられない
      velocity.x += (wx - velocity.x) * grip;
      velocity.z += (wz - velocity.z) * grip;
    }


    const carry = this.grounded && !this.riding ? this.escalators.under(at) : null; // エスカレーターが運ぶ速さ
    const speed = Math.hypot(velocity.x + (carry?.x ?? 0), velocity.z + (carry?.z ?? 0)), fast = Math.max(speed, Math.abs(velocity.y)), parts = clamp(Math.ceil((fast * dt) / 0.12), 1, 40), t = dt / parts;
    for (let i = 0; i < parts; i++) {
      const [x, z] = [at.x, at.z];
      at.x += (velocity.x + (carry?.x ?? 0)) * t;
      at.z += (velocity.z + (carry?.z ?? 0)) * t;
      this.#collide();
      if (this.wet(at.x, at.z, at.y)) { at.x = x; at.z = z; }
      if (this.grounded) {
        const y = this.#ground(at.x, at.z, at.y + step);
        if (at.y - y > step) { this.grounded = false; velocity.y = 0; } // 足場が無くなったら落ちる
        else at.y = y;
        continue;
      }
      const before = at.y;
      let y = before + velocity.y * t - (GRAVITY * t * t) / 2;
      velocity.y -= GRAVITY * t;
      if (y > before) { const roof = solid.ceiling(at.x, at.z, before + TALL - 0.1); if (y + TALL > roof) { y = Math.max(before, roof - TALL); velocity.y = 0; } }
      const floor = this.#ground(at.x, at.z, before + 0.05);
      if (y <= floor) { y = floor; velocity.y = 0; this.grounded = true; }
      at.y = y;
    }
    const foot = (this.grounded && !this.riding && this.escalators.under(at)?.y) || at.y;
    if (!this.grounded) this.shown = at.y;
    else this.shown = Math.abs(this.shown - foot) > 1 ? foot : lerp(this.shown, foot, 1 - Math.exp(-dt * 16));

    if (this.riding) return this.#roll(dt, (at.x - began[0]) * Math.sin(this.face) + (at.z - began[1]) * Math.cos(this.face));


  }
  /** 運転席の速さと向き。ahead は進む・止まる、right は右左。 */
  #steer(dt, ahead, right, slow, brake) {
    const kmh = typeof Road20 === "undefined" ? 60 : Road20.topSpeed();
    const top = (slow ? 30 : kmh) / 3.6, { velocity } = this;
    const toward = (to, rate) => { this.pace += clamp(to - this.pace, -rate * dt, rate * dt); };
    this.braking = brake || (ahead < 0 && this.pace > 0.1);
    if (this.braking) toward(0, 6);
    else if (ahead > 0) toward(top, this.pace > top ? 2 : 2.8);
    else if (ahead < 0) toward(-4, 2); // 後退
    else toward(0, 1.1);
    // 速いほど、ハンドルを切る角度を小さくする。横にかかる力を、体を倒して支えられる 4 m/s² までにする
    const base = typeof Road20==='undefined' ? BASE : (Road20.dimensions()?.base??BASE);
    const v = Math.abs(this.pace), most = Math.min(0.62, Math.atan((4 * base) / Math.max(0.1, v * v)));
    this.bend = lerp(this.bend, clamp(-right, -1, 1) * most, 1 - Math.exp(-dt * 6));
    const spin = (this.pace * Math.tan(this.bend)) / base;
    if (this.grounded) this.face += spin * dt;
    this.lean = lerp(this.lean, Math.atan((spin * this.pace) / GRAVITY), 1 - Math.exp(-dt * 8));
    velocity.x = Math.sin(this.face) * this.pace;
    velocity.z = Math.cos(this.face) * this.pace;
  }
  /** 壁で止まったときは、実際に進んだ距離に合わせる。 */
  #roll(dt, went) {
    if (dt > 0 && this.grounded && Math.abs(went) < Math.abs(this.pace) * dt * 0.7) this.pace = went / dt; // 壁に当たった
  }
}
return Walker;
})();
// app/shade.js, app/fleet.js and app/cars.js
const Cars=(()=>{
const GRID = [4, 3], ROOM = 1; // contact.jpg の升の数と、物の大きさに足した幅 (m)
/** 地面に落ちる陰り。届くまでは、何も描かない。 */
function dim(name) {
  const map = new THREE.TextureLoader().load(name, () => { material.opacity = 0.9; });
  map.flipY = false;
  map.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ color: "#050506", alphaMap: map, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  material.userData.flat = true; // 影を落とさない
  return material;
}
const contact = dim(MOBILITY_CONTACT17);
/** 升 i の陰りを描く四角の、角の [横, 前後, 絵の u, v]。size は物の幅と長さ (m)。 */
function markCorners(i, [wide, long]) {
  const w = (wide + ROOM) / 2, l = (long + ROOM) / 2, [a, b] = [i % GRID[0], Math.floor(i / GRID[0])];
  return [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => [x * w, z * l, (a + 0.5 + x * 0.496) / GRID[0], (b + 0.5 + z * 0.498) / GRID[1]]);
}
/** 地面に敷く四角。 */
function markShape(i, size, high = 0.025) {
  const g = new THREE.BufferGeometry(), corners = markCorners(i, size);
  g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap(([x, z]) => [x, high, z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(corners.flatMap(() => [0, 1, 0]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap(([, , u, v]) => [u, v]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
const REACH = [32, 130]; // 細かい形・中ほどの形を使う距離 (m)。これより遠くは簡単な形

// 大きさの種類（軽・小型・中型・トラック）ごとの車種と、出てくる割合。[車種, 駐車中, 走行中]
const MIX = [
  [["japanese-kei-car", 0.78, 0.68], ["japanese-kei-truck", 0.22, 0.32]],
  [["hybrid-hatchback-car", 0.8, 0.62], ["compact-cargo-van", 0.2, 0.38]],
  [["minivan", 0.36, 0.3], ["compact-suv", 0.32, 0.26], ["sedan", 0.32, 0.26], ["white-taxi-sedan", 0, 0.18]],
  [["white-box-truck", 1, 1]],
];
const WORK = new Set(["japanese-kei-truck", "compact-cargo-van", "white-box-truck"]); // 仕事の車。白と銀だけにする
/** 大きさの種類 type から車種を選ぶ。dice は 0〜1 の数。 */
function pickCar(fleet, type, dice, moving) {
  const list = MIX[type];
  let rest = dice;
  const [name] = list.find((entry) => (rest -= entry[moving ? 2 : 1]) < 0) ?? list[0];
  return { kind: fleet.index[name], length: fleet.kinds[fleet.index[name]].size[2], work: WORK.has(name), taxi: name === "white-taxi-sedan" };
}

/** 車の並び。clear → add … → done の順に呼ぶ。 */
class Rows {
  /** most は、車種ごとの、近い順の3段階の上限。 */
  constructor(world, { kinds, material }, most) {
    this.marks = kinds.map(({ size }, i) => { // 車の下の地面の陰り
      const mesh = new THREE.InstancedMesh(markShape(i, [size[0], size[2]]), contact, most[0] + most[1]);
      Object.assign(mesh, { count: 0, visible: false, frustumCulled: false });
      world.add(mesh);
      return mesh;
    });
    this.meshes = kinds.map(({ levels }) => levels.map((geometry, level) => {
      const mesh = new THREE.InstancedMesh(geometry, material, most[level]);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most[level] * 3), 3);
      // The camera caches its sun map between moves. Retain contact shadows instead of ghost vehicle silhouettes.
      Object.assign(mesh, { count: 0, visible: false, castShadow: false, receiveShadow: true, frustumCulled: false });
      world.add(mesh);
      return mesh;
    }));
  }
  clear() { for (const mark of this.marks) mark.count = 0; for (const levels of this.meshes) for (const mesh of levels) mesh.count = 0; }
  /** away は、見ている所からの距離 (m)。 */
  add(kind, matrix, color, away) {
    const levels = this.meshes[kind];
    for (let level = away < REACH[0] ? 0 : away < REACH[1] ? 1 : 2; level < 3; level++) { // あふれた分は、1つ粗い形で描く
      const mesh = levels[level];
      if (mesh.count >= mesh.instanceMatrix.count) continue;
      mesh.setMatrixAt(mesh.count, matrix);
      mesh.setColorAt(mesh.count++, color);
      if (level < 2) this.marks[kind].setMatrixAt(this.marks[kind].count++, matrix);
      return;
    }
  }
  done() {
    for (const mark of this.marks) { mark.visible = mark.count > 0; if (mark.visible) mark.instanceMatrix.needsUpdate = true; }
    for (const levels of this.meshes) for (const mesh of levels) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
}
// 道路を走る自動車と、交差点の信号機。
// 左側通行で、前の車との間を空け、赤信号と閉まった踏切の手前で止まる。自分の電車の近くだけを動かす。
const GROUND = 0.09;
const NEAR = 345, FAR = 435; // この距離に入った道に車を置き、離れたら片づける (m)
const MOST = 95; // 同時に走る台数の上限
const SOON = 12; // 踏切の停止位置が道の始まりからこれより近いと、入ってからでは止まりきれない (m)
// 主な道が青・黄・全赤、交わる道が青・黄・全赤の秒数
const CYCLE = [26, 3, 3, 18, 3, 3], WALK = [34, 3, 3, 12, 0, 3];
const PAINTS = ["#e9ebeb", "#e9ebeb", "#d9dcdd", "#17191b", "#17191b", "#8f9598", "#8f9598", "#5b6166", "#27406b", "#8c2a28", "#6d5a48", "#4a6a5c"];

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** 運転台の視野から外れているか。margin は、影や大きさを見込む余裕 (m)。sight が null なら、すべて見える。 */
function unseen(sight, x, z, margin) {
  if (!sight) return false;
  const dx = x - sight.x, dz = z - sight.z, ahead = dx * sight.ux + dz * sight.uz, side = Math.abs(dx * sight.uz - dz * sight.ux);
  return ahead < -margin || side > Math.max(0, ahead) * sight.spread + margin;
}

class Cars {
  /** fleet は、駐車中の車と共通の形と材質（fleet.js）。 */
  constructor(world, { nodes, edges, signals }, crossings, fleet, onRail, terrain, overpasses, ramps) {
    this.ramps = ramps; // 踏切と、その坂の高さ (ramps.js)
    this.terrain = terrain;
    this.overpasses = overpasses;
    this.crossings = crossings;
    this.nodes = nodes.map(([x, z, signal]) => ({ x: x / 10, z: z / 10, signal, out: [], arms: 0, holder: null, big: 0 }));
    this.lanes = [];
    for (const [id, [a, b, kind, width, count, oneway, , ...steps]] of edges.entries()) {
      const pts = [];
      let x = 0, z = 0;
      for (let i = 0; i < steps.length; i += 2) pts.push([(x += steps[i]) / 10, (z += steps[i + 1]) / 10]);
      this.nodes[a].arms++; this.nodes[b].arms++;
      for (const n of [a, b]) this.nodes[n].big = Math.max(this.nodes[n].big, width / 20);
      const w = width / 10, twin = [], [deck = null, fast = 0] = overpasses.edges.get(id) ?? []; // 高架の道の番号と、自動車専用の道の速さ
      for (const back of oneway ? [false] : [false, true]) {
        const line = back ? [...pts].reverse() : pts, at = [0];
        for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
        const length = at.at(-1), half = Math.max(1, Math.round(count / (oneway ? 1 : 2)));
        const lane = {
          from: back ? b : a, to: back ? a : b, kind, half: w / 2, line, at, length, cars: [], oneway,
          offset: oneway ? (kind === 2 && half > 1 ? w / 4 : 0) : kind === 2 ? w / 4 : Math.max(0.95, w / 4), // 進む向きの左へ寄る
          speed: kind === 2 ? 11.5 : w >= 6 ? 8 : 5.5,
          gates: [], // この道が渡る踏切。stop は手前で止まる位置、exit は渡り終える位置
        };
        lane.deck = deck;
        lane.cutId = typeof Cuts18!=='undefined'?Cuts18.trafficWay(edges[id][6]):undefined;
        // 自動車専用の道は、車線ごとに列を分ける。左の車線ほど遅い
        for (const each of fast ? Array.from({ length: count }, (_, k) => ({ ...lane, cars: [], gates: [], fast: true, offset: ((count - 1) / 2 - k) * 3.5, speed: fast * (0.84 + 0.12 * k) })) : [lane]) {
          this.nodes[each.from].out.push(this.lanes.length);
          this.lanes.push(each);
          twin.push(each);
        }
      }
      if (twin.length === 2 && !oneway) { twin[0].twin = twin[1]; twin[1].twin = twin[0]; }
      const mid = pts[pts.length >> 1], from = pts[0], to = pts.at(-1);
      for (const lane of twin) lane.box = [(from[0] + to[0] + mid[0]) / 3, (from[1] + to[1] + mid[1]) / 3, lane.length / 2];
    }
    this.signals = signals.map((q) => q && { x: q[0] / 10, z: q[1] / 10, turn: q[2] / 1000, cross: q[3], name: q[5], heads: q[4].map(([x, z, a, group, w]) => ({ x: x / 10, z: z / 10, a: a / 1000, group, w: w / 10 })) });
    for (const lane of this.lanes) {
      const end = this.nodes[lane.to], start = this.nodes[lane.from], n = lane.line.length, [p, q] = [lane.line[n - 2], lane.line[n - 1]];
      lane.end = Math.atan2(q[0] - p[0], q[1] - p[1]);
      lane.start = Math.atan2(lane.line[1][0] - lane.line[0][0], lane.line[1][1] - lane.line[0][1]);
      if (end.signal >= 0 && end.signal !== start.signal && this.signals[end.signal]) lane.light = { signal: end.signal, group: Math.abs(Math.cos(lane.end - this.signals[end.signal].turn)) > 0.7 ? 0 : 1 };
      // 止まる線：交わる道の幅と横断歩道の分だけ手前
      lane.line_ = Math.max(1, lane.length - (lane.light ? Math.min(lane.length * 0.5, end.big + 5.5) : Math.min(lane.length * 0.4, end.big + 1.5)));
    }
    this.findGates();
    // 行き止まりにしか行けない道には、車を入れない
    for (let again = true; again;) {
      again = false;
      for (const lane of this.lanes) {
        if (lane.dead || this.nodes[lane.to].out.some((id) => this.lanes[id] !== lane.twin && !this.lanes[id].dead)) continue;
        // 地図の端で切れている広い道は、そのまま走り去れるので使ってよい
        if (lane.kind === 2 && !this.nodes[lane.to].out.some((id) => this.lanes[id] !== lane.twin)) { continue; }
        lane.dead = again = true;
      }
    }
    this.cars = [];
    this.live = new Set();
    this.clock = 0;
    this.rng = random(31);

    this.fleet = fleet;
    this.rows = new Rows(world, fleet, [20, 90, MOST]);
    this.dummy = new THREE.Object3D();
    this.dummy.rotation.order = "YXZ"; // 坂では、進む向きに傾ける
  }

  // ---------- 踏切 ----------
  /** 車線ごとに、踏切の手前で止まる位置と渡り終える位置を調べる。 */
  findGates() {
    for (const crossing of this.crossings.list) {
      const { half, middle } = crossing, cos = Math.cos(crossing.angle), sin = Math.sin(crossing.angle);
      for (const lane of this.lanes) {
        if (lane.deck !== null) continue; // 高架の道は踏切を渡らない
        if (Math.hypot(lane.box[0] - crossing.x, lane.box[1] - crossing.z) > lane.length + 40) continue;
        // 線路の中央からの距離。踏切から離れた所は対象にしない
        const depth = (s, reach = 40) => {
          const [x, z] = this.spot(lane, s), dx = x - crossing.x, dz = z - crossing.z;
          return Math.abs(dx * sin + dz * cos) < reach ? Math.abs(dx * cos - dz * sin - middle) : Infinity;
        };
        const STEP = 0.25, count = Math.ceil(lane.length / STEP), at = (i) => Math.min(lane.length, i * STEP);
        let first = 0;
        while (first <= count && depth(at(first), 20) > half - 1) first++;
        if (first > count) continue;
        let last = first;
        while (first > 0 && depth(at(first - 1)) < half + 1.5) first--;
        while (last < count && depth(at(last + 1)) < half + 0.5) last++;
        // 道の途中から線路が始まるときは、足りない分を前後の道へはみ出させる
        const stop = first ? at(first) - 1 : -(half + 2.5 - depth(0)), exit = last < count ? at(last) : lane.length + half + 0.5 - depth(lane.length);
        lane.gates.push({ crossing, stop, exit, lane });
      }
    }
    // 踏切が道の始まりに近いと、その道に入ってからでは止まれない。手前の道で止める
    for (const lane of this.lanes) lane.early = lane.gates.filter((g) => g.stop < SOON);
    for (let round = 0; round < 4; round++) {
      for (const lane of this.lanes) {
        for (const id of this.nodes[lane.to].out) {
          const next = this.lanes[id];
          if (next === lane.twin) continue;
          for (const g of next.early) {
            const stop = lane.length + g.stop;
            if (stop < SOON && !lane.early.some((e) => e.crossing === g.crossing)) lane.early.push({ ...g, stop, exit: lane.length + g.exit });
          }
        }
      }
    }
  }
  /** 渡った先が詰まっていて、踏切の中で止まってしまいそうか。 */
  jammed(gate, car) {
    const { lane } = gate, own = lane.gates.find((g) => g.crossing === gate.crossing), need = own.exit + car.half * 2 + 3;
    const stuck = (c, tail) => c !== car && c.v < 3.5 && tail < need;
    if (lane.cars.some((c) => c.s > own.stop + car.half && stuck(c, c.s - c.half))) return true;
    return need > lane.length && this.nodes[lane.to].out.some((id) => this.lanes[id] !== lane.twin && this.lanes[id].cars.some((c) => stuck(c, lane.length + c.s - c.half)));
  }

  /** 信号 id の、group の向きの色。 */
  state(id, group, pedestrian=false) {
    const { cross } = this.signals[id], plan = cross ? CYCLE : WALK, total = plan.reduce((a, b) => a + b);
    let t = (this.clock + id * 17.3) % total, phase = 0;
    while (t >= plan[phase]) t -= plan[phase++];
    // Tokachi pedestrian heads flash green only in the last four seconds
    // of walk. 3 = both lenses unlit. The car state machine stays unchanged.
    if (pedestrian && phase === (group ? 3 : 0) && plan[phase]-t<=4 &&
        (Math.floor((plan[phase]-t)*4)&1)) return 3;
    if (group === 0) return phase === 0 ? 0 : phase === 1 ? 1 : 2;
    return phase === 3 ? 0 : phase === 4 ? 1 : 2;
  }

  // ---------- 車 ----------
  spawn(id) {
    const lane = this.lanes[id], gap = lane.fast ? 130 : lane.kind === 2 ? 42 : 170;
    if (lane.length < 14 || lane.dead) return;
    for (let s = 8 + this.rng() * gap; s < lane.length - 8; s += gap * (0.45 + this.rng() * 1.1)) {
      if (this.cars.length >= MOST) return;
      this.put(id, s);
    }
  }
  put(id, s) {
    const lane = this.lanes[id];
    if (lane.gates.some((g) => s > g.stop - 6 && s < g.exit + 4)) return; // 踏切の中には出さない
    const type = lane.kind === 2 && this.rng() < 0.2 ? 3 : Math.floor(this.rng() * 3), { kind, length, work, taxi } = pickCar(this.fleet, type, this.rng(), true);
    const car = { lane: id, s, v: lane.speed * 0.6, kind, half: length / 2, pace: 0.85 + this.rng() * 0.3, color: new THREE.Color(PAINTS[Math.floor(this.rng() * (work ? 3 : taxi ? 5 : PAINTS.length))]), next: -1, stuck: 0 };
    this.choose(car);
    lane.cars.push(car);
    this.cars.push(car);
    lane.cars.sort((a, b) => b.s - a.s);
  }
  /** 次に進む道。まっすぐ・広い道ほど選ばれやすい。 */
  choose(car) {
    const lane = this.lanes[car.lane], options = this.nodes[lane.to].out.filter((id) => this.lanes[id] !== lane.twin && !this.lanes[id].dead);
    if (!options.length) { car.next = -1; return; }
    if (lane.fast) return void (car.next = options.find((id) => this.lanes[id].offset === lane.offset) ?? options[0]); // 自動車専用の道の継ぎ目では、車線を変えない
    const weights = options.map((id) => {
      const o = this.lanes[id], turn = Math.cos(o.start - lane.end);
      return Math.max(0.02, (turn + 1.05) ** 3) * (o.kind === 2 ? 4 : lane.kind === 2 ? 0.35 : 1);
    });
    let pick = this.rng() * weights.reduce((a, b) => a + b);
    car.next = options[weights.findIndex((w) => (pick -= w) <= 0)] ?? options[0];
  }
  drop(car) {
    const node = this.nodes[this.lanes[car.lane].to], from = this.nodes[this.lanes[car.lane].from];
    for (const n of [node, from]) if (n.holder === car) n.holder = null;
    const list = this.lanes[car.lane].cars, i = list.indexOf(car);
    if (i >= 0) list.splice(i, 1);
    car.gone = true;
  }

  step(dt) {
    for (const id of this.live) {
      const lane = this.lanes[id], node = this.nodes[lane.to];
      for (let i = 0; i < lane.cars.length; i++) {
        const car = lane.cars[i], nose = car.s + car.half;
        const next = car.next >= 0 ? this.lanes[car.next] : null;
        let room = lane.fast ? 200 : 80; // 前に進める距離
        const ahead = i ? lane.cars[i - 1] : next?.cars.at(-1);
        const force = !i && this.clock < (car.force ?? 0); // 交差点で互いに詰まったときは、間を縫って抜ける
        if (ahead && !force) room = Math.min(room, (i ? ahead.s : lane.length + ahead.s) - ahead.half - nose - 1.8);
        const clearing = lane.gates.some((g) => nose > g.stop + 2 && car.s - car.half < g.exit); // 踏切を渡っている間は、交差点の手前でも止まらずに抜ける
        if (nose < lane.line_ + 0.8 && !clearing) {
          const rest = lane.line_ - nose;
          if (lane.light) {
            const state = this.state(lane.light.signal, lane.light.group);
            if (state === 2 || (state === 1 && rest > (car.v * car.v) / 5)) room = Math.min(room, rest);
          } else if (node.arms > 2 && node.signal < 0) {
            // 信号の無い交差点：1台ずつ。広い道を優先する
            if (!i && rest < 9 && (!node.holder || node.holder.gone || node.holder.stuck > 4) && this.clock > (car.wait ?? 0)) { node.holder = car; car.stuck = 0; }
            if (node.holder !== car && rest < 25 && !force) room = Math.min(room, rest);
          }
          if (next && ahead && !i && !force && ahead.s - ahead.half < car.half * 2 + 3 && ahead.v < 1) room = Math.min(room, rest); // 交差点の中で立ち往生しない
        }
        let shut = false; // 踏切が開くのを待っているか
        for (const [gates, shift] of [[lane.gates, 0], [next?.early ?? [], lane.length]]) {
          for (const gate of gates) {
            const stop = gate.stop + shift;
            if (nose > stop + 2) continue; // もう遮断かんの下にいる
            // 次の道の踏切なら、交差点に入る前に止まる
            const rest = (shift && nose < lane.line_ + 0.8 ? Math.min(stop, lane.line_) : stop) - nose;
            const { light, line_ } = gate.lane; // 渡った直後の信号が赤なら、踏切の手前で待つ
            const red = light && !shift && line_ < gate.exit + car.half * 2 && this.state(light.signal, light.group) !== 0;
            if (gate.crossing.closed || red || (rest < 20 && this.jammed(gate, car))) {
              if (rest > (car.v * car.v) / 14 - 2) room = Math.min(room, rest);
              shut = true;
            } else if (rest < 14) car.creep = Math.min(car.creep ?? 99, Math.max(1.8, rest * 0.5)); // 一時停止に近い速さまで落とす
          }
        }
        const bend = next && lane.length - car.s < 14 ? Math.max(0, Math.cos(next.start - lane.end)) : 1; // 曲がる手前で減速
        const limit = Math.min(lane.speed * car.pace, lane.fast ? 99 : 2.8 + 9 * bend, car.creep ?? 99, Math.sqrt(2 * 2.4 * Math.max(0, room - 0.4)));
        car.creep = undefined;
        car.v = limit > car.v ? Math.min(limit, car.v + 1.7 * dt) : Math.max(limit, car.v - 6 * dt, 0);
        if (room < 0.4) car.v = 0;
        car.s += car.v * dt;
        car.stuck = car.v < 0.3 ? car.stuck + dt : 0;
        const held = (lane.light && this.state(lane.light.signal, lane.light.group) === 2) || shut;
        if (!i && car.stuck > 14 && !held) { car.force = this.clock + 4; car.stuck = 0; }
        if (node.holder === car && car.stuck > 4) { node.holder = null; car.wait = this.clock + 2 + this.rng() * 2; } // 進めないなら、ほかの車に譲る
      }
    }
    for (const car of this.cars) {
      const lane = this.lanes[car.lane];
      if (car.s >= lane.length) {
        const node = this.nodes[lane.to];
        lane.cars.splice(lane.cars.indexOf(car), 1);
        if (car.next < 0 || !this.live.has(car.next)) { if (node.holder === car) node.holder = null; car.gone = true; continue; }
        if (this.nodes[lane.from].holder === car) this.nodes[lane.from].holder = null;
        car.s -= lane.length;
        car.lane = car.next;
        this.lanes[car.lane].cars.push(car);
        this.choose(car);
      }
      const from = this.nodes[this.lanes[car.lane].from];
      if (from.holder === car && car.s > car.half + from.big + 1) from.holder = null;
    }
    this.cars = this.cars.filter((c) => !c.gone);
  }

  /** 車線の上の点。端では隣の道へなめらかにつなぐ。 */
  spot(lane, s) {
    const { at, line } = lane;
    let i = 1;
    while (i < at.length - 1 && at[i] < s) i++;
    const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * lane.offset, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * lane.offset];
  }
  point(car, s) {
    const lane = this.lanes[car.lane], next = car.next >= 0 ? this.lanes[car.next] : null, R = Math.min(7, lane.length * 0.45, next ? next.length * 0.45 : 7);
    if (next && s > lane.length - R) return this.arc(lane, next, R, (s - lane.length + R) / (2 * R));
    if (s < 0) return car.prev ? this.arc(car.prev, lane, Math.min(7, car.prev.length * 0.45, lane.length * 0.45), 0.5 + s / 14) : this.spot(lane, s);
    if (car.prev && s < Math.min(7, car.prev.length * 0.45, lane.length * 0.45)) { const r = Math.min(7, car.prev.length * 0.45, lane.length * 0.45); return this.arc(car.prev, lane, r, 0.5 + s / (2 * r)); }
    return this.spot(lane, s);
  }
  arc(a, b, R, t) {
    if (t < 0) return this.spot(a, a.length - R + t * 2 * R);
    const p = this.spot(a, a.length - R), q = this.spot(b, R), dp = [Math.sin(a.end), Math.cos(a.end)], dq = [Math.sin(b.start), Math.cos(b.start)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.4, u = 1 - t;
    return [0, 1].map((i) => u * u * u * p[i] + 3 * u * u * t * (p[i] + dp[i] * l) + 3 * u * t * t * (q[i] - dq[i] * l) + t * t * t * q[i]);
  }

  /** sight は運転台から見える範囲。その外の車は、動かすだけで描かない。here は見ている所。 */
  update({ x, z }, dt, sight = null, here = { x, z }) {
    this.clock += dt;
    // 近づいた道に車を置き、離れた道を片づける
    if (!this.lookedAt || Math.hypot(this.lookedAt.x - x, this.lookedAt.z - z) > 25) {
      const far = !this.lookedAt || Math.hypot(this.lookedAt.x - x, this.lookedAt.z - z) > 400;
      this.lookedAt = { x, z };
      const fresh = [];
      this.lanes.forEach(({ box: [cx, cz, half] }, id) => {
        const d = Math.hypot(cx - x, cz - z) - half, on = this.live.has(id);
        if (!on && d < NEAR) { this.live.add(id); fresh.push([d, id]); }
        else if (on && d > FAR) {
          this.live.delete(id);
          for (const car of [...this.lanes[id].cars]) this.drop(car);
        }
      });
      this.cars = this.cars.filter((c) => !c.gone);
      fresh.sort((a, b) => (this.lanes[a[1]].kind === 2 ? 0 : 200) + a[0] - ((this.lanes[b[1]].kind === 2 ? 0 : 200) + b[0]));
      for (const [, id] of fresh) this.spawn(id);
      this.goal = Math.min(MOST, [...this.live].reduce((n, id) => n + (this.lanes[id].dead ? 0 : this.lanes[id].length / (this.lanes[id].fast ? 130 : this.lanes[id].kind === 2 ? 44 : 175)), 0));
      if (far) for (let i = 0; i < 8; i++) this.step(0.1); // 置いた直後の不自然な並びをならす
    }
    this.step(Math.min(dt, 0.1));
    // 走り去った分を、離れた所の道に足す
    if ((this.refill = (this.refill ?? 0) - dt) < 0) {
      this.refill = 0.25;
      const follows = (lane) => lane.fast && [...this.live].some((i) => this.lanes[i].fast && this.lanes[i].to === lane.from); // 手前の区間から車が来る道か
      const ids = [...this.live], id = ids[Math.floor(this.rng() * ids.length)], lane = this.lanes[id];
      if (lane && this.cars.length < this.goal && lane.length > 25 && !lane.dead && !follows(lane) && (lane.kind === 2 || this.rng() < 0.2) && Math.hypot(lane.box[0] - x, lane.box[1] - z) > 260) {
        const last = lane.cars.at(-1);
        if (!last || last.s > 22) this.put(id, 7);
      }
      for (const i of ids) { // 自動車専用の道は速く走り去るので、間を空けて足し続ける
        const lane = this.lanes[i], last = lane.cars.at(-1);
        if (lane.fast && !follows(lane) && this.cars.length < MOST && (!last || last.s > 60) && this.rng() < 0.05) this.put(i, 7);
      }
    }
    const { dummy, rows } = this;
    if(typeof Road20!=='undefined')Road20.beginTraffic();
    rows.clear();
    for (const car of this.cars) {
      const lane = this.lanes[car.lane];
      if (car.was !== undefined && car.was !== car.lane) car.prev = this.lanes[car.was];
      car.was = car.lane;
      const f = this.point(car, car.s + car.half * 0.6);
      if (unseen(sight, f[0], f[1], 20)) continue;
      const r = this.point(car, car.s - car.half * 0.6);
      const level = (p) => (lane.deck === null ? null : this.overpasses.height(lane.deck, ...p)) ?? this.ramps.at(...p) ?? this.terrain.at(p[0],p[1],lane.cutId) + GROUND, nose = level(f), tail = level(r);
      dummy.position.set((f[0] + r[0]) / 2, (nose + tail) / 2, (f[1] + r[1]) / 2);
      dummy.rotation.set(-Math.atan2(nose - tail, car.half * 1.2), Math.hypot(f[0] - r[0], f[1] - r[1]) > 0.3 ? Math.atan2(f[0] - r[0], f[1] - r[1]) : lane.start, 0);
      dummy.scale.setScalar(1);
      // Leave the observer's space clear. No impact or player/traffic coupling.
      const distance = Math.hypot(dummy.position.x - here.x, dummy.position.z - here.z);
      if (distance < car.half + 1.2 && Math.abs(dummy.position.y - here.y) < 3) continue;
      if (distance < 15 && typeof Road20!=='undefined' && Road20.obstructs(car,dummy)) continue;
      dummy.updateMatrix();
      if(typeof Road20==='undefined'||car.kind===this.fleet.index['white-taxi-sedan']||
         car.kind===this.fleet.index['white-box-truck']||!Road20.traffic(car,dummy,distance,dt))
        rows.add(car.kind, dummy.matrix, car.color, distance);
    }
    rows.done();
  }
}
return Cars;
})();
// app/people.js and app/site.js
const People = (() => {
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Offline adapter for the homogeneous float attributes of non-indexed person meshes.
function mergeGeometries(parts){
  const out=new THREE.BufferGeometry();
  for(const [name,attr] of Object.entries(parts[0].attributes)){
    const data=new Float32Array(parts.reduce((total,g)=>total+g.attributes[name].array.length,0));
    let offset=0;
    for(const g of parts){
      const a=g.attributes[name].array;
      data.set(a,offset);offset+=a.length;
    }
    out.setAttribute(name,new THREE.BufferAttribute(data,attr.itemSize))
  }
  return out
}
// ホームで電車を待つ人と、駅前・歩道にいる人。数種類の形を使い回し、服の色・背丈・向きを変える。
// 形は x = 左右、y = 上、z = 前。足元が原点。
const GROUND = 0.073; // ホームの高さと、地面の高さ
const SHOWN = 280, NEAR = 45; // 描く距離と、細かい形にする距離 (m)
const MOST = { near: 90, far: 260 }; // 1種類あたりの人数の上限
const AREA=400; // 駅前とする範囲と、駅と一緒に作る範囲（駅の中心から、m）
const SPARSE = 130; // 駅から離れた歩道で、人を置く間隔 (m)
// ---------- 形 ----------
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
  if (skirt) add([[0, 0.5, 0, 0.19, 0.16], [0, 0.7, 0, 0.18, 0.145], [0, 0.88, 0, 0.158, 0.115], [0, 1, 0, 0.13, 0.09]], N, BOTTOMS);
  // 胴。肩の丸みから首元まで
  const coat = hem < 0.8 ? [[0, hem, 0, 0.2, 0.155], [0, 0.8, 0, 0.187, 0.135]] : [[0, hem, 0, 0.183, 0.132]]; // 裾は、太ももが出ない太さにする
  add([...coat, [0, 0.96, 0, 0.164, 0.117], [0, 1.08, 0, 0.146, 0.1], [0, 1.22, 0, 0.162, 0.112], [0, 1.33, 0, 0.176, 0.108], [0, 1.4, -0.005, 0.158, 0.088], [0, 1.445, -0.008, 0.1, 0.068], [0, 1.47, -0.005, 0.062, 0.058]], N, TOPS);
  if (tie) {
    add([[0, 1.16, 0.094, 0.012, 0.014], [0, 1.32, 0.096, 0.036, 0.016], [0, 1.44, 0.056, 0.046, 0.02]], 4, "#eef0f1");
    add([[0, 1.15, 0.1, 0.01, 0.014], [0, 1.3, 0.104, 0.016, 0.016], [0, 1.43, 0.066, 0.01, 0.018]], 4, "#5a2430");
  }
  // 腕。phone なら、両手を胸の前へ上げる
  for (const s of [-1, 1]) {
    const up = phone && (s > 0 || bag !== "case");
    const elbow = up ? [s * 0.225, 1.13, -0.03] : [s * 0.232, 1.12, -0.035], wrist = up ? [s * 0.075, 1.16, 0.205] : [s * 0.236, 0.88, 0.03];
    const tip = up ? [s * 0.03, 1.2, 0.27] : [s * 0.228, 0.79, 0.055];
    add([[s * 0.1, 1.405, -0.005, 0.03, 0.045], [s * 0.165, 1.385, -0.006, 0.04, 0.056], [s * 0.202, 1.33, -0.01, 0.046, 0.056], [s * 0.218, 1.23, -0.02, 0.046, 0.052], [...elbow, 0.044, 0.048], [...elbow.map((v, i) => (v + wrist[i]) / 2), 0.04, 0.042], [...wrist, 0.032, 0.036]], n, TOPS);
    add([[...wrist, 0.024, 0.028], [...wrist.map((v, i) => (v + tip[i]) / 2), 0.03, 0.04], [...tip, 0.016, 0.022]], fine ? 6 : 3, SKIN);
  }
  if (phone) parts.push(box(0.075, 0.15, 0.012, 0, 1.235, 0.275, "#14171a", -0.6));
  // 頭。スマートフォンを見ている人は、うつむく
  const head = [], onHead = (path, sides, tint) => head.push(tube(path, sides, tint));
  onHead([[0, 1.44, -0.01, 0.052, 0.054], [0, 1.5, 0, 0.05, 0.054], [0, 1.512, 0.02, 0.05, 0.062], [0, 1.55, 0.02, 0.069, 0.086], [0, 1.6, 0.012, 0.077, 0.094], [0, 1.65, 0.004, 0.074, 0.09], [0, 1.695, 0, 0.05, 0.06]], N, SKIN);
  const back = { short: [[0, 1.53, -0.045, 0.055, 0.045]], bob: [[0, 1.46, -0.035, 0.07, 0.055], [0, 1.5, -0.034, 0.092, 0.07]], long: [[0, 1.28, -0.105, 0.05, 0.02], [0, 1.38, -0.1, 0.09, 0.036], [0, 1.48, -0.06, 0.092, 0.056]] }[hair];
  onHead([...back, [0, 1.57, -0.034, 0.085, 0.076], [0, 1.62, -0.014, 0.088, 0.096], [0, 1.67, -0.004, 0.081, 0.1], [0, 1.71, 0, 0.056, 0.07], [0, 1.728, 0, 0.018, 0.022]], N, dark);
  if (fine) onHead([[0, 1.553, 0.1, 0.01, 0.008], [0, 1.567, 0.108, 0.012, 0.012], [0, 1.6, 0.1, 0.007, 0.007]], 4, SKIN); // 鼻
  if (phone) for (const g of head) g.translate(0, -1.46, 0).rotateX(0.38).translate(0, 1.46, 0.01);
  parts.push(...head);

  if (bag === "case") {
    parts.push(box(0.08, 0.27, 0.38, -0.235, 0.58, 0.055, "#2b2320"));
    if (fine) parts.push(box(0.025, 0.07, 0.13, -0.235, 0.745, 0.055, "#1d1816"));
  }
  if (bag === "tote") {
    parts.push(box(0.1, 0.27, 0.34, 0.285, 0.88, -0.02, "#8a6a4c"));
    if (fine) add([[0.27, 1, -0.14, 0.01, 0.01], [0.205, 1.41, -0.05, 0.012, 0.012], [0.27, 1, 0.1, 0.01, 0.01]], 4, "#6d523a");
  }
  if (bag === "back") {
    add([[0, 0.98, -0.155, 0.1, 0.04], [0, 1.01, -0.175, 0.135, 0.075], [0, 1.18, -0.185, 0.14, 0.085], [0, 1.35, -0.165, 0.12, 0.065], [0, 1.4, -0.14, 0.06, 0.03]], N, "#2a3036");
    if (fine) for (const s of [-1, 1]) add([[s * 0.1, 1.38, -0.12, 0.02, 0.012], [s * 0.105, 1.44, -0.01, 0.02, 0.012], [s * 0.11, 1.33, 0.103, 0.02, 0.012], [s * 0.125, 1.12, 0.09, 0.02, 0.012]], 4, "#2a3036");
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}
const KINDS = [
  { legs: "trousers", hem: 0.8, hair: "short", bag: "case", tie: true }, // 背広
  { legs: "trousers", hem: 0.86, hair: "short", bag: "back", phone: true, shoes: "#d9dad6" },
  { legs: "skirt", hem: 0.94, hair: "long", bag: "tote", dark: "#2f211a" },
  { legs: "trousers", hem: 0.6, hair: "bob", phone: true }, // 長い上着
  { legs: "trousers", hem: 0.84, hair: "short", dark: "#6f6c68" }, // 年配の人
  { legs: "trousers", hem: 0.84, hair: "long", bag: "tote", phone: true, dark: "#45301f", shoes: "#c9c4ba" },
];
const SUITS = ["#1b2130", "#23262b", "#3a3d42", "#2b2f3d"], JACKETS = ["#23272e", "#5b6b7c", "#dad7cf", "#7d8a6c", "#8f3f3a", "#c8b698", "#3f5f88", "#ececea", "#b07a86", "#4b4f4a", "#d1a84a"], PANTS = ["#22252b", "#2d3a55", "#4a5a78", "#6b665d", "#a39a88", "#38393b"];

/** 人ごとの上着とズボンの色を、頂点の色に掛ける。 */
function cloth() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float part;\nattribute vec3 upper, lower;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvColor *= part < 0.5 ? vec3(1.0) : part < 1.5 ? upper : lower;");
  };
  material.customProgramCacheKey = () => "cloth";
  return material;
}

class People {
  constructor(world, site) {
    Object.assign(this, { site, lists: new Map(), last: null });
    const material = cloth();
    this.materials = [material];
    this.meshes = KINDS.map((kind) => ["near", "far"].map((level) => {
      const geometry = person(kind, level === "near"), most = MOST[level], mesh = new THREE.InstancedMesh(geometry, material, most);
      for (const name of ["upper", "lower"]) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3));
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // まわりの人だけを入れてある
      world.add(mesh);
      return mesh;
    }));
    this.dummy = new THREE.Object3D();
    this.lists.set("street", this.#street());
    const rng = seeded(911), queue = [];
    for (const [x,y,z,angle] of site.waiting) queue.push(this.#one(rng,x,y,z,angle + rng()*.4-.2));
    this.lists.set("waiting",queue);
  }

  /** 1人。yaw は向き。色と形は rng で決まる。 */
  #one(rng, x, y, z, yaw) {
    const kind = Math.floor(rng() * KINDS.length), pick = (list) => new THREE.Color(list[Math.floor(rng() * list.length)]).multiplyScalar(0.85 + rng() * 0.3);
    const suit = KINDS[kind].tie ? pick(SUITS) : null;
    return { x, y, z, yaw, kind, size: 0.93 + rng() * 0.13 - (KINDS[kind].hair === "short" ? 0 : 0.05), upper: suit ?? pick(JACKETS), lower: suit ?? pick(PANTS) };
  }
  /** 道 road に沿って、およそ every (m) おきに人を置く。 */
  #walkers(rng, road, every, out, allowed) {
    const { kind, half, pts } = road, { site } = this;
    let next = every * rng();
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; next < l; next += every * (0.4 + rng() * 1.2)) {
        const side = rng() < 0.5 ? -1 : 1, off = side * (kind === 2 ? half + 0.8 + rng() * 1.1 : kind === 1 ? half + 0.4 : rng() * Math.max(0, half - 0.4));
        const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, x = p[0] + ux * next + uz * off, z = p[1] + uz * next - ux * off, way = Math.atan2(ux, uz);
        const turn = rng() < 0.5 ? 0 : Math.PI, two = rng() < 0.3;
        for (const [along, yaw] of two ? [[-0.42, way + (rng() - 0.5) * 0.6], [0.42, way + Math.PI + (rng() - 0.5) * 0.6]] : [[0, way + turn + (rng() - 0.5) * 0.8]]) { // 向き合って話す2人か、1人
          const px = x + ux * along, pz = z + uz * along, one = this.#one(rng, px, 0, pz, yaw);
          if (!allowed(px, pz) || !site.free(px, pz, { road: 0.35, wall: 0.45, fence: 0.58, line: 1 })) continue;
          if(typeof Cuts18!=='undefined'&&Cuts18.footway(px,pz))continue;
          one.y = site.terrain.at(px, pz) + GROUND;
          out.push(one);
        }
      }
      next -= l;
    }
  }

  /** 駅から離れた、大きな道の歩道。沿線から見える所だけに置く。 */
  #street() {
    const { site } = this, out = [], { stations } = site.lines, centers = stations.map((t) => site.route.at(t.middle));
    site.roads.forEach((road, i) => {
      if (road.kind !== 2) return;
      this.#walkers(seeded(7000 + i), road, SPARSE, out, (x, z) => site.beside(x, z) && centers.every((c) => Math.hypot(c.x - x, c.z - z) > AREA));
    });
    return out;
  }

  update({ x, z }) {
    if (this.last && Math.hypot(this.last.x - x, this.last.z - z) < 10) return;
    this.last = { x, z };
    const count = this.meshes.map(() => [0, 0]), { dummy } = this;
    for (const list of this.lists.values()) for (const p of list) {
      const away = Math.hypot(p.x - x, p.z - z);
      if (away > SHOWN) continue;
      const level = away < NEAR ? 0 : 1, mesh = this.meshes[p.kind][level], i = count[p.kind][level];
      if (i >= mesh.instanceMatrix.count) continue;
      count[p.kind][level]++;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.y = p.yaw;
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      p.upper.toArray(mesh.geometry.attributes.upper.array, i * 3);
      p.lower.toArray(mesh.geometry.attributes.lower.array, i * 3);
    }
    this.meshes.forEach((pair, kind) => pair.forEach((mesh, level) => {
      mesh.count = count[kind][level];
      mesh.visible = mesh.count > 0;
      for (const a of [mesh.instanceMatrix, mesh.geometry.attributes.upper, mesh.geometry.attributes.lower]) a.needsUpdate = true;
    }));
  }
}
return People;
})();

// TOKACHI adapter. Visual batches have roofs, lamps and plants mixed with walls.
// Supply Solid with only the structural surfaces. The proxy world never renders.
const obstacles=new THREE.Group(), proxyMaterial=new THREE.MeshBasicMaterial();
let centre=null, waterBounds, nearbyWater=[];
function projectWalls(x,z) {
  if(centre&&Math.hypot(x-centre.x,z-centre.z)<28)return;
  centre={x,z};
  const p=[];
  function wall(a,b,h){
    const A=ground(...a),B=ground(...b);
    p.push(a[0],A-.4,a[1],b[0],B-.4,b[1],b[0],B+h,b[1],
           a[0],A-.4,a[1],b[0],B+h,b[1],a[0],A+h,a[1]);
  }
  function ring(points,h){
    for(let i=0,j=points.length-1;i<points.length;j=i++)wall(points[j],points[i],h);
  }
  for(const [cx,cz,w,d,code,f,i] of activeForAO12(x,z,260)){
    if(i===98202||i===52670||code>=3111||f.length<6)continue;
    if(Math.abs(cx-x)>80+w*.5||Math.abs(cz-z)>80+d*.5)continue;
    ring(unpack(f),USE[i]?.[2]||3.3*(USE[i]?.[1]||1));
  }
  // Retain the custom Frespo footprints where ordinary building generation is suppressed.
  if(z>2900&&z<3900)for(const [cx,cz,w,d,h,a] of malls){
    if(Math.hypot(cx-x,cz-z)>90+Math.hypot(w,d)/2)continue;
    const F=local(null,cx,cz,a);
    ring([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>F.point(u*w/2,v*d/2)),h);
  }
  if(typeof StationWalk18R!=='undefined')StationWalk18R.walls(p,x,z);
  if(typeof Cuts18!=='undefined')Cuts18.walls(p,x,z);
  if(typeof Seiryu18!=='undefined')Seiryu18.walls(p,x,z);
  for(const item of [...obstacles.children]){obstacles.remove(item);item.geometry.dispose()}
  if(p.length){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    obstacles.add(new THREE.Mesh(geometry,proxyMaterial));
  }
  waterBounds??=GSI.water.map(f=>[...bounds(f),f]);
  nearbyWater=waterBounds.filter(([a,b,w,d])=>Math.abs(x-a)<w/2+80&&Math.abs(z-b)<d/2+80)
    .map(([a,b,w,d,f])=>unpack(f));
}
function wet(x,z,y){
  if(!nearbyWater.length||!nearbyWater.some(q=>inside(x,z,q)))return false;
  // Never block the bridge deck, a mapped crossing or escape after a drag onto the water.
  return bridges15.elevation(x,z)===undefined&&y<ground(x,z)+.65&&!overRoad(x,z,.2)
      &&!nearbyWater.some(q=>inside(S.x,S.z,q));
}
function surface(x,z){return roadElevation(x,z)+(window.stationRamp12?.(x,z)||0)}
let actor,offset=0,previous;
function activeWalker(){
  if(!actor)actor=new Walker(obstacles,keys,surface,wet,Hall16.turnstiles);
  return actor;
}
function key(code,down) { return activeWalker().key(code,down) }
function stop(){
  if(actor)actor.velocity.set(0,0,0);
  previous=null;offset=0;S.v=0;
}
function current(){
  return previous&&previous.x===S.x&&previous.z===S.z&&previous.cab===S.cab&&previous.h===S.h
    &&!S.air&&!S.drive&&!Hall16.active;
}
function eyeOffset(){return current()?offset:0}
function move(dt){
  const w=activeWalker();
  const input=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k));
  const nearStation=!S.cab&&S.z>120&&S.z<337&&Math.abs(S.x-174)<154&&typeof StationWalk18R!=='undefined';
  const riding=nearStation&&current()&&w.escalators.under(w.at);
  const settling=nearStation&&current()&&Math.abs(w.at.y-w.shown)>.001;
  if(!input&&!S.v&&!riding&&!settling&&(!current()||w.grounded&&Math.abs(offset)<.001))return false;
  if(typeof Seiryu18!=='undefined')Seiryu18.follow(S.x,S.z);
  const yaw=Math.PI/2-S.yaw;
  projectWalls(S.x,S.z);
  if(!current()||previous.v!==S.v){
    const floor=nearStation?Math.max(0,S.h-1.61):0;
    w.place(S.x,surface(S.x,S.z)+floor,S.z,yaw);
    w.riding=S.cab;
    w.pace=S.v;
    w.velocity.set(Math.sin(yaw)*S.v,0,Math.cos(yaw)*S.v);
  }else w.yaw=w.face=yaw;
  const seconds=Math.max(0,Math.min(dt,.12)),startX=S.x,startZ=S.z;
  w.update(seconds,performance.now());
  S.x=Math.max(-6900,Math.min(5350,w.at.x));S.z=Math.max(-3600,Math.min(22500,w.at.z));
  w.at.x=S.x;w.at.z=S.z;
  S.yaw=Math.PI/2-(S.cab?w.face:w.yaw);
  // Use actual travel for the walking speedometer even while pushing against a wall.
  if(!S.cab&&seconds>0){
    const vx=(S.x-startX)/seconds,vz=(S.z-startZ)/seconds;
    if(Math.hypot(vx,vz)<Math.hypot(w.velocity.x,w.velocity.z)){
      w.velocity.x=vx;w.velocity.z=vz;
    }
  }
  S.v=S.cab?w.pace:Math.hypot(w.velocity.x,w.velocity.z);
  if(Math.abs(S.v)<.012&&!input){S.v=w.pace=0;w.velocity.x=w.velocity.z=0}
  offset=w.shown-surface(S.x,S.z);
  // Preserve the actual selected storey through a mouse pan, a stop and a
  // return from the gate demonstration. Leave the city camera alone elsewhere.
  if(nearStation&&(offset>.82||StationWalk18R.inside(S.x,S.z))){
    S.h=1.61+offset;offset=0;
  }
  previous={x:S.x,z:S.z,h:S.h,cab:S.cab,v:S.v};
  return true;
}

// Convert the live Tokachi roads into Nambu's decimetre delta-encoded topology.
// Endpoints, shared nodes and traffic lights split a way. Preserve one-way tags.
// Coverage is the built urban area. The airport tour does not simulate road traffic.
function network(){
  const nodes=[],edges=[],lights=[],nodeIds=new Map(),roads=[],touches=new Map();
  const ways=OSM.roads.filter(r=>r[1]>=3&&r[7].length>=4&&r[7][1]<53000);
  const id=(x,z)=>x*1000000+z;
  const lightsAt=new Map();
  // Keep the several nodes of a divided intersection on the same simulated clock.
  for(let i=0;i<OSM.signals.length;i+=2){
    const x=OSM.signals[i],z=OSM.signals[i+1];
    let j=lights.findIndex(([a,b])=>(a-x)**2+(b-z)**2<260**2);
    if(j<0)j=lights.push([x,z,1571,true,[]])-1;
    lightsAt.set(id(x,z),j);
  }
  for(const r of ways){
    const f=r[7];
    for(let i=0;i<f.length;i+=2){
      const k=id(f[i],f[i+1]);
      touches.set(k,1+(touches.get(k)||0));
    }
  }
  function node(x,z){
    const k=id(x,z);
    if(!nodeIds.has(k)){
      nodeIds.set(k,nodes.length);
      // Horizontal priority axis agrees with junction13's road orientation.
      nodes.push([x,z,lightsAt.get(k)??-1]);
    }
    return nodeIds.get(k);
  }
  for(const [way,rank,width,lanes,oneway,bridge,,f] of ways){
    if(!bridge)roads.push({kind:2,half:width/2,pts:unpack(f)});
    let start=node(f[0],f[1]),steps=[f[0],f[1]],length=0;
    for(let i=2;i<f.length;i+=2){
      const x=f[i],z=f[i+1],dx=x-f[i-2],dz=z-f[i-1];
      if(!dx&&!dz)continue;
      steps.push(dx,dz);length+=Math.hypot(dx,dz);
      const k=id(x,z);
      if(i+2<f.length&&touches.get(k)<2&&!lightsAt.has(k)&&length<2100)continue;
      const end=node(x,z);
      if(end!==start)edges.push([start,end,2,Math.round(width*10),lanes,!!oneway,way,...steps]);
      start=end;steps=[x,z];length=0;
    }
  }
  // At Tokachi level crossings ang is the road angle. The railway is normal to it.
  const list=INFRA.cross.map(([x,z,ang,w,l])=>({x,z,angle:-ang,half:l,middle:0,closed:false}));
  return {nodes,edges,signals:lights,roads,list,lightsAt};
}
function streetSite(roads){
  const F=local(null,149.01,188.42,.553889),waiting=[];
  for(const v of [10.1,24.3])for(const [u,side] of [[10,1],[33,-1],[62,1],[75,-1],[90,1],[93,-1],[96,1]]){
    const [x,z]=F.point(u,v+side*2.15);
    waiting.push([x,ground(x,z)+9.41,z,-.553889+(side<0?Math.PI:0)]);
  }
  const free=(x,z)=>{
    if(overRoad(x,z,.35)||blocksTrack(x,z,1.8,1.2))return false;
    for(const [a,b,w,d,code,f] of activeForAO12(x,z,65)){
      if(Math.abs(x-a)<w/2+.45&&Math.abs(z-b)<d/2+.45&&inside(x,z,unpack(f)))return false;
    }
    return true;
  };
  return {roads,waiting,terrain:{at:ground},lines:{stations:[]},free,
    beside(x,z){return z>-1550&&z<4250&&x>-6200&&x<4870&&!skip(x,z,.5,.5)}};
}
const moving=new THREE.Group();
let cars,people,elapsed=0,lightsAt,heads=0;
function readLamp(head){
  if(head.signal===undefined){
    // The road builder now passes the exact mapped node. Retain proximity
    // lookup only at bespoke bridge approaches without a supplied node.
    const direct=lightsAt.get(Math.round(head.a*10)*1000000+Math.round(head.b*10));
    let d=Infinity,nearest=direct;
    if(direct===undefined)for(let i=0;i<OSM.signals.length;i+=2){
      const x=OSM.signals[i],z=OSM.signals[i+1];
      const r=(x-head.a*10)**2+(z-head.b*10)**2;
      if(r<d){nearest=lightsAt.get(x*1000000+z);d=r}
    }
    head.signal=nearest;
  }
  const colors=head.colors??=[0,0];
  colors[0]=cars.state(head.signal,head.axis);
  colors[1]=cars.state(head.signal,1-head.axis,true);
  return colors;
}
function populate(){
  if(!cars){
    const net=network();
    lightsAt=net.lightsAt;
    moving.name='Tokachi – Nambu traffic';
    world.add(moving);
    cars=new Cars(moving,net,net,fleet13,null,{at:roadElevation},{edges:new Map()},{at:()=>null});
    people=new People(moving,streetSite(net.roads));
  }
  // Keep authored guide poses, automatic tour and the airport drive deterministic.
  moving.visible=!S.drive&&!Hall16.active&&(!S.air||S.h<300)&&S.z<5300;
  if(moving.visible){
    const [x,z]=focus();
    cars.update({x,z},elapsed,null,camera.position);
    people.update({x,z});
  }else if(S.drive)cars.clock+=elapsed;
  heads=junction13.display(world,readLamp);
  elapsed=0;
}
function tick(dt){
  if(S.air||S.drive||Hall16.active)previous=null;
  if(!cars||S.air||(S.drive?!S.run:!moving.visible))return;
  elapsed+=Math.max(0,dt);
  if(!S.drive&&elapsed>=(low?1/15:1/30)&&(cars.live.size||heads))dirty=true;
}
function stats(){
  return {cars:cars?.cars.length||0,live:cars?.live.size||0,lanes:cars?.lanes.length||0,
    clock:cars?.clock||0,visible:moving.visible,heads,
    vehicles:cars?.rows.meshes.flat().reduce((sum,m)=>sum+m.count,0)||0,
    people:people?.meshes.flat().reduce((sum,m)=>sum+m.count,0)||0,
    triangles:(actor?.solid.grid?.tris.length||0)/9};
}
// Test a dismount with the same wall field and body as the Nambu walker.
function canStand(x,y,z){
  projectWalls(x,z);
  const w=activeWalker();
  w.solid.build(x,z);
  return w.fits(x,y,z);
}
function steering(){return current()?actor:null}
return {key,stop,move,eyeOffset,populate,tick,stats,canStand,steering};
})();
