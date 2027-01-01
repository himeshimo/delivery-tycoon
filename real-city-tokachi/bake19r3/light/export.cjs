// Export static fittings in airport-local coordinates. Draw nothing; use exactly
// the terminal constructors in this checkout. No file paths enter the scene.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),T=require(path.join(root,'src/vendor/three.min.js'));
const read=id=>fs.readFileSync(path.join(root,'src/air18',id+'.js'),'utf8');
const scene={boxes:[],parts:[],panels:[],gate:[]};
const [w,s]=[922.5,2448].map(n=>n/Math.hypot(2448,922.5));
const loc=(X,Y,Z)=>[w*(X-1024)+s*(Z-20860),Y,w*(Z-20860)-s*(X-1024)];
const a=Math.atan2(s,w);
class Batch{
  uv={length:0};
  box(X,y,Z,l,h,d,yaw,col){scene.boxes.push([...loc(X,y,Z),l,h,d,yaw-a,col])}
  face(quad,col){
    const p=quad.map(v=>loc(...v));
    if(p.some(v=>v[2]<-52.99))scene.panels.push({p,col})
  }
  finish(){return {children:[{}]}}
}
const TerminalKit={
  material:()=>new T.MeshBasicMaterial(),
  begin(parent,h){
    return {
      put:(key,x,y,z,tint,w=1,H=1,d=1,angle=0,tilt=0,bank=0)=>{
        if(key==='pane')return;
        const m=new T.Matrix4().compose(new T.Vector3(x,y+h,z),
          new T.Quaternion().setFromEuler(new T.Euler(tilt,-angle,bank,'YXZ')),new T.Vector3(w,H,d));
        scene.parts.push([key,m.toArray()]);
      },
      rod:(p,q,w)=>{
        const e=new T.Vector3(...q),v=e.clone().sub(new T.Vector3(...p)),l=v.length();
        if(l<.002)return;
        const pos=e.addScaledVector(v,-.5);pos.y+=h;
        const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
        scene.parts.push(['rod',new T.Matrix4().compose(pos,rot,new T.Vector3(w,l,w)).toArray()])
      },
      finish(){}
    }
  }
};
const source=[
  read('pier'),read('design'),
  read('gateHardware').replace('const atlas=artwork(THREE);','const atlas=new THREE.MeshBasicMaterial();'),
  read('gateHall'),
  read('main').replace('return {programs,point,uv','return {build,programs,point,uv')
    .replace(/function picture\(width, height, draw, repeat = true\) \{[\s\S]+?\n\}/,'function picture(){return null}')
    .replace('chunk.children[0].material=hallMaterial??=lightMaterial();','')
    .replace('room.add(chunk);',''),
  'return Air18;'
].join('\n');
const Air=new Function('T','THREE','Batch','TerminalKit','world','Lift18R','Finish18R','Boarding3','ground',source)(
  T,T,Batch,TerminalKit,new T.Group(),{add(){}},{atlas:()=>({add(){},finish(){}})},
  {mount(rig){
    for(const mesh of rig.root.children){
      if(!/return housings|over-lane detectors|optical readers|service counter/.test(mesh.name))continue;
      const g=mesh.geometry,xyz=g.getAttribute('position'),p=[],matrices=[];
      for(let i=0;i<xyz.count;i++)p.push([xyz.getX(i),xyz.getY(i),xyz.getZ(i)]);
      for(let i=0;i<mesh.count;i++){
        const m=new T.Matrix4();mesh.getMatrixAt(i,m);
        m.elements[12]+=42;m.elements[13]+=4.68;m.elements[14]-=32.44;
        matrices.push(m.toArray())
      }
      scene.gate.push({name:mesh.name,p,indices:Array.from(g.index.array),matrices})
    }
  }},()=>0);
Air.build(0);Air.build(1);
assert(scene.gate.length===4&&scene.parts.filter(x=>x[0]==='chair').length===108);
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'scene.json'),JSON.stringify(scene,(k,v)=>typeof v==='number'?+v.toFixed(6):v));
console.log('static batches',scene.boxes.length,scene.panels.length,scene.gate.length);
for(const k of new Set(scene.parts.map(p=>p[0])))console.log(k,scene.parts.filter(p=>p[0]===k).length)
