// Hand-drawn station artwork based on supplied reference photographs 2–4.
// Dimensions are optical estimates. Photo pixels and fonts are not part of the art.
const fs = require('node:fs'), path = require('node:path');
// Development dependency only. Prefer the local package, then the bundled runtime.
function rasterizer(){return require('sharp')}
const glyph = {
  '小':'M46 0H60V92Q60 100 52 100H28L24 88H43Q46 88 46 85Z M12 8H26Q24 72 0 93V70Q10 55 12 8M74 8H88Q92 52 100 67V90Q79 74 74 8',
  '田':'M0 1H92Q100 1 100 9V99H8Q0 99 0 91Z M14 12V43H43V12Z M57 12V43H86V16Q86 12 82 12Z M14 54V84Q14 88 18 88H43V54Z M57 54V88H86V54Z',
  '急':'M0 22Q17 15 28 1H77Q82 1 78 7L70 18H84Q92 18 92 25V65H3V55H78V46H5V36H78V32Q78 28 74 28H3L0 29Z M25 18H55L61 11H36Z M8 69H20Q20 90 0 99V85Q6 80 8 69 M25 69H38V85Q38 90 43 90H66V80L79 86V100H37Q25 100 25 90Z M45 69H57L65 84H52Z M78 69H91L100 94H88Z',
  '登':'M9 2H49L55 11L66 0L73 6L61 18L67 23L81 8L89 15L75 29L99 39L93 49Q66 39 48 14Q34 36 5 48L0 38L16 31L4 19L12 13L25 25L37 12H9Z |M28 30H72L83 40H17Z |M11 46H89V74H11Z M22 55V65H78V55Z |M21 75L32 73L37 89H63L69 73L80 76L75 89H98V99H2V89H26Z',
  '戸':'M0 2H100V14H0Z M12 24H94V72H82V66H24Q23 85 13 100L3 92Q12 79 12 55Z M24 35V55H82V35Z',
  '駅':'M2 2H44V11H32V19H42V27H32V35H42V43H32V51H45Q45 83 41 93Q39 100 30 100H19L17 90H28Q36 91 35 60H2Z M12 11V19H23V11Z M12 27V35H23V27Z M12 43V51H23V43Z M2 65H8L6 93L0 91Z M11 65L15 64L17 87L11 88Z M18 65L23 64L26 84L20 85Z M26 64L31 63L34 79L29 80Z M49 3H93V51H76Q80 74 100 91L93 100Q71 82 66 51H59Q59 85 48 100L40 92Q49 81 49 49Z M59 14V40H82V14Z'
};
const roman = {
  N:[18,'M1.3 20V0.5H2L14.5 19.5H15V0'],
  o:[16,'M13.5 13A6.1 6.5 0 1 1 1.3 13A6.1 6.5 0 1 1 13.5 13Z'],
  b:[16,'M1.5 0V20M1.5 13C1.5 4 13.5 4.2 13.5 13S1.5 22 1.5 13Z'],
  r:[10,'M1.5 6V20M1.5 12Q3 5.5 9 6.5'],
  i:[5.6,'M1.7 6V20M1.7 0V3'],
  t:[10,'M0 6.9H8M3 2V16Q3 20 8 19'],
  S:[18,'M14.1 5.8C14.1 -1.5 1.8 -1 1.8 5C1.8 11.3 14.7 8.2 14.7 14.8C14.7 21.2 1 21.8 1 14'],
  a:[16,'M2 10C2 5.2 12.4 5 12.4 9.5V19L14.5 19M12.4 10C12.4 13 1.4 10.5 1.4 16C1.4 21 10.5 20.4 12.4 16'],
  n:[15,'M1.4 6V20M1.4 11C2.8 5 12.2 4.8 12.2 11V20'],
  ' ':[7,'']
};
const P=(d,fill)=>'<path d="'+d+'"'+(fill?' fill="'+fill+'"':'')+'/>';
const box=(x,y,w,h,contents,ww=100,hh=100)=>'<g transform="translate('+x+' '+y+') scale('+w/ww+' '+h/hh+')">'+contents+'</g>';
// 100 × 100 per Kanji. Separate overlapping strokes with | and use subpaths for counters.
function letter(c,x,y,w,h,ink){
  if(!glyph[c])throw Error('Please supply a path for glyph['+c+'] before generating the plate.');
  const art=glyph[c].split('|').map(d=>P(d,ink)).join('');
  return box(x,y,w,h,'<g fill-rule="evenodd">'+art+'</g>');
}
function latin(word,x,y,w,h,ink,weight=2.4){
  let len=0,art='';
  for(const c of word){
    if(!roman[c])throw Error('Please supply [advance, stroke path] for roman['+c+'] at a cap height of 20.');
    const [advance,curve]=roman[c];
    if(curve)art+='<g transform="translate('+len+' 0)">'+P(curve)+'</g>';
    len+=advance;
  }
  return box(x,y,w,h,'<g fill="none" stroke="'+ink+'" stroke-width="'+weight+'" stroke-linejoin="round">'+art+'</g>',len-1,20);
}
const gradient=(id,a,b,side=false)=>'<linearGradient id="'+id+'" x2="'+(side?'1':'0')+'" y2="'+(side?'0':'1')+'"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
const defs=gradient('fold','#74bdf3','#124aab')+gradient('top','#197ac7','#01a2ef',true)+gradient('tail','#185bb1','#92cef8')+
  gradient('glass','#b3e0ff','#3d6ec0')+gradient('gleam','#6698d2','#1eabf8',true)+gradient('tip','#3165b0','#c5e5ff')+gradient('metal','#a5abad','#56616e');
