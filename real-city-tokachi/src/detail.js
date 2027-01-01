function mallDetails(g,F,m){
 let [x,z,w,d,h,a,n,bg,fg]=m,v=d*.5,L=local(g,...F.point(0,v),a);
 if(n.startsWith('フレスポ')){
  L.box(26.9,10,.1,95.2,7.5,.58,0xe6dec9);
  for(let j=-18;j<=70;j+=7.78){
   L.box(j,9.8,.4,4.7,5.4,.24,0x965f45);L.box(j,9,.56,4.13,2.9,.16,0xc8dcdf,7)
  }
  for(let s of [-1,1]){
   if(s<0)L.box(-27,7.4,-1.31,13,14.8,3.55,0x3a645c);
   L.box(s*27,7.4,1.39,13,14.8,4.73,0x3a645c);
   L.box(s*27,6.46,3.87,10.4,11.9,.42,ivory,6);
   L.box(s*27,4.36,5.1,15,.53,4.91,ivory);
   L.sign(s*27,13.7,3.83,11.8,1.92,'Frespo',0x365b50);
  }
  tenantBoard(g,...L.point(12.5,2.44),a,'フレスポスズランプラザ',10.3);
  for(let j of [-27,27]){
   Shops19.arcade(L,j);
   for(let k of [-1,1]){
    L.box(j+k*6.41,2.19,6.54,.29,4.38,.28,0x666e69);
    L.box(j+k*4.71,.48,6.38,2.4,.84,1.24,0x996451,13);
    L.box(j+k*4.71,.99,6.38,2.18,.35,1.12,0x5a7e45)
   }
   yardCross12(L,j,12.5,true,13)
  }
 }else if(n==='DCM'){
  L.box(0,h*.74,.07,w,h*.43,.42,0x52635d);
  for(let j=-w/2+1;j<w/2;j+=8.2)L.box(j,h*.75,.32,.12,h*.43,.18,0xd6d2bd);
  L.box(0,h-.93,.33,16,6.39,.42,bg);
  for(let j=-w*.33;j<w*.35;j+=w*.66)L.box(j,2.5,1.6,10,.76,2.9,0x778785)
 }else if(n==='EDION'||n==='ケーズデンキ'||n==='ヤマダデンキ'){
  L.box(0,h-.95,.05,w,2.19,.44,bg);
  L.box(0,h-2.12,.06,w,.36,.5,n==='EDION'?0xee9729:0xffcd49);
  if(n==='EDION')Shops19.edion(L);
  if(n==='ケーズデンキ'){
   L.box(0,7.89,.38,w,4.19,.61,0xc8382d,10);
   L.box(0,5.61,.39,w,.37,.64,0xf1c342);
   L.box(w*.375,7.94,.72,9.92,3.5,.34,0xb42b26);
   L.sign(w*.375,7.85,.91,9.67,3.35,'帯広店',0xb42b26,ivory);
   for(let j of [-29,-18,18,28]){
    for(let k=0;k<5;k++)L.box(j+k*.23,2.15,.49,.079,4.17,.16,0xb82d29)
   }
  }
  L.box(-w*.34,h*.56,.65,7.4,h*1.1,1.6,bg);
  L.sign(-w*.34,h*.86,1.49,7.28,2.08,n,bg,fg);
  for(let j=-w/2+1;j<w/2;j+=10.5)L.box(j,4.01,1.07,5,.23,1.66,0xeae7dc)
 }else if(n==='ニトリ'||n==='2nd STREET'){
  L.box(w*.34,h*.57,.55,8.2,h*1.11,1.34,bg);
  L.sign(w*.34,h*.88,1.25,7.59,2.26,n,bg,fg);
  if(n==='2nd STREET')tenantBoard(g,...L.point(-12,2.76),a,'セカンドストリート フレスポ帯広稲田店',7.9)
 }else if(n==='Seicomart'){
  convenience14(F,w,d,n,bg,3.25,.87)
 }else{
  for(let i=-w/2+1.2;i<w/2;i+=5.2)L.box(i,1.84,.59,1.28,1.99,.085,0xdad1c6,6);
  if(n==='フクハラ'){
   tenantBoard(g,...L.point(-9,2.62),a,'ぴあざフクハラ 西18条店',6.6);
   L.box(0,5.67,.63,w,.39,.93,0xe58740);
   L.box(0,5.34,.63,w,.21,.93,0x06684c);
   for(let u of [-20,16]){
    L.box(u,5.21,1.23,8.66,.85,2.42,0x166449);
    L.sign(u,5.23,2.48,6.75,.77,'ぴあざ フクハラ',0x166449,ivory)
   }
  }
  if(n==='ダイイチ')tenantBoard(g,...L.point(16,2.62),a,'ダイイチ 札内店',5.7)
 }
 for(let j of [-1,1])L.box(j*4,.23,2.56,1.1,.45,.45,0x70834e)
}
function parkDetails(g){
 // Satsunai Nishi park. The open centre sits east of the play area.
 // The surveyed OSM loop and five links match the GSI image. Surface only
 // these paths. A second rounded loop cuts through the park building.
 const pathIds=new Set([558039192,558039193,558039194,558039200,558039203,558039209]);
 for(const road of OSM.roads){
  if(!pathIds.has(road[0]))continue;
  const points=unpack(road[7]);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   g.line(...a,...b,road[2]+.24,.078,0x897e61);
   g.line(...a,...b,road[2],.088,0xbfa983);
   g.disc(...a,.088,road[2]/2,0xbfa983,10)
  }
 }
 g.line(3056,252.1,3064.1,242.9,2.2,.085,0xbfa983);
 g.poly([[2974,270],[2991,268],[2984,294],[2978,299]],.056,0xc7b488);
 g.poly([[2973,244],[3015,240],[3005,255],[2975,259]],.056,0xd2b890);
 g.disc(2983,339,.081,5.8,0xcdad79,23);
 const arbor=local(g,3064.1,242.9,.647);
 const eaves=(u,v)=>{let [x,z]=arbor.point(u,v);return [x,2.82,z]};
 const base=[[-2.61,-2.61],[-2.61,2.61],[2.61,2.61],[2.61,-2.61]];
 g.disc(3064.1,242.9,.137,3.83,0xc2bfaf,16);
 for(let i=0;i<4;i++){
  let [u,v]=base[i];
  g.face([eaves(u,v),eaves(...base[(i+1)%4]),[3064.1,4.31,242.9]],i%2?0x384c53:0x405958,14);
  arbor.box(u*.763,1.424,v*.763,.215,2.847,.214,0x5b4230);
  arbor.box(u*.59,.41,v*.49,.15,.57,.16,0x373a35);
 }
 for(let i of [-1,1]){
  arbor.box(0,.682,1.29*i,3.52,.16,.56,0x805438);
  arbor.box(0,2.73,i*2.54,5.21,.22,.14,0x41362f);
  arbor.box(i*2.54,2.73,0,.16,.22,5.21,0x41362f)
 }
 let P=local(g,3025,288,-.096);
 for(let u=-45;u<=47;u+=6){
  if(u<0||u>16)tree(g,...P.point(u,-49),4+rnd()*3.7);
  if(abs(u+5)>4&&u>-21)tree(g,...P.point(50,u),5+rnd()*4.4);
  if(u>-13&&u<42)tree(g,...P.point(-47,u),6+rnd()*4.5);
  if(u>4&&u<46)hedge12(g,P,u,50.1,5.5,.92);
  if(u>10&&u<45)tree(g,...P.point(u,47.9),5.1+rnd()*3.2)
 }
 for(let u of [-34,-14,15,39]){
  P.box(u,2.45,52,.105,4.9,.12,coal);P.box(u,5,52,.45,.39,.45,ivory);
  P.box(u+3,.43,45,2.21,.2,.65,0x825941);P.box(u+3,.85,44.7,2.21,.55,.11,0x905f40)
 }
 let south=local(g,3024,351.7,-.097);
 const front=local(g,3046.8,355.86,-.097);
 g.line(...front.point(-3.65,0),...front.point(3.36,0),4.16,.067,0xafafac,11);
 front.line(0,-1.97,0,1.97,.032,.078,0x686a63);
 for(let s of [-1,1]){
  front.box(3.4,.132,1.02*s,.19,.153,.71,0xa2a6a3);
  front.box(-3.31,.113,1.91*s,.29,.139,.27,0x66685b)
 }
 for(let j=-50;j<50;j+=2){
  for(let side of [-1,1]){
   const k=side*3.15;
   if(overRoad(...south.point(j,k),-.25))continue;
   south.line(j,k,j+1.98,k,.315,.079,0xa4a29a);
   if(j%10===0){
    south.line(j+.04,k,j+.8,k,.274,.086,0x384042);
    for(let f=0;f<=7;f++)south.line(j+.073+f*.095,k-.131,j+.073+f*.095,k+.131,.034,.089,0x909793)
   }else south.line(j,k,j+.025,k,.31,.084,0x535655)
  }
 }
}
// Northern stair access below Hakurindai station, and a single side platform.
// Position of the entrance and arrangement of bikes are approximated.
function stationSteps12(g,F){
 const a=-.097;
 // The rail surface is 8.40 m above the local ground here. Keep the stair well open.
 // The centreline drifts 29 cm towards the western end of the platform.
 // Taper only the track edge and tactile strip, retaining the stair and wall.
 function west(y,v,h,d,c,tex=-1,strip=false){
  const corners=[];
  for(const level of [y-h/2,y+h/2])for(const [u,side] of [[-60.5,-1],[-9.5,-1],[-9.5,1],[-60.5,1]]){
   const shift=u===-60.5&&(side<0||strip)?.30:0;
   const [X,Z]=F.point(u,v+side*d*.5+shift);
   corners.push([X,level,Z])
  }
  for(const k of [0,2,3]){
   const r=(k+1)%4;
   g.face([corners[r],corners[k],corners[k+4],corners[r+4]],c,tex,k===3?1:15,1)
  }
  g.face(corners.slice(4).reverse(),c,tex,51/.38,d/.38);
  g.face(corners.slice(0,4),c)
 }
 west(8.73,6.17,1.16,4.64,0xb0b2af,11);
 west(9.31,6.17,.067,4.64,0xbebab4,12);
 west(9.37,4.53,.067,.39,0xe8b741,-1,true);
 for(let [u,w,v,d] of [[34,53,6.17,4.64],[-1,17,4.65,1.6],[-1,17,8.22,.54]]){
  F.box(u,8.73,v,w,1.16,d,0xb0b2af,11);
  F.box(u,9.31,v,w,.067,d,0xbebab4,12)
 }
 F.box(25.5,9.37,4.53,70,.067,.39,0xe8b741);
 F.box(0,9.95,8.41,121,1.38,.21,0xbbbebd,11);
 F.box(0,10.65,8.41,121,.098,.27,0xe2e4dc);
 for(let i=-56;i<60;i+=11.15){
   if(i>-12&&i<8)continue;
   F.box(i,7.64,6.15,1.88,1.11,4.86,0xaaaaa7,11);
   F.box(i,3.59,6.25,1.27,7.2,1.31,0xb4b3ac,11);
   F.box(i,.36,6.25,1.85,.72,1.95,0xa5a3a0,11)
 }
 for(let j=-58;j<59;j+=4.24){
   if(abs(j)<23)continue;
   F.box(j,8.53,-.29,4.15,1.12,.257,0xb8b9b5,11);
   F.box(j,9.13,-.29,4.26,.106,.32,0xd4d5cf)
 }
 const q=(u,y,v)=>{let [x,z]=F.point(u,v);return [x,y,z]};
 for(let j=0;j<51;j++){
  let k=floor(j/17),u=-9.42+j*.287+k*1.1,h=.286+(j+1)*.1775;
  F.box(u,h-.167,6.67,.31,.336,2.38,0xadacab,11);
  F.box(u-.124,h+.013,6.67,.045,.028,2.39,ivory);
  if(j===16||j===33)F.box(u+.694,h-.167,6.67,1.12,.336,2.38,0xadacab,11);
  if(j%3===0)for(let side of [5.58,7.76])F.box(u,h+.38,side,.054,.75,.054,metal)
 }
 for(let k=0;k<3;k++)for(let side of [5.58,7.76]){
  let u=-9.51+k*(.287*17+1.1),h=1.18+k*17*.1775;
  g.face([q(u,h,side),q(u+4.87,h+3.02,side),q(u+4.87,h+3.12,side),q(u,h+.102,side)],0x827669);
  if(k<2)F.box(u+5.43,h+3.08,side,1.15,.09,.08,metal)
 }
 F.box(-10.85,.154,3.28,3.96,.31,9.17,0xbebfb9,11);
 F.box(-10.4,3.33,-2.62,8.41,.31,5.44,0x60676a,10);
 F.box(-10.4,3.91,-5.21,8.42,1.04,.27,0xdde1de,10);
 F.sign(-10.4,3.87,-5.37,8.08,.92,'JR   柏 林 台 駅',0xe9edea,0x0b703c,true);
 F.box(-10.5,3.137,-3.41,3.23,.072,.21,0xf9f7e9);
 for(let s of [-1,1]){
   let u=-10.42+s*3.65;
   F.box(u,1.66,-2.69,.16,3.26,4.49,0x506a76,15);
   F.box(u,1.47,-4.73,.24,3.16,.25,0x677271);
   F.box(u,1.48,-.45,.25,3.16,.25,0x717979);
   F.box(u-s*.77,1.69,-4.64,1.51,3.08,.15,0x59737d,15);
   F.box(u-s*1.56,1.66,-4.64,.092,3.17,.18,0x565c5f);
   F.box(u-s*.72,1.09,-4.67,1.59,.065,.18,0xbac2ba)
 }
 F.box(-10.41,.131,-4.47,8.71,.241,3.89,0xbbbeba,11);
 F.line(-10.52,-12.1,-10.52,.37,.43,.271,0xe7b945);
 F.box(-13.27,1.58,-4.84,1.31,1.51,.079,ivory);
 F.sign(-13.27,1.58,-4.89,1.22,1.39,'時刻表\nJR 北海道',ivory,coal,true);
 F.box(-16.66,2.1,-4.7,.097,4.2,.12,0x747879);
 F.box(-16.66,3.88,-4.74,2.56,.91,.12,0x45625e);
 F.sign(-16.66,3.88,-4.82,2.51,.86,'← 柏林台駅',0x356751,ivory,true);
 // Vending machine with rows of bottles, illuminated header, chute and payment panel.
 F.box(-5,1.21,-3.59,1.46,2.17,.79,0xb52521);
 F.box(-5,1.68,-4.01,1.3,1.04,.074,0xe8e8de);
 for(let j=0;j<3;j++){
  F.box(-5,1.23+j*.316,-4.06,1.31,.083,.042,0x324e65);
  for(let i=0;i<10;i++)F.box(-5.56+i*.125,1.377+j*.316,-4.066,.072,.164,.053,[0x314854,0xaf3921,0xe5a332,0x689137,0x3a7ca8][(i+3*j)%5])
 }
 F.box(-5.06,.48,-4.01,.81,.31,.05,coal);F.box(-5.49,.922,-4.025,.28,.31,.071,0x313335);
 // Bicycles face the curb. Wheel and frame geometry remains open at eye level.
 for(let j=0;j<17;j++){
   let u=(j<10?4.5:-39.2)+j*.883;
   let L=local(g,...F.point(u,-2.24+(j%3)*.148),a+pi*.5+.217*(j%3-1));
   const point=(x,y,z=0)=>{let [X,Z]=L.point(x,z);return [X,y,Z]};
   const strip=(x,y,u,v,s,c)=>g.face([point(x,y),point(u,v),point(u,v+s),point(x,y+s)],c);
   let c=[0x354358,0xb6c0be,0x7b3625,0x80715d,0x20232a][j%5];
   for(let axis of [-.546,.546]){
    for(let i=0;i<14;i++){
     let a=i*tau/14,b=(i+1)*tau/14,L=(r,k)=>point(axis+r*cos(k),.487+r*sin(k));
     g.face([L(.341,a),L(.341,b),L(.301,b),L(.301,a)],0x292d2d);
     if(i%3===0)g.face([L(.31,a),L(.31,a+.038),L(0,a)],0x858e91)
    }
    strip(axis,.475,axis*.48,1.014,.05,c);
    strip(axis,.475,0,.456,.031,c)
   }
   strip(-.245,1.03,.25,.995,.043,c);strip(.25,1.014,0,.457,.054,c);strip(-.25,1.01,0,.457,.055,c);
   L.box(-.22,1.09,0,.245,.08,.182,0x28292a);
   L.box(.354,1.22,0,.047,.044,.523,0x52585d);L.box(.33,1.11,0,.044,.237,.049,metal);
   L.box(.56,1,0,.29,.219,.31,0x707974)
 }
}
function hakurindaiDetails(g,F){
 stationSteps12(g,F);
 for(let j=-19;j<20;j+=5.4)F.box(j,12.06,5.98,3.65,.11,.43,0xfaf5da);
 for(let u of [-46,37]){
  for(let s of [-1,1])F.box(u+s*1.28,10.44,7.53,.114,2.31,.14,coal);
  F.box(u,11.03,7.53,2.92,1.05,.15,ivory);F.sign(u,11.02,7.42,2.89,1.02,'はくりんだい\n柏林台',ivory,0x19664c,true)
 }
 for(let j of [-1,1]){
  for(let u of [17,29,41,53]){
   let f=local(g,...F.point(u*j,-15),-.097);
   f.box(0,.42,0,3.94,.82,1.12,0x6c874f);
   for(let i=-3;i<4;i++)f.box(.54*i,.89,0,.38,.17,.56,i%2?0xe3b140:0xc97467)
  }
 }
 board(g,-3022,-955,-1.667,5.55,8.23,'ケーズデンキ',0xd83732)
}

