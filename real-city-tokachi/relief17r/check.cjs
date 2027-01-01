// Node-only structural regression. No browser, rendering libraries or network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),
    crypto=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const layer=name=>JSON.parse(read('src/'+name+'.json'));
const [DEM,INFRA,OSM,GSI]=['dem','infra','osm','gsi'].map(layer);
const meta=JSON.parse(read('relief17r/source.json'));
for(const name of ['dem','infra'])
 assert.equal(crypto.createHash('sha256').update(read('src/'+name+'.json')).digest('hex'),meta[name]);
const js=name=>read('src/'+name+'.js');
const testCommon=[
 'const {max,min,hypot,floor,sqrt,atan2,round,abs,cos,sin}=Math,pi=Math.PI,window={},S={drive:false},staticAreas=[];',
 'const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;',
 'const dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);',
 'const unpack=f=>Array.from({length:f.length/2},(_,j)=>[f[2*j]/10,f[2*j+1]/10]);',
 js('relief17r/data'),
 'if(!enabled){LOCAL_RELIEF_17R.nodes=""; LOCAL_RELIEF_17R.profiles=[]}',
 js('relief17r/main'),
 js('terrain').split('const landscapes')[0],
 js('rail011'),
 js('bridges15'),
 'return {S,ground,DEM_H,roadElevation,railElevation,relief17r,bridges15,unpack,profiles:LOCAL_RELIEF_17R.profiles};'
].join('\n');
const run=new Function('DEM','INFRA','OSM','enabled',testCommon);
const old=run(DEM,INFRA,OSM,false),now=run(DEM,INFRA,OSM,true);
const result={};
let touched=0;
for(let k=0;k<old.DEM_H.length;k++){
 assert(Number.isFinite(now.DEM_H[k]));if(old.DEM_H[k]!==now.DEM_H[k])touched++;
}
assert.equal(touched,meta.riverNodes+meta.ruralNodes);
result.gridNodes=touched;
const changed=(x,z)=>now.ground(x,z)-old.ground(x,z);
for(const f of [...GSI.b.map(e=>e[1]),...OSM.farms]){
 const X=[],Z=[];
 for(let i=0;i<f.length;i+=2){X.push(f[i]/10);Z.push(f[i+1]/10)}
 for(let j=max0(Math.floor((Math.min(...Z)-DEM.z)/10));j<=Math.min(DEM.nz-1,Math.ceil((Math.max(...Z)-DEM.z)/10));j++)
 for(let i=max0(Math.floor((Math.min(...X)-DEM.x)/10));i<=Math.min(DEM.nx-1,Math.ceil((Math.max(...X)-DEM.x)/10));i++)
  assert.equal(now.DEM_H[j*DEM.nx+i],old.DEM_H[j*DEM.nx+i],'building grade');
}
function max0(n){return Math.max(n,0)}
result.protected=[GSI.b.length,OSM.farms.length];
const max=(p,v)=>Math.max(Math.abs(v),p);
let railDiff=0,railSamples=0;
function along(q,step,fn){
 for(let j=1;j<q.length;j++){
  const [a,b]=q[j-1],[x,z]=q[j],len=Math.hypot(x-a,z-b),n=Math.ceil(len/step);
  if(!n)continue;
  if(j===1)fn(a,b,0);
  for(let k=1;k<=n;k++)fn(a+(x-a)*k/n,b+(z-b)*k/n,len/n)
 }
}
for(const [id,_,f] of OSM.rails)along(now.unpack(f),1,(x,z)=>{
  railDiff=max(railDiff,now.railElevation(x,z,id)-old.railElevation(x,z,id));railSamples++
});
result.rails={railSamples,railDiff};
assert.equal(railDiff,0);
const paths=new Map(OSM.roads.map(r=>[r[0],r]));

