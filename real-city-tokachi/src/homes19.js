// Hokuei and urban housing. Himeyama/nambu-simulator af340cc3, app/yards.js
// L18–48 and L200–216. Routing & terrain adapter in homes19/README.md.
const homes19=(()=>{
const FENCES = [
  { tints: ["#a9a8a2", "#b7b3a9", "#96969a"], high: [1.1, 1.5], half: 0.06, leafy: 0 }, // ブロック塀
  { tints: ["#e2dccd", "#d3c9b8", "#d8d9d6", "#b99f8a"], high: [1.2, 1.6], half: 0.08, leafy: 0 }, // 塗り壁
  { tints: ["#54713a", "#4b6636", "#667d3f"], high: [0.9, 1.5], half: 0.3, leafy: 1 }, // 生け垣
];

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

/** 建物を囲む、いちばん長い壁にそろえた長方形。中心 (x, z)、縦の向き (ux, uz)、縦横の半分 a, c。すき間の多い形なら loose。 */
function frame(ring) {
  let long = 0, ux = 1, uz = 0, size = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    size += (p[0] * q[1] - q[0] * p[1]) / 2;
    if (l > long) [long, ux, uz] = [l, (q[0] - p[0]) / l, (q[1] - p[1]) / l];
  });
  const along = ring.map(([x, z]) => x * ux + z * uz), across = ring.map(([x, z]) => z * ux - x * uz);
  const [a0, a1, c0, c1] = [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)], a = (a1 - a0) / 2, c = (c1 - c0) / 2;
  const m = (a0 + a1) / 2, n = (c0 + c1) / 2;
  return { x: m * ux - n * uz, z: m * uz + n * ux, ux, uz, a, c, loose: Math.abs(size) < 4 * a * c * 0.5 };
}
/** (x, z) が、長方形を pad だけ広げた中か。 */
const within = (f, x, z, pad) => Math.abs((x - f.x) * f.ux + (z - f.z) * f.uz) < f.a + pad && Math.abs((z - f.z) * f.ux - (x - f.x) * f.uz) < f.c + pad;
  /** 点 p から q までの塀。地形に沿わせて 4 m ごとに分ける。 */
function fence(g, p, q, { half, leafy }, high, tint) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, n = Math.ceil(l / 4), slim = half * (leafy ? 0.75 : 1);
    /** 塀に沿った位置 t、横 side、高さ y の点。 */
    const at = (t, side, y) => { const x = p[0] + ux * t, z = p[1] + uz * t, w = (y > 0 ? slim : half) * side; return [x - uz * w, y, z + ux * w]; };
    const quad = list => g.face(list, tint, leafy ? -1 : 11);
    for (let i = 0; i < n; i++) {
      const s = -half + ((l + 2 * half) * i) / n, e = -half + ((l + 2 * half) * (i + 1)) / n, low = -0.25;
      quad([at(s, 1, low), at(e, 1, low), at(e, 1, high), at(s, 1, high)], [-uz, 0, ux]);
      quad([at(e, -1, low), at(s, -1, low), at(s, -1, high), at(e, -1, high)], [uz, 0, -ux]);
      const top = [at(s, 1, high), at(e, 1, high), at(e, -1, high), at(s, -1, high)];
      quad(top, [0, 1, 0]);
    }
    quad([at(-half, -1, -0.25), at(-half, 1, -0.25), at(-half, 1, high), at(-half, -1, high)], [-ux, 0, -uz]);
    quad([at(l + half, 1, -0.25), at(l + half, -1, -0.25), at(l + half, -1, high), at(l + half, 1, high)], [ux, 0, uz]);
  }

