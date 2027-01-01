'use strict';
// node tools/audit.cjs [output.json] — local analysis only; identical inputs give identical output.
// Test raw geometry independently of any rendering-time occlusion or collision handling.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Geo = require('./prepare.js');
const RealRoute = require('./roads-route.js');
const root = path.resolve(__dirname, '..');
const inputs = {};
function read(name) {
  const raw = fs.readFileSync(path.join(root, 'data', name+'.json'));
  inputs[name] = crypto.createHash('sha256').update(raw).digest('hex');
  return JSON.parse(raw);
}
const osm = read('osm'), pl = read('plateau'), dem = read('dem');
const L = 1024, W = 2*L, H = Geo.heightFn(dem);
const round = n => Math.round(n*1000)/1000;
const percent = (a,b) => round(a/b*100);
const quantile = (a,q) => round(a[Math.floor((a.length-1)*q)]);
for (const meta of [osm.meta, pl.metadata, dem]) {
  assert.deepEqual(meta.origin,[139.5685,35.616]);
  assert.deepEqual(meta.scale,[90596,110950]);
}
assert.equal(osm.meta.half,L);
assert.equal(pl.metadata.extent,L);
assert.equal((dem.n-1)*dem.step,W);
assert.equal(dem.heights.length,dem.n*dem.n);
assert.ok(dem.heights.every(Number.isFinite));
const finite = (p,min=4) => p.length>=min && p.length%2===0 && p.every(Number.isFinite);
for (const a of [...osm.roads,...osm.rails,...osm.waterlines,...osm.areas]) {
  for (const p of [a.p,...(a.holes||[])]) assert.ok(finite(p) && p.every(n=>Math.abs(n)<=L));
}
for (const p of [...osm.points,...osm.intersections]) assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<=L);
for (const [,p] of [...osm.buildings,...pl.buildings]) assert.ok(finite(p,6));
for (const [,p] of osm.buildings) assert.ok(p.every(n=>Math.abs(n)<=L));
const {core}=Geo.prepare(osm,dem,pl);
const {stats,views,route,stations}=core;
const clearRoute=RealRoute.find(core,pl);
assert.ok(clearRoute,'No route with required clearance.');
assert.equal(stations.length,2);
assert.equal(stats.cells.reduce((a,b)=>a+b,0), pl.buildings.length);
const locate = (x,y) => ({
  eastM:round(x),northM:round(y),lon:+(dem.origin[0]+x/dem.scale[0]).toFixed(7),
  lat:+(dem.origin[1]+y/dem.scale[1]).toFixed(7),terrainM:round(H(x,y))
});

// A point-in-polygon test with the boundary excluded.
function contains(p,x,y) {
  let inside = false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
    const a=p[i],b=p[i+1],c=p[j],d=p[j+1];
    if (Math.abs((x-a)*(d-b)-(y-b)*(c-a))<1e-8 &&
        (x-a)*(x-c)<=1e-8 && (y-b)*(y-d)<=1e-8) return false;
    if ((b>y)!==(d>y) && x<a+(c-a)*(y-b)/(d-b)) inside=!inside;
  }
  return inside;
}
const boxes = pl.buildings.map(([height,p],id)=>{
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,lo=Infinity,hi=-Infinity;
  for(let i=0;i<p.length;i+=2) {
    const x=p[i],y=p[i+1],z=H(x,y);
    x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
    lo=Math.min(lo,z); hi=Math.max(hi,z);
  }
  return {id,p,x0,x1,y0,y1,base:lo-.6,roof:Math.max(hi+.6,(hi+lo)/2+(height||6)),relief:hi-lo};
});
const cell = v=>Math.floor(v/64), grid=new Map();
function bins(x0,y0,x1,y1,cb) {
  for (let i=cell(x0); i<=cell(x1); ++i) for(let j=cell(y0); j<=cell(y1); ++j) cb(i+256*j);
}
for(const b of boxes) bins(b.x0,b.y0,b.x1,b.y1,k=>{
  if (!grid.has(k)) grid.set(k,[]);
  grid.get(k).push(b);
});
function potential(x,y,X=x,Y=y) {
  const x0=Math.min(x,X), x1=Math.max(x,X), y0=Math.min(y,Y), y1=Math.max(y,Y), res=new Set();
  bins(x0,y0,x1,y1,k=>{
    for(const b of grid.get(k)||[]) if(b.x0<=x1 && b.x1>=x0 && b.y0<=y1 && b.y1>=y0) res.add(b);
  });
  return [...res];
}
const withinEye = (b,x,y) => H(x,y)+2.3>b.base && H(x,y)+2.3<b.roof;
function atPoint(x,y){
  const inPlan = potential(x,y).filter(b=>contains(b.p,x,y));
  return {...locate(x,y),footprints:inPlan.length,insideAt2_3m:inPlan.filter(b=>withinEye(b,x,y)).length};
}

