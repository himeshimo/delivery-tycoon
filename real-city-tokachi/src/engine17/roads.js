// Himeyama/nambu-simulator @ f55cace443171e3b6fa390d719c99397c9f08187 / app/ground.js
// Nambu lane geometry -> per-cell Tokachi surface atlas. Keep the ramp
// elevations and junction paint used by the surveyed bridge/station meshes.
const pave17 = (() => {
const GROUND = 0;
const CORNER = 7;
function round(points, reach = CORNER) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, v, c] = [points[i - 1], points[i], points[i + 1]];
    const l1 = Math.hypot(a[0] - v[0], a[1] - v[1]), l2 = Math.hypot(c[0] - v[0], c[1] - v[1]);
    if (l1 < 1e-6 || l2 < 1e-6) { out.push(v); continue; }
    const u1 = [(a[0] - v[0]) / l1, (a[1] - v[1]) / l1], u2 = [(c[0] - v[0]) / l2, (c[1] - v[1]) / l2];
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    const d = Math.min(reach, l1 * 0.45, l2 * 0.45);
    if (turn < 0.1 || d < 0.3) { out.push(v); continue; } // ほぼ直線
    const from = [v[0] + u1[0] * d, v[1] + u1[1] * d], to = [v[0] + u2[0] * d, v[1] + u2[1] * d], n = Math.max(2, Math.ceil(turn / 0.2));
    for (let k = 0; k <= n; k++) {
      const t = k / n, s = 1 - t;
      out.push([s * s * from[0] + 2 * s * t * v[0] + t * t * to[0], s * s * from[1] + 2 * s * t * v[1] + t * t * to[1]]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

const BLOCK = 1200; // 道路をまとめて描く区画の大きさ (m)。見えない区画は描かずに済む
/** 帯状の面を集めて、区画ごとに1つのメッシュにする。 */
class Ribbons {
  blocks = new Map();
  constructor(terrain, size = BLOCK) { Object.assign(this, { terrain, size }); }

  /** heights は、橋のように地面から離れる道の、点ごとの標高。 */
  add(corners, width, road, trim = [0, 0], heights = null) {
    if (!heights) corners = round(corners);
    const points = [[...corners[0], heights?.[0]]]; // 地形に沿うように、格子と同じ間隔に区切る
    for (let i = 1; i < corners.length; i++) {
      const [p, q] = [corners[i - 1], corners[i]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / this.terrain.cell));
      for (let k = 1; k <= n; k++) points.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, heights && heights[i - 1] + ((heights[i] - heights[i - 1]) * k) / n]);
    }
    const key = `${Math.floor(points[0][0] / this.size)},${Math.floor(points[0][1] / this.size)}`;
    if (!this.blocks.has(key)) this.blocks.set(key, { position: [], normal: [], along: [], road: [], ends: [], index: [] });
    const block = this.blocks.get(key), base = block.position.length / 3, last = points.length - 1;
    const distance = [0];
    for (let i = 1; i <= last; i++) distance.push(distance[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    points.forEach(([x, z, y], i) => {
      const a = points[Math.max(0, i - 1)], b = points[i], c = points[Math.min(last, i + 1)];
      const d1 = i ? Math.atan2(b[0] - a[0], b[1] - a[1]) : Math.atan2(c[0] - b[0], c[1] - b[1]);
      const d2 = i < last ? Math.atan2(c[0] - b[0], c[1] - b[1]) : d1;
      const bend = Math.atan2(Math.sin(d2 - d1), Math.cos(d2 - d1)) / 2;
      const reach = width / 2 / Math.max(0.5, Math.cos(bend)), angle = d1 + bend;
      for (const side of [1, -1]) {
        const px = x + Math.cos(angle) * reach * side, pz = z - Math.sin(angle) * reach * side;
        block.position.push(px, heights ? y : GROUND + this.terrain.at(px, pz), pz);
        block.normal.push(...(heights ? [0, 1, 0] : this.terrain.normal(px, pz)));
        block.along.push((width / 2) * side, distance[i]);
        block.road.push(...road);
        block.ends.push(distance[last], ...trim);
      }
      if (i) {
        const n = base + i * 2;
        block.index.push(n - 2, n - 1, n, n, n - 1, n + 1);
      }
    });
  }

}
const terrain = { cell:6, at: (x,z)=>ground(x,z), normal:()=>[0,1,0] };
function strip(g,x,z,X,Z,w,y,c,tex=-1) {
  const d=Math.hypot(X-x,Z-z);
  if(d<.005)return;
  if(g.offset){g.line(x,z,X,Z,w,y,c,tex);return}
  const parts=Math.ceil(w/7.1), width=w/parts;
  const ribbons=new Ribbons(terrain);
  for(let i=0;i<parts;i++){
    const s=((i+.5)*width-w/2)/d, dx=(z-Z)*s, dz=(X-x)*s;
    ribbons.add([[x+dx,z+dz],[X+dx,Z+dz]],width,[width/2,1,0,0]);
  }
  for(const {position:p,along,index} of ribbons.blocks.values()){
    const at=i=>[p[3*i],y,p[3*i+2],p[3*i+1]];
    for(let i=0;i<index.length;i+=6){
      const a=index[i],b=index[i+2],u=(along[b*2+1]-along[a*2+1])/6;
      g.face([at(a+1),at(b+1),at(b),at(a)],c,tex,u,tex>=17?1:width/6,true)
    }
  }
}
return strip;
})();
