// Standalone wall check. Uses simplified massing and flat local pads only.
const {chromium}=require('playwright');
const fs=require('node:fs');
fs.mkdirSync('work/sign-art',{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1024,height:576}});
 const issues=[];page.on('console',m=>{if(m.type()==='error')issues.push(m.text())});page.on('pageerror',e=>issues.push(e.message));
 for(let path of ['vendor/three.min.js','tools/prepare.js','landscape.js','integrity.js','signage.js','storefronts.js'])await page.addScriptTag({path});
 const data=['osm','dem','plateau'].map(q=>JSON.parse(fs.readFileSync('data/'+q+'.json','utf8')));
 const stats=await page.evaluate(async ([o,d,p])=>{
 await Signage.ready;
 const b=Geo.prepare(o,d,p),integrity=Integrity.prepare(b,p.buildings);
 const land=Landscape.prepare(o,d,integrity.width,Geo),{H}=land,T=THREE;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.25,6500),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1024,576);
 scene.background=new T.Color(0xd1e3e9);
 const hemi=new T.HemisphereLight(0xe7f0ff,0xe3cdc0,1.44), sun=new T.DirectionalLight(0xfff1dc,2.62);sun.position.set(-1540,1820,-770);scene.add(hemi,sun);
 const stores=Storefronts.create({T,scene,H,buildings:p.buildings,land}),stats={models:Storefronts.skip.size};
 const previews=[...stores.views.map(v=>v.camera),[-397,72,-2.1,.16]];
 let blocks=0;
 for(const [h,a] of p.buildings){
  if(previews.every(([x,y])=>Math.hypot(x-a[0],y-a[1])>96))continue;
  const shape=new T.Shape();for(let i=0;i<a.length;i+=2)shape[i===0?'moveTo':'lineTo'](a[i],a[i+1]);
  const {lo,datum}=land.foundation(a);const g=new T.ExtrudeGeometry(shape,{depth:h+datum-lo+.6,bevelEnabled:false});
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color:0xbbafad}));mesh.rotation.x=-Math.PI/2;mesh.position.y=lo-.6;scene.add(mesh);blocks++;
 }
 for(let [x,y] of previews){
  let g=new T.PlaneGeometry(192,192);g.rotateX(-Math.PI/2);let m=new T.Mesh(g,new T.MeshLambertMaterial({color:0x73787a}));m.position.set(x,H(x,y)-.2,-y);scene.add(m)
 }
 stats.blocks=blocks;stats.length=previews.length;
 window.show=(i,night=false)=>{
   hemi.intensity=night?.57:1.44;sun.intensity=night?.14:2.62;scene.background.set(night?0x142033:0xd1e3e9);
  const [x,y,yaw,pitch]=previews[i],h=H(x,y),{sin,cos}=Math;cam.position.set(x,h+2.3,-y);cam.lookAt(x+sin(yaw)*cos(pitch),h+2.3+sin(pitch),-y-cos(yaw)*cos(pitch));
  stores.update(cam,{enabled:true,full:true,night});r.render(scene,cam);
  return r.domElement.toDataURL('image/jpeg',.91)
 };return stats
 },data);
 console.log(stats);
 for(let index=0;index<stats.length;index++){
 const url=await page.evaluate(index=>window.show(index),index);
 const night=await page.evaluate(index=>window.show(index,true),index);
 fs.writeFileSync('work/sign-art/night'+index+'.jpg',Buffer.from(night.split(',')[1],'base64'));
 fs.writeFileSync('work/sign-art/shot'+index+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 }
 if(issues.length)throw Error(issues.join('\n'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
