const sharp=require('sharp'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chosen,list,buttons}=require('./views/poses.json');
const available=new Set(list.map(x=>x.name));
const labels={c:'DRIVER',d:'STREET',a:'AERIAL'};
const pair=(id,view)=>['pre-'+id+view,'post-'+id+view];
async function make(files,w,cols,to){
 const h=Math.round(w*9/16),images=[],gap=4,bar=w<400?22:37;
 for(const [i,name] of files.entries()){
  assert(available.has(name),'Missing capture for '+name);
  const [,release,key,view]=/^(pre|post)-(\d+)([cda])$/.exec(name);
  const id=Number(key),number=String(chosen.indexOf(id)+1).padStart(2,'0');
  const left=(w+gap)*(i%cols),top=(h+bar+gap)*Math.floor(i/cols);
  const source=sharp('views/'+name+'.jpg');
  const meta=await source.metadata();
  assert.equal(meta.width,1536);assert.equal(meta.height,864);
  const title=buttons[id][1].replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const caption=`<svg width="${w}" height="${bar}" xmlns="http://www.w3.org/2000/svg">
   <rect width="100%" height="100%" fill="#122932"/>
   <g font-family="Arial,sans-serif" font-size="${w<400?10:16}" font-weight="bold">
    <text x="10" y="${bar*.68}" fill="${release==='pre'?'#bcccd6':'#9eeaca'}">${release==='pre'?'0.1.5':'0.1.6-station'}</text>
    <text x="${w<400?48:90}" y="${bar*.68}" fill="#edf7f6">${number}  /  ${title}</text>
    <text x="${w-10}" y="${bar*.68}" text-anchor="end" fill="#bdcfd4">${labels[view]}</text>
   </g></svg>`;
  images.push({input:Buffer.from(caption),left,top});
  images.push({input:await source.resize(w,h).png().toBuffer(),left,top:top+bar});
 }
 await sharp({create:{width:(w+gap)*cols-gap,height:(h+bar+gap)*Math.ceil(files.length/cols)-gap,channels:3,background:'#07161c'}})
   .composite(images).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile(to);
}
(async()=>{
 assert.equal(available.size,144);
 for(const i of [0,8,16]){
  await make(chosen.slice(i,i+8).flatMap(n=>[...pair(n,'c'),'post-'+n+'d','post-'+n+'a']),320,4,'scan'+i+'.jpg');
 }
 await make([44,24,59,12].flatMap(n=>pair(n,'c')),960,2,'運転席比較.jpg');
 await make(['post-44c','post-45d','post-47d','post-48c','post-12d','post-13d'],1000,2,'店舗と標識.jpg');
 await make([37,60,46,13].flatMap(n=>pair(n,'d')),900,2,'重点4地区.jpg');
 await make([49,52].flatMap(n=>[...pair(n,'c'),...pair(n,'a')]),960,2,'橋梁.jpg');
 await make([0,28,55,58].flatMap(n=>pair(n,'d')),960,2,'駅構内.jpg');
 await make([4,39].flatMap(n=>[...pair(n,'d'),...pair(n,'a')]),960,2,'空港.jpg');
})().catch(e=>{console.error(e);process.exitCode=1});
