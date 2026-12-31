// Read only the locally built JS. Run from the Kawasaki directory:
// node native032/plaza-check.cjs work/native032/fused
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const app = path.resolve(process.argv[2] || 'work/native032/fused', 'app');
const source = name => fs.readFileSync(path.join(app,name+'.js'),'utf8');
const data = name => JSON.parse(fs.readFileSync(path.join(app,'data',name+'.json'),'utf8'));
const strip = s => s.replace(/^import .*;$/gm,'').replaceAll('export ','');
const window = {};
new Function("window",source('plaza-road'))(window);
const {PlazaRoad} = window;
const {alignPlaza,frontage,world} = new Function('window',
  strip(source("rc-plaza-data"))+';return {alignPlaza,frontage,world}')(window);
const Route = new Function(source('curve').match(/const hermite = [^\n]+/)[0]+
  strip(source("route").split('export async')[0])+';return Route')();
const route = new Route({...data('route'),g:data('terrain').g});
const before = data('traffic'), traffic=structuredClone(before), buildings=data('buildings'), roads=data('roads');
alignPlaza(route,buildings,roads,traffic);
const plan=PlazaRoad.plan;
const walkable=[plan.island,plan.little,plan.pathA,plan.pathB].map(pol=>pol.map(p=>world(...PlazaRoad.xy(...p))));
function distance([x,y],ring){
 let inside=false,d=Infinity;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,q]=ring[j],dx=c-a,dy=q-b;
  if((b>y)!==(q>y)&&x<(dx*(y-b)/dy+a))inside=!inside;
  const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
  d=Math.min(d,Math.hypot(a+t*dx-x,b+t*dy-y));
 }
 return inside?-d:d;
}
const decode=(r,n=7)=>{
 let x=0,z=0,out=[];
 for(let i=n;i<r.length;i+=2)out.push([(x+=r[i])/10,(z+=r[i+1])/10]);
 return out;
};

const cars=source("cars");
// Use the native arc smoothing itself, including the 7 m junction radius and the
// previous/next lane hand-off in both directions at the two-way plaza entry.
const probe=new Function("return new (class{"+cars.slice(cars.indexOf("  spot(lane, s)"),cars.indexOf("  update({ x, z }, dt"))+"})")();
const schedule=[[2299,1],[2302,1],[2295,1],[2303,1],[2299,-1]];
function travel(graph){
  probe.lanes=schedule.map(([i,dir])=>{
    const line=decode(graph.edges[i]); if(dir===-1)line.reverse();
    const at=[0], angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
    for(let k=1;k<line.length;k++)at.push(at[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]));
    const offset=graph.edges[i][5] ? 0 : graph.edges[i][3]/40;
    return {line,at,start:angle(line[0],line[1]),end:angle(line.at(-2),line.at(-1)),offset,length:at.at(-1)};
  });
  let samples=0,inIsland=0,centre=Infinity,body=Infinity;
  for(let k=1;k<4;k++){
    const lane=probe.lanes[k],car={lane:k,next:k+1,prev:probe.lanes[k-1]};
    for(let s=0;s<lane.length;s+=.1) {
      const p=probe.point(car,s);
      const dist=Math.min(...walkable.map(r=>distance(p,r)));
      samples++;
      if(dist<0)inIsland++;
      centre=Math.min(centre,dist);
      // Five circles approximate a 5.4 x 2 m moving envelope. This is not a swept test for the bus.
      const f=probe.point(car,s+1.62),r=probe.point(car,s-1.62);
      const len=Math.hypot(f[0]-r[0],f[1]-r[1]);
      for(const along of [-1.7,-.85,0,.85,1.7]){
        const q=[0,1].map(i=>(f[i]+r[i])*.5+(f[i]-r[i])*along/len);
        body=Math.min(body,...walkable.map(ring=>distance(q,ring)-1));
      }
    }
  }
  return {samples,inIsland,minCentreM:+centre.toFixed(3),minBodyM:+body.toFixed(3)};
}
const stats={old:travel(before),current:travel(traffic),footprints:[]};
assert.equal(stats.current.inIsland,0);
assert.ok(stats.current.minBodyM>0);
for(const [i,edge] of traffic.edges.entries()){
  assert.deepEqual(edge.slice(0,7),before.edges[i].slice(0,7));
  if([2302,2295,2303,2299].includes(i)) {
    for(const p of decode(edge)) assert.equal(edge.rcApron(p),.036);
  } else if (i===2298) {
    const span=decode(edge);
    assert.equal(edge.rcApron(span[0]),0);
    assert.equal(edge.rcApron(span.at(-1)),.036);
  } else assert.equal(edge.rcApron,undefined);
}
for(const [id,chunk,index] of [[7009,23,24],[7051,23,25],[5880,22,12]]){
  const [height,p]=frontage[id], row=buildings[chunk][index],origin=route.at(50*chunk);
  assert.equal(row[1]/10,height);
  const original=Array.from({length:p.length/2},(_,i)=>world(p[2*i],p[2*i+1]));
  const ring=decode(row,2).map(([x,z])=>[x+origin.x,z+origin.z]);
  assert.equal(original.length,ring.length);
  const error=Math.max(...original.map(([x,z])=>Math.min(...ring.map(([a,b])=>Math.hypot(a-x,b-z)))));
  assert.ok(error<.001);
  let minRoad=Infinity;
  for(const road of roads.roads){
    const line=decode(road,6);
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,span=Math.hypot(dx,dz);
      if(Math.hypot(x-origin.x,z-origin.z)>span+110)continue;
      const n=Math.max(1,Math.ceil(span/.1));
      for(let j=0;j<=n;j++) minRoad=Math.min(minRoad,distance([x+dx*j/n,z+dz*j/n],ring)-road[1]/20);
    }
  }
  stats.footprints.push({id,height,vertices:ring.length,maxErrorMm:+(error*1000).toFixed(3),roadEdgeM:+minRoad.toFixed(3)});
  assert.ok(minRoad>=0);
}
console.log(JSON.stringify(stats,null,2));
