// Regenerate from the project root using Node.js, Playwright and Microsoft Edge.
// Positions are metre coordinates from passage.js. Positive v is DOWN, matching
// the user sketch. The stair flights above the passage are cut away for clarity.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dir=path.resolve('evidence/entry');
const W=1800,H=1100;
const ink='#112c3b',slate='#476372',mist='#dbe4e7',teal='#01655c',blue='#045fa6',red='#ad3b0e',amber='#876019',white='#ffffff',paper='#f3f6f6';
const svg=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Yu Gothic UI,Meiryo,sans-serif"><title>登戸駅・高架下の店舗入口</title>`];
const add=s=>svg.push(s);
function label(x,y,s,sz=22,color=ink,b=650,align='middle'){
 add(`<text x="${x}" y="${y}" fill="${color}" font-size="${sz}" font-weight="${b}" text-anchor="${align}">${s}</text>`);
}
const box=(x,y,w,h,bg,stroke='none',r=0,sw=1)=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${bg}" stroke="${stroke}" stroke-width="${sw}"/>`);
const line=(p,col,w,d='',fill='none')=>add(`<path d="${p}" fill="${fill}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${d}" stroke-linejoin="round" stroke-linecap="round"/>`);
const badge=(x,y,number,color)=>{add(`<circle cx="${x}" cy="${y}" r="17" fill="${color}"/>`);label(x,y+7,number,21,white,750)};
function door(x,y,rot,size=1,col=red){
  add(`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size})">`);
  box(-26,-4,52,8,white);
  line('M -26 -6 v 12 M 26 -6 v 12',ink,3);
  line('M 0 26 V -11',col,6);
  line('M -11 -5 L 0 -21 L 11 -5 Z',col,1,'',col);
  add('</g>');
}
box(0,0,W,H,paper);box(0,0,W,117,ink);
label(49,46,'REAL CITY     /     KAWASAKI     +     NOBORITO                                      0.2.3',19,'#91d9cd',700,'start');
label(46,94,'登戸駅　高架下の店舗と駅入口',39,white,720,'start');
label(1750,73,'下河原踏切　←　横断通路　→　ロータリー',25,white,640,'end');
box(39,149,1148,790,white,mist,13,2);
box(1213,149,547,465,white,mist,13,2);
box(1213,634,547,305,white,mist,13,2);
box(77,183,113,44,teal,'none',6);label(134,213,'修正後',25,white);
label(209,215,'0.2.3 Layout 2',28,teal,700,'start');
label(1146,213,'店舗の位置と入口の向き',22,slate,650,'end');
box(1247,183,105,44,slate,'none',6);label(1300,213,'前回版',23,white);
label(1375,214,'0.2.3 Layout',26,slate,700,'start');

