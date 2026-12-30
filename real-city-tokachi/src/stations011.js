// Rail and platform offsets are in metres in the local station frames.
// The two OSM 札内 track centrelines are at v=11.4, 15.8 and must remain
// unobstructed. The public footbridge west of 札内 station is drawn separately.
function stationKit011(g,x,z,a){
 const L=local(g,x,z,a),{box:B,line:L2,sign:label}=L;
 const pale=0xf0efdf,zinc=0x9ba5a7,dusk=0x435664,glass=0x3b565e,
       post=0x606569,edge=0xe3d8bd,paving=0xbdb8ad,amber=0xf4bc35,
       red=0xc53327,green=0x168455,wood=0x906342,
       cut=typeof signmat!=='undefined'&&signmat.alphaTest>0?'rgba(0,0,0,0)':pale;
 const P=(u,y,v)=>{let [X,Z]=L.point(u,v);return [X,y,Z]};
 const F=(q,c)=>g.face(q.map(p=>P(...p)),c);
 const pole=(u,v,y,h,r,col,N=9)=>g.pole(...L.point(u,v),y,h,r,col,N);
 function clock(u,y,v,r,side){
  function circle(R,d,col){
   for(let i=0;i<32;i++){
    let p=j=>[u+R*Math.sin(j*pi/16),y+R*Math.cos(j*pi/16),v+side*d];
    F([[u,y,v+side*d],p(i),p(i+1)],col);
   }
  }
  circle(r,0,dusk);circle(r*.881,.023,pale);
  for(let j=0;j<12;j++){
   let a=j*pi/6;
   B(u+r*.745*Math.sin(a),y+r*.745*Math.cos(a),v+side*.038,r*.065,r*.085,.022,post);
  }
  for(let [a,h] of [[-1.05,.47],[1.43,.68]]){
   const p=(l,w)=>[u+side*r*(l*Math.sin(a)+w*Math.cos(a)),y+r*(l*Math.cos(a)-w*Math.sin(a)),v+side*.074];
   F([p(-.07,-.035),p(h,-.035),p(h,.035),p(-.07,.035)],0x102129);
  }
  circle(r*.09,.085,post);
 }
 function bed(x,v,w,base=.09){
  B(x,base+.155,v,w,.31,.76,0x985a44);
  B(x,base+.29,v,w+.05,.074,.83,0xc68a60);
  B(x,base+.365,v,w-.096,.18,.66,0x4f773c);
  for(let i=.15;i<w-.1;i+=.203){
   const X=x-w*.5+i,offset=Math.sin(i*4.91);
   B(X,base+.54+.051*offset,v+.19*offset,.147,.175,.149,[0xffad37,0xf0ebd5,0xc94f3b,0x944997][Math.floor(i*18)%4]);
  }
 }
 function door(u,v,w,h,side,base=.18){
  B(u,base+h/2,v,w,h,.22,post);
  for(let i=0;i<4;i++){
   let x=u-w/2+w*(i+.5)/4;
   B(x,base+.4*h,v+.118*side,w/4-.073,h*.746,.063,0x606e75);
   B(x,base+.51*h,v+.157*side,w/4-.116,h*.48,.043,glass);
   B(x,base+.88*h,v+.124*side,w/4-.073,h*.177,.055,0x5a7882);
   B(x,base+.38*h,v+.186*side,w/4-.077,.048,.061,edge);
   B(x,base+.067*h,v+.182*side,w/4-.078,.157,.056,zinc);
   if(i>0&&i<3)B(x+(i===1?1:-1)*(w/8-.116),base+.443*h,v+.214*side,.042,h*.26,.053,pale);
   if(i%2===0)B(x,base+.581*h,v+.183*side,w*.089,.134,.033,green);
  }
  B(u,base+.038,v+.29*side,w+.04,.073,.62,zinc);
 }
 function steps(u,v,U,V,y,Y,width,n,shade,cover=false){
  const axis=Math.atan2(V-v,U-u),len=Math.hypot(V-v,U-u),S=local(g,...L.point(u,v),a+axis);
  const point=(p,H,t)=>{let [x,z]=S.point(p,t);return [x,H,z]};
  for(let i=0;i<n;i++){
   const p=(i+.5)/n*len,H=y+(Y-y)*(i+1)/n;
   S.box(p,H-.17,0,len/n+.011,.34,width,0xabb1aa);
   S.box(p-len/n*.44,H+.009,0,.043,.022,width,0xe9c17c);
  }
  for(let m of [-1,1]){
   const t=m*width*.5;
   for(let j=0;j<=7;j++)S.box(j*len/7,y+(Y-y)*j/7+.56,t,.073,1.36,.073,shade);
   for(let [p,q] of [[-.39,.09],[.49,.54],[1.14,1.22]])g.face([point(0,y+p,t),point(len,Y+p,t),point(len,Y+q,t),point(0,y+q,t)],shade);
   if(cover){
    g.face([point(0,y+1.21,t),point(len,Y+1.21,t),point(len,Y+2.35,t),point(0,y+2.35,t)],0x657f88);
    for(let i=0;i<=6;i++)S.box(i*len/6,y+(Y-y)*i/6+1.79,t,.092,1.18,.09,pale);
    g.face([point(0,y+2.35,t),point(len,Y+2.35,t),point(len,Y+2.68,t),point(0,y+2.68,t)],shade);
   }
  }
  if(cover)g.face([point(0,y+2.69,-width*.562),point(len,Y+2.69,-width*.562),point(len,Y+2.69,width*.562),point(0,y+2.69,width*.562)],dusk);
 }
 function platform(from,to,v,w,sides,code){
  const W=to-from,count=Math.ceil(W/6);
  for(let i=0;i<count;i++){
   let x=from+(i+.5)*W/count,l=W/count;
   B(x,.685,v,l,1.323,w,0x94948f);
   B(x,1.364,v,l,.123,w+.069,0xbfb9ae);
   for(let q of sides){
    B(x,1.41,v+q*(w/2-.089),l,.044,.21,edge);
    B(x,1.441,v+q*(w/2-.516),l,.026,.29,amber);
    B(x,.875,v+q*(w/2+.032),l,.42,.125,0x777b7a);
   }
  }
  const mids=[from+8,to-8];
  for(let u of mids){
   if(W<33)continue;
   B(u,3.59,v,3.63,1.1,.115,dusk);
   for(let j of [-1,1]){
    label(u,3.59,v+j*.072,3.56,1.02,code,pale,dusk,j<0);
    B(u+1.53*j,2.36,v,.085,1.88,.078,zinc);
   }
   B(u,3.16,v,3.61,.139,.155,green);
  }
  for(let u=from+5;u<to-3;u+=23.2){
   if(Math.abs(u)<24)continue;
   pole(u,v,1.42,4.31,.058,zinc);
   B(u,5.71,v,1.26,.133,.21,dusk);
   B(u,5.63,v,1.09,.072,.163,pale);
  }
 }
 return {B,F,P,L,L2,label,pole,clock,bed,door,steps,platform,pale,zinc,dusk,glass,post,edge,paving,amber,red,green,wood,cut};
}

