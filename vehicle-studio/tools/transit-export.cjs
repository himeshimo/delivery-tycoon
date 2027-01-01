// Run from vehicle-studio with the dependencies listed in tools/package.json.
'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const {chromium}=require('playwright'),validator=require('gltf-validator'),esbuild=require('esbuild');
async function main(){
 const privateArg=process.argv.indexOf('--private-jal');
 const viewer=privateArg<0?process.cwd():path.resolve(process.argv[privateArg+1]);
 if(privateArg>=0&&(!fs.readFileSync(path.join(viewer,'Library.html'),'utf8').includes('window.VehicleLocalMarks={}')||!path.relative(path.resolve('..'),viewer).startsWith('..'+path.sep)))throw Error('Select a personal viewer outside the Git worktree');
 const output=privateArg<0?path.resolve('assets/transit'):path.join(viewer,'assets'),records=[];fs.mkdirSync(output,{recursive:true});
 const dependency=name=>JSON.stringify(require.resolve('three/examples/jsm/'+name));
 const input=[
  'export {GLTFExporter} from '+dependency('exporters/GLTFExporter.js'),
  'export {computeMikkTSpaceTangents} from '+dependency('utils/BufferGeometryUtils.js'),
  'export * as MikkTSpace from '+dependency('libs/mikktspace.module.js')
 ].join(';');
 const code=esbuild.buildSync({stdin:{contents:input,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'transitExport',write:false}).outputFiles[0].text;
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:960,height:620}});
  await p.goto(pathToFileURL(path.join(viewer,'Library.html')).href);await p.waitForFunction(()=>!!window.TransitStudio);
  await p.addScriptTag({content:code});
  const fleet=["bus-kawasaki","bus-tokyu","bus-odakyu","bus-takushoku","air-jal","air-ana","rail-middle1200","rail-middle1100","rail-green","rail-middle1200-old","rail-middle1100-old","rail-green-old"];
  const only=process.argv.includes('--fleet-only');
  for(const asset of privateArg>=0?['air-jal']:process.argv.includes('--cab-r2')?['bus',...fleet.filter(id=>id.startsWith('bus-')||id==='air-jal')]:process.argv.includes('--exteriors')?fleet.filter(id=>!id.startsWith('rail')):only?fleet:['bus','rail','rail-old','air',...fleet])for(const low of [false,true]){
   if(process.argv.includes('--bus-only')&&asset!=='bus'){
    const id=asset+(low?'-lite':'-high'),bytes=fs.readFileSync(path.join(output,id+'.glb'));
    const result=await validator.validateBytes(new Uint8Array(bytes),{uri:id+'.glb',maxIssues:64});
    const j=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    records.push({id,bytes:bytes.length,clips:j.animations.map(a=>a.name),numErrors:result.issues.numErrors,numWarnings:result.issues.numWarnings,issues:[...new Set(result.issues.messages.map(x=>x.code))]});continue;
   }
   const [mode,kind='']=asset.split('-'),variant=kind==='old'?'':kind,livery=Number(asset.endsWith('-old'));
   const id=asset+(low?'-lite':'-high'),data=await p.evaluate(async({mode,low,livery,variant})=>{
    const T=THREE,v=TransitModels[mode](low,variant),root=v.root;
    const rest={time:0,speed:0,distance:0,steer:0,doors:0,lights:false,livery,destination:0,gear:1,platformSide:-1};
    v.update(rest);root.updateMatrixWorld(true);const nodes=[];
    await transitExport.MikkTSpace.ready;
    root.traverse(o=>{
     nodes.push(o);
     if(o.geometry?.attributes.normal)o.geometry.normalizeNormals();
     if(o.isMesh&&o.material?.normalMap&&!o.geometry.attributes.tangent)
      transitExport.computeMikkTSpaceTangents(o.geometry,transitExport.MikkTSpace)
    });
    const clips=[];
    function sample(name,control){
     const times=[0,.5,1,1.5,2],history=new Map();
     for(const t of times){
      v.update({...rest,...control(t/2)});
      for(const o of nodes){
       if(!history.has(o))history.set(o,{position:[],quaternion:[],scale:[]});
       const h=history.get(o);for(const key of Object.keys(h))h[key].push(...o[key].toArray())
      }
     }
     const tracks=[];
     for(const [o,h] of history)for(const [key,values] of Object.entries(h)){
      const stride=key==='quaternion'?4:3;
      if(values.every((x,i)=>Math.abs(x-values[i%stride])<1e-6))continue;
      const Track=stride===4?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
      tracks.push(new Track(o.uuid+'.'+key,times,values))
     }
     if(tracks.length)clips.push(new T.AnimationClip(name,2,tracks));v.update(rest)
    }
    if(mode==='air')sample('Gear retract',u=>({gear:1-u}));
    else sample('Open passenger doors',u=>({doors:u}));
    sample('Rolling',u=>({distance:u*1.2,speed:2,time:u*.6}));
    const exporter=new transitExport.GLTFExporter();
    // r160 writes the Three.js UV channel key on packed metal/rough maps.
    exporter.register(()=>({writeMaterial(material,definition){
     const map=definition.pbrMetallicRoughness?.metallicRoughnessTexture;
     if(map&&Object.hasOwn(map,'channel')){map.texCoord=map.channel;delete map.channel}
    }}));
    const result=await exporter.parseAsync(root,{binary:true,onlyVisible:true,animations:clips});
    const bytes=new Uint8Array(result);let str='';
    for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return {bytes:btoa(str),clips:clips.map(c=>c.name),meta:v.meta}
   },{mode,low,livery,variant});
   const buffer=Buffer.from(data.bytes,'base64');
   const result=await validator.validateBytes(new Uint8Array(buffer),{uri:id+'.glb',maxIssues:64});
   const {numErrors,numWarnings,messages}=result.issues;
   records.push({id,bytes:buffer.length,clips:data.clips,numErrors,numWarnings,issues:[...new Set(messages.map(x=>x.code))]});
   console.log(id,buffer.length,'errors',numErrors,'warnings',numWarnings,records.at(-1).issues);
   fs.writeFileSync(path.join(output,id+'.glb'),buffer);
   if(!low&&!livery)fs.writeFileSync(path.join(output,asset+'.json'),JSON.stringify(data.meta,null,2)+'\n')
  }
 }finally{await browser.close()}
 fs.writeFileSync(privateArg>=0?path.join(output,'validation.json'):process.argv.includes('--cab-r2')?'evidence/cab-r2-glb.json':process.argv.includes('--exteriors')?'evidence/exterior-glb.json':process.argv.includes('--fleet-only')?'evidence/fleet-glb.json':'evidence/transit-glb.json',JSON.stringify(records,null,2)+'\n');
 if(records.some(x=>x.numErrors))throw Error('GLB validation failed')
}
main().catch(e=>{console.error(e);process.exitCode=1});
