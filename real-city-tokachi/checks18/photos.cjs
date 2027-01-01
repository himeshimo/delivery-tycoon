// Use the application screenshots listed in views/poses.json, without re-rendering the map.
'use strict';
const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict');
const poses=JSON.parse(fs.readFileSync('views/poses.json'));
async function sheet(file,mode,frames){
 const layers=[];
 const width=850,height=478,caption=54;

 for(const [j,idx] of frames.entries()){
  for(const [k,side] of ['pre','post'].entries()){
   const src='views/'+side+'-'+idx+mode+'.jpg';
   const name=poses.buttons[idx][0].replaceAll('&','&amp;').replaceAll('<','&lt;');
   const txt=poses.versions[side];
   const top=(height+caption)*j,left=width*k;
   const label=Buffer.from(`<svg width="850" height="54" xmlns="http://www.w3.org/2000/svg">
   <text font-size="22" font-family="Meiryo" x="18" y="36" fill="#eff8f5">${name}</text>
   <text font-size="19" font-family="Arial" x="830" y="35" text-anchor="end" fill="${k?"#92efc9":"#c0d1d3"}">${txt}</text></svg>`);
   layers.push({input:label,top,left},{input:await sharp(src).resize(width,height).toBuffer(),top:top+caption,left});
  }
 }
 await sharp({create:{width:width*2,height:(height+caption)*frames.length,channels:3,background:'#13272d'}})
 .composite(layers).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile(file);
}
(async()=>{
 assert.equal(poses.versions.post,'0.1.9');
 assert.equal(poses.chosen.length,20);
 const ids=poses.chosen;
 await sheet('信号比較.jpg','d',ids.slice(0,4));
 await sheet('街区俯瞰.jpg','a',[0,4,8,11,12,16].map(k=>ids[k]));
 await sheet('沿道比較.jpg','c',ids.slice(4,8));
 await sheet('商店比較.jpg','d',ids.slice(8,16));
 await sheet('住宅と街路.jpg','d',ids.slice(16,20));
})().catch(e=>{console.error(e);process.exitCode=1});