function westStation(g){
 const {B,F,L2,label,pole,clock,bed,door,steps,platform,pale,zinc,dusk,glass,post,edge,paving,amber,red,green,wood,cut}=stationKit011(g,-6066,-427,-.097);
 // South waiting room and detached service buildings match the GSI outlines.
 const mint=0x83a590,moss=0x577969,offwhite=0xe8ebe4;
 L2(-8,21.73,12,21.73,9.58,.078,0xbcb7ad);
 B(4.97,1.97,20.83,8.09,3.92,8.27,offwhite);
 B(4.97,.275,20.83,8.19,.56,8.38,0x989898);
 B(4.97,3.94,20.83,8.34,.15,8.52,zinc);
 B(4.97,4.1,20.83,8.5,.18,8.61,dusk);
 for(let j=0;j<13;j++)B(1.05+.656*j,4.212,20.83,.038,.054,8.55,0x6b7f84);
 for(let j=0;j<=11;j++)B(1.14+j*.699,2.225,24.98,.014,3.29,.015,0xb3b6b0);
 for(let j=0;j<7;j++)B(4.97,.72+j*.485,24.983,8.08,.014,.023,0xbec1ba);
 for(let x of [1.86,2.86,3.86]){
  B(x,1.85,25.03,.54,2.12,.15,zinc);
  B(x,1.85,25.12,.429,2.01,.046,glass);
  B(x,2.47,25.154,.448,.052,.063,edge);
  B(x,.785,25.11,.632,.087,.235,edge);
 }
 for(let x of [.918,9.027])for(let z of [18.18,19.42,20.66,21.9,23.14]){
  B(x,1.84,z,.14,2.13,.61,zinc);
  B(x+(x<5?-.09:.09),1.84,z,.057,1.97,.5,glass);
 }
 door(6.91,25.01,2.24,2.58,1);
 B(6.91,.113,25.68,3.1,.184,1.46,paving);
 for(let i=0;i<12;i++){
  let a=pi*i/12,b=a+pi/12;
  const Q=(t,d)=>[6.91+Math.cos(t)*1.334,2.79+Math.sin(t)*.319,d];
  F([Q(a,24.96),Q(b,24.96),Q(b,26.12),Q(a,26.12)],0x55777d);
  F([[Q(a,0)[0],2.79,26.12],[Q(b,0)[0],2.79,26.12],Q(b,26.12),Q(a,26.12)],dusk);
 }
 label(1.76,3.42,25.07,1.04,.78,'JR',cut,green);
 label(3.766,3.44,25.08,3.11,.774,'西 帯 広 駅',cut,red);
 clock(6.91,3.65,25.13,.399,1);
 bed(2.88,25.551,3.49);
 L2(6.94,26.6,6.94,28,.29,.137,amber);
 for(let [u,v,w,d,h] of [[-6.75,17.32,5.68,11.53,3.53],[-1.34,13.79,5.05,4.48,3.29],[4.49,14.12,5.22,3.53,3.33]]){
  B(u,h*.5,v,w,h,d,0xbebfb8);
  B(u,h+.102,v,w+.31,.204,d+.36,0x637775);
  B(u,1.89,v+d*.5+.05,w*.63,.78,.13,glass);
  B(u,1.9,v-d*.5-.05,w*.63,.89,.13,glass);
 }
 // The elevated public passage and the lower, enclosed railway crossing are
 // connected via a stepped junction. The station building is a waiting room.
 const name='にしおびひろ\nK29    Nishi-Obihiro';
 platform(-85,94,-10.99,4.84,[1],name);
 platform(-44,120,1.18,4.78,[-1,1],name);
 const openSpan=(x,v,X,V,y,w)=>{
   const north=x===X,d=north?Math.abs(v-V):Math.abs(x-X),u=(x+X)/2,z=(v+V)/2;
   B(u,y-.176,z,north?w:d,.35,north?d:w,moss);
   B(u,y+.012,z,north?w:d,.044,north?d:w,paving);
   for(let j of [-1,1]){
    const segments=j===1?[[-22.96,-.76],[1.36,8.43]]:[[-20.62,10.83]];
    for(const [a,b] of segments){
     for(let h of [.14,.63,1.24])B(u+j*w*.5,y+h,(a+b)*.5,.092,.097,b-a,mint);
     const n=Math.ceil((b-a)/.66);
     for(let i=0;i<=n;i++)B(u+j*w*.5,y+.637,a+i*(b-a)/n,.054,1.27,.054,mint);
    }
   }
   for(let t of [9.6+w*.5,-21.82-w*.5])for(let h of [.14,.63,1.24])B(u,y+h,t,w,.097,.092,mint);
   B(u,y-.176,9.6,w,.35,w,moss);B(u,y-.176,-21.82,w,.35,w,moss);
 };
 openSpan(4.1,-21.82,4.1,9.64,6.62,2.37);
 for(let v of [-21.8,-12,.35,9.6]){
  const base=v===.35||v===-12?1.42:.084;
  for(let dx of [-.78,.78])B(4.1+dx,(base+6.37)/2,v,.324,6.37-base,.35,moss);
  B(4.1,6.05,v,2.78,.41,.61,mint);
 }
 steps(19.37,9.6,5.27,9.6,.09,6.62,2.41,38,mint);
 B(-4.77,2.27,-21.81,2.51,.32,2.54,moss);
 steps(-4.8,-27.68,-4.8,-23.03,.09,2.42,2.42,14,mint);
 steps(-3.56,-21.82,3.01,-21.82,2.42,6.62,2.37,24,mint);
 steps(9.69,.31,5.24,.31,5.94,6.62,2.08,5,mint);
 for(let x of [10.91,-4.8])for(let side of [-1,1])B(x+side*.78,x<0?1.14:3.71,-12+(x<0?-9.8:0),.25,x<0?2.24:4.59,.33,moss);
 for(let j of [-1,1])B(10.96+j*.83,3.6,.32,.28,4.38,.31,moss);
 B(10.96,6.02,-5.83,2.54,.32,14.64,moss);
 B(10.96,6.75,-5.83,2.53,1.12,14.64,offwhite);
 B(10.96,7.67,-5.83,2.49,1.04,14.57,glass);
 B(10.96,8.51,-5.83,2.56,.72,14.81,offwhite);
 B(10.96,8.94,-5.83,2.78,.21,15.02,dusk);
 for(let j=-13;j<2;j++)B(10.96,7.67,j,2.58,1.11,.073,offwhite);
 steps(-5.3,-11.9,9.69,-11.9,1.42,6.16,2.11,30,offwhite,true);
 steps(21.42,.44,12.24,.44,1.42,6.16,2.12,30,offwhite,true);
 for(let [u,v,t] of [[-7.15,-12.13,'1'],[23,.22,'2 ・ 3']]){
  B(u,2.43,v,.093,2.04,.093,post);B(u,3.53,v,1.32,.72,.13,green);
  for(let j of [-1,1])label(u,3.53,v+.084*j,1.26,.66,t,green,pale,j<0);
 }
 // Stair-base direction board and freestanding lights on the south side.
 B(20.8,1.67,10.1,.12,3.29,.12,post);
 B(20.8,2.96,10.11,3.49,.75,.12,moss);
 label(20.8,2.96,10.19,3.45,.73,'←   のりば    跨線橋',green,pale);
 for(let u of [-2.65,12.62]){
  pole(u,22.65,.1,5.11,.086,post);
  B(u,5.14,23.01,.076,.11,.89,post);
  B(u,5.08,23.49,.37,.164,.64,pale);
 }
}

