// Parametric source. Metres. DURVAN. Cabin and mechanical parts are split for reuse.
// Y-up, forward -Z, +X driver side. See docs/van.md for design references.
'use strict';
window.buildVan=function buildVan(K){
 const {T,low,group,mat,box:rounded,mesh,grid,tube,rod,paint,roof,lamp}=K;
 const {PI,sin,cos,sqrt,abs,min,max}=Math,TAU=2*PI;
 function box(g,n,m,size,p,q,r){
  const short=min(...size),len=max(...size);
  return rounded(g,n,m,size,p,q,r&&short>.006&&len>(low?.095:.057)?r:0)
 }
 const brand={make:'',name:'DURVAN',...window.VehicleLibrary?.catalog?.van,...K.vanIdentity};
 const root=group(null,'DURVAN'),body=group(root,'Coachwork'),lights=group(root,'Lighting');
 const slider=['L','R'].map(s=>group(root,'SlideDoor'+s));
 root.userData={eye:[.345,1.37,-.32],look:[.237,1.079,-1.2],fov:77,bag:[0,.632,1.04],make:brand.make,model:brand.name,bodySize:[1.475,1.88,3.39],wheelbase:2.42,track:1.28};
 const dark=mat('Black enamel',0x17191d,.34,.26),rubber=mat('Weatherstrips',0x15191c,0,.77),arch=mat('Graphite cladding',0x25262a,.18,.44);
 const deep=mat('Vent shadow',0x070b0f,0,.85),chrome=mat('Machined aluminium',0xc7d3db,.79,.22),alloy=mat('Satin aluminium',0x929fa8,.61,.31);
 const steel=mat('Steel',0x4c565f,.64,.32),tire=mat('Tyre compound',0x171a1f,0,.78),sole=mat('Tyre tread',0x22262a,0,.88);
 const obsidian=mat('Smoked black enamel',0x111316,.27,.164),silver=mat('Satin rim',0xb7b9bb,.69,.29);
 const ebony=mat('Pillar black',0x1c1d22,.31,.27),gasket=mat('Glass frit',0x101215,.02,.34);
 const glass=mat('Laminated glass',0x405663,.238,.154,{transparent:true,opacity:.316,depthWrite:false});
 const shade=mat('Rear privacy glass',0x20252a,.204,.149,{transparent:true,opacity:.819,depthWrite:false});
 const reflector=mat('Mirror substrate',0x99afb8,.82,.11),signalOff=mat('Turn reflector',0x59341a,.48,.18),red=mat('Ruby surround',0x7c1018,.30,.23);
 const head=lamp('head',0xe9f7ff,3.9),position=lamp('drl',0xe7f8ff,2.05),tails=lamp('tail',0xfc1e24,1.8),stops=lamp('brake',0xff2620,3.8),turns=[lamp('left',0xff8e1d,3),lamp('right',0xff8e1d,3)];
 // Keep a smoked reflection in the off state. Emission retains the nominal LED colour.
 for(const emitter of turns)emitter.color.multiplyScalar(.085);
 for(const emitter of [tails,stops,head])emitter.color.multiplyScalar(.19);
 const lens=mat('Lamp lens',0xc3d3e3,.15,.075,{transparent:true,opacity:.105,depthWrite:false});
 const claret=mat('Taillight bezel',0x790f19,.38,.16);
 for(let m of [dark,ebony,arch,rubber,glass,shade,gasket,obsidian,deep,chrome,steel,silver,lens,alloy,sole,tire,reflector,red,claret,position,head,tails,stops,...turns])m.side=T.DoubleSide;
 paint.metalness=.607;paint.roughness=.302;paint.clearcoat=.56;paint.clearcoatRoughness=.183;
 roof.metalness=.35;roof.roughness=.364;roof.clearcoat=.39;
 const lerp=(a,b,t)=>a+(b-a)*t;
 const sides=[-1,1],seg=n=>low?max(2,Math.ceil(n*.53)):n;
 function dot(g,n,m,pos,r,d=.005){return rod(g,n,m,[pos[0],pos[1],pos[2]-d/2],[pos[0],pos[1],pos[2]+d/2],r,r,28)}
 function trim(g,n,m,p,r){return tube(g,n,m,p,r,max(1,(p.length-1)*(low?1:3)),low?5:8)}
 function line(g,n,m,p,q,r){return rod(g,n,m,p,q,r,r,low?6:9)}
 function seq(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
 // Continuous panel strips, sampled at deliberate changes in curvature.
 function patch(g,n,m,us,vs,fn,flip=false){
  const obj=grid(g,n,m,us.length-1,vs.length-1,(u,v)=>fn(us[Math.round((flip?1-u:u)*(us.length-1))],vs[Math.round(v*(vs.length-1))]));
  // A wheel arch clips several rows of panel samples to a common boundary.
  // Discard zero-area triangles and unreferenced vertices before GLB export.
  const geo=obj.geometry,pts=geo.attributes.position,uv=geo.attributes.uv,ix=geo.index.array;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),keep=[];
  for(let i=0;i<ix.length;i+=3){
   a.fromBufferAttribute(pts,ix[i]);
   b.fromBufferAttribute(pts,ix[i+1]).sub(a);
   c.fromBufferAttribute(pts,ix[i+2]).sub(a);
   if(b.cross(c).lengthSq()>1e-20)keep.push(ix[i],ix[i+1],ix[i+2]);
  }
  if(keep.length<ix.length){
   const p=[],u=[],remap=new Map();
   geo.setIndex(keep.map(idx=>{
    if(!remap.has(idx)){
     remap.set(idx,remap.size);
     p.push(pts.getX(idx),pts.getY(idx),pts.getZ(idx));u.push(uv.getX(idx),uv.getY(idx))
    }
    return remap.get(idx)
   }));
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));
   geo.deleteAttribute('normal');geo.computeVertexNormals()
  }
  return obj
 }
 
 const clamp=t=>min(1,max(0,t));
 const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
 const L=(n=6)=>seq(seg(n),t=>t);
 function frame(g,n,m,pts,r=.0028){
  return tube(g,n,m,pts,r,max(2,pts.length)*(low?1:2),low?5:7,true)
 }
 // Bevelled rounded perimeter on an arbitrary world-space mapping, backed by a return wall.
 function contour(w,h,r,n=6){
  r=min(w*.499,h*.499,r);
  let pts=[];
  for(let k=0;k<4;k++){
   const a=(k===0||k===3?1:-1)*(w*.5-r),b=(k<2?1:-1)*(h*.5-r);
   for(let i=0;i<=seg(n);i++){
    let t=(k+i/seg(n))*PI/2;pts.push([a+r*cos(t),b+r*sin(t)])
   }
  }
  let out=[];
  for(let i=0;i<pts.length;i++){
   let a=pts[i],b=pts[(i+1)%pts.length];out.push(a);
   let N=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(low?.11:.05));
   for(let j=1;j<N;j++)out.push([lerp(a[0],b[0],j/N),lerp(a[1],b[1],j/N)])
  }
  return out
 }
 function plate(g,n,m,F,x,y,w,h,r,d,bevel=.002,depth=.004,turn=1){
  const path=contour(w,h,r);path.push(path[0]);
  const b=min(bevel,.42*min(w,h)),fill=low?[0,.6]:[0,.28,.52,.75];
  const rows=[...fill.map(t=>[t,b,d]),[1,b,d],[1,b*.28,d-.31*b],[1,0,d-b],[1,0,d-b-depth]];
  return patch(g,n,m,path,rows,([u,v],[t,f,z])=>F(x+u*(1-2*f/w)*t,y+v*(1-2*f/h)*t,z),turn>0)
 }
 // Metric contoured badge. All strokes, counters and the separator are geometry.
 const lettering=mat('Satin script',0xe2e3e4,.42,.232);
 function emblem(parent,position,width,rotation=[0,0,0],kind='Mark'){
  const g=group(parent,'Badge'+kind,position,rotation);
  const glyphs=[
   ['D',[[0,0],[0,1],[.84,1],[1.03,.93],[1.16,.75],[1.16,.25],[1.03,.07],[.84,0]],[[.25,.22],[.805,.22],[.9,.31],[.9,.69],[.805,.78],[.25,.78]]],
   ['U',[[0,1],[.26,1],[.26,.33],[.36,.22],[.8,.22],[.9,.33],[.9,1],[1.16,1],[1.16,.28],[1.075,.105],[.89,0],[.27,0],[.085,.105],[0,.28]]],
   ['R',[[0,0],[0,1],[.89,1],[1.06,.94],[1.14,.82],[1.14,.56],[1.045,.428],[.9,.393],[1.2,0],[.869,0],[.595,.365],[.25,.365],[.25,0]],[[.25,.566],[.83,.566],[.886,.622],[.886,.747],[.824,.789],[.25,.789]]],
   [':',[[0,.18],[.178,.18],[.178,.373],[0,.373]]],
   ['V',[[0,1],[.302,1],[.645,.29],[.998,1],[1.297,1],[.774,0],[.5,0]]],
   ['A',[[0,0],[.558,1],[.858,1],[1.411,0],[1.113,0],[1.001,.204],[.41,.204],[.304,0]],[[.516,.408],[.888,.408],[.704,.758]]],
   ['N',[[0,0],[0,1],[.295,1],[.978,.326],[.978,1],[1.224,1],[1.224,0],[.938,0],[.245,.698],[.245,0]]]
  ];
  const sizes=glyphs.map(a=>max(...a[1].map(p=>p[0]))),total=sizes.reduce((a,b)=>a+b)+.51,scale=width/total;
  g.userData={replaceable:true,mark:'DUR:VAN',width};
  let x=-total/2;
  for(let [i,[letter,outer,hole]] of glyphs.entries()){
   for(let dy of (letter===':'?[0,.45]:[0])){
    const line=pts=>pts.map(([u,v])=>new T.Vector2((x+u)*scale,(v+dy-.5)*scale));
    const shape=new T.Shape(line(outer));if(hole)shape.holes.push(new T.Path(line(hole)));
    mesh(g,'Letter'+i,new T.ExtrudeGeometry(shape,{depth:.054*scale,bevelEnabled:!low,bevelSize:.009*scale,bevelThickness:.009*scale,bevelSegments:1}),lettering)
   }
   x+=sizes[i]+.085
  }
  return g
 }
 // y, widest flank, forward extremity, rear extremity, nose and tail radii.
 const sec=[
 [.210,.650,1.590,1.58,.116,.115],[.225,.683,1.629,1.628,.125,.113],
 [.253,.706,1.671,1.658,.12,.11],[.293,.717,1.679,1.667,.114,.102],
 [.346,.722,1.685,1.665,.113,.093],[.445,.726,1.683,1.662,.103,.094],
 [.565,.728,1.680,1.660,.097,.09],[.588,.729,1.677,1.653,.098,.092],
 [.624,.73,1.677,1.642,.094,.092],[.718,.730,1.678,1.646,.089,.088],
 [.744,.730,1.676,1.647,.089,.086],[.773,.729,1.643,1.647,.096,.085],
 [.798,.73,1.625,1.646,.095,.086],[.914,.732,1.621,1.64,.093,.091],
 [.98,.732,1.608,1.639,.092,.091],[1.005,.731,1.594,1.639,.091,.09],
 [1.036,.728,1.569,1.639,.094,.091],[1.074,.725,1.498,1.637,.098,.095],
 [1.112,.720,1.378,1.636,.099,.096],[1.137,.717,1.266,1.635,.094,.097],
 [1.161,.716,1.212,1.635,.088,.097],[1.194,.714,1.183,1.634,.081,.097],
 [1.255,.709,1.131,1.631,.077,.098],[1.414,.693,.999,1.618,.079,.098],
 [1.585,.67,.858,1.598,.088,.1],[1.695,.657,.764,1.579,.103,.112],
 [1.728,.656,.739,1.575,.108,.113],[1.744,.657,.737,1.577,.114,.116],
 [1.755,.659,.733,1.579,.114,.116],[1.785,.652,.707,1.574,.116,.12],
 [1.812,.64,.673,1.561,.125,.127],[1.831,.616,.644,1.539,.13,.13],
 [1.847,.576,.592,1.485,.132,.134],[1.858,.521,.518,1.423,.122,.122]
 ];
 function section(y){
  let i=1;while(i<sec.length-1&&y>sec[i][0])i++;
  let a=sec[i-1],b=sec[i],t=clamp((y-a[0])/(b[0]-a[0]));
  return a.map((x,k)=>lerp(x,b[k],t))
 }
 const levels=(a,b,more=[])=>[...new Set([a,...sec.map(q=>q[0]),...more,b].filter(y=>y>=a&&y<=b))].sort((a,b)=>a-b);
 const start=(d,y)=>{const q=section(y);return d<0?-q[2]+q[4]:q[3]-q[5]};
 const front=(y,x=0)=>{
  let a=section(y),cam=(.016+.018*ease(1.04,1.19,y))*(x/.65)**2;
  return -a[2]+cam-.028*ease(.32,.425,abs(x))*(1-ease(.52,.674,abs(x)))*ease(1.003,1.055,y)*(1-ease(1.11,1.166,y))
 };
 const rear=(y,x=0)=>section(y)[3]-.014*(x/.66)**2-.018*ease(.817,.91,y)*(1-ease(.91,.954,y));
 const edgeRaise=z=>.041*ease(-1.056,.944,z)+.127*ease(1.271,1.388,z);
 const belt=z=>1.193+edgeRaise(z);
 const flank=(y,z)=>{
  const orig=section(y)[1]-.004*(z/1.53)**2;
  const v=.853+.062*ease(-1.32,1.187,z),f=ease(.4,.475,y)*(1-ease(.473,.72,y));
  return orig-.021*ease(v-.087,v-.035,y)*(1-ease(v-.035,v+.006,y))
       -.009*f*ease(-1.049,-.684,z)*(1-ease(.706,1.03,z))
       -.014*ease(belt(z)-.077,belt(z),y)+.002*ease(belt(z)-.105,belt(z)-.069,y)
 };
 function corner(end,s,a,y,d=0){
  const q=section(y),x=q[1]-q[end<0?4:5],z=start(end,y),edge=flank(y,z),tip=(end<0?front:rear)(y,x);
  return [s*(x+(edge-x+d)*sin(a)),y,z+(tip-z+end*d)*cos(a)]
 }
 function fascia(end,material,lo,hi){
   const y=levels(lo,hi,[.817,.91,.954]),f=end<0?front:rear;
   patch(body,end<0?'Front pressed panel':'Liftgate',material,L(44),y,(u,h)=>{
    const q=section(h),x=(2*u-1)*(q[1]-q[end<0?4:5]);return [x,h,f(h,x)]
   },end<0)
 }
 function bends(end,m,lo,hi){
  for(let s of sides)patch(body,'Panel radius',m,L(12),levels(lo,hi,[.828,.863,.927,.965,1.29,1.341]),(u,y)=>corner(end,s,u*PI*.5,y),end!==s)
 }
 for(let end of sides){
  const sill=end===1?1.176:1.161,base=end===1?1.212:1.194;
  for(let [a,b,m] of [[.21,.253,arch],[.253,sill,paint],[sill,base,gasket],[base,1.728,ebony],[1.728,1.744,rubber],[1.744,1.858,roof]])bends(end,m,a,b);
  fascia(end,arch,.21,.253);fascia(end,paint,.253,sill);fascia(end,gasket,sill,base);
  fascia(end,end<0?glass:shade,base,1.686);fascia(end,gasket,1.686,1.728);
  fascia(end,rubber,1.728,1.744);fascia(end,roof,1.744,1.858);
  for(let s of sides){
   trim(body,'Outer glass bead',rubber,levels(sill,1.728).map(y=>corner(end,s,.061,y,.002)),.009);
   trim(body,'Eave gutter',rubber,L(10).map(t=>corner(end,s,t*PI/2,1.737,.002)),.0055)
  }
 }
 // True openings at both wheel wells with rounded folded returns.
 const wb=1.21,R=.300,archR=.376;
 const circle=seq(seg(32),u=>[archR*sin(PI*(u-.5)),R+archR*cos(PI*(u-.5))]);
 const sideZ=[-1.672,-1.606,...circle.map(([z])=>-wb+z),-.827,-.752,-.644,-.527,-.394,-.26,-.156,-.069,.018,.121,.254,.389,.541,.623,.698,.793,.826,...circle.map(([z])=>wb+z),.921,1,1.062,1.208,1.271,1.295,1.319,1.341,1.367,1.389,1.44,1.611,1.669].sort((a,b)=>a-b);
 const foot=z=>{
   const d=abs(abs(z)-wb);
   return d<=archR+1e-8?R+sqrt(max(0,archR*archR-d*d)):.229
 };
 for(let s of sides){
   const door=slider[s===1?1:0],F=(z,y,d=0)=>[s*(flank(y,z)+d),y,z];
   function lower(z0,z1,par){
    const zs=sideZ.filter(z=>z>=z0&&z<=z1);
    const h=levels(.229,1.123,[.284,.313,.422,.448,.469,.488,.578,.666,.76,.789,.817,.827,.842,.864,.875,.891,.904,.911,.923,.936,.965]);
    patch(par,'Pressed flank',paint,zs,h,(z,y)=>{
      y=max(foot(z),y);
      z=max(start(-1,y),min(start(1,y),z));
      return F(z,y)
    },s>0);
    patch(par,'Shoulder fold',paint,zs,[0,.18,.33,.48,.6,.74,.87,1],(z,t)=>{
      const y=lerp(1.123,belt(z),t);
      return F(max(start(-1,y),min(start(1,y),z)),y)
    },s>0)
   }
   lower(-2,-.069,body);lower(-.069,.921,door);lower(.921,2,body);
   // Rectangular side apertures return into the body. The glass follows the taper.
   function strip(parent,m,a,b,left,right,n='Window band'){
    const fn=(v,y,end)=>v==null?start(end,y):typeof v==='function'?v(y):v;
    patch(parent,n,m,L(8),levels(a,b),(u,y)=>{
     const z=lerp(fn(left,y,-1),fn(right,y,1),u);return F(z,y)
    },s>0)
   }
   // Belt taper and rising shoulder at the tail, below the small quarterlight.
   for(let [z0,z1,parent,y1] of [[-2,-.069,body,1.206],[-.069,.921,door,1.266],[.921,2,body,1.423]]){
    const zs=sideZ.filter(z=>z>=z0&&z<=z1);
    patch(parent,'Raised belt',ebony,zs,L(5),(z,t)=>{
     let y=lerp(belt(z),y1,t);return F(max(start(-1,y),min(start(1,y),z)),y)
    },s>0);
    trim(parent,'Side glass seal',rubber,zs.filter(z=>z>=-1.061&&z<=1.526).map(z=>F(z,belt(z),.004)),.006)
   }
   const winStart=y=>-.994+.835*(y-1.206);
   strip(body,ebony,1.206,1.693,null,winStart);
   strip(body,glass,1.206,1.69,winStart,-.156,'Front glazing');
   strip(body,ebony,1.69,1.729,winStart,-.156);
   strip(body,ebony,1.693,1.729,null,winStart);
   strip(body,ebony,1.206,1.729,-.156,-.069,'B post');
   for(let [par,lo,hi,l,r,a,b,m] of [[door,1.266,1.668,.029,.797,-.069,.921,shade],[body,1.423,1.614,1.066,1.347,.921,null,shade]]){
    strip(par,m,lo,hi,l,r,'Tinted side glass');
    strip(par,ebony,lo,hi,a,l);strip(par,ebony,lo,hi,r,b);strip(par,ebony,hi,1.729,a,b);
    const outline=contour(r-l,hi-lo,.024);
    frame(par,'Window gasket',gasket,outline.map(([u,v])=>F(u+(l+r)/2,v+(lo+hi)/2,.003)),.011);
    frame(par,'Interior gasket',rubber,outline.map(([u,v])=>F(u+(l+r)/2,v+(lo+hi)/2,-.004)),.009)
   }
   // Curved front window corners. Black return masks the radius in the seal.
   for(let h of [1.206,1.69])for(let a of [-1,1]){
    const r=a<0?.046:.020,k=h<1.4?1:-1;
    patch(body,'Quarter radius',gasket,L(6),L(4),(u,v)=>{
      const y=h+k*r*(1-sin(u*PI*.5)),z=(a<0?winStart(y):-.156)-a*v*(.008+r*(1-cos(u*PI*.5)));
      return F(z,y,.003)
    },a<0)
   }
   trim(body,'Front glazing gasket',rubber,levels(1.205,1.689).map(y=>F(winStart(y),y,.004)),.012);
   trim(body,'Front door rail',rubber,levels(1.211,1.676).map(y=>F(-.156,y,.003)),.011);
   for(let y of [1.206,1.688])trim(body,'Front window border',rubber,L(8).map(t=>F(lerp(winStart(y),-.154,t),y,.002)),.011);
   patch(body,'Mirror triangle',ebony,L(2),L(6),(u,v)=>F(lerp(winStart(1.208+.124*v),-.865-.018*v,u),1.208+.124*v,.003),s>0);
   trim(body,'Sash',dark,[F(-.989,1.206,.007),F(-.902,1.321,.006),F(-.879,1.314,.006),F(-.865,1.206,.006)],.009);
   strip(body,rubber,1.729,1.744,null,null);strip(body,roof,1.744,1.858,null,null);
   for(let k of sides){
    const ctr=k*wb,a=seq(seg(34),u=>PI*(u-.5));
    const arc=(phi,r,d)=>F(ctr+sin(phi)*r,R+cos(phi)*r,d);
    patch(body,'Wheel flare',paint,a,[[.342,-.004],[.35,.004],[.36,.005],[.393,.004],[.412,.002],[.438,-.003]],(phi,[r,d])=>{
     let z=ctr+sin(phi)*r,y=R+cos(phi)*r;
     z=max(start(-1,y),min(start(1,y),z));return F(z,y,d)
    },s<0);
    patch(body,'Wheel return',rubber,a,[0,1],(phi,v)=>arc(phi,.343,.001-.205*v),s>0);
    patch(body,'Wheelhouse',deep,a,[0,1],(phi,v)=>arc(phi,.351*v,-.206),s<0);
    trim(body,'Wheel arch bead',rubber,a.map(phi=>arc(phi,.344,.003)),.0047)
   }
   box(body,'Rocker',arch,[.064,.097,1.723],[s*.696,.256,0],[0,0,0],.021);
   for(let end of sides){
    // Fold the lower front and rear edges of the wheelhouses toward the tyre.
    for(let k of sides){
      const z=end*wb+k*.342;
      patch(body,'Arch skirt',paint,L(6),levels(.23,.341),(t,y)=>{
        const v=z+k*(k===end?.019:.09)*t;
        const p=max(start(-1,y),min(start(1,y),v));
        return F(p,y,.002-ease(.295,.346,y)*.004)
      },s===k);
      patch(body,'Wheel guard',arch,L(3),[.226,.272,.314],(t,y)=>F(z,y,-t*.202),s<0);
      patch(body,'Inner skirt',deep,[0,1],[.221,.333],(u,y)=>F(z+k*(u*.073-.014),y,-.019),s<0)
    }
   }
   box(body,'Step lip',steel,[.014,.014,1.686],[s*.723,.25,0],[0,0,0],.005);
   box(body,'Tread ledge',rubber,[.083,.035,1.71],[s*.666,.307,-.015],[0,0,0],.015);
   if(!low)for(let i=0;i<25;i++)box(body,'Step grip',arch,[.052,.005,.021],[s*.658,.327,-.046+i*.033]);
   // Main shuts, trailing sliding track, door cups and bimetal handles.
   for(let [z,a,b] of [[-1.016,.635,1.195],[-.069,.309,1.734],[.921,.491,1.728]]){
    const q=z<-.77?-1:z>0?1:0;
    trim(body,'Shut line',deep,levels(a,b,[.782,.821,.837,.858,.894,.905,.914,1.16]).map(y=>F(z,y,.001)),.0036);
    if(q!==0)trim(body,'Shut return',deep,[F(z,a,.001),F(z-q*.018,a-.064,.001),F(z-q*.066,max(.312,a-.13),.001),F(z-q*.113,.311,.001)],.004);
    if(z>-.1){
     patch(body,'Door jamb',arch,[0,1],levels(a,b),(u,y)=>F(z+(z<0?-.002:.002),y,-u*.076),s<0);
     trim(body,'Weatherstrip',rubber,levels(a,b).map(y=>F(z,y,-.032)),.006)
    }
   }
   // Sliding doors are folded hollow panels including the window frame.
   const boxRows=levels(.23,1.728,[.817,.86,.88,.905,.927,1.137,belt(-.069),belt(.921)]);
   for(let [z,t] of [[-.069,1],[.921,-1]]){
    const rows=boxRows.filter(y=>y>=foot(z));
    const ys=[foot(z),...rows.filter(y=>y>foot(z)+.001)];
    patch(door,'Folded return',arch,[0,.06,.12,.8,.96,1],ys,(u,y)=>F(z+t*(.002+.001*u),y,-.045*u),s===t);
    trim(door,'Edge rubber',rubber,ys.map(y=>F(z+t*.004,y,-.039)),.004);
    for(let y of [z>0?.582:.429,1.573]){
      box(door,'Roller support',arch,[.042,.046,.065],F(z+t*.046,y,-.024));
      line(door,'Door roller',steel,F(z+t*.047,y-.016,-.044),F(z+t*.047,y+.016,-.044),.011)
    }
   }
   const zs=sideZ.filter(z=>z>=-.069&&z<=.921);
   for(let hi of [false,true]){
    patch(door,'Folded edge',arch,zs,[0,.1,.94,1],(z,t)=>F(z,hi?1.727:foot(z)+.003,-.044*t),s<0);
   }
   patch(door,'Inner door shell',arch,zs,levels(.23,.65),(z,y)=>F(z,max(foot(z),y),-.043),s<0);
   patch(body,'Lower return',arch,zs,[.307,.346,.441,.528,.561],(z,y)=>[s*(.577+.031*ease(.421,.307,y)),max(foot(z),y),z],s>0);
   trim(body,'Aperture seal',rubber,L(20).map(u=>F(lerp(-.069,.921,u),1.721,-.031)),.009);
   for(let [z0,z1,p] of [[-.706,-.069,body],[-.069,.793,door]])trim(p,'Sill gap',rubber,[F(z0,.314,.002),F(z1,.314,.002)],.0039);
   trim(body,'Front door arch return',deep,[F(-1.015,.636,.002),F(-.903,.563,.001),F(-.83,.438,.002),F(-.792,.343,.002),F(-.706,.314,.001)],.0038);
   for(let [g,z,y,w,h] of [[body,-.235,1.05,.171,.095],[door,.102,1.031,.174,.161]]){
    plate(g,'Handle scoop rim',steel,F,z,y,w+.009,h+.01,.027,.0015,.001,.001,s<0?1:-1);
    plate(g,'Handle recess',deep,F,z,y,w,h,.022,.003,.001,.002,s<0?1:-1);
    plate(g,'Handle inner',arch,F,z,y,w-.014,h-.014,.017,.0044,.001,.002,s<0?1:-1);
    const vertical=g===door;
    box(g,'Lift paddle',dark,[.009,vertical?.142:.045,vertical?.044:.145],[s*.7325,y+(vertical?0:.012),z],[0,0,0],.004);
    box(g,'Grip facet',steel,[.002,vertical?.119:.014,vertical?.014:.129],[s*.7365,y+(vertical?0:.021),z+(vertical?.008:0)],[0,0,0],.001)
   }
   for(let [y,r,m] of [[.846,.024,deep],[.859,.006,alloy],[.833,.003,steel]]){
    trim(body,'Door guide',m,L(12).map(t=>F(lerp(.932,1.514,t),y,r>.01?-.013:.004)),r)
   }
   if(s<0){
    plate(body,'Filler door shut',deep,F,1.086,.742,.102,.115,.018,.0034,.002,.004);
    plate(body,'Filler door',paint,F,1.086,.742,.092,.105,.016,.005,.002,.004)
   }
 }
 // Roof crown and seams, side gutters, low liftgate wing.
 const crown=(x,z)=>1.858+.022*(1-(x/.521)**2)*sin(PI*(z+.518)/1.941);
 patch(body,'Roof crown',roof,L(24),[...seq(8,t=>-.518+.122*t*t),...seq(18,t=>-.35+1.65*t),...seq(8,t=>1.423-.122*(1-t)**2)],(u,z)=>{
   let x=(1-2*u)*(.399+sqrt(max(0,.122**2-max(0,-.396-z,z-1.301)**2)));
   return [x,crown(x,z),z]
 });
 for(let s of sides){
  const x=s*.453;
  trim(body,'Roof joint',rubber,[...levels(1.74,1.852).map(h=>[x,h,front(h,x)]),...seq(9,t=>{let z=lerp(-.483,1.386,t);return [x,crown(x,z),z]}),...levels(1.74,1.852).reverse().map(h=>[x,h,rear(h,x)])],.005);
  for(let y of [1.736])trim(body,'Rain rail',ebony,L(21).map(t=>{let z=lerp(start(-1,y),start(1,y),t);return [s*flank(y,z),y,z]}),.007);
  if(s>0)for(let y of [1.203,1.688])trim(body,'Windshield border',rubber,L(22).map(t=>{let x=(y<1.4?.609:.553)*(2*t-1);return [x,y,front(y,x)]}),.008);
  trim(body,'Hood shut',deep,levels(.966,1.167).map(y=>[s*.619,y,front(y,.619)-.001]),.0038)
 }
 // Rounded silkscreen corners follow the taper of the windscreen.
 for(let s of sides)for(let k of sides){
   const h=k<0?1.197:1.691;
   patch(body,'Frit radius',gasket,L(7),L(6),(t,v)=>{
     const y=h-k*(.003+.066*(1-cos(t*PI/2))),q=section(y),X=q[1]-q[4];
     const x=s*(X-v*(.008+.057*(1-sin(t*PI/2))));
     return [x,y,front(y,x)-.001]
   },s===k)
 }
 for(let s of sides){
  patch(body,'Screen surround',gasket,L(4),levels(1.191,1.707),(u,y)=>{
    const q=section(y),x=s*(q[1]-q[4]-.029*u);return [x,y,front(y,x)-.002]
  },s<0);
 }
 const wing=[[1.721,1.54],[1.719,1.608],[1.732,1.644],[1.766,1.654],[1.785,1.639],[1.811,1.571],[1.817,1.525],[1.721,1.54]];
 patch(body,'Wing',roof,seq(26,t=>.644*sin((t-.5)*PI)),wing,(x,[h,z])=>[x,h-.024*ease(.566,.644,abs(x)),z-.035*x*x-.082*ease(.53,.644,abs(x))]);
 box(body,'High stop recess',rubber,[.319,.052,.042],[0,1.748,1.641],[.167,0,0],.017);
 box(lights,'High stop lens',red,[.262,.027,.017],[0,1.747,1.659],[.167,0,0],.008);
 for(let j=0;j<14;j++)box(lights,'High stop LED',stops,[.015,.014,.005],[(j-6.5)*.017,1.747,1.667],[.167,0,0]);
 // Dark rubber returns in the lower radials stop the bright stage showing through.
 for(let s of sides)for(let k of sides)for(let q of sides){
   const z=k*wb+q*.349;
   box(body,'Arch shoe',rubber,[.144,.112,.071],[s*.617,.273,z],[0,0,0],.012)
 }
 box(body,'Underfloor',arch,[1.044,.101,3.184],[0,.261,0],[0,0,0],.029);
 for(let end of sides)box(body,'Apron stiffener',dark,[1.27,.044,.127],[0,.227,end*1.55],[0,0,0],.018);

 // Front fascia. Housings follow the nose. Lamps are recessed behind a clear lens.
 const nose=(x,y,d=0)=>[x,y,-1.627+.03*x*x+.078*ease(.611,.752,abs(x))+.064*(y-.898)+.021*ease(.955,1,y)-d];
 const bumper=(x,y,d=0)=>[x,y,-1.68+.023*x*x+.04*ease(.621,.751,abs(x))+.002*ease(.418,.62,y)-d];
 trim(body,'Hood edge',rubber,L(28).map(t=>[1.233*(t-.5),.998,front(.998,1.233*(t-.5))-.001]),.0047);
 const P=(m,F,x,y,w,h,r,d,b=.003,j=.006,g=body,n='Facia')=>plate(g,n,m,F,x,y,w,h,r,d,b,j,-1);
 P(deep,nose,0,.887,1.39,.203,.031,.014,.008,.018);
 P(steel,nose,0,.895,.864,.179,.033,.017,.007);
 P(obsidian,nose,0,.884,.83,.162,.018,.024,.012);
 P(dark,nose,0,.942,.816,.024,.011,.026,.005);
 P(deep,nose,0,.829,.804,.018,.008,.025);
 emblem(body,[0,.887,-1.653],.296,[0,PI,0],'Front');
 const inlet=(x,y,d)=>[x,y,-1.679+.032*x*x+.03*ease(.735,.801,y)-d];
 P(steel,inlet,0,.754,.839,.098,.035,.004,.007,.018);
 P(deep,inlet,0,.758,.817,.092,.031,.006,.008,.018);
 P(arch,inlet,0,.754,.799,.014,.005,.011,.002);
 for(let x=-.32;x<.35;x+=.08)P(dark,inlet,x,.761,.006,.061,.003,.008,.001,.004);
 // Ribbed main inlet. Separate lamp pockets and narrow metallic dam.
 P(dark,bumper,0,.468,1.353,.273,.049,.009,.008,.019);
 P(arch,bumper,0,.465,1.327,.248,.043,.011,.008,.009);
 P(steel,bumper,0,.462,.849,.269,.032,.013,.008);
 P(deep,bumper,0,.463,.832,.249,.026,.015,.009);
 for(let j=-4;j<=4;j++)if(abs(j)>1)box(body,'Grille stiffener',dark,[.008,.22,.006],[j*.088,.464,-1.695+.034*(j*.088)**2]);
 for(let y of [.384,.452,.518])for(let s of sides)P(dark,bumper,s*.291,y,.232,.024,.007,.018,.004);
 const dam=(x,y,d)=>[x*(1+(y-.3)*.66),y,-1.677+.032*x*x+.032*ease(.31,.24,y)-d];
 P(arch,dam,0,.297,1.069,.098,.024,.016,.011,.038);
 P(paint,dam,0,.332,1.034,.041,.016,.018,.005,.02);
 P(deep,dam,0,.268,.843,.022,.01,.019,.004,.014);
 box(body,'Plate backer',dark,[.366,.198,.01],[0,.454,-1.689],[0,0,0],.004);
 window.fitPlate?.(K,body,'front',[0,.454,low?-1.694:-1.693805],[0,PI,0]);
 for(let s of sides){
  const x=s*.542,signal=turns[(s+1)/2];
  const A=(m,w,h,r,d,b=.005,j=.006)=>P(m,nose,x,.895,w,h,r,d,b,j,lights,'Headlamp surround');
  A(paint,.363,.211,.037,.018,.009,.048);
  A(arch,.354,.199,.039,.027,.011,.023);
  A(deep,.342,.19,.037,.031);
  A(alloy,.325,.168,.027,.036);
  A(obsidian,.318,.163,.026,.039);
  for(let y of [.954,.832]){
    P(position,nose,s*.531,y,.291,y>.85?.026:.020,.009,.044,.003,.006,lights,'Signature');
  }
  P(position,nose,s*.665,.874,.021,.094,.01,.044,.004,.006,lights,'Return');
  P(signalOff,nose,s*.689,.89,.019,.121,.009,.043,.003,.009,lights,'Side reflector');
  P(signal,nose,s*.688,.901,.012,.079,.006,.048,.002,.007,lights,'Turn');
  for(let j of [-1,1]){
    const a=s*(.519+j*.064),y=.892;
    for(let [w,h,m,d] of [[.11,.073,chrome,.043],[.099,.063,steel,.045],[.091,.058,deep,.047],[.069,.031,head,.048]]){
     P(m,nose,a,y,w,h,.022,d,.002,.003,lights,'Optic')
    }
    if(!low)for(let q of [-1,1])for(let k of [-1,0,1]){
      let [u,v,w]=nose(a+k*.021,y+q*.021,.048);box(lights,'Reflector facet',alloy,[.014,.007,.004],[u,v,w]);
    }
  }
  A(lens,.321,.17,.026,.052,.006,.013);
  let u=s*.608;
  for(let [w,h,r,m,d] of [[.116,.214,.028,deep,.014],[.103,.196,.024,steel,.016],[.094,.188,.022,obsidian,.018],[.062,.124,.016,dark,.02]]){
   P(m,bumper,u,.473,w,h,r,d,.004,.006,lights,'Fog recess')
  }
  P(alloy,bumper,u,.489,.045,.086,.012,.022,.0025,.006,lights,'Fog reflector');
  for(let v of [.469,.505])P(head,bumper,u,v,.031,.031,.007,.024,.003,.005,lights,'Fog');
 }
 // Liftgate. Kicked waist, recessed lamp clusters, rear heater wires and lock.
 const tail=(x,y,d=0)=>[x,y,1.645-.03*x*x-.043*ease(.638,.754,abs(x))+d];
 const lowTail=(x,y,d=0)=>[x,y,1.661-.029*x*x-.042*ease(.62,.74,abs(x))+d];
 for(let s of sides){
   let x=s*.638,y=1.031;
   for(let [w,h,r,m,d] of [[.165,.358,.032,deep,.009],[.152,.337,.032,arch,.016],[.125,.318,.03,red,.024],[.094,.271,.018,obsidian,.026]]){
    plate(lights,'Rear bezel',m,tail,x,y,w,h,r,d,.007,.018)
   }
   const stopLine=(a,b)=>[[x-s*.043,y+a*.135],[x+s*.039,y+a*.135],[x+s*.051,y+a*.124],[x+s*.054,y+a*.102],[x+s*.054,y+a*.01],[x+s*.054,y+b*.101],[x+s*.051,y+b*.124],[x+s*.039,y+b*.135],[x-s*.043,y+b*.135]];
   trim(lights,'Tail arc',tails,stopLine(1,-1).map(([u,v])=>tail(u,v,.03)),.009);
   trim(lights,'Brake bar',stops,[-.105,.105].map(v=>tail(x+s*.036,y+v,.031)),.0075);
   for(let q of [-1,1]){
    const u=x-s*.014,v=y+q*.055;
    for(let [w,h,r,m,d] of [[.074,.101,.009,claret,.028],[.066,.087,.009,alloy,.03],[.054,.078,.005,steel,.032],[.035,.059,.01,q>0?turns[(s+1)/2]:chrome,.034]]){
      plate(lights,'Rear optic',m,tail,u,v,w,h,r,d,.002,.006)
    }
    for(let j=0;j<4;j++)box(lights,'Rear lens ridge',alloy,[.055,.002,.004],tail(u,v+(j-1.5)*.015,.036))
   }
   plate(lights,'Tinted lens',lens,tail,x,y,.129,.317,.027,.039,.008,.022);
   trim(body,'Hatch edge',deep,levels(.619,1.723,[.817,.909,.954]).map(y=>{
    const x=s*(.562-.034*ease(1.153,1.735,y));return [x,y,rear(y,x)+.001]
   }),.0037);
   for(let [w,h,m,d] of [[.214,.087,deep,.014],[.189,.058,red,.017],[.153,.035,claret,.019]]){
    plate(body,'Reflex',m,lowTail,s*.548,.443,w,h,.013,d,.003,.004)
   }
   dot(body,'Parking sensor',rubber,lowTail(s*.32,.531,.004),.011,.006);
   dot(body,'Sensor cap',paint,lowTail(s*.32,.531,.007),.008,.003);
 }
 trim(body,'Hatch shut',rubber,L(26).map(t=>{let x=1.124*(t-.5);return [x,.619,rear(.619,x)]}),.0048);
 emblem(body,[0,1.013,1.646],.275,[0,0,0],'Rear');
 const rearScreen=(x,y,d=0)=>[x,y,rear(y,x)+d];
 frame(body,'Liftgate glass edge',gasket,contour(1.105,.507,.039,8).map(([x,y])=>rearScreen(x,y+1.451,.002)),.013);
 if(!low)for(let j=0;j<8;j++){
  const y=1.267+.052*j;
  trim(body,'Heater wire',steel,L(10).map(t=>rearScreen(t-.5,y,-.001)),.0007)
 }
 dot(body,'Rear pivot',dark,[.135,1.158,1.649],.026,.036);
 trim(body,'Rear wiper arm',dark,[[.135,1.158,1.658],[.054,1.257,1.644],[.011,1.266,1.644],[-.158,1.266,1.643]],.013);
 box(body,'Rear blade',rubber,[.445,.016,.018],[-.149,1.266,1.635],[0,0,0],.006);
 plate(body,'Rear valance',arch,lowTail,0,.415,1.334,.218,.035,.011,.007,.014);
 plate(body,'Plate pocket',deep,lowTail,0,.417,.521,.238,.035,.013,.009,.011);
 window.fitPlate?.(K,body,'rear',[0,.415,low?1.672:1.671805],[0,0,0]);
 // Short-arm exterior mirrors. Only the inset named Mirror accepts a rear feed.
 for(let s of sides){
  const g=group(body,'Door mirror',[s*.815,1.294,-.818],[0,s<0?.407:-.277,0]);
  box(g,'Mirror housing',arch,[.163,.173,.127],[0,.001,-.012],[0,0,0],.048);
  box(g,'Lower cap',dark,[.162,.048,.109],[0,-.061,-.004],[0,0,0],.023);
  box(g,'Cap seam',rubber,[.164,.009,.1],[0,-.043,-.009],[0,0,0],.004);
  box(g,'Mirror bead',rubber,[.164,.165,.058],[0,0,.038],[0,0,0],.027);
  box(g,'Mirror',reflector,[.141,.143,.022],[0,0,.061],[0,0,0],.011);
  box(body,'Door pad',arch,[.049,.089,.127],[s*.715,1.18,-.825],[0,0,0],.023);
  trim(body,'Strut',dark,[[s*.707,1.16,-.825],[s*.759,1.168,-.824],[s*.791,1.189,-.821],[s*.794,1.226,-.818]],.026);
  line(body,'Pivot seat',arch,[s*.797,1.19,-.818],[s*.797,1.216,-.818],.035)
 }
 // Front blades use a tilted parent. The animated pivot turns around local Z.
 for(let [i,x] of [[0,-.486],[1,.026]]){
   const q=group(body,'Wiper socket',[x,1.183,-1.211],[.689,0,0]);
   const g=group(q,i?'WiperR':'WiperL');g.userData.sweep=i?1.377:1.18;
   let y=i?.033:.055;
   dot(q,'Hub',rubber,[0,0,0],.018,.04);
   dot(q,'Wiper cap',arch,[0,0,-.023],.012,.007);
   trim(g,'Arm',dark,[[0,0,-.015],[.11,y-.013,-.016],[.18,y,-.014],[.268,y,-.012]],.0068);
   box(g,'Blade',rubber,[.494,.014,.018],[.287,y,-.004],[0,0,i?.034:.024],.006);
   box(g,'Blade clip',arch,[.045,.017,.016],[.27,y,-.014],[0,0,0],.005)
 }
 // Twisted spokes, reeded sidewalls, deep radial grooves and ventilated discs.
 for(let k of sides)for(let s of sides){
  const suffix=(k<0?'F':'R')+(s>0?'R':'L'),center=[s*.64,R,k*wb];
  const pivot=group(root,(k<0?'Steer':'Axle')+suffix,center),w=group(pivot,'Wheel'+suffix);
  const shoulder=[[0,.3],[.03,.2996],[.052,.297],[.066,.291],[.074,.279],[.079,.258],[.081,.233],[.08,.219],[.077,.211],[.072,.199],[.071,.185]];
  const tread=[[0,.3],[.014,.2999],[.015,.294],[.018,.294],[.019,.2997],[.03,.2996],[.042,.2982],[.043,.293],[.046,.293],[.047,.2977],[.052,.297],[.066,.291],[.074,.279],[.079,.258],[.081,.233],[.08,.219],[.077,.211],[.072,.199],[.071,.185]];
  const profile=low?shoulder:tread;
  const rad=seq(low?36:72,t=>TAU*t);
  patch(w,'Tyre',tire,rad,[...profile.slice(1).reverse().map(([x,r])=>[-x,r]),...profile],(a,[x,r])=>[x,r*cos(a),r*sin(a)]);
  const lathe=(m,n,p)=>patch(w,n,m,rad,p,(a,[r,x])=>[x*s,r*cos(a),r*sin(a)],s<0);
  if(!low){
   for(let [x,r] of [[.08,.238],[.079,.257],[.074,.279],[.079,.217]])lathe(sole,'Mould bead',[[r+.001,x-.001],[r+.0007,x+.001],[r-.0007,x+.001],[r-.001,x-.001]]);
   for(let h of sides){
    patch(w,'Shoulder channels',sole,seq(112,t=>t*TAU),[[.054,.297],[.067,.292],[.074,.279],[.077,.269]],(a,[x,r])=>{
      const j=Math.round(a*112/TAU);
      let b=a-.106*x/.075;
      return [h*x,r*cos(b)*(j%2?.9995:1.003),r*sin(b)*(j%2?.9995:1.003)]
    },h<0)
   }
  }
  lathe(arch,'Barrel',[[.191,-.072],[.191,.07],[.176,.072],[.176,-.072],[.191,-.072]]);
  lathe(silver,'Diamond lip',[[.195,.066],[.199,.074],[.199,.078],[.197,.08],[.189,.081],[.185,.077],[.181,.067],[.17,.043]]);
  lathe(chrome,'Spun ring',[[.191,.078],[.189,.082],[.187,.077]]);
  lathe(steel,'Rotor',[[.032,.036],[.15,.037],[.15,.05],[.028,.05],[.032,.036]]);
  lathe(silver,'Hub',[[.026,.085],[.042,.084],[.054,.079],[.058,.069],[.054,.046]]);
  rod(w,'Axle cap',dark,[.046*s,0,0],[s*.088,0,0],.028,.028,32);
  rod(w,'Centre',silver,[.087*s,0,0],[s*.09,0,0],.021,.021,32);
  if(!low){
   for(let d of [.132,.136,.143])lathe(silver,'Disc edge',[[d-.001,.05],[d,.0505],[d+.001,.05]]);
   box(pivot,'Caliper',arch,[.027,.122,.044],[.05*s,0,.129],[0,0,0],.012);
   for(let i=0;i<16;i++){
    const a=i*TAU/16,v=.113*cos(a),u=.113*sin(a);
    rod(w,'Vent',dark,[.05*s,u,v],[.051*s,u,v],.006,.006,8)
   }
  }
  for(let i=0;i<10;i++){
    const a=TAU*i/10,g=group(w,'Spoke'+i,[0,0,0],[a,0,0]),d=i%2?1:-1;
    const cross=[[-1,-.024],[-1,-.005],[-.81,-.001],[0,.0015],[.81,-.001],[1,-.005],[1,-.024],[-1,-.024]];
    const spoke=[[.04,.018,.082],[.071,.015,.089],[.113,.014,.092],[.155,.016,.087],[.181,.018,.08],[.193,.017,.075]];
    patch(g,'Forged fan',silver,cross,spoke,([z,dx],[r,wid,x])=>[s*(x+dx),r,z*wid+d*(r-.04)*.069],s<0);
    if(!low)patch(g,'Cut face',chrome,[0,1],spoke,(u,[r,wid,x])=>[s*(x+.00171-u*.0025),r,d*(wid*u*.719+(r-.04)*.069)],s<0);
    if(i%2===0){
     rod(g,'Lug recess',dark,[.077*s,.042,0],[.089*s,.042,0],.011,.011,14);
     rod(g,'Nut',chrome,[.088*s,.042,0],[.095*s,.042,0],.0073,.0073,6)
    }
  }
 }
 window.buildCabin?.(K,root,{emblem,slider});
 return root
};

