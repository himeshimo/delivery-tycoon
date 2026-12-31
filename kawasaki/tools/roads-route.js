// Optional station-to-station path for the saved PLATEAU/OSM pair.
// The original Geo.prepare route and source datasets remain unchanged.
(function (root) {
'use strict';
const Geo = root.Geo || require('./prepare.js');
const RADIUS = 3, STATION_LIMIT = 100;

// Spatial index over the same exterior rings that are extruded by city.js.
function footprints(buildings) {
  const cells = new Map();
  function visit(x,y,u,v,fn) {
    // This importer covers −1024 to 2048 m east, ±1024 m north. Include a full extra cell on each side
    // for buildings that straddle the boundary, keeping index work bounded.
    const i0=Math.max(-33,Math.floor(x/32)), i1=Math.min(64,Math.floor(u/32));
    const j0=Math.max(-33,Math.floor(y/32)), j1=Math.min(32,Math.floor(v/32));
    for (let i=i0; i<=i1; i++) for (let j=j0; j<=j1; j++) fn(i+2048*j);
  }
  for (const [,p] of buildings) {
    let x=Infinity, y=Infinity, u=-Infinity, v=-Infinity;
    for (let i=0; i<p.length; i+=2) {
      x=Math.min(x,p[i]); y=Math.min(y,p[i+1]);
      u=Math.max(u,p[i]); v=Math.max(v,p[i+1]);
    }
    visit(x,y,u,v,k=>{
      if (!cells.has(k)) cells.set(k,[]);
      cells.get(k).push(p);
    });
  }
  function squaredDistance(x,y,a,b,c,d) {
    const u=c-a, v=d-b, t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
    return (x-a-t*u)**2 + (y-b-t*v)**2;
  }
  // Return the segment's minimum distance to a footprint, capped at limit.
  // Cover containment, proper crossing, vertex touch and parallel segments.
  return function clearance(x,y,u,v,limit) {
    let best=limit*limit;
    const local=new Set();
    visit(Math.min(x,u)-limit,Math.min(y,v)-limit,Math.max(x,u)+limit,Math.max(y,v)+limit,
      k=>{ for (const p of cells.get(k)||[]) local.add(p) });
    for (const p of local) {
      let inside=false;
      for (let i=0,j=p.length-2; i<p.length; j=i,i+=2) {
        const a=p[i], b=p[i+1], c=p[j], d=p[j+1];
        if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
        const A=(u-x)*(b-y)-(v-y)*(a-x), B=(u-x)*(d-y)-(v-y)*(c-x);
        const C=(c-a)*(y-b)-(d-b)*(x-a), D=(c-a)*(v-b)-(d-b)*(u-a);
        if (A*B<0 && C*D<0) return 0;
        best=Math.min(best,squaredDistance(x,y,a,b,c,d),squaredDistance(u,v,a,b,c,d),
          squaredDistance(a,b,x,y,u,v),squaredDistance(c,d,x,y,u,v));
      }
      if (inside) return 0;
    }
    return Math.sqrt(best);
  };
}

function find(core, plateau, options={}) {
  const {radius=RADIUS,limit=STATION_LIMIT,avoidCrossings=false}=options;
  const gates=avoidCrossings?core.osm.points.filter(q=>q.kind==='crossing'):[];
  const [start,end] = core.stations || [];
  if (!start || !end || !plateau?.buildings?.length) return null;
  const clearance=footprints(plateau.buildings), nodes=new Map();
  function node(x,y) {
    const key=x+','+y;
    if (!nodes.has(key)) nodes.set(key,{x,y,edges:[],cost:Infinity,
      originOffset:Math.hypot(x-start.x,y-start.y), destinationOffset:Math.hypot(x-end.x,y-end.y)});
    return nodes.get(key);
  }
  for (const [id,road] of core.osm.roads.entries()) {
    if (!Geo.drivable(road)&&!(road.bridge&&options.decks?.has(road.id)&&Geo.drivable({...road,bridge:false}))) continue;
    const p=road.p;
    for (let j=2; j<p.length; j+=2) {
      const a=node(p[j-2],p[j-1]), b=node(p[j],p[j+1]);
      if (a===b || clearance(a.x,a.y,b.x,b.y,radius)<radius||gates.some(g=>Math.min(Math.hypot(g.x-a.x,g.y-a.y),Math.hypot(g.x-b.x,g.y-b.y))<2.3)) continue;
      const length=Math.hypot(a.x-b.x,a.y-b.y);
      if (road.oneway!=='-1') a.edges.push({to:b,length,id});
      if (!['yes','1','true'].includes(road.oneway)) b.edges.push({to:a,length,id});
    }
  }
  // Multiple possible station access points. Penalize offset to the station
  // at each end so that a shorter route cannot simply start too far away.
  const queue=[], weight=20;
  for (const n of nodes.values()) if (n.originOffset<=limit) {
    n.cost=n.originOffset*weight;
    n.queued=true;
    queue.push(n);
  }
  for (let i=0; i<queue.length; i++) {
    const n=queue[i];
    n.queued=false;
    for (const {to,length,id} of n.edges) {
      if (n.cost+length>=to.cost) continue;
      to.cost=n.cost+length;
      to.prev=n;
      to.road=id;
      if (!to.queued) { to.queued=true; queue.push(to) }
    }
  }
  let last=null, best=Infinity;
  for (const n of nodes.values()) {
    const cost=n.cost+n.destinationOffset*weight;
    if (n.prev && n.destinationOffset<=limit && cost<best) { last=n; best=cost }
  }
  if (!last) return null;
  const points=[], ids=[];
  let distance=0, minimumClearance=Infinity;
  let n=last;
  while (n.prev) {
    const a=n.prev;
    distance+=Math.hypot(a.x-n.x,a.y-n.y);
    minimumClearance=Math.min(minimumClearance,clearance(a.x,a.y,n.x,n.y,10));
    points.push([n.x,n.y]);
    ids.push(n.road);
    n=a;
  }
  points.push([n.x,n.y]);
  return {p:points.reverse().flat(), ids:ids.reverse(), distance, originOffset:n.originOffset,
    destinationOffset:last.destinationOffset, minimumClearance:minimumClearance<10 ? minimumClearance : null};
}
root.RealRoute={find};
if (typeof module!=='undefined') {
  module.exports=root.RealRoute;
  if (require.main===module) {
    const assert=require('node:assert/strict');
    const osm=require('../data/osm.json'), dem=require('../data/dem.json'), pl=require('../data/plateau.json');
    const {core}=Geo.prepare(osm,dem,pl);
    const started=performance.now();
    const route=find(core,pl);
    const elapsed=performance.now()-started;
    assert(route,'No clear station-to-station path');
    const clearance=footprints(pl.buildings);
    let min=Infinity;
    for (let i=2; i<route.p.length; i+=2) {
      const [x,y,u,v]=route.p.slice(i-2,i+2);
      min=Math.min(min,clearance(x,y,u,v,10));
      const road=osm.roads[route.ids[i/2-1]], p=road.p;
      assert(Geo.drivable(road));
      assert(p.some((a,j)=>j%2===0 && a===x && p[j+1]===y && (
        (road.oneway!=='-1' && p[j+2]===u && p[j+3]===v) ||
        (!['yes','1','true'].includes(road.oneway) && p[j-2]===u && p[j-1]===v))));
    }
    assert(min>=RADIUS);
    assert(Math.abs(route.distance-1017.27084)<0.01,'Different route from bundled release');
    let repeatedMedianMs;
    if (process.argv.includes('--bench')) {
      const times = [];
      for (let i=0; i<19; i++) {
        const begin = performance.now(), repeat = find(core,pl);
        times.push(performance.now()-begin);
        assert.deepEqual(repeat,route);
      }
      repeatedMedianMs = times.sort((a,b)=>a-b)[9];
    }
    console.log(JSON.stringify({routeMeters:route.distance, edges:route.ids.length,
      ways:new Set(route.ids.map(i=>osm.roads[i].id)).size, minimumClearanceMeters:min,
      originOffset:route.originOffset,destinationOffset:route.destinationOffset,
      originalMeters:core.route.distance, elapsedMs:elapsed, repeatedMedianMs},null,2));
  }
}
})(globalThis);