// Recessed sliding storefronts with an actual return at both ends of the windbreak.
function shopDoor12(g,L,a,w,h,c,light=false){
 const frame=light?0x96a0a2:0x343c3f,v=1.24;
 L.box(0,h*.5+.11,v*.5,w,h-.16,v,frame);
 L.box(0,h*.5+.1,v+.034,w-.18,h-.28,.09,0x596967,15);
 for(let s of [-1,1]){
  L.box(s*w*.5,h*.5+.11,.66,.072,h-.18,1.23,0x495358,15);
  L.box(s*w*.45,h*.5+.11,v+.099,.113,h-.16,.13,frame);
  L.box(s*w*.206,h*.5+.09,v+.115,.063,h-.22,.066,frame);
  L.box(s*w*.21,1.08,v+.162,w*.4,.078,.025,c);
  L.box(s*w*.071,1.32,v+.169,.207,.117,.035,0x417797);
  L.box(s*w*.071,1.327,v+.191,.124,.048,.021,ivory);
  L.box(s*(w/2+.77),.571,2.27,.135,1.08,.15,0xe4a22e);
  L.box(s*(w/2+.77),.94,2.27,.142,.099,.16,ivory)
 }
 for(let y of [.3,2.47])L.box(0,y,v+.103,w-.24,.075,.103,frame);
 L.box(0,1.31,v+.132,.074,2.31,.11,frame);
 L.box(0,2.45,v+.12,.39,.093,.14,0x222929);
 L.box(0,h+.03,1.02,w+.54,.161,1.99,c);
 L.box(0,h-.092,1.38,w*.57,.068,.22,0xfff7d9);
 L.box(0,.181,1.97,w*.55,.031,1.14,0x44484b);
 let q=L.point(0,3.21);if(!overRoad(...q,.4)){
  L.line(-w*.34,2.72,w*.34,2.72,.31,.211,0xe2b846);
  L.line(0,2.72,0,3.48,.31,.212,0xdfb349)
 }
}
function cartRack12(g,F,u,v,a){
 const L=local(g,...F.point(u,v),a);
 for(let s of [-1,1]){
  L.box(s*1.13,.76,0,.054,.062,1.47,metal);
  for(let j of [-1,1])L.box(s*1.13,.48,.71*j,.064,.63,.066,metal)
 }
 for(let j of [-.67,0,.67]){
  L.box(j,.75,-.08,.49,.38,1.15,0x75868b);
  for(let k of [-1,1]){
   L.box(j+k*.19,.48,0,.035,.46,1.08,metal);
   for(let z of [-.43,.39])L.box(j+k*.19,.27,z,.08,.123,.126,0x222930)
  }
  for(let i=0;i<5;i++)L.box(j,.996,.48-i*.227,.53,.073,.081,i%2?0x1c624b:0x25475b)
 }
}
