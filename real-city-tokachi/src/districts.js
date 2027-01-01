const airportOutline=unpack(OSM.airport);
const malls=[
 // x z frontage depth height azimuth storefront brand colours
 [-220.5,3498.7,72,44.5,10,-1.6698,'EDION',0x17487d,0xff932e],
 [-207,3550,24,36,7.9,-1.666,'ツルハドラッグ',0xd62932,ivory],
 [-204,3579,27,38,8.3,-1.666,'UNI\nQLO',0xd91622,0xffffff],
 [-197,3608,23,33,7,-1.666,'SHOE PLAZA',0xb72b33,ivory],
 [-153,3660,39.7,84,9,pi-.096,'2nd STREET',0x263746,0xf4f4ed],
 [-108.3,3653.3,45.4,87,11,pi-.099,'ニトリ',0x049d91,ivory],
 [-16.4,3645.6,134.9,94.3,9.3,pi-.1,'DCM',0xe7602b,ivory],
 [9.3,3471.5,42.6,45.3,8.3,-.099,'GU',0x2255a8,0xffe548],
 [-59,3454,26,15,6,-.096,'パソコン工房',0x314969,ivory],
 [-98,3456,17,13,5,-.096,'プラージュ',0xe5883e,ivory],
 [-155.38,3345.29,149,116,13,-1.6698,'フレスポ スズランプラザ',0x418e56,ivory],
 [-13.5,3278.9,101.7,55.9,10,pi/2-.099,'SPORTS DEPO',0x1d589b,ivory],
 [72,3244,78,73,6,-.096,'',0x808584,ivory],
 [205,3598,104,77,10,-1.662,'ヤマダデンキ',0x214594,ivory],
 [-287,3315,71,66,10,-.08,'スズランボウル',0x993035,ivory],
 [-3129.6,-1093.2,61.9,39,8.7,-.105,'フクハラ',0x008b56,ivory],
 [-3082.9,-1098.1,31.9,39,7,-.105,'ツルハドラッグ',0xdd2831,ivory],
 [-3052,-1101.4,29.9,39,7.8,-.105,'UNI\nQLO',0xd91622,0xffffff],
 [-3073,-900,70,78,10.5,-1.669,'ケーズデンキ',0xd5272e,ivory],
 [-3030.7,-1036.1,25.6,11.5,4,-.097,'Seicomart',0xdf721c,ivory],
 [3540,260,29,39,7,pi-.092,'Seria',0x77a530,ivory],
 [3407,177,82,58,9.5,pi-.092,'DCM',0xe56e28,ivory],
 [3497,275,51,56,9,pi-.092,'ダイイチ',0xd72f2b,ivory],
 [3436,218,33,34,7,-1.666,'ツルハドラッグ',0xd62932,ivory]
];
// Surveyed centroids differ from the original shop-directory point. Keep
// matching exact for unrelated POIs and restrict the larger offsets by name.
const parcel15=new Map([
 ['エディオン 帯広本店',0],['DCM 稲田店',6],['フレスポスズランプラザ',10],
 ['ぴあざフクハラ 西18条店',15],['セイコーマート 柏林台駅前店',19]
]);
function mallMatch15(m){
 let lot=malls[parcel15.get(m.name)];
 if(lot&&hypot(lot[0]-m.x,lot[1]-m.z)<12.6)return lot;
 return malls.find(t=>t[6]&&hypot(t[0]-m.x,t[1]-m.z)<2.2)
}
function skip(x,z,w,d){
 if(hypot(x-4491.95,z-754.7)<2||hypot(x-4525.65,z-735.05)<2||hypot(x-4536.8,z-751.5)<5||hypot(x+6066,z+409.4)<6||hypot(x+6059.1,z+406.7)<3)return true;
 if(z>18000&&inside(x,z,airportOutline))return true;
 if((x>141&&x<223&&z>120&&z<201)||(x>235&&x<333&&z>128&&z<213)||(abs(-.527*(x-164)+.85*(z-217))<20&&x>85&&x<290)||(x>130&&x<186&&z>240&&z<293)||(x>230&&x<236&&z>208&&z<217))return true;
 if(x>-2980&&x<-2825&&z>-1010&&z<-972)return true;
 if(z>3100&&z<3730&&x>-350&&x<270||x<-2990&&x>-3210&&z<-860&&z>-1170||x>3330&&x<3590&&z>90&&z<315)
 for(let [u,v,W,D,h,a] of malls){
  if(abs((x-u)*cos(a)+(z-v)*sin(a))<W/2+1&&abs((z-v)*cos(a)-(x-u)*sin(a))<D/2+1)return true
 }
 return false
}
function mall(g,m){
 let [x,z,w,d,h,a,name,bg,fg]=m,t=local(g,x,z,a),y=d/2;
 if(!name){t.line(-w/2,0,w/2,0,d,.026,0xbab4a9);return}
 const red=name.startsWith('UNI'),square=red||name==='GU',fresh=name.startsWith('フレスポ'),electric=/ケーズデンキ|エディオン|EDION|ヤマダ/.test(name);
 const c=square?0xf2f0ed:fresh?0xe7ddca:name==='ニトリ'?0xe0e4de:electric?0xf1e8e3:pick([0xe8e5d9,0xdcdcd7,0xf1efe7,0xc9c7bd]);
 if(fresh)sites15.deck(g,c);
 else{
  t.box(0,h*.5-.55,0,w,h+1.1,d,c,square?10:14);t.box(0,h+.12,0,w+.45,.32,d+.45,0x899195);
  t.box(0,h-.2,0,w+.22,.42,d+.22,c);
  for(let j=-w/2+2;j<w/2;j+=4.1)t.box(j,h/2,y+.035,.085,h,.08,0x999d9a);
  for(let j=-w/2+5;j<w/2-1;j+=9.5){
    t.box(j,h+.72,-d*.28,3.7,1.17,2.85,0x8e989c);
    t.box(j,h+1.34,-d*.28,3.74,.08,2.93,0xbac3c6);
    for(let s of [-1,1])t.box(j+s*1.2,h+.71,-d*.28+1.46,.87,.87,.08,0x485259);
  }
 }
 if(name==='EDION'){
  t.box(0,5.9,y+3.5,23.6,3.1,7,0x1e4e7d,10);
  for(const side of [-1,1])t.box(side*11.2,2.28,y+6.62,.57,4.56,.57,0xf1e8e3);
  t.sign(0,5.94,y+7.03,11.1,2.51,name,bg,fg)
 }
 // A low convenience store needs a full-height doorway below its fascia.
 const seico=name==='Seicomart';
 let H=seico?3.14:min(4.5,h*.49),sill=H-.13;
 const L=local(g,...t.point(0,y),a);
 g.line(...L.point(-w*.5,1.69),...L.point(w*.5,1.69),3.43,.175,0xd7d5ca,12);
 for(let s of [-1,1])L.box(s*(w/4+1.3),.115,3.33,w/2-2.53,.214,.19,0xc7cac5,11);
 L.box(0,sill/2+.15,.18,w*.965,sill-.14,.36,electric?0x485969:square?0x454648:0x364d53,15);
 if(electric||name==='フクハラ'||name==='DCM'||name==='ニトリ'||fresh||name==='ダイイチ'){
  display13(L,w*.956,min(2.83,sill-.72),.369,electric?'電器売場':(name==='DCM'||name==='ニトリ')?'野外売場':'食品売場');
  for(let j=-w*.5+2;j<w*.5-1.5;j+=5.8){
   L.box(j,H-.096,1.65,1.66,.071,.184,0xfff6d8);
   L.box(j,H-.055,1.65,1.78,.066,.26,0x444b4b);
  }
 }else showroom14(L,w,sill,name);
 L.box(0,.38,.38,w*.976,.51,.22,0x555e62);
 for(let j=-w/2+.65;j<w/2;j+=1.84)L.box(j,1.86,.41,.064,3.28,.075,0x383e43);
 for(let k of [1.26,2.81])L.box(0,k,.41,w*.966,.071,.091,0x535b5f);
 mallDetails(g,t,m);
 L.box(0,H+.28,.81,w+.45,.51,2.42,square?c:bg);
 if(seico)Shops19.kashi(g,L,w);
 L.box(0,H-.01,1.12,w+.23,.085,1.94,0x697071);
 if(name==='ケーズデンキ'||name==='ツルハドラッグ')L.box(0,H+.07,2.04,w+.22,.139,.094,0xffce41);
 for(let j=-w/2+1.3;j<w/2;j+=6.3){
   if(abs(j)<3.32||(fresh&&abs(abs(j)-27)<8))continue;
   L.box(j,H/2,1.48,.225,H,.239,0xcaced0,10);
   L.box(j,.43,1.48,.34,.67,.35,0x626768);
   L.box(j,H-.084,1.48,.36,.147,1.27,0xe3e5dd)
 }
 const doors=fresh?[-27,27]:name==='DCM'&&w>105?[-w*.34,0,w*.34]:name==='フクハラ'?[-20,16]:[0];
 for(let u of doors){
  let vestibule=local(g,...L.point(u,fresh?4.13:.36),a),W=min(5.9,w*.43),H=min(3.7,sill);
  shopDoor12(g,vestibule,a,W,H,bg,square||name==='ニトリ');
  if(W>5.4){
   display13(vestibule,W-.26,H-1.02,1.326,electric?'電器売場':name==='フクハラ'?'食品売場':'野外売場');
   for(let s of [-1,1]){
    vestibule.box(s*W*.361,1.69,1.445,.408,.638,.038,0xe2e0d8);
    vestibule.sign(s*W*.361,1.69,1.474,.39,.62,'商品案内',bg,fg)
   }
  }
 }
 if(w>=21&&!fresh){
   for(let s of [-1,1]){
     let u=s*w*.346;
     if(doors.some(x=>abs(x-u)<4.3))continue;
   for(let i=0;i<2;i++)L.sign(u+(i-.5)*1.21,1.87,.714,1.08,1.48,i?'商品案内':'店内案内',bg,fg);
   }
 }
 if(name==='フクハラ'||name==='DCM'||name==='ニトリ'||name==='ケーズデンキ')cartRack12(g,L,-w*.373,2.32,a);
 let bw=square?3.27:min(.8*w,max(9,2.36*name.length)),bh=square?3.27:min(h*.37,4.29),sy=max(h-.54-bh*.42,H+.55+bh*.5);
 if(name==='ケーズデンキ'){bw=28;bh=3.58;sy=h-2.54}
 if(name==='フクハラ'){bw=16;bh=2.71;sy=h-1.74}
 if(name==='DCM'&&w>105){bw=15;bh=6;sy=h-1}
 if(seico){bw=7.68;bh=.963;sy=3.843}
 let offset=red?w*.27:0,lip=seico?1.16:0;
 t.box(offset,sy,y+.56+lip,bw+.23,bh+.29,1.18,bg);
 lightRail14(L,offset,sy+bh*.5+.14,1.15+lip,bw);
 if(red)lightRail14(L,-offset,sy+bh*.5+.09,1.04,bw);
 t.sign(offset,sy,y+1.16+lip,bw,bh,name,bg,fg);
 if(red){t.box(-offset,sy,y+.5,bw+.15,bh+.15,1.04,bg);t.sign(-offset,sy,y+1.05,bw,bh,'ユニ\nクロ',bg,fg)}
 if(name==='DCM'&&w>105){
  t.sign(35,7.18,y+.53,31,3.26,'ホームセンター',0x344c41);
  t.sign(-34,7.18,y+.53,23,3.26,'資材館',0x4e554f)
 }
 if(w>135){t.sign(-47,5.62,y+.72,21,1.67,'ダイイチ',0xe35131);t.sign(48,8.7,y+.72,26,4,'SUZURAN PLAZA',0x25726a)}
 for(let s of [-1,1]){
  let l=local(g,...t.point(s*w*.5,0),a-s*pi/2);
  if(fresh&&s<0)continue;
  l.box(0,h*.52,.09,d,.52,.18,bg);
  l.box(0,h*.75,.1,min(d*.7,bw)+.17,bh*.74+.16,.191,coal);
  l.sign(0,h*.75,.221,min(d*.7,bw),bh*.74,name,bg,fg)
 }
}
function board(g,x,z,a,w,h,t,bg,fg=ivory){
 pylon14(local(g,x,z,a),w,h,t,bg,fg)
}
const inadaBorders12=[[-169,3591],[-133,3586],[-94,3582],[-46,3577],[18,3571]];
const kashiLighting12=[[-46,-40],[20,-57],[45,-57],[64,79]];
const shopFurniture12=[
 ...inadaBorders12,
 ...kashiLighting12.map(([u,v])=>local(null,-3073,-1000,-.097).point(u,v)),
 [158,3034.65],[160.7,3033],[189,3060],[-20.3,3165.5],[-48,3172],[-8,3176],
 [-3022,-955],[-3033,-1024.8],[-178.5,3464],[38,3522],[-83,3419],[-174,3570]
];
function parkingRow(g,x,z,a,n,occ=.45){
 const L=local(g,x,z,a),p=2.61;
 for(let j=0;j<n;j++){
   const X=p*(j+.5),u=j*p,[cx,cz]=L.point(X,2.56);
   // Discard a whole bay if any corner protrudes into an existing aisle.
   if(overRoad(cx,cz,1.28)||[-1.13,1.13].some(du=>[.21,4.82].some(v=>overRoad(...L.point(X+du,v),.03))))continue;
   if(malls.some(([mx,mz,w,d,h,A])=>abs((cx-mx)*cos(A)+(cz-mz)*sin(A))<w*.5+2.3&&abs((cz-mz)*cos(A)-(cx-mx)*sin(A))<d*.5+3.2))continue;
   if(hypot(cx-9,cz-3540)<27||hypot(cx+36.05,cz-3174.4)<10.9||hypot(cx-174.83,cz-3046.5)<11.6)continue;
   if(shopFurniture12.some(([X,Z])=>(cx-X)**2+(cz-Z)**2<3.75**2))continue;
   L.line(u,0,u+p,0,.106,.108,ivory);
   for(let s of [-1,1]){
     let e=X+s*(p/2-.052);
     L.line(e,0,e,4.94,.074,.113,ivory);L.line(e,4.89,e-s*.35,4.89,.108,.116,ivory);
     let j=X+s*.67;
     L.box(j,.124,.69,.56,.125,.175,0xaaa99f);
     L.box(j,.179,.77,.187,.048,.025,0xffc65f);
   }
   if(rnd()<occ)g.car(...L.point(X,2.71),a)
 }
}
function commercialYard12(g,F,x,z,w,d){
 g.line(...F.point(x-.5*w,z),...F.point(x+.5*w,z),d,.051,0x959899,0)
}
function yardArrow12(F,u,v,direction=1){
 const c=0xf9f6ea;
 F.line(u,v-direction*1.52,u,v+direction*1.42,.17,.135,c);
 for(let s of [-1,1])F.line(u,v+direction*1.49,u+s*.56,v+direction*.61,.18,.136,c)
}
function yardCross12(F,u,v,across,count){
 for(let j=0;j<count;j++){
  let x=(j-(count-1)*.5)*.8;
  if(across)F.line(u-1.58,v+x,u+1.58,v+x,.37,.14,ivory);
  else F.line(u+x,v-1.58,u+x,v+1.58,.37,.14,ivory);
 }
}
function lotLamp12(g,F,u,v,a){
 let [x,z]=F.point(u,v);if(overRoad(x,z,.43))return;
 g.pole(x,z,.12,8,.098,0x647177);g.pole(x,z,0,.72,.243,0xa8a9a7);
 F.box(u,8.08,v,3.16,.126,.119,0x636e78);
 for(let s of [-1,1]){
   F.box(u+1.25*s,8.04,v,.86,.189,.44,0x69717a);
   F.box(u+1.25*s,7.93,v,.79,.051,.39,ivory)
 }
 F.box(u,3.61,v,1.01,1.15,.16,0x197580);
 for(let s of [-1,1])F.sign(u,3.6,v+s*.092,.99,1.13,'P',0x197580,ivory,s<0)
}
function frespo(g){
 for(let [x,z] of inadaBorders12){
  if(overRoad(x,z,1.51))continue;
  let P=local(g,x,z,-.096);
  P.box(0,.19,0,2.51,.22,1.24,0xbdbdb5,11);
  P.box(0,.51,0,2.27,.46,1.11,0x647c42);
  tree(g,x,z,4.06)
 }
 for(let m of malls.slice(0,15))mall(g,m);
 // Aisle centres in the rotated survey frame, not a uniform parking grid.
 let a=-.096,lot=local(g,9,3540,a);
 commercialYard12(g,lot,-71,5,226,104);
 commercialYard12(g,lot,-89,-51,189,49);
 commercialYard12(g,lot,23,7,34,62);
 let axes=[-172.1,-156.1,-139.9,-124.3,-108.5,-92.3,-71.6,-54.7,-39,-23.3];
 for(let k=1;k<axes.length;k++){
  let mid=(axes[k]+axes[k-1])*.5;
  for(let s of [-1,1]){
   parkingRow(g,...lot.point(mid,s>0?-22.1:32.71),a+s*pi/2,21,.36);
   if(k!==5&&k!==7)parkingRow(g,...lot.point(mid,s>0?-61.6:-30.28),a+s*pi/2,12,.28);
  }
  if(k%2===0)lotLamp12(g,lot,mid,-22.85,a);
  if(k%3===1)lotLamp12(g,lot,mid,34.6,a)
 }
 for(let i of [-172,-124,-71.6,-23.3]){
  yardArrow12(lot,i,-19);yardArrow12(lot,i,30,-1)
 }
 for(let [u,v,n] of [[-177,-56,9],[-179,26,9],[-154,41,10],[-109,41,10],[-27,41,10],[5,-37,10]]){
  let X=local(g,...lot.point(u,v),a+(u<-165?pi/2:0));
  yardCross12(X,0,0,true,n)
 }
 // Low kerb, transfer strip and wheel stops in the DCM / Nitori forecourt.
 for(let i of [-151,-112,-52,-7]){
  for(let j of [-1,1]){
   let u=i+j*2.08;
   lot.line(u,43.06,u,48.61,3.01,.101,0x3b718d);
   for(let s of [-1,1]){
    lot.line(u+s*1.48,43.02,u+s*1.48,48.69,.115,.129,ivory);
    lot.box(u+s*.7,.155,48.11,.61,.16,.21,0xbdbab0);
   }
   lot.line(u-1.45,48.65,u+1.45,48.65,.118,.131,ivory);
   let q=lot.point(u-.33,46.54);g.disc(...q,.154,.144,ivory,12);
   lot.line(u-.31,46.3,u-.21,45.6,.132,.156,ivory);
   lot.line(u-.24,45.62,u+.3,45.62,.129,.156,ivory);
   lot.line(u+.3,45.67,u+.5,45.12,.127,.156,ivory);
   for(let k=0;k<13;k++){
    let p=.95+k*.353,r=p+.36;
    lot.line(u-.16+.52*cos(p),45.38+.52*sin(p),u-.16+.52*cos(r),45.38+.52*sin(r),.106,.157,ivory)
   }
  }
  for(let j=0;j<9;j++)lot.line(i-.53,43.11+j*.61,i+.53,43.54+j*.61,.122,.133,ivory);
  lot.box(i,1.08,48.91,.092,2.17,.089,metal);lot.box(i,1.99,48.91,1.07,1.04,.142,0x15658b);
  lot.sign(i,2,48.82,1.04,1.01,'P',0x15658b,ivory,true)
 }
 sites15.walkway(g);

 for(let j=0;j<2;j++)parkingRow(g,-242+j*17,3689,a-pi/2,18,.25);
 board(g,-178.5,3464,a+pi,8,7,'フレスポ 帯広稲田',0x267849);
 board(g,38,3522,a-pi/2,7,8,'Frespo  P',0x29795b);
 board(g,-83,3419,a,8,8,'フレスポ  稲田',0x328256);
 board(g,-174,3570,a-pi/2,3,5.5,'UNIQLO',0xd61c27);
}
function hakurindaiApproach13(g,F){
 // Approach apron, joints and guard rails stop at the crossing.
 for(let s of [-1,1]){
  let left=s<0?-51:-7.96,right=s<0?-16.33:49;
  g.line(...F.point(left,-4.97),...F.point(right,-4.97),4.18,.205,0xbcb9ab,12);
  let n=Math.ceil((right-left)/1.14),w=(right-left)/n;
  for(let j=0;j<n;j++)F.box(left+(j+.5)*w,.177,-7.033,w-.012,.18,.211,0x9d9e97,11);
  for(let j=left+.5;j<right-3.24;j+=7.8){
   if(abs(j+4)<6)continue;
   for(let k of [0,3.2])F.box(j+k,.64,-6.82,.085,.92,.088,0x656966);
   for(let k of [.53,1.09])F.box(j+1.6,k,-6.82,3.23,.071,.076,0x666c6c)
  }
  let x=s===1?2:-20;
  for(let z of [-4.4,-5.01,-5.62])F.box(x,.46,z,2.49,.078,.52,0x845939);
  for(let k of [-.94,.94])F.box(x+k,.336,-5,.118,.273,1.72,0x4f5656);
  for(let i=0;i<3;i++)F.box(x,.643+i*.151,-4.37,2.51,.119,.092,0x765440);
  for(let k of [-.94,.94])F.box(x+k,.764,-4.32,.11,.751,.092,0x484a47)
 }
 // Separate aggregate from road asphalt, tactile warning bars and a curb cut.
 for(let j=-55;j<53;j+=6){
  g.line(...F.point(j,-10.03),...F.point(j+6,-10.03),5.71,.152,0x777b7b,0);
  if(j<-16||j>1)F.line(j,-12.37,j+5.82,-12.37,.091,.166,0xefe9dd)
 }
 for(let j=-10.7;j<-3.4;j+=.91)F.line(j,-12.82,j,-7.32,.424,.181,ivory);
 for(let j=-12;j<-9;j+=.275)F.box(j,.29,-6.78,.249,.043,.454,0xdba42f);
 for(let j of [-16.5,5,17]){
  for(let k of [-1,1]){
   let x=j+k*1.19;
   F.box(x,6.56,-2.21,.09,2.11,.11,0x666f73);
   F.box(x,5.62,-2.27,.124,.273,.131,0x7b8182)
  }
  F.box(j,5.62,-2.31,2.39,.083,.104,0x647278);
  F.box(j,5.53,-2.27,1.97,.093,.13,0xf7edcd)
 }
 for(let j=-18;j<=18;j+=3.17){
  F.box(j,11.15,-2.516,.067,1.23,.079,0x586268);
  F.box(j,11.55,-2.515,3.16,.037,.095,0xc9c7bf)
 }
 for(let i of [-35,-18.42,23,41]){
  let p=F.point(i,-14.2);
  g.pole(...p,.1,6.34,.077,0x515e68);
  F.box(i,6.38,-13.44,.094,.09,1.71,0x5a6365);
  F.box(i,6.34,-12.69,.439,.153,.764,0x535c61);
  F.box(i,6.245,-12.69,.404,.054,.733,0xf3f0d7)
 }
 for(let u of [-46,-29,-22,18,27,36,47]){
  hedge12(g,F,u,-14,4.63,1.18)
 }
}
function kashi(g){
 for(let m of malls.slice(15,20))mall(g,m);
 const a=-.097,F=local(g,-2899,-986,a);
 // The track has its own civil engineering mesh. The adjacent platform is built separately.
 F.box(0,12.87,3.02,45,.46,11.1,0x858e95);
 for(let s of [-1,1]){
  let v=3.02+s*5.36;
  F.box(0,9.47,v,45,2.24,.22,0xd0d4d6,10);
  if(s<0){
   F.box(0,7.94,v,45,.91,.28,0xafb1b3,11);
   F.box(0,7.59,v+1.12,45,.46,2.46,0x888b89,11);
   for(let i=-21;i<22;i+=6.11)F.box(i,7.33,v+1.09,.36,.49,2.52,0x777d78)
  }
  F.box(0,11.16,v,45,1.17,.26,0xbac2c4,7);
  F.box(0,12.37,v,45,1.15,.21,0xe4e6e6);
  for(let j=-22;j<=22;j+=3.14)F.box(j,10.55,v,.17,4.52,.33,metal);
  for(let j=0;j<6;j++)F.box(0,8.62+j*.32,v,45,.046,.28,0x9fa5a9);
  F.sign(0,9.76,v+s*.205,12.9,1.76,'JR   柏 林 台 駅',0xeef0ed,0x006536,s<0);
  F.sign(0,8.56,v+s*.205,10,.64,'HAKURINDAI STATION',0xeff1ed,0x32423e,s<0)
 }
 sites15.kashi(g,F);
 hakurindaiDetails(g,F);parkingRow(g,-2801,-1025,1.48,6,.41);
 hakurindaiApproach13(g,F);
 F.box(-9,.14,-3.2,41,.26,5,0xb6b5b2);
 for(let j=-56;j<56;j+=7){
  g.line(...F.point(j,-9.61),...F.point(j+7,-9.61),17.9,.083,0xb5b4ae,11);
  g.line(...F.point(j,-20.4),...F.point(j+7,-20.4),5.3,.089,0xa4ad82)
 }
 for(let j=-53;j<56;j+=12)if(abs(j)>15.5){
   F.box(j,.3,-14.2,9,.46,2.4,0x94958f);F.box(j,.64,-14.2,8.97,.41,2.37,0x516a38);
   for(let v of [-14.98,-14.18,-13.4])hedge12(g,F,j,v,8.6,1.19)
 }
 for(let j=-10.7;j<-3.4;j+=.91)F.line(j,-16.8,j,-12.9,.43,.137,ivory);
 for(let i=0;i<3;i++)g.car(-3040+i*8,-1014.3-i*.74,-pi/2-.09);
 g.car(-2890,-1027.7,-pi/2-.09);g.car(-2938,-1023.6,-pi/2-.09);
 F.box(9,2.55,-2.12,12,.24,3.66,0x658086,14);
 for(let j=3.6;j<15;j+=3.54)F.box(j,1.32,-.82,.12,2.61,.13,metal);
 const lot=local(g,-3073,-1000,a);
 commercialYard12(g,lot,-18,-40,143,43);
 commercialYard12(g,lot,26,-68,61,26);
 commercialYard12(g,lot,47,89,40,94);
 for(let [x,v,n] of [[-81,-40,12],[-41.5,-40,23],[.2,-59,19],[.2,-91,17]]){
   for(let s of [-1,1])parkingRow(g,...lot.point(x+(s<0?2.61*n:0),v),a+(s<0?pi:0),n,.53)
 }
 for(let [x,v] of [[-45,-53],[-3.8,-63],[28.5,-74.5],[9,-49.4],[37,97]]){
   let F=local(g,...lot.point(x,v),a+(x===9?pi*.5:0));yardCross12(F,0,0,true,9)
 }
 for(let [x,v] of kashiLighting12)lotLamp12(g,lot,x,v,a);
 for(let t of [-45,22,54])yardArrow12(lot,t,-44,-1);
 // The K's lot opens off the east access road, not directly onto National Route 38.
 for(let s of [-1,1])parkingRow(g,...lot.point(45.1,s>0?62:116.81),a+s*pi*.5,21,.43);
 for(let j=0;j<5;j++)lot.box(51+j*4.7,.41,42.7,4.53,.65,.36,0xbab9b1,11);
 board(g,-3033,-1024.8,-.09,5,8,'ぴあざ フクハラ',0x008b56);
 for(let j=0;j<6;j++){let [x,z]=F.point(31+j*5,-11);tree(g,x,z,4+rnd()*2)}
}
function hokuei(g){
 for(let m of malls.slice(20))mall(g,m);
 cornerGarden13(g);
 parkDetails(g);streets(g,1);additionalLots(g);
 let sand=0xd2b785,green=0x366952;
 function play(x,z,s){
  let T=local(g,x,z,-.096);g.disc(x,z,.061,s*5.9,sand,22);
  for(let j of [-1,1])for(let k of [-1,1])T.box(j*s,.97,k*s,.145,2,.145,0x972f24);
  T.box(0,2,0,2.7*s,.21,2.8*s,0xeab33b);
  for(let i=0;i<13;i++)T.box(.18*i,1.8-.135*i,s*1.3,.25,.18,1.16,0xd56e36);
  for(let j of [-1,1])T.box(j*1.4,1.29,-4,.12,2.58,.16,0x20848a);
  T.box(0,2.58,-4,2.9,.15,.16,0x27949b);
  for(let i of [-.6,.6]){T.box(i,.53,-4,.66,.1,.36,0xf4b62a);for(let j of [-.29,.29])T.box(i+j,1.55,-4,.04,2.1,.035,metal)}
 }
 play(2982,278,1);play(2815,466,.86);
 for(let [x,z] of [[2809,479]]){
  g.box(x,2.9,z,5.5,.37,5.46,-.095,green);for(let u of [-1,1])for(let v of [-1,1])g.pole(x+2*u,z+2*v,.1,2.8,.14,0x775743);
  g.box(x,.51,z,3.2,.36,.58,-.096,0x905e3b)
 }
 for(let [x,z,t] of [[3012,343,'札内西公園'],[2818,486,'北栄せせらぎ公園'],[2951,341,'札内さかえ保育所']]){
  let T=local(g,x,z,-.096);for(let j of [-1,1])T.box(j*1.69,.88,0,.16,1.79,.22,coal);
  T.box(0,1.54,0,3.82,1.11,.3,green);T.sign(0,1.54,.165,3.77,1.06,t,green)
 }
 for(let [x,z] of [[2973,356],[3013,353],[3052,349],[3093,345],[3080,223],[2997,231]]){
  let F=local(g,x,z,-.096);for(let j=-2;j<=2;j++)F.line(3.7,j*.92,6.25,j*.92,.38,.116,ivory);
  F.box(-4.1,1.5,3.64,.1,3,.11,metal);F.box(-4.1,2.38,3.64,.68,.6,.12,0xa73128);F.sign(-4.1,2.38,3.72,.67,.59,'止まれ',0xb5362c)
 }
 let utilities=local(g,3025,351.6,-.096);
 let anchors=[-63,-33,-5,29,54];
 for(let [k,u] of anchors.entries()){
  let [x,z]=utilities.point(u,5);g.pole(x,z,0,7.9,.127,0x777671,9);
  utilities.box(u,7.24,5,.12,.13,1.83,coal);
  utilities.box(u,5.16,5,.25,.096,.4,metal);
  if(k%2===1){
   let point=utilities.point(u,4.57);
   g.pole(...point,5.78,.88,.269,0x8c989b,10);g.disc(...point,6.66,.311,0x7b8b8e);
   for(let t=0;t<3;t++)utilities.box(u,1.18+t*.185,4.863,.18,.116,.035,t%2?coal:0xe0ab4f)
  }
  for(let j of [-.73,0,.73]){
   utilities.box(u,7.41,5+j,.124,.25,.124,0xe4e4d8);
   if(!k)continue;
   let w=anchors[k-1],pt=(s,y)=>{let [X,Z]=utilities.point(mix(w,u,s),5+j);
    return [X,y-.39*4*s*(1-s),Z]};
   for(let i=0;i<9;i++)g.face([pt(i/9,7.43),pt((i+1)/9,7.43),pt((i+1)/9,7.466),pt(i/9,7.466)],0x262b30)
  }
 }
 satMall15(g);
 board(g,3441,89,pi+.59,6,7,'札内ショッピングモール',0x2c7665);
}
function stationExtra(g){
 let a=.555;
 let T=local(g,162,215.85,a);
 for(let j=-3;j<3;j++){
  let u=j*20;
  T.box(u,10.15,14.1,19.55,3.18,2.81,0xb9babd);
  T.box(u,10.67,14.1,19.61,1.16,2.86,0xcedae4,7);
  T.box(u,9.67,14.1,19.62,.39,2.89,0x246c9d);
  T.box(u,12.05,14.1,17.54,.46,2.09,0x959da3);
  for(let t of [-7.2,7.2])T.box(t+u,10.28,14.1,1.35,2.7,2.94,0xd4dadd,6)
 }
 for(let j of [-1,1])for(let k=0;k<10;k++){
  let z=80-k*32,x=203.5+(z-80)*.097+j*8.48;
  if(overRoad(x,z,.84))continue;
  let F=local(g,x,z,-.087);F.box(0,3.2,0,.13,6.4,.13,coal);F.box(0,6,0,1.7,.13,.17,coal);
  F.box(0,4.32,0,1.03,2.17,.164,0x24454c);
  F.box(0,.35,0,.245,.64,.245,coal);
  for(let s of [-1,1]){
   F.box(s*.4,5.668,0,.034,.596,.033,metal);
   F.box(0,4.32+s*1.089,0,1.13,.041,.211,metal);
   F.sign(0,4.32,s*.09,1.024,2.149,k%2?'@street14A':'@street14B',0x006252,ivory,s<0)
  }
 }
}
// Original two-sided wayfinding pennants. Decorative interpretation only.
function streetArt14(p,blue){
 p.save();p.scale(2,.25);
 const tint=blue?'#154768':'#16554e';
 const gradient=p.createLinearGradient(0,0,256,512);
 gradient.addColorStop(0,tint);gradient.addColorStop(1,blue?'#3e7f9a':'#3c7e60');
 p.fillStyle=gradient;p.fillRect(0,0,256,512);
 p.fillStyle='#ffcd7c';p.beginPath();p.arc(185,387,40,0,tau);p.fill();
 for(let i=0;i<3;i++){
  p.fillStyle=[blue?'#bde1ee':'#b3d2c4',blue?'#7ba3b9':'#83b0a0',tint][i];
  p.beginPath();p.moveTo(0,512);
  for(let x=0;x<=256;x+=4)p.lineTo(x,414+i*25+sin(x*.039+i*3)*20+cos(x*.147)*5);
  p.lineTo(256,512);p.fill()
 }
 p.fillStyle='#fcf7ea';p.textAlign='center';p.textBaseline='middle';
 p.font='bold 116px "Yu Gothic",sans-serif';p.fillText('帯',128,120);p.fillText('広',128,245);
 p.font='bold 32px Arial';p.fillText('O B I H I R O',128,337);
 for(let y of [14,497])p.fillRect(16,y,224,3);
 p.restore()
}
function setSpecial(){
 initShops();
 staticAreas.push({x:-6066,z:-427,r:1250,fn:westStation},{x:4507,z:757,r:1250,fn:satsunaiStation});
 staticAreas.push({x:180,z:182,r:1430,fn:g=>{obihiro(g);stationExtra(g)}},{x:-2900,z:-986,r:1420,fn:kashi},{x:3025,z:288,r:1470,fn:hokuei},{x:-93,z:3500,r:1360,fn:frespo},{x:1350,z:20800,r:2600,fn:airport})
}

