// Adapted from the centreline sample index of app/clear.js (Nambu Simulator).
// Only used for vegetation and added street furniture. No overhead catenary.
const ROWIndex=new Map();
function registerTrack(a,b,id){
 let d=dst(a,b);
 for(let j=0;j<=d;j++){
  let x=mix(a[0],b[0],j/d),z=mix(a[1],b[1],j/d),k=floor(x/6)*20000+floor(z/6);
  if(!ROWIndex.has(k))ROWIndex.set(k,[]);
  ROWIndex.get(k).push([x,z,railElevation(x,z,id)])
 }
}
function blocksTrack(x,z,h,r){
 let k=floor(x/6)*20000+floor(z/6),y=ground(x,z);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let p=ROWIndex.get(k+i*20000+j);
  if(p)for(let [u,v,t] of p)if((u-x)**2+(v-z)**2<(2.1+r)**2&&y+h>t-1.8&&y<t+4.3)return true
 }
 return false
}
