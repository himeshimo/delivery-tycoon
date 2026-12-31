// Use the application screenshots listed in views/poses.json, without re-rendering the map.
'use strict';
const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert/strict');
const poses=JSON.parse(fs.readFileSync('views/poses.json'));
async function sheet(file,mode){
 const layers=[];
 const width=850,height=478,caption=54;
 const frames=poses.chosen.slice(0,8);
 for(const [j,idx] of frames.entries()){
  for(const [k,side] of ['pre','post'].entries()){
   const src='views/'+side+'-'+idx+mode+'.jpg';
   const name=poses.buttons[idx][0];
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
 assert.equal(poses.versions.post,'0.1.7-R');
 for(const [from,to] of [['city','広域地図'],['station','住所詳細']])fs.copyFileSync('views/maps/'+from+'.jpg',to+'.jpg');
 await sheet('地形比較.jpg','c');
 await sheet('地形俯瞰.jpg','a');
})().catch(e=>{console.error(e);process.exitCode=1});
