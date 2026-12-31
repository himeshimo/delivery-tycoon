// Controlled cross sections on mapped embankment paths. The original terrain
// remains under the independent shell. This surface also drives walkers & trees.
const Levees18=(()=>{
 const ways=new Map(OSM.roads.map(r=>[r[0],r])),grid=new Map(),lines=[];
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t)),key=(x,z)=>floor(x/40)*10000+floor(z/40);
 const axis=id=>unpack(ways.get(id)[7]);
 function reach(name,points,extra,width){
  // Blend longitudinal crest levels over 36 m, then taper into the surveyed
  // road berms. Keep the opposite toe on its own ground level.
  const path=[],d=[0];let n=0;
  for(let i=1;i<points.length;i++)d[i]=d[i-1]+dst(points[i],points[i-1]);
  const total=d.at(-1);
  for(let i=0,k=1;i<=Math.ceil(total/3);i++){
   let u=total*i/Math.ceil(total/3);while(k<d.length-1&&d[k]<u)k++;
   const t=(u-d[k-1])/(d[k]-d[k-1]),[x,z]=points[k].map((p,j)=>mix(points[k-1][j],p,t));
   path.push({x,z,u,h:datum18(x,z)})
  }
  for(let i=0;i<path.length;i++){
   let a=path[i],p=path[max(0,i-1)],q=path[min(path.length-1,i+1)],t=atan2(q.z-p.z,q.x-p.x);
   a.dx=cos(t);a.dz=sin(t);
   let y=0,k=0;
   for(let j=max(0,i-6);j<=min(path.length-1,i+6);j++){y+=path[j].h*(7-abs(j-i));k+=7-abs(j-i)}
   a.y=max(a.h,y/k)+extra;a.w=width;a.weight=ease(min(a.u,total-a.u)/46);
   // Fade at abutments, rail crossings and adjoining buildings. Public
   // footprints are exclusion masks only, not extra building attributes.
   for(const [x,z,r] of [[99,-1650,68],[228,-2154,46],[2361,-685,50],[2914,-314,49],[1290,1951,58],[1739,2227,56],[1160,1900,58]]){
    a.weight*=ease((hypot(x-a.x,z-a.z)-r)/52)
   }
   for(let u=floor((a.x-24)/40);u<=floor((a.x+24)/40);u++)for(let v=floor((a.z-24)/40);v<=floor((a.z+24)/40);v++){
    let id=u*10000+v;if(!grid.has(id))grid.set(id,[]);
    if(i)grid.get(id).push([p,a])
   }
  }
  lines.push({name,path});
 }
 reach('十勝川右岸',[...axis(177734838),[6,-1679],[87,-1650],[165,-1637],[307,-1626],...axis(177735198)],1.46,4);
 reach('十勝川左岸',axis(224799484),1.07,4);
 reach('札内川左岸',[[2033,235],[2033,123],...axis(208938984)],1.66,3.5);
 reach('札内川右岸',[[2684,633],[2701,508],[2723,339],[2748,182],[2781,52],[2832,-139],[2888,-266]],1.12,3.5);
 reach('清柳下流',axis(545861300),1.22,3.5);
 for(const [,foot] of GSI.b){
  let x=foot[0]/10,z=foot[1]/10;
  if(z>2400||!grid.has(key(x,z)))continue;
  let [cx,cz,w,h]=bounds(foot);
  for(const [,p] of grid.get(key(x,z))){
   const d=hypot(max(0,abs(p.x-cx)-w/2),max(0,abs(p.z-cz)-h/2));
   p.weight=min(p.weight,ease((d-18)/14))
  }
 }
 for(const {path} of lines){
  // Limit abrupt changes of the transition weights.
  for(const sign of [1,-1])for(let i=1;i<path.length;i++){
   let j=sign===1?i:path.length-i-1;
   path[j].weight=min(path[j].weight,path[j-sign].weight+.066)
  }
  // The small DEM cells at the toe of the right bank can change by nearly
  // a metre in one interval. Round the crown through these transitions in
  // both directions. Never lower the base or fill the building exclusion.
  for(const p of path)p.limit=mix(p.h,p.y,p.weight);
  for(const sign of [1,-1])for(let i=1;i<path.length;i++){
   const j=sign===1?i:path.length-i-1,p=path[j],near=path[j-sign].limit;
   p.limit=clamp(p.limit,max(p.h,near-.226),max(p.h,near+.226))
  }
 }
 function top(x,z,h){
  if(z>1910||x< -1210||x>2930)return h;
  const q=grid.get(key(x,z));if(!q)return h;
  let near=18*18,r=h;
  for(const [p,b] of q){
   const u=b.x-p.x,v=b.z-p.z,s=clamp(((x-p.x)*u+(z-p.z)*v)/(u*u+v*v),0,1);
   const d=(p.x+u*s-x)**2+(p.z+v*s-z)**2;
   if(d>=near)continue;
   near=d;
   const edge=max(0,sqrt(d)-b.w),level=mix(p.y,b.y,s)-edge/3;
   const gain=mix(p.weight,b.weight,s),crest=mix(p.limit,b.limit,s)-edge/3;
   const fill=mix((level-h)*gain,crest-h,ease(gain/.31));
   r=h+max(0,fill)*ease((14.5-edge)/3)
  }
  return r
 }
 function surface(x,z){return top(x,z,datum18(x,z))}
 // A transverse mesh with sharp breaks at the crest. Generate in 150 m
 // sections for frustum culling; no global DEM subdivision or baked photo.
 function section(g,path,i,end){
  const saved=g.offset;g.offset=()=>0;
  let prev;
  for(let j=i;j<=end;j++){
   const p=path[j],w=p.w,bands=[-18,-15,-12,-9,-6,-w,-w+.42,-1.45,1.45,w-.42,w,6,9,12,15,18];
   const row=bands.map((v,k)=>{
    const x=p.x-p.dz*v,z=p.z+p.dx*v,h=datum18(x,z),y=top(x,z,h);
    return [x,y-(k===0||k===15?.23:.024),z]
   });
   if(prev)for(let k=0;k<15;k++){
    // Preserve true normals on the bank; strip textures run along the slope.
    const c=k===7?0xa7a18f:k===5||k===9?0x9a9c65:k<5?0x849555:0x859958;
    g.face([prev[k+1],row[k+1],row[k],prev[k]],c,k===7?11:-1,.74,.8)
   }
   if(j>i&&j%13===0&&p.weight>.84){
    const [x,h,z]=row[6];g.pole(x,z,h,.72,.056,0xe1e0ca,6);g.pole(x,z,h+.61,.115,.059,0xcc723b,6)
   }
   prev=row
  }
  g.offset=saved
 }
 function install(){
  for(const {path} of lines)for(let j=0;j<path.length-1;j+=55){
   const end=min(path.length-1,j+55),{x,z}=path[(j+end)>>1];
   staticAreas.push({x,z,r:870,fn:g=>section(g,path,j,end)})
  }
 }
 function stops(){return [
 ['十勝川・法尻から天端','TOKACHI · RIVER SIDE',[-312,57,-1878,-184,0,-1753],[-146.7,1.59,-1751.5,-108,2.54,-1712]],
 ['札内川・堤防道路','SATSUNAI · LEVEE',[2283,76,-297,2180,1,-362],[2188.2,1.65,-341,2199,2.86,-401]],
 ['十勝川・天端の道','TOKACHI · CREST',[-146,52,-1811,-131,0,-1723],[-138.9,1.71,-1727.1,-79,1.59,-1705]],
 ['札内川・天端の道','SATSUNAI · CREST',[2259,53,-408,2169,1,-343],[2168.8,1.71,-342.3,2196,1.85,-402]]
 ]}
 return {surface,lines,stops,install}
})();
