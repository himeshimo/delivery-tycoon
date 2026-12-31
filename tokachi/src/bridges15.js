// Two whole-span structures. Local u increases toward Otofuke or Makubetsu,
// v<0 on the left carriageway. Coordinates are OSM decimetres converted to m.
// The engineering length applies to the girder. End plates absorb the small
// difference between the OSM projection and the published length.
const bridges15=(()=>{
 const ids=new Set(),ways=new Map(OSM.roads.map(r=>[r[0],r])),zones=[];
 // Keep a batch private until all members are complete. Streaming can take
 // over the generator if the player jumps here before the idle work ends.
 function register(x,z,r,b){
  let task;
  const begin=()=>{
   if(!task){
    const batch=new Batch(true);
    task={batch,steps:members(batch,b)}
   }
   return task
  };
  const zone={x,z,r,fn(g){
   const {batch,steps}=begin();
   while(!steps.next().done){}
   Object.assign(g,batch);task=null
  },warm(deadline){
   const {batch,steps}=begin();
   do{
    if(steps.next().done){
     zone.mesh=batch.finish();zone.mesh.visible=false;
     scene.add(zone.mesh);task=null;break
    }
   }while(performance.now()<deadline)
  }};
  zones.push(zone);staticAreas.push(zone)
 }
 if(typeof requestIdleCallback==='function'){
  const prepare=idle=>{
   if(!window.ready){setTimeout(()=>requestIdleCallback(prepare),80);return}
   const zone=zones.find(z=>!z.mesh);
   if(!zone)return;
   zone.warm(performance.now()+min(3,idle.timeRemaining()));
   requestIdleCallback(prepare,{timeout:250})
  };
  requestIdleCallback(prepare)
 }
 function span(name,en,axis,reverse,paths,length,width,crown){
  const [a,b]=unpack(ways.get(axis)[7]),[B,A]=unpack(ways.get(reverse)[7]);
  const x=(a[0]+A[0])/2,z=(a[1]+A[1])/2,dx=(b[0]+B[0])/2-x,dz=(b[1]+B[1])/2-z;
  const run=hypot(dx,dz),C=dx/run,D=dz/run,inset=(run-length)/2;
  const local15=(X,Z)=>[(X-x)*C+(Z-z)*D-inset,(Z-z)*C-(X-x)*D];
  const point=(u,v)=>[x+(u+inset)*C-v*D,z+(u+inset)*D+v*C];
  const list=[axis,reverse,...paths];for(let id of list)ids.add(id);
  const ends=[[a,b],[A,B]].map(([p,q],k)=>[structure011.roadH(...p,list[k]),structure011.roadH(...q,list[k])]);
  const main=axis===177181808;
  function grade(u,v){
   const t=clamp((u+inset)/run,0,1),c=clamp(.5+v/(main?13.65:10.57),0,1);
   // Smooth the estimated approach heights across the span. No DEM following
   // over the water. The crest shape is an estimate from the elevation drawing.
   let h=mix(mix(...ends[0],t),mix(...ends[1],t),c);
   return h+4*t*(1-t)*crown
  }
  const obj={point,local15,grade,name,en,main,length,width,axis,reverse,paths,list,angle:atan2(D,C),run,inset};
  const [X,Z]=point(length/2,0);
  register(X,Z,main?1730:1660,obj);
  return obj
 }
 const tok=span('十 勝 大 橋','Tokachi Bridge',177181808,177181804,[902244335,1044504830],501,32.8,3.74);
 const sat=span('札 内 橋','Satsunai Bridge',177735249,463809942,[557687879,557687880],622.4,25.2,.24);
 function elevation(x,z,id){
  const b=x>2200&&x<3010&&z> -770?sat:x>10&&x<325&&z> -2180&&z< -1610?tok:null;
  if(!b||(id!=null&&!b.list.includes(id)))return;
  let [u,v]=b.local15(x,z);
  if(abs(v)>b.width/2+.15||u< -b.inset-.06||u>b.length+b.inset+.06)return;
  return b.grade(u,v)
 }
 const rc=0xb8b8af,pale=0xd5d4ce,cast=0xa3a49e,zinc=0x9da9ab,inox=0xbac5c6,carbon=0x444d51;
 function* members(g,b){
  const {main,point,grade,angle,length:L,width,inset}=b,save=g.offset;
  const F=local(g,...point(0,0),angle),box=F.box;
  g.offset=(x,z)=>grade(...b.local15(x,z));
  const at=(u,y,v)=>{let [x,z]=point(u,v);return [x,y,z]};
  // Longitudinal shell from two transverse profiles. Use for box girders,
  // sloping webs and kerbs, including soffits visible from the riverbanks.
  function shell(u,U,q,col,tex=11){
   for(let j=0;j<q.length;j++){
    const [v,y]=q[j],[w,Y]=q[(j+1)%q.length];
    g.face([at(u,y,v),at(U,y,v),at(U,Y,w),at(u,Y,w)],Array.isArray(col)?col[j]:col,tex)
   }
  }
  function lamp(u,s,v){
   let m=v*s,y=main?10.47:9.43;
   const pole=(h,H,r,tint)=>g.pole(...point(u,m),h,H,r,tint,9);
   if(main||s===-1){
    box(u,.36,m,.49,main?.36:.71,.48,cast,11);
    pole(.54,.29,.165,carbon);pole(.8,y-1.3,.107,zinc);
    for(let h of [1.2,1.56,y-1.31])pole(h,.085,.128,carbon)
   }
   const head=(z,h,Z,H,w)=>{
    const q=[[z*s,h],[Z*s,H],[Z*s,H-w],[z*s,h-w]];
    shell(u-w/2,u+w/2,q,zinc,-1);
    for(let a of [-1,1])g.face(q.map(([V,Y])=>at(u+w*.5*a,Y,V)),zinc)
   };
   if(main)head(v,y-.52,v-.64,y-.14,.126);
   else{
    head(0,y-.52,-.68,y+.48,.138);
    head(-.68,y+.48,-2.03,y+1.18,.126);
    y+=1.32;v=-1.39;m=v*s
   }
   head(v-.64,y-.14,v-1.9,y,.119);
   box(u,y-.074,m-1.93*s,.436,.175,.89,carbon);
   box(u,y-.128,m-1.93*s,.444,.073,.9,inox);
   box(u,y-.185,m-2.02*s,.345,.065,.62,0xf6f2dc)
  }
  function plate(u,s,off){
   const B=local(g,...point(u,s*off),angle-s*pi/2);
   B.box(0,3.05,0,2.96,1.03,.085,metal);
   B.sign(0,3.05,.052,2.92,1.0,b.name+'\n'+b.en,0x12447d);
   for(let y of [2.77,3.33])B.box(0,y,-.082,2.9,.044,.052,inox);
   for(let d of [-1,1]){
    const [x,z]=B.point(d*.9,-.158);
    g.pole(x,z,.18,3.32,.056,zinc,8);
    B.box(d*.9,.32,-.158,.24,.275,.24,rc,11)
   }
  }
  const mid=main?2.78:1.17,edge=main?10.92:9.31,half=width/2,outer=half-.18;
  const lanes=main?6.825:5.285;
  const parts=Math.ceil(L/6);
  for(let j=0;j<parts;j++){
   if(j%3===0)yield;
   const u=j*L/parts,U=(j+1)*L/parts,m=(u+U)/2,w=U-u;
   const apron=j===0?u-inset-.22:u,end=j===parts-1?U+inset+.22:U;
   if(main){
    // 4-cell PC girder with deepened root at the two pylons.
    const H=3.34+1.35*max(0,1-min(abs(m-125),abs(m-376))/69);
    // The change in crossfall must be a vertex on both the wearing
    // course and the slab. Otherwise an interpolated concrete chord cuts
    // through the road even when the raycast height is within tolerance.
    shell(u,U,[[-16.4,.02],[-6.825,.02],[6.825,.02],[16.4,.02],[16.4,-.58],[11.5,-1.13],[10.32,-H],[-10.32,-H],[-11.5,-1.13],[-16.4,-.58]],[rc,rc,rc,pale,cast,rc,0x787b79,rc,cast,pale]);
    box(m,.078,0,w,.235,mid*2-.12,0xaaa7a2,11)
   }else{
    // New downstream carriageway box and old upstream T beams. The separate
    // river-side footway is carried on galvanized outriggers.
    shell(u,U,[[-12.6,.021],[-5.285,.021],[-.82,.021],[-.82,-.36],[-2.5,-.59],[-3.12,-1.96],[-9.06,-1.96],[-9.9,-.68],[-12.6,-.42]],rc);
    shell(u,U,[[.98,.015],[5.285,.015],[9.48,.015],[9.48,-.39],[.98,-.39]],0xacafac);
    for(let k=0;k<5;k++){
     let v=1.66+k*1.775;
     box(m,-1.119,v,w,1.5,.325,0xa4a6a0,11);
     box(m,-1.89,v,w,.31,.77,0x989a96,11)
    }
    const footway=435.6,stop=min(footway,U);
    if(u<footway){
     shell(u,stop,[[9.49,.024],[12.6,.024],[12.6,-.273],[9.49,-.273]],0x869192);
     for(let v of [9.82,12.24])box((u+stop)*.5,-.38,v,stop-u,.293,.156,0x667976);
     const braces=[[8.68,-.42],[12.38,-.24],[8.68,-1.57]];
     shell(m-.134,m+.134,braces,0x83928f,-1);
     for(let d of [-.134,.134])g.face(braces.map(([v,y])=>at(m+d,y,v)),0x778887);
    }
    if(U>footway)shell(max(u,footway),U,[[9.48,.024],[12.6,.024],[12.6,-.34],[9.48,-.67]],rc);
    box(m,-.1,0,w,.297,2.18,0x727974)
   }
   for(const s of [-1,1]){
    // Match the transverse interpolation break at each lane divider. A
    // single 8 m strip could otherwise hide paint on the lower carriageway.
    for(let [centre,span] of [[(lanes+mid)*.5,lanes-mid],[(lanes+edge)*.5,edge-lanes]])
     g.line(...point(apron,s*centre),...point(end,s*centre),span,.082,main?0x6b7077:0x696f76,18);
    for(let side of [mid+.407,edge-.415])F.line(u,s*side,U,s*side,.153,.107,ivory);
    const kerb=main?0xd4d6d3:0xbbbdb8;
    box(m,.11,s*(edge+half)*.5,w,.176,half-edge,main?0x9e9d98:0xacaba9,11);
    box(m,.245,s*(edge+.114),w,.265,.269,kerb,11);
    box(m,.269,s*outer,w,.215,.36,rc,11);
    box(m,.225,s*(mid-.17),w,.318,.34,kerb,11);
    for(let k of [.465,.72])box(m,k,s*(mid-.137),w,.127,.106,inox);
    for(let h of [.55,.82,1.088])box(m,h,s*(edge+.17),w,.093,.113,inox);
    for(let h of [.51,.865,1.294])box(m,h,s*outer,w,h>1?.114:.069,.115,main?0x889293:0x829794);
    box(m,-.252,s*(half+.005),w,.063,.03,carbon)
   }
  }
  for(const s of [-1,1]){
   for(let j=0;j<L;j+=10)F.line(j,lanes*s,min(L,j+5),lanes*s,.146,.108,0xf1eee6);
   for(let u=.46;u<L;u+=2.5){
    if(round((u-.46)/2.5)%20===0)yield;
    box(u,.523,s*(mid-.183),.1,.594,.119,zinc);
    box(u,.705,s*(edge+.182),.113,.855,.119,zinc);
    box(u,.814,s*outer,.127,1.03,.149,main?0x808a8c:0x7a918c);
    if(round((u-.46)/2.5)%4===0){
     box(u,.98,s*(mid-.193),.11,.4,.13,carbon);
     box(u,1.126,s*(mid-.193),.129,.108,.139,s<0?0xf7c048:ivory)
    }
   }
   let n=main?13:16;
   for(let j=0;j<n;j++)lamp((j+.5)*L/n,s,main?edge+.69:0);
   if(!main){
    // Powder-coated vertical infill below the tubular guard, seen on R38.
    // A folded strip keeps its depth in oblique views with four triangles.
    for(let j=.22;j<L;j+=.3125){
     if(round((j-.22)/.3125)%130===0)yield;
     const v=s*outer;
     for(let d of [-1,1])g.face([at(j,.53,v-.018*s),at(j,1.26,v-.018*s),at(j+d*.029,1.26,v+.018*s),at(j+d*.029,.53,v+.018*s)],0x70817e)
    }
   }
   plate(s<0?18:L-18,s,edge+1.695);
   for(let t of [1.35,L-1.35]){
    box(t,.727,s*outer,1.1,1.407,.49,main?0x7c898d:0x94938a,11);
    box(t,1.427,s*outer,1.19,.118,.556,carbon)
   }
  }
  for(let k of [.64,L-.64]){
   const depth=grade(k,0)-ground(...point(k,0))+2.5;
   box(k,-depth*.5-.13,0,1.31,depth,width-.7,cast,11);
   for(let d of [-.12,0,.12])F.line(k+d,-edge,k+d,edge,.076,.117,d===0?0x383d3e:0x777c7b)
  }
  // Use a horizontal datum for the tower and tension members, independent of
  // deck camber. Twin 200 mm sheaths at every anchorage in one central plane.
  function* pylon(u){
   const y0=grade(u,0);
   const under=max(8,y0-ground(...point(u,0))+2);
   g.offset=()=>y0;
   box(u,-under+.57,0,10.1,1.64,22.2,0x878986,11);
   box(u,-(under+4.25)/2,0,4.54,under-4.25,17.23,0xb8b9b5,11);
   box(u,-4.92,0,5.75,.865,19.78,0x9ea19c,11);
   const corners=(w,d,t)=>[[w-t,d],[w,d-t],[w,-d+t],[w-t,-d],[-w+t,-d],[-w,-d+t],[-w,d-t],[-w+t,d]];
   const foot=corners(1.94,2.25,.36),crown=corners(1.68,2.4,.349);
   for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const pt=(C,k,h)=>at(u+C[k][0],h,C[k][1]);
    g.face([pt(foot,i,.11),pt(foot,j,.11),pt(crown,j,67.71),pt(crown,i,67.71)],i%2?0xe5e4dd:0xcecfcb,11)
   }
   box(u,67.84,0,3.35,.32,4.72,0xf0f1ec);
   box(u,67.48,0,3.43,.074,4.82,0x849095);
   box(u,.81,0,4.219,1.4,4.68,0xb3b6b3,11);
   for(let s of [-1,1]){
    box(u+s*1.24,68.13,0,.34,.247,.382,carbon);
    box(u+s*1.24,68.35,0,.19,.203,.197,0xb23927)
   }
   // Lines and bands use the same inclined frame as the stay. Each ring
   // closes at the same section so there are no floating anchor cylinders.
   function stay(U,h,v){
    const target=grade(U,v)+.591-y0;
    const P=u+Math.sign(U-u)*1.48,X=U-P,Y=target-h,length=hypot(X,Y);
    function tube(a,b,r,R,tint){
     function vertex(f,i,size){
      const t=i*pi/3,A=cos(t)*size/length;
      return at(P+X*f-Y*A,h+Y*f+X*A,v+sin(t)*size)
     }
     for(let i=0;i<6;i++)g.face([vertex(a,i,r),vertex(a,i+1,r),vertex(b,i+1,R),vertex(b,i,R)],tint)
    }
    tube(0,1,.1,.1,0xebece9);
    tube(0,1.07/length,.213,.138,0x697477);
    tube(1-2.06/length,1,.157,.236,0x8d9b9c);
    tube(1-2.191/length,1-2.051/length,.179,.179,carbon);
    const s=Math.sign(U-P);
    box(U,.5+target,v,1.03,1.085,.527,0xbbc3c3);
    box(U+s*.32,1.055+target,v,.255,.105,.541,0x616a6d);
   }
   for(let side of [-1,1])for(let j=0;j<16;j++){
    if(j%4===0)yield;
    const U=u+side*(14.1+j*7);
    for(let v of [-.471,.471])stay(U,11.91+3.48*j,v);
    box(U,.411+grade(U,0)-y0,0,1.89,.516,2.39,0xaeb4b2,11);
    box(U,.7+grade(U,0)-y0,0,1.493,.087,1.96,carbon)
   }
   g.offset=(x,z)=>grade(...b.local15(x,z))
  }
  if(main){
   yield* pylon(125);yield* pylon(376)
  }else{
   // 12 + 4 spans. Retain published span ratios; gaps and bearings interpolated.
   for(let k=1;k<16;k++){
    if(k%4===0)yield;
    const u=L*(min(k,12)*39.10+max(0,k-12)*36.25)/(12*39.10+4*36.25);
    for(let side of [-1,1]){
     const v=side*5.32,depth=max(3,grade(u,v)-ground(...point(u,v))+1.94);
     box(u,-depth+.28,v,3.13,.78,10.31,0x878781,11);
     box(u,-(depth+2.33)/2,v,1.87,depth-2.33,7.36,cast,11);
     box(u,-2.488,v,2.61,.667,side<0?10.93:9.21,0xb8b9b1,11);
     for(let m of [-3.3,-1.65,0,1.65,3.3])box(u,-2.078,v+m,1.06,.34,.784,carbon);
     if(side===1||k%4===0)F.line(u,side*mid,u,side*edge,.091,.114,0x434a4d)
    }
   }
  }
  g.offset=save;yield
 }
 function view(b,title,en,u,v,U,yawHeight,air){
  return [title,en,air,[...eye(b,u,v,1.71),...eye(b,U,v,yawHeight)]]
 }
 function eye(b,u,v,y){let [x,z]=b.point(u,v);return [+x.toFixed(4),y,+z.toFixed(4)]}
 function tours(){
  return [
   view(tok,'十勝大橋・帯広側','TOKACHI · NORTHBOUND',9,-8.64,137,12.14,[-130,145,-1652,174,26,-1900]),
   view(tok,'十勝大橋・音更側','TOKACHI · SOUTHBOUND',493,8.59,355,12.6,[388,107,-2205,171,16,-1911]),
   ['十勝大橋・主塔','TOKACHI · PYLON',[28,115,-1815,134,57,-1782],[...eye(tok,84,-5,1.65),...eye(tok,126,-.3,17.55)]],
   view(sat,'札内橋・幕別方面','SATSUNAI · EASTBOUND',1.64,-7.02,126,3.85,[2385,143,-416,2571,3,-554]),
   view(sat,'札内橋・帯広方面','SATSUNAI · WESTBOUND',sat.length-3.1,7.02,495,4.04,[2740,158,-770,2654,4,-493])
  ]
 }
 return {ids,tok,sat,tours,elevation}
})();
window.bridgeStops15=bridges15.tours;
