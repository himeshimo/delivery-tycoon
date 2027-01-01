const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const tab=await b.newPage({offline:true,viewport:{width:1220,height:910},deviceScaleFactor:1.25});
 await tab.goto(pathToFileURL(path.resolve('../REAL-CITY-0.2.3-Report.html')).href);
 console.log(await tab.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));return [document.images.length,document.body.scrollWidth,[...document.links].filter(a=>a.hash && a.protocol=='file:'&&!document.querySelector(a.hash)).map(a=>a.href)]}));
 await tab.screenshot({path:'evidence/report.jpg',quality:91});
 await tab.goto(pathToFileURL(path.resolve('docs/comparison.html')).href);
 await tab.evaluate(async()=>{
 const row=items.map(([name,_,past,now],i)=>'<section><h2><b>0'+(i+1)+'</b>'+name+'</h2><div><img src="'+past+'"><img src="'+now+'"></div></section>').join('');
 document.head.innerHTML=`<style>body{background:#f6f7f4;color:#162d37;margin:0;font:16px "Yu Gothic UI",Meiryo,sans-serif}header{background:#152f3c;color:white;padding:20px 30px;display:flex;align-items:center;justify-content:space-between}header span{letter-spacing:.1em;color:#91decf;font:bold 18px Arial}h1{font-size:26px;margin:0}section{margin:14px 30px 0}div{display:grid;grid-template-columns:1fr 1fr;gap:12px}img{width:100%;display:block}h2{font-size:17px;margin:0 0 6px}b{font:bold 15px Arial;margin-right:12px;color:#128171}aside{margin:14px 30px 0}strong{border-top:4px solid #81939c;padding-top:6px;display:block}strong+strong{border-color:#128171;color:#007969}footer{font-size:13px;padding:16px 30px 22px;color:#45606a}</style>`;
 document.body.innerHTML='<header><h1>登戸駅と交通広場　｜　同じ視点からの比較</h1><span>REAL CITY　/　NOBORITO</span></header><aside><div><strong>0.2.2　Signs6</strong><strong>0.2.3　Noborito Station &amp; Plaza</strong></div></aside>'+row+'<footer>Microsoft Edge　｜　撮影時 1600 × 900　｜　© OpenStreetMap contributors　川崎市・PLATEAU・国土地理院　Himeyama 南武線シミュレーター 改変</footer>';
 await Promise.all([...document.images].map(i=>i.decode()));
 });
 await tab.screenshot({path:'../REAL-CITY-0.2.3-Preview.jpg',fullPage:true,quality:95});
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
