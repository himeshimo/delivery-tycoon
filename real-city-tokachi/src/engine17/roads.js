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
function strip(g,x,z,X,Z,w,y,c,tex=-1,source,verge=false) {
  const owners=source&&masks.get(source);
  const d=Math.hypot(X-x,Z-z);
  if(d<.005)return;
  if(g.offset){g.line(x,z,X,Z,w,y,c,tex);return}
  const parts=Math.ceil(w/7.1), width=w/parts;
  const onRamp=typeof Levees18!=='undefined'&&Levees18.accessNear?.(x,z,X,Z);
  const ribbons=new Ribbons(onRamp?{...terrain,cell:1.2}:terrain);
  for(let i=0;i<parts;i++){
    const s=((i+.5)*width-w/2)/d, dx=(z-Z)*s, dz=(X-x)*s;
    ribbons.add([[x+dx,z+dz],[X+dx,Z+dz]],width,[width/2,1,0,0]);
  }
  for(const {position:p,along,index} of ribbons.blocks.values()){
    const at=i=>[p[3*i],y,p[3*i+2],p[3*i+1]];
    for(let i=0;i<index.length;i+=6){
      const a=index[i],b=index[i+2],u=(along[b*2+1]-along[a*2+1])/6;
      const quad=[at(a+1),at(b+1),at(b),at(a)];
      // A split carriageway still has one set of wheel tracks, not n per strip.
      const dv=tex>=17?1/parts:width/6;
      const projected=tex>=17&&parts>1;
      const start=projected?Math.max(0,Math.min(1-dv,.5+((quad[0][0]-x)*(Z-z)-(quad[0][2]-z)*(X-x))/(d*w))):0;
      if(owners&&covered(g,quad,owners,c,verge,tex,u,dv,start))continue;
      if(projected)for(let j=0;j<4;j++){
       quad[j][4]=j===1||j===2?u:0;quad[j][5]=start+(j>1?dv:0);
      }
      g.face(quad,c,tex,u,dv,true,projected)
    }
  }
}
// Keep the Nambu strip generator as the default owner. Explicit intersection
// triangulations take ownership of entire source edges, never a second skin.
strip.replaced=(r,a,b)=>typeof Pavement18R!=='undefined'&&Pavement18R.suppress(r,a,b);
// Tokachi extension. A ground intersection has exactly one owner at any
// plan coordinate. Rank, width and way ID determine ownership once, before
// chunking or changing LOD. Mixed-level nodes stay with the civil models.
const masks=new WeakMap(),trims=new WeakMap();
strip.trim=p=>trims.get(p);
const stats={nodes:0,legs:0};
function registerJunctions(){
 const excluded=new Set(INFRA.rows.map(row=>row[0])),nodes=new Map();
 for(const {r:pieces} of cells.values())for(const seg of pieces){
  const [a,b,r]=seg;if(r[1]<2)continue;
  for(const p of [a,b]){
   const k=pk(...p);
   if(!(degree.get(k)>=3)||p[1]>4500)continue;
   if(!nodes.has(k))nodes.set(k,[]);
   nodes.get(k).push(seg)
  }
 }
 for(const [node,legs] of nodes){
  if(legs.length<2||legs.some(([a,b,r])=>r[5]||excluded.has(r[0])||strip.replaced(r,a,b)||
    Joints18.hub(...a,65)||Joints18.hub(...b,65)||Cuts18.replace(a,b,r)||dst(a,b)<.15))continue;
  legs.sort((a,b)=>b[2][1]-a[2][1]||b[2][2]-a[2][2]||a[2][0]-b[2][0]||pk(...a[0])-pk(...b[0]));
  stats.nodes++;
  const owners=[];
  for(const [a,b,r] of legs){
   const d=dst(a,b),u=(b[0]-a[0])/d,v=(b[1]-a[1])/d;
   if(owners.length){
    if(!masks.has(a))masks.set(a,[]);
    masks.get(a).push(...owners);stats.legs++
   }
   // Clear both kerbs in an oblique junction. Limit the setback at shallow forks.
   let inset=0;
   for(const [p,q,other] of legs){
    if(a===p)continue;
    const D=dst(p,q),i=(q[0]-p[0])/D,j=(q[1]-p[1])/D,sine=abs(i*v-j*u);
    if(sine>.34)inset=Math.max(inset,Math.min(15,(other[2]/2+.32+(r[2]/2+.25)*abs(i*u+j*v))/sine))
   }
   const ends=trims.get(a)||[0,0];
   ends[pk(...a)===node?0:1]=inset;trims.set(a,ends);
   owners.push({x:a[0],z:a[1],u,v,d,w:r[2]/2,margin:r[1]>=3&&a[1]<=5650?2.4:.525})
  }
 }
}
// Partition only intersecting quads against a finite road rectangle. Points
// stay on the original terrain interpolation and retain the existing datum.
function splitMask(poly,m,out,w){
 let cur=poly;
 const {x,z,u,v,d}=m;
 for(const [dx,dz,limit] of [[u,v,.12],[-u,-v,d+.12],[-v,u,w],[v,-u,w]]){
  const pos=[],neg=[];
  let a=cur.at(-1),h=(a[0]-x)*dx+(a[2]-z)*dz+limit;
  for(const b of cur){
   const k=(b[0]-x)*dx+(b[2]-z)*dz+limit;
   if(h*k<0){
    const t=h/(h-k),c=[mix(a[0],b[0],t),a[1],mix(a[2],b[2],t),mix(a[3],b[3],t)];
    pos.push(c);neg.push(c)
   }
   if(k>=0)pos.push(b);
   if(k<=0)neg.push(b);
   a=b;h=k
  }
  if(neg.length>=3)out.push(neg);
  if(pos.length<3)return;
  cur=pos
 }
}
function covered(g,q,owners,c,verge,tex,du,dv,start){
 let list=[q];
 for(const m of owners){
  if(!list.length)break;
  const {x,z,u,v,w,d}=m;
  const s=(q[0][0]-x)*u+(q[0][2]-z)*v,t=(q[0][2]-z)*u-(q[0][0]-x)*v;
  if(s< -12||s>d+12||abs(t)>w+15)continue;
  const next=[];
  for(const poly of list)splitMask(poly,m,next,w+(verge?m.margin:0));
  list=next
 }
 if(list.length===1&&list[0].length===4&&list[0].every((p,i)=>q.includes(p)))return false;
 // Project cuts back onto the original ribbon. The lane mask must keep
 // its lateral coordinate and the walkway its tile scale even on triangles.
 const [o,p,,r]=q,dx=p[0]-o[0],dz=p[2]-o[2],ex=r[0]-o[0],ez=r[2]-o[2];
 const sy=dv/(ex*ex+ez*ez),sx=du/(dx*dx+dz*dz);
 for(const poly of list){
  if(tex>=0)for(const v of poly){
   const x=v[0]-o[0],z=v[2]-o[2];
   v[4]=(x*dx+z*dz)*sx;v[5]=start+(x*ex+z*ez)*sy
  }
  const a=poly[0];
  for(let i=2;i<poly.length;i++){
   const b=poly[i-1],d=poly[i];
   if(abs((b[0]-a[0])*(d[2]-a[2])-(b[2]-a[2])*(d[0]-a[0]))>1e-6)
    g.face([a,b,d],c,tex,du,dv,true,tex>=0)
  }
 }
 return true
}
strip.junctions=registerJunctions;
strip.stats=stats;
return strip;
})();
