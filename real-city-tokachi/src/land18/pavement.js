// 0.1.8-R. Each approach replaces a finite set of OSM edges. Adjacent
// carriageways share a transverse seam, a single centre fan and a height
// sampler. The lower river path and grade-separated crossings keep their IDs.
const Pavement18R=(()=>{
 const asphalt=0x676e76,paint=0xe6e3d6,bed=.082;
 const points=new Map(),seen=new Set(),tiles=[],cells18=new Map();
 const tag=(p,q)=>[pk(...p),pk(...q)].sort().join('/');
 const combine=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const at=(p,a,d,v=0)=>[p[0]+cos(a)*d-sin(a)*v,p[1]+sin(a)*d+cos(a)*v];
 const bin=(x,z)=>floor(x/12)*1e4+floor(z/12);
 // Bearing from the bridge axis, mouth station, lane pairs. Signed counts
 // start at the first (+) or last (-) mapped vertex and point away from plaza.
 const plans=[
  [[0,15,[1354861095,1,'t-'],[177181936,-1,'t+']],
   [1.553,15,[177181697,3],[491730775,-4]],
   [3.12,24,[199980069,2],[177181946,-2]],
   [4.025,28,[177181769,2],[177181724,-2]]],
  [[0,13,[1349176167,2,'w-'],[463809940,-2,'w+']],
   [1.68,14,[1371940173,1],[1371940172,-1]],
   [3.18,14,[1371940174,1],[1371940175,-1]]],
  [[0,12,[177735250,3],[463809468,-4]],
   [1.363,12,[162558414,-3]],
   [pi,18,'east'],
   [4.525,12,[174726892,-2]]],
  [[0,13,[115706654,3,'s-'],[463810731,-3,'s+']],
   [1.881,14,[1371944219,2],[1371944218,-3]],
   [3.54,14,[199980068,3],[1371944229,-4]],
   [5.061,14,[1371944209,2],[1371944214,-2]]]
 ];
 const interior=[199980070,738683301,738683302,174716920,1349176169,1349176170,1349176172,
  1371944212,1371944213,1371944215,1371944216,1371944217];
 const walks=new Set([545494801,545494982,902244334,902245059,902245060,557687883,545861298]);
 function suppress(r,a,b){
  // Former elevated footway ribbons traversed the traffic lanes.
  // Walkways, crossings and return kerbs are owned by the new approach.
  if(!r[1]&&walks.has(r[0]))return true;
  if(!points.has(r[0]))return false;
  return seen.has(tag(a,b))
 }
 function hide(p,q){split([p,q],(a,b)=>seen.add(tag(a,b)))}
 function triangle(tile,p,q,r,tex=0){
  const det=cross(p,q,r);
  if(abs(det)<1e-7)return;
  const face=det>0?[p,q,r]:[p,r,q];
  if(tile)tile.faces.push([face,tex]);
  const xs=face.map(p=>floor(p[0]/12)),zs=face.map(p=>floor(p[1]/12));
  for(let i=min(...xs);i<=max(...xs);i++)for(let j=min(...zs);j<=max(...zs);j++){
   const key=i*1e4+j;
   if(!cells18.has(key))cells18.set(key,[]);
   cells18.get(key).push(face)
  }
 }
 function height(x,z,id){
  if(z>2270||z< -2240||x< -85||x>3130||id!=null&&!points.has(id))return;
  const list=cells18.get(bin(x,z));if(!list)return;
  const p=[x,z];
  for(const [a,b,c] of list){
   const s=cross(a,b,p),t=cross(b,c,p),u=cross(c,a,p);
   if(min(s,t,u)>=-1e-6)return (s*c[2]+t*a[2]+u*b[2])/(s+t+u)
  }
 }
 function bridgeEdge(code){
  const minus=code[1]==='-'?-1:1;
  const b=code[0]==='t'?bridges15.tok:code[0]==='w'?bridges15.sat:Seiryu18;
  const centre=b===Seiryu18?7.175:b.main?6.85:5.24,w=b===Seiryu18?8.75:8.14;
  const u=b===Seiryu18?-b.lead:-b.inset;
  return [-1,1].map(s=>{const v=centre*minus+s*w/2;return [...b.point(u,v),b.grade(u,v)]})
 }
 function leg(tile,angle,station,[id,count,deck]){
  const r=points.get(id),width=r[2],q=unpack(r[7]);
  if(count<0)q.reverse();
  for(let i=1;i<=abs(count);i++)hide(q[i-1],q[i]);
  // Project OSM survey points onto the mouth normal. Transverse offsets
  // change steering only; height is evaluated on the centreline.
  const stations=q.slice(0,abs(count)+1).map(([x,z])=>{
   const X=x-tile.o[0],Z=z-tile.o[1];
   return [cos(angle)*X+sin(angle)*Z,cos(angle)*Z-sin(angle)*X]
  });
  const [d,v]=stations.at(-1),[D,V]=stations.at(-2),last=q[abs(count)];
  const tangent=angle+atan2(v-V,d-D);
  const pair=id===1371944214;
  const far=deck?bridgeEdge(deck):[-1,1].map(s=>[...at(last,tangent,0,s*width/2),structure011.roadH(...last,id)]);
  const end=combine(...far,.5),span=d-station;
  let i=1;
  while(i<stations.length-1&&stations[i][0]<station)i++;
  const lateral=t=>{
   let k=i;
   while(k<stations.length-1&&stations[k][0]<t)k++;
   const [a,b]=stations[k-1],[c,e]=stations[k];return mix(b,e,(t-a)/(c-a))
  };
  const v0=lateral(station);
  const h0=tile.y;
  // Two short vertical curves meeting a straight approach ramp.
  const n=max(3,Math.ceil(span/2.35)),fillet=min(.24,4/span);
  const ease=t=>t<fillet?.5*t*t/fillet:t>1-fillet?1-fillet-.5*(1-t)**2/fillet:t-fillet/2;
  const sections=[];
  for(let j=0;j<n;j++){
   const t=j/n,u=station+t*span;
   // Paired lanes on Dodo 151 reach the same terrain after 106 m.
   // The east lane continues for a further 91 m beyond the joint.
   const fraction=pair?min(1,t*span/106):t;
   const h=mix(h0,end[2],ease(fraction)/(1-fillet));
   const centre=at(tile.o,angle,u,lateral(u));
   const alpha=angle+atan2(lateral(u+1)-lateral(u-1),2)*min(1,j/3);
   const inset=pair?.19*clamp(1-abs(u-124)/46,0,1):0;
   sections.push([-1,1].map(s=>[...at(centre,alpha,0,s*(width/2-inset)),h]))
  }
  // The paired OSM nodes are skewed across the west abutment.
  // Land the last transverse section on the same 1.65 m bearing shelf.
  if(deck?.startsWith('s'))sections[sections.length-1]=far.map(p=>[...at(p,Seiryu18.angle,-1.65),p[2]]);
  sections.push(far);
  return {id,r,sections,v0,inbound:count<0||!r[4],angle,span}
 }
 function build(tile,[angle,station,...spec]){
  const a=tile.n[5]+angle;
  if(spec[0]==='east'){
   const b=bridges15.sat,u=b.length+b.inset;
   const P=v=>[...b.point(u,v),b.grade(u,v)];
   const left=P(9.31),right=P(-9.31);
   return {a,left,right,legs:[],mouth:[left,P(1.17),P(-1.17),right]}
  }
  const legs=spec.map(s=>leg(tile,a,station,s)).sort((a,b)=>a.v0-b.v0);
  const mouth=legs.flatMap(e=>e.sections[0]);
  return {a,left:mouth[0],right:mouth.at(-1),legs,mouth}
 }
 function addTile(n,i){
  const o=i===2?at(n,n[5],4.8,8.55):n.slice(0,2),tile={o,n,y:n[2],faces:[],curb:[],aprons:[]};
  const centre=[...o,n[2]];
  tile.arms=plans[i].map(plan=>build(tile,plan));
  tile.arms.forEach(({a,left,right,legs,mouth},j)=>{
   const next=tile.arms[(j+1)%tile.arms.length];
   for(let k=1;k<mouth.length;k++)triangle(tile,centre,mouth[k-1],mouth[k]);
   // A shallow quadratic fillet at each turning corner. No square cap or
   // second roadway underlay is drawn under this fan.
   const mid=combine(right,next.left,.5),c=combine(mid,centre,.24);
   let p=right;
   for(let k=1;k<=6;k++){
    const t=k/6,q=combine(combine(right,c,t),combine(c,next.left,t),t);
    triangle(tile,centre,p,q);tile.curb.push([p,q,-1]);p=q
   }
   for(let l=0;l<legs.length;l++){
    const e=legs[l],sections=e.sections;
    for(let k=1;k<sections.length;k++){
     const [p,q]=sections[k-1],[P,Q]=sections[k];
     tile.aprons.push([p,P,Q,q]);
     triangle(tile,q,Q,P,18);triangle(tile,q,P,p,18);
     if(l===0)tile.curb.push([p,P,-1]);
     if(l===legs.length-1)tile.curb.push([q,Q,1])
    }
   }
  });
  tile.med=[];
  const ledge=(a,b,c,d,h)=>{
   const q=[a,b,c,d].map(([x,z,y])=>[x,z,y+h]);
   triangle(null,q[0],q[1],q[2]);triangle(null,q[0],q[2],q[3])
  };
  for(const [p,q,side] of tile.curb){
   const a=atan2(q[1]-p[1],q[0]-p[0]);
   const out=P=>[...at(P,a,0,1.64*side),P[2]];
   ledge(p,out(p),out(q),q,.12)
  }
  for(const {legs} of tile.arms){
   if(legs.length===2){
    const [l,r]=legs,parts=max(l.sections.length,r.sections.length);
    // The divider is terminated at the shorter approach and has no
    // underlying asphalt. Use distance, not matching vertex numbers.
    const inner=(e,t,k)=>{
     const f=t*(e.sections.length-1),i=min(e.sections.length-2,floor(f));
     return combine(e.sections[i][k],e.sections[i+1][k],f-i)
    };
    const u=min(l.span,r.span);
    let before;
    for(let i=0;i<=parts;i++){
     const s=u*i/parts,p=inner(l,s/l.span,1),q=inner(r,s/r.span,0);
     if(before){
      const [a,b]=before;
      tile.med.push([a,b,q,p]);
      ledge(a,b,q,p,.075);
     }
     before=[p,q]
    }
   }
  }
  tiles.push(tile)
 }
 function init(){
  if(tiles.length)return;
  const ids=new Set(interior);
  for(const arms of plans)for(const [a,d,...legs] of arms)for(const [id] of legs)ids.add(id);
  for(const r of OSM.roads)if(ids.has(r[0])){
   points.set(r[0],r);
   if(interior.includes(r[0]))split(unpack(r[7]),hide)
  }
  Joints18.nodes.forEach(addTile)
 }
 function draw(g,tile){
  const save=g.offset;
  // The same surface triangles drive the height sampler. Use the actual
  // lateral coordinate for the lane shader on both halves of each quad.
  const vertex=([x,z,h],lift)=>[x,lift,z,h];
  const quad=(list,y,c,t=-1)=>g.face(list.map(p=>vertex(p,y)),c,t,1,1,true);
  for(const [f,tex] of tile.faces)if(!tex)quad([f[0],f[2],f[1]],bed,asphalt,0);
  for(const [p,P,Q,q] of tile.aprons)quad([q,Q,P,p],bed,asphalt,18);
  // Edge treatment sits outside the actual driving surface, with open kerbs
  // at the pedestrian crossings. Vertical returns follow each corner.
  for(const [p,q,side] of tile.curb){
   const a=atan2(q[1]-p[1],q[0]-p[0]);
   const extend=(point,d)=>[...at(point,a,0,d*side),point[2]];
   const A=extend(p,1.64),B=extend(q,1.64);
   quad([p,A,B,q],.202,0xb5b2a9,11);
   quad([p,q,extend(q,.18),extend(p,.18)],.227,0xd3cec0,11);
   const bottom=p=>vertex(p,min(-.4,ground(p[0],p[1])-p[2]-1.05));
   g.face([vertex(A,.202),vertex(B,.202),bottom(B),bottom(A)],0x9f9b91,11,1,1,true);
   g.face([vertex(p,.227),vertex(q,.227),vertex(q,-.14),vertex(p,-.14)],0xa5a69d,11,1,1,true)
  }
  for(const {a,legs,left,right} of tile.arms){
   const edge=hypot(left[0]-right[0],left[1]-right[1]);
   // One continuous zebra across both directions, including the median
   // refuge. Align the white bars with the road instead of the global axis.
   g.offset=(x,z)=>height(x,z)??tile.y;
   const mid=combine(left,right,.5);
   const F=local(g,mid[0],mid[1],a);
   const n=floor((edge-.35)/.92);
   for(let k=0;k<n;k++){
    const v=(k-(n-1)/2)*.92;
    for(let j=0;j<4;j++)F.line(-3.42+j*.78,v,-2.64+j*.78,v,.45,.104,paint)
   }
   const pole=at(right,a,-.1,1.11);
   g.offset=()=>right[2]+.12;
   junction13.place(g,...pole,a-pi/2,abs(cos(a))>abs(sin(a)));
   for(const {r,sections,inbound,span} of legs){
    const W=r[2],N=sections.length-1;
    // Local lane paint is sampled from the same two triangles as the deck.
    const marking=(u,U,v,V,w)=>{
     const xy=(t,f)=>{
      const k=clamp(floor(t),0,N-1),[p,q]=sections[k],[P,Q]=sections[k+1];
      return combine(combine(p,P,t-k),combine(q,Q,t-k),f)
     };
     const p=xy(u,v),q=xy(U,V);
     g.offset=(x,z)=>height(x,z)??(p[2]+q[2])/2;
     g.line(p[0],p[1],q[0],q[1],w,.107,paint,25)
    };
    if(inbound)marking(1.3*N/span,1.3*N/span,r[4]?.04:.51,.96,.39);
    for(let k=0;k<N;k++){
     const t=k*span/N;
     if(t>2){
      for(let v of [.28/W,1-.28/W])marking(k,k+1,v,v,.146);
      if(r[3]>1&&(!r[4]||t%10<5))marking(k,k+1,.5,.5,.155)
     }
    }
   }
  }
  for(const [a,b,q,p] of tile.med){
   quad([a,b,q,p],.157,0x989a87,11);
   for(const [P,Q] of [[a,p],[b,q]])g.face([vertex(P,.157),vertex(Q,.157),vertex(Q,-1.5),vertex(P,-1.5)],0xbdbbae,11,1,1,true)
  }
  g.offset=save
 }
 function install(){
  init();
  for(const tile of tiles)staticAreas.push({x:tile.o[0],z:tile.o[1],r:1380,fn:g=>draw(g,tile)})
 }
 return {tiles,init,height,suppress,asphalt,bed,install}
})();
