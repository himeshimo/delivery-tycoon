// Render local reference notes; capture the inspection sheets with real test frames.
'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
 const {marked}=await import(pathToFileURL(require.resolve('marked')).href);
 const dir='docs/',report=dir+'report.html',docs=fs.readdirSync(dir).filter(n=>n.endsWith('.md'));
 const html=fs.readFileSync(report,'utf8');
 const rewrite=s=>s.replace(/href="([a-z-]+)\.md"/g,'href="$1.html"');
 for(let d of docs){
  const text=fs.readFileSync(dir+d,'utf8'),title=text.split('\n')[0].replace(/^# /,'').trim();
  const source=marked.parse(text).replaceAll('<table>','<div class="list"><table>').replaceAll('</table>','</table></div>');
  let start=html.slice(0,html.indexOf('</header>')+9).replace(/<title>.*?<\/title>/,'<title>'+title+'</title>');
  let style='<style>td,th{text-align:left;vertical-align:top;white-space:normal;min-width:8em;line-height:1.7}td:last-child{min-width:14em}td:first-child{font-weight:600}code{font-size:14px}pre{overflow:auto;padding:18px;background:#20272e;color:#f1f5f9}h1{font-size:32px}p,ul,ol{max-width:86ch}p,li,td{overflow-wrap:anywhere}li{padding:3px 0}nav{margin-top:16px}</style>';
  const nav='<nav><a href="report.html">← 検証レポート</a><a href="../index.html">試遊する</a><a href="'+d+'">元の文書</a></nav>';
  fs.writeFileSync(dir+d.replace('.md','.html'),start+style+nav+rewrite(source)+nav+'</main></html>');
 }
 fs.writeFileSync(report,rewrite(html).replace('資料はUTF-8のMarkdownです。','各資料には編集用のMarkdownも同梱しています。'));
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1220,height:850},deviceScaleFactor:1.5});
  let images=0,links=0;
  for(let f of fs.readdirSync(dir).filter(n=>n.endsWith('.html'))){
   await p.goto(pathToFileURL(path.resolve(dir+f)).href);
   const refs=await p.evaluate(()=>[...document.querySelectorAll('a,img')].map(e=>e.getAttribute('href')||e.getAttribute('src')));
   for(const s of refs.filter(x=>x&&!/^(#|https?:)/.test(x))){assert(fs.existsSync(path.resolve(dir,s.split("#")[0])),f+' missing '+s);links++}
   const info=await p.evaluate(()=>({ok:[...document.images].every(i=>i.complete&&i.naturalWidth>0),count:document.images.length,width:document.documentElement.scrollWidth}));
   assert(info.ok&&info.width<=1221,JSON.stringify([f,info]));images+=info.count;
   if(f.endsWith('-sheet.html'))await p.screenshot({path:'evidence/'+f.replace('.html','.jpg'),quality:95,fullPage:true});
   if(f==='report.html'){
     assert(info.count>=28,info.count);
     assert(await p.locator('table').count()>=7);
     await p.setViewportSize({width:390,height:844});
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
     await p.setViewportSize({width:1220,height:850});
   }
  }
  console.log('checked files',docs.length,'links',links,'images',images)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})

