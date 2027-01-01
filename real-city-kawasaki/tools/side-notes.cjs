const fs=require('fs'),{marked}=require('marked'),prefix='REAL-CITY-0.2.3-Layout3-';
const body=marked.parse(fs.readFileSync('docs/side.md','utf8')).replace('../REAL-CITY-0.2.3-Layout3-Play.html','REAL-CITY-0.2.3-Layout3-Play.html');
const header='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>REAL CITY 0.2.3 | 登戸駅 配置修正</title><style>body{background:#f6f7f5;color:#223240;font:16px/1.9 "Yu Gothic UI",sans-serif;margin:auto;max-width:950px;padding:4vw}a{color:#00655b}h2{margin-top:2em;border-top:2px solid #26847b;padding-top:.5em}li{margin-bottom:1em}table{background:white;border-collapse:collapse;width:100%}td,th{padding:.4em;border-bottom:1px solid #c8d6d1}img{width:100%;height:auto}h1{font-size:clamp(24px,4vw,34px)}</style><body>';
for (const portable of [false,true]){
 let plan=portable?prefix+'Plan.png':'../evidence/side/plan.png';
 let page=header+body.replace('</h1>','</h1><a href="'+plan+'"><img src="'+plan+'" alt="今回の写真の向きに合わせた確認図"></a>')+'</body></html>';
 if(!portable) page=page.replace('REAL-CITY-0.2.3-Layout3-Play.html','../REAL-CITY-0.2.3-Layout3-Play.html');if(portable) page=page.replaceAll('../evidence/side/plan.png',plan).replaceAll('side-compare.html',prefix+'Compare.html').replace(/<a href="(reuse23|licenses)\.md">(.*?)<\/a>/g,'$2（ソース同梱版 docs/$1.md）');
 fs.writeFileSync(portable?'../'+prefix+'Report.html':'docs/side.html',page);
}
