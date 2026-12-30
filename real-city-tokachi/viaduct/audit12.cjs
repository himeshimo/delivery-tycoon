// Validate the shared viaduct against the same OSM rail & road data as the game.
// Run from the package root. No renderer, network or external JS dependencies.
const fs=require('node:fs'),read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const load=n=>JSON.parse(fs.readFileSync('src/'+n+'.json','utf8'));
const OSM=load('osm'),GSI=load('gsi'),DEM=load('dem'),INFRA=load('infra');
const js=read('geometry').split('const paintcache')[0].replace('T=THREE','T={}')+'\n'+read('terrain').split('const landscapes')[0]+'\n'+read('obihiro')+'\n'+read('world')+'\n'
+read('rail011').replace('return {railDeck,shadeMap}','return {railDeck,deck,uv,point,slice,railIds,W,E,East,Tower}').replace('strip(g,L,lod,span);','strip(g,L,lod,span);span.count=(span.count||0)+1;')
+'\n'+read('geometry').slice(read('geometry').indexOf('function local(g,'))+'\n'+`
const BANKS=[],metal=1,ivory=3; function registerTrack(){}function skip(){return false}function extraSkip(){return true}
indexWorld();
const S={drive:false},V12=viaduct12;
const piers=[],tracksAt=[],pcLegs=[];
let aboveRoad=0,headroom=Infinity,lower=null;
function clearance(x,y,z){
 if(y<-.61&&overRoad(x,z,0)){
  const d=railElevation(x,z)+y-roadElevation(x,z);aboveRoad++;
  if(d<headroom){headroom=d;lower=[x,y,z]}
 }
}
const g={offset:null,box(x,y,z,w,h,d,a,c){
 if(!Number.isFinite((this.offset||ground)(x,z)+y+w+h+d+a))throw Error('box');
 const [u,v]=V12.uv([x,z]);
 if(h>2.8&&y<0&&w>=1.05&&d>=1.05&&x>=-3246.9&&x<=1807.1)piers.push([x,z,w,d,a]);
 if(h===19&&abs(u-V12.Tower)<.01)pcLegs.push([u,v,w,d])
 if(y-h/2<-.61){
  const n=Math.ceil(max(w,d));
  for(let j=0;j<=n;j++)for(let side of [-.5,0,.5]){
   const i=w>d?j/n-.5:side,k=w>d?side:j/n-.5;
   clearance(x+i*w*cos(a)-k*d*sin(a),y-h/2,z+i*w*sin(a)+k*d*cos(a))
  }
 }
},sign(){},face(a,c,t){
 if(!Number.isFinite(a.flat().reduce((a,b)=>a+b,0)))throw Error('non-finite');
 for(let p of a)clearance(...p);
 if(a[0][1]<-.61)clearance(...a[0].map((n,i)=>(n+a[2][i])*.5))
},line(x,z,X,Z,w,y,c){if(!Number.isFinite(this.offset(x,z)+this.offset(X,Z)+w+y))throw Error('line')}};
for(const [,cell] of cells){
 for(let r of cell.t)if(V12.railIds.has(r[3])){
  rail011(g,...r,0);
  const [a,b]=r,n=Math.ceil(dst(a,b));
  for(let j=0;j<=n;j++)tracksAt.push(V12.uv(a.map((x,k)=>mix(x,b[k],j/n))));
 }
 for(let r of cell.r)if(r[2][0]===1371948639||r[2][0]===1371948640)bridge011(g,...r,0);
}
let blocked=piers.filter(([x,z,w,d,a])=>{
 for(let i of [-.5,-.25,0,.25,.5])for(let j of [-.5,-.25,0,.25,.5])if(overRoad(x+i*w*cos(a)-j*d*sin(a),z+i*w*sin(a)+j*d*cos(a),.3))return true;
 return false
});
const pieces=Array.from(V12.deck.values()).flat().sort((a,b)=>a.m-b.m);
const misses=pieces.filter(s=>s.count!==1),offDeck=[],thin=[];
let minEdge=Infinity,target=0;
for(const [u,v] of tracksAt){
 if(u>=V12.E&&u<=V12.East)continue;
 const span=pieces.find(s=>s.A.u-.001<=u&&s.B.u+.001>=u);
 if(!span){offDeck.push([u,v]);continue}
 const {A,B}=span,f=(u-A.u)/(B.u-A.u);
 const gap=min(v-mix(A.lo,B.lo,f),mix(A.hi,B.hi,f)-v);
 minEdge=min(minEdge,gap);target++;
 if(gap<1.8)thin.push([u,v,gap]);
}
const towerClash=[];
for(const [u,v,w,d] of pcLegs)for(const [U,V] of tracksAt)if(abs(u-U)<=w*.5+1&&abs(v-V)<d*.5+1.6)towerClash.push([U,V,u,v]);
const issues=misses.length+offDeck.length+thin.length+blocked.length+towerClash.length+abs(pcLegs.length-2)+(headroom<4?1:0);
const results={
 wayCount:V12.railIds.size,slabs:pieces.length,slabBuildErrors:misses.length,railSamples:target,offDeck:offDeck.length,edgeUnder1p8m:thin.length,minLateralInSection:minEdge,
 piers:piers.length,roadConflicts:blocked.length,towers:pcLegs.length,towerConflicts:towerClash.length,aboveRoad,headroom,lower,issues
};
console.log(JSON.stringify(results,null,2));
if(issues){console.log({misses:misses.slice(0,3),offDeck:offDeck.slice(0,3),thin:thin.slice(0,3),blocked,towerClash});process.exitCode=1}
`;
eval(js);
