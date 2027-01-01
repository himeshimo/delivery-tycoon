'use strict';
// JR Shukugawara southern entrance. Hand-traced vector geometry from the
// supplied reference #5. No raster sampling, font files or network access.
// Source landmarks (101,324) (536,245) (896,366) (896,398) (101,361).
// Inverse perspective along the baseline: for d=x-101 and r=435/360,
// u=2560*d/(795*r+(1-r)*d). Fit the roof line to symmetric shoulders;
// vertical scale is estimated from the corrected 136 px centre height.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const out=path.resolve(__dirname,'../work/art');
const W=2560,H=448;
const ink='#111522',green='#419953',white='#f4f7fb';
const p=(d,c='currentColor')=>'<path fill="'+c+'" fill-rule="evenodd" d="'+d+'"/>';
const line=(d,c,w)=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" d="'+d+'"/>';
const g=(tr,part,attr='')=>'<g transform="'+tr+'" '+attr+'>'+part+'</g>';
const place=(x,y,a,b,part)=>g('translate('+x+' '+y+') scale('+a+' '+b+')',part);
function flower(x,y,r,phase,kind){
 const PALE=['#fff7fd','#fcf3ff','#f5f3ff'],BODY=['#f5effb','#fbe9f3','#f2eaf9'];
 let parts='';
 for(let i=0;i<5;i++){
  const petal=p('M0 5Q-66 -39 -22 -99L-2 -84L15 -99Q62 -64 0 5Z',i%2?BODY[kind]:PALE[kind])+
   p('M0 5Q-25 -33 -19 -68Q-10 -50 -3 -38L-1 -69L3 -38L14 -63Q17 -39 0 5Z','#e8cadd')+
   line('M0 -3L-8 -37M2 -7L9 -34M-4 -5L-16 -26','#dba5c3',1.5);
  parts+=g('rotate('+(phase+i*72)+')',petal)
 }
 return place(x,y,r/100,r/100,parts+'<circle r="6.5" fill="#d794ad"/>')
}
function blossoms(){
 const blooms=[[54,331,18],[110,339,17],[148,316,32],[165,357,18],[148,376,17],
 [228,356,18],[275,372,18],[289,319,18],[334,381,18],[373,357,35],[373,428,18],
 [447,396,18],[554,409,18],[2053,438,18],[2144,399,18],[2210,375,18],[2229,413,18],
 [2259,305,35],[2278,368,18],[2297,338,18],[2334,361,18],[2345,321,18],[2387,301,18],
 [2429,328,18],[2452,314,14]];
 const flecks=[[81,359,41],[187,414,32],[195,337,108],[231,304,45],[326,274,52],[309,367,-39],
 [416,414,39],[436,350,50],[493,391,20],[461,448,83],[2093,377,30],[2148,360,71],[2177,277,34],
 [2181,436,-21],[2203,332,-36],[2240,370,31],[2311,298,-33],[2357,281,49],[2398,358,57],[2506,335,40]];
 return blooms.map(([x,y,r],i)=>flower(x,y,r,i*43+12,i%3)).join('')+
 flecks.map(([x,y,a])=>g('translate('+x+' '+y+') rotate('+a+')',p('M0 9C-8 7 -7 -5 -3 -9L0 -7L3 -9C7 -6 7 5 0 9Z','#fff6ff'))).join('')
}
function bridge(){
 let b='';
 for(let j=0;j<8;j++){
  const x=2339+j*28,y=377+.00119*(x-2445)**2;
  b+=line('M'+x+' '+y+'v32',white,2.2)
 }
 return b+line('M2326 394 Q2445 361 2564 394 M2326 410 Q2445 377 2564 410',white,4)+
 line('M2326 429 Q2445 396 2564 429',white,10)
}
// Hand-set, slanted condensed lettering on the orange stripe.
function nambu(){
 const paths={
 N:'M0 14V0H3L8 9V0H11V14H8L3 5V14Z',
 A:'M0 14L4 0H8L12 14H9L8 11H4L3 14ZM4.5 8H7.5L6 3Z',
 M:'M0 14V0H4L6 9L8 0H12V14H9.5V4L7 14H5L2.5 4V14Z',
 B:'M0 0H6Q13 0 10 6Q14 14 6 14H0ZM3 2.5V5.5H6Q10 4 6 2.5ZM3 8V11.5H6Q10 10 6 8Z',
 U:'M0 0H3V9Q5 14 8 9V0H11V10Q6 19 0 10Z',
 L:'M0 0H3V11H10V14H0Z',I:'M0 0H3V14H0Z',
 E:'M0 0H10V2.5H3V5.5H9V8H3V11.5H10V14H0Z'};
 let x=0,s='';
 for(const c of 'NAMBU LINE'){
  if(c===' '){x+=6;continue}
  s+=g('translate('+x+' 0)',p(paths[c],'#652e27'));x+=c==='I'?5:c==='A'||c==='M'?14:13
 }
 return g('translate(27 385) skewX(-13) scale(1.32 1.14)',s)
}
function base(){
 return p('M0 0H2560V448H0Z','#f3e857')+p('M0 337H2560V448H0Z','#eea35c')+
 p('M0 411H2560V448H0Z','#703331')+p('M675 0H1888V448H675Z','#f4f7fb')+
 nambu()+blossoms()+bridge()
}
// Linked JR symbol and the separate compact JR東日本 inscription.
function jr(){
 const sym='M0 14H9.6V25Q9.6 29.6 19 29.6T28.6 25V0H61C74 0 75.8 23 62.2 25L72 39H60L42 16H60.2C64.7 16 64.7 8.6 60.2 8.6H38.1V25C38.1 35 31 38.7 19 38.7S0 35 0 25Z';
 const strip=[
  'M0 5H8V16Q8 20 17 20T26 16V0H34V17Q34 27 17 27T0 17Z',
  'M38 0H66Q78 0 73 13Q77 15 76 27H68Q69 17 65 17H46V27H38ZM46 6V11H65Q69 8 65 6Z',
  'M80 1H96V-1H103V1H119V5H103V6H118V20H109L120 23V28L103 23V28H96V23L79 28V23L90 20H81V6H96V5H80ZM87 10V11H96V10ZM103 10V11H112V10ZM87 15V16H96V15ZM103 15V16H112V15Z',
  'M123 0H158V27H123ZM129 5V11H152V5ZM129 16V22H152V16Z',
  'M165 3H181V0H187V3H203V8H192L204 22L200 26L194 20V23H187V28H181V23H174V20L168 26L164 22L176 8H165ZM175 18H181V11ZM187 11V18H193Z'
 ];
 return g('translate(0 0)',place(810,222,3.08,3.07,p(sym))+
  place(837,358,.82,1.08,strip.map(d=>p(d)).join('')),'color="'+green+'"')
}
function japanese(){
 const top='M3 6H41V1H59V6H97V28H82V19H18V28H3Z';
 const inn='M26 20L39 24L36 30H93V42H72L70 47H92V98H78V95H54V98H40V47H55L57 42H37V30L31 41V98H16V60L8 68L1 51Q16 39 26 20ZM54 59V65H78V59ZM54 77V83H78V77Z';
 const river='M12 1L29 13L20 25L2 13ZM10 27L27 38L18 51L0 39ZM2 86Q13 73 20 55L32 63Q26 83 13 98ZM30 5H98V20H92V85Q92 98 82 98H59L56 82H74Q76 82 76 79V20H30ZM33 25H70V77H33ZM47 39V63H56V39Z';
 const field='M8 5H97V19H67L65 24H91V71H67V88Q67 98 57 98H42L39 88L32 95L20 86Q18 92 14 98L0 85Q8 76 8 46ZM23 19V46Q23 70 20 82Q30 76 32 70H26V24H48L50 19ZM41 37V42H76V37ZM41 53V58H76V53ZM34 71L46 77L42 83H50Q52 83 52 80V71Z M80 71L99 87L89 98L69 79Z';
 const station='M4 4H46V17H36V21H44V33H36V37H44V49H36V53H47L46 83Q50 72 50 48V5H94V53H85Q87 72 99 85L89 98Q74 85 71 54H65Q65 83 54 98L45 91Q43 98 35 98H24L21 89H17V72H15V92H10L8 96L0 92Q4 79 3 70L11 71V80L13 69H19L20 86H22L21 69H26L29 85Q33 85 33 81V80L30 81L27 69H32V65H4ZM18 17V21H24V17ZM18 33V37H24V33ZM18 49V53H24V49ZM65 19V39H79V19Z';
 return [p(top)+p(inn),p(river),p(field),p(station)].map((a,i)=>place(1094+118*i,219,.965,.97,a)).join('')
}
// Stroke silhouettes in a common 16-unit cap grid. Counters are true holes.
function latin(){
 const glyphs={
 S:[12,'M.2 10.8H3.5C3.8 14.8 12 13.5 8.4 10.4C6.8 9 0 10 .4 4.5C.6 -1.7 11.4 -1.8 11.7 4.9H8.4C8.3 2.1 3.8 1.9 3.7 4.2C3.4 7.1 12.4 5.2 12 11.4C11.8 17.9 .3 18.2 .2 10.8Z'],
 h:[10,'M0 0H3V6C6 3.3 10 4.1 10 8.6V16H7V9C7 6 3 6.2 3 9.2V16H0Z'],
 u:[10,'M0 5H3V12C3 14.6 7 14.3 7 11V5H10V16H7V14.8C5 17.2 0 17 0 12Z'],
 k:[10,'M0 0H3V8.6L6.5 5H10L6.1 9.3L10.5 16H6.8L4 11.2L3 12.3V16H0Z'],
 g:[11,'M7.9 6V5H11V15C11 22.3 1.5 22.5 .6 17H3.7C4.2 19 8.1 19.2 7.9 14.9C-2 21 -2.8 -1 7.9 6ZM3.2 10.4C3.2 15.3 8 15.3 8 10.4C8 5.6 3.2 5.6 3.2 10.4Z'],
 a:[10,'M.4 8.2Q.9 4.5 5.5 4.6Q10 4.6 10 8V14L10.5 16H7.4L7 15Q5 16.6 2.6 16.1C-1 15.6 -1.3 10.2 3.4 9.5L6.2 9Q8 8.5 6.5 7.3Q4 6.1 3.5 8.2ZM7 10.7C.2 11.9 3.5 15.9 6.6 13.2Q7.1 12.5 7 10.7Z'],
 w:[16,'M0 5H3L5 12.5L6.5 5H9.6L11.3 12.5L13 5H16L13 16H9.8L8 9L6.4 16H3Z'],
 r:[6,'M0 5H3V6.6Q4 4.7 6.4 4.7V7.8Q3 7.5 3 11V16H0Z'],
 t:[6,'M1.4 1.4H4.4V5H6V7.2H4.4V12.3Q4.4 13.8 6 13.6V16Q1.4 17 1.4 13V7.2H0V5H1.4Z'],
 i:[3,'M0 0H3V3H0ZM0 5H3V16H0Z'],
 o:[11,'M0 10.5C0 2.5 11 2.5 11 10.5C11 18.4 0 18.4 0 10.5ZM3.1 10.5C3.1 15.2 8 15.2 8 10.5C8 5.7 3.1 5.7 3.1 10.5Z'],
 n:[10,'M0 5H3V6.3C5 3.7 10 3.8 10 9V16H7V9C7 6 3 6.3 3 9.3V16H0Z']};
 let x=0,s='';
 for(const c of 'Shukugawara Station'){
  if(c===' '){x+=6;continue}
  let [w,d]=glyphs[c];s+=g('translate('+x+' 0)',p(d));x+=w+1.85
 }
 return place(1094,337,664/(x-1.85),3.21,s)
}
const panel='M0 336L1280 0L2560 336V448H0Z';
const svg=s=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="5120" height="896" viewBox="0 0 2560 448"><defs><clipPath id="gable">'+p(panel,'#fff')+'</clipPath></defs><g clip-path="url(#gable)">'+s+'</g></svg>');
async function build(){
 fs.mkdirSync(out,{recursive:true});
 const art=base(),letters=jr()+g('translate(0 0)',japanese()+latin(),'color="'+ink+'"');
 for(const [suffix,content] of [['',art+letters],['Base',art],['Type',letters]]){
  const file=path.join(out,'jrGable'+suffix+'.png');
  await sharp(svg(content)).resize(W,H).png({compressionLevel:9}).toFile(file);
  console.log(file)
 }
}
build().catch(err=>{console.error(err);process.exitCode=1})
