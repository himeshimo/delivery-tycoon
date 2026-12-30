// Find an exterior wall facing a neighbourhood street. Keep the measured
// polygon as the reference, even on corner plots and stepped house plans.
function frontage12(q,dir){
 let best=Infinity,res=null;
 for(let j=0;j<q.length;j++){
  let [x,z]=q[j],[X,Z]=q[(j+1)%q.length],len=hypot(X-x,Z-z);
  if(len<4.15)continue;
  let u=(x+X)/2,v=(z+Z)/2,dx=dir*(Z-z)/len,dz=dir*(x-X)/len;
  if(inside(u+dx*1.3,v+dz*1.3,q))continue;
  let A=floor(u/TILE),B=floor(v/TILE);
  for(let i=A-1;i<=A+1;i++)for(let k=B-1;k<=B+1;k++){
   let c=cells.get(i*2000+k);if(!c)continue;
   for(let [p,r,way] of c.r){
    if(way[1]<2)continue;
    let ox=r[0]-p[0],oz=r[1]-p[1],sq=ox*ox+oz*oz;if(!sq)continue;
    let t=clamp(((u-p[0])*ox+(v-p[1])*oz)/sq,0,1),a=p[0]+ox*t-u,b=p[1]+oz*t-v;
    let d=hypot(a,b),alignment=(a*dx+b*dz)/d;
    if(alignment<.89||d>26||d<way[2]*.5+1.36)continue;
    let score=d+8*(1-alignment)-min(len,11)*.35;
    if(score<best){res={j,len,margin:d-way[2]*.5,F:null,u,v,a:atan2(Z-z,X-x)+(dir>0?pi:0)};best=score}
   }
  }
 }
 return res
}
function windowBay12(g,U,l,h,floors,idx,entrance,roof,wall){
 let n=clamp(round(l/(idx%3===0?3.15:3.8)),1,6),dx=l/n,edge=idx%2?0x373d41:0xd2d0c8;
 for(let k=0;k<floors;k++){
  for(let r=0;r<n;r++){
   let x=(r+.5)*dx-l/2;if(!k&&entrance&&abs(x+l*.21)<1.5)continue;
   if(!entrance&&((idx+k*3+r*7)%8===1||l<3))continue;
   let whole=entrance&&!k&&l>6.8,narrow=(idx+k*3+2*r)%4===0;
   let z=whole?.135:.051,y=h/floors*(k+.55),w=min(dx*.76,whole?2.22:narrow?.79:1.66),H=whole?1.8:narrow?1.09:1.43;
   U.box(x,y,z*.5,w+.19,H+.19,z+.06,edge);
   U.box(x,y,z+.042,w,H,.04,(idx+r*3+k)%3?0x456172:0x636b6e,15);
   U.box(x,y-H*.5-.064,z+.059,w+.25,.092,.138,edge);
   let furnishing=['窓辺A','窓辺B','窓辺C'][(idx+k*2+r)%3];
   if(entrance||(!k&&l>4))U.sign(x,y,z+.069,w-.033,H-.037,furnishing,coal);
   if(w>1)U.box(x+(idx%3-1)*w*.09,y,z+.081,.052,H,.053,edge);
   if(entrance&&whole){
    // Deep reveal, drip flashing and a shadow gap at the top of the sash.
    for(let s of [-1,1])U.box(x+s*(w/2+.039),y,z+.073,.073,H+.124,.166,edge);
    U.box(x,y+H/2-.036,z+.059,w,.044,.131,0x333b3b);
    U.box(x,y+.52,z+.081,w,.046,.052,edge);
    U.box(x,y+H*.5+.019,z+.061,w+.15,.068,.163,edge)
   }
   if(idx%3===2&&k===0)U.box(x,y+H*.5+.21,z+.08,w+.48,.11,.4,roof)
  }
 }
 if(l>5.8&&h>5.6){
  if(idx%4===0)U.box(0,3.17,.13,l,.15,.26,roof);
  if(idx%3!==1)U.box(-l/2+.095,h*.5,.052,.193,h,.142,idx%3?roof:0xd9d9d7);
 }
 if(l>5.3){
  U.box(l/2-.132,h*.49,.04,.103,h*.986,.13,idx%2?0x464d51:0xaaaca4);
  U.box(0,h-.245,.114,l,.087,.215,0xd2d3c9);
  if(idx%2)U.box(0,h-.1,.19,l+.25,.157,.31,roof)
 }
}
function threshold12(g,F,len,idx,margin,roof,H){
 let u=-len*.21;
 // Storm vestibule, glass side light, timber door and porch light.
 let brown=[0x8d6546,0x3b393a,0x62402d,0x4f4841][idx%4];
 F.box(u,1.49,.193,2.1,2.98,.461,idx%2?0x7a6759:0xafab9c,13);
 F.box(u,1.496,.48,1.57,2.34,.16,coal);
 F.box(u+.224,1.5,.585,.94,2.24,.09,brown);
 F.box(u-.536,1.57,.61,.351,1.98,.094,0x495761,15);
 F.box(u-.103,1.34,.674,.037,.571,.076,ivory);
 F.box(u+.939,2.36,.516,.14,.305,.19,ivory);
 // Recessed vertical planks, a glazed slit and doorbell. No nameplates.
 if(idx%2===0){
  for(let k=0;k<6;k++)F.box(u-.188+k*.164,1.5,.633,.013,2.17,.018,0x322a25);
  F.box(u+.55,1.64,.652,.122,1.75,.028,0x51616a,15)
 }else{
  F.box(u+.242,1.94,.649,.45,.58,.04,0x424e56,15);
  F.box(u+.242,1.74,.678,.45,.035,.041,0x252727)
 }
 F.box(u+.89,1.47,.434,.16,.24,.083,0x333838);
 F.box(u+.89,1.415,.484,.063,.046,.021,0xb3ada7);
 F.box(u,2.963,.67,2.46,.143,1.5,roof,14);
 F.box(u,.139,.837,2.4,.415,1.15,0x93948c,11);
 F.box(u,.071,1.49,2.53,.213,.35,0xb7b0a5);
 if(margin>2.1&&idx%4===0){
  for(let s of [-1,1]){
   F.box(u+s*1.08,1.63,.92,.082,2.56,.955,0x475761,15);
   F.box(u+s*1.08,1.63,1.42,.107,2.56,.118,0x444749);
   F.box(u+s*1.08,1.63,.91,.107,.094,1.09,0x444749)
  }
 }else if(margin>2.1){
  F.box(u,.356,1.03,1.17,.028,.542,0x484e49);
  F.box(u-.98,1.51,1.281,.082,2.84,.1,roof)
 }
 if(len<6.25||margin<2.6)return;
 let tank=len*.31;
 if(idx%3!==1){
  // Folded steel tank with two support hoops, level tube, fill cap and pipe.
  F.box(tank,1.105,.723,1.386,1.057,.56,0xe9e7da);
  F.box(tank,1.672,.723,1.3,.092,.498,0xe8e6de);
  F.box(tank,1.098,.722,1.43,.078,.615,0xc1c2bb);
  for(let d of [-.52,.52]){
   F.box(tank+d,.37,.723,.08,.63,.36,0x5b5957);
   F.box(tank+d,.073,.723,.274,.18,.578,0xa2a096);
   F.box(tank+d,1.786,.704,.106,.163,.113,d>0?coal:0x955343)
  }
  F.box(tank+.669,.36,.539,.032,.73,.033,0x8c694a);
  F.box(tank+.672,.716,.967,.055,.6,.053,ivory)
  F.box(tank+.332,1.349,1.014,.34,.113,.027,0xba4732);
  for(let i of [-1,1])F.box(tank+i*.469,1.142,1.019,.048,.96,.033,0xbbbcb3);
  F.box(tank,.211,.372,.048,.049,.811,0x775538)
 }else{
  F.box(tank,.484,.485,.97,.73,.459,0xe7e4d8);
  for(let i=0;i<8;i++)F.box(tank,.26+.063*i,.735,.73,.034,.036,0x63696d)
 }
}
function yard12(g,F,len,idx,margin){
 let d=min(margin-.42,5.44),u=-len*.21;
 if(d<1.87)return;
 sites15.planter(g,F,len,idx,d);
 g.line(...F.point(u,1.23),...F.point(u,d+.3),1.94,.061,0xb3b3ab,12);
 if(d>2.42){
  let v=d-.26;
  F.box(u+1.36,.586,v,.21,1.14,.18,0x4e4d49);
  F.box(u+1.36,1.05,v,.399,.319,.276,idx%3?0x464b4f:0x974536);
  F.box(u+1.36,1.1,v+.141,.274,.034,.013,0x151f27);
  let L=len*.48;
  if(L>2.4&&idx%3!==1){
   F.box(len*.249,.217,v,L,.35,.48,0x898882,11);
   hedge12(g,F,len*.249,v,L-.16,.77+.14*(idx%4))
  }else if(L>2){
   F.box(len*.249,.205,v,L,.31,.36,0x989690,11);
   for(let i=0;i<4;i++)F.box(len*.249,.418+.128*i,v,L,.093,.096,idx%3?0x70564a:0x41484d);
   for(let i of [-1,1])F.box(len*.249+i*L*.45,.53,v,.111,1.04,.148,coal)
  }
  if(margin>4.1&&len>6.3)tree(g,...F.point(len*.156,d-1.52),2.62+idx%3*.65);
  if(margin>3.3&&len>7.1){
   // Timber edge and gravel strip, set within the road-facing wall limits.
   let x=len*.285;
   F.line(x,1.23,x,d-.49,len*.36,.045,0x9f947e);
   for(let s of [-1,1])F.box(x+s*len*.18,.104,.37+d*.5,.074,.149,d-1.72,0x766457);
   for(let j=0;j<5;j++){
    let X=x+len*.122*(j%2?1:-1),Z=1.42+j*(d-2.16)*.23;
    let [a,b]=F.point(X,Z);
    g.pole(a,b,.06,.189,.225,0x576d38,6);
    g.disc(a,b,.254,.222,0x739551,7);
    for(let k of [-1,1])g.disc(a+k*.09,b,.258,.072,[0xb75156,0xe6bb50,0xdfd9d1][(idx+j)%3],6)
   }
  }
  if(len>7.9&&margin>3.62&&idx%2===0){
   let x=-len*.426;
   F.box(x,.27,d-1.34,.93,.415,2.12,0x838486,11);
   F.box(x,.495,d-1.34,.96,.078,2.17,0xbabbbb,11);
   for(let s of [-1,1])F.box(x,.855,d-1.34+.88*s,.083,.736,.097,0x525455);
   for(let j=0;j<5;j++)F.box(x,.635+j*.126,d-1.34,.127,.093,2.27,0x6e5040)
  }
  if(len>7.6&&idx%2)for(let k=0;k<5;k++){
   let p=F.point(-len*.47+.21*k,d-.5);g.pole(...p,.06,.264,.1,0x526a35,5);g.disc(...p,.333,.14,[0xf4d295,0xf8ecdf,0xb04b57][(idx+k)%3],6)
  }
 }
}
// Illustrative side-yard, contained between the corner lot at 98223
// and the two surveyed kerbs. Keep the sight triangle clear.
function cornerGarden13(g){
 const a=pi-.096,x=3019.25,z=363.4,L=local(g,x,z,a);
 if(overRoad(x,z,1.92))return;
 g.line(...L.point(0,-3.4),...L.point(0,8.05),3.42,.064,0xa19e97,11);
 for(let s of [-1,1]){
  for(let v of [-2.46,.03,2.37]){
   L.box(1.406*s,1.377,v,.123,2.697,.122,0x555b5b);
   L.box(1.406*s,.158,v,.249,.296,.242,0x818786,11);
   if(s===1)L.box(0,2.62,v,3.07,.187,.093,0x484e52)
  }
  L.box(1.49*s,2.77,0,.116,.231,5.76,0x404746);
  L.box(0,2.77,2.876*s,3.09,.231,.113,0x414749);
  for(let v of [-2.43,-.77,.89])L.box(.707*s,.079,v+5.94,1.237,.041,1.625,0xbebcb2,11)
 }
 L.box(0,2.749,0,2.94,.116,5.62,0x797e7a,14);
 for(let k=-6;k<=6;k++)L.box(.219*k,2.82,0,.079,.053,5.67,0x989e9b);
 g.car(x,z,a,0xb2c2ce);
 let fence=local(g,3017.96,367.83,a+pi*.5);
 fence.box(0,.241,0,9.95,.407,.23,0xa6a196,11);
 for(let j=-4;j<=4;j++)fence.box(j*1.205,.775,0,.091,.859,.116,0x4f4c45);
 for(let j=0;j<5;j++)fence.box(0,.551+j*.144,.06,9.88,.096,.087,0x795940);
 hedge12(g,fence,1.03,.492,5.34,.94)
}
function civic12(g,U,l,h,n,id){
 let nik=id===74510,rich=id===74454,span=l/round(l/(rich?2.87:3.23));
 let dh=h/n;
 if(l<3.4||!isFinite(span))return;
 // Sashes now come from the recessed facade material. Keep only projecting
 // cornices and piers in the mesh, especially where they cast shadows.
 for(let j=1;j<n;j++)if(!rich||j<4)U.box(0,dh*j+.14,.022,l,.17,.13,nik?0xbd946f:0xd7d6cc);
 if(nik||rich){
  U.box(0,h-.48,.061,l,.33,.285,nik?0xc39f77:0xdddcd8);
  for(let u=-l/2+.11;u<l/2;u+=span*3)U.box(u,(h+3.5)/2,.037,.198,h-3.5,.166,nik?0x8e5d47:0xcacac7);
 }
 if(l>13){
  U.box(0,3.56,.204,l,.51,.592,nik?0x784c38:coal);
  for(let i=-l/2+.214;i<l/2;i+=span*2)U.box(i,1.727,.38,.46,3.41,.52,nik?0x865145:0x96948b,nik?13:11);
  if(rich&&l>30)U.sign(0,h-1.03,.258,15,1.42,'Richmond Hotel',0xe9e6da,0x364448);
  if(nik&&l>29)U.sign(0,5.32,.278,19,1.475,'ホテル日航ノースランド帯広',0x80503f,ivory)
 }
}
function hokueiView12(){
 return [
 ['北栄町・公園南の住宅','HOKUEI · SOUTH BLOCK',[3049,40,319,3034,0,367],[3014.44,1.72,351.97,3028,2.13,363.05]],
 ['北栄町・生活道路','HOKUEI · LOCAL STREET',[3063,77,396,3019,1,408],[3021.7,1.78,443.5,3015,2.54,378]]]
}
