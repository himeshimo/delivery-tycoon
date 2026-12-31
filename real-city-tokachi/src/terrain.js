// Adapted with permission from Himeyama/nambu-simulator, app/terrain.js
// Terrain.node and mesh interpolation. Coordinates are metres east and south.
const DEM_H=(()=>{
 const {nx,nz,d,unit,extra,first}=DEM,delta=Int8Array.from(atob(d),c=>c.charCodeAt(0));
 let H=new Float32Array(nx*nz),j=0,n=0;
 for(let k=0;k<nz;k++){
  let v=first[k];H[n++]=v*unit;
  for(let i=1;i<nx;i++){
   let a=n-k-1;
   v+=extra[j]?.[0]===a?extra[j++][1]:delta[a];H[n++]=v*unit
  }
 }
 return relief17r.terrain(H)
})();
function datum18(x,z){
 const {nx,nz,step}=DEM,u=clamp((x-DEM.x)/step,0,nx-1),v=clamp((z-DEM.z)/step,0,nz-1);
 const i=min(nx-2,floor(u)),k=min(nz-2,floor(v)),n=k*nx+i,s=u-i,t=v-k,h=DEM_H,p=h[n+1],q=h[n+nx];
 return s+t<=1?h[n]+(p-h[n])*s+(q-h[n])*t:h[n+nx+1]*(s+t-1)+q*(1-s)+p*(1-t)
}
function ground(x,z){return typeof Levees18==="undefined"?datum18(x,z):Levees18.surface(x,z)}
const landscapes=[],groundTiles=[];
const artwork={},decoded=[stonesReady15];
function prepareImage(data){
 const im=new Image;im.src='data:image/png;base64,'+data;decoded.push(im.decode());return im
}
for(const [k,v] of Object.entries(ART))artwork[k]=prepareImage(v);
for(const v of SOIL)landscapes.push(prepareImage(v));
function terrain(){
 const {nx,nz,step}=DEM;
 let ms=landscapes.map(im=>{
  let map=new T.Texture(im);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return groundMaterial(map)
 });
 function drawTile(i,j,I,J,num){
  let p=[],uv=[],idx=[],width=I-i+1;
  for(let k=j;k<=J;k++)for(let l=i;l<=I;l++){
   let x=DEM.x+step*l,z=DEM.z+step*k,n=p.length/3;
   p.push(x,DEM_H[k*nx+l]-.083,z);uv.push(l/(nx-1),num?1-(k-960)/(nz-961):1-k/960);
   if(k<J&&l<I)idx.push(n,n+width,n+1,n+1,n+width,n+width+1)
  }
  if(typeof Cuts18!=='undefined')Cuts18.clip(p,uv,idx);
  let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));
  b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setIndex(idx);b.computeVertexNormals();b.computeBoundingSphere();
  let mesh=new T.Mesh(b,ms[num]);mesh.renderOrder=-1;mesh.receiveShadow=true;mesh.visible=false;world.add(mesh);groundTiles.push(mesh)
 }
 for(let [a,b,k] of [[0,960,0],[960,nz-1,1]])
 for(let j=a;j<b;j+=60)for(let i=0;i<nx-1;i+=60)drawTile(i,j,min(nx-1,i+60),min(b,j+60),k)
}
function updateTerrain(x,z,pad=0){
 let far=(low?1630:2540)+pad;
 for(let m of groundTiles){
  let p=m.geometry.boundingSphere.center;
  m.visible=(p.x-x)**2+(p.z-z)**2<(far+S.h*1.6)**2
 }
}
function mappedSign(txt,ratio){
 if(ratio<2.1)return null;
 return artwork[({'セブン-イレブン':'seven','セブンイレブン':'seven','ローソン':'lawson','ファミリーマート':'family','ケンタッキー':'kfc','マクドナルド':'mcd','吉野家':'yoshi','松屋':'matsu','ガスト':'gusto'})[txt]]
}
