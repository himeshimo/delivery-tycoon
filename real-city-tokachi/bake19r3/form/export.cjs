// Freeze the static tooling straight from the production mesh constructors.
// Door leaves, decals, displays and gates' runtime transforms stay in Three.js.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const T=require('../../src/vendor/three.min.js');
const root=path.resolve(__dirname,'../..'),dst=path.resolve(process.argv[2]);
process.chdir(root);
const sources=['library','gateHardware'].map(f=>fs.readFileSync('src/air18/'+f+'.js','utf8'));
const glb=JSON.parse(execFileSync('python',['-B','-c',"import json,air19r.pack as p;print(json.dumps(p.compile_glb('air19r/studio/interior.glb')))"],{maxBuffer:4e6}));
const dummy=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
const [kit,gate]=new Function('T','INTERIOR19R','document','BakeR3',sources.join('\n')+'\nreturn [TerminalKit,GateHardware]')(T,glb,{createElement:()=>({getContext:()=>dummy})},{mesh:()=>{},uniforms:{},register(){},decorate(){},shader(){},vertex:'',frag:''});
const list={};
function add(id,g,at){
 const a=g.attributes.position.data.array;
 const f=Array.from(g.index.array);
 list[id]={at,vertices:Array.from(a),faces:f};
 console.log(id,a.length/16,f.length/3)
}
const names=['return housings','optical readers','over-lane detectors','service counter'];
for(const m of gate.build(T).root.children){
 const label=m.name.slice('OBO 3 · '.length);
 if(!names.includes(label))continue;
 add(label,m.geometry,Array.from(m.instanceMatrix.array.slice(0,16)));
}
for(const [i,name] of ['chair','counter','column','reader','stanchion','strip','case'].entries()){
 add(name,kit.library.get(name)?.[0]??kit.decode(name)[0],new T.Matrix4().makeTranslation(5+i*3,0,0).elements)
}
fs.mkdirSync(dst,{recursive:true});
fs.writeFileSync(path.join(dst,'parts.json'),JSON.stringify(list));
