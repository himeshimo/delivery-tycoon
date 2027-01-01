// Store directory. World metres, orientation = storefront local X towards local +Z.
// The source list and host matching are independent from the display classes.
const customHosts=new Set(),storeLog=[],retail=[];
function extraSkip(x,z,i){return customHosts.has(i)||hypot(x+29.2,z-3180.8)<1||hypot(x-3456,z-216)<3}
function brandArt(p,name,ratio,bg,fg){
 if(Shops19.art(p,name,ratio,bg,fg))return;
 if(artwork14(p,name,ratio,bg,fg))return;
 if(shopArtwork12(p,name,bg,fg))return;
 if(name!=='BURGER KING'&&name!=='COFFEE CLUB'&&name!=='STARBUCKS COFFEE'&&name!=='BK'&&name!=='COFFEE')return;
 let king=name==='BK'||name==='BURGER KING',square=ratio<=3;
 p.fillStyle=css(bg);p.fillRect(0,0,512,128);p.save();
 p.scale(4/ratio,1);p.translate(square?ratio*64:68,64);
 let disc=(r,c)=>{p.beginPath();p.arc(0,0,r,0,tau);p.fillStyle=c;p.fill()};
 if(king){
  disc(62,'#fff0ce');
  for(let k of [-1,1]){
   p.save();p.scale(1,k);p.fillStyle='#ee9028';p.beginPath();p.moveTo(-42,23);p.lineTo(42,23);p.bezierCurveTo(36,56,-36,56,-42,23);p.fill();p.restore()
  }
  p.fillStyle='#ae2c17';p.font='1000 24px Arial';p.fillText('BURGER',0,-9,86);p.fillText('KING',0,12,66)
 }else{
  disc(63,'#fcfaf0');disc(58,'#006347');disc(46,'#f4fcf6');disc(43,'#006347');
  p.fillStyle='#fff';p.strokeStyle='#fff';p.lineWidth=5;
  p.beginPath();p.arc(22,3,10,0,tau);p.stroke();p.fillRect(-24,-6,45,14);p.beginPath();p.arc(-1,6,22,0,pi);p.fill();
  for(let i=-1;i<=1;i++){p.beginPath();p.moveTo(i*12,-13);p.bezierCurveTo(i*12-7,-19,i*12+9,-22,i*12,-29);p.stroke()}
 }
 p.restore();
 if(!square){
  p.fillStyle=css(fg);p.font='900 79px Arial';p.fillText(name,308,68,381)
 }
}
function legend(m){
 let n=m.name.split(' ')[0],key=Object.keys({
 'セブン-イレブン':1,'ローソン':1,'スターバックス':1,'すき家':1,'マクドナルド':1,'吉野家':1,'バーガーキング':1,'セイコーマート':1,'北の屋台':1,'ツルハドラッグ':1,'はるやま':1,'サツドラ':1,'ぴあざフクハラ':1,'サーティワン':1,'ケンタッキー':1
 }).find(k=>n.startsWith(k))||n;
 return ({'バーガーキング':'BURGER KING','スターバックス':'STARBUCKS COFFEE','セイコーマート':'Seicomart','ぴあざフクハラ':'フクハラ','カレーショップ':'インデアン','ヤマダデンキ':'ヤマダデンキ','若どりの鳥せい':'鳥せい','KEY’S':'KEY’S CAFE'})[key]||key
}
function palette(m){
 let t=legend(m);
 if(/STARBUCKS/.test(t))return [0x005a45,ivory,0x775343];
 if(/BURGER/.test(t))return [0xa13115,0xffecc5,0x593d30];
 if(/ローソン|コープ|ヤマダ|ケーズ|サツドラ/.test(t))return [0x14589a,ivory,0xd1d2d0];
 if(/セブン|フクハラ/.test(t))return [0x008464,ivory,0xe7e2d6];
 if(/Seicomart|吉野家|ENEOS/.test(t))return [0xe3761b,ivory,0xe4ded1];
 if(/マクドナルド|すき家|ツルハ|ドンキー|山岡家|魚べい/.test(t))return [0xb12520,0xffefc7,0x774d38];
 return ({'飲食':[0x71352b,ivory,0x8a7260],'カフェ':[0x45322b,0xf0dfb2,0x967256],'菓子':[0xf1f0e7,0x364d43,0xd2d1cc],'美容':[0x536768,ivory,0xddd2be],'スーパー':[0x226a47,ivory,0xe5dfd2]})[m.kind]||[0x2f4c63,ivory,0xd5d4cc]
}
function shopData(){
 for(let [j,m] of SHOPS.entries()){
  let [id,x,z,w,d,a]=HOSTS[j],tag=legend(m),ma=mallMatch15(m);
  let station=m.name==='エスタ帯広',existing=station||m.kind==='ホテル'||m.name.startsWith('北洋銀行');
  let compact=m.area.includes('帯広駅')||m.area.includes('北栄町');
  if(m.host){storeLog.push([j,'館内・同一棟','館内店舗案内','施設に準拠',m.x,m.z]);continue}
  if(ma||existing){
   storeLog.push([j,ma?'個別外装':'駅・既存ビル','駅表示・外壁・屋上のいずれか',ma?'敷地舗装・近隣駐車場':'駅前共用・個別区画未特定',ma?ma[0]:m.x,ma?ma[1]:m.z]);continue
  }
  if([60,61].includes(j)){
   id=-1;x=m.x;z=m.z;w=16;d=11
  }
  if(j===139){x=9;z=3540;w=40;d=28;id=-1;tag="DCM  レジャーフィールド"}
  let h=m.kind==='給油'?5.1:m.kind==='コンビニ'?4.45:m.kind==='家電'||w*d>1400?8.85:m.kind==='カフェ'?5.26:5.62;
  if(j===100){storeLog.push([j,'地理院外形のみ','営業現況未確認のため省略','未確認',m.x,m.z]);continue}
  if([98,99].includes(j))tag=['TIARE','オクタキ'][j-98];
  let t={...m,id,x,z,w,d,a,h,tag,compact,j};
  if(!compact&&id>=0)customHosts.add(id);
  retail.push(t);
  storeLog.push([j,compact?'外形＋店舗正面':tag==='BURGER KING'||tag==='STARBUCKS COFFEE'?'専用モデル':m.kind+'用モデル',compact?'壁面・入口':'正面・色帯',compact?'個別区画未特定':m.lot==='共用'?'共用・舗装範囲推定':'周辺舗装・区画は一部のみ',x,z])
 }
}
shopData();
function initShops(){
 Shops19.init();
 for(let t of retail)staticAreas.push({x:t.x,z:t.z,r:950,fn:g=>store(g,t)});
 staticAreas.push({x:168,z:230,r:950,fn:g=>tenantBoard(g,128.48,174.46,.553889+pi,'エスタ帯広',4.72)});
}
function tenantBoard(g,x,z,a,host,width){
 let tenants=SHOPS.filter(s=>s.host===host);if(!tenants.length)return;
 let F=local(g,x,z,a),cols=tenants.length>8?4:1,rows=Math.ceil(tenants.length/cols),dw=width/cols,dh=min(1.25,dw*.235),h=dh*rows;
 F.box(0,.7+h/2,0,width+.35,h+.36,.31,coal);
 F.box(0,.38,0,width*.8,.76,.28,metal);
 lightRail14(F,0,h+.89,.16,width);
 for(let [j,t] of tenants.entries()){
  let [bg,fg]=palette(t),u=dw*(j%cols+.5)-width/2,y=.7+h-(floor(j/cols)+.5)*dh;
  F.sign(u,y,.17,dw-.06,dh-.045,t.name.split(' フレスポ')[0],bg,fg)
 }
}
function store(g,t){
 let {x,z,w,d,a,h,tag,compact,kind}=t,[bg,fg,c]=palette(t);
 const star=tag==='STARBUCKS COFFEE',bk=tag==='BURGER KING',cvs=kind==='コンビニ',dine=['カフェ','飲食','ファストフード'].includes(kind),gas=kind==='給油';
 let U=local(g,x,z,a),v=d/2,F=local(g,...U.point(0,v),a),y=h;
 if(compact&&t.id>=0){
  let q=unpack(GSI.b[t.id][1]),score=-1e9;
  for(let k=0;k<q.length;k++){
   let [X,Z]=q[k],[P,Q]=q[(k+1)%q.length],angle=atan2(Q-Z,P-X),l=hypot(P-X,Q-Z);if(l<3.1)continue;
   X=(X+P)/2;Z=(Z+Q)/2;
   if((X-x)*-sin(angle)+(Z-z)*cos(angle)<0)angle+=pi;
   let s=cos(angle-a)*10+min(8,l*.5)-hypot(X-t.x,Z-t.z)*.11;
   if(s>score){score=s;F=local(g,X,Z,angle);w=min(l,12.5)}
  }
  // 西側で最も通りに近い六花亭の壁。長い奥の壁を選ぶと隣の棟に隠れる。
  if(t.j===113){F=local(g,183.15,-245.65,atan2(9.1,.9));w=9.14}
  let W=min(w*.88,9.65);
  if(Shops19.inset(g,F,t,W))return;
  F.box(0,1.66,.11,W,2.99,.35,ivory,8);
  entrance14(g,F,W,.31,tag,dine,cvs,bg);
  F.box(0,3.49,.32,W+.16,.94,.86,bg);
  lightRail14(F,0,3.975,.75,W);
  F.sign(0,3.48,.79,W,.91,tag,bg,fg);
  if(w>6){F.box(-W*.41,4.96,.7,.61,2.98,.34,ivory);F.sign(-W*.41,4.96,.89,.6,2.89,[...tag].slice(0,5).join('\n'),ivory,bg)}
  return
 }
 if(t.j===139){leisureField12(g,t,U,F);return}
 if(bk||star){driveStore12(g,t,U,F,star,bg,fg);return}
 let foot=max(ground(x,z),...[-1,1].flatMap(i=>[-1,1].map(k=>ground(...U.point(i*w/2,k*d/2))-.12))),pad=1.2;
 U.line(-w/2-pad,0,w/2+pad,0,d+pad*2,.042,0x959799);
 g.offset=()=>foot;
 if(gas){
  U.box(0,4.9,0,w,.65,d,c);U.box(0,4.7,0,w+.2,.58,d+.2,bg);
  for(let i of [-.33,.33]){
   U.box(i*w,2.4,0,.5,4.8,.54,metal);U.box(i*w,1.04,0,2.46,2.02,.83,ivory);U.box(i*w,1.31,.44,2.26,.73,.1,coal)
  }
  F.sign(0,4.71,.13,min(w,10),.52,tag,bg,fg);g.offset=null;return
 }
 U.box(0,y/2-1.62,0,w,y+3.24,d,c,dine?13:10);U.box(0,y+.05,0,w+.32,.25,d+.32,0x777e7e);
 U.box(0,y+.36,-d*.27,2.69,.61,1.51,metal);
 retailSides14(g,U,w,d,y,a,dine&&!t.drive,cvs,bg,tag);

 F.box(0,1.82,.14,w*.95,3.38,.29,0xd6e3e5,8);
 for(let i=-w*.46;i<w*.49;i+=2.45)F.box(i,1.8,.32,.08,3.45,.12,coal);
 if(!Shops19.bay(g,F,t,w*.95))entrance14(g,F,w*.95,.309,tag,dine,cvs,bg);
 F.box(0,cvs?3.266:3.56,.52,w+.1,cvs?.106:.35,1.22,cvs?coal:bg);
 {
  let sy=y-.75,bh=cvs?1.22:min(2.88,y-3.91),W=min(w*.93,max(7,tag.length*1.49));
  if(/ラーメン/.test(tag)){W=w*.966;bh=1.7;sy=4.66}
  if(cvs){
   convenience14(U,w,d,tag,bg);W=min(w*.48,5.89);sy=3.89;bh=.91
  }else lightRail14(F,0,sy+bh*.5+.09,.79,W);
  F.box(0,sy,.54,W+.32,bh+.19,.52,bg);F.sign(0,sy,.82,W,bh,tag,bg,fg);
  if(/ラーメン|らーめん|焼肉|鳥せい|つぼ八|丸亀/.test(tag))diner14(F,w,tag,bg);
  if(dine&&!t.drive)for(let j of [-1,1]){F.box(j*w*.39,1.72,.51,1.07,3.46,.69,0x554036);F.box(j*w*.39,2.05,.91,.4,.96,.19,0xf9c976)}
  if(w>32)for(let j=-w/2+2;j<w/2;j+=6.8)F.box(j,1.87,1.04,.26,3.7,.32,metal)
 }
 g.offset=null;
 if(t.drive){
  let L=local(g,...U.point(-w*.5,0),a+pi/2);
  L.box(0,1.91,.45,3.26,1.73,.67,ivory,6);
  L.box(0,3.16,1.16,4.3,.29,2.52,bg);
  L.sign(0,2.95,2.44,3.99,.5,'DRIVE THRU',bg,fg)
 }
 Shops19.yard(g,U,F,t);
 let site=F.point(w*.42,4);
 if(!overRoad(...site,.8))board(g,...site,a,3.9,5.9,tag,bg,fg);
 let kids=SHOPS.filter(s=>s.host===t.name);
 if(kids.length)tenantBoard(g,...F.point(-w*.25,1.49),a,t.name,6.3)
}

