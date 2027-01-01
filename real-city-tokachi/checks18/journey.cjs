// Actual Edge screenshots from the barrier, platform and boarding walk tests.
'use strict';
const sharp=require('sharp'), path=require('node:path'), fs=require('node:fs');
const root=process.argv[2], assert=require('node:assert/strict');
const frames=[
 ['walk/north-paid','北口から入場','1・2番線の改札内から階段へ'],
 ['walk/north-landing','踊り場','中間の水平部を通過'],
 ['walk/north-platform','ホーム到着','1・2番線のホームへ上がる'],
 ['walk/south-platform','南口からの往復','反対側は3・4番線のホームへ'],
 ['walk/up-entry','上り専用','緑の進入表示側から踏段へ'],
 ['walk/north-upMid','自動搬送','移動キーを離して上る'],
 ['walk/north-downMid','下り専用','地上階の改札に戻る'],
 ['walk/south-exit','改札外へ','南口側から屋外に出る'],
 ['boarding/gate','搭乗口3','待合室から緑の誘導灯へ'],
 ['boarding/fixed','固定通路','突き当たりで斜め左へ'],
 ['boarding/pier','可動搭乗橋','赤い通路を下る'],
 ['boarding/door','機体の乗降口','入口を越えると接続を開始']
];
(async()=>{
 const digest=require('crypto').createHash('sha256').update(fs.readFileSync('REAL-CITY-TOKACHI-0.1.9-R.html')).digest('hex');
 for(const key of ['walk','boarding']){
   const status=JSON.parse(fs.readFileSync(path.join(root,key+'.status')));
   assert(status.code===0&&status.sha256===digest);
 }
 const w=862,h=486,p=22,step=h+98,width=2*w+3*p,height=6*step+130;
 const layers=[],bg='#10242d';
 const caption=(top,left,svg)=>layers.push({top,left,input:Buffer.from('<svg width="'+(left?w:width)+'" height="95" xmlns="http://www.w3.org/2000/svg"><g font-family="Meiryo, sans-serif" fill="#eff6f7">'+svg+'</g></svg>')});
 caption(17,0,'<text x="24" y="33" font-size="20" fill="#81d4be">REAL CITY　/　TOKACHI　0.1.9-R</text><text x="22" y="80" font-size="33" font-weight="bold">帯広駅と空港を歩く</text><text x="1740" y="78" font-size="19" text-anchor="end">Edge　 /　 W キー・右ドラッグによる徒歩試験</text>');
 for(const [i,[file,title,label]] of frames.entries()){
   const top=126+Math.floor(i/2)*step,left=p+(i%2)*(w+p);
   layers.push({top,left,input:await sharp(path.join(root,file+'.jpg')).resize(w,h).toBuffer()});
   caption(top+h,left,'<text x="0" y="42" font-size="23" fill="#8bdcc5">'+String(i+1).padStart(2,'0')+'</text><text x="49" y="42" font-size="23" font-weight="bold">'+title+'</text><text x="307" y="42" font-size="19" fill="#c0cdd6">'+label+'</text>')
 }
 await sharp({create:{width,height,channels:3,background:bg}}).composite(layers).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile('views/airport19r/journey.jpg');
 console.log(digest,frames.length)
})().catch(e=>{console.error(e);process.exitCode=1});