function satsunaiStation(g){
 const {B,F,L2,label,pole,clock,bed,door,steps,platform,pale,zinc,dusk,glass,post,edge,paving,amber,red,green,wood,cut}=stationKit011(g,4536.8,751.5,.652);
 const yellow=0xf4c745,melon=0xe07836,claret=0x964336,porcelain=0xf1eee6;
 // Recesses and entrance widths derived from the mapped footprint. Local
 // v increases toward the railway, so the street elevation faces negative v.
 L2(-16,-9.26,17,-9.26,9.65,.078,0x9d9d98);
 L2(-7,-9.01,3,-9.01,5.82,.12,0xc6b29a);
 for(let j=0;j<12;j++)L2(-6.74,-6.4-j*.434,3.16,-6.4-j*.434,.024,.134,0xa78e7a);
 B(-.55,1.94,.264,25.23,3.88,10.08,porcelain);
 B(12.87,1.94,-1.98,1.6,3.88,5.6,porcelain);
 B(-1.44,2.16,-5.06,10.2,4.32,2.03,porcelain);
 for(let [x,w] of [[-9.824,6.66],[8.62,10.08]]){
  B(x,.41,-4.824,w,.82,.19,0x938e85);
  B(x,3.39,-4.847,w,.91,.24,yellow);
  B(x,2.93,-4.91,w,.183,.165,melon);
  let n=x<0?3:4;
  for(let j=0;j<n;j++){
   const p=x+(j-(n-1)*.5)*1.807;
   B(p,1.867,-4.91,1.59,1.52,.191,post);
   B(p,1.882,-5.031,1.47,1.397,.075,0x567480);
   for(let k of [-.351,.351])B(p+k,1.651,-5.084,.657,.816,.043,glass);
   B(p,2.17,-5.11,1.523,.06,.06,edge);
   B(p,1.85,-5.119,.059,1.46,.061,zinc);
   B(p,1.069,-5.083,1.768,.098,.39,pale);
  }
 }
 // Shallow double-pitched roof and a taller gabled entrance.
 for(let i of [-1,1]){
  const v=.19+i*5.69;
  F([[-13.56,3.99,v],[14.13,3.99,v],[14.13,5.19,.19],[-13.56,5.19,.19]],claret);
  B(.285,3.938,v,27.74,.176,.187,0x884334);
  for(let x of [-13.18,13.67]){
   F([[x,3.87,v],[x,3.87,.19],[x,5.19,.19]],yellow);
  }
  for(let j=-13.53;j<14;j+=.834){
   F([[j,4.006,v],[j+.032,4.006,v],[j+.032,5.201,.19],[j,5.201,.19]],0xb45d4c);
  }
 }
 B(.29,5.19,.19,27.7,.088,.125,0x773d33);
 const C=-1.46;
 B(C,3.84,-6.151,10.21,1.674,.241,porcelain);
 B(C,3.32,-6.292,10.23,.197,.116,melon);
 for(let side of [-1,1]){
  const X=C+5.125*side;
  B(C+side*3.758,1.66,-6.107,2.641,3.211,.276,yellow);
  B(C+side*2.564,1.7,-6.275,.297,3.4,.168,melon);
  B(C+side*3.96,1.822,-6.305,1.3,1.91,.169,dusk);
  B(C+side*3.96,1.822,-6.409,1.16,1.76,.043,glass);
  B(C+side*3.96,2.184,-6.45,1.16,.066,.067,pale);
  B(C+side*4.966,2.256,-6.292,.303,4.421,.125,melon);
  F([[C,4.635,-6.299],[X,4.635,-6.299],[C,5.997,-6.299]],porcelain);
  F([[C,6.023,-6.733],[C+side*5.49,4.565,-6.733],[C+side*5.49,4.565,-1.72],[C,6.023,-1.72]],claret);
  F([[C,6.032,-6.753],[C+side*5.49,4.574,-6.753],[C+side*5.49,4.409,-6.753],[C,5.864,-6.753]],0xa54f34);
  F([[X,4.503,-6.295],[X,3.98,-6.295],[X,4.003,-1.71],[X,4.53,-1.71]],yellow);
 }
 B(C,.152,-6.828,5.27,.137,1.81,paving);
 door(C,-6.224,4.51,2.766,-1,.185);
 B(C,3.09,-6.82,5.48,.121,1.88,edge);
 B(C,3.13,-7.76,5.53,.185,.121,claret);
 for(let i of [-1,1])B(C+i*2.567,1.614,-7.47,.129,2.957,.129,melon);
 label(C+.051,3.95,-6.353,4.29,1.08,'札 内 駅',cut,0x754339,true);
 label(C,4.005,-6.439,4.29,1.08,'札 内 駅',cut,red,true);
 clock(C,5.142,-6.438,.488,-1);
 L2(C,-7.83,C,-11.4,.358,.148,amber);
 for(let side of [-1,1]){const X=side<0?-13.18:13.68;for(let z of [-3.11,-1.63]){B(X,1.83,z,.112,1.47,.97,zinc);B(X+.084*side,1.83,z,.069,1.34,.852,glass)}B(X,3.51,-2.05,.155,.273,5.47,melon)}
 for(let x of [-12.943,12.015])B(x,2.01,5.34,.429,4.01,.38,melon);
 for(let j=0;j<9;j++){
  const x=-11.39+j*2.72;
  B(x,2.43,5.359,2.14,1.55,.154,dusk);
  B(x,2.43,5.451,2.02,1.41,.052,0x59737e);
  B(x,2.43,5.49,.072,1.412,.064,pale);
 }
 B(C,2.52,5.412,2.934,2.266,.39,post);
 B(C,2.48,5.66,2.815,2.145,.162,glass);
 B(C,3.78,6.054,7.58,.154,2.145,claret);
 label(C,3.314,5.762,2.66,.469,'札 内 駅',pale,post);
 // Two beverage machines, illuminated product trays and payment slots.
 for(let j=0;j<2;j++){
  const x=5.263+j*1.224,col=j?0x365c96:0xc93928;
  B(x,1.105,-5.513,1.137,2.042,.895,col);
  B(x,1.516,-5.969,1.004,1.003,.034,pale);
  for(let k=0;k<3;k++){
   B(x,1.121+.289*k,-5.997,.973,.04,.038,zinc);
   for(let l=0;l<7;l++)B(x-.414+l*.138,1.268+.289*k,-6.008,.083,.176,.039,[0xf1992d,green,0x77b5d1,red,0x5085ad][(k*3+l+j)%5]);
  }
  B(x+.224,.801,-5.991,.344,.293,.059,dusk);
  B(x,.314,-5.985,.793,.171,.057,0x212632);
 }
 for(let [x,w] of [[-10.36,4.81],[10.32,4.64]])bed(x,-5.68,w);
 for(let x of [-11.4,11.31]){
  pole(x,-10.64,.077,5.78,.091,post);
  pole(x,-10.64,5.855,.419,.293,pale);
  pole(x,-10.64,6.257,.094,.352,dusk);
 }
 for(let i of [-1,1])for(let j=0;j<4;j++){
  const x=C+i*(3.37+2.13*j),v=-10.76;
  pole(x,v,.09,.814,.074,dusk);
  pole(x,v,.703,.087,.083,edge);
  if(j<3)for(let k=0;k<5;k++){
   const h=t=>.738-.22*Math.sin(pi*t/5);
   F([[x+i*.426*k,h(k),v],[x+i*.426*(k+1),h(k+1),v],[x+i*.426*(k+1),h(k+1)+.021,v],[x+i*.426*k,h(k)+.021,v]],post);
  }
 }
 // Two side platforms, with a pedestrian crossing via steps to the track
 // level. Break both slabs at the crossing rather than intersecting rails.
 const name='さつない\nK32    Satsunai',u=-8.3;
 for(let [v,w,s] of [[7.526,3.923,1],[19.49,3.489,-1]]){
  for(let [from,to] of [[-88,u-1.548],[u+1.548,61]])platform(from,to,v,w,[s],name);
  B(u,1.36,v-s*(w*.5-.289),3.098,.128,.644,paving);
  const start=v-s*(w*.5-.68);
  for(let k=0;k<6;k++)B(u,1.186-k*.153,start+s*(k+.5)*.32,3.095,.199,.334,0x9c9c99);
  for(let i of [-1,1]){
   B(u+i*1.584,2.05,v,.137,1.298,.128,post);
   B(u+i*1.584,2.142,v,.146,.144,.139,amber);
  }
 }
 for(let [v,V] of [[8.19,10.705],[10.937,11.761],[11.996,15.179],[15.405,16.22],[16.434,19.33]]){
  B(u,.357,(v+V)*.5,2.71,.197,V-v,wood);
  for(let x of [-1.212,1.212])B(u+x,.462,(v+V)*.5,.079,.022,V-v,edge);
 }
 for(let [x,v,n] of [[4.4,7.861,'1'],[-.56,19.891,'2']]){
  B(x,2.589,v,.084,2.33,.078,post);
  B(x,3.681,v,.783,.783,.109,green);
  for(let i of [-1,1])label(x,3.681,v+i*.068,.759,.759,n,green,pale,i<0);
 }
}
