// Nambu simulator app/shops.js BRANDS.band, band() and pole() adapted to
// the local right-handed storefront frame. See shops/RETAIL14.md.
const fascia14={
 'セブン-イレブン':[[0,1,0xf7f7f4],[.1,.27,0xc8102e],[.36,.64,0x0a8f4b],[.73,.9,0xf0801f]],
 'ローソン':[[0,1,0x0a57a8],[0,.14,0xf4f6f7],[.14,.18,0xe4588f]],
 'ファミリーマート':[[0,1,0xffffff],[.7,1,0x00a13f],[.13,.18,0x0b8fd6],[.03,.08,0x0b8fd6]],
 'Seicomart':[[0,1,0xf27521],[0,.15,0xb92d21],[.18,.24,0xfff1d6],[.89,1,0xffc14d]]
};
function convenience14(U,w,d,tag,bg,base=3.32,span=1.12){
 const band=fascia14[tag]||[[0,1,bg],[.18,.26,ivory]];
 for(let [i,[p,q,tint]] of band.entries()){
  let out=.58+i*.032;
  U.box(0,base+span*(p+q)/2,0,w+out,span*(q-p),d+out,tint)
 }
}
function lightRail14(F,x,y,z,w){
 // Metal coping, dark back frame and offset heads illuminate the panel.
 F.box(x,y,z-.04,w+.16,.085,.25,0xa9aa9f);
 let n=max(1,Math.ceil(w/4.2));
 for(let k=0;k<n;k++){
  let u=x+w*((k+.5)/n-.5);
  F.box(u,y+.077,z+.33,.057,.062,.87,0x565954);
  F.box(u,y+.035,z+.73,.393,.14,.21,0x373b3d);
  F.box(u,y-.04,z+.73,.349,.028,.176,0xfff2ce)
 }
}
function pylon14(F,w,h,t,bg,fg){
 const large=w>4,parking=/ラーメン光林坊|ラーメン山岡家/.test(t),strip=fascia14[t],H=large?2.48:2.14;
 for(let u of large?[-w*.29,w*.29]:[0]){
  F.box(u,h*.5-.53,0,.23,h-.7,.265,0xa7adae);
  F.box(u,.165,0,.73,.39,.72,0x999c98,11);
  F.box(u,.427,0,.37,.15,.39,coal);
  F.box(u,h-H*.5-.13,0,.33,.32,.32,0x555a5c)
 }
 F.box(0,h,0,w,H,.39,0x515657);
 for(let s of [-1,1])F.sign(0,h,s*.21,w-.1,H-.12,t,bg,fg,s<0);
 if(strip){
  F.box(0,h+H/2+.18,0,w,.36,.33,ivory);
  for(let [p,q,c] of strip)F.box(0,h+H/2+.36*(p+q)/2,0,w,.36*(q-p),(p||q<1)?.372:.35,c)
 }
 if(large||parking){
  F.box(0,h-H/2-.47,0,w*.81,.76,.34,coal);
  for(let s of [-1,1])F.sign(0,h-H/2-.47,s*.183,w*.81-.09,.69,'@parking14',0x164785,ivory,s<0);
  lightRail14(F,0,h+H*.5,.19,w)
 }
}
function showroom14(F,w,h,tag){
 const apparel=/UNI|GU|STREET|はるやま|SHOE/.test(tag);
 const key=apparel?'@clothes14':/ツルハ|Seria|Seicomart/.test(tag)?'食品売場':'店内席';
 display13(F,w*.956,min(2.83,h-.72),.369,key)
}
function entrance14(g,F,w,depth,tag,dine,cvs,bg){
 // Interiors behind detachable mullions. A setback within the window reveal
 // keeps the door frame and poster cases clear of the atlas quads.
 // Glazed shopfront. Fit a two-depth reveal, door rail and projecting
 // soffit with downlights into the metre span of this individual shop.
 if(w>6){
  const count=clamp(round(w/2.85),3,10),h=cvs?3.177:3.07;
  F.box(0,h,depth+.375,w*.98,.084,.654,0x52504c);
  for(let i=0;i<count;i++){
   let x=w*((i+.5)/count-.5);
   F.box(x,h-.054,depth+.553,.567,.032,.148,0xe9eee8);
   if(abs(x)<2.6)continue;
   F.box(x,.76,depth+.183,1.26,.19,.365,0x5c5041);
   for(let j=0;j<6;j++){
    const high=(j*5+i*7)%7*.023;
    F.box(x-.52+j*.209,.938+high,depth+.162,.157,.194+2*high,.194,
     dine?[0x547036,0x567a52,0x735438][j%3]:[0x97837a,0x426076,0xaf6f3f,0xa99371][(i+j)%4])
   }
  }
 }
 const W=min(w*.48,2.87),frame=dine?0x3e3630:0x474c4e;
 if(dine||cvs)glassBay16(g,F,w-.11,2.32,depth,dine?'dinerRoom':'storeRoom');
 else display13(F,w-.11,2.32,depth,/家電|パソコン/.test(tag)?'電器売場':'野外売場');
 F.box(0,.415,depth+.033,w,.43,.084,frame);
 F.box(0,2.73,depth+.041,w,.078,.103,frame);
 F.box(0,1.242,depth+.05,w,.051,.089,frame);
 F.box(0,1.54,depth+.093,W,2.81,.124,frame);
 F.sign(0,1.55,depth+.166,W-.15,2.63,dine?'喫茶席':'店内席',coal);
 F.box(0,1.54,depth+.19,.069,2.71,.063,metal);
 F.box(0,1.232,depth+.19,W,.101,.053,dine?0xa1764b:bg);
 F.box(0,2.962,depth+.137,W+.194,.176,.32,0x777d7d);
 F.box(0,2.914,depth+.319,.35,.077,.08,0x232927);
 F.box(0,.12,depth+.27,W+.316,.15,.431,0x929697);
 for(let s of [-1,1]){
  F.box(s*.19,1.16,depth+.26,.039,.53,.051,0xd4d2bc);
  if(w<5.6)continue;
  F.box(s*2.04,1.93,depth+.093,.72,.97,.16,ivory);
  F.sign(s*2.04,1.93,depth+.185,.675,.926,dine?'@dine14':s<0?'商品案内':'店内案内',dine?0x72352a:bg)
 }
}
function retailSides14(g,U,w,d,h,a,dine,cvs,bg,tag){
 const edge=dine?0x544237:0x666b70;
 for(let s of [-1,1]){
  const L=local(g,...U.point(s*w*.5,0),a-s*pi/2);
  L.box(0,.35,.048,d,.56,.16,0x787776,11);
  L.box(0,h-.08,.086,d,.176,.18,edge);
  L.box(s*d*.39,(h-.21)/2,.11,.097,h-.21,.1,edge);
  L.box(s*d*.39,.62,.11,.149,1.17,.152,0x999894);
  if(d<6||(!cvs&&!dine))continue;
  // The outermost shop windows turn the corner. Leave the rear service wall solid.
  let u=-s*d*.24,W=d*.38;
  L.box(u,1.96,.048,W,2.21,.14,edge);
  glassBay16(g,L,W-.13,2.02,.132,cvs?'goodsRoom':'dinerRoom',u,.95);
  for(let i=-1;i<=1;i++)L.box(u+i*W*.246,1.96,.167,.055,2.1,.074,edge);
  L.box(u,1.32,.161,W,.068,.098,edge);
  L.box(u,3.15,.24,W+.29,.125,.72,edge);
  if(dine){
   const bw=min(8,d*.73);
   L.box(0,4.39,.12,bw+.156,1.37,.37,bg);
   L.sign(0,4.39,.32,bw,1.21,tag,bg,ivory)
  }
 }
}
function diner14(F,w,tag,bg){
 const noodle=/ラーメン|らーめん/.test(tag),grill=/焼肉/.test(tag);
 const short=noodle?['らーめん','お品書き']:grill?['焼肉','お品書き']:['お食事','お品書き'];
 let x=-min(w*.29,w*.5-1);
 F.box(x,2.991,.85,1.28,.092,.12,0x523c2d);
 for(let j=0;j<2;j++){
  let u=x+(j-.5)*.568;
  F.box(u,1.94,.81,.535,2.07,.083,0x53312b);
  F.sign(u,1.94,.87,.48,2.02,[...short[j]].join('\n'),j?0xffe7bf:0xa1221b,j?0x3f231d:ivory)
 }
 // Short fabric noren panels and a varnished wood screen.
 let W=min(2.93,w*.42);
 F.box(0,2.87,.916,W+.17,.066,.087,0x493626);
 for(let j=-2;j<3;j++){
  let u=W*.2*j;
  F.box(u,2.642,.892,W*.195,.463,.037,noodle?0x96231f:bg);
  F.box(u,2.475,.916,W*.194,.022,.033,0xe3d4a9)
 }
 for(let j=0;j<8;j++)F.box(w*.31+j*.073,1.7,.544,.043,3.14,.135,0x73492f)
}
// Original retail graphics. Pictograms are generic product symbols.
function artwork14(p,name,ratio,bg,fg){
 if(!/^(?:EDION|GU|DCM|UNI\nQLO|ユニ\nクロ|UNIQLO|ヤマダデンキ|フクハラ|ぴあざ フクハラ|Seicomart|ダイイチ|ケーズデンキ|2nd STREET|SPORTS DEPO|SHOE PLAZA|ツルハドラッグ|Seria|ニトリ|札内ショッピングモール|すき家|サツドラ|@parking14|@clothes14|@dine14|ラーメン光林坊|ラーメン山岡家)$|^(?:Frespo|フレスポ)/.test(name))return false;
 p.save();p.beginPath();p.rect(0,0,512,128);p.clip();
 p.scale(4/ratio,1);
 const W=128*ratio,white='#fffefa',ink='#12365a',sun='#ffcc48';
 const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
 const dot=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,tau);p.fill()};
 const poly=(q,c)=>{p.fillStyle=c;p.beginPath();for(let [x,y] of q)p.lineTo(x,y);p.closePath();p.fill()};
 const text=(s,x,y,h,w,c,f='900')=>{
  p.font=f+' '+h+'px "Arial Black",Arial,"Meiryo",sans-serif';
  p.fillStyle='#00000040';p.fillText(s,x+1,y+2,w);
  p.fillStyle=c;p.fillText(s,x,y,w)
 };
 const shade=(top,bot)=>{let v=p.createLinearGradient(0,0,0,128);v.addColorStop(0,top);v.addColorStop(1,bot);return v};
 rect(0,0,W,128,css(bg));
 if(name==='@clothes14'){
  rect(0,0,W,128,shade('#463e39','#bbb09a'));
  for(let i=0;i<6;i++){
   const x=(i+.5)*W/6;
   rect(x-W/13,20,W/6-2,92,'#383536');
   for(let j=0;j<6;j++)rect(x-W/16,27+j*13,W/8,9,['#b99b82','#d4cdc4','#6e3f32','#566571','#3c4651'][(i+j)%5]);
   rect(x-14,9,28,3,'#ffefd4')
  }
  for(let j=1;j<4;j++){
   const x=j*W/4;
   rect(x-8,86,6,37,'#242933');rect(x+2,86,6,37,'#30333e');
   dot(x,48,7,'#d7cebf');rect(x-3,51,6,9,'#e7ddc6');
   poly([[x-13,59],[x-3,56],[x,62],[x+4,56],[x+12,59],[x+19,81],[x+14,83],[x+8,68],[x+10,91],[x-10,91],[x-9,68],[x-13,83],[x-19,81]],['','#bd3830','#dfcfb3','#314763'][j]);
   rect(x,60,1,30,'#161a244d')
  }
  rect(0,0,W,128,shade('#81a4c459','#29405233'));
  for(let i=0;i<4;i++)poly([[i*W/4,0],[i*W/4+24,0],[i*W/4-14,128],[i*W/4-31,128]],'#ffffff16')
 }else if(name==='@dine14'){
  const m=W/2;
  rect(3,3,W-6,122,'#f3e7ce');text('お品書き',m,21,17,W*.81,'#67332c');
  for(let i of [0,1]){
   let y=48+i*43;
   dot(m-10,y,17,'#664737');dot(m-10,y,15,white);dot(m-10,y,13,'#c58644');
   for(let k=0;k<6;k++)dot(m-10+8*cos(k),y+7*sin(k),3.3,['#efc787','#b34524','#5d6c46'][(k+i)%3]);
   for(let k=0;k<5;k++)rect(m+13,y-8+4*k,(k%2?17:21),1.6,'#83604f')
  }
 }else if(name.startsWith('ラーメン')){
  const red='#b9251a',yama=name.includes('山岡家');
  rect(0,0,W,128,yama?red:'#fae5ad');
  rect(0,4,W,5,yama?sun:red);rect(0,119,W,5,yama?sun:red);
  if(ratio<2.3){
   text('ラーメン',W*.5,31,33,W*.79,yama?white:red);
   text(name.slice(4),W*.5,85,66,W*.82,yama?white:'#292224')
  }else{
   text('ラーメン',W*.201,66,53,W*.36,yama?white:red);
   text(name.slice(4),W*.686,66,98,W*.53,yama?white:'#292224')
  }
 }else if(name==='@parking14'){
  text('P',W*.15,67,110,W*.2,white);rect(W*.289,17,3,94,white);
  text('駐 車 場',W*.64,65,75,W*.63,white)
 }else if(/UNI|ユニ/.test(name)){
  let [a,b]=name==='UNIQLO'?['UNI','QLO']:name.split('\n');
  text(a,W/2,37,53,W*.89,white);text(b,W/2,94,53,W*.89,white)
 }else if(name==='GU'||name==='DCM'){
  text(name,W/2,67,114,W*.9,name==='GU'?sun:white)
 }else if(name==='2nd STREET'||name==='SHOE PLAZA'||name==='SPORTS DEPO'){
  let [a,b]=name.split(' '),second=name.startsWith('2nd'),color=second?'#c72d33':name.startsWith('SPORT')?'#fce938':'#f7ede4';
  rect(0,0,W*.48,128,color);
  text(a,W*.24,67,88,W*.43,second?white:ink,'italic 900');text(b,W*.74,67,88,W*.48,white,'italic 900')
 }else if(name==='Seicomart'||name==='Seria'||name==='ニトリ'||name==='すき家'){
  const light=name==='Seicomart';
  if(light){rect(0,0,W,128,'#f58323');rect(0,114,W,14,'#bb2e16')}
  text(name,W/2,light?61:66,93,W*.89,white,name==='Seria'?'600':'900')
 }else{
  let fresh=/Frespo|フレスポ/.test(name),food=/フクハラ|ダイイチ|札内/.test(name),health=/ツルハ|サツドラ/.test(name),deco=min(116,W*.33);
  p.save();p.scale(deco/116,1);
  if(fresh||food){
   dot(61,63,48,white);dot(49,73,21,'#f79322');dot(72,73,21,'#ce3933');
   poly([[61,58],[57,35],[88,31],[75,49]],'#598e42');
   poly([[60,56],[39,50],[32,35],[52,37]],'#86ad43')
  }else if(health){
   dot(60,64,47,white);rect(48,31,24,66,css(bg));rect(27,52,66,24,css(bg));rect(0,116,W*116/deco,12,sun)
  }else{
   const ks=name.startsWith('ケーズ');
   dot(60,64,49,ks?white:sun);
   if(ks)text("K's",60,65,60,88,'#c12a26','italic 900');
   else poly([[61,24],[34,68],[56,68],[48,106],[88,53],[65,53],[76,24]],ink)
  }
  p.restore();
  let en=food?'FOOD MARKET':health?'DRUG STORE':fresh?'SHOPPING CENTER':'';
  let subtitle=en&&ratio<4.3;
  let title=name==='札内ショッピングモール'?'札内':name==='ぴあざ フクハラ'&&ratio<3?'フクハラ':name;
  text(title,(deco+W)/2,subtitle?49:65,subtitle?67:91,(W-deco)*.93,white,name==='EDION'?'italic 900':'900');
  if(subtitle)text(en,(deco+W)/2,98,21,(W-deco)*.87,white)
 }
 rect(0,0,W,128,shade('#ffffff17','#151c2d27'));
 rect(0,0,W,2,'#ffffff55');rect(0,125,W,3,'#191b245c');
 p.restore();return true
}