// Small shared atlas inserts behind the physical mullions. Keep every insert
// clipped to its cell even for projected shelf edges and reflections.
function interior13(p,style){
 p.save();p.beginPath();p.rect(0,0,512,128);p.clip();
 const rect=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(x,y,w,h)};
 const poly=(pts,c)=>{p.fillStyle=c;p.beginPath();for(let [x,y] of pts)p.lineTo(x,y);p.closePath();p.fill()};
 const gradient=(top,bottom)=>{
  let v=p.createLinearGradient(0,0,0,128);v.addColorStop(0,top);v.addColorStop(1,bottom);return v
 };
 let home=style.startsWith('窓辺'),dine=style==='喫茶席'||style==='店内席';
 rect(0,0,512,128,gradient('#172731','#786859'));
 if(home){
  let warm=style==='窓辺B',gap=style==='窓辺C'?0:warm?132:91;
  for(let i=0;i<512;i+=9){
   if(Math.abs(i-256)<gap)continue;
   let c=107+18*cos(i*.23)+7*sin(i*.09);
   rect(i,0,9,128,'rgb('+(c+7)+','+c+','+(c-(warm?12:1))+')')
  }
  if(style==='窓辺C')for(let y=0;y<128;y+=5)rect(0,y,512,1.1,'#313c42');
  rect(0,0,512,128,gradient('#0d1d29c4','#4a566320'));
 }else{
  let warm=dine||style==='野外売場';
  rect(0,0,512,58,gradient(warm?'#292727':'#35434b','#9a8a70'));
  for(let i=-3;i<=3;i++){
   let x=256+i*86;
   poly([[x,0],[x+6,0],[256+i*24+1,56],[256+i*24,56]],'#201f2080');
   if(!warm)for(let y of [12,32,46])rect(x,y,54-y*.67,3,'#fffae2')
  }
  let palette=style==='電器売場'?['#131d2a','#76939b','#4d6192','#306477']:warm?['#6f5646','#bb8852','#383d3e','#e5cd9f']:['#9d3021','#deb683','#c49746','#ded8c0','#557b56'];
  for(let i=0;i<6;i++){
   let x=i*90-20;
   rect(x,53,82,50,'#24272a');
   for(let j=0;j<3;j++){
    let y=56+j*14;
    for(let k=0;k<10;k++){
     let h=6+(i*3+j+k*5)%7;
     rect(x+1+k*8,y+12-h,7,h,palette[(k*k+i*5+j*7)%palette.length])
    }
    rect(x,y+12,82,1.6,'#c4b296')
   }
  }
  if(warm)for(let x of [72,230,392]){
   rect(x,0,2,35,'#201a17');
   poly([[x-7,31],[x+8,31],[x+15,43],[x-14,43]],'#231e19');
   rect(x-13,42,27,3,'#ffdc94')
  }
  if(dine){
   rect(0,66,512,62,'#4a3930');
   for(let k=0;k<4;k++){
    let x=35+134*k;
    rect(x,84,98,6,'#ad7950');rect(x+44,90,7,38,'#211d1a');
    for(let i of [-6,82]){
     rect(x+i,78,22,30,'#261f1d');rect(x+i,107,28,18,'#2f2622')
    }
   }
  }
 }
 // Diffuse sky and a low line of reflected trees, in restrained midday tones.
 rect(0,0,512,128,gradient('#6992ae7c','#344f615e'));
 for(let i=0;i<512;i+=5)rect(i,79+4*cos(i*.2)+11*sin(i*.049),5,79,'#23374461');
 for(let x of [24,252,350])poly([[x,0],[x+64,0],[x+6,128],[x-47,128]],'#cfe5f213');
 rect(0,0,512,128,gradient('#17283060','#0f20272e'));p.restore()
}
function display13(L,width,height,depth,style,x=0){
 let bays=max(1,round(width/6.2)),w=width/bays;
 for(let i=0;i<bays;i++){
  L.sign(x-width*.5+w*(i+.5),.65+height*.5,depth,w-.012,height,style,coal)
 }
}
// Painted graphics produced locally for the retail model. No photo or logo textures.
function shopArtwork12(p,name,bg,fg){
 if(['窓辺A','窓辺B','窓辺C','食品売場','電器売場','野外売場','喫茶席','店内席'].includes(name)){
  interior13(p,name);return true
 }
 const w=512,h=128;
 const styles=['野外風景','店内案内','商品案内','テイクアウト','メニューボード','焙煎','コーヒー看板','バーガー看板'];
 if(!styles.includes(name))return false;
 const rect=(x,y,a,b,c)=>{p.fillStyle=c;p.fillRect(x,y,a,b)};
 const circle=(x,y,r,c)=>{p.beginPath();p.arc(x,y,r,0,tau);p.fillStyle=c;p.fill()};
 const poly=(q,c)=>{p.beginPath();for(let [x,y] of q)p.lineTo(x,y);p.closePath();p.fillStyle=c;p.fill()};
 const type=(txt,x,y,size,width,c)=>{p.font='800 '+size+'px "Segoe UI",Meiryo';p.fillStyle=c;p.fillText(txt,x,y,width)};
 const cream='#ede1bf',wine='#922a1b',grey='#344046',green='#0c4c3c';
 if(name==='野外風景'){
  rect(0,0,w,h,'#5b4235');
  for(let i=0;i<w;i+=3)rect(i,0,1,h,'#45362b');
  const pine=(u,y,s)=>{
   for(let j=0;j<3;j++){
    let d=(8+3*j)*s,v=y+(j*19)*s;
    poly([[u-d,v+33*s],[u,v],[u+d,v+33*s]],cream)
   }
   rect(u-1,y+62*s,2,19*s,cream)
  };
  for(let [u,v,k] of [[12,43,.94],[32,22,1.23],[53,63,.67],[62,33,1],[87,10,1.4],[105,42,.94],[124,53,.81],[147,25,1.2],[169,47,.88],[181,53,.8],[357,54,.84],[375,20,1.26],[395,45,.95],[426,10,1.4],[442,56,.79],[461,38,1],[479,48,.95],[500,22,1.24]])pine(u,v,k);
  poly([[202,117],[240,31],[302,31],[338,117]],cream);
  poly([[213,117],[240,51],[266,117]],'#573f32');
  poly([[229,117],[242,81],[251,117]],cream);
  rect(0,116,512,3,cream)
 }else if(name==='店内案内'||name==='商品案内'){
  rect(0,0,w,h,'#ecede8');rect(0,0,512,28,css(bg));
  type(name==='店内案内'?'ご案内':'今月のおすすめ',256,15,24,460,css(fg));
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   let x=i*165+12,y=j*32+32;
   rect(x,y,54,21,[grey,'#cca570','#8c4842','#869d86'][(i+j)%4]);
   for(let k=0;k<3;k++)rect(x+63,y+2+k*6,77-k*11,2.1,k?grey:wine)
  }
 }else if(name==='メニューボード'){
  rect(0,0,w,h,'#242623');type('MENU',256,13,18,320,cream);
  for(let i=0;i<3;i++){
   let y=28+i*31;
   rect(24,y,464,2,'#7e775e');
   for(let j=0;j<2;j++){
    let x=26+j*246;
    rect(x,y+6,74,18,['#a6794d','#d89845','#ca6635'][(i+j)%3]);
    for(let l=0;l<3;l++)rect(x+86,y+7+5*l,93-l*13,2,cream)
   }
  }
 }else if(name==='テイクアウト'){
  rect(0,0,w,h,'#f5d792');type('TAKE OUT',256,19,29,437,wine);
  for(let [j,c] of [wine,'#eb9631','#59944d','#62301a','#e2ae2e','#63301c','#e89b42'].entries())rect(80+(j%2)*31,51+j*6,352-(j%2)*62,9,c);
  poly([[104,51],[154,39],[355,39],[408,51]],'#dfa34c');
  type('BURGER KING',256,110,18,362,grey)
 }else if(name==='焙煎'){
  rect(0,0,w,h,'#454031');type('FRESHLY',256,19,20,356,cream);
  poly([[170,42],[356,42],[330,88],[190,88]],cream);
  rect(160,37,205,5,'#151912');rect(182,57,156,19,green);
  type('COFFEE',256,108,24,398,cream)
 }else{
  rect(0,0,w,h,name==='コーヒー看板'?'#2c302b':'#433930');
  type(name==='コーヒー看板'?'STARBUCKS COFFEE':'FLAME GRILLING SINCE 1954',256,67,75,476,cream)
 }
 return true
}
function leisureField12(g,t,U,F){
 const {w,d,a}=t,h=8.55,brown=0x674a39,orange=0xc74627;
 U.box(0,h*.5-.26,0,w,h+.52,d,brown,14);
 U.box(0,h+.16,0,w+.48,.36,d+.41,0x393a36);
 F.box(0,.57,.13,w,1.11,.27,0x756f65,11);
 for(let u=-w*.5+.18;u<w*.5;u+=.42)F.box(u,h/2,.079,.051,h,.16,0x48372c);
 F.box(-15.57,h*.5+.93,.27,5.9,h+1.89,1.49,orange,10);
 F.sign(-15.57,h+.05,1.033,5.59,2.83,'DCM',orange,ivory);
 F.box(0,h-.52,.15,w,.21,.45,0x463426);
 F.sign(1.4,h-1.77,.37,21.5,1.92,'レジャーフィールド',0x5b4235,ivory);
 F.sign(10.41,2.98,.21,16.64,3.4,'野外風景',0x5b4235,ivory);
 F.box(-5,2.05,.28,12.61,3.86,.46,0x44514e,15);
 display13(F,12.42,3.17,.52,'野外売場',-5);
 for(let i of [-10,-5,0])F.box(i,4.18,1.79,1.92,.075,.28,0xffecc5);
 F.box(-9.45,.71,2.41,1.09,1.15,.58,0x523c2a);
 F.sign(-9.45,.76,2.72,1.01,.99,'野外風景',0x5b4235);
 for(let k=0;k<8;k++)F.box(-11.24+k*1.78,2,.565,.082,3.85,.076,0x342920);
 F.box(-5,4.35,1.7,14,.29,3.68,0x322c26);
 for(let u of [-11.51,1.48])F.box(u,2.21,3.12,.21,4.29,.22,0x524937);
 g.line(...F.point(-20,2.19),...F.point(20,2.19),4.5,.174,0xc4bbaa,12);
 shopDoor12(g,local(g,...F.point(-5,.56),a),a,5.55,3.41,0x514338);
 cartRack12(g,F,.03,2.48,a);
 for(let s of [-1,1]){
   let G=local(g,...U.point(s*w/2,0),a-s*pi/2);
   G.sign(0,h-.93,.06,16.5,1.71,'レジャーフィールド',0x5b4235,ivory);
   G.sign(0,3.03,.061,19.65,3.97,'野外風景',0x5b4235,ivory)
 }
 yardCross12(F,-5,8.91,true,10);
 for(let u of [6.8,14.5]){
   F.box(u,.44,2.28,5.5,.66,1.29,0x85705a,13);
   F.box(u,.85,2.28,5.36,.42,1.22,0x53763d);
   tree(g,...F.point(u,2.28),3.96,0,true)
 }
}
function driveStore12(g,t,U,F,star,bg,fg){
 const {w,d,a,h}=t,c=star?0x75563f:0xc4b39d,frame=star?0x292e2b:0x393433;
 const brand=star?'COFFEE':'BK',poster=star?'焙煎':'テイクアウト',kiosk=star?0x174d40:0x942b1b;
 // Frontages share a local frame looking out onto +v. Window sides follow right-hand drive.
 U.box(0,h*.5-.35,0,w,h+.7,d,c,star?13:10);
 U.box(0,h+.12,0,w+.46,.24,d+.46,frame);
 U.box(0,h+.48,-d*.32,4.38,.71,1.68,0x94978f,10);
 U.box(0,h-.46,0,w+.13,1.13,d+.17,frame);
 g.line(...F.point(-w/2,star?2.46:1.76),...F.point(w/2,star?2.46:1.76),star?5.04:3.73,.174,0xbfb7ab,12);
 const windows=(L,width)=>{
  L.box(0,1.9,.135,width-.16,3.3,.27,star?0x36403e:0x495351,15);
  glassBay16(g,L,width-.24,2.86,.282,star?'coffeeRoom':'dinerRoom');
  L.box(0,.46,.32,width-.1,.5,.25,frame);
  for(let y of [1.02,2.81,3.54])L.box(0,y,.318,width-.14,.061,.089,frame);
  let n=Math.ceil(width/1.48);
  for(let j=0;j<=n;j++)L.box((width-.18)*(j/n-.5),1.95,.34,.073,3.25,.11,frame);
 };
 windows(F,w);
 for(let s of [-1,1]){
   let L=local(g,...U.point(s*w*.5,0),a-s*pi/2);
   windows(L,d);
   L.box(0,3.65,.54,d+.56,.22,1.31,frame);
   if(s===(star?1:-1)){
    L.box(0,1.81,.42,3.58,1.86,.47,frame);
    L.box(0,1.76,.69,3.28,1.55,.13,0x363e3f,15);
    L.box(0,1.09,.79,3.58,.16,.63,metal);
    L.box(0,1.77,.8,.065,1.49,.09,0x30342c);
    L.box(0,3.22,1.32,4.17,.249,2.85,frame);
    L.sign(0,3.16,2.76,3.87,.41,'DRIVE THRU',kiosk,ivory);
    L.box(-.86,1.84,.84,.34,.41,.071,0x1c211f);
    L.box(-.86,1.89,.89,.21,.13,.037,0x93a799)
   }
   L.sign(0,4.62,.31,min(12,d*.81),1.17,star?'コーヒー看板':'BURGER KING',frame,fg);
   if(!star)for(let i=0;i<3;i++)L.box(0,3.68+i*.14,.27,d,.125,.19,[0xcc3d1e,0xe97620,0xeeaf39][i])
 }
 // Perimeter roof flashing, rainwater leaders, snow guards, ventilated
 // cowl and recessed luminaires. All placed in the existing shop frame.
 for(let s of [-1,1]){
  U.box(0,h+.249,s*(d/2+.18),w+.46,.115,.127,0x72726d,10);
  U.box(s*(w/2+.16),h+.253,0,.141,.108,d+.32,0x848480,10);
  U.box(s*(w/2+.082),h*.49,-d*.46,.126,h,.133,frame);
  for(let y of [1.21,3.1,4.97])U.box(s*(w/2+.082),y,-d*.46,.153,.043,.194,metal);
  for(let j=0;j<6;j++)U.box(0,h+.292+j*.092,-d*.32+s*.849,4.296,.035,.048,0x4b5355);
  for(let j=1;j<=3;j++){
   const u=s*j*w/7;
   F.box(u,3.655,1.36,.46,.088,.33,0x333633);
   F.box(u,3.603,1.36,.38,.042,.266,0xfff2ce)
  }
 }
 let door=star?.36:2.86;
 F.box(0,3.79,.93,w+.34,.23,1.96,frame);
 F.box(door,3.48,1.59,5.06,.39,2.46,star?frame:0xb52f21);
 for(let j of [-1,1])F.box(door+j*2.31,1.81,1.61,.146,3.53,.15,frame);
 shopDoor12(g,local(g,...F.point(door,.37),a),a,3.96,3.12,frame);
 F.sign(door-3.32,1.75,.452,1.07,1.64,poster,frame);
 // Glazed menu case, kick plate and fine anti-slip ribs at the entrance.
 for(let s of [-1,1]){
  F.box(door-3.32+s*.564,1.75,.46,.045,1.74,.092,metal);
  F.box(door-3.32,1.75+s*.841,.46,1.13,.057,.091,frame);
  F.box(door+s*1.31,.337,.63,1.04,.218,.058,0x8a8e86,10)
 }
 F.box(door,.198,1.386,3.58,.039,1.034,0x414643);
 for(let j=-6;j<=6;j++)F.box(door,.223,1.386+.076*j,3.55,.013,.018,0x73756c);
 if(star){
  for(let k=0;k<50;k++)F.box(-9+k*.36,4.67,.271,.179,1.64,.32,k%2?0x92613c:0x875e3e);
  F.sign(-.97,4.53,.46,10.47,1.09,'コーヒー看板',frame);
  F.box(7.29,2.88,.53,3.88,5.76,1.21,0x955e42,13);
  F.sign(7.29,4.65,1.17,1.99,1.99,brand,0x764834,fg);
  // Slatted sunshade over an outdoor table strip; leave the central passage open.
  for(let s of [-1,1]){
    let u=s*5.51;
    for(let k=0;k<15;k++)F.box(u-2.39+k*.34,3.23,2.15,.097,.18,3.28,0x946c45);
    F.box(u,3.07,3.55,5.31,.168,.145,frame);
    for(let k of [-1,1])F.box(u+k*2.48,1.59,3.55,.119,3.1,.122,frame);
    for(let X of [u-1.11,u+1.11]){
     let [x,z]=F.point(X,2.29);g.pole(x,z,.12,.79,.074,frame);
     g.pole(x,z,.83,.084,.354,0x976b47,14);g.disc(x,z,.922,.354,0xae7c52,14);
     for(let k of [-1,1]){
      let i=X+k*.62;
      F.box(i,.61,2.29,.44,.089,.465,0x825d3b);
      F.box(i+k*.19,.833,2.29,.071,.444,.46,0x91613c);
      for(let l of [-1,1])F.box(i,.364,2.29+l*.183,.288,.42,.046,frame)
     }
    }
    F.box(u,.46,4.25,5.62,.63,.66,0x865b43,13);
    F.box(u,.803,4.25,5.48,.169,.59,0x38402d);
    for(let i=-6;i<=6;i++){
     let [x,z]=F.point(u+i*.395,4.26+.05*cos(i*3));
     if(typeof nature16!=='undefined'&&nature16.grass)nature16.grass(g,x,z,.325,.563+.097*cos(i*4),.854);
     else g.pole(x,z,.845,.44+.09*sin(i*7),.239,i%3?0x527439:0x648549,6);
    }
  }
  F.box(-1.58,.81,2.96,.69,1.31,.37,0x94643e);F.sign(-1.58,.84,3.16,.61,1.08,'焙煎',frame);
 }else{
  F.box(door,4.73,.71,4.6,2.96,1.29,0x493830,13);
  F.sign(door,4.87,1.395,2.34,2.34,brand,0x433930,fg);
  F.sign(-2.77,4.61,.24,6.71,.81,'バーガー看板',0x433930,fg);
  for(let i=0;i<3;i++)F.box(-2.81,3.46+i*.139,.59,7.12,.131,.36,[0xc94218,0xef7922,0xf7b735][i]);
  F.box(-5.73,2.12,.37,1.03,4.18,.59,0x704e41,13);
  F.sign(-3.2,1.75,.452,1.16,1.64,poster,frame)
 }
 Shops19.drive(g,F,star,door);
 driveLane12(g,U,F,t,star,brand,kiosk);
}
function driveLane12(g,U,F,t,star,brand,kiosk){
 const {w,a,d}=t;
 if(star){
  commercialYard12(g,U,4,3.39,49.8,30.11);
  parkingRow(g,...U.point(-15.31,10.55),a,5,.51);
  parkingRow(g,...U.point(16.3,10.55),a,5,.47);
  parkingRow(g,...U.point(21.2,-9.8),a,4,.33);
  lotLamp12(g,U,-15.06,9,a);
 }else{
  commercialYard12(g,U,-.47,2.29,38.3,43.4);
  parkingRow(g,...U.point(-18.92,-10.92),a,2,.4);
  parkingRow(g,...U.point(-16.01,16.63),a+pi,2,.4);
  parkingRow(g,...U.point(18.31,16.76),a+pi,3,.67);
  lotLamp12(g,U,16.06,-11,a);
  yardCross12(F,2.85,9.82,true,10);
 }
 const side=star?1:-1,mouth=star?12.37:-9.67;
 let lane=local(g,...U.point(mouth,0),a);
 if(star)g.line(...lane.point(0,-8.07),...lane.point(0,16.5),3.7,.091,0x7b8183,0);
 const start=star?-8.27:-9.37,end=star?15.88:16.66;
 for(let s of [-1,1])lane.line(s*1.69,start,s*1.69,end,.133,.116,ivory);
 for(let z of [start+2.31,end-2.04])yardArrow12(lane,0,z,side);
 lane.line(-1.39,side*-1.15,1.39,side*-1.15,.23,.135,ivory);
 // On the west side of the BK lot, use the corners of the surveyed one-way loop.
 if(!star){
  let row=OSM.roads.find(r=>r[0]===1563524633);
  if(row){
   let q=unpack(row[7]);
   for(let i=4;i<q.length;i++){
    let [x,z]=q[i-1],[X,Z]=q[i],b=atan2(Z-z,X-x);
    let l=local(g,x,z,b),span=hypot(X-x,Z-z);
    for(let s of [-1,1])l.line(-.12,s*1.29,span+.12,s*1.29,.097,.12,ivory)
   }
  }
 }
 const order=local(g,...lane.point(-side*2.13,star?-6.74:7.91),a+(star?pi:0));
 order.box(0,1.56,0,1.27,2.51,.29,0x272e2b);
 order.sign(0,1.69,.17,1.19,2.16,'メニューボード',0x242623);
 order.box(0,2.87,0,1.63,.13,.77,kiosk);
 order.box(0,.29,0,1.43,.47,.64,0x737679);
 // Pedestal, speaker grille and protective hoop by the order point.
 order.box(-.83,.88,.03,.31,1.53,.33,0x3c4143);
 order.box(-.83,1.57,.066,.4,.63,.39,kiosk);
 for(let j=0;j<6;j++)order.box(-.83,1.49+j*.044,.27,.28,.021,.033,0x171f24);
 order.box(0,.96,.46,1.55,.096,.112,0xdca832);
 for(let s of [-1,1])order.box(.71*s,.52,.46,.12,.92,.12,0xdaa32e);
 const sign=star?[-20.3,3165.5]:[158,3034.65],l=local(g,...sign,a);
 if(!overRoad(...sign,.48)){
  for(let s of [-1,1]){
   l.box(s*.51,3.33,0,.21,6.41,.31,0x545a57);
   l.sign(0,5.71,s*.256,2.77,2.77,brand,kiosk,ivory,s<0);
   l.sign(0,3.69,s*.257,3.18,.65,'DRIVE THRU',kiosk,ivory,s<0)
  }
  lightRail14(l,0,7.13,.24,2.81);
  l.box(0,5.71,0,2.81,2.81,.47,kiosk);
  l.box(0,3.69,0,3.29,.71,.47,kiosk);
  l.box(0,.31,0,1.6,.57,.78,0xa3a4a1,11)
 }
 for(let [x,z] of (star?[[-48,3172],[-8,3176]]:[[160.7,3033],[189,3060]])){
  if(overRoad(x,z,1.54))continue;
  let t=local(g,x,z,a);t.box(0,.164,0,2.27,.25,3.36,0xaaa89b,11);t.box(0,.423,0,2.12,.34,3.24,0x66834c);tree(g,x,z,4.19)
 }
}
