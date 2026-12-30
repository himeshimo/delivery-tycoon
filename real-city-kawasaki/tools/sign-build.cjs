// Generate full PNG signs using local Edge, node, playwright and sharp.
// No HTTP, screenshots of other sites, logo downloads or external typefaces.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {chromium}=require('playwright');
const base=path.resolve(__dirname,'..'),root=path.join(base,'work','sign-art');
function artwork(){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 const PI=Math.PI,cream='#fff9ea',white='#fff',green='#078144',blue='#005ba5',deep='#1c323b',gold='#ffc229';
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function line(p,ink,w=1,cap='round'){
  c.strokeStyle=ink;c.lineJoin=cap==='round'?'round':'bevel';c.lineCap=cap;c.lineWidth=w;c.stroke(new Path2D(p))
 }
 function blob(p,ink){c.fillStyle=ink;c.fill(new Path2D(p))}
 function disk(x,y,r,ink){c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=ink;c.fill()}
 function part(x,y,scale,fn){c.save();c.translate(x,y);c.scale(scale,scale);fn();c.restore()}
 // Optical bounding box alignment, independent horizontal & vertical fitting.
 function text(word,x,y,w,h,ink,font='bold 180px Meiryo',weight=0,tracking=0,skew=0,shadow=0){
  c.save();c.translate(x,y);c.font=font;c.textAlign='left';c.textBaseline='alphabetic';c.letterSpacing=tracking+'px';
  const m=c.measureText(word),H=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  c.scale(w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),h/H);
  c.transform(1,0,skew,1,-skew*H/2,0);
  c.translate(m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
  c.lineJoin='round';c.lineWidth=weight;c.fillStyle=ink;c.strokeStyle=ink;
  if(shadow){c.shadowOffsetX=shadow*.5;c.shadowOffsetY=shadow;c.shadowBlur=shadow;c.shadowColor='#130813b0'}
  c.fillText(word,0,0);c.shadowColor='transparent';
  if(weight)c.strokeText(word,0,0);c.restore()
 }
 const thick='900 180px "Segoe UI Black", "Arial Black",sans-serif',gothic='bold 180px "Yu Gothic"',serif='bold 180px "Yu Mincho"',word='bold 180px "Segoe UI"',cond='bold 180px "Bahnschrift"';
 function band(y,h,ink){rect(0,y,1200,h,ink)}
 function lifted(){
  const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,'#100c0615');g.addColorStop(.085,'#ffe4b003');
  g.addColorStop(.54,'#ffeff00a');g.addColorStop(.94,'#00000008');g.addColorStop(1,'#0f181c26');rect(0,0,1200,200,g)
 }
 function seven(){
  blob('M-54 -86H68L50 -48H-57Z','#ed8325');blob('M14 -44H57L-6 82H-46Z','#c7302b');
  rect(-69,-13,136,43,'#fffcf4');text('ELEVEN',-65,-9,130,33,'#00785b',thick,2)
 }
 function flowers(x,y,scale){
  part(x,y,scale,()=>{
   for(let j=0;j<5;j++){c.rotate(PI*.4);blob('M0 0Q-21 -18 -9 -27L0 -20 7 -29Q20 -19 0 0','#eda9b9')}
   disk(0,0,4,'#fffae6')
  })
 }
 function milk(){
  blob('M-80 -68L0 -98 80 -68 80 60 0 95 -80 60Z',white);
  blob('M-73 -63L0 -90 73 -63 73 55 0 87 -73 55Z',blue);
  blob('M-17 -44L17 -44 18 -14Q33 0 33 13L33 46Q33 53 26 53L-26 53Q-33 53-33 46L-33 13Q-32 0 -18 -14Z',white);
  rect(-21,-54,42,8,cream);line('M-23 11L24 11 M-23 35L24 35',blue,4)
 }
 function arches(){
  // Single hand-drawn ribbon with a low centre and angled ends.
  blob('M-96 74C-92 -94 -28 -116 0 -31C27 -119 92 -82 96 74L69 70C64 -66 20 -80 13 50L-13 50C-19 -76 -61 -73 -69 70Z',gold)
 }
 function egg(){
  disk(0,0,94,'#005aa8');disk(0,0,82,'#ffce1d');disk(0,0,74,'#f7f5ed');
  blob('M-65 6Q-40 -43 0 -36Q44 -36 67 6Q46 67 0 67Q-46 67-65 6','#0a4d84');disk(0,-13,48,'#fa581d');
  line('M-50 12Q0 48 50 12','#fdd63d',6)
 }
 function peach(){
  blob('M-1 -28Q-56 -75 -82 -21C-110 48 -43 88 0 71C45 90 102 36 75 -18Q52 -55 9 -30L-20 -5Z','#e62461');
  blob('M3 -39Q-48 -50 -58 -88Q-7 -93 3 -39M17 -47Q40 -93 80 -79Q64 -43 17 -47','#168754');
  line('M-16 61Q11 36 11 15Q11 0 3 -12',cream,4)
 }
 function leaf(){
  for(let i=0;i<4;i++){c.save();c.rotate(i*PI/2);blob('M-4 -4Q-67 -2 -64 -37Q-63 -62 -39 -65Q-5 -70 -4 -4',i===2?'#f9912b':'#00a672');c.restore()}
  line('M-8 8L-70 73','#fba632',8)
 }
 function cup(){
  line('M47 -15C98 -58 103 18 49 17',cream,10);
  blob('M-69 -38L57 -38Q56 37 8 45L-9 45Q-53 43-69 -38',cream);
  line('M-78 47Q0 85 78 47',cream,10);line('M-8 -55Q-19 -76 0 -87M16 -55Q4 -65 25 -92',cream,5)
 }
 function rail(){
  // Offset strokes evoke an operator monogram without using a supplied logo.
  blob('M-96 26L-62 26Q-59 48-39 48Q-21 48-21 24L-21 -67 11 -67 11 24C11 94 -90 95 -96 26M21 -67H54C111 -67 113 -1 79 12L107 64H69L40 4 40 -8H54C78 -8 76 -39 54 -39H21Z',c.fillStyle)
 }
 function wing(ink){
  blob('M-99 -25Q-54 -80 30 -41Q-18 -41-55 -2Q-68 15 -99 -25 M101 -40Q50 33 -34 40Q20 28 26 -11Q35 -49 101 -40',ink)
 }
 function jrGate(guide){
  const a=guide?green:white;
  if(guide){rect(0,0,1200,200,'#f3f4e6');line('M100 156L100 44 M49 98L100 43 151 98',green,23)}
  else {rect(0,0,1200,200,'#087d46');band(190,10,'#f8bd34')}
  part(guide?285:164,100,1.03,()=>{c.fillStyle=a;rail()});
  text('登戸駅',guide?461:357,39,guide?600:678,116,a,gothic,3,12);
  if(!guide)text('Noborito Station',417,158,548,24,a,word,0,8)
 }
 function station(key){
  const od=key.startsWith('od'),yuen=key==='odYuen',shuku=key==='jrShuku',whiteJR=key==='jrNoborito';
  if(!yuen&&!whiteJR)rect(0,0,1200,200,shuku?'#efeee9':'#eeefed');
  const brown='#312529',fg=yuen?brown:whiteJR?'#fffef4':'#19212b',tone=yuen?brown:blue;
  if(shuku){flowers(1146,47,1.62);flowers(1098,116,.90);flowers(1168,165,.72);flowers(38,166,.8)}
  if(od){
   part(159,72,1.12,()=>wing(tone));
   text('odakyu',54,115,202,43,tone,thick,1,-2,0,1)
  }else{
   part(162,92,1.12,()=>{c.fillStyle=whiteJR?'#30bf79':'#078144';rail()})
  }
  const jp=yuen?'向ヶ丘遊園駅':shuku?'宿河原駅':'登戸駅';
  const en=yuen?'Mukogaoka-yuen Station':shuku?'Shukugawara Station':'Noborito Station';
  const w=yuen?844:shuku?711:whiteJR?724:630;
  text(jp,722-w/2,18,w,112,fg,gothic,3,yuen?5:18,0,3);
  text(en,720-w*.43,148,w*.86,36,fg,word,0,3,0,2)
 }
 function design(key){
  if(key==='jrGate'||key==='jrGuide'){jrGate(key==='jrGuide');return}
  if(key.startsWith('od')||key.startsWith('jr')){station(key);return}
  const [title,bg,ink,top,bottom]=Signage.specs[key];
  rect(0,0,1200,200,bg);
  switch(key){
   case 'mcd':
    part(163,97,.94,arches);
    text(title,310,44,816,113,ink,thick,1,0,0,3);break;
   case 'seven':
    for(let j=0;j<3;j++)band(19+j*58,47,[top,'#c72535',bottom][j]);
    rect(481,0,238,200,bg);part(600,102,1.05,seven);break;
   case 'family':
    band(0,36,top);band(164,36,bottom);
    text(title,199,53,802,94,ink,thick,2,-5);break;
   case 'lawson':
    band(0,9,top);band(191,9,top);band(174,10,bottom);
    part(186,89,.805,milk);
    text(title,330,41,691,97,white,thick,0,12,0,3);
    text('S T A T I O N',562,145,227,21,cream,word);break;
   case 'kfc':
    for(let x of [0,99,1030,1129])rect(x,0,71,200,'#fff8f0');
    text(title,287,21,618,158,ink,'italic 900 180px Georgia',6,4,-.13,3);
    break;
   case 'yoshi':
    band(7,7,cream);band(186,7,cream);
    text('牛丼',80,61,172,72,ink,gothic,6);
    rect(301,37,4,126,ink);
    text(title,372,32,566,134,cream,serif,24,8,-.06);
    text(title,372,32,566,134,ink,serif,10,8,-.06);
    rect(996,43,151,114,'#24180e');
    text('B1F',1014,67,112,64,cream,cond,5);break;
   case 'matsu':
    band(181,19,'#005aa9');part(132,88,.86,egg);
    text('松屋',277,27,463,122,'#09377a',gothic,6,24,-.04,1);
    text('牛めし・カレー・定食',809,68,344,47,'#222',gothic,3,2);break;
   case 'gusto':
    band(184,16,'#f3af52');
    text('Café',78,35,284,65,cream,'italic bold 180px Georgia',0,0,-.115);
    text('レストラン',76,114,290,36,cream,gothic,4);
    line('M420 41L420 151',cream,3);
    text(title,485,28,607,124,white,gothic,6,-5,-.12,2);
    break;
   case 'life':
    disk(175,100,92,white);part(175,101,.89,leaf);
    text(title,318,28,512,132,ink,gothic,5,-4,-.12,2);
    text('LIFE',873,47,232,66,ink,thick,0,1,-.12);
    text('SUPERMARKET',860,127,247,25,ink,word,1,5);break;
   case 'bamiyan':
    band(4,7,bottom||ink);band(185,9,ink);
    part(134,102,.91,peach);
    text(title,265,46,671,111,ink,gothic,5,-3,-.07,1);
    text('中華',995,41,127,53,ink,serif,2,4);text('レストラン',971,114,182,39,ink,serif,2,3);break;
   case 'coffee':
    band(9,4,'#dcb787');band(187,4,'#dcb787');
    part(169,100,.84,cup);
    text(title,317,39,494,114,ink,serif,4,11);
    text('COFFEE',891,57,213,39,ink,'bold 180px Georgia',0,2);
    text('HOUSE',899,114,197,28,'#f2cd99',word,0,12);
    break
  }
  lifted()
 }
 const out={};
 for(const key of [...Object.keys(Signage.specs),'jrNoborito','jrGate','jrGuide','jrShuku','odNoborito','odYuen']){
  canvas.width=1536;canvas.height=256;c.scale(1.28,1.28);design(key);
  out[key]=canvas.toDataURL().split(',')[1]
 }
 // Compact square designs on both sides of perpendicular or freestanding boxes.
 for(const [brand,emblem] of Object.entries({seven,mcd:arches,lawson:milk,matsu:egg,life:leaf,family:()=>{
  rect(-102,-102,204,43,'#009b59');rect(-102,59,204,43,'#0064ad');
  text('FamilyMart',-90,-23,180,52,'#0064ad',thick,2,-4)
 }})){
  canvas.width=canvas.height=384;c.scale(1.92,1.92);rect(0,0,200,200,brand==='mcd'?'#c21f29':brand==='life'?white:Signage.specs[brand][1]);
  part(100,100,brand==='family'?1:.85,emblem);out[brand+'Mark']=canvas.toDataURL().split(',')[1]
 }
 return out
}
async function build(){
 const browser=await chromium.launch({channel:'msedge',headless:true});fs.mkdirSync(root,{recursive:true});
 try{
  const page=await browser.newPage({offline:true}),src=fs.readFileSync(path.join(__dirname,'sign-runtime.js'),'utf8');
  await page.addScriptTag({content:src});const files=await page.evaluate(artwork);
  const urls={},board=[];let i=0,j=0;
  for(const [name,data] of Object.entries(files)){
   const buf=await sharp(Buffer.from(data,'base64')).png({palette:true,colours:128,dither:0,effort:8}).toBuffer();
   urls[name]=buf.toString('base64');fs.writeFileSync(path.join(root,name+'.png'),buf);
   const square=name.endsWith('Mark');
   board.push({input:await sharp(buf).resize(square?104:536).png().toBuffer(),left:square?16+j++*124:16+(i%2)*552,top:square?968:16+Math.floor(i++/2)*106});
  }
  await sharp({create:{width:1120,height:1090,channels:3,background:'#929594'}}).composite(board).png().toFile(path.join(root,'index.png'));
  const output=src.replace('/* COMPILED SIGNS */{}',JSON.stringify(urls));
  fs.writeFileSync(path.join(base,'signage.js'),output);
  console.log('Texture set:',Object.keys(urls).length,'images;',output.length,'bytes')
 }finally{await browser.close()}
}
build().catch(e=>{console.error(e);process.exitCode=1});
