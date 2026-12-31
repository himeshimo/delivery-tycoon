// Himeyama/nambu-simulator f55cace, houses.js shed() and smalls.js hash(),
// planter/road clearance adapted to stepped outlines and local grade.
// Site-specific choices and the reference years are recorded in sites/README.md.
const sites15=(()=>{
 const hash=(...v)=>{let h=0;for(const n of v)h=Math.imul(h^Math.round(n*100),2654435761)>>>0;return h/4294967296};
 const palettes=[0x555e66,0x596468,0x525154,0x6d736e,0x635f5d,0x3c4d5c,0x426365,0x613f3f];
 const trims=[0x303b42,0x4c4b47,0x465758,0x3b4042];
 // Roof colours and profiles for the block south of the park.
 const south=new Map([
  [98074,[0x667586,0]],[98078,[0xafb1ac,1]],[98223,[0xabadb2,0]],
  [98224,[0x828783,2]],[98225,[0xa6acb2,0]],[98238,[0x486e64,3]]
 ]);
 function style(i){
  let pair=south.get(i);
  return pair||[palettes[floor(hash(i,8)*8)],floor(hash(i,13)*6)]
 }
 // A single slope is a plane over the entire surveyed ring. Join every
 // gable edge to its own wall, even across re-entrant vestibule corners.
 function shed(g,q,base,phi,wall,idx,lod){
  const [colour,kind]=style(idx),trim=trims[idx%4],n=q.length;
  const c=cos(phi),s=sin(phi),axis=kind===2||kind===5;
  const slope=([x,z])=>axis?x*c+z*s:z*c-x*s;
  const v=q.map(slope),lo=min(...v),hi=max(...v),span=hi-lo;
  if(span<1)return false;
  let rise=kind===0?.13:min(1.72,span*(kind===1?.145:kind===2?.101:.05));
  const reverse=kind===1||kind===5;
  const edge=v.map(h=>base+.18+rise*(reverse?hi-h:h-lo)/span);
  const at=(i,y)=>[q[i][0],y,q[i][1]];
  const ring=q.map(([x,z])=>new T.Vector2(x,z));
  for(const tri of T.ShapeUtils.triangulateShape(ring,[])){
   let a=tri.reverse().map(i=>at(i,edge[i]));
   g.face(a,colour,10)
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   const h0=edge[i],h1=edge[j];
   g.face([at(i,base),at(j,base),at(j,h1-.128),at(i,h0-.128)],wall,1);
   g.face([at(i,h0-.128),at(j,h1-.128),at(j,h1),at(i,h0)],trim);
   if(lod||dst(q[i],q[j])<1.73)continue;
   // Coping is one folded strip instead of stacked boxes along the slope.
   const dx=q[j][0]-q[i][0],dz=q[j][1]-q[i][1],r=.104/hypot(dx,dz);
   const front=(k,h)=>[q[k][0]-dz*r,h,q[k][1]+dx*r];
   g.face([front(i,h0),front(j,h1),at(j,h1),at(i,h0)],colour);
   g.face([front(i,h0-.127),front(j,h1-.127),front(j,h1),front(i,h0)],trim)
  }
  if(!lod&&idx%3!==0){
   let x=(q[0][0]+q[1][0])/2,z=(q[0][1]+q[1][1])/2;
   let p=local(g,x,z,atan2(q[1][1]-q[0][1],q[1][0]-q[0][0]));
   for(const sign of [-1,1]){
    const [X,Z]=p.point(0,sign*.84);
    if(!inside(X,Z,q))continue;
    let y=(edge[0]+edge[1])/2;
    p.box(0,y+.366,sign*.84,.39,1.29,.452,0x888d8f,10);
    p.box(0,y+1.017,sign*.84,.51,.115,.524,0x3b4043);break
   }
  }
  return true
 }
 function planter(g,F,len,idx,d){
  if(len<7||d<3.05)return;
  const seed=hash(idx,len);
  const clear=(x,z)=>!overRoad(...F.point(x,z),.41);
  // Keep planters out of the two-metre entrance gap and snow-tank bay.
  const off=-len*.21;
  for(let k=0;k<2;k++){
   const x=off+1.72+.58*k,z=1.37+.15*hash(seed,k,11);
   if(x>len*.32-.73||!clear(x,z)||hash(seed,k,9)>.72)continue;
   F.box(x,.217,z,.36,.34,.36,0x7b4a37,13);
   F.box(x,.389,z,.407,.066,.409,0xb27653);
   let h=.25+hash(seed,k,2)*.37;
   F.box(x,.401+h/2,z,.429,h,.423,0x45692b);
   F.box(x,.396+h,z,.322,.151,.299,0x678136)
  }
 }
 // East forecourt. GSI 52670 is an open-sided link, not a block building.
 function walkway(g){
  const F=local(g,-27.4,3345.1,-.097);
  for(let i=-50;i<50;i+=5){
   F.box(i+2.5,3.472,0,5,.161,4.91,0x9fa8ab,14);
   F.box(i,3.29,0,.124,.251,4.92,metal);
   for(let s of [-1,1]){
    F.box(i+2.5,3.362,2.42*s,5,.212,.114,0x455662);
    if(overRoad(...F.point(i,1.98*s),.58))continue;
    F.box(i,1.65,1.98*s,.131,3.31,.151,0x60666a);
    F.box(i,.28,1.98*s,.312,.51,.33,0xbfc0bd,11);
    F.box(i,.74,1.98*s,.14,.16,.158,0xf7bd45)
   }
   F.line(i,0,i+5,0,4.57,.146,0xb8b4ab);
   F.line(i,0,i+5,0,.352,.154,0xd4ad53);
   F.box(i+2.5,3.351,0,1.68,.094,.31,0xfff8e5)
  }
  for(const end of [-1,1])yardCross12(F,end*55,0,false,11);
  // Pair each half-row to the adjacent OSM service lanes. The gap between
  // the two sets accommodates the roofed link and the south access lane.
  for(const z of [-75.46,-59.36,-43.1,-26.78,17.09,32.93,48.91,64.91]){
   const n=z>0?32:13;
   const left=z>0?-48:-49;
   parkingRow(g,...F.point(left,z),-.097,n,.41);
   parkingRow(g,...F.point(left+2.61*n,z),pi-.097,n,.43)
  }
  for(let v of [-34.98,-67.6,9.02,40.89,72.79])yardArrow12(local(g,...F.point(-40,v),pi/2-.097),0,0,v<0?-1:1)

 }
 // GSI 52633, the two open parking decks and the polygon's curved NE corner.
 function deck(g,c){
  const F=local(g,-151.4,3344.9,-.099),concrete=0xd0cec4;
  // Lower podium, retained return wall and upper slab.
  F.box(-4,2.48,0,116,7.1,149,c,14);
  F.box(-4,6.16,0,116,.34,149,concrete,11);
  F.box(-4,9.61,-26.9,116,6.75,95.2,c,10);
  F.box(-4,13.14,-26.9,116,.332,95.2,0xbbb8aa,11);
  const curve=[[52,-73],[55,-70],[58,-67],[60,-62],[62,-56],[62,-52],[62,-46],[61,-41],[59,-35],[57,-30],[53,-25]];
  const corners=curve.map(q=>F.point(...q));
  g.poly(corners,13.317,0xbcbbae,11);
  for(let j=1;j<curve.length;j++){
   let [u,v]=curve[j-1],[U,V]=curve[j];
   let G=local(g,...F.point((u+U)*.5,(v+V)*.5),atan2(V-v,U-u)-.099+pi);
   let w=hypot(U-u,V-v);
   G.box(0,6,0,w+.065,14.6,.39,0xcdc8b3,10);
   for(let y of [5.23,11.62]){
    G.box(0,y,.22,w+.09,1.47,.165,0x46585c,15);
    G.box(0,y-.77,.275,w+.11,.171,.25,0x415849);
    for(let t of [-.5,0])G.box(w*t,y,.312,.08,1.53,.085,0xc7bfae)
   }
   G.box(0,13.79,.011,w+.09,.967,.38,concrete,11)
  }
  // Aisles between the pairs of opposing rows. Keep the elevator landings clear.
  function bays(y,v,n,k,start){
   const pitch=2.57, end=start+n*pitch;
   F.line(start,v,end,v,.107,y,ivory);
   for(let j=0;j<=n;j++){
    let u=start+j*pitch;
    F.line(u,v,u,v+k*4.88,.095,y+.01,ivory);
    if(j<n&&j%4===0)F.line(u+.49,v+k*.66,u+pitch-.49,v+k*.66,.21,y+.015,0xb39761)
   }
  }
  for(let v of [-54,-37,-20,-3])for(let k of [-1,1]){
   if((v===-37||v===-20)&&k<0){
    bays(13.35,v,9,k,-53);bays(13.35,v,19,k,-6)
   }else bays(13.35,v,37,k,-53)
  }
  for(let v of [38,55])for(let k of [-1,1])bays(6.37,v,32,k,-39);
  for(let [v,y] of [[-74.28,13.306],[20.37,13.306],[74.14,6.33]]){
   F.box(-4,y+.474,v,115.98,.992,.39,concrete,11);
   F.box(-4,y+1,v,116,.086,.489,metal)
  }
  for(let u of [-61.77,53.71]){
   for(let [v,y,len] of [[48,6.33,52],[-26.9,13.306,95]]){
    F.box(u,y+.473,v,.39,.986,len,concrete,11);
    F.box(u,y+1,v,.471,.08,len,metal)
   }
  }
  for(let [u,v,y] of [[-19,-33,13.31],[-19,-69,13.31],[-49,26,6.33]]){
   F.box(u,y+1.94,v,12,3.89,9,0xacaeae,10);
   F.box(u,y+3.96,v,12.71,.31,9.73,0x646668,14);
   F.box(u,y+1.49,v+4.51,5.36,2.97,.14,0x3c555e,15);
   F.box(u,y+3.16,v+5.12,6.1,.24,1.93,0x4d746a);
   for(let s of [-1,0,1])F.box(u+s*2.56,y+1.49,v+4.6,.132,3.04,.16,metal)
  }
  for(let x=-56;x<=49;x+=6.52){
   F.box(x,9.81,20.87,4.54,2.91,.39,0x626f72,15);
   F.box(x,8.26,21,4.81,.21,.47,0xb8b8b6)
  }
 }
 function kashi(g,F){
  F.box(-2.48,13.189,3.02,52.66,.216,11.44,0x416483,14);
  for(let v of [-2.69,8.73])F.box(-2.48,13.111,v,52.67,.409,.103,0x324c60);
  for(let j=-28;j<=23.5;j+=1.02)F.box(j,13.313,3.02,.053,.092,11.31,0x5c819a);
  for(let j of [-26,22])for(let k of [-2.41,8.34])F.box(j,10.89,k,.19,4.64,.25,metal);
  for(let j of [-25.6,19.7]){
   F.box(j,12.79,3.02,.28,.284,11.37,metal);
   F.box(j,12.64,1,2.43,.124,.42,0xf3f0d8)
  }
  // The southwest part of GSI 20871 projects toward Route 38. Its
  // adjoining lower canopy follows the stepped return of outline 20872.
  const A=local(g,-3098.05,-1090.02,-.105);
  A.box(-39.1,4.28,20.39,44.78,8.58,14.98,0xe3e2da,10);
  A.box(-39.1,8.61,20.39,44.88,.23,15.08,0x878988,14);
  A.box(-39.1,2.16,27.978,44.43,4.31,.24,0x3b525d,15);
  for(let j=-60.71;j<-17;j+=1.69)A.box(j,2.12,28.143,.105,4.22,.117,metal);
  A.box(-39.1,4.91,28.04,44.91,.82,.28,0x008b56);
  A.box(-39.1,5.41,28.04,44.91,.144,.28,0xe58740);
  A.sign(-39.1,7.02,28.06,17,2.46,'フクハラ',0x008b56);
  for(let [u,v,w,d] of [[-39,30.27,44.9,4.91],[-6.21,24.07,20.68,22.27]]){
   A.box(u,4.12,v,w,.22,d,0x778282,14);
   A.box(u,4.13,v+d*.5,w,.382,.142,0xd0d3cd);
   A.box(u,4.32,v+d*.5,w,.091,.15,0x1f6b54);
   for(let x=u-w/2+1.22;x<u+w/2;x+=6.22){
    let z=v+d*.5-.66;
    if(overRoad(...A.point(x,z),.42))continue;
    A.box(x,2.04,z,.17,4.06,.188,metal);
    A.box(x,.694,z,.19,.67,.204,0xe7a72d);
    A.box(x,3.961,z-1.2,2.11,.085,.251,ivory)
   }
  }
  const L=local(g,...A.point(-24,28.1),-.105);
  shopDoor12(g,L,-.105,5.81,3.63,0x008b56);
  for(let j of [-60,-42,-19])A.box(j,4,30.69,2.36,.14,.35,0xf3f4ed)
 }
 return {shed,style,planter,kashi,walkway,deck}
})();
window.districtStops15=()=>[
 ['札内西公園・南の家並み','HOKUEI · SOUTH',[3067,55,315,3035,2,364],[3056.5,1.73,348.1,3034.6,3.9,364.2]],
 ['柏林台・駅前広場','HAKURINDAI · FORECOURT',[-2875,44,-1047,-2897,2,-990],[-2919,1.69,-1004,-2902,5.5,-989]],
 ['稲田・スズランプラザ','INADA · EAST COURT',[25,145,3413,-134,3,3341],[-76,1.7,3391,-97,4,3334]]
];
