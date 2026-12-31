// Dodo 151. Civil dimensions in land18/README.md. The longer OSM bridge
// pair contains an approach crossing west of A1, kept separate from the 477 m.
const Seiryu18=(()=>{
 const ids=new Set([115706655,463810732]),roads=OSM.roads.filter(r=>ids.has(r[0])).sort((p,q)=>p[0]-q[0]);
 const [a,b]=unpack(roads[0][7]),[B,A]=unpack(roads[1][7]);
 const x=(a[0]+A[0])/2,z=(a[1]+A[1])/2,X=(b[0]+B[0])/2,Z=(b[1]+B[1])/2;
 const len=hypot(X-x,Z-z),run=477,lead=len-run,angle=atan2(Z-z,X-x),c=cos(angle),s=sin(angle);
 const point=(u,v=0)=>[x+c*(u+lead)-s*v,z+s*(u+lead)+c*v];
 function coordinates(X,Z){return [(X-x)*c+(Z-z)*s-lead,(Z-z)*c-(X-x)*s]}
 const ends=[53.48,57.61];
 function grade(u){const t=clamp((u+lead)/len,0,1);return mix(ends[0],ends[1],t)+3.7*t*(1-t)+.97*(1-Math.exp(-t*36))*(1-t)}
 // Continuous movement enters from either side at river level, or along
 // the bearing at deck level. Never use a turn of the head to switch storeys.
 let layer=null;
 function follow(X,Z){
  if(X<1210||X>1790||Z<1880||Z>2280){layer=null;return}
  const [u,v]=coordinates(X,Z);
  if(abs(v)>21||u< -lead-4||u>run+4){layer=null;return}
  const continuous=layer&&hypot(X-layer.x,Z-layer.z)<5;
  let low;
  if(continuous)low=layer.low;
  else if(abs(v)>16.4)low=true;
  else if(u< -lead||u>run)low=false;
  else low=abs(elevation(X,Z)-ground(X,Z))<.2;
  layer={x:X,z:Z,low}
 }
 function elevation(X,Z,id){
  if(X<1240||X>1765||Z<1905||Z>2250||id!=null&&!ids.has(id))return;
  const [u,v]=coordinates(X,Z);
  if(u< -lead-1.65||u>run+1.65||abs(v)>16.4)return;
  if(id==null&&layer&&typeof S!=='undefined'&&!S.air&&!S.drive&&
    hypot(X-layer.x,Z-layer.z)<5&&hypot(S.x-layer.x,S.z-layer.z)<5)
   return layer.low?ground(X,Z):grade(u);
  // Pedestrians and vehicles on the transverse riverside road stay below.
  if(id==null&&typeof S!=='undefined'&&!S.drive&&!S.air&&
     (u<15||u>406)&&abs(sin(S.yaw-angle))>.71&&overRoad(X,Z,.74,1)){
    for(const [p,q,r] of links){
     if(ids.has(r[0])||p[0]<1160||p[0]>1820)continue;
     const dx=q[0]-p[0],dz=q[1]-p[1];
     if(abs(dx*s-dz*c)<.57*hypot(dx,dz))continue;
     const t=clamp(((X-p[0])*dx+(Z-p[1])*dz)/(dx*dx+dz*dz||1),0,1);
     if(hypot(X-p[0]-t*dx,Z-p[1]-t*dz)<r[2]/2+.65)return ground(X,Z)
    }
  }
  return grade(u)
 }
 function model(g){
  const old=g.offset,F=local(g,...point(0),angle),box=F.box;
  g.offset=(x,z)=>grade(coordinates(x,z)[0]);
  const sea=0x93a987,light=0xbfd6c9,steel=0x76948e,white=0xe5e3d5,rc=0xbebdb1;
  const P=(u,h,v)=>{let [x,z]=point(u,v);return [x,h,z]};
  const span=(a,b,f)=>{for(let u=a;u<b-.0001;u+=4.5)f(u,min(b,u+4.5))};
  const line=(u,v,U,V,w,h,col,t)=>g.line(...point(u,v),...point(U,V),w,h,col,t);
  // Symmetric section. Taper median at both roadway joins without moving the
  // mapped road centrelines. Utility crossing and apron use short approach bays.
  for(const [start,end] of [[-lead,0],[0,230.65],[230.65,477]])span(start,end,(l,r)=>{
   const u=(l+r)/2,d=r-l,Q=[[-15.8,.005],[15.8,.005],[15.8,-.45],[10.66,-.91],[8.16,-2.59],[-8.16,-2.59],[-10.66,-.91],[-15.8,-.45]];
   for(let i=0;i<Q.length;i++){
    const [v,h]=Q[i],[V,H]=Q[(i+1)%Q.length];
    g.face([P(l,h,v),P(r,h,v),P(r,H,V),P(l,H,V)],i===0?rc:i===4?0x506968:i===1||i===7?light:steel)
   }
   box(u,.075,0,d+.008,.25,5.55,0x9c9e96,11);
   for(let k of [-1,1]){
    line(l,7.175*k,r,7.175*k,8.75,.082,0x676e76,18);
    for(let v of [3.14,11.17])line(l,v*k,r,v*k,.155,.105,white,25);
    box(u,.16,2.69*k,d,.32,.28,rc,11);
    box(u,.14,13.67*k,d,.28,4.17,0xb7b3a7,11);
    box(u,.22,11.61*k,d,.44,.27,rc,11);
    for(let v of [2.43,15.54]){
     box(u,v<4?.72:1.41,v*k,d+.02,.103,.14,sea);
     box(u,v<4?.45:.62,v*k,d+.02,.082,.091,steel)
    }
    box(u,1.04,15.54*k,d,.066,.075,steel);
    box(u,-.86,k*11.63,d,.52,.13,sea);
    if(l>=0&&l<231)box(u,-1.25,10.12*k,d,.21,.3,sea)
   }
  });
  for(const k of [-1,1]){
   for(let u=-lead+1;u<477;u+=10)line(u,k*7.17,min(477,u+5),k*7.17,.167,.105,white,25);
   for(let u=-lead;u<=477;u+=2){
    box(u,.819,k*15.54,.113,1.23,.119,sea);
    box(u,.55,k*2.43,.124,.63,.113,steel)
   }
   for(let u=-lead+22;u<477;u+=40){
    const v=k*12.02;
    g.pole(...point(u,v),.23,10.15,.108,0x99a8a8,10);
    g.pole(...point(u,v),.25,.94,.177,steel);
    box(u,10.36,v-k*.79,.14,.105,1.64,steel);
    box(u,10.28,v-k*1.69,.47,.166,.95,0x707e81);
    box(u,10.19,v-k*1.69,.42,.048,.78,ivory)
   }
  }
  // A short transition slab closes the skew between the mapped paired
  // carriageway endpoints and the perpendicular deck abutments.
  for(const [u,k] of [[run,1]]){
   box(u+k*.8,-.179,0,1.74,.368,31.6,rc,11);
   for(const side of [-1,1]){
    line(u,7.175*side,u+k*1.69,7.175*side,8.75,.082,0x676e76,18);
    box(u+k*.8,.14,13.67*side,1.67,.28,4.17,0xb7b3a7,11)
   }
  }
  // Bearings and pile caps. Carry the longitudinal beam down into the bed.
  for(const u of [-lead,-lead*.56,0,99,231,292,353,414,477]){
   const d=grade(u)-min(...[-9,0,9].map(v=>ground(...point(u,v))))+1.9;
   const pier=u===99;
   box(u,-3.49,0,pier?5.42:3.28,1.29,21,rc,11);
   for(const v of [-7.2,0,7.2])box(u,-2.66,v,1.22,.42,1.47,0x4b5757);
   box(u,-(d+4)*.5,0,pier?5.2:2.98,max(.3,d-3.73),pier?16.8:12.66,0xa2aaa6,11);
   box(u,.099,0,.133,.024,23,0x393f44)
  }
  // Eight-sided tapered monopylon and central harp. The upper anchors are
  // on a 3.5 m pitch. Each stay runs to its own raised anchorage.
  const h0=grade(99);
  g.offset=()=>h0;
  function oct(h){
   const t=h/50,w=2.26-.74*t,d=1.60-.49*t;
   return [[1,.57],[.56,1],[-.56,1],[-1,.57],[-1,-.57],[-.56,-1],[.56,-1],[1,-.57]].map(([x,z])=>P(99+x*w,h,z*d))
  }
  for(let i=0;i<25;i++){
   const A=oct(i*2),B=oct(i*2+2),t=i/24;
   const color=(round(129+73*t)<<16)+(round(157+60*t)<<8)+round(103+75*t);
   for(let k=0;k<8;k++){
    const j=(k+1)%8;
    g.face([A[k],B[k],B[j],A[j]],color)
   }
  }
  box(99,50.02,0,2.83,.18,2.06,light);
  for(const k of [-1,1]){
   box(99+k*.93,50.29,0,.18,.38,.18,0xba422b);
   for(let j=0;j<11;j++){
    const u=99+k*(k<0?21+6.9*j:24+9.37*j),U=99+k*1.16,h=11.33+j*3.5,y=grade(u)-h0+.57;
    const cable=(from,to,r,col)=>{
     const du=u-U,dh=y-h,len=hypot(du,dh);
     const ring=t=>Array.from({length:6},(_,i)=>P(U+t*du+dh/len*r*cos(i*tau/6),h+t*dh-du/len*r*cos(i*tau/6),r*sin(tau*i/6)));
     let A=ring(from),B=ring(to);
     for(let a=0;a<6;a++){let b=(a+1)%6;g.face([A[b],B[b],B[a],A[a]],col)}
    };
    cable(0,1,.104,0x354e49);cable(.968,1,.186,steel);
    box(u,y-.04,0,1.91,.92,.92,sea);
    box(U,h,0,2.27,.46,.63,steel)
   }
  }
  g.offset=(x,z)=>grade(coordinates(x,z)[0]);
  for(const k of [-1,1]){
   const u=k===1?438:12,v=k*12.73;
   const J=local(g,...point(u,v),angle-k*pi/2);
   J.box(0,1.89,0,.104,3.27,.104,steel);
   J.box(0,3.12,0,3.98,1.224,.1,0xc2d4d6);
   J.sign(0,3.12,.068,3.91,1.16,'@bridge16:seiryu',0x174f83)
  }
  // Westbound steel lattice and four independently addressable reflectors.
  const signU=-lead+32,sign=local(g,...point(signU,0),angle-pi/2);
  g.offset=()=>grade(signU);
  for(const v of [-12.28,12.28]){
   box(signU,.41,v,.68,.34,.68,rc,11);
   g.pole(...point(signU,v),.52,6.62,.148,0x70807e,12);
   for(const h of [5.84,6.07,6.62,6.84])g.pole(...point(signU,v),h,.092,.193,0x4c585d,12)
  }
  for(const d of [-.235,.235]){
   for(const y of [6.04,6.84])sign.box(0,y,d,24.7,.101,.095,0x85928f,10);
   for(let j=0;j<28;j++){
    const x=-12.32+j*.88;
    const vertex=(v,t)=>{const p=sign.point(x+v,d);return [p[0],6.04+(j%2?1-v/.88:v/.88)*.8+t,p[1]]};
    g.face([vertex(0,0),vertex(.88,0),vertex(.88,.081),vertex(0,.081)],0x596868)
   }
  }
  for(let i=0;i<4;i++){
   const v=[10.33,7.04,3.75,1.18][i],w=i===3?1.62:3.16,h=i===3?1.56:2.21,y=6.31;
   sign.box(-v,y,.36,w,h,.12,0x8a999b,10);
   for(const dy of [-.48,.48])sign.box(-v,y+dy,.275,w-.04,.073,.088,0x535f61);
   for(let j=0;j<2;j++)sign.sign(-v,y+h*(.25-.5*j),.428,w-.021,h/2,'@bridge16:west'+i+':'+j,0x0c4788)
  }
  g.offset=old
 }
 staticAreas.push({x:1506,z:2079,r:1820,fn:model});
 function stops(){
   function view(name,u,v,U,y,air){const [x,z]=point(u,v),[X,Z]=point(U,v);return [name,'SATSUNAI SEIRYU',air,[x,1.72,z,X,y,Z]]}
   return [view('札内清柳大橋・帯広側',-55,-8.1,94,11,[1364,119,2216,1430,19,2036]),
           view('札内清柳大橋・幕別側',248,8.25,91,10,[1786,146,2107,1515,8,2077]),
           ['清柳大橋・河川敷','SEIRYU · RIVER',[1400,126,1749,1438,15,2030],[1358,1.7,2112,1438,30,2029]]]
 }
 // Deck barriers only. The lower riverside roads keep their own clearances.
 function walls(p,x,z){
  const [u,v]=coordinates(x,z);
  if(abs(v)>96||u< -lead-85||u>run+85)return;
  const lo=max(-lead,u-85),hi=min(run,u+85);
  for(let i=lo;i<hi;i+=12)for(const d of [-15.54,-2.43,2.43,15.54]){
   const j=min(i+12,hi),[a,b]=point(i,d),[c,e]=point(j,d),y=grade(i)-.12,Y=grade(j)-.12;
   p.push(a,y,b,c,Y,e,c,Y+1.6,e,a,y,b,c,Y+1.6,e,a,y+1.6,b)
  }
 }
 return {walls,ids,grade,angle,point,coordinates,elevation,stops,lead,run,follow,reset:()=>{layer=null}}
})();
