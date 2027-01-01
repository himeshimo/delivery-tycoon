// Footprints remain in GSI.b. Sparse observed uses have priority over district inference.
function inferUse(x,z,area,L,code,idx){
 let observed=USE[idx]?.[0];
 if(code>=3111||area<18)return 'aux';
 if(observed)return observed;
 if(idx===60188)return 'store'; // Kitamura, see shops19.
 if(area<37)return 'aux';
 if(z>5500&&area>138||x< -3320&&z< -420&&area>202||x< -4000&&z<80&&area>460)return 'shed';
 if(hypot(x-217,z+82)<558)return area<110?'food':'office';
 if(area>2200)return 'store';
 if(area>530&&L>54&&area/L<19)return 'apt';
 if(area>550)return code===3102?'office':'store';
 if(area>199&&L>17)return 'apt';
 return 'home'
}
// Set a level floor no more than 0.14 m below the highest sampled point.
// Wall skirts reach below the lowest point along the outline.
function plinth(x,z,q){
 let mid=ground(x,z),high=mid,low=mid;
 for(let k=0;k<q.length;k++){
  let [a,b]=q[k],[u,v]=q[(k+1)%q.length],n=max(1,Math.ceil(hypot(u-a,v-b)/4));
  for(let i=0;i<n;i++){
   let h=ground(mix(a,u,i/n),mix(b,v,i/n));high=max(h,high);low=min(h,low)
  }
 }
 return [max(mid,high-.14),low,high]
}
// Dedicated shops keep the upper shell. Defer the street-facing entrance
// geometry to the shop builder instead of putting two doors in the same bay.
const customFront19=new Set([74641,74713,60188,31434]);
function building(g,x,z,w,d,code,f,idx,lod){
 const shopHouse=idx===98065||idx===110466;
 if(idx===98202||idx===52670)return; // dedicated gazebo and covered pedestrian link
 if(lod===2&&(w*d<145||code>=3111)||lod===1&&w*d<25)return;
 let q=unpack(f),N=q.length,area=0,L=0,A,B;
 if(N<3)return;
 for(let j=0;j<N;j++){
  let a=q[j],b=q[(j+1)%N],l=dst(a,b);
  if(l>L){L=l;A=a;B=b}
  area+=a[0]*b[1]-b[0]*a[1]
 }
 if(!L)return;
 let dir=Math.sign(area);area=abs(area)*.5;
 let angle=atan2(B[1]-A[1],B[0]-A[0]),hok=x>2500&&x<3360&&z>50&&z<673;
 let use=inferUse(x,z,area,L,code,idx),hotel=area>130&&hotels.find(a=>hypot(x-a[0],z-a[1])<min(17,.34*max(w,d)));
 if(idx===74516)hotel=hotels.find(m=>m[3]==='北洋銀行');
 if(hotel)use='office';
 let garage=use==='aux',home=use==='home',apt=use==='apt',shop=['food','cvs','fast','drive','store','mall'].includes(use),other=['public','edu','med'].includes(use);
 let floors=USE[idx]?.[1]||hotel?.[2]||({aux:1,shed:1,home:area>83||rnd()>.29?2:1,apt:area>420?4:area>270?3:2,med:area>750?5:2,edu:area>520?3:2,public:2,office:area>445?5+floor(rnd()*3):2+floor(rnd()*3),store:area>2700?2:1,mall:2})[use]||1;
 let h=USE[idx]?.[2]||(garage?2.65:use==='shed'?area>900?9.8:6.4:shop?floors*4.58+(area>320?1.87:.22):floors*(home?3.01:3.33)+.48);
 // Two-storey replacement at the Shirakaba McDonald’s. Height is estimated.
 if(idx===31434){floors=2;h=8.58}
 let c=home?pick(walls):apt?pick([0xb9a290,0xe1d9ce,0xc6b8a9,0xb8917a]):pick([0xf0ece4,0xdadbd7,0xc4c6be,0xcbd5d8]),roof=home?pick(roofs):pick([0x8c9395,0xa1a9ac,0x858782,0x9ca6a9]);
 let tex=garage||use==='shed'||shop?-1:home?pick([9,3,3,4]):apt?5:other?4:pick([6,4,7,4]);
 if(hok&&abs(x-3023.7)<2&&abs(z-339.1)<2){h=2.85;c=0xcac9af;roof=0x447868;tex=-1;garage=true}
 if(hok&&area>255&&x>2900&&x<2990&&z<347){h=5.1;c=0xe4caa1;roof=0x5c828b;tex=4}
 let [H,lo,hi]=plinth(x,z,q),F=local(g,(A[0]+B[0])*.5,(A[1]+B[1])*.5,angle+(dir>0?pi:0));
 let hero=hok&&!lod&&home&&L>4.15,front=hero?frontage12(q,dir):null;
 let downtown14=!lod&&!hotel&&idx>=0&&(shop||use==='office')&&hypot(x-217,z+82)<510;
 let street14=downtown14?frontage12(q,dir):null;
 if(front)front.F=local(g,front.u,front.v,front.a);
 if(hero&&idx%6===2)c=0x63737b;
 const custom15=hok&&!garage&&home&&idx>=0&&area>40;
 if(custom15)roof=sites15.style(idx)[0];
 if(hotel){c=idx===74510?0xb17e62:idx===74454?0xf2eee3:c;tex=idx===74510?13:-1}
 const rigid=()=>H;
 if(lod===2){g.offset=rigid;g.box(x,(h+lo-H-.29)/2,z,L,h+H-lo+.29,area/L,angle,c);g.offset=null;return}
 if(!lod&&!garage){
  let u=min(1.55,1+5/max(w,d)),pad=q.map(([a,b])=>[x+u*(a-x),z+u*(b-z)]);
  g.poly(pad,.017,home?pick([0x99ac83,0x90a67c,0xbbb99e,0x9cab85,0xadae9b]):apt?0xb5af9f:0xb3b2ae)
 }
 g.offset=rigid;
 let base=garage&&code>=3111?2.29:0;
 for(let j=0;j<N;j++){
  let [p,v]=q[j],[P,V]=q[(j+1)%N],l=hypot(p-P,v-V),a=atan2(V-v,P-p);
  let foot=base||-.16,foot2=foot;
  if(!base&&lo<H-.054)g.face([[p,lo-H-.35,v],[P,lo-H-.35,V],[P,foot2,V],[p,foot,v]],0x918c82);
  // Keep the surveyed polygon, and use the longest side for the sunny facade.
  // The building key, not chunk generation order, selects the wall family.
  let walls14=Facade14,wide=l>=L*.72,unit=home?3.85:apt?4.21:3.21;
  let face14=l>2.15?tex:-1;
  if(hero)face14=idx%5===1?13:1;
  else if(l>2.15&&!garage&&idx>=0){
   if(hotel){
    unit=idx===74454?2.87:3.23;
    face14=l<3.4?tex:idx===74516?walls14.frame:walls14.guest;
   }else if(home)face14=wide?walls14.house:walls14.houseSide;
   else if(apt)face14=!wide?walls14.gable:l===L?[walls14.apartment,walls14.rail,walls14.screen][idx%3]:walls14.gallery;
   else if(use==='shed')face14=l>6?walls14.shed:1;
   else if(use==='office')face14=l<5?walls14.gable:[walls14.frame,walls14.office,walls14.slit,walls14.glass,walls14.ribbon,walls14.band][idx%6];
   else if(other)face14=use==='edu'?walls14.ribbon:walls14.band;
  }
  // The upper and lower storeys share the same footprint edge and plinth.
  // Keep Hokuei's custom window and door geometry. Preserve the carport void.
  let groundCell=-1;
  if(!lod&&idx>=0&&!hero&&!base&&l>=2.65&&h>=2.32){
   if(garage&&A===q[j]&&L<8.9)groundCell=Front16.shedShutter;
   else if(home&&l!==L)groundCell=wide?Front16.houseYard:Front16.houseBack;
   else if(apt)groundCell=wide?Front16.apartmentYard:l<6?Front16.apartmentBack:Front16.officeHall;
   else if(use==='shed'&&l!==L)groundCell=wide||l>6?Front16.shedBack:Front16.shedDoor;
   else if(use==='office'&&!hotel&&l<=4)groundCell=Front16.officeBack;
  }
  let units=max(1,round(l/unit));
  if(hero&&!shopHouse&&floors===2&&idx%4!==1&&idx%7!==1){
   // Vary the cladding at the storey seam. Real window bays stay proud of both finishes.
   const sill=h*.5;
   g.face([[p,foot,v],[P,foot2,V],[P,sill,V],[p,sill,v]],homes19.lower(idx),idx%3===1?13:14,l/.202,1);
   g.face([[p,sill,v],[P,sill,V],[P,h,V],[p,h,v]],c,face14,units,1);
  }else if(groundCell>=0){
   let sill=use==='shed'?min(4.4,h):h/floors;
   g.face([[p,foot,v],[P,foot2,V],[P,sill,V],[p,sill,v]],(home||apt)&&floors>=2&&idx%4===1?homes19.lower(idx):c,groundCell,garage?max(1,round(l/4.8)):units,1);
   if(h>sill)g.face([[p,sill,v],[P,sill,V],[P,h,V],[p,h,v]],c,face14,units,max(1,floors-1))
  }else g.face([[p,foot,v],[P,foot2,V],[P,h,V],[p,h,v]],c,face14,units,floors);
  if(base>0&&lod){g.box(p,(base+ground(p,v)-H)/2,v,.12,base+H-ground(p,v),.12,angle,metal);continue}
  if(lod)continue;
  if(base>0){g.box(p,(base+ground(p,v)-H)/2,v,.12,base+H-ground(p,v),.12,angle,metal);continue}
  if(garage&&groundCell===Front16.shedShutter&&h>2.3&&l>2.8&&!overRoad(...F.point(0,.42),.25))homes19.garage(F,L,h,roof);
  if(garage||l<1.45)continue;
  let U=local(g,(p+P)/2,(v+V)/2,a+(dir>0?pi:0));
  U.box(0,h-.105,0,l+.13,.24,.25,roof);
  if(hero&&l>2.9)windowBay12(g,U,l,h,floors,idx,j===front?.j,roof,c);
  if(hotel&&l>3.2)civic12(g,U,l,h,floors,idx);
  if(l>6&&(hotel||use==='office'||other||shop)&&h>3.26){
   let stop=l*.474,height=hotel?3.43:3.18;
   let [i,k]=U.point(-stop,.114),[I,K]=U.point(stop,.114);
   const main=street14?j===street14.j:l===L;
   // Nambu ground-floor fronts only on inferred narrow shops. No added names.
   let lobby=walls14.lobby;
   if(!hotel&&use==='office')lobby=(idx+j)%3?Front16.officeHall:walls14.lobby;
   if(shop&&main&&l<17&&idx>=0)lobby=[Front16.shopRed,Front16.shopYellow,Front16.shopWhite][idx%3];
   if(downtown14&&!main&&l>9){
    // A single service bay and a run of windows. Keep any entrance on
    // an existing frontage and avoid repeated doors across long walls.
    const end=stop-min(l*.31,3.58),[C,D]=U.point(end,.114);
    g.face([[i,.12,k],[C,.12,D],[C,height,D],[i,height,k]],0xe6e1da,lobby,max(2,round((stop+end)/3.45)),1);
    const service=shop?Front16.shutter:idx%3?Front16.officeDoor:Front16.officeBack;
    g.face([[C,.12,D],[I,.12,K],[I,height,K],[C,height,D]],0xe6e1da,service);
   }else g.face([[i,.12,k],[I,.12,K],[I,height,K],[i,height,k]],0xe6e1da,lobby,max(2,round(l/3.52)),1);
   U.box(0,.164,.076,l*.961,.26,.172,0x605e58);
   if(main&&!customFront19.has(idx)&&l>6.1&&!overRoad(...U.point(0,1.12),.31)){
    let bronze=hotel?0x6e5b4b:[0x575f62,0x6d5b51,0x87755f,0x918c83,0x49534f][abs(idx)%5];
    U.box(0,1.48,.249,3.22,2.95,.31,bronze,10);
    for(let side of [-1,1]){
     U.box(side*.738,1.365,.405,1.37,2.39,.09,0x283a40,15);
     U.box(side*.137,1.21,.539,.047,.686,.095,0xd7cdbc);
     U.box(side*1.6,1.48,.595,.18,2.88,.87,bronze,10);
     U.box(side*.738,.4,.46,1.37,.055,.05,0xbcb9b0)
    }
    U.box(0,2.819,.409,2.86,.31,.095,0x465358,15);
    U.box(0,3.065,.69,4.05,.155,1.56,bronze,10);
    U.box(0,2.978,1.26,3.81,.034,.075,0xfcf0d8)
    if(street14)shopFront14(g,U,a+(dir>0?pi:0),l,h,floors,idx,H,street14.margin)
   }
  }
  if(l>6&&home&&!shopHouse&&idx%3!==0&&j!==front?.j&&l===L&&!overRoad(...U.point(l*.5-.91,.45),.28))condenser13(U,l);
  if(l>4&&home)U.box(0,.27,0,l,.55,.12,0x95918b);
  if(l>4&&!hotel&&(use==='office'||shop||other)){
   if(l<=6||h<=3.26)U.box(0,1.67,.065,l*.94,3.03,.2,0xe8edf0,shop?8:6);
   if(shop||use==='office'&&z<110&&z> -490){
    let co=({food:0x794836,cvs:0x29807d,fast:0x9a3c29,drive:0xa44429,store:0x396475,mall:0x816444})[use]||[0x245e6f,0x3e525b,0x934b3b,0x274d3c,0x394364,0x816544][abs(round(x+z))%6];
    U.box(0,3.44,.25,l*.98,.71,.77,downtown14&&idx%3===0?0x887564:co);
    if(l>7&&use==='food')for(let u=-l*.4;u<l*.41;u+=1.4)U.box(u,3.06,.54,.6,.11,.99,ivory)
   }
   if(use==='edu')for(let k=1;k<floors;k++)U.box(0,k*3.42+.36,.1,l,.56,.25,0xb18364)
  }
 }
 const cap15=custom15&&(homes19.gable(g,q,h,angle,c,roof,idx,lod)||sites15.shed(g,q,h,angle,c,idx,lod));
 if(!cap15)g.poly(q,h,roof);
 let pitched=!cap15&&home&&N<=6&&area>40&&L>6&&abs(area/L-hypot(x-(A[0]+B[0])/2,z-(A[1]+B[1])/2)*2)<1.8&&rnd()<.62;
 if(pitched){
  let half=area/L*.5,mid=local(g,x,z,angle),ht=1.08+half*.19,skew=pick([0,0,-.47,.38]);
  let at=(a,b,H)=>{let [u,v]=mid.point(a,b);return [u,H,v]};
  for(let m of [-1,1]){
   let R=L/2+.29;
   g.face([at(-R,half*skew,h+ht),at(R,half*skew,h+ht),at(R,(half+.3)*m,h),at(-R,(half+.3)*m,h)],roof,14,(R*2)/.412,1);
   g.face([at(m*L/2,half*skew,h+ht),at(m*L/2,half,h),at(m*L/2,-half,h)],c);
   if(!lod)mid.box(0,h-.08,m*(half+.26),L+.6,.22,.19,roof)
  }
 }
 if(!lod){
  if(!garage&&!pitched&&!cap15){
   g.box(x,h+.48,z,min(w*.25,home?1.05:5),.97,min(d*.3,home?.89:3.2),angle,home?0x74716b:0xa39c90);
   if(!home&&area>155)for(let k=-1;k<=1;k++)g.box(x+k*2.3,h+.63,z+3.1,1.9,1.26,1.45,angle,0xc6cbca)
  }
  if(hotel&&idx!==74516){
   for(let f of [0,pi]){let t=local(g,x,z,angle+f);t.box(0,h+1.82,0,14,3.62,2,0xedebdb);t.sign(0,h+1.87,1.02,13.9,3.5,hotel[3],0x24556e)}
  }
  if(front&&!shopHouse)threshold12(g,front.F,front.len,idx,front.margin,roof,H);
  if(!front&&home&&!shopHouse&&L>5){
   let edge=L*.21;
   F.box(-edge,1.38,.24,1.82,2.76,.76,pick([0x5e4b40,0x374450,0x906c55]));
   F.box(-edge,1.44,.633,.47,1.8,.036,glass);F.box(.48-edge,1.2,.66,.065,.66,.06,ivory);
   F.box(-edge,2.9,.51,2.27,.21,1.42,roof);
   let rise=clamp(H-ground(...F.point(-edge,1.1)),0,4);
   F.box(-edge,.17-rise/2,.8,2.3,.43+rise,.94,0xb4b2aa);
   if(rise>.18)for(let i=0;i<min(7,Math.ceil(rise/.18));i++)F.box(-edge,.09-.165*i-rise/2,1.37+i*.235,2.3,.37+rise,.251,0xaaa9a2);
   if(rnd()<.42||hok){
    F.box(edge,1.23,.68,1.43,1.24,.69,ivory);
    for(let off of [-.53,.53])F.box(edge+off,.46,.68,.09,1.2,.21,coal);
    F.box(edge+.42,1.94,.68,.13,.21,.13,coal)
   }
   if(floors===2&&rnd()<.52){
    F.box(.16*L,3.47,.57,L*.44,.22,1.17,0x767c80);
    for(let h of [3.93,4.37])F.box(.16*L,h,1.11,L*.44,.08,.07,coal);
    for(let k=-1;k<=1;k++)F.box(.16*L+k*.21*L,3.95,1.11,.075,.87,.075,coal)
   }
  }
  if(apt&&L>8){
   F.box(-L*.28,h*.49,.6,2.81,h,1.41,0x969086,6);
   glassBay16(g,F,2.81,3.19,1.319,'apartmentDoor',-L*.28,-.05);
   F.box(-L*.28,2.63,1.2,3.42,.24,2.7,coal);
   for(let j=1;j<floors;j++)homes19.veranda(F,L*.105,L*.65,j*h/floors,idx)
  }
  if(use==='shed'){
   for(let u=-L*.35;u<L*.39;u+=6.4){
    glassBay16(g,F,4.62,4.69,.102,'shedShutter',u,-.19)
   }
   F.box(0,4.91,1.07,L,.22,2.16,coal)
  }
  if(other&&L>6){
   F.box(0,2.22,.53,5.8,4.3,1.2,ivory,6);F.box(0,3.9,1.68,7.2,.42,3.5,use==='med'?0x277d7f:0x685744);
   for(let dx of [-3,3])F.box(dx,1.94,2.73,.36,4,.35,ivory);
   if(use==='med')for(let j of [0,1])F.box(0,5.36,.28,j?.55:2.2,j?2.2:.55,.23,0x299c85);
   if(use==='edu')F.box(0,h+.8,0,4.4,2.2,3,ivory,4)
  }
 }
 g.offset=null;
 if(!lod&&hok&&code>=3111&&area>13&&L>4.45&&area/L>2.3&&!overRoad(x,z,2.1))g.car(x,z,angle+pi/2);
 if(front&&!shopHouse)yard12(g,front.F,front.len,idx,front.margin);
 if(hero&&custom15&&!shopHouse)homes19.garden(g,q,front,idx);
 if(!front&&!lod&&home&&!shopHouse&&L>6&&(hok||rnd()<.36)){
  let [u,v]=F.point(0,2.15);
  if(!overRoad(u,v,.8)){
   F.line(-.22*L,.78,-.22*L,3.72,1.87,.043,0xb7b6ac);
   F.box(L*.23,.28,2.13,L*.44,.47,.34,0x94948a);
   if(hok||idx%5===2)hedge12(g,F,L*.23,2.13,L*.44,.97);
   else F.box(L*.23,.77,2.13,L*.44,.6,.41,0x507135);
   tree(g,...F.point(.05*L,1.72),2.6+rnd()*2.8)
  }
 }
}
