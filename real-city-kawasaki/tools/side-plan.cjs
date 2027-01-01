const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dir=path.resolve('evidence/side');
const W=1600,H=1120;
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
box(0,0,W,H,paper);box(0,0,W,118,ink);
label(47,41,'REAL CITY     /     NOBORITO     +     ODAKYU',20,'#8bdfcd',680,'start');
label(44,90,'登戸駅　駅構内から③を出る向き',38,white,720,'start');
label(1550,73,'↑　今回の写真の正面',27,white,640,'end');
box(38,151,1524,822,white,mist,14);
box(86,262,1430,183,'#edf2f3');box(86,445,201,402,'#edf2f3');
box(855,445,233,401,'#e5f3fb');
box(755,218,427,42,'#e0e5e4',slate);box(976,218,161,42,white,slate);
label(844,206,'フェンス',22,slate);label(1057,206,'白い扉',22,slate);
for(let j=0;j<12;j++)line('M '+(766+j*16)+' 220 v38',slate,2);
line('M1056 218 v41',slate,3);
label(201,329,'ロータリー側出口',25,teal);label(1371,329,'踏切側出口 ②',25,teal);
line('M 970 369 H 119 M970 369 H1483',teal,7);
line('M 139 353 L 115 369 L 139 385 M1462 353 L1486 369 L1462 385',teal,7);
label(561,340,'左へ',26,teal);label(1149,340,'右へ',26,teal);
label(708,410,'写真の正面を横切る通路',22,slate);
box(287,445,285,401,'#d1ede7','#6fa99d');
box(572,445,283,191,'#ffdfc4','#de8d55');box(572,636,283,210,'#fff0c5','#c69746');
label(429,628,'スターバックス',30);label(429,668,'入口は２か所',21,teal);
label(712,546,'吉野家',35);label(712,496,'正面入口',19,red);label(712,590,'駅側の扉 →',21,red);
label(712,749,'日高屋',34);label(712,789,'小下がり',21,amber);
door(713,445,180);door(428,445,180);door(287,720,90);door(855,573,-90);door(855,733,-90);
for(let i=0;i<6;i++)line('M885 '+(471+13*i)+' h174','#9fb2c0',2);
line('M970 815 V366',blue,7,'13 11');line('M957 404 L970 383 L983 404',blue,7);
line('M888 455 L1053 455 L970 631 Z','none',0,'','#0865a821');
add('<circle cx="970" cy="632" r="18" fill="#00569e" stroke="white" stroke-width="4"/>');
line('M 970 599 l-10 14 h20 Z',blue,3,'',blue);
label(963,894,'駅構内から進む',25,blue);
label(1160,490,'③　階段の出入口',26,blue,660,'start');
label(1160,533,'青い案内と店舗案内板',21,slate,560,'start');
line('M1141 488 H1083 L1053 463',blue,2);
label(1160,633,'今回の視線 ↑',26,blue,660,'start');
label(1160,674,'左手に吉野家',22,slate,580,'start');
label(1160,713,'手前に日高屋',22,slate,580,'start');
line('M 1140 625 H996',blue,2);
label(185,591,'ロータリー',20,teal);label(185,624,'側の通路',20,teal);
label(432,895,'横断通路と広場側の両方から入る',20,slate);
label(65,1032,'逆向きの確認',25,ink,720,'start');label(303,1032,'③から駅構内へ下りると、右手に吉野家の駅側の扉、その奥に日高屋。',25,blue,660,'start');
label(65,1080,'写真とご説明に基づく模式図です。撮影位置・店の寸法・階段の段数は概略で、方位や距離を示す地図ではありません。',21,slate,530,'start');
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