// Split a line at polygon boundaries. Classify open subsegments by midpoint.
function spans(x,y,X,Y,b) {
  const p=b.p,dx=X-x,dy=Y-y,len2=dx*dx+dy*dy,cuts=[0,1],result=[];
  if(!len2) return result;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
    const ex=p[j]-p[i],ey=p[j+1]-p[i+1],ax=p[i]-x,ay=p[i+1]-y,D=dx*ey-dy*ex;
    if(Math.abs(D)<1e-10) {
      if(Math.abs(ax*dy-ay*dx)<1e-9) {
        const t=(ax*dx+ay*dy)/len2;
        if(t>0&&t<1) cuts.push(t);
        const u=t+(ex*dx+ey*dy)/len2;
        if(u>0&&u<1) cuts.push(u);
      }
      continue;
    }
    const t=(ax*ey-ay*ex)/D,u=(ax*dy-ay*dx)/D;
    if(t>0&&t<1&&u>=-1e-10&&u<=1+1e-10) cuts.push(t);
  }
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;++i){
    const a=cuts[i-1],c=cuts[i],m=(a+c)/2;
    if(c-a>1e-9 && contains(p,x+dx*m,y+dy*m)) result.push([a,c]);
  }
  return result;
}
const square={p:[0,0,2,0,2,2,0,2]};
assert.deepEqual(spans(-1,1,3,1,square),[[.25,.75]]);
assert.deepEqual(spans(-1,2,3,2,square),[]);
assert.deepEqual(spans(1,1,1.5,1,square),[[0,1]]);
assert.deepEqual(spans(-1,1,1,-1,square),[]);
function union(intervals){
  const result=[];
  for(const [a,b] of intervals.sort((u,v)=>u[0]-v[0])){
    const last=result.at(-1);
    if(!last||a>last[1]+1e-7) result.push([a,b]);
    else last[1]=Math.max(b,last[1]);
  }
  return result;
}
const length = a=>a.reduce((s,[lo,hi])=>s+hi-lo,0);
function coverage(p,testEye=false) {
  const ranges=[],eyeRanges=[],ids=new Set();
  let total=0,maxGrade=0;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2],y=p[i-1],X=p[i],Y=p[i+1],d=Math.hypot(X-x,Y-y);
    assert.ok(d>0);
    maxGrade=Math.max(maxGrade,Math.abs(H(X,Y)-H(x,y))/d);
    for(const b of potential(x,y,X,Y)) for(const [a,c] of spans(x,y,X,Y,b)) {
      ids.add(b.id); ranges.push([total+d*a,total+d*c]);
      if(!testEye) continue;
      const count=Math.ceil((c-a)*d/.25);
      for(let j=0;j<count;++j) {
        const t=a+(c-a)*(j+.5)/count;
        if(withinEye(b,x+(X-x)*t,y+(Y-y)*t)) {
          eyeRanges.push([total+d*(a+(c-a)*j/count),total+d*(a+(c-a)*(j+1)/count)]);
        }
      }
    }
    total+=d;
  }
  return {total,ranges:union(ranges),eyeRanges:union(eyeRanges),ids,maxGrade};
}
function roadTest() {
  const ids=new Set(); let ways=0,affected=0,total=0,occupied=0;
  for(const road of osm.roads.filter(Geo.drivable)) {
    const c=coverage(road.p);
    ways++;total+=c.total; occupied+=length(c.ranges);
    if(c.ids.size) affected++;
    for(const id of c.ids) ids.add(id);
  }
  return {ways,affectedWays:affected,buildings:ids.size,centerlineM:round(total),
    overlapM:round(occupied),overlapPct:percent(occupied,total)};
}
function routeTest(route) {
  const {ids,p}=route;
  assert.equal(ids.length,p.length/2-1);
  for(const [i,id] of ids.entries()){
    const road=osm.roads[id],r=road.p;
    assert.ok(Geo.drivable(road));
    const match=(a,b)=>r[a]===p[b]&&r[a+1]===p[b+1];
    let found=false;
    for(let j=2;j<r.length;j+=2) {
      if(road.oneway!=='-1'&&match(j-2,2*i)&&match(j,2*i+2)) found=true;
      if(!['yes','1','true'].includes(road.oneway)&&match(j,2*i)&&match(j-2,2*i+2)) found=true;
    }
    assert.ok(found, 'Missing or reversed road segment');
  }
  const c=coverage(p,true);
  assert.ok(Math.abs(c.total-route.distance)<1e-6);
  return {from:stations[0].name,to:stations[1].name,segmentsChecked:ids.length,
    forwardOrAllowedReverse:true,centerlineM:round(c.total),startOffsetM:round(route.originOffset),
    minimumClearanceM:c.ids.size?0:(route.minimumClearance==null?null:round(route.minimumClearance)),
    endOffsetM:round(route.destinationOffset),start:atPoint(p[0],p[1]),end:atPoint(p.at(-2),p.at(-1)),
    maxAbsoluteSegmentGradePct:round(c.maxGrade*100),intersectedBuildings:c.ids.size,
    overlapM:round(length(c.ranges)),overlapPct:percent(length(c.ranges),c.total),
    overlapIntervalsFromStartM:c.ranges.map(pair=>pair.map(round)),
    approxEyeOverlapM:round(length(c.eyeRanges))};
}

