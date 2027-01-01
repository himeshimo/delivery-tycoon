// Sparse edits baked on the original grid. A single lookup serves the player,
// static batches, building foundations, vehicles, shadows and the water stencil.
// Keep DEM and INFRA unchanged so their hashes and provenance remain valid.
const relief17r=(()=>{
 const rows=new Map(LOCAL_RELIEF_17R.profiles);
 function terrain(heights){
  const bytes=atob(LOCAL_RELIEF_17R.nodes);
  let index=0;
  for(let i=0;i<bytes.length;i+=4){
   index+=bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<8);
   const high=bytes.charCodeAt(i+3)<<24>>24;
   heights[index]+=.02*(bytes.charCodeAt(i+2)+256*high)
  }
  return heights
 }
 function profile(i,s){
  const edits=rows.get(i);if(!edits)return s;
  const out=s.slice();
  for(let j=0;j<edits.length;j++){
   out[j*4+1]+=edits[j];out[j*4+2]+=edits[j]
  }
  return out
 }

 // A grass shoulder anchored to a raised construction surface and the
 // surrounding DEM. Leave room for crossing roads, buildings and rail beds.
 function available(x,z,pad,rail){
  if(overRoad(x,z,pad))return false;
  if(!rail&&blocksTrack(x,z,3,pad))return false;
  const a=Math.floor(x/TILE),b=Math.floor(z/TILE);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const block=cells.get(i*2000+j);if(!block)continue;
   for(const f of block.b)if(Math.abs(f[0]-x)<f[2]/2+pad&&Math.abs(f[1]-z)<f[3]/2+pad)return false
  }
  return true
 }
 const flat=()=>0;
 function shoulder(g,L,start,end,half,rail,lod){
  const centre=(start+end)*.5,base=g.offset;
  const railDrop=rail ? .4 : 0;
  const crest=rail?half-.05:half+.19;
  // The supporting core remains even where a toe has to be omitted.
  for(const side of [-1,1]){
   const section=u=>{
    const [x,z]=L.point(u,side*crest);
    const top=base(x,z)-railDrop;
    const rise=top-ground(x,z);
    const width=Math.min(rail?6.9:11,Math.max(.6,rise*1.75));
    let reach=0;
    // Compute the same toe at each shared section. Narrow the slope toward
    // retaining walls instead of dropping a whole face next to an obstacle.
    for(let j=1;j<=4;j++){
     const [X,Z]=L.point(u,side*(crest+width*j/4));
     if(!available(X,Z,Math.min(width*.23,1.9),rail))break;
     reach=width*j/4
    }
    const [X,Z]=L.point(u,side*(crest+reach));
    return {a:[x,top-.018,z],b:[X,Math.min(ground(X,Z)-.29,top-.21),Z],reach,rise}
   };
   const left=section(start),right=section(end);
   if(left.rise<.16&&right.rise<.16)continue;
   if(!left.reach&&!right.reach)continue;
   const p=side===1?[left.a,left.b,right.b,right.a]:[right.a,right.b,left.b,left.a];
   g.offset=flat;g.face(p,rail?0x81825d:0x788753);g.offset=base
  }
  if(!rail&&lod<2){
   const len=end-start;
   for(const s of [-1,1]){
    const v=s*(half+.07);
    L.box(centre,.68,v,len+.036,.225,.083,0xb7c0be);
    if(!lod){
     L.box(centre,.75,v-.04*s,len+.04,.035,.043,0xdee3de);
     for(let i=start+.75;i<end;i+=2.4)L.box(i,.337,v+s*.042,.115,.795,.118,0x868d8c)
    }
   }
  }
 }
 // Narrow strips on a crest must not interpolate across an entire 10 m
 // triangle. Clip each strip to the same diagonal used by ground().
 function cut(poly,nx,nz,t){
  const out=[];
  let a=poly[poly.length-1],h=nx*a[0]+nz*a[1]-t;
  for(const p of poly){
   const k=nx*p[0]+nz*p[1]-t;
   if(k*h<0){
    const u=h/(h-k);
    out.push([a[0]+(p[0]-a[0])*u,a[1]+(p[1]-a[1])*u])
   }
   if(k>=0)out.push(p);
   h=k;a=p
  }
  return out
 }
 function path(g,L,x,z,d,w,color){
  const far=L.point(d,0),X=far[0],Z=far[1];
  const river=Math.min(z,Z)<-1140||(Math.max(x,X)>380&&Math.min(x,X)<3750&&Math.min(z,Z)<4270);
  if(!river||!rough(x,z,X,Z,d,w)){
   L.line(0,0,d,0,w,.055,color);
   return
  }
  verge(g,L,d,w,.054,0x968c76);
  const q=[L.point(0,w/2),L.point(d,w/2),L.point(d,-w/2),L.point(0,-w/2)],s=DEM.step;
  function emit(p){
   if(p.length<3)return;
   const v=p.map(([x,z])=>[x,.055,z]);
   for(let j=2;j<v.length;j++){
    const a=v[0],b=v[j-1],c=v[j];
    if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>1e-7)g.face([a,b,c],color)
   }
  }
  for(let u=Math.floor((Math.min(x,X)-w)/s)*s;u<Math.max(x,X)+w;u+=s){
   const left=cut(q,1,0,u);if(!left.length)continue;
   const col=cut(left,-1,0,-u-s);if(col.length<3)continue;
   let low=Infinity,high=-Infinity;
   for(const p of col){low=Math.min(low,p[1]);high=Math.max(high,p[1])}
   for(let v=Math.floor(low/s)*s;v<high;v+=s){
    const top=cut(col,0,1,v);if(!top.length)continue;
    const box=cut(top,0,-1,-v-s);if(box.length<3)continue;
    emit(cut(box,1,1,u+v+s));emit(cut(box,-1,-1,-u-v-s))
   }
  }
 }
 function rough(x,z,X,Z,d,w){
  const n=Math.ceil(d/6);
  let y=ground(x,z);
  for(let j=0;j<=n;j++){
   const u=x+(X-x)*j/n,v=z+(Z-z)*j/n,h=ground(u,v);
   if(Math.abs(h-y)>.17||Math.abs(h-ground(u+w,v))>.094||Math.abs(h-ground(u,v+w))>.094)return true;
   y=h
  }
  return false
 }
 function verge(g,L,d,w,y,color){
  // The ground mesh sits 83 mm below its sampled altitude. Close this
  // deliberate anti-z-fighting gap with sloping aggregate shoulders.
  const n=Math.ceil(d/2.45);
  for(const side of [-1,1]){
   const edge=u=>{
    const [x,z]=L.point(u,side*w*.5),[X,Z]=L.point(u,side*(w*.5+.29));
    return [[x,y,z],[X,-.19,Z]]
   };
   let p=edge(0);
   for(let j=1;j<=n;j++){
    const q=edge(j*d/n);
    g.face(side===1?[p[0],p[1],q[1],q[0]]:[q[0],q[1],p[1],p[0]],color);
    p=q
   }
  }
 }
 return {terrain,profile,shoulder,path,verge}
})();
