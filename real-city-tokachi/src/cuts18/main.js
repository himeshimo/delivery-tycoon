// TOKACHI 0.1.8. Three cut-and-cover works, in the original OSM metre frame.
// Plan stations are paired carriageway centre points, or single centreline
// vertices in Satsunai. See cuts18/README.md for measured vs inferred values.
const Cuts18=(()=>{
 const sides=[-1,1],abs=Math.abs,max=Math.max,min=Math.min;
 const cap=t=>max(0,min(1,t)),smooth=t=>cap(t)**2*(3-2*cap(t));
 const sites=[
  {name:'公南弥生トンネル',en:'KONAN YAYOI TUNNEL',key:'park',
   axis:[[-1508.6,2499.55],[-1393.65,2488],[-1193.75,2466.45],[-1116.4,2458.2]],
   ids:[868695554,868695555,115244773,865271868,422226592,422226597],
   gates:[1,2],bottom:[60.06,55.54],slope:[-.026,-.009],
   half:12.5,edge:8.55,median:.91,light:0xffde97},
  {name:'弥生通アンダーパス',en:'YAYOI UNDERPASS',key:'yayoi',
   axis:[[1926.6,783.05],[1912.55,909.4],[1908.6,947.95],[1890.2,1102.7]],
   ids:[115244775,422226599,422226596,422226598,1371944200,1371944201],
   gates:[1,2],bottom:[35.12,35.1],slope:[-.008,.006],
   half:12.89,edge:9.18,median:1.13,light:0xfff1d8},
  {name:'札内アンダーパス',en:'SATSUNAI UNDERPASS',key:'satsunai',
   // Same 160 m split as indexWorld. Keep the west access fork at grade.
   axis:[[4671.05,1024.3],[4760.3,1015.8],[4809.3,1009.3],[4874.5,1000.7],[4947.3,992.3],[5001.4,987]],
   ids:[878883405,174727174,1239802302],gates:[2,3],
   bottom:[23.42,23.47],slope:[-.003,.003],
   half:6.92,edge:3.82,median:0,light:0xffba6f}
 ];
 // Remove only the legacy elevated-road estimates connected to a cut.
 // In the old layered network the rail/side streets were lifted a second
 // time. Restore the surface neighbours to the DEM. Do not touch railH().
 const former=new Set([
  115244773,177469466,177469564,177469636,177863442,177863448,177863470,
  177863521,177863556,177863564,177863740,177863880,177863938,177864128,
  422226592,422226597,547265615,547916802,547967081,547967086,549220159,
  865271868,865271869,865271870,1365871036,1371947835,1371947836,1371947837,1371947838,
  174717094,174717095,174717097,179096049,179096134,232292606,232292609,
  232292610,545660990,545661702,1366385368,
  174726871,174726883,174726923,174727115,174727160,174727165,174727171,
  436235089,558790754,558824749,558824750,558824786
 ]);
 function falseDeck(id,x,z,X,Z){
  return former.has(id)&&sites.some(t=>abs(x+X-2*t.x)<704&&abs(z+Z-2*t.z)<510)
 }
 // Piecewise cubic vertical curve. Slopes are dy/ds, shared on both sides
 // of a portal. Match the full-width original road at the two tie-ins.
 function cubic(s,l,r){
  const d=r[0]-l[0],q=cap((s-l[0])/d);
  return l[1]+(r[1]-l[1])*smooth(q)+q*(1-q)*d*((1-q)*l[2]-q*r[2])
 }
 const boxes=[];
 for(const site of sites){
  const {axis,gates:[i,j],half,bottom,slope}=site;
  const x=site.x=(axis[i][0]+axis[j][0])/2,z=site.z=(axis[i][1]+axis[j][1])/2;
  const angle=site.angle=Math.atan2(axis[j][1]-axis[i][1],axis[j][0]-axis[i][0]);
  const c=Math.cos(angle),s=Math.sin(angle);
  const u=site.u=(X,Z)=>(X-x)*c+(Z-z)*s,v=site.v=(X,Z)=>(Z-z)*c-(X-x)*s;
  const marks=site.marks=axis.map(p=>u(...p)),V=axis.map(p=>v(...p));
  const from=site.from=marks[0],to=site.to=marks.at(-1),a=site.a=marks[i],b=site.b=marks[j];
  site.limit=max(abs(from),abs(to))+30;
  const pitch=marks.slice(1).map((m,k)=>(V[k+1]-V[k])/(m-marks[k]));
  const step=t=>{let k=0;while(k<pitch.length-1&&t>marks[k+1])k++;return k};
  const side=site.side=t=>{const k=step(t);return V[k]+(t-marks[k])*pitch[k]};
  const point=site.point=(t,f=0)=>[x+c*t-s*(side(t)+f),z+s*t+c*(side(t)+f)];
  const profile=[[from,ground(...axis[0]),-.006],[a,bottom[0],slope[0]],
                 [b,bottom[1],slope[1]],[to,ground(...axis.at(-1)),-.003]];
  site.base=(X,Z)=>{
   const t=u(X,Z),m=t<a?0:t<b?1:2;
   const y=cubic(t,profile[m],profile[m+1]);
   const edge=min(t-from,to-t);
   return edge>=10?y:y+(ground(X,Z)-y)*(1-smooth(edge/10))
  };
  site.depth=(t,f)=>{const p=point(t,f);return ground(...p)-site.base(...p)};
  site.walk=t=>.23+(site.median ? .28 : 1.35)*smooth(min(t-from,to-t)/86);
  // Only the open ramps are subtracted. Keep the original textured terrain
  // and its local street network above the closed roof.
  for(let k=0;k<pitch.length;k++){
   if(k>=i&&k<j)continue;
   const l=marks[k],r=marks[k+1],w=half-.11;
   const outline=[point(l,-w),point(l,w),point(r,w),point(r,-w)];
   const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
   boxes.push({left:min(...xs),right:max(...xs),top:min(...zs),bottom:max(...zs),
    distances:[(x,z)=>u(x,z)-l,(x,z)=>r-u(x,z),...sides.map(d=>(x,z)=>w+d*(v(x,z)-V[k]-pitch[k]*(u(x,z)-l)))]})
  }
  staticAreas.push({x,z,r:1350,fn:g=>build(g,site)})
 }
 // Subtract each convex open ramp from terrain triangles. New edge vertices
 // retain their barycentric DEM height and texture coordinates, so the
 // remaining triangles join adjacent tiles at the exact original locations.
 function clip(p,uv,idx){
  const x0=p[0],z0=p[2],x1=p[p.length-3],z1=p[p.length-1];
  for(const {left,right,top,bottom,distances} of boxes){
   if(x1<left||x0>right||z1<top||z0>bottom)continue;
   const old=idx.slice();idx.length=0;
   function fan(poly){for(let i=2;i<poly.length;i++)idx.push(poly[0],poly[i-1],poly[i])}
   function cross(a,b,f){
    const n=p.length/3;
    for(let i=0;i<3;i++)p.push(p[3*a+i]+(p[3*b+i]-p[3*a+i])*f);
    for(let i=0;i<2;i++)uv.push(uv[2*a+i]+(uv[2*b+i]-uv[2*a+i])*f);
    return n
   }
   for(let k=0;k<old.length;k+=3){
    const a=old[k],b=old[k+1],c=old[k+2];
    if(max(p[3*a],p[3*b],p[3*c])<left||min(p[3*a],p[3*b],p[3*c])>right||
       max(p[3*a+2],p[3*b+2],p[3*c+2])<top||min(p[3*a+2],p[3*b+2],p[3*c+2])>bottom){
      idx.push(a,b,c);continue
    }
    let ring=[a,b,c];
    for(const fn of distances){
     if(ring.length<3)break;
     const keep=[],inside=[];
     let prev=ring.at(-1),d=fn(p[3*prev],p[3*prev+2]);
     for(const next of ring){
      const h=fn(p[3*next],p[3*next+2]);
      if(h*d<0){const t=cross(prev,next,d/(d-h));keep.push(t);inside.push(t)}
      if(h<=0)keep.push(next);
      if(h>=0)inside.push(next);
      prev=next;d=h
     }
     fan(keep);ring=inside
    }
   }
  }
 }
 // Retain the centre lines of the adjacent streets, but trim the apron
 // where a generic fixed-width shoulder would roof over the footway.
 const mergeIds=new Set([232292606,232292609,174727160,174727171]);
 const sidePieces=new Map();
 function pieceKey(a,b,id){return id+'/'+[...a,...b].map(n=>Math.round(n*10)).join(',')}
 for(const r of OSM.roads)if(mergeIds.has(r[0])){
  const q=unpack(r[7]),t=sites[r[0]>200000000?1:2];
  t.service??=[];
  for(let j=1;j<q.length;j++){
   const a=q[j-1],b=q[j],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
   const l=t.u(...a),h=t.u(...b);
   if(min(l,h)>t.to||max(l,h)<t.from||min(l,h)>t.a&&max(l,h)<t.b||len>160)continue;
   sidePieces.set(pieceKey(a,b,r[0]),true);
   t.service.push({a,b,len,width:r[2]})
  }
 }
 function service(g,t){
  const save=g.offset;
  g.offset=(x,z)=>{
   const u=t.u(x,z);
   return Math.min(u-t.from,t.to-u)<14?t.base(x,z):ground(x,z)
  };
  try{
   for(const {a,b,len,width} of t.service||[]){
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
    const n=Math.ceil(len/2);
    function at(i,sign){
     const x=a[0]+dx*len*i/n,z=a[1]+dz*len*i/n,u=t.u(x,z);
     const v=t.v(x,z)-t.side(u);
     const extent=min(1,max(0,min(u-t.from,t.to-u)/7));
     const L=Math.sign(v)*min(t.half*extent,abs(v));
     const X=x-dz*width*.5*sign,Z=z+dx*width*.5*sign;
     const h=t.v(X,Z)-t.side(t.u(X,Z));
     const clamped=v>0?max(h,L):min(h,L);
     return [X-(clamped-h)*Math.sin(t.angle),.069,Z+(clamped-h)*Math.cos(t.angle)]
    }
    for(let i=0;i<n;i++){
     const q=[at(i,1),at(i+1,1),at(i+1,-1),at(i,-1)];
     g.face(q,0x767b80,0,len/n/6,width/6)
    }
   }
  }finally{g.offset=save}
 }
 function replace(a,b,r){
  if(mergeIds.has(r[0]))return sidePieces.has(pieceKey(a,b,r[0]));
  if(r[6]!=='151')return false;
  for(const t of sites){
   if(!t.ids.includes(r[0]))continue;
   const m=t.u((a[0]+b[0])/2,(a[1]+b[1])/2);
   if(m>t.from&&m<t.to)return true
  }
  return false
 }
 const tracks=new Set([...former,...sites.flatMap(t=>t.ids)]);
 function trafficWay(id){return tracks.has(id)?id:undefined}
 function footway(x,z){
  for(const t of sites){
   if(abs(x-t.x)>t.limit||abs(z-t.z)>t.limit)continue;
   const u=t.u(x,z);
   if(u>t.from&&u<t.to&&abs(t.v(x,z)-t.side(u))<t.half+.24)return true
  }
  return false
 }
 // Choose the same level while crossing a covered portion from the side.
 // Driving and walking follow the entrance until the actor leaves the slab.
 // Explicit OSM IDs take precedence for traffic and independent probes.
 let previous=null;
 function elevation(x,z,id){
  for(const t of sites){
   if(abs(x-t.x)>t.limit||abs(z-t.z)>t.limit)continue;
   const u=t.u(x,z),v=t.v(x,z)-t.side(u);
   if(u<t.from||u>t.to||abs(v)>t.half+10)continue;
   if(id!=null&&!t.ids.includes(id))return;
   let onTop=abs(v)>t.half;
   const covered=u>t.a&&u<t.b;
   if(id==null&&typeof S!=='undefined'&&!S.air&&!S.drive&&abs(x-S.x)+abs(z-S.z)<3){
    if(covered&&!onTop&&previous&&previous.site===t&&abs(x-previous.x)+abs(z-previous.z)<5)onTop=previous.onTop;
    previous={site:t,x,z,onTop}
   }
   if(onTop)return;
   return t.base(x,z)+(abs(v)>t.edge+.2?t.walk(u)-.082:0)
  }
 }
 // Both the Nambu collision proxies and visible walls use the same sections,
 // including a raised passage beside the carriageways at Satsunai.
 function slices(t,interval,emit){
  for(let i=1;i<t.marks.length;i++){
   const start=t.marks[i-1],end=t.marks[i];
   const count=Math.ceil((end-start)/interval);
   for(let j=0;j<count;j++){
    const a=start+(end-start)*j/count,b=start+(end-start)*(j+1)/count;
    emit(a,b,(a+b)/2,b-a,a>=t.a-.0001&&b<=t.b+.0001)
   }
  }
 }
 function walls(p,x,z){
  for(const t of sites){
   if(abs(x-t.x)>t.limit+90||abs(z-t.z)>t.limit+90)continue;
   const centre=t.u(x,z);
   if(abs(t.v(x,z))>100)continue;
   function xyh(a,v,h=0){
    const [X,Z]=t.point(a,v);return [X,t.base(X,Z)+h,Z]
   }
   function quad(a,b,c,d){p.push(...a,...b,...c,...a,...c,...d)}
   slices(t,5,(l,r,m,len,closed)=>{
    if(abs(m-centre)>86||m<t.from+4||m>t.to-4)return;
    if(closed)quad(xyh(l,-t.half,5.17),xyh(r,-t.half,5.17),xyh(r,t.half,5.17),xyh(l,t.half,5.17));
    for(const d of sides){
     function wall(v,h0,h1){
      quad(xyh(l,d*v,-.1),xyh(r,d*v,-.1),xyh(r,d*v,h1),xyh(l,d*v,h0))
     }
     const outer=t.half-.19;
     const barrier=u=>max(1.02,t.depth(u,outer*d)+.48);
     wall(outer,closed?5.17:barrier(l),closed?5.17:barrier(r));
     if(closed)wall(t.edge+.17,5.17,5.17);
     else if(!t.median)wall(t.edge+.17,t.walk(l)+.75,t.walk(r)+.75);
     if(t.median)wall(closed?.305:t.median*.78,closed?5.17:.32,closed?5.17:.32)
    }
   })
  }
 }
 // The existing rail-height profile is independent of the cut. The two
 // approaches carry a ballast berm, tapering back to the adjoining decks.
 // Keep the two upper frontage streets and the portal lip open.
 function fill(g,t){
  if(t.key==='park')return;
  const id=t.key==='yayoi'?545661687:1556533395;
  const axis=unpack(OSM.rails.find(r=>r[0]===id)[2]);
  const save=g.offset;g.offset=()=>0;
  try{
   const limit=id===545661687?88:101;
   for(let j=1;j<axis.length;j++){
    const [x,z]=axis[j-1],[X,Z]=axis[j],L=Math.hypot(X-x,Z-z);
    const dx=(X-x)/L,dz=(Z-z)/L;
    if(X<t.x-limit-2||x>t.x+limit+2)continue;
    for(const d of sides){
     function section(u){
      const cx=x+dx*u,cz=z+dz*u;
      const taper=smooth((limit-Math.abs(cx-t.x))/29);
      const rail=railElevation(cx,cz,id);
      const point=v=>[cx-v*dz*d,cz+v*dx*d];
      const [A,B]=point(2.27);
      const top=ground(A,B)-.25+taper*(rail-ground(A,B)-.21);
      let reach=2.5;
      for(let p=2.9;p<(id===545661687?10:6);p+=.49){
       const [a,b]=point(p),n=t.u(a,b);
       if(abs(n)>t.b-1.85&&abs(t.v(a,b)-t.side(n))<t.half+2)break;
       if(typeof overRoad==='function'&&!footway(a,b)&&overRoad(a,b,1))break;
       reach=p
      }
      const [C,D]=point(reach),h=ground(C,D)-.25;
      const toe=max(h,top-(reach-2.27)*.86);
      return [[A,top,B],[C,toe,D],[C,h,D]]
     }
     const count=Math.ceil(L/3.5);
     let l=section(0);
     for(let k=1;k<=count;k++){
      const r=section(k*L/count);
      if(abs(r[0][0]-t.x)<limit+4){
       const face=(a,b,c,e,col,tex=-1)=>g.face(d===1?[a,b,c,e]:[b,a,e,c],col,tex);
       face(l[0],l[1],r[1],r[0],0x859356);
       face(l[1],l[2],r[2],r[1],0x99998c,11);
       face(l[0],r[0],[r[0][0],r[2][1],r[0][2]],[l[0][0],l[2][1],l[0][2]],0x7f8171)
      }
      l=r
     }
    }
   }
  }finally{g.offset=save}
 }
 function build(g,t){
  fill(g,t);
  service(g,t);
  const save=g.offset,{point,edge,median,half,from,to,a,b,angle}=t;
  const park=t.key==='park',yayoi=t.key==='yayoi',single=!median;
  const cream=0xe9e8d7,steel=0x64747b,black=0x30363a,slab=0xb9b8ae,base=t.base;
  g.offset=base;
  const baseAt=(u,v)=>base(...point(u,v));
  const box=(u,h,v,w,y,d,c,tex=-1)=>{const [x,z]=point(u,v);g.box(x,h,z,w,y,d,angle,c,tex)};
  const span=(l,r,v,w,h,c,tex=-1)=>g.line(...point(l,v),...point(r,v),w,h,c,tex);
  const post=(u,v,y,h,w,c)=>g.pole(...point(u,v),y,h,w,c,7);
  // Facing the approach, not a mirrored sign on the back of the slab.
  function sign(u,y,v,w,h,dir,label,bg,fg=cream){
   const [x,z]=point(u,v);
   g.sign(x,y,z,w,h,angle-dir*Math.PI/2,label,bg,fg)
  }
  try{
   slices(t,3.8,(l,r,m,len,closed)=>{
    const asphalt=closed?0x585a5e:0x686d72;
    // Two contiguous strips with an expansion seam along the median.
    for(const d of sides){
     span(l-.017,r+.017,d*edge/2,edge+.018,.082,asphalt,0);
     span(l,r,d*(edge-.42),.153,.106,cream);
     span(l,r,d*(edge-.117),.114,.107,0x494d4c);
     const end=min(m-from,to-m);
     if(median){
      const h=park?.29:.24;
      box(m,h*.5+.044,d*median*.5,len+.013,h,median,0xbbb9b0,11);
      span(l,r,d*(median+.18),.136,.109,cream);
      if(end>8){
       box(m,.33,d*(median-.096),len+.018,.127,.198,0xd3d1c9);
       if(!closed&&yayoi)post(m,d*(median-.37),.35,.76,.054,0xd89323)
      }
     }
     const walk=t.walk(m),v=d*edge,clear=half-edge;
     // Wheel kerb separates the footpath from the carriageway. Side ramps
     // on the two railway crossings are independent of the through road.
     box(m,walk/2-.23,d*(half+edge)*.5,len+.06,walk+.46,clear+.05,0x9d9d97,11);
     box(m,walk+.039,v+d*.089,len+.04,.086,.24,0xc3c0b7);
     span(l,r,d*(edge+clear*.5),clear-.36,walk+.016,single?0x717777:0x92938f,11);
     if(closed){
      box(m,2.61,d*(half-.042),len+.027,5.37,.484,0x777d7d,11);
      box(m,2.68,v+d*.16,len+.047,5.19,.39,yayoi?0x929797:0x888986,11);
      box(m,.59,v-d*.056,len+.04,1,.06,0x686c6b);
      box(m,1.32,v-d*.071,len+.04,.068,.046,park?0xc1a866:0xd2d3c8);
      // Narrow soffit ledges and cable trays.
      box(m,4.86,v-d*.142,len+.04,.39,.24,0x62696b);
      box(m,4.54,v-d*.213,len+.04,.075,.14,0x848884);
      if(median)box(m,2.67,d*.141,len+.036,5.19,.313,0x969795,11);
      // The apparent slab thickness follows the park or the railway above.
      const depth=max(5.78,min(t.depth(l,d*half),t.depth(r,d*half),t.depth(m,0))-.43);
      box(m,(5.17+depth)*.5,d*half*.5,len+.036,depth-5.17,half+.035,0x737773,11);
     }else{
      const u=d*(half-.015),rise=max(walk+.23,t.depth(m,u)+.35);
      const h0=max(walk+.23,t.depth(l,u)+.35),h1=max(walk+.23,t.depth(r,u)+.35);
      // Concrete panel top follows the retained ground. A wider outward
      // flange hides sub-decimetre irregularities at the triangular DEM seam.
      const q=(s,h,V=u)=>{const [x,z]=point(s,V);return [x,h,z]};
      const wall=(q0,q1,q2,q3,color,tex=-1)=>g.face(d===1?[q0,q1,q2,q3]:[q1,q0,q3,q2],color,tex,1,1);
      const inner=u-d*.205,outer=u+d*.36;
      wall(q(l,h0,inner),q(r,h1,inner),q(r,-.52,inner),q(l,-.52,inner),slab,11);
      wall(q(l,-.51,outer),q(r,-.51,outer),q(r,h1,outer),q(l,h0,outer),0xa9ac9d,11);
      wall(q(l,h0,inner),q(r,h1,inner),q(r,h1,outer),q(l,h0,outer),0xd3d3cc);
      box(m,(rise-.48)*.5,u,len+.035,rise+.31,.33,0xb2b2a8);
      box(m,walk+.045,inner-d*.027,len+.015,.086,.078,0x71746e);
      if(rise>walk+.53){
       box(m,(rise+walk)*.5,inner-d*.015,.029,rise-walk,.04,0x81857f);
       box(m,walk+.32,inner-d*.027,.169,.24,.05,0x696b63);
       box(m,walk+.36,inner-d*.061,.102,.142,.036,0x33362f)
      }
      if(end>6){
       // Rails are drawn as sloping faces with the same joints as the wall.
       for(const h of [.32,.73,.99])wall(q(l,h0+h),q(r,h1+h),q(r,h1+h+.046),q(l,h0+h+.046),steel);
       post(l,u,h0-.026,1.084,.052,steel);
       post(m,u,.5*(h0+h1)-.026,1.084,.041,steel);
       if(single){
        post(m,d*(edge+.14),walk,1.06,.075,black);
        for(const h of [1,.54]){
         const v=d*(edge+.14);
         wall(q(l,t.walk(l)+h,v),q(r,t.walk(r)+h,v),q(r,t.walk(r)+h+.069,v),q(l,t.walk(l)+h+.069,v),black)
        }
       }
      }
     }
    }
   });
   // Centre and lane markings stay in the surveyed direction of the road.
   for(let l=from+3;l<to-3;l+=10){
    const r=min(l+4.9,to-3);
    if(single)span(l,r,0,.147,.109,cream);
    else for(const d of sides)span(l,r,d*(median+edge)*.5,.155,.109,cream)
   }
   for(let l=from+7;l<to-6;l+=13.5){
    for(const d of sides){
     const v=d*(edge-.15);
     box(l,.111,v,.73,.034,.195,0x3c4040);
     for(let j=-3;j<=3;j++)box(l+j*.096,.133,v,.023,.024,.188,0x818384)
    }
   }
   for(let l=a+2.32;l<b;l+=park?7.9:6.4){
    for(const d of sides){
     const v=d*(edge-(single?.66:.8));
     box(l,4.8,v,1.76,.22,.48,0x424749);
     box(l,4.67,v,1.54,.11,.39,t.light);
     box(l,4.64,v-d*.186,1.49,.097,.103,0xfff4c6);
     box(l,4.977,v,.14,.25,.13,0x98948a);
     box(l,3.94,d*(half-1.62),1.07,.145,.27,0xfff5d1)
    }
   }
   for(const d of sides){
    const portal=d===1?b:a;
    // Entrance framing, individual dark enamel characters, rail and fascia.
    const concrete=park?0xe1dfd4:0xbcbdb8;
    box(portal+d*.075,5.719,0,.44,1.11,half*2+.6,concrete,11);
    box(portal+d*.091,6.31,0,.52,.123,half*2+.74,0xd8d7ce);
    box(portal+d*.29,5.208,0,.061,.086,half*2,0x7a807f);
    if(park){
     // A solid beam across the eastern portal faces the low approach.
     const room=t.depth(portal,0)-6.32;
     if(room>.06)box(portal,6.32+room*.5,0,.42,room,half*2+.13,concrete,11)
    }
    const label=t.name;
    for(let j=0;j<label.length;j++){
     const off=-d*(j-(label.length-1)/2)*(single?.55:.675);
     box(portal+d*.343,5.75,off,.075,.493,.492,0x282c2d);
     sign(portal+d*.39,5.75,off,.437,.437,d,label[j],0x292d30)
    }
    for(let p=-half+.32;p<half;p+=2.22)post(portal,p,6.34,1.026,.039,steel);
    for(const h of [6.65,7.35])box(portal,h,0,.07,.058,half*2,steel);
    for(const side of sides){
     for(const v of [edge+.16,half-.07]){
      box(portal+d*.13,2.66,side*v,.48,5.22,.47,concrete,11);
      box(portal+d*.391,1.03,side*v,.067,1.31,.29,0xe0a339);
      for(let i=0;i<4;i++)box(portal+d*.436,.52+i*.295,side*v,.035,.132,.285,0x313437)
     }
    }
    const signU=portal+d*(park?37:22),f=single?d*(edge+.27):0;
    post(signU,f,single?t.walk(signU):.29,3.65,.07,steel);
    const sy=single?t.walk(signU)+2.93:3.15;
    box(signU,sy,f,.132,1.41,single?.87:1.06,0x787976);
    sign(signU+d*.081,sy+.441,f,single?.83:1.02,.43,d,'注 意',0xe9b038,black);
    sign(signU+d*.081,sy-.235,f,single?.83:1.02,.87,d,'大雨時\n冠水注意',0xf7f7f1,0x9e392a);
    if(median){
     box(portal+d*.026,2.65,0,.56,5.13,.657,concrete,11);
     box(portal+d*.38,1.16,0,.19,1.63,.51,0xf1b535);
     for(let j=0;j<5;j++)box(portal+d*.497,.56+j*.29,0,.073,.114,.493,0x32312b)
    }
    for(let i=0;i<4;i++){
     const u=portal+d*(11+31*i);
     if(u<from+4||u>to-4)break;
     const v=d*(edge+.32),h=t.walk(u);
     post(u,v,h,7.1,.101,steel);
     box(u,h+7,v-d*1.15,.128,.113,2.45,steel);
     box(u,h+6.91,v-d*2.32,.465,.236,.92,0x727875);
     box(u,h+6.78,v-d*2.32,.412,.061,.79,cream)
    }
   }
  }finally{g.offset=save}
 }
 function stops(){
  return sites.map(t=>{
   const reverse=t.key!=='yayoi',d=reverse?1:-1;
   const u=(reverse?t.b:t.a)+d*(t.key==='park'?51:62),l=d*(t.median?3.42:1.84);
   const [x,z]=t.point(u,l),[X,Z]=t.point(u-42*d,l);
   const [A,B]=t.point(u+d*42,48*d);
   return [t.name,t.en,[A,79,B,t.x,1,t.z],[x,1.76,z,X,2.67+t.base(X,Z)-t.base(x,z),Z]]
  })
 }
 return {sites,stops,replace,clip,elevation,walls,falseDeck,trafficWay,footway}
})();
