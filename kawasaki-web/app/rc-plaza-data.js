// Native data stays in its original chunks. Replace only the three approved PLATEAU outlines
// and the arcs of the one-way loop, before terrain, traffic, building occlusion and props load.
export const frontage = {"7009":[25.1,[185.1,474.4,174.1,462.8,164,472.3,175.1,485.1,175.5,485.4,175.9,485.6,176.4,485.8,176.8,486,177.3,486.1,177.8,486.1,178,486.1,178.5,486.1,179,486.1,179.5,486,179.9,485.8,180.3,485.6,180.8,485.4,181,485.2,187.2,479.4,183.7,475.7]],"7051":[22.4,[173.7,462.1,171,459.2,160.9,468.3,163.6,471.3]],"5880":[27.1,[170.8,459.1,150.9,436.3,144.9,441.5,144.8,450,157,464.2,160.6,468.3,165,464.1]]};
const east = .9992113793544003, north = .9999930320398419;
export const world = (x,y) => [(x-9195.494)/east,(-6767.95-y)/north];

function encode(points, ox=0, oz=0) {
  let u=0, v=0;
  const out=[];
  for(const [x,z] of points) {
    // Native points use decimetres. Keep mm precision for the curved corner and its cladding.
    const a=Math.round((x-ox)*1000)/100, b=Math.round((z-oz)*1000)/100;
    out.push(a-u,b-v);
    u=a; v=b;
  }
  return out;
}

function restoreBuilding(buildings, route, id, chunk, index) {
  const [height,p]=frontage[id], row=buildings[chunk][index];
  const {x,z}=route.at(chunk*50), ring=[];
  for(let i=0;i<p.length;i+=2) ring.push(world(p[i],p[i+1]));
  if(row[1]!==height*10 || Math.hypot(x+row[2]/10-ring[0][0],z+row[3]/10-ring[0][1])>.45)
    throw Error("PLATEAU footprint mismatch: "+id);
  // Builder.building expects the outside normal on the left of each edge.
  const area=ring.reduce((sum,[a,b],i)=>{
    const [c,d]=ring[(i+1)%ring.length];
    return sum+a*d-c*b;
  },0);
  if(area>0) ring.splice(1,ring.length-1,...ring.slice(1).reverse());
  row.splice(2,row.length-2,...encode(ring,x,z));
  row.rcFacade=id;
}

function loop(roads,traffic,plan) {
  const {edges,nodes}=traffic;
  const nearest=(p,x,y)=>p.reduce((k,t,i)=>
    Math.hypot(t[0]-x,t[1]-y)<Math.hypot(p[k][0]-x,p[k][1]-y)?i:k,0);
  const section=(p,a,b)=>{
    const i=nearest(p,...a),j=nearest(p,...b);
    if(j<=i) throw Error("Noborito path order changed");
    return p.slice(i,j+1).filter((_,k)=>!(k%3)||k===j-i).map(t=>world(...plan.xy(...t)));
  };
  const point=i=>nodes[i].slice(0,2).map(x=>x/10);
  const setNode=(i,p)=>nodes[i].splice(0,2,p[0]*10,p[1]*10);
  const road=(i,p)=>roads.roads[i].splice(6,roads.roads[i].length-6,...encode(p));
  const change=(id,paint,a,b,p)=>{
    const edge=edges[id];
    if(edge[0]!==a || edge[1]!==b || edge[5]!==1) throw Error("Noborito traffic edge "+id);
    edge.splice(7,edge.length-7,...encode(p));
    road(paint,p);
  };
  // Keep the native junction, signal, left-hand offsets and traffic graph. The original
  // return arc crossed the small second island in the 2026 plan. Resample the approved path.
  // A seven-metre native turn blend starts before a junction. Put that junction on
  // the straight so that the interpolated arc cannot cut the long island's tip.
  const {main,bus}=plan.paths, bend=[827,593], join=[714,807];
  const enter=section(main,[639,835],bend), turn=section(main,bend,join), leave=section(main,join,[674,836]);
  setNode(1861,turn[0]);
  setNode(1862,turn.at(-1));
  change(2302,16115,1865,1861,[point(1865),...enter]);
  change(2295,16063,1861,1862,turn);
  change(2303,16116,1862,1865,[...leave,point(1865)]);
  // Match PlazaRoad.grade (36 mm above the DEM). Ease the join at the outer road,
  // including both directions of the feeder. No changes to the native DEM or ramps.
  const apron = ([x,z]) => {
    const [,v] = plan.uv(9195.494+x*east,-6767.95-z*north);
    return .036*Math.min(1,Math.max(0,(979-v)/20));
  };
  for(const id of [2298,2299,2302,2295,2303]) edges[id].rcApron=apron;
  // The separate bus-only apron has a surface but no general-traffic graph edges.
  const bay=section(bus,[897,580],[689,807]);
  bay[0]=point(1861); bay[bay.length-1]=point(1862);
  const mid=nearest(bay,...world(...plan.xy(804,814)));
  road(16107,bay.slice(0,mid+1));
  road(16106,bay.slice(mid));
}

export function alignPlaza(route, buildings, roads, traffic) {
  restoreBuilding(buildings,route,7009,23,24);
  restoreBuilding(buildings,route,7051,23,25);
  restoreBuilding(buildings,route,5880,22,12);
  loop(roads,traffic,window.PlazaRoad);
}
