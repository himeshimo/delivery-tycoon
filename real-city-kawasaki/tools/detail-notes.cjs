const fs=require('fs'),{marked}=require('marked'),prefix='REAL-CITY-0.2.3-Detail1-';
const md=fs.readFileSync('docs/detail.md','utf8');
const header='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>REAL CITY 0.2.3 Detail 1 ｜ 登戸駅</title><style>body{background:#f5f4f0;color:#172e36;font:16px/1.9 "Yu Gothic UI",Meiryo,sans-serif;margin:auto;max-width:1000px;padding:4vw}a{color:#035f62}h2{margin-top:2em;border-top:2px solid #26847b;padding-top:.5em}li{margin-bottom:1em}table{background:white;border-collapse:collapse;width:100%}td,th{padding:.6em;border-bottom:1px solid #c8d6d1}img{width:100%;height:auto;border-radius:8px}h1{font-size:clamp(24px,4vw,34px)}code{overflow-wrap:anywhere}td:first-child{min-width:6em}th{background:#153c47;color:white;text-align:left}</style><body>';
for (const portable of [false,true]){
 const hero=portable?prefix+'Pair.jpg':'../evidence/detail/pair.jpg';
 let body=marked.parse(md).replace('<h2>', '<a href="detail-compare.html"><img src="'+hero+'" alt="店頭と駅出口を同じ方向から新旧比較"></a><h2>');
 if(portable)body=body.replaceAll('../'+prefix,prefix).replaceAll('detail-compare.html',prefix+'Compare.html').replaceAll('../evidence/side/plan.png',prefix+'Plan.png');
 fs.writeFileSync(portable?'work/dist/'+prefix+'Report.html':'docs/detail.html',header+body+'</body></html>')
}
fs.copyFileSync('evidence/side/plan.png','work/dist/'+prefix+'Plan.png');
fs.copyFileSync('work/dist/'+prefix+'Pair.jpg','evidence/detail/pair.jpg');
