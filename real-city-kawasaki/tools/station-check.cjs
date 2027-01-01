// Intersect small oriented test boxes with the actual merged station triangles.
// This is for the bundled local map only. It does not certify real clearances.
'use strict';
const T=require('../vendor/three.min.js'),osm=require('../data/osm.json'),buildings=require('../data/plateau.json').buildings;
const Geo=require('./prepare.js'),dem=require('../data/dem.json'),Landscape=require('../landscape.js'),rail=require('../railway.js');
const bundle=Geo.prepare(osm,dem,require('../data/plateau.json'));
const {width:w,stats}=require('../integrity.js').prepare(bundle,buildings);
if(!stats.active)throw Error('This test requires the packaged GIS data.');
const {H}=Landscape.prepare(osm,dem,w,Geo);
const equipped=process.argv.includes('--stations');
global.window=equipped?{StationSystems03:true,Escalator03:true}:{};
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
require('../station-art.js');require('../passage.js');require('../stations.js');
const scene=new T.Scene();
const stations=window.Stations.create({T,scene,osm,H,w,buildings});
if(equipped){
 // Independent expected gate centres. Check fixed station meshes before adding props.
 const layouts={south:[.88,2.69,2,2],north:[2.96,3.24,2,1],jr:[6.49,4.25,3,6],
  shuku:[3.22,5.5,1,1],od:[0,3.67,3,3]};
 const meshes=[], ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),.02,1.43);
 scene.updateMatrixWorld(true);
 scene.traverse(m=>{if(m.isMesh&&!m.material.transparent)meshes.push(m)});
 let points=0;
 for(const h of stations.halls){
  const [u,v,n,m]=layouts[h.id];
  for(let i=-n;i<=m;i++){
   const x=u+(h.id==='shuku'?i*1.28:i*.9+Math.sign(i)*.175)+(h.id==='jr'&&i===-n?-.175:0);
   for(let j=-8;j<=13;j++){
    const [e,N,z]=h.f(x,v+j*.2);ray.ray.origin.set(e,z+.39,-N);
    if(ray.intersectObjects(meshes,false).length)throw Error('Station obstructs gate '+[h.id,i,j]);
    points++
   }
  }
 }
 if(points!==29*22||stations.displays.length!==8)throw Error('Missing station anchors');
 console.log('Gate centres tested',points,'positions')
}
const key=(i,j)=>i*1024+j;
const bins=new Map(),floor=x=>Math.floor(x/5);
let count=0;
scene.traverse(m=>{
 if(!m.geometry)return;
 const g=m.geometry,p=g.attributes.position,points=Array.from({length:p.count},(_,i)=>[p.getX(i),-p.getZ(i),p.getY(i)]);
 for(let i=0;i<g.index.count;i+=3){
  const pts=[0,1,2].map(j=>points[g.index.getX(i+j)]);
  const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),z=pts.map(p=>p[2]);
  const triangle={pts,lo:Math.min(...z),hi:Math.max(...z)};
  count++;
  for(let a=floor(Math.min(...x)-2);a<=floor(Math.max(...x)+2);a++)
   for(let b=floor(Math.min(...y)-2);b<=floor(Math.max(...y)+2);b++){
    const k=key(a,b);if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(triangle);
   }
 }
});
if(!count)throw Error('Station meshes failed to build.');
console.log('Station triangles',count);
const {hypot,ceil}=Math;
for(const kind of ['rails','roads']){
 const train=kind==='rails',height=train?4.2:2.3,half=train?1.45:.92;
 const box=new T.Box3(new T.Vector3(-.48,-half,.18),new T.Vector3(.48,half,height));
 const tri=new T.Triangle();
 let hits=0,samples=0;
 for(const [index,r] of osm[kind].entries()){
  if(!train&&!Geo.drivable(r)||r.tunnel)continue;
  let p=r.p,hit=0,details=[];
  for(let k=2;k<p.length;k+=2){
   const dx=p[k]-p[k-2],dy=p[k+1]-p[k-1],len=hypot(dx,dy),a=dx/len,b=dy/len,n=ceil(len/.94);
   for(let j=0;j<n;j++){
    const x=p[k-2]+(j+.5)*dx/n,y=p[k-1]+(j+.5)*dy/n;
    const list=bins.get(key(floor(x),floor(y)));
    if(!list)continue;
    const z=train?rail.railHeight(r,x,y,H):H(x,y);
    samples++;
    for(const t of list){
     if(z+.18>t.hi||z+height<t.lo)continue;
     for(let i=0;i<3;i++){
      const [X,Y,Z]=t.pts[i];
      [tri.a,tri.b,tri.c][i].set((X-x)*a+(Y-y)*b,(Y-y)*a-(X-x)*b,Z-z);
     }
     if(box.intersectsTriangle(tri)){
      if(hit<2)details.push([x,y,z,t.lo,t.hi].map(v=>+v.toFixed(2)));
      hit++;hits++;break;
     }
    }
   }
  }
  if(hit)console.log(kind,index,r.id,'samples hitting geometry',hit,'[x,y,base,zMin,zMax]',JSON.stringify(details))
 }
 console.log(kind,'samples',samples,'hits',hits);
 if(hits)process.exitCode=1;
}
