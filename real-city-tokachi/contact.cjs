const sharp=require('sharp'),fs=require('fs');
const {chosen}=require('./views/poses.json');
async function make(files,w,cols,to){
 const h=Math.round(w*9/16),images=[];
 for(let [i,name] of files.entries()){
  images.push({input:await sharp('views/'+name+'.jpg').resize(w,h).toBuffer(),left:(w+3)*(i%cols),top:(h+3)*Math.floor(i/cols)})
 }
 await sharp({create:{width:(w+3)*cols-3,height:(h+3)*Math.ceil(files.length/cols)-3,channels:3,background:'#14242c'}}).composite(images).jpeg({quality:92}).toFile(to)
}
(async()=>{
 for(let i of [0,8,16]){
  await make(chosen.slice(i,i+8).flatMap(n=>['pre-'+n+'d','post-'+n+'d','post-'+n+'c','post-'+n+'a']),272,4,'scan'+i+'.jpg')
 }
 await make(['post-62d','post-47d','post-44c','post-45d','post-3d','post-63c'],1000,2,'店舗と標識.jpg');
 await make([59,60,55,61].flatMap(n=>['pre-'+n+'d','post-'+n+'d']),820,2,'重点4地区.jpg');
 await make(['post-49a','post-49c','post-51d','post-50c','post-52a','post-52c','post-53d','post-53a'],960,2,'橋梁.jpg');
 await make(['post-0d','post-54d','post-55d','post-56d','post-57d','post-58d'],960,2,'駅構内.jpg');
})().catch(e=>{console.error(e);process.exitCode=1})