function gradients(tag,list,step=1){
 const values=[];
 for(const fn of [old,now]){
  const d=[];
  for(const [id,q] of list){
   let prev;
   along(q,step,(x,z,t)=>{
    const y=fn.roadElevation(x,z,id);
    assert(Number.isFinite(y));
    if(t){d.push(Math.abs(y-prev)/t)}
    prev=y;
   });
  }
  d.sort((a,b)=>a-b);
  values.push([d.length,...[.95,.99,1].map(f=>+(d[Math.floor((d.length-1)*f)]*100).toFixed(3))]);
 }
 result[tag]=values;
}
for(const [name,ids] of Object.entries({
  tokachi:[1354861095,177181808,177181845,177181840,177181804,177181936],
  satsunai:[1371940175,1349176172,1349176167,177735249,177735250,463809942,1349176169,1371940174],
  bypass:OSM.roads.filter(r=>r[6]==='E60;236').map(r=>r[0])
}))gradients(name,ids.map(i=>[i,now.unpack(paths.get(i)[7])]));
const pct=n=>+n.toFixed(3);
let knots=new Map(),maxJoin=0,changedHeights=0,under=0,higherBed=0,deckNodes=0,lowest=Infinity;
for(const [rid,[id,x,z,X,Z,k,w,orig]] of INFRA.rows.entries()){
 const p=now.relief17r.profile(rid,orig),d=Math.hypot(X-x,Z-z);
 for(let i=0;i<p.length;i+=4){
  assert.equal(p[i+3],orig[i+3]);
  if(!i||i+4===p.length){
   const key=!i?[x,z]:[X,Z],tag=key.join(','),diff=p[i+2]-orig[i+2];
   if(knots.has(tag))maxJoin=max(maxJoin,knots.get(tag)-diff);else knots.set(tag,diff)
  }
  if(p[i+3]||i&&p[i-1]){
   assert(p[i+2]>=orig[i+2],'lowered deck');deckNodes++;
  }
  if(!k||!p[i+1])continue;
  const a=x+(X-x)*p[i]/100/d,b=z+(Z-z)*p[i]/100/d;
  const t=changed(a,b),h=p[i+2]/100-now.ground(a,b);
  if(p[i+1]!==orig[i+1])changedHeights++;
  if(t>.005&&p[i+1]>=30&&h<.03)under++;
  if(t>.005&&p[i+3]>1){higherBed++;lowest=Math.min(lowest,h)}
 }
}
result.profiles={count:now.profiles.length,changedHeights,deckNodes,maxJoin_cm:maxJoin,under,higherBed,lowest};
result.banks=[];
for(const [tag,x,z,dx,dz] of [['十勝川右岸',-120,-1730,0,1],['十勝川左岸',430,-2140,0,1],
 ['札内川左岸',2070,-260,1,0],['札内川右岸',2820,-85,1,0]]){
 const one=fn=>{
  const samples=Array.from({length:17},(_,i)=>fn.ground(x+(i-8)*10*dx,z+(i-8)*10*dz));
  const idx=samples.indexOf(Math.max(...samples));
  return [x+(idx-8)*10*dx,z+(idx-8)*10*dz,pct(samples[idx]),pct(samples[idx]-Math.min(...samples))];
 };
 result.banks.push([tag,one(old),one(now)])
}
let ruralCount=0,peak=0;
along(now.unpack(OSM.tour.points),1,(x,z,t)=>{
 if(z<5400||z>19900)return;
 const dy=Math.abs(changed(x,z));
 if(dy>.001)ruralCount++;
 if(dy>peak)peak=dy
});
result.rural={ruralCount,peak:pct(peak)};

const audit=JSON.parse(read('rail/audit.json'));
function position(id,s){
 const q=now.unpack(paths.get(id)[7]);
 for(let i=1;i<q.length;i++){
  const [a,b]=q[i-1],[x,z]=q[i],d=Math.hypot(x-a,z-b);
  if(!d)continue;
  if(s<d||i+1===q.length)return [a+(x-a)*s/d,b+(z-b)*s/d];
  s-=d
 }
 throw Error('road sample')
}
function gap(name,pairs){
 const delta=pairs.map(([a,b])=>b-a);
 result[name]={n:pairs.length,oldMin:pct(Math.min(...pairs.map(p=>p[0]))),
  newMin:pct(Math.min(...pairs.map(p=>p[1]))),lowestChange:pct(Math.min(...delta))};
}
const heights=(id,x,z,fn)=>fn.roadElevation(x,z,id);
const valid=id=>paths.get(id)?.[1]>0;
gap('overpasses',audit.overpasses.filter(([i,j])=>valid(i)&&valid(j)).map(([i,j,s])=>{
 const [x,z]=position(i,s);
 return [old,now].map(fn=>heights(i,x,z,fn)-heights(j,x,z,fn))
}));
gap('railCrossings',audit.railroad.filter(([i,j])=>valid(j)).map(([i,j,x,z])=>
 [old,now].map(fn=>Math.abs(fn.railElevation(x,z,i)-heights(j,x,z,fn)))));
const water=[];
for(const [id,s,e] of audit.water){
 if(!valid(id))continue;
 for(let j=s;j<=e;j+=1){
  const [x,z]=position(id,j);
  water.push([old,now].map(fn=>heights(id,x,z,fn)-fn.ground(x,z)+.95))
 }
}
gap('roadOverWater',water);
assert(result.overpasses.newMin>6&&result.railCrossings.newMin>6&&result.roadOverWater.newMin>1.6);
assert.equal(maxJoin,0);
assert.equal(under,0);
assert(lowest>5);
for(const id of ['tokachi','satsunai','bypass'])assert(result[id][0].at(-1)>result[id][1].at(-1));

