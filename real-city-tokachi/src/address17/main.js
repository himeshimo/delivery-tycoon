// 川崎 0.3.1 city/app/places.js ＝ Himeyama/nambu-simulator f55cace4 app/places.js
// 作者許可範囲で直接使用。出典・変更・対象範囲は address17/README.md 参照。
const Address17 = (() => {
// 地図の上の点が、どの町にあるか。データは scripts/build_places.py で作る。
class Places {
  constructor({ cell, x, z, nx, names, rows }) {
    Object.assign(this, { cell, x, z, nx, names });
    const length = rows.reduce((n, v, i) => (i % 2 ? n + v : n), 0);
    this.grid = new Uint16Array(length);
    for (let i = 0, at = 0; i < rows.length; i += 2) this.grid.fill(rows[i], at, (at += rows[i + 1]));
  }
  /** (x, z) の町の名前（川崎市多摩区登戸 など）。範囲の外なら空。 */
  at(x, z) {
    const i = Math.floor((x - this.x) / this.cell), k = Math.floor((z - this.z) / this.cell);
    return i < 0 || k < 0 || i >= this.nx ? "" : this.names[this.grid[k * this.nx + i] ?? 0];
  }
}

  // 十勝側。境界を含まない格子だけ即決し、境界候補では元の全リングを調べる。
  const places = new Places(AddressAreas17);
  const outside = "住所データ外";
  function contains(rings, x, z) {
    let inside = false;
    for (const p of rings) {
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i-2], az = p[i-1], bx = p[i], bz = p[i+1];
        if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) &&
            z >= Math.min(az, bz) && z <= Math.max(az, bz) &&
            Math.abs((x-ax)*(bz-az) - (z-az)*(bx-ax)) < 1e-6) return 2;
        if ((az > z) !== (bz > z) && x < ax + (z-az)*(bx-ax)/(bz-az)) inside = !inside;
      }
    }
    return inside ? 1 : 0;
  }

  function lookup(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return outside;
    const hit = places.at(x, z);
    if (!Array.isArray(hit)) return hit || outside;
    let found = "", city = "", boundary = false;
    for (const id of hit) {
      const [name, rings] = AddressAreas17.polygons[id];
      const inside = contains(rings, x * 100, z * 100);
      if (inside === 0) continue;
      const municipality = name.split(" ", 1)[0];
      if (city && city !== municipality) return "市町村境界付近";
      if (inside === 2 || (found && name !== found)) boundary = true;
      found = name;
      city = municipality;
    }
    return boundary ? city + "（町字境界付近）" : found || outside;
  }
  return Object.freeze({lookup});
})();