// Rasterize union masks at 1 m cell centres. A shared cell counts once, even when
// multiple overlapping rings from one source cover it. Clip to the display square.
function mask(buildings) {
  const out=new Uint8Array(W*W);
  const first=v=>Math.min(W,Math.max(0,Math.ceil(v+L-.5)));
  for(const [,p] of buildings) {
    let low=Infinity,high=-Infinity;
    for(let j=1;j<p.length;j+=2){low=Math.min(low,p[j]);high=Math.max(high,p[j]);}
    for(let row=first(low);row<first(high);row++) {
      const y=row+.5-L, xs=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)!==(p[j+1]>y)) xs.push(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]));
      }
      xs.sort((a,b)=>a-b);
      assert.equal(xs.length%2,0);
      for(let k=1;k<xs.length;k+=2)out.fill(1,row*W+first(xs[k-1]),row*W+first(xs[k]));
    }
  }
  return out;
}
const osmMask=mask(osm.buildings),plateauMask=mask(pl.buildings);
function align() {
  const a=osmMask,b=plateauMask,occupied=[];
  let n=0,m=0,both=0;
  const R=5;
  for(let k=0;k<a.length;k++) {
    n+=a[k];m+=b[k];both+=a[k]*b[k];
    if(a[k]&&k%W>=R&&k%W<W-R&&k>=W*R&&k<W*(W-R)) occupied.push(k);
  }
  const candidates=[];
  for(let dx=-R;dx<=R;++dx) for(let dy=-R;dy<=R;++dy) {
    const shift=dx+dy*W;
    let overlap=0;
    for(let i=0;i<occupied.length;i++) overlap+=b[occupied[i]-shift];
    candidates.push({eastM:dx,northM:dy,commonCells:overlap});
  }
  candidates.sort((u,v)=>v.commonCells-u.commonCells);
  return {resolutionM:1,osmFootprints:osm.buildings.length,plateauFootprints:pl.buildings.length,
    osmAreaM2:n,plateauAreaM2:m,intersectionM2:both,unionM2:n+m-both,
    iouPct:percent(both,n+m-both),osmCoveredPct:percent(both,n),plateauCoveredPct:percent(both,m),
    translationTest:{searchRadiusM:R,stepM:1,osmInteriorCells:occupied.length,
      unshiftedCommonCells:candidates.find(c=>!c.eastM&&!c.northM).commonCells,
      bestPlateauTranslation:candidates[0],runnerUp:candidates[1]}};
}
// Distances to the closest exterior wall, without presuming that the same building
// is present in both surveys. Geometric distances only, irrespective of height.
function nearestWall(x,y,buildings) {
  let best=Infinity;
  for(const [,p] of buildings) {
    if(contains(p,x,y)) return 0;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const dx=p[i]-p[j],dy=p[i+1]-p[j+1],u=x-p[j],v=y-p[j+1];
      const f=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
      best=Math.min(best,(u-f*dx)**2+(v-f*dy)**2);
    }
  }
  return round(Math.sqrt(best));
}
function viewDetails(v) {
  const {x,y}=v;
  const cx=Math.round(x),cy=Math.round(y);
  let a=0,b=0,both=0;
  for(let i=cx-100;i<cx+100;i++)for(let j=cy-100;j<cy+100;j++){
    const k=i+L+W*(j+L);
    assert.ok(i>=-L&&i<L&&j>=-L&&j<L);
    a+=osmMask[k];b+=plateauMask[k];both+=osmMask[k]*plateauMask[k];
  }
  const out={
    nearestOsmWallM:nearestWall(x,y,osm.buildings),nearestPlateauWallM:nearestWall(x,y,pl.buildings),
    within200mSquare:{centerEastM:cx,centerNorthM:cy,osmM2:a,plateauM2:b,commonM2:both,iouPct:percent(both,a+b-both)}
  };
  if(v.id==null)return out;
  const road=osm.roads[v.id],p=road.p,c=coverage(p);
  const d=Geo.nearest([road],x,y).d;
  assert.ok(d<.001);
  out.viewRoad={id:road.id,kind:road.kind,name:road.name,oneway:road.oneway,vertices:p.length/2,
    centerlineM:round(c.total),start:locate(p[0],p[1]),end:locate(p.at(-2),p.at(-1)),
    directM:round(Math.hypot(p.at(-2)-p[0],p.at(-1)-p[1])),roadToViewM:round(d),
    intersectsBuildings:c.ids.size,overlapM:round(length(c.ranges))};
  if(v.grade!=null) {
    const X=x+v.length*Math.sin(v.angle),Y=y+v.length*Math.cos(v.angle);
    out.uphillSegment={end:locate(X,Y),horizontalM:round(v.length),riseM:round(H(X,Y)-H(x,y)),
      averageGradePct:round(100*v.grade)};
  }
  return out;
}
const relief=boxes.map(b=>b.relief).sort((a,b)=>a-b);
const report={
  inputSHA256:inputs,
  source:{osmBase:osm.meta.osmBase,plateauYears:[...new Set(pl.metadata.files.map(a=>a.year))],
    demAcquired:dem.date,credit:[osm.attribution,osm.license,pl.metadata.source,pl.metadata.license,dem.source]},
  checks:{commonOriginLonLat:dem.origin,metersPerDegree:dem.scale,extentM:W,
    osmCoordinatesInBounds:true,demVertices:dem.heights.length,buildingCells:stats.cells,
    plateauFootprintsAcrossBoundary:boxes.filter(b=>b.x0< -L||b.x1>L||b.y0< -L||b.y1>L).length,
    terrainSpreadAcrossBuildingVerticesM:{median:quantile(relief,.5),p95:quantile(relief,.95),
      max:quantile(relief,1),above5m:relief.filter(v=>v>5).length}},
  stations:osm.points.filter(p=>p.kind==='station').map(p=>({name:p.name,operator:p.operator,ref:p.ref,
    id:p.id,...atPoint(p.x,p.y),toRailM:round(Geo.nearest(osm.rails,p.x,p.y).d),
    toDrivableM:round(Geo.nearest(osm.roads,p.x,p.y,Geo.drivable).d)})),
  groundStarts:views.map(v=>{
    const s=Geo.nearest(osm.roads,v.x,v.y,Geo.drivable);
    return {name:v.name,snapRoad:osm.roads[s.id].id,...atPoint(s.x,s.y),...viewDetails(v)};
  }),
  originalRoute:routeTest(route),clearRoute:routeTest(clearRoute),drivableRoads:roadTest(),footprintAlignment:align(),
  notes:[
    '全検査は読み込んだ地物の幾何形状を対象とし、描画時の透過処理や衝突回避は含まない。地上視点の開始点は地点を走行候補道路へスナップした座標。駅の代表点は駅舎と重なり得る。',
    'viewRoad は Geo.prepare が選択した道路、snapRoad はその位置から再スナップした道路。交差点では別の道路が選ばれ得る。各地点の最近接外周と周辺面積は元の地点座標（街全体のみ原点）を使用。最寄りは両資料で異なる建物の場合がある。',
    '追従と道路の重なりは Geo.drivable 対象の中心線を PLATEAU 外周との交点で分割し、内部の区間を重複なく合計。道路幅・車幅・建物の中庭・立体交差は無視。走行規則や実世界の通行可否は未検証。',
    'approxEyeOverlapM は上記区間を最大 0.25 m 刻みに分けた中点で地上 2.3 m が簡易壁の上下端に入る距離の近似。追従カメラ自体の視線判定は含まない。勾配は道路折れ線の区間端で得た標高差を水平距離で除算。',
    '建物外周は OSM と PLATEAU を各々 1 m 格子の中心で判定し、表示範囲内の面積と IoU（共通面積／和集合面積）を近似。移動試験は四辺から 5 m を除いた OSM 建物セルについて、PLATEAU を東西南北各 ±5 m で 1 m ずつ移動した121通りの一致セル数を比較。実データは移動していない。',
    '整備年・収録対象・境界の扱い・外周の違いを含むため、重なり率や一括移動の結果は個々の建物の正確さを保証しない。PLATEAU は頂点平均で選別するため境界を越える棟があり、範囲外の標高参照は端の値に制限される。'
  ]
};
const out=process.argv[2]||path.join(root,'docs','audit.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