// Tokachi adaptation. Select only the unused strip beside a home. Street
// door, mailbox, tank, steps and carport stay on their existing elevations.
const plotBoxes=new WeakMap();
function nearby(x,z,reach) {
 const box=[];
 const a=floor((x-reach-19)/TILE),b=floor((x+reach+19)/TILE);
 const c=floor((z-reach-19)/TILE),d=floor((z+reach+19)/TILE);
 for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
  const cell=cells.get(i*2000+j);if(!cell)continue;
  for(const item of cell.b){
   if(abs(item[0]-x)>.5*item[2]+reach||abs(item[1]-z)>.5*item[3]+reach)continue;
   let other=plotBoxes.get(item);
   if(!other){other=frame(unpack(item[5]));plotBoxes.set(item,other)}
   box.push(other)
  }
 }
 return box;
}
function garden(g,q,front,id){
 const plot=frame(q);
 if(plot.loose||plot.c<2.2||plot.a>13||plot.c>9)return;
 const {x,z,ux,uz}=plot;
 const near=nearby(x,z,plot.a+5);
 const angle=atan2(uz,ux),rng=seeded(id+5),start=floor(rng()*4);
 const clear=(px,pz,r)=>{
  // Retain the three existing reserved parking bays and curb cuts
  // (cornerGarden13, detail.js and streets.js).
  if(px>3016&&px<3022&&pz>359&&pz<372||
    abs(px-3046.8)<4.35&&abs(pz-355.86)<3.5||
    abs(px-2968)<3.35&&abs(pz-340)<3)return false;
  return !near.some(o=>within(o,px,pz,r))&&!overRoad(px,pz,r+.61,0)&&!blocksTrack(px,pz,4,r)
 };
 for(let k=0;k<4;k++){
  let side=(k+start)%4,m=side%2?plot.a:plot.c,w=side%2?plot.c:plot.a;
  const F=local(g,x,z,angle+side*pi/2);
  if(front&&abs(cos(angle+side*pi/2-front.a)-1)<.19)continue;
  const style=pick(rng,FENCES), high=style.high[0]+rng()*(style.high[1]-style.high[0]);
  const span=min(9,2*w-1.4),v=m+2.64;
  if(span<3.5)continue;
  // Break at the first driveway or an older lot. No geometry spans the obstruction.
  const n=Math.ceil(span/1.1);
  let begin=0,end=-1,first=0;
  for(let i=0;i<=n;i++){
   const u=span*(i/n-.5);
   if(!clear(...F.point(u,v),.83)||!clear(...F.point(u,m+1.3),.71))first=i+1;
   else if(i-first>end-begin){begin=first;end=i}
  }
  if(end-begin<3)continue;
  const a=span*(begin/n-.5),b=span*(end/n-.5);
  const tint=pick(rng,style.tints);
  // Set the solid hedge core back from the leaf sprays.
  const core=style.leafy?{half:.105,leafy:1}:style;
  fence(g,F.point(a,v),F.point(b,v),core,style.leafy?high*.78:high,tint);
  if(style.leafy)hedge12(g,F,(a+b)/2,v,b-a,high+.14);
  else F.box((a+b)/2,high+.027,v,b-a+style.half*3,.075,style.half*2+.08,0x606063);
  g.line(...F.point(a,m+1.74),...F.point(b,m+1.74),1.68,.037,0x839459,2);
  for(let s=a+.47;s<b-.1;s+=.46+rng()*.32){
   const p=F.point(s,m+1.55+rng()*.54);
   nature16.grass(g,...p,.24+rng()*.28,.25+rng()*.37,.04);
  }
  if(b-a>3.4){
   const p=F.point(a+(b-a)*(.34+.32*rng()),m+1.58);
   if(clear(...p,1.21))canopy12(g,...p,3.1+rng()*2.45,0,0);
  }
  return;
 }
}

// Cross section of a folded-steel 490-class outdoor kerosene tank.
// Mesh follows the house's rigid plinth. Feet extend below to the local DEM.
const steel=[[.165,.49],[.245,.452],[.271,.37],[.271,-.37],[.245,-.452],[.165,-.49],
             [-.165,-.49],[-.245,-.452],[-.271,-.37],[-.271,.37],[-.245,.452],[-.165,.49]];
