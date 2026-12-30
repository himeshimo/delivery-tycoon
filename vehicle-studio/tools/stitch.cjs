'use strict';
// node tools/stitch.cjs [path to VEHICLE-STUDIO-0.2]
// Only the cabin generator changes between A and B. The harness uses the same
// rendering, assembly, lighting and camera parameters for both.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{createHash}=require('node:crypto');
const legacy=process.argv[2]||'../VEHICLE-STUDIO-0.2';
const read=p=>fs.readFileSync(p,'utf8');
const modules=['vendor/three.min.js','instruments.js','kit.js','plates.js','van.js','cabin.js','vehicles.js','stage.js'];
const rows=[
 ['profile','背もたれの輪郭　横から見ると旧版では糸が宙に残る', [.023,1.125,-.206],[.184,1.12,-.204],49],
 ['side','同じ背もたれのサポート　正面から縫い目を確認', [.091,1.12,-.372],[.184,1.099,-.227],62],
 ['seat','座面のサポート', [.08,.936,-.49],[.18,.865,-.345],48],
 ['back','背もたれの背面', [.107,1.249,.134],[.195,1.178,.011],46],
 ['crown','ヘッドレスト', [.128,1.423,-.287],[.238,1.474,-.106],39],
 ['rim','ステアリングの内周', [.30,1.251,-.458],[.337,1.148,-.735],35]
];
function test(low){
 const T=THREE,V=T.Vector3,kit=makeKit('van',low),body=new T.Group();
 buildCabin(kit,body);body.updateMatrixWorld(true);
 const stats={triangles:0,invalid:0,zero:0,nonunit:0,oldTubeCount:0,gaps:{},mapped:0,seams:{},cluster:{}};
 const surfaces=[],cache=new Map(),white=new V;
 let checksum=2166136261;
 const feed=arr=>{for(const b of new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength))checksum=Math.imul(checksum^b,16777619)>>>0};
 // Measure old tube centrelines against the actual, tessellated panel in
 // body coordinates. Positive means outside, negative inside. Exclude the
 // radius of each tube to distinguish an air gap from a thread touching cloth.
 function signedDistance(host,p){
  if(!cache.has(host)){
   const g=host.geometry,v=g.attributes.position,index=g.index.array,triangles=[];
   const at=k=>new V().fromBufferAttribute(v,k).applyMatrix4(host.matrixWorld);
   for(let i=0;i<index.length;i+=3)triangles.push(new T.Triangle(at(index[i]),at(index[i+1]),at(index[i+2])));
   cache.set(host,triangles)
  }
  let d=Infinity,sign=1;
  const q=new V(),normal=q.clone(),offset=q.clone();
  for(let t of cache.get(host)){
   t.closestPointToPoint(p,q);let squared=q.distanceToSquared(p);
   if(squared<d){d=squared;sign=offset.subVectors(p,q).dot(t.getNormal(normal))>=0?1:-1}
  }
  return sign*Math.sqrt(d)
 }
 function oldTube(m){
  stats.oldTubeCount++;
  const {path,radius}=m.geometry.parameters;
  const p=path.getPointAt(.5);
  const target=m.parent.name==='SteeringWheel'?'Rim':m.parent.name==='Headrest'?'Headrest pad':m.parent.name==='Bucket'?'Seat bolster':p.z>0?'Seat back':'Side bolster';
  const panel=m.parent.children.find(q=>q.name===target&&(target==='Seat bolster'||target==='Side bolster'?q.position.x*p.x>0:true));
  if(!panel)throw Error('Unknown host '+m.parent.name);
  const report=stats.gaps[target]??={segments:0,samples:0,outside:0,inside:0,maxGapMm:0,maxBuriedMm:0};
  report.segments++;
  for(const f of [0,.5,1]){
   const delta=signedDistance(panel,path.getPointAt(f).applyMatrix4(m.matrixWorld));
   report.samples++;
   if(delta>radius)report.outside++;
   if(delta< -radius)report.inside++;
   report.maxGapMm=Math.max(report.maxGapMm,Math.round(1e5*(delta-radius))/100);
   report.maxBuriedMm=Math.max(report.maxBuriedMm,Math.round(1e5*(-delta-radius))/100)
  }
 }
 body.traverse(o=>{
  if(!o.isMesh)return;
  surfaces.push(o);
  const g=o.geometry,m=o.material,idx=g.index?.array,pos=g.attributes.position,n=g.attributes.normal;
  for(const a of Object.values(g.attributes))for(let x of a.array)if(!Number.isFinite(x))stats.invalid++;
  for(let i=0;i<n.count;i++)if(Math.abs(white.fromBufferAttribute(n,i).length()-1)>.001)stats.nonunit++;
  const a=new V,b=new V,c=new V;
  for(let i=0;i<(idx?.length??pos.count);i+=3){
   a.fromBufferAttribute(pos,idx?.[i]??i);
   b.fromBufferAttribute(pos,idx?.[i+1]??(i+1)).sub(a);
   c.fromBufferAttribute(pos,idx?.[i+2]??(i+2)).sub(a);
   if(c.cross(b).lengthSq()<1e-20)stats.zero++;
   stats.triangles++
  }
  if(/^(Topstitch|Saddle stitch)$/.test(o.name))return oldTube(o);
  feed(pos.array);feed(n.array);if(idx)feed(idx);feed(new Float64Array(o.matrixWorld.elements));
  const type=m.userData.stitch;
  if(!type)return;
  stats.mapped++;
  if(m.transparent||m.polygonOffset||!m.depthWrite||!m.depthTest||!m.map.generateMipmaps)throw Error('Depth or image filtering '+type);
  if(stats.seams[type])return;
  const image=m.map.image,w=image.width,h=image.height;
  const pixels=image.getContext('2d').getImageData(0,0,w,h).data;
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;
  const g2=mask.getContext('2d'),uv=g.attributes.uv;
  // Rasterise the UV footprint of only the requested face; disconnected
  // handles, steering spokes and other seats cannot satisfy this check.
  g2.beginPath();
  for(let i=0;i<idx.length;i+=3){
   for(let j=0;j<3;j++){
    let k=idx[i+j];g2[j?'lineTo':'moveTo'](uv.getX(k)*w,(1-uv.getY(k))*h)
   }
   g2.closePath()
  }
  g2.fill();
  const area=g2.getImageData(0,0,w,h).data;
  let marked=0,miss=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]-pixels[i+2]>27){
    marked++;if(!area[i+3])miss++
  }
  stats.seams[type]={part:o.name,w,h,marked,miss}
 });
 stats.geometryFingerprint=checksum.toString(16);
 const face=body.getObjectByName('DigitalCluster');
 for(let key of ['driver','detail','interior']){
  let view=body.userData[key]||body.userData,eye=new V(...view.eye),visible=0;
  for(let y of [0,.021,-.021,.029,-.029])for(let x of [0,-.05,.05,-.09,.09]){
   const target=face.localToWorld(new V(x,y,0)),ray=new T.Raycaster(eye,target.sub(eye).normalize(),.014,1.95);
   const nearest=ray.intersectObjects(surfaces,false).find(q=>{
    if(key!=='interior')return true;
    let a=q.object;while(a){if(a.name==='FrontSeats')return false;a=a.parent}return true
   });
   if(nearest?.object===face)visible++
  }
  stats.cluster[key]=visible
 }
 return stats
}
function setup(low){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1.68,.014,500);
 renderer.setSize(1008,600);const stage=makeStage(T,renderer,scene);
 const v=VehicleLibrary.build('van',low,true);scene.add(v.root);stage.car(v);
 stage.lights('studio',false,v,true);v.paint('#55565d',true);v.apply({speed:0,night:false},.01);stage.follow(v,false,false);
 const targets=[];
 v.model.traverse(o=>{if(o.material?.userData?.stitch)targets.push(o)});
 window.renderFrame=([key,name,eye,look,fov],dx=0)=>{
  camera.position.fromArray(eye);camera.position.x+=dx;camera.lookAt(...look);camera.fov=fov;
  camera.updateProjectionMatrix();renderer.render(scene,camera);
  return renderer.domElement
 };
 // Record the same camera path in opposite directions and compare actual
 // framebuffer values at identical positions. This catches history-dependent
 // changes, while the single-surface check rules out stitch-on-panel Z fights.
 window.sweep=row=>{
  const gl=renderer.getContext(),w=512,h=320,N=13,images=[];
  const offsets=Array.from({length:N},(_,i)=>(i-6)*2);
  function sample(offset){
   renderFrame(row,offset/1000);
   const data=new Uint8Array(w*h*4);
   gl.readPixels((1008-w)/2,(600-h)/2,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
   return data
  }
  let repeatedDiff=0,maxStep=0;
  for(let dx of offsets){
   const pixels=sample(dx),prev=images.at(-1);
   if(prev){
    let sum=0;for(let i=0;i<pixels.length;i++)sum+=Math.abs(prev[i]-pixels[i]);
    maxStep=Math.max(maxStep,sum/(w*h*3))
   }
   images.push(pixels)
  }
  for(let dx of offsets.reverse()){
   const replay=sample(dx),original=images.pop();
   for(let i=0;i<replay.length;i++)if(replay[i]!==original[i])repeatedDiff++
  }
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Framebuffer readback failed');
  return {pairs:N,w,h,repeatedDiff,maxMeanRGBStep:+maxStep.toFixed(3)}
 };
 const front=v.model.getObjectByName('FrontSeats'),wheel=v.model.getObjectByName('SteeringWheel');
 function belongs(o,q){while(o){if(o===q)return true;o=o.parent}return false}
 return {seatPanels:targets.filter(o=>belongs(o,front)).length,wheelPanels:targets.filter(o=>belongs(o,wheel)).length}
}
async function run(){
 const versions={'0.2':read(path.resolve(legacy,'cabin.js')),'0.3':read('cabin.js')};
 const b=await chromium.launch({headless:true,channel:'msedge'}),frames={};
 const report={browser:b.version(),network:[],errors:[],views:rows,versions:{}};
 try{
  for(const [version,source] of Object.entries(versions)){
   const result=report.versions[version]={cabinSHA256:createHash('sha256').update(source).digest('hex')};
   for(const key of ['high','game']){
    const p=await b.newPage({viewport:{width:1008,height:600},offline:true});
    p.on('pageerror',e=>report.errors.push(e.message));
    p.on('request',r=>{if(/^http/.test(r.url()))report.network.push(r.url())});
    for(let f of modules){
     await p.addScriptTag({content:f==='cabin.js'?source:read(f)})
    }
    const data=result[key]=await p.evaluate(test,key==='game');
    Object.assign(data,await p.evaluate(setup,key==='game'));
    console.log(version,key,data.geometryFingerprint,data.triangles);
    frames[version+key]=[];
    if(version==='0.3')data.sweep={};
    for(let row of rows){
      const frame=await p.evaluate(row=>renderFrame(row).toDataURL('image/jpeg',.975),row);
      frames[version+key].push(frame);
      if(data.sweep)data.sweep[row[0]]=await p.evaluate(row=>sweep(row),row)
    }
    await p.close()
   }
  }
  const p=await b.newPage({viewport:{width:1540,height:900},offline:true,deviceScaleFactor:1.25});
  for(let key of ['high','game']){
   let html='<!DOCTYPE html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:48px 56px;color:#1c2329;font:19px/1.55 "Yu Gothic UI",sans-serif}header,section{display:flex;justify-content:space-between;align-items:center}header{font:bold 17px Arial;letter-spacing:2px;padding-bottom:16px;border-bottom:3px solid}header b{font:italic 800 26px Arial}header b:before{content:"V";margin-right:12px;color:#e54e2b}h1{font-size:39px;margin:18px 0 26px}div,img{width:49.4%}div{font-weight:bold}h2{font-size:19px;margin:20px 0 10px}em{color:#ce4226;font:bold 17px Arial;margin-right:15px}footer{margin-top:24px;color:#48525c;font-size:18px}</style><header><b>VEHICLE STUDIO　0.3</b> DURVAN　 /　 SURFACE INSPECTION</header><h1>ステッチの接地　'+(key==='high'?'高精細モデル':'軽量モデル')+'</h1><section><div>0.2　 /　'+(key==='high'?'独立した糸の立体':'ステッチ省略')+'</div><div>0.3　 /　表皮に直接描いたステッチ</div></section>';
   rows.forEach((r,i)=>{html+='<h2><em>0'+(i+1)+'</em>'+(key==='game'&&i===0?'背もたれの輪郭　横からのはみ出しを確認':r[1])+'</h2><section><img src="'+frames['0.2'+key][i]+'"><img src="'+frames['0.3'+key][i]+'"></section>'});
   html+='<footer>同じ照明・画角・カメラ位置で内装の生成処理を比較。Windows 版 Edge の実描画。両版とも外板・シート・操舵部を取り付けた状態で撮影。</footer>';
   await p.setContent(html);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
   await p.screenshot({path:'evidence/stitch-'+key+'.jpg',quality:96,fullPage:true})
  }
  fs.writeFileSync('evidence/stitch.json',JSON.stringify(report,null,2));
  assert(!report.errors.length&&!report.network.length);
  for(let key of ['high','game']){
   const a=report.versions['0.2'][key],d=report.versions['0.3'][key];
   assert.equal(a.geometryFingerprint,d.geometryFingerprint);assert.deepEqual(a.cluster,d.cluster);
   assert.equal(d.mapped,13);assert.equal(d.seatPanels,12);assert.equal(d.wheelPanels,1);
   assert(!d.oldTubeCount&&!d.invalid&&!d.nonunit&&!d.zero);
   for(let v of Object.values(d.seams))assert(v.marked>10&&!v.miss);
   for(let v of Object.values(d.sweep))assert(!v.repeatedDiff&&v.maxMeanRGBStep>0);
  }
 }finally{await b.close()}
}
// Run independently after GLB export. This mode does not require the 0.2 archive.
async function inspectGLB(){
 const esbuild=require('esbuild');
 const entry='export * from '+JSON.stringify(require.resolve('three/examples/jsm/loaders/GLTFLoader.js'));
 const code=esbuild.buildSync({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'glTools',write:false,minify:true}).outputFiles[0].text;
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 const report={browser:browser.version(),results:[],network:[],errors:[]};
 try{
  for(const name of ['DURVAN','DURVAN-game']){
   const page=await browser.newPage({offline:true});
   page.on('pageerror',e=>report.errors.push(e.message));
   page.on('request',r=>{if(/^http/.test(r.url()))report.network.push(r.url())});
   for(let f of modules)await page.addScriptTag({content:read(f)});
   await page.addScriptTag({content:code});
   const glb=fs.readFileSync('assets/'+name+'.glb');
   const result=await page.evaluate(async([name,raw])=>{
    const file=await new glTools.GLTFLoader().parseAsync(Uint8Array.from(atob(raw),v=>v.charCodeAt(0)).buffer,'');
    const asset=VehicleLibrary.fromGLB(file);
    const generated=VehicleLibrary.build('van',asset.low,true);
    const stats={name,low:asset.low,meshes:0,seat:0,rim:0,maps:{},uvValues:0,differentUV:0,differentRGB:0,standaloneThreads:0};
    const byType=new Map();
    generated.model.traverse(o=>{const k=o.material?.userData?.stitch;if(k)byType.set(k,o)});
    const seat=asset.model.getObjectByName('FrontSeats'),wheel=asset.model.getObjectByName('SteeringWheel');
    function hasParent(o,group){while(o){if(o===group)return true;o=o.parent}return false}
    asset.model.traverse(o=>{
     if(!o.isMesh)return;
     if(/^(Topstitch|Saddle[ _]stitch)/.test(o.name))stats.standaloneThreads++;
     const k=o.material.userData.stitch;
     if(!k)return;
     stats.meshes++;
     if(hasParent(o,seat))stats.seat++;
     if(hasParent(o,wheel))stats.rim++;
     const src=byType.get(k);
     const a=src.geometry.attributes.uv,b=o.geometry.attributes.uv;
     if(a.count!==b.count)throw Error('Vertex count differs on '+k);
     for(let i=0;i<a.count;i++){
      stats.uvValues+=2;
      if(a.getX(i)!==b.getX(i))stats.differentUV++;
      if(a.getY(i)!==b.getY(i))stats.differentUV++
     }
     if(stats.maps[k])return;
     const map=o.material.map,original=src.material.map,im=map.image,w=im.width,h=im.height;
     if(!im||!w||!h||original.image.width!==w||original.image.height!==h)throw Error('Texture missing '+k);
     const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
     const g=canvas.getContext('2d');
     if(map.flipY!==original.flipY){g.translate(0,h);g.scale(1,-1)}
     g.drawImage(im,0,0);
     const A=original.image.getContext('2d').getImageData(0,0,w,h).data,B=g.getImageData(0,0,w,h).data;
     let changed=0,thread=0;
     for(let j=0;j<B.length;j+=4){
      if(A[j]!==B[j]||A[j+1]!==B[j+1]||A[j+2]!==B[j+2])changed++;
      if(B[j]-B[j+2]>27)thread++
     }
     stats.maps[k]={w,h,thread,changed};stats.differentRGB+=changed
    });
    return stats
   },[name,glb.toString('base64')]);
   console.log(result);
   result.sha256=createHash('sha256').update(glb).digest('hex');
   report.results.push(result);await page.close()
  }
  fs.writeFileSync('evidence/stitch-glb.json',JSON.stringify(report,null,2));
  assert(!report.network.length&&!report.errors.length);
  for(let d of report.results){
   assert.equal(d.seat,12);assert.equal(d.rim,1);assert.equal(d.meshes,13);
   assert(!d.standaloneThreads&&!d.differentUV&&!d.differentRGB);
   assert.equal(Object.keys(d.maps).length,6);
   assert(Object.values(d.maps).every(x=>x.thread>10))
  }
 }finally{await browser.close()}
}
(legacy==='--glb'?inspectGLB:run)().catch(e=>{console.error(e.stack);process.exitCode=1});
