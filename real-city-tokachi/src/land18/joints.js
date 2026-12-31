// Grade nodes shared by pavement, walls, crossings, traffic and the camera.
// Coordinates are the centres of the paired OSM junctions in Tokachi metres.
const Joints18=(()=>{
 const nodes=[
  [92.6,-1620.7,46.63,15.4,54,-1.32,'十勝大橋 南詰'],
  [2358.5,-691.2,41.91,13.3,46,.607,'札内橋 西詰'],
  [2911,-315.4,41.31,13.6,36,.618,'札内橋 東詰'],
  [1189.7,1886.5,48.24,13.1,61,.59,'札内清柳大橋 西詰']
 ];
 function plaza(x,z,extra=0){
  const n=hub(x,z);
  if(n&&hypot(x-n[0],z-n[1])<=n[3]+extra)return n[2]
 }
 const slip=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 function hub(x,z,pad=0){
  if(z>2000||z< -1710||x<10||x>3000)return;
  for(const n of nodes)if(abs(x-n[0])<n[4]+pad&&abs(z-n[1])<n[4]+pad)return n
 }
 // These longer downhill legs drop toward the city away from the deck.
 const approaches=new Set([177181946,199980069,1371940175,1371940174,1371940173,1371940172,174726892,162558414]);
 const connectors=new Map([[115706657,57.61],[463810735,57.61]]);
 function fit(x,z,h,k,id){
  if(k<2)return h;
  if(z>2160&&x>1700&&x<1830&&connectors.has(id)){
   const d=hypot(x-1743.5,z-2222.4);
   return mix(h,connectors.get(id)-max(0,(x-1743.5)*.8293+(z-2222.4)*.5588-1.65)*.037,slip((62-d)/51))
  }
  // Match both halves of the western approach on a common tangent.
  // Let the crest continue over the secondary crossing before the first pier.
  if(id===115706654||id===463810731||id===115706655||id===463810732){
   const u=(x-1189.7)*.8293+(z-1886.5)*.5588;
   if(u<97)return 48.24+clamp(u-14,0,73)*(5.24/73)
  }
  const downhill=approaches.has(id);
  const n=hub(x,z,downhill?52:0);if(!n)return h;
  const [u,v,y,r,R]=n,d=hypot(x-u,z-v);
  if(downhill&&d<94){
   const tangent=y-.081*max(0,d-r-1.9);
   return d<r+1.9?y:mix(max(tangent,min(y,h)),h,slip((d-76)/18))
  }
  if(d>=R)return h;
  // End the level table short of each bridge, so the two bearings keep
  // their own historic grades and roads beneath them remain passable.
  const w=slip((R-d)/(R-r-3));
  return mix(h,y,w)
 }
 function install(){Pavement18R.install()}
 return {nodes,fit,install,hub,plaza}
})();
