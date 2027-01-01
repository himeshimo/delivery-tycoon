// Convert the supplied tracing work into offline textures and printable letter returns.
const sharp=require('sharp'),fs=require('fs'),path=require('path');
const base=path.join(__dirname,'..'),root=path.join(base,'work','art'),dst=path.join(base,'assets','station');
fs.mkdirSync(dst,{recursive:true});fs.mkdirSync(root,{recursive:true});
const files=['odYuen','odNorth','odGlass','jrWall','odBlue','jrGableBase','jrGableType','jrGable','stone'];
// Follow directed boundaries on the alpha mask. Each open polyline is simplified to subpixel error.
function lines(b,w,h){
 const stride=w+1,edges=new Map();
 function edge(a,c){if(!edges.has(a))edges.set(a,[]);edges.get(a).push(c)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let j=y*w+x,i=y*stride+x;
  if(b[j]<128)continue;
  if(!y||b[j-w]<128)edge(i,i+1);
  if(x===w-1||b[j+1]<128)edge(i+1,i+1+stride);
  if(y===h-1||b[j+w]<128)edge(i+1+stride,i+stride);
  if(!x||b[j-1]<128)edge(i+stride,i)
 }
 function simplify(v){
  const a=v[0],b=v.at(-1),x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y;
  let idx=0,max=.74**2;
  for(let i=1;i<v.length-1;i++){
   const u=v[i][0]-a[0],f=v[i][1]-a[1],t=l?Math.min(1,Math.max(0,(u*x+f*y)/l)):0;
   const d=(u-t*x)**2+(f-t*y)**2;if(d>max){idx=i;max=d}
  }
  return idx?simplify(v.slice(0,idx+1)).slice(0,-1).concat(simplify(v.slice(idx))):[a,b]
 }
 const loops=[];
 while(edges.size){
  let start=edges.keys().next().value,p=start,v=[];
  do{
   v.push([p%stride,Math.floor(p/stride)]);
   const list=edges.get(p),n=list.pop();
   if(!list.length)edges.delete(p);
   p=n
  }while(p!==start);
  if(v.length<10)continue;
  v.push(v[0]);v=simplify(v);
  if(v.length>=4)loops.push(v.flat())
 }
 return {w,h,loops}
}
async function stone(){
 let seed=486733;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const n=512,m=256,b=Buffer.alloc(n*m*3);
 for(let i=0;i<n*m;i++){
  const x=i%n,y=Math.floor(i/n),u=rnd();
  let d=(rnd()+rnd()-1)*29+(u<.041?-62:u>.962?67:0)+Math.sin(x/76)*3+Math.sin(y/18)*1.7;
  if(x===0||y===0)d=-74;if(x===1||y===1)d=43;
  [156,141,131].forEach((k,a)=>b[i*3+a]=Math.max(0,Math.min(255,k+d)))
 }
 await sharp(b,{raw:{width:n,height:m,channels:3}}).png().toFile(path.join(root,'stone.png'))
}
(async()=>{
 await stone();
 let pack={};
 for(let k of files){
  let src=path.join(root,k+'.png'),target=path.join(dst,k+'.png');
  if(!fs.existsSync(src))src=target;
  let pic=fs.readFileSync(src),{width:w,height:h}=await sharp(pic).metadata();
  if(src!==target)fs.writeFileSync(target,pic);
  if(k==='jrGable')continue;
  let png=await sharp(pic).png({palette:true,colours:256,dither:0,effort:7}).toBuffer();
  const a=pack[k]={w,h,png:png.toString('base64')};
  if(['odYuen','odNorth','odGlass','jrWall','jrGableType'].includes(k)){
   const {data,info}=await sharp(pic).resize(Math.min(w,1472)).ensureAlpha().extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
   a.sides=lines(data,info.width,info.height)
  }
  console.log(k,w,h,png.length,a.sides?.loops.length)
 }
 fs.writeFileSync(path.join(base,'station-art.js'),fs.readFileSync(path.join(__dirname,'plate-runtime.js'),'utf8').replace('/*ART*/{}',JSON.stringify(pack)))
})().catch(e=>{console.error(e);process.exitCode=1})