const centre=now.unpack(OSM.tour.points);
let length=0;
for(let i=0;i<centre.length;i++){
 if(i)length+=Math.hypot(centre[i][0]-centre[i-1][0],centre[i][1]-centre[i-1][1]);
 centre[i][2]=length
}
function sample(s){
 let lo=0,hi=centre.length-1;
 s=Math.min(length,Math.max(0,s));
 while(lo+1<hi){
  const mid=(lo+hi)>>1;
  if(centre[mid][2]<s)lo=mid;else hi=mid
 }
 const [a,b,t]=centre[lo],[x,z,u]=centre[hi];
 return [a+(x-a)*(s-t)/(u-t),b+(z-b)*(s-t)/(u-t)]
}
result.airportLane=[old,now].map(fn=>{
 fn.S.drive=true;
 const rises=[];
 let prev;
 for(let s=0;s<=length;s+=.5){
  const [x,z]=sample(s),[a,b]=sample(s-3),[c,d]=sample(s+7),alpha=Math.atan2(d-b,c-a);
  const offset=1.54*Math.min(1,Math.max((s-151)/9,0))*Math.min(1,Math.max((24580-s)/10,0));
  const y=fn.roadElevation(x+offset*Math.sin(alpha),z-offset*Math.cos(alpha));
  if(s)rises.push(Math.abs(y-prev));prev=y
 }
 fn.S.drive=false;
 rises.sort((a,b)=>a-b);
 return [rises.length,pct(rises[Math.floor(rises.length*.99)]),pct(rises.at(-1))]
});

// Clip walkways against the same triangular samples used by the terrain and
// check every resulting face at its centroid. No fake flat strip across the levee.
let faces=0,clipCount=0,error=0;
const batch={face(pts){
 if(pts.length!==3)return;
 const x=pts.reduce((s,p)=>s+p[0]/3,0),z=pts.reduce((s,p)=>s+p[2]/3,0);
 const mean=pts.reduce((s,p)=>s+now.ground(p[0],p[2])/3,0);
 error=max(error,mean-now.ground(x,z));faces++
}};
for(const r of OSM.roads){
 if(r[1]||r[5])continue;
 const q=now.unpack(r[7]);
 for(let i=1;i<q.length;i++){
  const [x,z]=q[i-1],[X,Z]=q[i],d=Math.hypot(X-x,Z-z);
  if(d<.05||d>160)continue;
  const L={line(){},point(u,v){return [x+(X-x)*u/d-(Z-z)*v/d,z+(Z-z)*u/d+(X-x)*v/d]}};
  const first=faces;now.relief17r.path(batch,L,x,z,d,r[2],0xcccccc);
  if(faces>first)clipCount++
 }
}
assert(faces>0&&error<1e-6);
result.paths={clipCount,faces,maxCentroidError_m:+error.toFixed(7)};

// Exercise the E60 and west rail earthworks with the production street index.
// Include every footprint, even those replaced by custom landmark batches.
const world=js('world');
const source=[
 "const Geography17={frame:{tile:210}},ivory=0,metal=0,railwater17={at:()=>false};",
 world.slice(world.indexOf('const cells='),world.indexOf('const roofs=')),
 world.slice(world.indexOf('function overRoad('),world.indexOf('function landscape(')),
 js('clearance'),js('geometry').slice(js('geometry').indexOf('function local(g,')),
 "return {cells,add,bounds,registerTrack,split,rail011,bridge011};"
];
const batchRun=new Function('DEM','INFRA','OSM','enabled',testCommon.slice(0,testCommon.indexOf('return {S,ground'))+source.join('\n'));
const H=batchRun(DEM,INFRA,OSM,true);
for(const r of OSM.roads)H.split(now.unpack(r[7]),(a,b)=>H.add((a[0]+b[0])/2,(a[1]+b[1])/2,'r',[a,b,r]));
for(const [id,e,f] of OSM.rails)H.split(now.unpack(f),(a,b)=>{H.registerTrack(a,b,id);H.add(...a,'t',[a,b,e,id])});
for(const f of [...GSI.b.map(t=>t[1]),...OSM.farms]){
 const a=H.bounds(f);H.add(a[0],a[1],'b',a);
}
let fill=0,side=0;
const mesh={
 box(){},line(){},sign(){},
 face(pts,tint){
  if(tint===0x788753)side++;
  else if(tint===0x81825d)fill++;
  else return;
  assert(pts.flat().every(Number.isFinite));
  assert(pts[0][1]>=pts[1][1]&&pts[3][1]>=pts[2][1]);
  for(const [x,y,z] of [pts[1],pts[2]])assert(y<=now.ground(x,z)-.28)
 }
};
for(const c of H.cells.values()){
 for(const r of c.r)if(r[2][6]==='E60;236')H.bridge011(mesh,...r,0);
 for(const r of c.t)if(r[3]===174716899&&r[0][0]>-4075&&r[1][0]>-4075)H.rail011(mesh,...r,0)
}
assert(fill>0&&side>0);
result.toes={rail:fill,road:side};

const out=JSON.stringify(result,null,2)+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(path.join(__dirname,'validation.json'),out);
else assert.deepEqual(result,JSON.parse(read('relief17r/validation.json')));
console.log(out);