// Local metres. Two post-survey stores replaced part of earlier parking aisles.
// Keep the OSM records, only trim the intersecting lengths of those specific service ways.
const retiredAisles12=new Map();
for(const id of [549416919,549416921])retiredAisles12.set(id,[9,3540,40,28,1.475]);
for(const id of [547099251,547099252,547099253,547099256,547099257,547099258,547099259])retiredAisles12.set(id,malls[18].filter((_,i)=>i!==4).slice(0,5));
function cutAisle12(a,b,r){
 const rect=retiredAisles12.get(r[0]);
 if(!rect||r[1]!==1||r[5]||r[6]||OSM.tour.ways.includes(r[0]))return null;
 const [x,z,w,d,A]=rect;
 const project=([X,Z])=>[(X-x)*cos(A)+(Z-z)*sin(A),(Z-z)*cos(A)-(X-x)*sin(A)];
 let p=project(a),q=project(b),lo=0,hi=1;
 for(let k=0;k<2;k++){
   let radius=[w,d][k]/2+r[2]/2+.55,slope=q[k]-p[k];
   if(abs(slope)<1e-7){if(abs(p[k])>radius)return null;continue}
   let l=(-radius-p[k])/slope,u=(radius-p[k])/slope;
   lo=max(lo,min(l,u));hi=min(hi,max(l,u))
 }
 if(hi-lo<1e-5)return null;
 let point=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 // Eliminate tiny paint stubs and allow a 6 m apron for the new entrances.
 return [[a,point(lo)],[point(hi),b]].filter(([l,u])=>dst(l,u)>3.4)
}
function clipStoreRoad12(g,a,b,r,lod){
 let visible=cutAisle12(a,b,r);if(!visible)return false;
 for(let [l,u] of visible)road(g,l,u,r,lod);
 return true
}
function districtStops12(){
 return [
  ['柏林台・西18条の商業地','NISHI 18 · PIAZZA',[-3028,60,-1013,-3104,2,-1072],[-3120,1.72,-1025,-3104,3.2,-1065]],
  ['柏林台・ケーズデンキ','K’S DENKI',[-2981,55,-956,-3057,1,-910],[-3015,1.73,-936.5,-3034,4,-905]],
  ['稲田・レジャーフィールド館','LEISURE FIELD',[-49,45,3503,9,2,3540],[-22,1.72,3516.5,-5,3.93,3538]],
  ['稲田・受渡しレーン','INADA · DRIVE THRU',[197,27,3018,174,2,3046],[154.3,1.64,3039.2,174,2,3040]]
 ]
}
