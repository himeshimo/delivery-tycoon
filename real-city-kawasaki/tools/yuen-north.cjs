// Mukogaoka-yuen, wall-mounted north entrance lettering. Angled side faces,
// cast shadows, the ivory wall and the small white English plaque are in 3D.
// A hand-drawn 3:1 coordinate grid from user reference #6 is used for tracing.
// The source photograph and system fonts are not needed to generate this art.
'use strict';
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {glyph}=require('./odakyu-plates.cjs');
const dir=path.join(__dirname,'..','assets','station');
const p=(d,c='')=>'<path d="'+d+'"'+(c?' fill="'+c+'"':'')+'/>';
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
const place=(d,x,y,w,h)=>group('translate('+x+' '+y+') scale('+w/100+' '+h/100+')',p(d));

// The folded ribbon is dark burnished metal here, unlike the blue light box.
function symbol(){
 return p('M50 29Q89 21 162 56Q201 74 198 82L189 94Q146 61 53 30Z','url(#rim)')+
   p('M198 82Q191 116 141 148L151 174Q183 159 198 82Z','url(#fold)')+
   p('M112 51Q72 27 51 29C-5 40 81 146 151 174Q119 143 112 51Z','url(#front)');
}
function station(){
 const company=place(glyph['小'],223,77,68,48)+place(glyph['田'],304,76,60,50)+place(glyph['急'],378,76,64,49);
 // Vertical strokes are much heavier than the horizontal strokes on this wall.
 const ja=[
   // 向
   'M485 43H511L518 30H535L523 43H572V113Q572 120 566 120H534L532 115H553V48H502V120H485Z M507 61H549V100H507Z M522 66V95H535V66Z',
   // ヶ
   'M614 51L629 54L624 68H670V73H652Q651 112 609 119L610 115Q635 108 636 73H622Q614 86 599 90Q610 78 614 51Z',
   // 丘
   'M693 36L709 38Q744 36 757 28L768 38Q750 43 711 43V64H771V69H757V114H776V119H682V114H693Z M711 69V114H739V69Z',
   // 遊
   'M807 39L813 32Q825 40 831 56L816 65Q813 50 807 39Z M808 72H829V103Q836 115 869 115H904L900 121H856Q837 121 824 113L812 121L807 111L815 107V77H808Z',
   'M839 31H854V41H862V47H849V61H866V100Q866 108 859 108H846L844 104H853V66H849Q847 97 829 104L828 101Q837 90 837 47H831V41H839Z',
   'M869 31L884 34L882 41H903V46H879Q874 53 860 59L859 56Q868 47 869 31Z M868 57H901V62L892 74V80H903V85H892V100Q892 108 885 108H871L869 103H878V85H865V80H878V69H883L886 62H868Z',
   // 園
   'M932 35H1019V122H1003V118H948V122H932Z M948 40V113H1003V40Z',
   'M968 43H983V48H999V53H983V59H1002V64H949V59H968V53H952V48H968Z M953 68H998V87H982Q985 92 989 94L996 88L1001 94L994 98L1002 102V109Q991 106 983 100V109H968V99L950 107V102Q959 97 965 87H953Z M967 73V82H985V73Z',
   // 駅
   'M1053 35H1093V40H1086V52H1092V57H1086V67H1092V72H1086V83H1094V111Q1094 121 1086 121H1064V117H1078L1081 88H1053Z M1067 40V52H1074V40Z M1067 57V67H1074V57Z M1067 72V83H1074V72Z M1051 91H1057L1056 116H1048Z M1059 92H1063L1065 113H1060Z M1065 92H1069L1072 110H1068Z M1071 92H1075L1079 108H1075Z',
   'M1098 35H1141V75H1133Q1134 102 1145 119L1142 123Q1121 108 1118 75H1113Q1113 105 1092 122L1089 121Q1098 106 1098 73Z M1113 40V70H1126V40Z'
 ];
 return company+ja.map(d=>p(d)).join('');
}

