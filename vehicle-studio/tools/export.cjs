// Browser build and round trip. Run from the project root with Node and Playwright.
'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),validator=require('gltf-validator'),esbuild=require('esbuild');
const out='assets',results=[];
const entry=['exporters/GLTFExporter','loaders/GLTFLoader'].map(n=>'export * from '+JSON.stringify(require.resolve('three/examples/jsm/'+n+'.js'))).join(';');
const code=esbuild.buildSync({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'glTools',write:false,minify:true}).outputFiles[0].text;
for(const dir of [out,out+'/textures','evidence'])fs.mkdirSync(dir,{recursive:true});
async function main(){
 const b=await chromium.launch({headless:true,channel:'msedge'});
 try{
 const p=await b.newPage({viewport:{width:1100,height:810},offline:true});p.on('pageerror',e=>console.error(e.message));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 await p.waitForSelector('body[data-ready=true]',{timeout:20000});
 await p.addScriptTag({content:code});
 for(const [id,low,bag,name] of [['pcx',false,false,'PCX-125'],['van',false,false,'DURVAN'],['pcx',true,false,'PCX-125-game'],['van',true,false,'DURVAN-game'],['pcx',false,true,'DeliveryBag'],['pcx',false,'plate','Plate-PCX'],['van',false,'plate','Plate-DURVAN'],['gyro',false,false,'GYRO-CANOPY'],['gyro',true,false,'GYRO-CANOPY-game'],['gyro',false,'plate','Plate-GYRO']]){
  const meta=await p.evaluate(async({id,low,bag,name})=>{
   const T=THREE,m=VehicleLibrary.build(id,low,low);let root=m.root;
   const pack=root.getObjectByName('DeliveryBag');
   if(pack){pack.removeFromParent();if(bag){root=pack;root.position.set(0,0,0);root.visible=true;root.userData.mount=m.model.userData.bag}}
   if(bag==='plate')root=PlateStudio.build(m.K,id);
   // Strip degenerate triangles at poles. Re-normalize buffer normals for glTF.
   let n=0,tris=0,culled=0,tex={},mats=new Map;
   const v0=new T.Vector3,v1=new T.Vector3,v2=new T.Vector3;
   root.traverse(o=>{
    if(!o.isMesh)return;n++;
    let mat=o.material,g=o.geometry,a=g.attributes;
    if(!a.normal)g.computeVertexNormals();
    const f=[];let index=g.index?.array||Array.from({length:a.position.count},(_,i)=>i);
    for(let i=0;i<index.length;i+=3){
     const x=index[i],y=index[i+1],z=index[i+2];
     v0.fromBufferAttribute(a.position,x);v1.fromBufferAttribute(a.position,y);v2.fromBufferAttribute(a.position,z);
     if(v1.sub(v0).cross(v2.sub(v0)).lengthSq()>1e-24)f.push(x,y,z);else culled++
    }
    if(!f.length){o.visible=false;return}
    tris+=f.length/3;g.setIndex(f);if(!Array.isArray(mat))g.clearGroups();
    for(let i=0;i<a.normal.count;i++){
     v0.fromBufferAttribute(a.normal,i);if(!(v0.lengthSq()>1e-10))v0.set(0,1,0);v0.normalize();a.normal.setXYZ(i,v0.x,v0.y,v0.z)
    }
    if(mat.normalMap&&a.uv){
     g.computeTangents();
     for(let i=0;i<a.tangent.count;i++){
      v0.fromBufferAttribute(a.tangent,i);
      if(!(v0.lengthSq()>.0001)){v1.fromBufferAttribute(a.normal,i);v0.set(0,absY(v1)?0:1,absY(v1)?1:0).cross(v1)}
      v0.normalize();a.tangent.setXYZW(i,v0.x,v0.y,v0.z,a.tangent.getW(i)<0?-1:1)
     }
    }
    function absY(v){return Math.abs(v.y)>.8}
    if(!a.uv&&mat.normalMap){mat=o.material=mat.clone();mat.normalMap=null}
    if(!mat.map&&!mat.normalMap&&!mat.roughnessMap)g.deleteAttribute('uv');
    if(!mats.has(mat.uuid)){
     let material={name:mat.name,base:'#'+mat.color.getHexString(),roughness:mat.roughness,metalness:mat.metalness,opacity:mat.opacity,extras:mat.userData};
     for(const k of ['map','normalMap'])if(mat[k]?.image?.toDataURL){
      const key=k+'-'+mat[k].name+'-'+mat[k].uuid;tex[key]=mat[k].image.toDataURL();material[k]=key
     }
     mats.set(mat.uuid,material)
    }
   });
   root.updateMatrixWorld(true);
   const r=await new glTools.GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,trs:true,maxTextureSize:2048});
   const parsed=await new glTools.GLTFLoader().parseAsync(r,'');
   const missing=bag?[]:Object.keys(m.axles).filter(n=>n!=='DeliveryBag'&&!parsed.scene.getObjectByName(n));
   const replacement=[];
   parsed.scene.traverse(o=>{if(/^(Badge|Registration_|PlateMount)/.test(o.name)&&!o.isMesh)replacement.push(o.name)});
   if(!bag){
    for(const key of (id==='pcx'?['PlateMountR','BadgeHondaWing','BadgeHondaNose','BadgeHondaDrive','BadgeHondaTail']:id==='gyro'?['PlateMountR','BadgeGyroHandle']:['PlateMountR','PlateMountF','BadgeRear','BadgeFront','BadgeMark']))if(!replacement.includes(key))missing.push(key)
   }
   const size=new T.Box3().setFromObject(parsed.scene,true).getSize(new T.Vector3).toArray();
   window.payload=new Uint8Array(r);window.maps=tex;
   return {name,size,replacement,meshes:n,triangles:tris,removed:culled,bytes:r.byteLength,missing,materials:Array.from(mats.values()),data:bag?root.userData:{...m.model.userData,...m.def,gameplay:VehicleLibrary.gameplay[id]}}
  },{id,low,bag,name});
  let chunks=[];
  for(let i=0;i<meta.bytes;i+=786432){
    chunks.push(Buffer.from(await p.evaluate(i=>{let s='';for(let j=i;j<Math.min(i+786432,payload.length);j+=16384)s+=String.fromCharCode(...payload.subarray(j,j+16384));return btoa(s)},i),'base64'))
  }
  const glb=Buffer.concat(chunks);if(meta.bytes!==glb.length)throw Error('length mismatch');
  fs.writeFileSync(out+'/'+name+'.glb',glb);
  const validation=await validator.validateBytes(new Uint8Array(glb),{uri:name+'.glb',maxIssues:100});
  fs.writeFileSync('evidence/validator-'+name+'.json',JSON.stringify(validation,null,2));
  const {numErrors,numWarnings,messages}=validation.issues;
  console.log(name,meta.size,meta.triangles,meta.bytes,'errors',numErrors,'warnings',numWarnings,'missing',meta.missing, [...new Set(messages.map(m=>m.code))].slice(0,10));
  const textures=await p.evaluate(()=>window.maps);
  for(let [key,url] of Object.entries(textures)){
   let buf=Buffer.from(url.split(',')[1],'base64'),img='textures/'+require('crypto').createHash('sha256').update(buf).digest('hex').slice(0,16)+'.png';
   fs.writeFileSync(out+'/'+img,buf);for(let material of meta.materials)for(let k of ['map','normalMap'])if(material[k]===key)material[k]=img
  }
  fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(meta,null,2));
  const {materials,data,...brief}=meta;results.push({...brief,numErrors,numWarnings})
 }
 fs.writeFileSync('evidence/meshes.json',JSON.stringify(results,null,2));
 if(results.some(r=>r.missing.length||r.numErrors||r.numWarnings))process.exitCode=1;
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack?.slice(0,760));process.exitCode=1})