function tank(g,F,u,id){
 const y=1.015+(id%3)*.062,v=.76,shell=id%4?0xe2ded2:0xc3c5bf,metal=0x787873;
 const ring=[];
 for(const side of [-1,1]){
  const r=steel.map(([depth,h])=>{
   let [x,z]=F.point(u+side*.618,v+depth);return [x,h+y,z]
  });
  for(let i=1;i+1<r.length;i++)g.face([r[0],r[i],r[i+1]],shell,10);
  ring.push(r)
 }
 for(let i=0;i<steel.length;i++){
  const j=(i+1)%steel.length;
  g.face([ring[0][i],ring[0][j],ring[1][j],ring[1][i]],shell,10)
 }
 for(const side of [-1,1]){
  const a=u+side*.659,base=.105+ground(...F.point(a,v))-g.offset();
  F.box(a,base-.119,v,.241,.314,.754,0xa5a29b,11);
  for(const dz of [-.211,.211])F.box(a,(y+base)/2,v+dz,.067,y-base,.064,metal);
  F.box(a,y+.013,v,.082,.105,.552,metal);
  const p=F.point(u+side*.408,v+.022),c=side>0?metal:0xa24125;
  g.pole(...p,y+.49,.084,.058,c,8);g.disc(...p,y+.574,.061,c,8)
 }
 F.box(u,y,v,1.286,.043,.585,0xb5b4a9);
 F.box(u+.29,y+.211,v+.274,.235,.089,.012,0xb55036);
 F.box(u-.59,y-.122,v+.281,.043,.834,.039,ivory);
 F.box(u-.59,y-.588,v+.281,.072,.114,.078,0x805843);
 F.box(u,y-.633,v,.045,.312,.042,0x935334);
 F.box(u,y-.788,v*.5,.045,.041,v,0x935334);
}

// Shallow entrance screen, under-soffit light and inset sills.
function porch(F,u,id,roof){
 const wood=[0x885a3f,0x9e7450,0x634739,0x514339,0x936540][id%5];
 if(id%4!==0){
  const side=id%2?1:-1;
  for(let i=0;i<5;i++)F.box(u+1.054*side,1.59,.559+.194*i,.101,2.634,.075,wood);
  F.box(u+side*1.054,.326,.944,.141,.081,.967,roof);
 }
 F.box(u,2.866,.934,1.29,.037,.133,0xfff2cf);
 F.box(u,2.829,1.348,2.395,.106,.078,0x393f40);
}
function garage(F,w,h,c){
 F.box(0,h-.078,.106,w+.15,.172,.427,c,10);
 for(let s of [-1,1])F.box(s*(w/2-.064),h/2,.061,.124,h,.187,0x676967);
 if(w>5.23)F.box(0,h/2,.042,.17,h,.159,c);
 F.box(0,.079,.166,w,.17,.454,0x898884,11);
}
function veranda(F,x,w,y,id){
 F.box(x,y, .6,w,.203,1.23,0xaa9f92);
 let n=clamp(Math.ceil(w/3),2,8),length=w/n;
 const metal=id%2?0x42484c:0x979892;
 F.box(x,y+1.187,1.17,w+.08,.081,.093,metal,10);
 F.box(x,y+.629,1.156,w,.916,.056,id%2?0x677c84:0xb1aea6,id%2?15:1);
 for(let i=0;i<=n;i++){
  F.box(x+length*(i-n/2),y+.603,1.17,.068,1.15,.112,metal);
 }
 if(id%2===0&&w>6)F.box(x,y+.631,.601,.074,1.14,1.121,0xc6c2b3);
}
const accent=[0x4b5457,0x826550,0x80665d,0x595e5a,0x646464,0x737975,0x564e49,0xb3977b];
const lower=id=>accent[((id%11)*3+floor(id/5))%accent.length];