// Individual serifed forms and advances from the lower line, including the
// single descenders of g and y on the narrow backing plate.
const roman={
 M:'M0 0H8L15 20L22 0H29V1H27V27H29V28H19V27H21V6L14 28H12L3 5V27H6V28H0V27H1V1H0Z',
 u:'M0 8H7V23Q7 29 14 24V9H12V8H20V27H22V28H14V26Q2 33 2 24V9H0Z',
 k:'M0 0H7V18L16 9H13V8H20V9H18L12 15L20 27H22V28H14L8 19L7 20V27H9V28H0V27H2V1H0Z',
 o:'M10 7C23 7 23 29 10 29C-3 29 -3 7 10 7Z M10 8.5C4.5 8.5 4.5 27.5 10 27.5C15.5 27.5 15.5 8.5 10 8.5Z',
 g:'M9 7Q14 7 16 9L20 7V10H17Q22 23 6 21Q2 24 9 24C28 23 21 35 10 35Q-6 35 3 28Q-1 24 4 21C-3 17 1 7 9 7Z M9 8.5C5 8.5 5 20 9 20C14 20 14 8.5 9 8.5Z M5 28Q0 34 10 34C19 34 21 28 13 28Z',
 a:'M2 13Q2 7 11 7Q18 7 18 14V26Q19 28 21 26L22 27Q17 31 13 26C-4 35 -4 17 12.5 16V12Q12.5 5 6 10Q9 17 2 13Z M12.5 17Q4 19 7 25Q9 28 12.5 25Z',
 '-':'M1 15H16V18H1Z',
 y:'M0 8H10V9H8L13 22L18 9H15V8H21V9H20L11 31Q8 37 3 34Q2 30 6 30L8 32L10 28L1 9H0Z',
 e:'M6 17C6 29 14 29 18 23L19 24C15 33 0 30 0 18C0 5 19 2 19 17Z M6 15H14C14 6 6 6 6 15Z',
 n:'M0 8H8V10Q20 3 20 13V27H22V28H13V27H15V13Q15 8 8 12V27H10V28H0V27H2V9H0Z',
 S:'M19 1V9H18C16 0 5 -1 5 5C5 11 22 11 22 20C22 28 14 31 4 27L2 29H1V19H2C4 29 17 29 17 23C17 17 1 17 1 8C1 0 8 -2 17 2L18 1Z',
 t:'M1 8Q7 6 8 1H9V8H14V10H9V24Q9 29 14 25L15 26Q4 34 4 25V10H1Z',
 i:'M0 8H8V27H10V28H0V27H2V9H0Z M5 -1C9 -1 9 5 5 5C1 5 1 -1 5 -1Z'
};
function english(){
 const xs=[574,606,629,652,676,697,721,744,767,791,808,832,856,877,0,918,942,959,981,998,1010,1031];
 return [...'Mukogaoka-yuen Station'].map((c,i)=>c===' '?'':group('translate('+xs[i]+' 144)',p(roman[c]))).join('');
}
const gradient=(id,a,b)=>'<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2968" height="400" viewBox="31 25 1116 150.4">'+
 '<defs>'+gradient('rim','#181c27','#3f4b5b')+gradient('fold','#48525c','#182431')+
 gradient('front','#1c3045','#132333')+gradient('ink','#161c28','#253141')+'</defs>'+
 '<g fill-rule="evenodd" fill="url(#ink)">'+symbol()+station()+group('translate(0 21.6) scale(1 .85)',english())+'</g></svg>';
async function build(){
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'odNorth.svg'),svg);
 const info=await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile(path.join(dir,'odNorth.png'));
 console.log('odNorth.png',info.width,info.height,info.channels);
}
if(require.main===module)build().catch(err=>{console.error(err);process.exitCode=1});
module.exports={svg};
