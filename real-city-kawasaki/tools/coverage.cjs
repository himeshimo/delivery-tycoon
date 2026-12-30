// Regenerate the survey map from the release data. Requires Node, Playwright and Edge.
// All drawing commands use metres in the same coordinate system as the game.
// No map tiles or remote fonts. Run from the source directory: node tools/coverage.cjs
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..'),file=p=>path.join(dir,p);
const read=p=>JSON.parse(fs.readFileSync(file(p),'utf8').replace(/^\uFEFF/,''));
const {meta,roads,rails,areas,waterlines,points,tours}=read('data/osm.json');
const G=read('data/network.json').G.p,edge=meta.rightEdge,extent=read('evidence/extent.json');
const {buildings}=read('data/plateau.json'),platforms=read('data/east-osm.json').platforms.filter(t=>t.railway==='platform'&&t.x<1300);
assert.deepEqual(edge,extent.rightEdge);
assert.equal(platforms.length,2);
assert(tours.J.length>16&&tours.K.length>4&&G.length>16);
const W=2528,H=1646;
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1,offline:true});
  await page.setContent('<meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><canvas width="'+W+'" height="'+H+'"></canvas>');
  await page.evaluate(({edge,roads,rails,areas,waterlines,points,buildings,tours,platforms,extent})=>{
   const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false}),W=canvas.width,H=canvas.height;
   const navy='#132f39',green='#006c62',sub='#415e66',white='#ffffff',orange='#c04a1c',mint='#d6f3e7',seam='#006658';
   const ink={G:'#6650ae',J:'#d04e20',K:'#006990'};
   const jp='"Noto Sans JP","Yu Gothic","Meiryo","Hiragino Sans",sans-serif';
   const text=(s,x,y,size,weight=600,col=navy,align='left',rim=0,font=jp)=>{
    c.save();c.textBaseline='middle';c.font=weight+' '+size+'px '+font;c.textAlign=align;
    if(rim){c.lineWidth=rim;c.lineJoin='round';c.strokeStyle='#f9fbf8';c.strokeText(s,x,y)}
    c.fillStyle=col;c.fillText(s,x,y);c.restore()
   };
   function rect(x,y,w,h,col,r=0,outline=null,stroke=1){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();
    if(outline){c.lineWidth=stroke;c.strokeStyle=outline;c.stroke()}
   }
   function line(a,b,col,width=1,dash=[]){
    c.save();c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.restore()
   }
   function dot(x,y,r,col,ring=null,b=1){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill();if(ring){c.strokeStyle=ring;c.lineWidth=b;c.stroke()}
   }
   function label(x,y,w,h,word,col,bg=white,size=26){
    rect(x-w/2,y-h/2,w,h,bg,8);text(word,x,y+1,size,740,col,'center')
   }
   const km2=v=>(v/1e6).toFixed(2),ratio=(100*extent.addedArea/(extent.area-extent.addedArea)).toFixed(1);
   rect(0,0,W,H,'#f7f8f5');
   for(let i=0;i<3;i++)line([84+17*i,72],[100+17*i,39],i===2?orange:green,10);
   text('REAL CITY   0.2.2',165,56,34,800,green,'left',0,'Arial');
   text('川崎市 多摩区　／　地図の拡張範囲',545,56,30,600,sub);
   text('URBAN DETAIL & EXPANSION',2448,56,26,700,sub,'right',0,'Arial');
   line([80,100],[2448,100],navy,3);
   text('向ヶ丘遊園・登戸から宿河原へ',78,173,70,850);
   text('旧版',1374,171,28,650,sub);
   text(km2(extent.area-extent.addedArea)+' km²',1452,171,43,760,navy,'left',0,'Arial');
   text('→',1717,171,46,600,sub,'center');
   text(km2(extent.area)+' km²',1793,171,52,800,green,'left',0,'Arial');
   rect(2076,134,372,74,'#ddf1e9',13);
   text('+'+km2(extent.addedArea)+' km²   /   +'+ratio+'%',2262,172,30,750,green,'center',0,'Arial');
   const border=[[-1024,-1024],...edge,[-1024,1024]].flat(),east=edge.slice(1,-1).flat();
   const st=points.filter(p=>p.kind==='station'),jn=st.find(p=>p.ref==='JN14'),od=st.find(p=>p.ref==='OH18'),yu=st.find(p=>p.ref==='OH19'),sh=st.find(p=>p.ref==='JN13');
   const fun=points.find(p=>p.name==='船島踏切'),s1=points.find(p=>p.name==='宿河原第一踏切');
   const main={X:80,Y:246,w:1752,h:1168,scale:1752/3072,cx:512,cy:0};
   const inset={X:1876,Y:332,w:572,h:386,scale:1.46,cx:1035,cy:-80};
   function map(box,zoom){
    const {X,Y,w,h,scale:s,cx,cy}=box,px=x=>X+w/2+(x-cx)*s,py=y=>Y+h/2-(y-cy)*s;
    function points(p,close=false){
     const path=new Path2D();path.moveTo(px(p[0]),py(p[1]));
     for(let i=2;i<p.length;i+=2)path.lineTo(px(p[i]),py(p[i+1]));if(close)path.closePath();return path
    }
    const stroke=(p,color,width,dash=[])=>{
     c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke(p);c.setLineDash([])
    };
    const fill=(p,color)=>{c.fillStyle=color;c.fill(p,'evenodd')};
    const within=(x,y,r=70)=>!zoom||Math.abs(x-cx)<w/(2*s)+r&&Math.abs(y-cy)<h/(2*s)+r;
    const outer=points(border,true),inner=points(east,true);
    c.save();c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.rect(X,Y,w,h);c.clip();rect(X,Y,w,h,'#eef1ef');
    c.save();c.clip(outer);fill(outer,'#faf9f4');fill(inner,'#d4f3e5');
    for(const a of areas){
     const area=points(a.p,true);for(const hole of a.holes||[])area.addPath(points(hole,true));
     fill(area,a.kind==='water'?'#abd8eb':'#b7d499')
    }
    for(const r of waterlines)stroke(points(r.p),'#91c9df',Math.max(2.6,(r.width||(r.kind==='river'?13:4))*s));
    const b1=new Path2D(),b2=new Path2D();
    for(const [,p] of buildings)if(within(p[0],p[1]))(p[0]<=1024?b1:b2).addPath(points(p,true));
    fill(b1,zoom?'#d1d4cc':'#dcded7');fill(b2,zoom?'#95ccbb':'#a8d6c6');
    if(zoom){stroke(b1,'#bac2b8',.8);stroke(b2,'#8abfad',.8)}
    const classes=[new Path2D(),new Path2D(),new Path2D()];
    for(const r of roads){
     if(r.tunnel)continue;
     const ix=/^(motorway|primary|secondary|trunk|tertiary|primary_link)$/.test(r.kind)?2:/^(residential|living_street|unclassified|road)$/.test(r.kind)?1:0;
     classes[ix].addPath(points(r.p))
    }
    const [small,street,major]=classes;
    stroke(small,'#b5bcb8',zoom?2.4:.92);stroke(small,'#fefefc',zoom?1.7:.56);
    stroke(street,'#a8b2ab',5.95*s);stroke(street,'#fff',4.25*s);
    stroke(major,'#c2a46c',12*s);stroke(major,'#f6db98',9.25*s);
    if(zoom)for(const p of platforms){fill(points(p.p,true),'#718893');stroke(points(p.p,true),navy,1)}
    const rr=new Path2D();for(const r of rails)if(!r.tunnel)rr.addPath(points(r.p));
    stroke(rr,white,zoom?7.3:6);stroke(rr,'#34505b',zoom?5.0:4.4);
    stroke(rr,white,zoom?1.85:1.45,[9,7]);
    const seamline=points([1024,-1024,1024,1024]);
    stroke(seamline,white,7);stroke(seamline,seam,4,[15,10]);
    const keys=zoom?['K']:['G','J'];
    for(const k of keys){
     const p=tours[k],path=points(p),z=zoom?12:9;stroke(path,white,z+6);stroke(path,ink[k],z);
     for(let i of [0,p.length-2])dot(px(p[i]),py(p[i+1]),zoom?10:8,ink[k],white,3.6);
     let length=0,next=zoom?78:127;
     for(let i=2;i<p.length;i+=2){
      const A=px(p[i-2]),B=py(p[i-1]),dx=px(p[i])-A,dy=py(p[i+1])-B,d=Math.hypot(dx,dy);
      if(length+d>next){
       const t=(next-length)/d;
       c.save();c.translate(A+dx*t,B+dy*t);c.rotate(Math.atan2(dy,dx));
       c.beginPath();c.moveTo(-4,-4.6);c.lineTo(3,0);c.lineTo(-4,4.6);c.lineWidth=3;c.strokeStyle=white;c.stroke();c.restore();
       next+=zoom?125:177
      }length+=d
     }
    }
    c.restore();
    if(!zoom){
     stroke(outer,'#5e7479',4.5);stroke(points(east),green,6);
     rect(px(inset.cx)-inset.w*s/inset.scale/2,py(inset.cy)-inset.h*s/inset.scale/2,inset.w*s/inset.scale,inset.h*s/inset.scale,'transparent',4,navy,2.4);
     label(237,302,262,56,'0.2.1　既存範囲',navy,white,27);
     label(1588,1122,294,59,'0.2.2　東側の拡張',white,green,27);
     label(px(1024),302,269,54,'旧東端　X = 1,024 m',green,white,24);
     text('多　摩　川',px(653),py(794),30,740,'#27779b','center',7);
     text('JR 南武線',px(1537),py(-180),26,750,navy,'center',6);
     text('小田急小田原線',px(-795),py(-88),25,740,navy,'center',6);
     text('二ヶ領本川',px(345),py(-439),24,700,'#226c88','center',6);
     const tag=(at,dx,dy,name,ref)=>{
      const x=px(at.x),y=py(at.y),u=x+dx,v=y+dy,l=dx<0?'right':'left';
      line([x,y],[u,v],navy,2.5);
      text(name,u+Math.sign(dx)*8,v-10,38,840,navy,l,9);
      text(ref,u+Math.sign(dx)*9,v+25,23,700,sub,l,6,'Arial')
     };
     tag(jn,48,-61,'登戸駅','JN 14  /  OH 18');
     tag(yu,-52,-8,'向ヶ丘遊園駅','OH 19');
     tag(sh,82,-130,'宿河原駅','JN 13');
     for(const p of [jn,od,yu,sh]){dot(px(p.x),py(p.y),13,navy,white,4);dot(px(p.x),py(p.y),5,white)}
     dot(px(fun.x),py(fun.y),6.5,white,navy,3);
     text('船島踏切',px(fun.x)+13,py(fun.y)-22,24,780,navy,'left',6);
     const markers=[['G',-143,146],['J',394,-111]];
     for(const [key,x,y] of markers)label(px(x),py(y),49,47,key,white,ink[key],30);
     text('N',1760,300,35,800,navy,'center',0,'Arial');
     const north=new Path2D('M1760 330 L1736 407 L1760 390 L1784 407 Z');fill(north,navy);
     const half=new Path2D('M1760 340 L1760 385 L1776 397 Z');fill(half,white);
     const x=1478,y=1370;
     for(let i=0;i<4;i++)rect(x+i*125*s,y,125*s,11,i%2?white:navy,0,navy,1.5);
     for(let i of [0,2,4])text(i===4?'500 m':String(i*125),x+i*125*s,y-21,25,720,navy,'center');
    }else{
     label(px(1024),Y+32,114,44,'旧東端',green,white,22);
     line([px(sh.x),py(sh.y)],[px(sh.x)+52,py(sh.y)-65],navy,2.6);
     dot(px(sh.x),py(sh.y),11,navy,white,4);
     text('宿河原駅',px(sh.x)+57,py(sh.y)-75,30,810,navy,'left',7);
     text('宿河原第一踏切',px(s1.x)-3,py(s1.y)+40,21,700,navy,'right',6);
     dot(px(s1.x),py(s1.y),6,white,navy,3);
     label(px(1056),py(-147),46,44,'K',white,ink.K,28);
     rect(X+14,Y+h-60,139,47,'#ffffffed',4);
     line([X+30,Y+h-30],[X+30+50*s,Y+h-30],navy,6);
     text('50 m',X+30,Y+h-46,19,700,navy)
    }
    c.restore()
   }
   map(main,false);
   const side=inset.X;
   line([side,246],[2448,246],green,6);
   text('宿河原駅周辺',side,292,37,810);
   text('拡大図',2448,292,26,700,sub,'right');
   map(inset,true);
   text('旧東端は駅の基準点から約 3 m 東。',side,761,30,710);
   text('ホームの東端と駅前の店が並ぶ通りを',side,811,28,560,sub);
   text('つなぎ、駅の先まで移動できる。',side,854,28,560,sub);
   line([side,917],[2448,917],green,5);
   text('走行ルート',side,971,37,810);
   text('中心線の長さ',2448,971,24,620,sub,'right');
   const distance=p=>{let m=0;for(let i=2;i<p.length;i+=2)m+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return Math.round(m).toLocaleString('en-US')+' m'};
   const legend=[['G','向ヶ丘遊園 → 登戸','既存の駅間ルート'],['J','登戸 → 宿河原','東側へ続く新ルート'],['K','宿河原駅前商店会','東から西へ走行。拡大図に表示']];
   legend.forEach(([k,title,desc],i)=>{
    const y=1051+i*139;
    label(side+29,y+13,58,56,k,white,ink[k],32);
    text(title,side+79,y,29,760);
    text(distance(tours[k]),2448,y,29,750,ink[k],'right',0,'Arial');
    text(desc,side+80,y+46,24,560,sub);
    if(i<2)line([side,y+91],[2448,y+91],'#c3d2cd',1.6)
   });
   line([80,1450],[2448,1450],navy,2.5);
   const ly=1507;
   const legendLabel=(x,name)=>text(name,x+69,ly,26,640,navy);
   for(let [x,col,sz,key] of [[81,'#f0cf83',12,'主要道路'],[333,'#adbcb8',8,'その他の道路'],[642,'#34505b',9,'鉄道'],[815,'#90cbe5',15,'水域・水路'],[1084,'#abc993',16,'公園・緑地'],[1369,green,5,'旧東端']]){
    line([x,ly],[x+50,ly],col,sz,key==='旧東端'?[12,7]:[]);
    if(key==='鉄道')line([x,ly],[x+50,ly],white,3,[8,6]);if(key==='その他の道路')line([x,ly],[x+50,ly],white,4);
    legendLabel(x,key)
   }
   text('最大幅 3,072 m　／　南北 2,048 m',2448,ly,29,730,sub,'right');
   text('地図　© OpenStreetMap contributors　／　ODbL 1.0　　www.openstreetmap.org/copyright　　　建物　川崎市・国土交通省 Project PLATEAU 川崎市 2022 年度版を加工　／　CC BY 4.0',80,1567,23,540,sub);
   text('地図上の道路・鉄道幅と駅記号は見やすさのため調整。面積と距離は局所平面座標で計算。背景の建物は PLATEAU 原典の外周。',80,1608,23,510,sub);
  },{edge,roads,rails,areas,waterlines,points,buildings,platforms,tours:{...tours,G},extent});
  const img=await page.locator('canvas').screenshot({type:'png'});
  const target=file('evidence/coverage.png');fs.writeFileSync(target,img);console.log(W,H,img.length)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
