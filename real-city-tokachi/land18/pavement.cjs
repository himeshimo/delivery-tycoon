'use strict';
// Repeatable cross sections in metres. Samples test the model only, not surveyed dimensions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const context={assert,atob,console,window:{},S:{yaw:0,drive:false,air:false},links:[],staticAreas:[],Geography17:{frame:{tile:240}}};
for(const key of ['gsi','dem','infra','osm'])context[key.toUpperCase()]=require('../src/'+key+'.json');
const source=[
 'const {floor,round,max,min,atan2,hypot,abs,sin,cos,PI:pi,sqrt}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t,dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);',
 src('relief17r/data'),src('relief17r/main'),src('terrain').split('const landscapes')[0],
 src('world').split('const roofs=')[0],src('world').slice(src('world').indexOf('function overRoad'),src('world').indexOf('function landscape(')),
 src('land18/banks'),src('land18/joints'),src('land18/pavement'),src('cuts18/main'),src('routes18/data'),src('routes18/main'),
 src('rail011'),src('land18/seiryu'),src('bridges15')
];
// Continuous overlap, in plan, across all independently rendered pairs.
// Coordinates local to the first triangle keep the area test well-conditioned.
function audit(){
 Pavement18R.init();
 const edge=(p,q,x)=>(q[0]-p[0])*(x[1]-p[1])-(q[1]-p[1])*(x[0]-p[0]);
 function area(p,q){
  let poly=p;
  for(let k=0;k<3;k++){
   const a=q[k],b=q[(k+1)%3],parts=[];
   for(let i=0;i<poly.length;i++){
    const u=poly[i],v=poly[(i+1)%poly.length],h=edge(a,b,u),g=edge(a,b,v);
    if(h>=0)parts.push(u);
    if((h>0&&g<0)||(h<0&&g>0))parts.push([mix(u[0],v[0],h/(h-g)),mix(u[1],v[1],h/(h-g))])
   }
   poly=parts;
   if(parts.length<3)return 0
  }
  let sum=0;for(let i=2;i<poly.length;i++)sum+=edge(poly[0],poly[i-1],poly[i])/2;
  return abs(sum)
 }
 return Pavement18R.tiles.map(t=>{
  let total=0,maxCross=0,maxSlope=0,below=0,maxError=0,samples=0,pairs=0,suppressed=0;
  const triangles=t.faces.map(([a])=>a);
  for(let k=0;k<triangles.length;k++){
   const p=triangles[k];
   assert(p.every(v=>v.every(Number.isFinite)));
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),X=max(...xs),x=min(...xs),Z=max(...zs),z=min(...zs);
   for(let j=k+1;j<triangles.length;j++){
    const q=triangles[j];pairs++;
    if(q.every(v=>v[0]>=X)||q.every(v=>v[0]<=x)||q.every(v=>v[1]<=z)||q.every(v=>v[1]>=Z))continue;
    total+=area(p,q)
   }
   for(const v of p){
    const H=Pavement18R.height(v[0],v[1]);
    assert(Number.isFinite(H));
    maxError=max(maxError,abs(H-v[2]));below=max(below,ground(...v)-v[2]-.165);
    samples++
   }
  }
  for(const {legs} of t.arms)for(const {sections,r} of legs){
   const p=unpack(r[7]);
   split(p,(a,b)=>{if(Pavement18R.suppress(r,a,b))suppressed++});
   let prev;
   for(const [a,b] of sections){
    maxCross=max(maxCross,abs(a[2]-b[2])/dst(a,b));
    const c=a.map((v,i)=>(v+b[i])/2);
    if(prev)maxSlope=max(maxSlope,abs(prev[2]-c[2])/dst(prev,c));
    prev=c
   }
  }
  const row={name:t.n.at(-1),triangles:triangles.length,pairs,overlapM2:total,maxCross,maxSlope,below,maxError,samples,suppressed};
  console.log(JSON.stringify(row));
  assert(total<1e-8&&below<.001&&maxError<.001&&maxCross<=.02&&maxSlope<.10&&suppressed>0);
  return row
 })
}
vm.runInNewContext(source.join('\n')+'\n('+audit+')()',context);