// Keep the six site-specific south-block roofs. Elsewhere use the measured
// footprint, never an enclosing rectangle. Splitting each triangle at the ridge
// works for re-entrant corners as well as rectangular detached houses.
const surveyed=new Set([98074,98078,98223,98224,98225,98238]);
function gable(g,q,h,a,wall,roof,id,lod){
 if(surveyed.has(id)||id%4!==0||q.length>18)return false;
 const nx=-sin(a),nz=cos(a),proj=q.map(([x,z])=>x*nx+z*nz);
 const lo=min(...proj),hi=max(...proj),span=hi-lo;
 if(span<4.5||span>13.5)return false;
 const peak=lo+span*(id%3?.5:.45),rise=min(2.489,span*.222);
 const roofAt=d=>h+.245+rise*(1-Math.abs(d)/(d<0?peak-lo:hi-peak));
 const ring=q.map(([x,z],i)=>[x,proj[i]-peak,z]);
 const tris=T.ShapeUtils.triangulateShape(q.map(([x,z])=>new T.Vector2(x,z)),[]);
 if(!tris.length)return false;
 function split(P,Q){
  const t=P[1]/(P[1]-Q[1]);
  return [mix(P[0],Q[0],t),0,mix(P[2],Q[2],t)]
 }
 const at=(p,b=0)=>[p[0],roofAt(p[1])+b,p[2]];
 for(let t of tris){
  const poly=t.reverse().map(i=>ring[i]);
  for(const s of [-1,1]){
   const face=[];
   for(let i=0;i<3;i++){
    const p=poly[i],r=poly[(i+1)%3];
    if(p[1]*s>=0)face.push(at(p));
    if(p[1]*r[1]<0)face.push(at(split(p,r)))
   }
   if(face.length>=3)g.face(face,roof,10)
  }
 }
 const trim=id%3?0x353f48:0x645150;
 function fascia(p,r){
  if(dst([p[0],p[2]],[r[0],r[2]])<.00001)return;
  const v=at(p,-.144),w=at(r,-.144);
  g.face([[p[0],h,p[2]],[r[0],h,r[2]],w,v],wall,1);
  g.face([v,w,at(r),at(p)],trim);
 }
 for(let i=0;i<ring.length;i++){
  const p=ring[i],r=ring[(i+1)%ring.length];
  if(p[1]*r[1]<0){
   const m=split(p,r);fascia(p,m);fascia(m,r)
  }else fascia(p,r);
 }
 if(!lod){
  // Clip the ridge cap against the footprint, including gaps on L-shaped lots.
  const cuts=[];
  for(let i=0;i<ring.length;i++){
   const p=ring[i],r=ring[(i+1)%ring.length];
   if((p[1]<0)!==(r[1]<0))cuts.push(split(p,r))
  }
  cuts.sort((p,r)=>(p[0]-r[0])*nz-(p[2]-r[2])*nx);
  for(let i=1;i<cuts.length;i+=2){
   const p=cuts[i-1],r=cuts[i];
   g.box((p[0]+r[0])/2,roofAt(0),(p[2]+r[2])/2,hypot(p[0]-r[0],p[2]-r[2])+.07,.098,.18,a,trim,10)
  }
 }
 return true
}
// Upright shoots share the existing Nambu leaf atlas. The planter itself
// still uses the 0.1.5 road and entrance clearance rules.
function shoots(g,F,u,v,h){
 const [x,z]=F.point(u,v);
 const a=x*1.793-z*.383;
 nature16.grass(g,x,z,.203,h*.723,.407);
 for(let i=0;i<4;i++){
  const p=a+i*2.39996;
  treeSpray12(g,x+cos(p)*.098,.38+h*.513,z+sin(p)*.098,.505,h+.113,p+pi*.5,i%2?.26:-.16,0xd6edc4,i);
 }
 treeSpray12(g,x,.354+h,z,.591,.556,a,pi*.49,0xe3f0c1,3)
}
return {garden,tank,porch,garage,veranda,lower,gable,shoots}
})();
