'use strict';
// REAL CITY 0.2.3 • 登戸駅生田緑地口・交通広場東側の商業街
// Atlas painting and UV helpers adapted by permission from Himeyama,
// nambu-simulator/app/shops.js (picture, cellUV). No third-party images.
// Tenant selection, sign designs and building models are original. See docs/plaza-shops.md.
window.PlazaShops=(()=>{
 const S=2048,GOTHIC='"Yu Gothic","Meiryo","Hiragino Sans",sans-serif',MINCHO='"Yu Mincho","Hiragino Mincho ProN",serif';
 const CELLS={
  maneki:[10,10,618,308],tetsu:[645,10,675,235],cycle:[1336,10,700,235],
  any:[645,265,400,244],en:[1061,265,347,209],bic:[1424,265,366,790],red:[1808,265,226,112],
  wan:[10,333,298,250],bar:[325,333,304,250],gin:[10,600,526,170],
  toriki:[554,600,486,170],foods:[1056,490,352,271],
  karaoke:[10,786,498,166],ajikoya:[526,786,524,166],inside:[1067,778,341,261],
  floorT:[1810,390,220,319],floorA:[1810,728,220,319],iroha:[435,970,608,146],cycleSmall:[1065,1055,320,288],
  map:[10,1136,297,767],nightline:[320,1136,726,330],grill:[1427,1074,597,246],
  fitness:[1065,1361,959,310],beer:[324,1482,400,421],curry:[740,1482,303,421],smallCat:[1065,1688,420,202],
  mono:[1501,1688,523,202]
 };
 const cellUV=name=>{
  const [x,y,w,h]=CELLS[name],e=1.5;
  return [(x+e)/S,1-(y+h-e)/S,(x+w-e)/S,1-(y+e)/S]
 };
 function picture(){
  const canvas=Object.assign(document.createElement('canvas'),{width:S,height:S}),g=canvas.getContext('2d',{alpha:false});
  const white='#fffdef',warm='#f9f2dd',black='#202126',red='#c92126',blue='#273868',claret='#bb162c',yellow='#ffd354';
  let ox=0,oy=0;
  const fill=(tint,x,y,w,h)=>{g.fillStyle=tint;g.fillRect(ox+x,oy+y,w,h)};
  const text=(words,x,y,size,ink,{font=GOTHIC,weight='bold',align='center',width}={})=>{
   Object.assign(g,{fillStyle:ink,font:weight+' '+size+'px '+font,textAlign:align,textBaseline:'middle'});
   g.fillText(words,ox+x,oy+y,width)
  };
  const bleed=(tint,w,h)=>fill(tint,-6,-6,w+12,h+12);
  const cell=(name,color,draw)=>{
   const [x,y,w,h]=CELLS[name];
   g.save();g.beginPath();g.rect(x-6,y-6,w+12,h+12);g.clip();ox=x;oy=y;bleed(color,w,h);draw(w,h);g.restore()
  };
  const circle=(x,y,r,ink,line=0)=>{g.beginPath();g.arc(ox+x,oy+y,r,0,2*Math.PI);if(line){g.lineWidth=line;g.strokeStyle=ink;g.stroke()}else{g.fillStyle=ink;g.fill()}};
  const path=(d,ink,border,width=5)=>{g.save();g.translate(ox,oy);let p=new Path2D(d);if(ink){g.fillStyle=ink;g.fill(p)}if(border){g.strokeStyle=border;g.lineWidth=width;g.stroke(p)}g.restore()};
  const fit=(s,x,y,w,h,c,font=GOTHIC,weight='bold')=>{
   g.save();g.font=weight+' 100px '+font;
   const m=g.measureText(s),adv=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,hi=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   g.translate(ox+x,oy+y);g.scale(w/Math.max(1,adv),h/Math.max(1,hi));g.fillStyle=c;g.textAlign='left';g.textBaseline='alphabetic';
   const b=g.measureText(s);g.fillText(s,b.actualBoundingBoxLeft,b.actualBoundingBoxAscent);g.restore()
  };
  g.lineJoin='round';g.lineCap='round';
  cell('maneki',white,()=>{
   // Gold flecks and a waving cat drawn specifically for this facade.
   for(let j=0;j<47;j++)circle(20+(j*19)%583,12+(j*83)%280,4+(j%4),'#f7de99');
   path('M69 170 Q43 146 56 105 L51 47 Q83 42 102 66 Q118 60 138 63 Q161 37 184 43 L181 102 Q200 152 162 176 L181 276 L63 276 Q32 224 69 170Z','#fffdf4','#845332',6);
   path('M67 69L88 80L68 96Z M155 78L171 59L166 92Z','#eea99e');
   path('M74 166 Q62 111 29 132 Q3 150 34 198 L71 219','#fff9ed','#875737',5);
   path('M72 122 Q84 109 94 121 M133 119 Q144 108 155 121 M95 139 Q105 152 116 135 Q125 151 136 139',null,'#663c28',6);
   circle(115,132,6,'#d5655a');circle(75,141,9,'#efb9aa');circle(158,141,9,'#efb9aa');
   fill(red,72,179,89,14);circle(117,204,14,'#eaba38');circle(117,204,14,'#855227',3);
   fit('カラオケ',223,32,332,76,'#e04a22');
   fit('まねきねこ',200,138,392,102,red);
   fill('#e2b54d',217,265,366,6)
  });
  cell('tetsu','#f5f5f0',(w,h)=>{
   fill(blue,0,0,105,h);text('4F',52,115,75,white,{font:'Arial'});
   fit('カラオケの鉄人',133,44,521,116,'#263061',MINCHO);fit('KARAOKE NO TETSUJIN',193,176,425,22,blue,'Arial')
  });
  const cycle=(x,y,r)=>{
   circle(x,y,r,'#fbfaf5',r*.095);fill(claret,x+r*.26,y-r*.77,r*.91,r*1.48);
   text('EN',x+2,y+1,r*1.09,'#fff',{font:'Arial'});text('C Y C L E',x,y+r*1.35,r*.36,'#fff',{font:'Arial'})
  };
  cell('cycle',claret,(w,h)=>{
   for(let j=0;j<154;j++)fill('rgba(18,12,18,'+(j*.005)+')',w-j*2.8,0,3,h);
   path('M559 235L597 116L658 133L713 84L734 235Z','#351e28');
   circle(599,134,46,'#e58868',12);circle(675,186,57,'#d28b74',10);
   path('M551 80L613 125L667 69L645 36M613 125L674 187 M551 80L590 69',null,'#efede6',8);
   cycle(56,74,36);text('CYCLE',200,70,49,white,{font:'Arial'});
   fit('ENJOY YOUR RIDE',27,138,464,63,white,'Arial')
  });
  cell('any','#f3efe6',()=>{
   path('M58 96L47 119L70 122L48 184L106 117L81 109L94 86Z','#6e477c');
   circle(90,64,15,'#754786');fit('ANYTIME',133,65,217,47,'#443748','Arial');fit('FITNESS',133,126,212,39,'#443748','Arial')
  });
  cell('en',claret,(w,h)=>cycle(w/2,h*.414,61));
  cell('bic','#52575d',(w,h)=>{
   for(let j=0;j<w;j+=16){fill('#74787d',j,0,3,h);fill('#343e45',j+4,0,3,h)}
   for(let j=0;j<h;j+=100)fill('#3c4043',0,j,w,4);
   const raised=(word,x,y,size)=>{
    text(word,x+5,y+9,size,'#302b32',{font:'Arial Black,Arial'});
    text(word,x-2,y-3,size,'#ff7361',{font:'Arial Black,Arial'});
    text(word,x,y,size,'#db161a',{font:'Arial Black,Arial'})
   };
   Array.from('SLOT').forEach((ch,j)=>raised(ch,80,90+j*145,150));
   Array.from('BIC').forEach((ch,j)=>raised(ch,258,115+j*204,203));
   path('M114 604L136 651L70 681L94 725L1 704L15 596L45 641Z','#df1e1c')
  });
  cell('red',red,()=>fit('B I C',20,21,187,67,'#ffd04a','Arial Black,Arial'));
  cell('wan','#262126',()=>{text('くいもの屋',149,36,32,warm,{font:MINCHO});fit('わん',50,67,200,120,white,MINCHO);fill(red,221,186,24,23);text('六 階',149,222,24,warm)});
  cell('bar',red,(w,h)=>{fill(white,9,9,w-18,h-18);text('格安ビールと鉄鍋餃子',151,41,25,red);fit('365',34,63,232,105,black,MINCHO);text('酒　場',150,200,43,red,{font:MINCHO})});
  cell('gin','#17181c',()=>{fit('目利きの銀次',49,29,420,95,white,MINCHO);fill('#a7352b',469,101,25,31);text('魚  河  岸   ・   登 戸 駅 前',251,148,17,white)});
  cell('toriki','#e6a62d',()=>{fit('鳥 貴 族',57,22,375,88,'#79311d',MINCHO);text('Y A K I T O R I',243,146,24,'#5d2917',{font:'Arial'})});
  cell('ajikoya','#3a2c25',()=>{fit('分 あじこや',100,17,315,104,'#ffedc0',MINCHO);text('沖縄料理　　登戸',266,145,22,'#ffd896',{font:MINCHO})});
  cell('karaoke','#ec4c27',()=>{fit('カラオケの鉄人',18,25,461,110,'#fdf2e0',MINCHO)});
  cell('floorT',white,()=>{fill(blue,0,0,220,70);text('4F',106,36,46,white,{font:'Arial'});text('カラオケ',110,151,40,blue,{font:MINCHO});text('の鉄人',110,232,52,blue,{font:MINCHO})});
  cell('floorA',white,()=>{path('M59 111L82 90L148 54L120 102L155 104L60 205L96 117Z','#673678');circle(153,42,20,'#653782');fit('ANYTIME',19,204,182,41,'#433143','Arial');fit('FITNESS',19,257,182,35,'#433143','Arial')});
  cell('iroha','#e1dbd2',()=>{fit('I R O H A　B L D G .',36,43,533,58,'#615652','Georgia,serif')});
  cell('smallCat','#fef5db',()=>{text('カラオケ',206,48,42,'#ee602b');fit('まねきねこ',40,81,340,94,red)});
  cell('cycleSmall',claret,(w,h)=>{cycle(w*.5,h*.37,70);text('NOBORITO',w*.5,h*.87,24,white,{font:'Arial'})});
  cell('mono','#222021',()=>{fit('カラオケの鉄人',39,38,441,103,'#fff9ea',MINCHO);text('K A R A O K E',261,172,23,'#faf5ee',{font:'Arial'})});
  cell('map','#312726',(w,h)=>{
   [[7,'鳥貴族',yellow],[6,'わん',white],[5,'365酒場',white],[4,'銀次',white],[3,'まねきねこ',yellow],[1,'あじこや',warm]].forEach(([f,t,c],i)=>{
    fill(i===2?red:i===4?'#8c311f':'#302a27',10,12+i*126,w-20,112);
    text(f+'F',53,68+i*126,37,c,{font:'Arial'});text(t,179,66+i*126,50,c,{font:MINCHO,width:173})
   })
  });
  cell('grill','#2e2623',(w,h)=>{for(let i=0;i<w;i+=15)fill('#64452f',i,0,7,h);fill('#3b2c29',45,39,w-90,h-78);fit('沖縄そば　島料理',78,76,w-156,85,warm,MINCHO)});
  cell('foods','#441f21',(w,h)=>{text('本日のおすすめ',176,35,32,warm);for(let i=0;i<5;i++){
    let x=7+68*i;fill(warm,x,74,61,178);Array.from(['焼 鳥','刺 身','生 麦','定 食','海 鮮'][i]).forEach((s,j)=>text(s,x+31,104+39*j,35,'#3a2719',{font:MINCHO}))
   }});
  cell('inside','#362c26',(w,h)=>{
   for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    let x=i*37+8,y=j*60+10;fill(['#768075','#d8a15e','#9c452a','#737353'][(i+j)%4],x,y+10,23,42);fill(warm,x,y+16,23,23);fill('#99734b',x,y+53,37,5)
   }
  });
  cell('nightline','#453b31',(w,h)=>{
   for(let j=0;j<18;j++){const x=j*40+8;fill('#735a45',x,30,16,291);fill('#947052',x+20,112,16,208)}
   for(let n=0;n<3;n++){let x=113+n*241;fill('#352b24',x-3,0,6,99);circle(x,121,32,'#ffdc8a');fill('#e29a4e',x-44,103,88,13)}
  });
  cell('fitness','#262528',(w,h)=>{
   for(let j=0;j<16;j++){fill('#56585e',j*72+11,38,4,h);fill('#393537',j*72+12,0,54,h)}
   for(let i=0;i<4;i++){let x=i*237+19;fill('#eadbd3',x,45,168,7);circle(x+84,239,51,'#94939b',6);circle(x+181,239,51,'#545866',6);fill('#b3aaaa',x+99,123,8,115);fill('#1e1a1b',x+74,118,58,14)}
  });
  for(let [key,bg,cap] of [['beer','#a5322f','生ビール'],['curry','#1d2120','お食事']])cell(key,bg,(w,h)=>{
   text(cap,w/2,73,56,white);circle(w/2,239,114,'#efe1bb');circle(w/2,239,99,'#a6552d');for(let i=0;i<17;i++)circle(w/2+73*Math.sin(i*2.3),236+57*Math.cos(i),21-(i%6),i%2?'#ffbf54':'#ef9040');
   fill(yellow,26,377,w-52,11)
  });
  return canvas
 }
 function create({T,scene,H,buildings,land}){
  const group=new T.Group();group.name='登戸駅 生田緑地口 / いろはビル・BIC・シーザービル';
  const rows=buildings?.buildings||buildings;
  if(!rows||rows[7009]?.[1][0]!==185.1||rows[5880]?.[1][0]!==170.8||rows[7051]?.[1][0]!==173.7)return {group,update(){}};
  const {sin,cos,atan2,hypot,max,min,round}=Math;
  const blocks=[],quads=[[],[],[]],m=new T.Matrix4,scale=new T.Vector3;
  const steel=0x414345,iron=0x2f3033,gray=0x7d7c79,cream=0xeee6d7,silver=0xbebcba;
  const occupancy=new Set();
  // Public-side local x runs left to right; z points outward from the wall.
  // Ground datum is shared by all faces of a building, not recomputed per window.
  function wall(id,end,start,shift=0){
   const [h,p]=rows[id],x0=p[2*end],y0=p[2*end+1],dx=p[start*2]-x0,dy=p[start*2+1]-y0,L=hypot(dx,dy);
   const u=dx/L,v=dy/L,theta=atan2(v,u),a=land?.foundation(p)?.datum??H(x0,y0);
   if(!occupancy.has(id)){globalThis.Storefronts?.skip?.add(p);occupancy.add(id)}
   const at=(x,y,z)=>[x0+u*x+v*(z+shift),a+y,-y0-v*x+u*(z+shift)];
   function box(x,y,z,w,d,r,c){
    if(w<=0||d<=0||r<=0)return;
    m.makeRotationY(theta);m.scale(scale.set(w,d,r));m.setPosition(...at(x,y,z));
    blocks.push([m.clone(),c])
   }
   // A quad and a return frame replace the upstream's deep, punched-out shop shell.
   function art(name,x,y,z,w,d,window=false){
    quads[id===7051?2:window?1:0].push([name,at(x-w/2,y-d/2,z),at(x+w/2,y-d/2,z),at(x+w/2,y+d/2,z),at(x-w/2,y+d/2,z)])
   }
   function board(name,x,y,w,d,z=.362,edge=0x484649,r=.069){
    box(x,y,z-r/2,w+.082,d+.077,r,edge);art(name,x,y,z+.004,w,d)
   }
   function mullion(x,y,z,w,h,parts=3,style=0){
    const glass=[[0x333a3c,0x414747,0x4d4c47],[0x686e6c,0x6e7473,0x737977],[0x838e92,0x526371,0x6a777b]][style];
    const frame=style===2?0x716862:0x3b3838;
    box(x,y,z,w,h,.084,frame);
    const band=(w-.096)/parts;
    for(let i=0;i<parts;i++){
     const a=x-w/2+.048+band*(i+.5),j=(i+round(y))%3;
     box(a,y,z+.049,band-.071,h-.115,.029,glass[j]);
     box(a,y+h*.31,z+.07,band-.073,h*.288,.015,[0x464e4d,0x969e9e,0x92a2a6][style]);
     if(style===2)box(a+.16*band,y,z+.081,.038,h-.075,.015,0xacb5b4)
    }
    box(x,y+h/2+.035,z+.011,w+.08,.07,.12,0x8d857e);
    box(x,y-h/2-.044,z+.019,w+.12,.09,.17,0xb1a89a)
   }
   function plinth(start,end,top=h,from=-.53,color=0xe0dace,z=.084){
    box((start+end)/2,(top+from)/2,z,end-start,top-from,.145,color)
   }
   function glowShop(x,w,detail,color){
    box(x,1.42,.16,w,3.11,.188,iron);
    let count=max(1,round(w/2.42)),t=w/count;
    for(let j=0;j<count;j++){
     const ax=x+(j+.5)*t-w/2;
     art(j===0?detail:'nightline',ax,1.384,.27,t-.08,2.421,true);
     box(ax,1.384,.317,.053,2.45,.056,color);
     box(ax+t*.5-.041,1.352,.329,.081,2.675,.128,color);
     box(ax,1.19,.324,t,.056,.06,color)
    }
    box(x,.088,.267,w,.198,.226,color);
    box(x,2.65,.294,w,.101,.238,color)
   }
   function rail(x,bottom,z,length,high,paint){
    const n=round(length/1.53);
    for(let i=0;i<=n;i++)box(x-length/2+i*length/n,bottom+.5*high,z,.058,high,.053,paint);
    for(let h of [0,.49,1])box(x,bottom+h*high,z,length+.051,.049,.071,paint)
   }
   return {L,h,at,box,art,board,mullion,plinth,glowShop,rail}
  }
  // シーザービル.  The rooftop terrace and sign are part of the measured envelope.
  {
   const {L,h,box,art,board,mullion,plinth,glowShop,rail}=wall(7009,3,2);
   plinth(0,L,h,-.36,0xdbc9af);
   for(let y of [3.57,7.23,10.83,14.47,17.95,21.61,24.8]){
    box(L*.5,y,.189,L+.036,.091,.13,y===10.83?0xa27257:0xab907b);
    box(L*.5,y-.099,.183,L,.097,.086,0xe2d1bb)
   }
   for(let x of [.58,4.416,8.197,11.886,15.95])box(x,12.76,.161,.026,17.43,.024,0xbaa791);
   // Two ranks of recessed sash windows and a stack of tenant light boxes at the right.
   for(let j of [0,1,2]){
    for(let i=0;i<3;i++){
     const x=2.734+i*3.838,y=9.086+j*3.62;
     mullion(x,y,.203,2.57,1.442,3,0);
     if(j===1&&i===1)art('inside',x+.41,y,.292,.61,1.14,true)
    }
   }
   for(const x of [2.3,6.14,9.92])mullion(x,5.305,.198,2.973,1.864,3,0);
   // Terracotta crown with slatted screening around roof machinery.
   box(8.46,21.103,.213,16.85,6.51,.093,0xae6741);
   box(8.46,20.08,.27,16.84,2.01,.081,0x735442);
   for(let i=0;i<5;i++)mullion(1.672+i*3.411,19.58,.336,3.03,1.603,4,0);
   for(let i=0;i<9;i++)box(8.39,21.176+.337*i,.321,16.771,.127,.113,0xbe7652);
   for(let x of [.38,7.64,15.41])box(x,22.55,.354,.132,3.19,.175,0x945635);
   box(L*.49,24.55,.184,.98*L,1.068,.034,0x956c58);
   rail(L*.5,22.2,.41,L-.43,2.9,0x833f2c);
   rail(L*.49,18.606,.461,L*.935,.953,0x4a4540);
   for(let x of [12.02,15.896])box(x,23.98,.368,.119,3.355,.263,steel);
   board('maneki',13.255,24.01,7.257,3.604,.609,0x94182a,.215);
   board('toriki',12.99,20.367,3.43,1.223,.528,0xa85132,.085);
   board('wan',13.12,16.379,3.72,2.758,.447);
   board('bar',13.12,12.592,3.72,2.718,.437,0x8a3d31);
   board('gin',7.405,9.171,6.948,2.33,.354);
   board('smallCat',13.119,8.459,3.727,1.555,.386,0x953b32);
   board('foods',13.124,10.081,3.608,1.53,.386,0x54342d);
   board('toriki',13.047,6.313,3.811,1.121,.389,0x514036);
   box(8.45,3.415,.23,16.93,.855,.263,0x443932);
   glowShop(5.09,9.741,'inside',0x5e3b28);glowShop(13.16,6.3,'nightline',0x3d3934);
   board('ajikoya',5.426,3.184,5.973,1.047,.493,0x36261f);
   board('map',14.65,1.925,1.176,2.954,.557);
   board('beer',2.13,1.148,.772,.929,.501,0x262628);
   board('grill',3.414,2.316,2.211,.721,.488);
   for(let x of [1.3,1.85,7.55,8.1])box(x,2.573,.49,.253,.481,.211,0xf3c468);
   box(.412,6.366,.24,.635,5.77,.38,0x918973)
  }
  // PLATEAU gives the corner as short chords; retain all of them.
  for(let i=3;i<17;i++){
   const a=wall(7009,i+1,i);
   a.plinth(-.015,a.L+.015,a.h,-.62,0xd6c5ad,.082);
   for(let h of [3.557,7.248,10.84,17.974,21.632])a.box(a.L/2,h,.174,a.L+.045,.114,.132,0xaa8e7a);
   a.box(a.L/2,21.74,.18,a.L+.041,6.48,.082,0xab6547);
   a.box(a.L/2,1.547,.17,a.L+.028,3.713,.08,0x614737)
  }
  {
   const a=wall(7009,18,17);a.plinth(0,a.L,a.h,-.55,0xd7c6ae);
   for(let j=0;j<5;j++)for(let i=0;i<2;i++)a.mullion(2.1+i*4.24,5.623+j*3.462,.205,2.63,1.71,3,0);
   a.glowShop(4.25,8.34,'nightline',0x5d412e)
  }
  // BIC's narrow slot hall is a separate footprint between the two buildings.
  {
   const {L,h,plinth,box,board,glowShop}=wall(7051,3,2);
   plinth(-.02,L+.024,h,-.517,0x585f68);
   for(let i=0;i<22;i++)box(.108+i*.18,7.791,.186,.077,9.047,.071,i%2?0x6d7780:0x404851);
   for(let y of [3.413,11.42,12.37,22.13])box(L/2,y,.217,L+.15,.118,.181,0x333a45);
   board('bic',L*.5,17.24,L-.137,9.244,.39,0x4b5158,.197);
   board('red',L*.5,3.313,L-.196,.919,.529,0x8b4422,.221);
   // The surviving letters identify the building. Do not light or populate the closed hall.
   box(L/2,1.31,.192,L-.205,2.955,.161,0x343940);
   for(let j=0;j<26;j++)box(L/2,.11+j*.102,.313,L-.507,.085,.087,0x686966);
   box(L/2,1.265,.371,.056,2.58,.028,0x353635);
   box(L/2,.121,.357,L-.146,.156,.083,0x272c32);
   for(let x of [.116,L-.116])box(x,1.691,.492,.162,3.51,.186,0x745434)
  }
  // いろはビル. One continuous wall across the nearly collinear two main edges;
  // the FamilyMart wraps these edges below y=3.85 and is still drawn by Storefronts.
  {
   const {L,h,box,art,board,mullion,plinth,glowShop,rail}=wall(5880,5,3,.028);
   plinth(.005,L-.005,h,3.859,0xd7cfc6);
   plinth(15.927,L-.025,3.817,-.474,0x463c37);
   box(.176,13.649,.195,.313,26.851,.207,0xa3978a);
   for(let y=.456;y<26.287;y+=.46){
    if(y>4.046)box(11.823,y,.162,23.16,.026,.031,0xc6beb6)
   }
   for(let x=.937;x<L-.734;x+=.947)box(x,16.19,.155,.024,17.11,.036,0xc7beb7);
   for(let y of [4.056,8.371,12.094,15.85,19.725,23.674]){
    box(11.995,y,.187,23.921,.096,.11,0xa9a39c);
    box(11.995,y+.091,.215,23.785,.074,.056,0xe9e0d5)
   }
   for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const x=4.59+j*7.98,y=10.013+i*3.885;
    mullion(x,y,.223,6.8,1.588,4,1);
    for(let delta of [-2.361,2.359])box(x+delta,y,.316,.098,1.481,.046,0x211f22)
   }
   box(9.65,6.289,.217,19.171,4.047,.178,0x3a3331);
   for(let i=0;i<10;i++)box(.268+i*.616,6.289,.32,.293,3.78,.083,0xa9947b);
   art('fitness',12.813,6.368,.316,12.531,3.639,true);
   board('any',8.608,6.257,5.157,3.434,.426,0x49403a);
   board('en',14.127,7.17,5.455,1.831,.42,0x312e2d);
   board('karaoke',12.133,10.021,4.734,1.467,.382);
   board('karaoke',5.206,10.021,3.184,1.467,.382);
   board('iroha',8.679,11.959,7.53,.87,.335,0xe2dad1);
   box(11.909,24.937,.197,23.49,3.92,.101,0xb9b8bb);
   for(let x of [.43,4.1,7.72,10.992,14.81,18.113,21.424])box(x,25.373,.289,.127,4.344,.112,0x5a5d64);
   board('tetsu',5.511,25.595,10.791,3.207,.47,0xd5d3cd,.193);
   board('cycle',16.164,25.595,10.337,3.254,.471,0xada7a4,.199);
   for(let i=0;i<5;i++){
    const x=2.411+4.22*i;
    box(x,27.372,.566,.053,.067,.731,0x64605e);box(x,27.319,.905,.376,.156,.214,0xeae3ce)
   }
   // A vertical tenant directory runs the full height of the entrance bay.
   box(18.729,14.03,.266,2.965,19.14,.193,0x4c4543);
   for(const [y,key] of [[6.019,'floorA'],[9.764,'floorA'],[13.721,'floorT'],[17.544,'floorT'],[21.507,'cycleSmall']]){
    board(key,18.667,y,2.567,3.511,.52,0x494246,.18)
   }
   plinth(20.251,L-.016,26.737,3.863,0x6a4f49,.171);
   for(let i=0;i<5;i++)mullion(22.199,6.45+i*3.88,.289,1.767,1.131,2,0);
   glowShop(20.031,8.156,'nightline',0x353030);
   board('mono',18.833,3.231,4.781,1.017,.44);
   board('cycleSmall',22.877,3.078,1.474,1.515,.453);
   rail(18.924,.142,.611,2.416,.942,0x6e6963)
  }
  {
   const {L,h,box,mullion,plinth,board}=wall(5880,3,2);
   plinth(.009,L-.009,h,-.349,0x694c4a);
   for(let j=0;j<6;j++){
    const y=2.021+j*3.938;
    mullion(4.422,y,.191,6.952,3.771,6,2);
    box(4.427,y+1.787,.269,7.379,.21,.12,0x5f5955)
   }
   for(let j=0;j<6;j++)box(1.276+j*1.201,12.008,.286,.048,23.667,.078,0xb1ada7);
   board('mono',4.157,25.162,6.951,1.793,.412,0x554748)
  }
  const geometry=new T.BoxGeometry(1,1,1),solid=new T.MeshStandardMaterial({roughness:.76,metalness:.06});
  const body=new T.InstancedMesh(geometry,solid,blocks.length);
  body.name='商業街 / 外装・窓枠・設備';body.castShadow=true;body.receiveShadow=true;
  const color=new T.Color();
  blocks.forEach(([matrix,tint],i)=>{body.setMatrixAt(i,matrix);body.setColorAt(i,color.setHex(tint))});
  body.instanceMatrix.needsUpdate=true;body.instanceColor.needsUpdate=true;body.computeBoundingSphere();
  group.add(body);
  const map=new T.CanvasTexture(picture());
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mats=quads.map((items,i)=>{
   const pos=[],uv=[],idx=[];
   for(const [name,a,b,c,d] of items){
    const [x0,y0,x1,y1]=cellUV(name),n=pos.length/3;
    pos.push(...a,...b,...c,...d);uv.push(x0,y0,x1,y0,x1,y1,x0,y1);
    idx.push(n,n+1,n+2,n,n+2,n+3)
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
   const material=new T.MeshBasicMaterial({map,side:T.DoubleSide});
   const mesh=new T.Mesh(g,material);mesh.name=i===2?'商業街 / 旧SLOT BIC・非発光':i?'商業街 / 店内':'商業街 / 看板';group.add(mesh);
   return material
  });
  scene.add(group);
  function update(night,enabled=true,camera=null){
   const p=camera?.position||camera;
   group.visible=!!enabled&&(!p||hypot(p.x-161,p.z+469,p.y-33)<610);
   mats[0].color.setScalar(night?1.076:.925);
   mats[1].color.setScalar(night?.87:.45);
   mats[2].color.setScalar(night?.142:.78)
  }
  update(false);
  return {group,update,counts:{blocks:blocks.length,signs:quads[0].length+quads[2].length,unlit:quads[2].length,interiors:quads[1].length,buildings:occupancy.size}}
 }
 return {create,picture}
})();
