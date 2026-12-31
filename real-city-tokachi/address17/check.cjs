const fs=require('node:fs'), crypto=require('node:crypto');
const vm=require('node:vm'), assert=require('node:assert/strict'), path=require('node:path');
const src=path.resolve(__dirname,'../src');
const read=f=>fs.readFileSync(path.join(src,f),'utf8').replaceAll('\r\n','\n');
const main=read('address17/main.js');
const original=main.slice(main.indexOf('// 地図の上の点'),main.indexOf('\n\n  // 十勝側')+1).replace('class Places','export class Places');
assert.equal(crypto.createHash('sha256').update(original).digest('hex'),
  'cc9f199845fa7256ab53c63c805963b4350d668994a9383e6c45fc991f0f2937');
const {lookup,areas}=vm.runInNewContext(read('address17/data.js')+'\n'+main+'\n;({lookup:Address17.lookup,areas:AddressAreas17})');
const samples=[
  [208.6,192.1,'帯広市 西2条南12丁目'], [2996,354.5,'幕別町 札内北栄町'],
  [-2856,-1023.2,'帯広市 西17条南1丁目'], [-2981,-1039,'帯広市 西17条北1丁目'],
  [-112,3590.45,'帯広市 稲田町'], [1013.67,20900.23,'帯広市 泉町'],
  [4550.28,730.96,'幕別町 札内中央町'], [165.9,-1873.5,'音更町 木野大通西1丁目'],
  [2223,1077,'帯広市 （町字未確認）'],[-1e5,1,'住所データ外'],[0,1e6,'住所データ外'],
  [NaN,1,'住所データ外'],[0,Infinity,'住所データ外'],[null,null,'住所データ外']
];
for (const [x,z,name] of samples) assert.equal(lookup(x,z),name,'label '+x+','+z);

// Independent vector reference: non-zero winding sums, no Places grid or ray-hit code.
const shapes=areas.polygons.map(([name,rings])=>{
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const p of rings) for(let i=0;i<p.length;i+=2){
    left=Math.min(left,p[i]);right=Math.max(right,p[i]);
    top=Math.min(top,p[i+1]);bottom=Math.max(bottom,p[i+1]);
  }
  return {name,rings,left,right,top,bottom};
});
function reference(x,z){
  x*=100; z*=100;
  const names=new Set(), municipalities=new Set();
  let atEdge=false;
  for(const s of shapes) {
    if (x<s.left||x>s.right||z<s.top||z>s.bottom) continue;
    let winding=0,edge=false;
    for(const p of s.rings) for(let i=2;i<p.length;i+=2){
      const ax=p[i-2],az=p[i-1],bx=p[i],bz=p[i+1];
      const side=(bx-ax)*(z-az)-(x-ax)*(bz-az);
      if(Math.abs(side)<1e-6 && (x-ax)*(x-bx)<=0 && (z-az)*(z-bz)<=0) edge=true;
      if(az<=z && bz>z && side>0) winding++;
      if(az>z && bz<=z && side<0) winding--;
    }
    if(winding!==0||edge){ names.add(s.name);municipalities.add(s.name.split(' ')[0]); atEdge ||= edge; }
  }
  if(municipalities.size>1)return '市町村境界付近';
  if(names.size>1||atEdge)return [...municipalities][0]+'（町字境界付近）';
  return [...names][0]||'住所データ外';
}
let checked=0;
function verify(x,z) {
  const label=lookup(x,z);
  assert.equal(label,reference(x,z),'check '+x+','+z);
  checked++;
  return label;
}
const total=areas.rows.reduce((n,v,i)=>n+((i%2)?v:0),0);
let random=331;
function next(){random=(Math.imul(1664525,random)+1013904223)>>>0; return random/4294967296}
for(let i=0;i<total;i++){
  const x=areas.x+i%areas.nx*areas.cell, z=areas.z+Math.floor(i/areas.nx)*areas.cell;
  verify(x+areas.cell/2,z+areas.cell/2);
  verify(x+areas.cell*next(),z+areas.cell*next());
}
let vertices=0;
for(const s of shapes)for(const p of s.rings){
  const x=p[0]/100,z=p[1]/100;
  if (x>=areas.x && x<areas.x+areas.nx*areas.cell && z>=areas.z && z<areas.z+total/areas.nx*areas.cell) {
    verify(x,z);
    vertices++;
  }
}
const stores=JSON.parse(read('shops.json'));
for (const store of stores) assert.notEqual(verify(store.x,store.z),'住所データ外',store.name);
const route=JSON.parse(read('osm.json')).tour.points, names=new Set();
let km=0,points=0;
for(let i=2;i<route.length;i+=2){
  const ax=route[i-2]/10,az=route[i-1]/10,dx=route[i]/10-ax,dz=route[i+1]/10-az;
  const len=Math.hypot(dx,dz), steps=Math.max(1,Math.ceil(len));
  km+=len/1000;
  for(let j=i===2?0:1;j<=steps;j++){
    const name=verify(ax+dx*j/steps,az+dz*j/steps);
    assert.notEqual(name,'住所データ外');
    names.add(name); points++;
  }
}
for(const a of ['帯広市 川西町','帯広市 愛国町','帯広市 大正町','帯広市 幸福町','帯広市 泉町'])assert(names.has(a));
console.log(JSON.stringify({labels:samples.length,vectorComparisons:checked,gridCells:total,
   ringSamples:vertices,stores:stores.length,routeKm:+km.toFixed(3),routeSamples:points,routeLabels:names.size},null,2));
