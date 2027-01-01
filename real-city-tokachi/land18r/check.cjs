'use strict';
// No network or npm dependency for the default, restored-checkout test.
// A second mode also accepts the reference DEM1A PNGs and the legacy source.
// It uses Sharp solely to decode lossless RGB elevation samples.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const filepath=name=>__dirname+'/../src/'+name;
const read=file=>fs.readFileSync(filepath(file+'.js'),'utf8');
const fmt=x=>+x.toFixed(3),avg=a=>fmt(a.reduce((s,x)=>s+x,0)/a.length);
const sha256=s=>createHash('sha256').update(s).digest('hex');
function load(text){
 const source=[
  'const {floor,round,max,min,atan2,hypot,abs,sin,cos,PI:pi,sqrt}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t,dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);',
  read('relief17r/data'),read('relief17r/main'),read('terrain').split('const landscapes')[0],
  read('world').split('const roofs=')[0],read('geometry').split('function local(g,x,z,a){').length>1?
   'function local(g,x,z,a){'+read('geometry').split('function local(g,x,z,a){')[1].split('\n}')[0]+'\n}':'',
  'const original=DEM_H.slice();',
  'function before(x,z){'+read('terrain').split('function datum18(x,z){')[1].split('\n}')[0].replace('DEM_H','original')+'\n}',
  text,
  '({accessNear:Levees18.accessNear,lines:Levees18.lines,ground,before,unpack,split,dst,install:Levees18.install,areas:staticAreas})'
 ];
 const context={atob,staticAreas:[],Geography17:{frame:{tile:240}},
  nature16:{grass(){}},overRoad:()=>false,tree(){}};
 for(const key of ['gsi','dem','osm'])context[key.toUpperCase()]=require(filepath(key+'.json'));
 return Object.assign(vm.runInNewContext(source.join('\n'),context),{OSM:context.OSM,GSI:context.GSI})
}
function inspect({accessNear,lines,ground,before,unpack,split,dst,areas,install,OSM,GSI}){
 const profile=lines.map(({name,path},i)=>{
  const drops=[],slopes=[],widths=[];
  let last;
  for(const p of path){
   const {x,z,dx,dz,u,weight}=p,y=ground(x,z);
   assert(Number.isFinite(y));
   if(last)slopes.push(Math.abs(y-last.y)/(u-last.u));
   last={u,y};
   if(weight<.95)continue;
   const v=i===2?24:-24;
   drops.push(y-ground(x-v*dz,z+v*dx));
   widths.push(p.left.w+p.right.w);
  }
  assert(avg(drops)>2.9);
  return {name,length:fmt(path.at(-1).u),samples:drops.length,meanWidth:avg(widths),meanDrop24:avg(drops),maxGradePct:fmt(100*Math.max(...slopes))}
 });
 let corners=0,track=0,terrainError=0,faces=0,treads=0;
 function protect(x,z){terrainError=Math.max(terrainError,Math.abs(ground(x,z)-before(x,z)))}
 for(const [,foot] of GSI.b)for(const [x,z] of unpack(foot)){protect(x,z);corners++}
 for(const [,,f] of OSM.rails)split(unpack(f),(a,b)=>{
  const n=Math.ceil(dst(a,b));if(!n)return;
  for(let j=0;j<=n;j++){protect(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n);track++}
 });
 assert(terrainError<.001);
 const bankCells=new Map();
 function index(a,b,c){
  const xs=[a[0],b[0],c[0]],zs=[a[2],b[2],c[2]];
  for(let i=Math.floor(Math.min(...xs)/4);i<=Math.floor(Math.max(...xs)/4);i++)
   for(let j=Math.floor(Math.min(...zs)/4);j<=Math.floor(Math.max(...zs)/4);j++){
    const key=1e5*i+j;
    if(!bankCells.has(key))bankCells.set(key,[]);
    bankCells.get(key).push([a,b,c])
   }
 }
 function skin(x,z){
  let y=-Infinity;
  const cell=bankCells.get(Math.floor(x/4)*1e5+Math.floor(z/4));
  if(!cell)return y;
  const area=(a,b)=>(a[0]-x)*(b[2]-z)-(a[2]-z)*(b[0]-x);
  for(const [a,b,c] of cell){
   const A=area(b,c),B=area(c,a),C=area(a,b),sum=A+B+C;
   if(Math.abs(sum)>1e-8&&Math.min(A/sum,B/sum,C/sum)>=-1e-6)y=Math.max(y,(A*a[1]+B*b[1]+C*c[1])/sum)
  }
  return y
 }
 install();
 for(const {fn} of areas)fn({
  face(vertices,color,tex){assert(vertices.every(v=>v.every(Number.isFinite)));faces++;
   if(tex>=0){const [a,b,c,d]=vertices;index(a,b,c);index(a,c,d)}
  },
  box(...p){assert(p.every(Number.isFinite));if(p[5]===2.61)treads++},
  pole(...p){assert(p.every(Number.isFinite))}
 });
 assert(treads===44&&faces>30000);
 const access=[208941324,208941772,545934594,545494980,545494981,545494986,555345448,
   208941657,557688155,177735206,208941164,177523593,545023177,545023181,1562653875,
   208940120,204930555,204930685,557687899,545861369,1354884279,1366385370,
   177523763,558018501].map(id=>{
  const r=OSM.roads.find(r=>r[0]===id),f=unpack(r[7]),half=r[2]/2;
  // Limit the sampled run to the same portion as the access berm.
  if(id===177523593)f.splice(0,f.length-3);
  if([545023177,545023181,1562653875].includes(id))f.splice(5);
  if(id===545861369)f.splice(0,2);
  const diffs=[],edge=[[Infinity,-Infinity],[Infinity,-Infinity]];
  let cross=0;const skinGap=[Infinity,Infinity],hits=[0,0],over=[0,0];
  for(let j=1;j<f.length;j++){
   const a=f[j-1],b=f[j],length=dst(a,b),n=Math.ceil(length*4);
   const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
   const at=(u,v)=>ground(a[0]+dx*u-dz*v,a[1]+dz*u+dx*v);
   const cell=accessNear(...a,...b)?1.2:6,step=(length+.24)/Math.ceil((length+.24)/cell);
   let y=ground(...a);
   for(let k=1;k<=n;k++){
    const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,Y=ground(x,z);
    diffs.push(Math.abs(Y-y)/(length/n));y=Y;
    // Isolate the two edges of an untrimmed Nambu strip. Test the
    // interpolation error against the analytical bank, before mesh recess.
    const u=length*k/n,t=(u+.12)/step,n0=Math.floor(t),f0=n0*step-.12;
    const edges=[-half,half].map((v,i)=>{
     const dh=at(f0,v)*(1-t+n0)+at(f0+step,v)*(t-n0)-at(u,v);
     edge[i][0]=Math.min(edge[i][0],dh);edge[i][1]=Math.max(edge[i][1],dh);
     const top=skin(x-dz*v,z+dx*v);
     if(Number.isFinite(top)){
      const gap=dh+at(u,v)+.078+r[1]*.001-top;
      skinGap[i]=Math.min(skinGap[i],gap);hits[i]++;if(gap<0)over[i]++
     }
     return at(u,v)
    });
    cross=Math.max(cross,Math.abs(edges[0]-edges[1])/r[2]);
   }
  }
  diffs.sort((a,b)=>a-b);
  assert(diffs.at(-1)<.11);
  assert(over.every(v=>v===0));
  return {way:id,count:diffs.length,p95Pct:fmt(100*diffs[Math.floor(.95*diffs.length)]),
   maxPct:fmt(100*diffs.at(-1)),maxAcrossPct:fmt(100*cross),edgeDelta:edge.map(side=>side.map(fmt)),hits,over,skinGap:skinGap.map(fmt)}
 });
 return {profile,protected:{footprints:GSI.b.length,corners,track,maxChange:terrainError},access,faces,treads}
}
async function raster(directory){
 const sharp=require('sharp'),map=new Map(),raw=createHash('sha256');
 const ids=['117668:90-91','117669:90-92','117670:91-93','117671:92-94','117672:93-94','117673:94-95','117674:92,94-95',
  '117675:92,94-95','117676:94-95','117677:94-95','117678:109-110','117679:109-110','117680:107-110',
  '117681:107-109','117682:100-103','117683:98-102','117684:99','117685:100-104','117686:100-104'];
 for(const s of ids){
  const [i,ranges]=s.split(':');
  for(const range of ranges.split(',')){
   const [a,b=a]=range.split('-').map(Number);
   for(let j=48100+a;j<=48100+b;j++){
    const buf=fs.readFileSync(directory+'/'+i+'_'+j+'.png');
    raw.update(buf);
    const rgb=await sharp(buf).removeAlpha().raw().toBuffer();
    assert.equal(rgb.length,196608);map.set(i*1e6+j,rgb)
   }
  }
 }
 assert.equal(map.size,56);
 function value(i,j){
  const rgb=map.get((i>>8)*1e6+(j>>8));if(!rgb)return NaN;
  const a=rgb.readUIntBE(3*((i&255)+256*(j&255)),3);
  return a===8388608?NaN:(a>8388608?a-16777216:a)*.01
 }
 function sample(x,z){
  const u=(323.2+x/81650)/360*33554432-.5;
  const v=(1-Math.asinh(Math.tan((42.92-z/111094)*Math.PI/180))/Math.PI)*16777216-.5;
  const a=Math.floor(u),b=Math.floor(v),l=u-a,m=v-b;
  return ((1-l)*value(a,b)+l*value(a+1,b))*(1-m)+((1-l)*value(a,b+1)+l*value(a+1,b+1))*m
 }
 return {tilesSha256:raw.digest('hex'),count:map.size,sample}
}
async function compare(model,folder,source){
 const {tilesSha256,count,sample}=await raster(folder);
 const code=fs.readFileSync(source,'utf8').replaceAll('\r\n','\n');
 assert.equal(sha256(code),'e21cb024576c87ef60ab637cd776a9479d59bd7946652f016cc62cae0cc75f18');
 const old=load(code);
 const profile=model.lines.map(({name,path},i)=>{
  const crest=[[],[]],drops=[[],[],[]],all=[[],[]];
  for(const {weight,x,z,dx,dz} of path){
   if(weight<.95)continue;
   const section=[sample,old.ground,model.ground].map(f=>[-30,-24,-18,-12,-8,-4,0,4,8,12,18,24,30].map(v=>f(x-v*dz,z+v*dx)));
   const at=i===2?11:1;
   if(!Number.isFinite(section[0][6])||!Number.isFinite(section[0][at]))continue;
   for(let j=0;j<3;j++){
    const a=section[j],ref=section[0];
    drops[j].push(a[6]-a[at]);
    if(!j)continue;
    crest[j-1].push(Math.abs(a[6]-ref[6]));
    a.forEach((y,k)=>{if(Number.isFinite(ref[k]))all[j-1].push(Math.abs(y-ref[k]))})
   }
  }
  return {name,sections:crest[0].length,meanDrop24:drops.map(avg),crestMAE:crest.map(avg),crossMAE:all.map(avg),pairedSamples:all[0].length}
 });
 return {tilesSha256,count,profile}
}
(async()=>{
 const m=load(read('land18/banks')),result={model:inspect(m)};
 if(process.argv.length>2)result.reference=await compare(m,process.argv[2],process.argv[3]);
 console.log(JSON.stringify(result,null,2))
})().catch(e=>{console.error(e);process.exitCode=1});
