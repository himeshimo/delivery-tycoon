// Authorized Himeyama/nambu-simulator af340cc3, app/shops.js front(), awn().
// Tokachi's existing local metre frame; use glassBay16 for the lit interior.
const Shops19=(()=>{
 const registry=Object.create(null);
 // Kawasaki shop-faces.js signFaces() 26d6667. Each store owns a wall on one floor.
 const slot = (id,edge,y) => id+'/'+edge+'/'+(4*Math.floor(y/4))
 const owns = (id,edge,y,key) => registry[slot(id,edge,y)] === key
 const OPEN=2.98,DEEP=.84;
 function awn(b, x, w, name, tint = "#ffffff", out = 0.5) {
  const n = Math.max(1, Math.round(w / 1.9)), y = OPEN + 0.02, z = DEEP + 0.05;
  for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => x - w / 2 + (w * k) / n); b.quad([p, y - 0.34, z + out], [q, y - 0.34, z + out], [q, y, z], [p, y, z], tint, { cell: name, step: 0.7 }); b.quad([p, y - 0.46, z + out], [q, y - 0.46, z + out], [q, y - 0.34, z + out], [p, y - 0.34, z + out], tint, { cell: name, step: 9 }); b.quad([q, y - 0.345, z + out], [p, y - 0.345, z + out], [p, y - 0.005, z], [q, y - 0.005, z], "#8f8a84", { step: 9 }); }
}
 function gear(g,F){
  return {
   box(x,X,y,Y,z,Z,c){F.box((x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z,c)},
   quad(a,b,c,d,t,{cell}){
    const q=[a,b,c,d].map(([u,y,v])=>{const [x,z]=F.point(u,v);return [x,y,z]});
    g.face(q,cell==='yellow'?0xfac224:t);
   }
  }
 }
 function front(g,F,w,food,accent,wood){
  const b=gear(g,F),Z=DEEP-.08,look={frame:wood?'#4a2f22':'#404548',band:[[0,1,accent]]},inner=[.27-w/2,w/2-.27];
  F.box(0,1.5,.263,w,3,.54,wood?0x4a2f22:0x323938,wood?13:10);
  glassBay16(g,F,w-.32,2.62,.56,food?'dinerRoom':'storeRoom',0,.27);
  for(const s of [-1,1])F.box(s*(w/2-.105),1.53,.51,.26,3.02,.81,wood?0x693f2c:0xbebebc,wood?13:11);
    const wide = w > 6 ? 1.9 : 1.5, door = w > 9 ? -0.6 : w > 6 ? 0.5 : 0.35, frame = (x0, x1, y0, y1, z0 = Z - 0.05, z1 = Z + 0.02) => b.box(x0, x1, y0, y1, z0, z1, look.frame, { step: 1.3 });
  frame(inner[0], inner[1], OPEN - 0.09, OPEN); frame(inner[0], inner[1], 2.1, 2.17);
  const cuts = [];
  for (const [p, q] of [[inner[0], door - wide / 2], [door + wide / 2, inner[1]]]) { const n = Math.max(1, Math.round((q - p) / 1.5)); for (let i = 0; i <= n; i++) cuts.push(p + ((q - p) * i) / n); }
  for (const x of cuts) frame(x - 0.03, x + 0.03, 0.06, OPEN);
  F.box(door,1.16,.6,wide+.08,2.2,.064,coal);
  F.box(0,.23,.67,w,.34,.14,wood?0x684230:0x727b81,11);
  F.box(door,2.21,.8,wide+.15,.18,.16,metal);
  F.box(door,2.23,.894,.268,.076,.056,coal);
  for (const s of [-1, 1]) { // 引き戸
    const [p, q] = s < 0 ? [door - wide / 2, door - 0.01] : [door + 0.01, door + wide / 2], z = Z - 0.12;
    for (const [x0, x1, y0, y1] of [[p, p + 0.045, 0.07, 2.1], [q - 0.045, q, 0.07, 2.1], [p, q, 0.07, 0.17], [p, q, 2.02, 2.1]]) b.box(x0, x1, y0, y1, z - 0.02, z + 0.02, look.frame === "#4a2f22" ? "#5a3b2a" : "#c9cdce", { step: 1.2 });
    F.sign((p+q)/2,1.09,z,q-p,1.98,food?"喫茶席":"店内席",coal);
    b.box(p + 0.05, q - 0.05, 1.12, 1.2, z + 0.022, z + 0.024, look.band[Math.min(1, look.band.length - 1)][2], { faces: "f", step: 9 });
  }
  F.box(door,.105,1.07,wide+.41,.16,.58,0x97928e,11);
  F.box(door,.2,1.07,wide,.036,.52,0x404641);
  for(let j=0;j<round(w/3);j++)F.box(w*((j+.5)/round(w/3)-.5),2.974,.99,.58,.042,.195,0xffefca);
  return b
 }
 function bay(g,F,t,w){
  const mc=t.tag==='マクドナルド',beef=t.tag==='すき家',cvs=t.kind==='コンビニ';
  if(!mc&&!beef&&!cvs)return false;
  const [bg]=palette(t),b=front(g,F,w,!cvs,bg,beef);
  if(mc){
   for(const s of [-1,1])awn(b,s*w*.225,w*.273,'yellow',undefined,.87);
   F.box(-w*.385,3.36,.56,2.37,6.72,1.17,0x3c3634,13);
   F.sign(-w*.385,5.03,1.169,2.15,2.15,'@arches19',0xb92328);
  }else if(beef){
   awn(b,0,w*.96,'awning','#c9362e',.82);
   for(const s of [-1,1])F.sign(s*w*.398,4.83,.85,1.62,.89,s<0?'牛丼':'カレー',0xfef1d1,0xa42e20)
  }else{
   awn(b,0,4.05,'awning','#edece3',.47);
   for(const s of [-1,1]){
    F.sign(2.35*s,1.52,.814,1.11,1.26,s<0?'食品売場':'商品案内',0x634a3e);
    for(let j=1;j<=3;j++)F.box(s*(w*.5-j*1.57),.48,1.56,.106,.97,.1,0x99a0a1);
   }
  }
  return true
 }
 function inset(g,F,t,w){
  if(![98,99,113,117,121,168,169].includes(t.j))return false;
  const mc=t.j===168,cam=t.j===169,cake=t.j===113,food=[117,121,168].includes(t.j),wood=t.j===121||t.j===117;
  const c=mc?0x332c2a:cam?0xc92321:cake?0xedead9:wood?0x54321b:t.j===98?0x3b5045:0x684e39;
  const b=front(g,F,w,food,c,wood);
  if(cake){rokkatei(F,w);return true}
  F.box(0,3.52,.56,w+.21,1.17,1.27,c,wood||mc?13:10);
  F.box(0,3.97,.65,w+.33,.13,1.54,0x525356);
  lightRail14(F,0,4.12,1.18,w);
  F.sign(0,3.51,1.216,min(w*.88,8.2),.91,t.tag,c,cake?0x334830:ivory);
  if(mc){
   // The old GSI footprint spans more than the modern two-floor dining area.
   // Set a separate curtain wall in the surveyed north frontage.
   F.box(0,6.31,-2.42,w+1.33,4.36,6.14,0x3c3f40,10);
   F.box(0,8.46,-2.42,w+1.64,.21,6.44,0xd5d4cd,10);
   F.box(0,6.22,.743,w-.36,2.98,.212,0xacbfc7,7);
   F.box(0,7.92,.871,w+.39,.485,.442,0x262929,10);
   for(let i=0;i<=14;i++)F.box((w-.36)*(i/14-.5),6.22,.895,.092,3.02,.17,0x343232);
   F.box(-w*.36,4.212,.93,3.53,8.426,1.39,0x422c28,13);
   F.sign(-w*.36,6.39,1.658,2.92,2.92,'@arches19',0xb12222);
   F.sign(-w*.36,3.18,1.658,3.32,.713,'DRIVE THRU',0x373130);
   F.sign(w*.346,3.52,1.22,3.89,.9,'McCafé',0x272422,0xe8d7af);
   for(let j=0;j<9;j++)F.box(-w*.36+(j-4)*.34,1.52,1.645,.107,2.52,.102,0x795345,13);
   for(let s of [-1,1])awn(b,s*w*.205,3.5,'yellow',undefined,1);
  }else if(wood){
   F.box(0,2.77,1.43,3.54,.08,.11,0x452919);
   for(let k=-2;k<=2;k++){
    const pan=t.j===121,fabric=pan?0xf0eadd:0x8a2b1f;
    F.box(k*.642,2.41,1.46,.617,.69,.05,fabric);
    F.sign(k*.642,2.44,1.497,.546,.5,[...t.tag].slice(-5)[k+2]||'・',fabric,pan?0x29211c:ivory)
   }
   if(t.j===121){
    F.box(.35,.135,1.84,2.34,.047,.86,0x426c46);
    F.box(-1.77,1.27,1.344,.891,2.26,.185,0x3e2c21,13);
    F.sign(-1.77,1.271,1.448,.787,2.12,'@dine14',0x452918);
    for(let k=-3;k<=3;k++)F.box(.35+k*.212,1.15,.82,.041,1.811,.038,0x795546);
   }
   for(let s of [-1,1])for(let j=0;j<5;j++)F.box(s*(w*.5-.14-j*.12),1.53,.96,.05,3.07,.11,0x7d5134);
  }else if(cam){
   F.box(0,4.9,.23,w+.34,1.82,.97,0xeee6d5,10);
   F.box(0,4.312,.736,w+.81,.42,.62,0xf8cb3f);
   for(let s of [-1,1]){
    F.box(s*(w*.5-.34),1.51,.662,.74,3.01,.95,0xf4dd55,10);
    F.sign(s*w*.29,1.24,.804,3.06,.68,s===1?'証明写真':'フォトブック',s===1?0xda3135:0x1c618e,ivory);
   }
   F.box(0,2.97,.97,w+.466,.129,1.38,0xebe8de);
   F.sign(0,4.99,.746,6.56,.643,'スマホプリント',0xefe8d8,0xa62a20);
  }else{
   awn(b,0,w*.96,'awning','#3d5448',.72);
   for(let s of [-1,1])F.box(s*(w*.5-.49),1.45,.971,.73,2.86,.46,0x966343,13);
  }
  return true
 }
 function rokkatei(F,w){
  const stone=0xdcd7c9,walnut=0x60432d;
  F.box(0,4.91,.61,w+.38,4.16,1.29,stone,11);
  for(let j=-1;j<=1;j++){
   let x=j*w*.328;
   F.box(x,5.5,1.27,2.01,1.84,.111,0x645a4e);
   F.box(x,5.5,1.335,1.87,1.69,.05,0x9aaab7,7);
  }
  F.box(0,3.482,1.26,w+.46,1.17,.27,0x999e99,10);
  F.box(.5,3.52,1.471,3.36,1.106,.22,walnut,13);
  F.sign(.5,3.57,1.607,3.19,.978,'六 花 亭',0x6b4a2d,0xf6ead3);
  for(let s of [-1,1]){
   F.box(s*(w*.5-.22),1.473,.817,.627,2.97,1.022,stone,11);
   F.box(s*.873+.5,1.42,.885,.23,2.81,.363,0x98251f);
  }
  F.box(.5,2.7,.87,1.82,.285,.358,0x98251f);
  F.box(-2.38,.14,1.74,2.96,.22,1.74,0xdddbd1,1);
  lightRail14(F,.5,4.15,1.62,3.36)
 }
 function init(){
  for(const [id,x,z,a,w,j,tag] of [[31434,-4262.35,248.95,pi-.083,19.3,168,'マクドナルド'],[60188,-370.75,2443.4,pi-.11,10.55,169,'カメラのキタムラ']]){
   const edge=0;
   registry[slot(id,edge,2)]=tag;
   staticAreas.push({x,z,r:650,fn:g=>{
    if(!owns(id,edge,2,tag))return;
    const F=local(g,x,z,a);
    inset(g,F,{j,tag},w);
    if(j===168){
     commercialYard12(g,F,0,6.45,w+3,12.31);
     for(const lane of [-9.62,4.37])parkingRow(g,...F.point(lane,2.06),a,2,.53);
     yardArrow12(F,1,9.23,-1);
     const service=local(g,...F.point(w*.5+.31,.445),a);
     service.box(0,1.48,0,1.24,2.74,.61,0x47474a,10);
     service.box(0,2.86,.12,1.52,.16,1.27,0x272623);
     service.sign(0,1.716,.34,1.09,1.88,'メニューボード',0x343434);
     for(let j of [-1,1])service.box(.739*j,.571,.57,.082,1.06,.082,0xebc947)
    }else parkingRow(g,...F.point(-w*.47,1.53),a,1,.41)
   }})
  }
 }
 function art(p,name){
  if(name==='@brick19'){
   p.save();p.fillStyle='#caab90';p.fillRect(0,0,512,128);
   const tint=['#894731','#974d37','#9d553c','#904e3b','#a35e41'];
   for(let j=0;j<25;j++)for(let i=0;i<10;i++){
    let x=i*62-(j%2)*31,y=j*5.39;
    p.fillStyle=tint[(i*j+3*i+2*j)%5];p.fillRect(x,y,60.6,5.09)
   }
   p.restore();return true
  }
  if(name==='@clock19'){
   p.save();p.fillStyle='#e2c9a5';p.fillRect(0,0,512,128);p.scale(4,1);p.translate(64,64);
   p.beginPath();p.arc(0,0,61,0,tau);p.fillStyle='#fff9e9';p.fill();
   p.strokeStyle='#382e21';p.lineWidth=4;p.stroke();p.fillStyle='#433b2c';
   for(let k=0;k<12;k++){p.fillRect(-2,-55,4,k%3?7:13);p.rotate(pi/6)}
   p.beginPath();p.moveTo(-23,-16);p.lineTo(0,0);p.lineTo(34,-23);p.stroke();p.restore();return true
  }
  if(name!=='@arches19')return false;
  p.save();p.fillStyle='#b91d20';p.fillRect(0,0,512,128);p.scale(4,1);p.strokeStyle='#ffcd16';p.lineWidth=10;
  p.beginPath();p.moveTo(17,111);p.bezierCurveTo(19,-14,61,-17,64,97);p.bezierCurveTo(67,-17,109,-14,111,111);p.stroke();p.restore();return true
 }
 function yard(g,U,F,t){
  const {w,d,j,drive,kind,a}=t;
  if(j===70){
   // Cream clock cap and a low protective hoop on each side of the entrance.
   F.box(0,6.34,.02,2.73,2.21,1.34,0xe2c9a5,11);
   F.box(0,7.43,.02,2.99,.16,1.61,0x62473c);
   F.box(0,7.58,.02,2.72,.18,1.51,0xc69665);
   F.sign(0,6.54,.709,1.54,1.54,'@clock19',0xe2c9a5);
   for(let s of [-1,1]){
    let u=s*3.07;
    F.box(u,.806,1.86,2.54,.079,.086,0xeab538);
    for(let side of [-1,1])F.box(u+side*1.23,.428,1.86,.081,.833,.081,0xeab538)
   }
  }
  if(drive){
   const L=local(g,...U.point(-w*.5,0),a+pi/2);
   L.box(0,.97,.814,3.15,.115,.718,metal);
   L.box(-.44,1.916,.822,.083,1.78,.133,coal);
   L.box(.7,1.35,.83,.33,.462,.187,coal);
   L.box(.7,1.426,.934,.224,.175,.064,0x7c998c);
   const u=-d*.34;
   if(!overRoad(...L.point(u,1.22),.96)){
    L.box(u,1.47,1.22,1.32,2.67,.31,0x3d3b37,10);
    L.sign(u,1.57,1.395,1.215,2.12,'メニューボード',0x242623);
    L.box(u,2.853,1.35,1.51,.143,.79,0x372d2d);
    for(let s of [-1,1])L.box(u+s*.847,.56,1.47,.085,1.04,.085,0xd5b032)
   }
  }
  if(kind==='コンビニ'||drive){
   const x=.3*w;
   for(let s of [-1,1]){
    if(!overRoad(...F.point(s*x,1.797),.573))F.box(s*x,.12,1.797,min(w*.32,4.3),.175,.254,0xb9b9ae,11)
   }
  }
 }

 function edion(L){
  // Equipment panels and the projecting entrance soffit sit outside the glass.
  L.box(0,4.43,7.04,23.75,.206,.194,0xd24638);
  for(const s of [-1,1]){
   const x=s*8.37;
   L.box(x,5.91,7.04,4.89,1.86,.117,0xf4f3e6,11);
   L.sign(x,5.91,7.118,4.62,1.614,s<0?'リフォーム':'おもちゃ・ゲーム',0xf4f3ea,0x184582);
   for(let j=0;j<5;j++){
    L.box((j+.5)*2.12*s,4.313,5.69,.88,.128,1.17,metal);
    L.box((j+.5)*2.12*s,4.239,5.69,.654,.055,1.06,0xffffdc)
   }
   L.box(s*11.21,.62,6.62,.649,1.16,.655,0x3b6192,10);
   L.box(s*5.38,1.4,4.35,.947,2.67,.297,0x1f3967,10);
   L.sign(s*5.38,1.482,4.522,.861,2.19,'電器売場',0x1f3967,ivory);
  }
 }
 function arcade(L,j){
  for(let s of [-1,1]){
   L.box(j+s*5.67,2.034,6.365,.49,4.11,.474,0x384b45,10);
   L.box(j+s*5.67,.645,6.365,.57,1.27,.56,0x817971,11);
   L.box(j+s*4.13,2.38,5.76,1.12,2.83,.19,0x313635,10);
   L.sign(j+s*4.13,2.38,5.868,1.032,2.58,s<0?'食品売場':'@clothes14',0x154f4f);
  }
  L.box(j,4.395,7.567,5.44,.641,.101,0x29594d);
  L.sign(j,4.395,7.629,5.21,.53,'FRESPO',0x29594d,ivory)
 }
 function kashi(g,L,w){
  for(let s of [-1,1]){
   const u=s*w*.279;
   glassBay16(g,L,6.14,2.456,.594,'goodsRoom',u,.357,2);
   for(let k=-2;k<=2;k++)L.box(u+1.521*k,1.604,.63,.057,2.62,.086,0x2c3a40);
   L.box(u,1.16,.719,6.11,.123,.089,0xe97025);
   L.box(u,1.067,.705,6.11,.052,.071,0xe2e0cd);
   L.box(u,1.824,.699,1.246,1.191,.18,0x26373e);
   L.sign(u,1.824,.803,1.17,1.103,s<0?'食品売場':'@dine14',0x8c3622);
   L.box(u,3.688,.58,6.36,.516,.807,0xe8781c)
  }
 }
 function drive(g,F,star,x){
  const accent=star?0x2c433c:0x9e331f;
  for(let s of [-1,1]){
   F.box(x+s*2.31,.402,1.61,.251,.479,.25,0x696764,11);
   F.box(x+s*2.31,3.095,1.61,.226,.289,.23,0x383731);
   F.box(x+s*1.21,3.259,2.28,.764,.064,.284,0xfff3cc);
  }
  if(star){
   // Individual brick courses with staggered reveals on the tall end wall.
   F.sign(7.29,1.906,1.157,3.759,3.589,'@brick19',0x90583f);
   F.box(7.29,5.777,.617,4.053,.174,1.341,0x38322b);
   F.box(-1.59,.191,2.96,1.06,.094,.681,0x332c27);
   for(let s of [-1,1])F.box(-1.59+s*.372,.786,2.96,.067,1.294,.48,0x42352b,13);
  }else{
   for(let s of [-1,1]){
    F.box(x+s*1.772,4.85,1.382,.172,2.44,.152,accent);
    F.box(x+s*1.772,4.85,1.474,.102,2.44,.061,0xe09436);
   }
   F.box(-3.177,1.913,.54,2.329,2.387,.216,0x3c3531);
   F.sign(-3.177,1.913,.665,2.149,2.254,'テイクアウト',0x652d1e);
   F.box(-3.177,3.125,.606,2.519,.102,.416,0xa12c1c)
  }
 }
 return {init,art,bay,inset,yard,kashi,drive,edion,arcade}
})();
