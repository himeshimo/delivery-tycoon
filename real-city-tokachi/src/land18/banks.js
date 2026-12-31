// Cross sections in local metres. See land18r/README.md for the comparison
// with GSI DEM1A, the original route axes and the estimated verge details.
const Levees18=(()=>{
 const ways=new Map(OSM.roads.map(r=>[r[0],r])),lines=[],grid=new Map(),ramps=[],access=new Map();
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t)),key=(x,z)=>floor(x/40)*10000+floor(z/40);
 const axis=id=>unpack(ways.get(id)[7]);
 // Existing footways carried by the crown ribbon itself. Others, including
 // the independently graded bridge paths, keep their own geometry.
 const relief=new Map();
 const paths=new Set([177734838,177735198,208938984]);
 function put(map,p,q,r){
  const row={p,q,x:q.x-p.x,z:q.z-p.z};
  row.inv=1/(row.x*row.x+row.z*row.z||1);
  for(let i=floor((min(p.x,q.x)-r)/40);i<=floor((max(p.x,q.x)+r)/40);i++)
   for(let j=floor((min(p.z,q.z)-r)/40);j<=floor((max(p.z,q.z)+r)/40);j++){
    const k=i*10000+j;
    if(!map.has(k))map.set(k,[]);
    map.get(k).push(row)
   }
 }
 function chain(points,step=3){
  const d=[0],path=[];
  for(let i=1;i<points.length;i++)d[i]=d[i-1]+dst(points[i],points[i-1]);
  const length=d.at(-1),n=Math.ceil(length/step);
  for(let i=0,k=1;i<=n;i++){
   const u=length*i/n;
   while(k<d.length-1&&d[k]<u)k++;
   const t=(u-d[k-1])/(d[k]-d[k-1]),[x,z]=points[k].map((p,j)=>mix(points[k-1][j],p,t));
   path.push({x,z,u,h:datum18(x,z)})
  }
  for(let i=0;i<=n;i++){
   const p=path[i],a=path[max(0,i-3)],b=path[min(n,i+3)],angle=atan2(b.z-a.z,b.x-a.x);
   p.dx=cos(angle);p.dz=sin(angle)
  }
  return path
 }
 function reach(name,points,knots){
  const path=chain(points),length=path.at(-1).u;
  for(let i=0,k=1;i<path.length;i++){
   const p=path[i];
   while(k<knots.length-1&&knots[k][0]<p.u)k++;
   const a=knots[k-1],b=knots[k],t=clamp((p.u-a[0])/(b[0]-a[0]),0,1);
   const [,h,w,L,H,W,R,K]=a.map((v,j)=>mix(v,b[j],t));
   p.weight=ease(min(p.u,length-p.u)/42);
   p.y=h;
   p.left={w,foot:L,drop:H,limit:35};p.right={w:W,foot:R,drop:K,limit:35};
   if(i)put(grid,path[i-1],p,36)
  }
  lines.push({name,path})
 }
 // Station, crown, then half-width / toe offset / fall for the two faces.
 // Stations increase along the given path, not along river chainage.
 reach('十勝川右岸',[...axis(177734838),[6,-1679],[87,-1650],[165,-1637],[307,-1626],...axis(177735198)],[
  [0,42.9,8,23,4.5,7,22,4.5],[85,42.8,4.8,21,4.5,6.5,20,4.5],
  [222,42.7,3.7,20,4.4,6.5,21,4.5],[308,42.6,3.6,20,4.6,3,15,3.8],
  [395,42.4,4.6,21,4.6,8,24,4.4],[580,42.1,3.7,21,4.6,7.8,23,4.4],
  [700,42.1,2.3,16,4.6,8.4,23,4.3],[855,42,1.8,15,5,9.4,24,4.5],
  [936,41.9,3.6,19,4.9,4.6,17,4.6],[1020,41.5,4.4,18,4.2,5.9,17,3.7],
  [1110,41.4,2.3,15,4.3,6,20,4.3],[1260,41.1,2,15,4.3,7,20,4.3],
  [1330,41,5.2,18,4.2,6.5,18,3.9],[1400,40.8,8,21,4.1,9,20,4],
  [1470,41.2,9,22,4.6,3,15,3.4],[1535,42.2,7,23,5.7,6,24,1.2],
  [1620,42.2,3,20,5.8,7,23,1],[1710,40.6,2.3,15,4.4,7,26,1],
  [1790,40.3,2.5,15,4.1,5,22,4.1],[1950,40,2,14,4.1,5,18,3.7],
  [2090,39.7,3.5,16,4.1,3.2,18,4.1],[2203,39.5,3.6,17,4,5,20,4.1],
  [2295,39.4,4,19,3.9,7,18,.5]
 ]);
 reach('十勝川左岸',axis(224799484),[
  [0,40.1,4,22,4.2,3,18,2.1],[80,40.2,4,22,4.2,3,21,4.1],
  [155,40.1,4.5,22,4,3,23,3.6],[210,40.8,4,21,4.4,4,25,3.5],[274,42.5,5,25,5,7,25,4]
 ]);
 reach('札内川左岸',[[2025,235],...axis(208940120).slice(0,-1),...axis(208938984)],[
  [0,41.5,5,20,2.5,5,20,3.4],[103,41.1,6,20,2.4,5.5,24,3.4],
  [264,40.6,4,23,2.5,5,24,3.5],[400,40.3,4,22,2.5,5,24,3.5],
  [600,39.8,3.5,22,3,5.5,24,3.6],[780,39.4,3.5,23,3,5,24,3.6],
  [875,39.2,4,22,2.5,5,24,3.6],[985,39.3,6,21,1,5,24,4]
 ]);
 reach('札内川右岸',[[2687.2,632],...axis(204930555).slice(3,-1),...axis(204930685).slice(0,-1)],[
  [0,43.4,5,15,3.2,5,21,3.1],[90,42.9,3.5,13,3,5,17,2.6],
  [240,42.3,3.5,13,3,5,17,2.5],[405,41.6,3.5,13,3,4,16,1.8],
  [514,41.2,4,16,3,4,15,1.9],[621,40.7,3.5,13,3.3,4,16,2.2],
  [720,40.4,3.3,12,3.7,4.3,16,2.4],[803,40,3.2,12,3.8,3.5,16,2.4],
  [867,39.8,4.6,15,3.5,4.4,19,2.1],[949,39.6,7,24,3.5,6,20,1.2]
 ]);
 reach('清柳下流',[...axis(208938787).slice(3),[1382,1877],[1345,1922],[1322,1957]],[
  [0,46.7,4.4,25,3.6,7.6,18,3.2],[79,46.9,4,25,3.5,6.5,18,2.7],
  [152,47.2,4,25,3.6,3,18,2.5],[260,47.6,3.4,25,3.7,5,15,2.5],
  [401,48.1,3,23,3.7,6,15,2.6],[478,48.5,4,20,3.8,6,16,2.8],
  [539,48.8,4,20,3.9,7,24,2.4],[640,49.1,4,18,4,4,12,2.3],[700,49.1,5,20,4,5,19,2.4]
 ]);
 // Protect the building side independently of the river side. A house at
 // the foot of the landward slope must not cut a notch through the ridge.
 for(const [,foot] of GSI.b){
  if(foot[1]>21000||foot[0]< -13900||foot[0]>30100)continue;
  const [cx,cz,w,d]=bounds(foot);
  for(let i=floor((cx-w/2)/40);i<=floor((cx+w/2)/40);i++)
   for(let j=floor((cz-d/2)/40);j<=floor((cz+d/2)/40);j++){
    const rows=grid.get(i*10000+j);if(!rows)continue;
    for(const {p} of rows){
     const a=hypot(max(0,abs(cx-p.x)-w/2),max(0,abs(cz-p.z)-d/2));
     if(a>34)continue;
     const side=(cz-p.z)*p.dx<(cx-p.x)*p.dz?p.left:p.right;
     side.limit=min(side.limit,a-1.8);
     p.weight=min(p.weight,ease((a-7)/6))
    }
   }
 }
 for(const {path} of lines){
  for(const sign of [1,-1])for(let i=1;i<path.length;i++){
   const j=sign===1?i:path.length-i-1,p=path[j],a=path[j-sign];
   p.weight=min(p.weight,a.weight+.063);
   for(const s of ['left','right'])p[s].limit=min(p[s].limit,a[s].limit+1.2)
  }
  for(const p of path){
   p.limit=mix(p.h,p.y,p.weight);
   for(const q of [p.left,p.right])q.foot=min(q.foot,max(q.w+.3,q.limit-.45))
  }
 }
 function height(p,v,base){
  const s=v<0?p.left:p.right,d=abs(v);
  if(d>=s.limit)return base;
  const inner=clamp((d-s.w)/(s.foot-s.w),0,1),h=p.y-s.drop*inner;
  return mix(base,h,p.weight*ease((s.limit-d)/min(8,s.limit-s.w)))
 }
 function top(x,z,h,cut=false){
  if(z>2000||z< -2550||x< -1240||x>2960)return h;
  const q=grid.get(key(x,z));if(!q)return h;
  let near=36**2,p1,p2,blend,v;
  for(const r of q){
   const u=x-r.p.x,w=z-r.p.z,k=clamp((u*r.x+w*r.z)*r.inv,0,1);
   const d=(u-r.x*k)**2+(w-r.z*k)**2;
   if(d>=near)continue;
   near=d;p1=r.p;p2=r.q;blend=k;v=(r.x*w<r.z*u?-1:1)*sqrt(d)
  }
  if(!p1)return h;
  const y=mix(height(p1,v,h),height(p2,v,h),blend);
  if(cut){
   // Leave clearance below the skin. A large base triangle can otherwise
   // cut through the inside of a concave toe between sampled vertices.
   const side=v<0?p1.left:p1.right,clear=ease((side.limit-abs(v)-12)/7)*p1.weight;
   if(clear>0)relief.set(x*1e5+z,.52*clear);
   return h-clamp(h-y+.22,0,1.5)*ease((abs(v)-5)/6)*ease((32-abs(v))/7)*p1.weight
  }
  return max(h,y)
 }
 // The old 10 m interpolation spreads the crest into the floodplain.
 // Seat the new skin in that *runtime* grid. The source DEM is untouched.
 // Leave all grid triangles at a building, rail or approach road intact.
 function seat(){
  const {x:X,z:Z,nx,step}=DEM,masked=new Set();
  function protect(x,z,X1,Z1){
   for(let i=floor((x-X)/step)-1;i<=floor((X1-X)/step)+2;i++)
    for(let j=floor((z-Z)/step)-1;j<=floor((Z1-Z)/step)+2;j++)masked.add(j*nx+i)
  }
  function protectPath(f){
   for(let i=2;i<f.length;i+=2){
    const x=f[i-2]/10,z=f[i-1]/10,X1=f[i]/10,Z1=f[i+1]/10;
    if(max(x,X1)< -1300||min(x,X1)>3000||min(z,Z1)>2070||max(z,Z1)< -2600)continue;
    const n=Math.ceil(hypot(x-X1,z-Z1)/10);
    for(let k=0;k<=n;k++){
     const u=mix(x,X1,k/n),v=mix(z,Z1,k/n);
     if(grid.has(key(u,v)))protect(u-6,v-6,u+6,v+6)
    }
   }
  }
  for(const [,foot] of GSI.b){
   if(foot[1]>21000||foot[0]< -13900||foot[0]>30100)continue;
   const [x,z,w,d]=bounds(foot);
   if(grid.has(key(x,z)))protect(x-w/2,z-d/2,x+w/2,z+d/2)
  }
  for(const [,,f] of OSM.rails)protectPath(f);
  for(const [,k,,,,,,f] of OSM.roads)if(k>=3)protectPath(f);
  for(const k of grid.keys()){
   const a=round(k/10000)*40,b=(k-a/40*10000)*40;
   for(let x=a;x<a+40;x+=step)for(let z=b;z<b+40;z+=step){
    const i=(z-Z)/step*nx+(x-X)/step;
    if(masked.has(i))continue;
    const h=DEM_H[i],y=top(x,z,h,true);
    if(y<h)DEM_H[i]=y
   }
  }
 }
 seat();

 // Service roads climb diagonally across the face. Limit the rate of
 // rise along each access, supporting both shoulders from a common grade.
 function approach(id,start=0,end,override){
  const pts=override||axis(id).slice(start,end),path=chain(pts,1.5),w=ways.get(id)[2]*.5+.36;
  for(const p of path){
   p.width=w;p.y=0;
   for(const d of [-w,-w*.5,0,w*.5,w]){
    const x=p.x-p.dz*d,z=p.z+p.dx*d;
    p.y=max(p.y,top(x,z,datum18(x,z)))
   }
  }
  if(id===557687899&&start===0){
   const [a,b]=axis(557688155)[0];
   for(const p of path)p.y=max(p.y,38.25-.023*abs(p.u-11),40.98-hypot(p.x-a,p.z-b)*.075)
  }
  for(const sign of [1,-1])for(let i=1;i<path.length;i++){
   const j=sign===1?i:path.length-1-i,p=path[j],q=path[j-sign];
   p.y=max(p.y,q.y-.074*abs(p.u-q.u))
  }
  const head=path[0],tail=path.at(-1);
  if(id===545861369||id===1354884279){
   // Two return legs and a shared landing at the foot of Seiryu bridge.
   for(const p of path){
    const t=id===545861369?tail.u-p.u-5.55:tail.u-p.u-55.62;
    const h=id===545861369?49.07-.056*max(0,t):49.05-.056*max(0,-t);
    p.y=max(p.y,h)
   }
  }
  const cap=(q,d)=>{
   const y=top(q.x,q.z,q.h);
   if(q===head&&id===557688155)return 40.98+.084*d;
   if(q===head&&id===1354884279)return 48.24+.075*d;
   if(q===tail&&id===545861369)return 49.11;
   return y+.085*d
  };
  for(const p of path){
   p.y=min(p.y+.052,cap(head,p.u),cap(tail,tail.u-p.u))
  }
  for(const p of path)for(let i=floor((p.x-16)/40);i<=floor((p.x+16)/40);i++)
   for(let j=floor((p.z-16)/40);j<=floor((p.z+16)/40);j++){
    const k=i*10000+j;
    if(!access.has(k))access.set(k,[]);
    const rows=access.get(k);
    if(rows.at(-1)!==path)rows.push(path)
   }
  path.straight=id===557687899&&start===0;
  ramps.push({id,path})
 }
 for(const id of [208941324,208941772,545934594,545494980,545494981,545494986,555345448,
   208941657,557688155,177735206,208941164])approach(id);
 approach(177523593,-3);approach(545023177,0,5);approach(545023181,0,5);
 approach(1562653875,0,5);
 approach(557687899);
 approach(1354884279,0,0,[...axis(1366385370).slice(0,-1),...axis(1354884279)]);
 approach(545861369,2);
 function accessNear(x,z,X,Z){
  if(min(x,X)>2960||max(x,X)< -1240||min(z,Z)>2110||max(z,Z)< -2550)return false;
  for(let i=floor(min(x,X)/40);i<=floor(max(x,X)/40);i++)
   for(let j=floor(min(z,Z)/40);j<=floor(max(z,Z)/40);j++)
    if(access.has(i*10000+j))return true;
  return false
 }
 function surface(x,z,recess=false){
  const datum=datum18(x,z);let h=top(x,z,datum);
  if(z>2110||z< -2550||x< -1240||x>2960)return h;
  const ramp=access.get(key(x,z));
  const basis=h;
  let ceiling=Infinity,pad=0;
  if(ramp)for(const path of ramp){
   let score=14*14,hill=basis,edge=Infinity,weight=0,Y=0,centre=0;
   for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],u=x-p.x,w=z-p.z;
    if(abs(u)>16||abs(w)>16)continue;
    const dx=q.x-p.x,dz=q.z-p.z,t=clamp((u*dx+w*dz)/(dx*dx+dz*dz),0,1);
    const d=(u-dx*t)**2+(w-dz*t)**2;if(d>=196)continue;
    if(d<score)centre=mix(p.y,q.y,t);
    score=min(score,d);
    const k=1/((d+1)*(d+1)*(d+1)*(d+1));
    Y+=mix(p.y,q.y,t)*k;weight+=k
   }
   if(weight){
    const reach=sqrt(score),y=mix(centre,Y/weight,ease((reach-.9)/1.15)*(path.straight?.1:1)),p=path[0];
    edge=y+.025*reach+.43*max(0,reach-p.width+.25);
    hill=max(basis,y-.031*reach-.39*max(0,reach-p.width))
   }
   if(recess)pad=max(pad,.34*ease((path[0].width+4-sqrt(score))/3));
   ceiling=min(ceiling,edge);h=max(h,hill)
  }

  return min(h,max(ceiling,datum))-pad
 }
 // Mesh section. Change lateral spacing at the measured break lines.
 // Expose the low floodplain side with a grass skirt, not a solid wall.
 // A service road runs parallel to the right-bank toe. Recess the
 // coarse grass strip there only; the collision profile is unaffected.
 const toe=axis(557687899);
 function trimToe(x,z){
  let d=10;
  for(let j=3;j<=toe.length-2;j++){
   const [a,b]=toe[j-1],u=toe[j][0]-a,v=toe[j][1]-b;
   const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
   d=min(d,hypot(x-a-u*t,z-b-v*t))
  }
  return .175*ease((9-d)/4)
 }
 function section(g,index,path,i,end){
  const saved=g.offset;g.offset=()=>0;
  let prev;
  const crown=index===0||index===2;
  for(let j=i;j<=end;j++){
   const p=path[j],L=p.left,R=p.right;
   const band=({w,foot,limit})=>[w,mix(w,foot,.24),mix(w,foot,.5),mix(w,foot,.75),foot,
    mix(foot,limit,.33),mix(foot,limit,.66),max(foot+.01,limit)];
   const bands=[...band(L).reverse().map(x=>-x),-1.56,-1.37,1.37,1.56,...band(R)];
   const row=bands.map((v,k)=>{
    const x=p.x-p.dz*v,z=p.z+p.dx*v,y=surface(x,z,true)-(index===3?trimToe(x,z):0);
    return [x,y-(k===0||k===bands.length-1?.24:.022),z]
   });
   if(prev){
    const stone=index===0&&p.u>1250&&p.u<1399;
    const paved=crown&&(index===0?p.u<=1399||p.u>=1817:p.u>263);
    for(let k=0;k<row.length-1;k++){
     const pathLayer=paved&&k===9,gravel=paved&&(k===8||k===10);
     const slope=k<7||k>11;
     const toe=k<3||k>=16;
     const c=pathLayer?0x818179:gravel?0xa49a7e:toe?0x6c8444:
      slope?([0x587338,0x5e783b,0x617e40,0x65813d])[k%4]:0x728c47;
     // Avoid coplanar faces on adjoining cells; both own identical rim vertices.
     const curb=stone&&k>=3&&k<=6;
     g.face([prev[k+1],row[k+1],row[k],prev[k]],curb?0x77816a:c,curb?29:pathLayer?0:gravel?2:28,.74,.8)
    }
   }
   if(j>i&&p.weight>.87){
    if(j%16===0&&(index!==0||p.u<1430||p.u>1660)){
     const v=j%32?p.right.w-.41:-p.left.w+.27,x=p.x-v*p.dz,z=p.z+v*p.dx,h=surface(x,z);
     if(!overRoad(x,z,.26,0)){
      g.pole(x,z,h-.06,.82,.061,0xd5d4c8,8);
      g.pole(x,z,h+.64,.1,.066,0xcf7625,8);
      g.pole(x,z,h+.74,.024,.067,0xa9a99f,8)
     }
    }
    for(let k=0;k<4;k++){
     const s=k&1?1:-1,face=s>0?p.right:p.left;
     const r=.5+.5*sin(43*j+1.35*k),v=s*mix(face.w-.46,face.foot,r);
     const x=p.x-v*p.dz,z=p.z+v*p.dx;
     if(!(index===0&&p.u>1250&&p.u<1399&&s<0)&&!overRoad(x,z,.28,0))nature16.grass(g,x,z,.36+.29*r,.08+.125*r)
    }
    // Street-side trees appear in the left-bank aerial imagery.
    if(index===2&&j%5===2&&p.u>280&&p.u<842){
     const x=p.x+23.6*p.dz,z=p.z-23.6*p.dx;
     if(!overRoad(x,z,.6,0))tree(g,x,z,4.8+sin(j)*.9)
    }
   }
   prev=row
  }
  g.offset=saved
 }
 // Fixed landings and brushed concrete treads at the crossing visible
 // on the Satsunai orthophoto. Player collision uses the same ramp envelope.
 function steps(g){
  const [q,p,r]=axis(545023618),saved=g.offset;
  g.offset=()=>0;
  for(const point of [q,r]){
   const A=atan2(point[1]-p[1],point[0]-p[0]),F=local(g,...p,A),n=point===q?24:20;
   const start=4,end=dst(p,point)-1.6,step=(end-start)/n;
   const base=t=>surface(...F.point(t,0)),h=t=>base(t)+.13;
   for(let j=0;j<n;j++){
    const u=start+j*step,y=h(u);
    F.box(u+step/2,y-.19,0,step,.38,2.61,0xb8b7ae,11);
    F.box(u+step-.041,y+.005,0,.065,.01,2.62,0x76736b);
    for(const side of [-1,1]){
     F.box(u+step/2,y-.15,1.35*side,step,.39,.16,0x908f89,11);
     if(j%3===0||j===n-1){
      const v=1.35*side,[x,z]=F.point(u+.12,v);
      g.pole(x,z,y,.91,.03,0x6e7678,7)
     }
     for(const ht of [.53,.91])for(const K of [-1,1]){
      const y2=h(u+step)+ht,y1=y+ht,t=.026*K;
      const v=1.35*side,B=(u,h,v)=>{const [x,z]=F.point(u,v);return [x,h,z]};
      g.face([B(u,y1-.03,v+t),B(u+step,y2-.03,v+t),B(u+step,y2+.03,v+t),B(u,y1+.03,v+t)],0x636e75);
      g.face([B(u,y1+t,v-.028),B(u+step,y2+t,v-.028),B(u+step,y2+t,v+.028),B(u,y1+t,v+.028)],0x9ba3a3)
     }
    }
   }
  }
  g.offset=saved
 }
 // Support the ramp where its oblique verge cuts through a coarse bank quad.
 function rampSides(g,path){
  const saved=g.offset;g.offset=()=>0;
  for(const side of [-1,1]){
   let prev;
   for(const p of path){
    const row=[-.62,.03,.66,1.5,2.8,4.6,6.5].map((w,j)=>{
     const d=(p.width+w)*side,x=p.x-p.dz*d,z=p.z+p.dx*d;
     return [x,surface(x,z)-(j===6?.42:.062),z]
    });
    if(prev)for(let k=0;k<row.length-1;k++){
     const q=[prev[k+1],row[k+1],row[k],prev[k]];
     g.face(side===1?q:q.reverse(),k===0?0x807c67:0x607a3f,k===0?2:28)
    }
    prev=row
   }
  }
  g.offset=saved
 }
 function install(){
  // Render-only recess. Keep collision height, datum and shared tile seams.
  if(typeof groundTiles!=='undefined')for(const {geometry:g} of groundTiles){
   const {center:p,radius:r}=g.boundingSphere;
   if(p.x+r< -1240||p.x-r>2960||p.z+r< -2550||p.z-r>2000)continue;
   const v=g.attributes.position.array;
   let changed=false;
   for(let j=0;j<v.length;j+=3){
    const pad=relief.get(v[j]*1e5+v[j+2]);
    if(pad){v[j+1]-=pad;changed=true}
   }
   if(changed){g.computeVertexNormals();g.computeBoundingSphere();g.attributes.position.needsUpdate=true}
  }
  for(const {path} of ramps){
   const {x,z}=path[path.length>>1];
   staticAreas.push({x,z,r:510,fn:g=>rampSides(g,path)})
  }
  for(const [i,{path}] of lines.entries())for(let j=0;j<path.length-1;j+=48){
   const end=min(path.length-1,j+48),{x,z}=path[(j+end)>>1];
   staticAreas.push({x,z,r:870,fn:g=>section(g,i,path,j,end)})
  }
  staticAreas.push({x:2168.8,z:-342.3,r:550,fn:steps})
 }

 // Himeyama/nambu-simulator f55cace app/surface.js NOISE and SOIL
 // (fold, stains, meadow), private names to avoid existing shader symbols.
 if(typeof mat!=='undefined'){
  const prev=mat.onBeforeCompile,id=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>id+'-bank18r';
  mat.onBeforeCompile=function(shader,renderer){
   prev.call(this,shader,renderer);
   shader.fragmentShader=`
  float hashBank(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noiseBank(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hashBank(i), hashBank(i + vec2(1, 0)), f.x), mix(hashBank(i + vec2(0, 1)), hashBank(i + vec2(1, 1)), f.x), f.y);
  }

  // 原点から遠いと、細かい模様が計算の誤差で縞になるので、80 m ごとに繰り返す
  vec2 foldBank(vec2 place) { return mod(place, 80.0); }
  float stainsBank(vec2 place) { return noiseBank(place * 0.11) * 0.5 + noiseBank(place * 0.6) * 0.3 + noiseBank(place * 0.023) * 0.2; }
  vec3 meadowBank(vec2 place) {
    return mix(vec3(0.040, 0.072, 0.020), vec3(0.098, 0.122, 0.042), noiseBank(place * 0.045) * 0.6 + noiseBank(foldBank(place) * 3.1) * 0.4);
  }
`+shader.fragmentShader.replace('    diffuseColor.rgb*=patina;',`
    if(cell==28.||cell==29.){
     vec2 field=geo12.xz;
     float stain=stainsBank(field);
     vec3 grass=meadowBank(field)*vec3(1.81,1.94,1.68);
     diffuseColor.rgb=mix(diffuseColor.rgb,grass,.65);
     patina*=.67+.86*stain;
     if(cell==29.){
      // Open-cell erosion protection on the floodplain side of the right bank.
      vec2 slot=mat2(.94,-.34,.34,.94)*field;
      float joint=max(joint12(slot.x/.92,.036),joint12(slot.y/.77,.036));
      float hole=1.-smoothstep(.14,.22,length(fract(slot/vec2(.92,.77))-.5));
      vec3 stone=vec3(.24,.24,.215)*(.65+.59*stain+.18*rough12.b);
      diffuseColor.rgb=mix(stone,grass,hole+joint*.3);
      patina*=1.-joint*.31;
     }
    }
    diffuseColor.rgb*=patina;`)
  }
 }
 function stops(){return [
 ['十勝川・法尻から天端','TOKACHI · RIVER SIDE',[-312,57,-1878,-184,0,-1753],[-146.7,1.59,-1751.5,-107,3.64,-1715]],
 ['札内川・堤防道路','SATSUNAI · LEVEE',[2283,76,-297,2180,1,-362],[2194.6,1.65,-341.4,2168.2,3.89,-342.3]],
 ['十勝川・天端の道','TOKACHI · CREST',[-146,52,-1811,-131,0,-1723],[-138.9,1.71,-1727.1,-79,1.59,-1705]],
 ['札内川・天端の道','SATSUNAI · CREST',[2259,53,-408,2169,1,-343],[2168.8,1.71,-342.3,2196,1.85,-402]]
 ]}
 return {surface,lines,stops,install,accessNear,crownPath:id=>paths.has(id)}
})();