function emblem(x,y,w,h,style){
  const [a,b,c]=style==='silver'?['metal','metal','metal']:style==='light'?['glass','gleam','tip']:['fold','top','tail'];
  return box(x,y,w,h,
    P('M10 1C26 -3 90 20 99 33Q101 37 96 44Q70 25 49 17L49 8Z','url(#'+b+')')+
    P('M99.6 34Q100 38 94 44Q84 57 62 72L72 87C83 93 102 46 99.6 34','url(#'+c+')')+
    P('M49 8Q22 -2 10 1C-28 7 51 82 74 87.5C62 78 49 35 49 8','url(#'+a+')'),100,88);
}
const logoText=(x,y,w,h,ink)=>box(x,y,w,h,letter('小',0,0,37,36,ink)+letter('田',44,1,39,35,ink)+letter('急',89,1,43,35,ink),132,36);
function svg(w,h,k,content){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w*k+'" height="'+h*k+'" viewBox="0 0 '+w+' '+h+'"><defs>'+defs+'</defs>'+content+'</svg>';
}
// Add new station paths to glyph/roman. Pass {name,english} to reuse the fascia.
function blue({name='登戸駅',english='Noborito Station',blank=false}={}){
  const letters=Array.from(name), area=Math.min(505,letters.length*155-82);
  const size=Math.min(80,area/letters.length*.96),gap=(area-size)/Math.max(1,letters.length-1);
  return svg(1070,200,3,
    P('M0 0H1070V200H0Z','#00a3ec')+
    P('M0 0H423Q406 46 379 81L0 90Z','#a1e1f6')+
    P('M0 71L379 81Q368 144 326 200H0Z','#13bafa')+
    P('M0 0H389Q390 43 379 81Q321 161 211 200H0Z','#fffef9')+
    emblem(33,43,110,102)+logoText(163,80,140,36,'#1263ad')+
    (blank?'':letters.map((c,i)=>letter(c,727-area/2+i*gap-(i===1&&letters.length===3?6:0),41,size,75,'#fff')).join('')+
    latin(english,535,138,Math.min(486,english.length*16.7),26,'#fff',2.65)));
}
function glass(){
  const ink='#28292d';
  return svg(830,200,3.2,emblem(1,3,176,191,'light')+logoText(201,70,199,63,'#5077c3')+
    letter('登',444,10,92,120,ink)+letter('戸',580,10,102,120,ink)+letter('駅',721,10,103,120,ink)+
    latin('Noborito Station',472,157,322,36,'#36373d',2.65));
}
function metal(){
  return svg(280,100,8,emblem(2,2,107,96,'silver')+logoText(128,32,150,37,'url(#metal)'));
}
async function generate(){
  const sharp=rasterizer();
  const dir=path.resolve(__dirname,'../work/art');
  fs.mkdirSync(dir,{recursive:true});
  for(const [name,source] of Object.entries({odGlass:glass(),odBlue:blue(),odMetal:metal()})){
    const info=await sharp(Buffer.from(source)).png().toFile(path.join(dir,name+'.png'));
    console.log(name,info.width,info.height,info.channels);
  }
}
module.exports={blue,glass,metal,glyph,roman};
if(require.main===module)generate().catch(e=>{console.error(e);process.exitCode=1;});
