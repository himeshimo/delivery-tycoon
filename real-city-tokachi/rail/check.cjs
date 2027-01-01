const fs=require('fs'),src=n=>fs.readFileSync('src/'+n+'.js','utf8'), INFRA=require('../src/infra.json'), D=require('./audit.json'), OSM=require('../src/osm.json'),DEM=require('../src/dem.json'),GSI=require('../src/gsi.json');
const js=src('geometry').split('const paintcache')[0].replace('T=THREE','T={}')+'\n'+src('terrain').split('const landscapes')[0]+'\n'+src('obihiro')+'\n'+src('world')+'\n'+src('rail011')+'\n'+src('geometry').slice(src('geometry').indexOf('function local(g,'))+'\n'+`
const BANKS=[],metal=1,ivory=3; function registerTrack(){}function skip(){return false}function extraSkip(){return true}
indexWorld()
const roadsById=new Map(OSM.roads.map(r=>[r[0],r]));
const S={drive:true};const routeSamples=[];
let J=1;function pp(s){
 s=clamp(s,0,pathLength);
 while(J<route.length-1&&route[J][2]<s)J++;
 while(J>1&&route[J-1][2]>s)J--;
 const a=route[J-1],b=route[J],t=(s-a[2])/(b[2]-a[2]);return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
for(let s=0;s<pathLength;s+=.5){
 let [x,z]=pp(s),p=pp(s-3),q=pp(s+7),a=atan2(q[1]-p[1],q[0]-p[0]);
 let [X,Z]=[x+sin(a)*1.54,z-cos(a)*1.54];
 let H=roadElevation(X,Z);
 routeSamples.push([s,X,Z,H,Math.abs(H-(routeSamples.at(-1)?.[3]??H)),roadElevation(x,z)-ground(x,z)]);
}
console.log('max vertical step every 0.5m',routeSamples.sort((a,b)=>b[4]-a[4]).slice(0,1));

S.drive=false;
let samples=[],count=0,records=0;
function pos(id,u){
 let p=unpack(roadsById.get(id).at(-1));
 for(let j=1;j<p.length;j++){
  let a=p[j-1],b=p[j],d=dst(a,b);
  if(u<=d+1e-3||j===p.length-1)return [mix(a[0],b[0],u/d),mix(a[1],b[1],u/d)];
  u-=d
 }
}
for(let [id,u,v] of D.water){
 if(!roadsById.has(id))continue;
 for(let j=0;j<=Math.ceil(v-u)+2;j++){
  let [x,z]=pos(id,mix(u,v,j/(Math.ceil(v-u)+2))),d=roadElevation(x,z,id)-ground(x,z);
  if(!roadsById.get(id)[1])continue;
  count++;samples.push([d,id,x,z]);
 }
}
console.log('gsi road samples',count,'smallest',samples.sort((a,b)=>a[0]-b[0]).slice(0,4));
let gp=[];
for(let [id,low,u,v] of D.overpasses){
 if(!roadsById.has(id)||!roadsById.get(id)[1]||!roadsById.get(low)?.[1])continue;
 let [x,z]=pos(id,u);gp.push([roadElevation(x,z,id)-roadElevation(x,z,low),id,low,x,z])
}
console.log('grade',gp.length,gp.sort((a,b)=>a[0]-b[0]).slice(0,7));
const sep=D.railroad.filter(([id,h,x,z,c])=>roadsById.get(h)?.[1]).map(([id,h,x,z,c])=>[Math.abs(railElevation(x,z,id)-roadElevation(x,z,h)),id,h,x,z,c]);
console.log('rail',sep.length,sep.sort((a,b)=>a[0]-b[0]).slice(0,6));
console.log('cross',INFRA.cross.map(([x,z])=>[x,z,roadElevation(x,z)-ground(x,z),railElevation(x,z)-ground(x,z)]))
const g={offset:undefined,box(x,y,z,w,h,d,a,color){let height=(this.offset||ground)(x,z);if(!Number.isFinite(height+y+w+h+d+a))throw Error('box');records++},sign(){},face(){},line(x,z,X,Z,w,y,c){if(!Number.isFinite(this.offset(x,z)+this.offset(X,Z)+w+y))throw Error('line');records++}};
let yes=0,rc=0;
for(let [key,cell] of cells) {
 for(let r of cell.r) if(bridge011(g,...r,0))yes++;
 for(let r of cell.t){rail011(g,...r,0);rc++}
}
console.log('rendered',yes,rc,records)
const Hmap=new Map(), edgeset=new Set(), issues=[];
for(const [i,x,z,X,Z,k,w,s] of INFRA.rows){
 for(let [u,v,h] of [[x,z,s[1]],[X,Z,s.at(-3)]]){const key=[u,v].join(':');Hmap.set(key,h)}
 edgeset.add([i,x,z,X,Z].join(':'));
}
for(const [i,k,w,n,on,m,s,p] of OSM.roads)for(let j=2;j<p.length;j+=2){
 const [x,z,X,Z]=p.slice(j-2,j+2).map(v=>v/10);
 if(edgeset.has([i,x,z,X,Z].join(':')))continue;
 for(let [u,v] of [[x,z],[X,Z]]){let h=Hmap.get([u,v].join(':'));if(h>1)issues.push([i,u,v,h])}
}
console.log('approach end discontinuities',issues.length,issues.slice(0,4));
let out=Object.fromEntries(Object.entries({gsi_vehicle_samples:samples,road_clearance:gp,rail_clearance:sep}).map(([k,v])=>[k,{count:v.length,min:v[0][0]}]));
out.crossing_edges_with_unmatched_endpoints=issues.length;out.tour_max_vertical_step_halfm=routeSamples[0][4];fs.writeFileSync('rail/vertical.json',JSON.stringify(out,null,2))
`;
eval(js);
