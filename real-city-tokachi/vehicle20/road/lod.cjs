'use strict';
// Compile static display proxies from the actual Studio meshes. No private
// image, licence plate, workstation path or browser-only fixture is required.
const {T,lib}=require('./library.cjs')(false);
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
function bake(k){
 const source=lib.build(k,true,false);
 source.paint(source.def.paint[k==='van'?2:k==='pcx'?4:0][1]);
 const wheels=k==='van'?['WheelFL','WheelFR','WheelRL','WheelRR']:[];
 const scene=source.root;scene.updateWorldMatrix(true,true);
 const inv=scene.matrixWorld.clone().invert(),buckets=new Map();
 const pivot=new Map(wheels.map(n=>[n,new T.Vector3().setFromMatrixPosition(source.axles[n].node.matrixWorld).applyMatrix4(inv)]));
 const v=new T.Vector3(),n=new T.Vector3();
 scene.traverseVisible(o=>{
   if(!o.isMesh||!o.material.color)return;
   const m=o.material,g=o.geometry,a=g.attributes;
   if(!a.position||!a.normal)return;
   if(!g.boundingSphere)g.computeBoundingSphere();
   const radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
   if(radius<(k==='van'?.085:.031)&&!m.userData?.role)return;
   let key='body';
   for(let p=o;p!==scene;p=p.parent){
    if(pivot.has(p.name))key=p.name;
    if(k==='van'&&/steering|cluster|cockpit|driver|instrument|cabin|dashboard|seat/i.test(p.name))return
   }
   if(k==='van'&&m.userData?.role==='brake')key='brake';
   if(m.transparent&&m.opacity<.5&&k!=='van')key='glass';
   const group=buckets.get(key)||{p:[],i:[],seen:new Map()};buckets.set(key,group);
   const xform=inv.clone().multiply(o.matrixWorld),norm=new T.Matrix3().getNormalMatrix(xform);
   const tint=m.color.clone().convertLinearToSRGB();
   const indices=[];
   for(let i=0;i<a.position.count;i++){
     v.fromBufferAttribute(a.position,i).applyMatrix4(xform);
     if(pivot.has(key))v.sub(pivot.get(key));
     n.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();
     const row=[v.x*4000,v.y*4000,v.z*4000,n.x*127,n.y*127,n.z*127,tint.r*255,tint.g*255,tint.b*255].map(Math.round);
     const tag=row.join(' ');
     if(!group.seen.has(tag)){group.seen.set(tag,group.p.length);group.p.push(row)}
     indices.push(group.seen.get(tag))
   }
   for(let i=0;i<(g.index||a.position).count;i++)group.i.push(indices[g.index?g.index.getX(i):i])
 });
 const chunks=[];
 let tris=0;
 for(const [key,b] of buckets){
   if(b.p.length>=65536)throw Error('index overflow');
   // 32 bytes header, 12 bytes per vertex, uint16 indices. Four-byte padding.
   const h=Buffer.alloc(32);
   h.write(key);h.writeUInt32LE(b.p.length,12);h.writeUInt32LE(b.i.length,16);
   (pivot.get(key)||new T.Vector3()).toArray().forEach((q,j)=>h.writeFloatLE(q,20+j*4));
   const raw=Buffer.alloc(b.p.length*12);
   b.p.forEach((row,i)=>{
     row.forEach((q,j)=>{
       if(j<3)raw.writeInt16LE(q,12*i+2*j);
       else if(j<6)raw.writeInt8(q,12*i+j+3);
       else raw.writeUInt8(Math.max(0,Math.min(255,q)),12*i+j+3)
     })
   });
   chunks.push(h,raw,Buffer.from(new Uint16Array(b.i).buffer),Buffer.alloc(b.i.length%2*2));
   tris+=b.i.length/3
 }
 const output=Buffer.concat(chunks);
 console.log(k,output.length,tris,[...buckets.keys()]);
 fs.writeFileSync(path.join(__dirname,k+'.road'),output)
 return createHash('sha256').update(output).digest('hex')+'  '+k+'.road';
}
fs.writeFileSync(path.join(__dirname,'LOD.sha256'),['van','pcx','gyro'].map(bake).join('\n')+'\n');