function plan(now) {
 const ox=now?572:1476,oy=now?474:363,scale=now?36:17.9;
 const X=u=>ox+u*scale, Y=v=>oy+v*scale;
 const rect=(x1,y1,x2,y2,col,st='none',w=1.6)=>box(X(x1),Y(y1),(x2-x1)*scale,(y2-y1)*scale,col,st,0,w);
 const doorAt=(u,v,rotation,muted=false)=>door(X(u),Y(v),rotation,now?1:.51,muted?slate:red);
 const stairs=(x1,x2,y1,y2,n)=>{rect(x1,y1,x2,y2,'#d2dde2',slate,1);for(let i=1;i<n;i++){
  const t=Y(y1+(y2-y1)*i/n);line(`M ${X(x1)} ${t} H ${X(x2)}`,'#7e939d',now?1.8:1)
 }};
 const floor='#e6edf0',well='#e2f3ff';
 // Axis of the footway along the open shop front at v=8.43-.102u.
 const a=now?77:1247,b=now?1149:1726;
 const mid=x=>Y(8.43)-.102*(x-ox);
 const dip=now?64:30;
 line(`M ${a} ${mid(a)-dip} L ${b} ${mid(b)-dip} v ${dip*2} L ${a} ${mid(a)+dip} z`,floor,1,'',floor);
 rect(11.55,-5.55,now?16:13.95,7.5,floor);
 if(now){
   rect(-9.12,-5.55,-1.69,4.28,well);
   rect(-5.19,6.32,11.64,8.43,floor);
   rect(-1.69,5.55,11.64,7.21,floor);
   rect(-8.85,-2.10,-5.51,5.5,'#5a7483');
   stairs(-7.57,-5.51,-2.1,5.5,20);stairs(-5.19,-1.77,4.28,6.32,6);
   rect(-5.18,-5.55,-1.8,-4.75,'#587583');label(X(-3.49),Y(-4.96),'ロッカー',17,white);
   rect(-1.69,-5.55,4.6,0,'#fff0c6','#c7a65e');
   rect(-1.69,0,4.6,5.55,'#ffdfc2','#c77240');
   rect(4.6,-5.55,11.68,5.55,'#d2eee5','#598e7f');
   badge(540,305,2,amber);badge(540,505,1,red);badge(768,305,3,teal);
   label(621,365,'日高屋',31);label(621,409,'小下がり側',20,amber);
   label(625,531,'吉野家',31);label(625,632,'メイン入口',22,red);
   label(588,571,'駅側の扉',18,slate);
   label(866,466,'スターバックス',28);label(866,501,'入口は2か所',20,teal);
   label(843,632,'吉野家の隣',21,teal);label(928,408,'通路側',21,teal);
   doorAt(-1.69,-2.49,90);doorAt(-1.69,2.48,90,true);doorAt(1.46,5.55,0);
   doorAt(7.52,5.55,0);doorAt(11.68,-2,-90);
   // Dashed route is the way to the upper station, not the camera itinerary.
   line('M 122 830 L 403 801 Q 440 798 440 765 V 380 Q 440 344 405 344 H 374 Q 337 344 337 380 V 541',blue,6,'11 10');
   line('M 325 532 L 337 553 L 349 532',blue,5);
   line('M 430 589 L 440 573 L 450 589',blue,5);
   line('M 281 455 v 87 m -8 -12 l 8 12 l 8 -12',white,3);
   label(276,439,'ES',17,white);
   label(330,305,'駅構内へ',20,blue);
   label(162,451,'中央口へ',22,ink);label(162,482,'上り階段',20,slate);
   line('M 218 464 H 246',slate,2.4);
   label(160,635,'小田急入口',23,blue);label(160,668,'下り階段',20,slate);
   line('M 225 650 H 234 V 693 H 375 L 386 678',blue,2.6);
   label(934,790,'ロータリー →',23,ink);
   label(158,798,'← 下河原踏切',21,ink);
   label(633,787,'横 断 通 路',25,ink);
   add('<g transform="translate(1090 479) rotate(90)">');label(0,0,'ロータリー側の通路',21,slate);add('</g>');
 }else{
   rect(-5.19,-5.55,4.63,5.62,well);rect(-5.19,5.55,-1.77,8.8,floor);
   rect(-11,-5.55,-5.19,0,'#fff0c6','#c7a65e');rect(-11,0,-5.19,5.55,'#ffdfc2','#c77240');
   rect(4.63,-5.55,11.68,5.55,'#d2eee5','#598e7f');
   stairs(-5.19,-1.77,4.28,6.32,6);rect(-1.61,1.23,1.59,6.43,slate);stairs(-.32,1.59,1.23,6.43,11);
   rect(.43,-5.53,4.07,-4.79,slate);
   label(1326,321,'日高屋',20);label(1326,419,'吉野家',20);
   label(1625,375,'スターバックス',16);
   label(1487,519,'← 踏切　　　横断通路　　　ロータリー →',17,slate);
   doorAt(-5.19,-2.49,-90);doorAt(-5.19,2.48,-90);doorAt(4.63,-2.43,90);doorAt(11.68,-2,-90);
 }
}
plan(true);plan(false);
label(610,909,'小田急入口の階段を下りると日高屋。奥で折り返すと、中央口への上り階段です。',22,ink);
label(1487,589,'前回は店舗の間に駅の通路がありました。',20,slate);
label(1246,683,'入口の変更点',27,ink,720,'start');
for(const [i,title,detail] of [
 [0,'吉野家','メイン入口は横断通路に面します。'],
 [1,'日高屋','階段を下りた小下がり側から入ります。'],
 [2,'スターバックス','吉野家の隣とロータリー側に入口があります。']
]){
 const y=733+i*77;
 badge(1265,y-6,i+1,[red,amber,teal][i]);label(1299,y,title,22,ink,680,'start');label(1298,y+30,detail,19,slate,530,'start')
}
door(86,993,90,.83);label(126,1001,'店舗入口',22,ink,650,'start');
door(321,993,90,.83,slate);label(362,1001,'吉野家の駅側の扉',22,ink,650,'start');
line('M 629 992 H 694',blue,5,'9 8');label(715,1001,'小田急線の中央口へ',22,ink,650,'start');
box(1037,978,39,27,'#e2f3ff','#97b9d2');label(1093,1001,'小下がり',22,ink,650,'start');
label(1334,1001,'ES　エスカレーター',22,ink,650,'start');
label(60,1060,'手描き図に合わせた配置の模式図です。地図上の方位と縮尺は示していません。区画の寸法と段差は推定で、上り階段の途中から先は省略しました。',20,slate,530,'start');
add('</svg>');
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'plan.svg'),svg.join('\n'));
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:W,height:H},offline:true});
  await page.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>'+svg.join('\n'));
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(dir,'plan.png')});
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
