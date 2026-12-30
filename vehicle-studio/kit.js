'use strict';
window.makeKit=function(kind,low=false){
 const T=THREE,pi=Math.PI,lights={},cache=new Map;
 function place(parent,obj,name,pos,rot){
  obj.name=name||'Part';if(pos)obj.position.fromArray(pos);if(rot)obj.rotation.set(...rot);
  if(parent)parent.add(obj);return obj
 }
 const group=(p,n,pos,rot)=>place(p,new T.Group,n,pos,rot);
 const mesh=(p,n,g,m,pos,rot)=>place(p,new T.Mesh(g,m),n,pos,rot);
 function mat(name,color=0xffffff,metalness=0,roughness=.5,extra={}){
  return new T.MeshStandardMaterial({name,color,metalness,roughness,...extra})
 }
 function lamp(role,color,strength=2){
  const light=mat('Light_'+role,color,.08,.22,{emissive:color,emissiveIntensity:0});
  light.userData={role,strength};(lights[role]??=[]).push(light);return light
 }
 const paint=new T.MeshPhysicalMaterial({name:'BodyPaint',color:kind==='gyro'?0xf3f5f4:kind==='pcx'?0xe6ebee:0x55565d,metalness:kind!=='van'?.32:.56,roughness:kind!=='van'?.29:.32,clearcoat:.65,clearcoatRoughness:.19,side:T.DoubleSide});
 const roof=new T.MeshPhysicalMaterial({name:'RoofPaint',color:0x191b21,metalness:.2,roughness:.32,clearcoat:.6,clearcoatRoughness:.21,side:T.DoubleSide});
 function canvasMaterial(c,name,alpha=false){
   let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
   t.name=name;return new T.MeshBasicMaterial({name,map:t,alphaTest:alpha?.2:0,side:T.DoubleSide,toneMapped:false})
 }
 function label(text,fg='#fff',bg=null,aspect=4,font='bold',family='Arial'){
  const key=JSON.stringify([text,fg,bg,aspect,font,family]);if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=Math.min(1024,Math.max(80,Math.round(aspect*156)));c.height=Math.round(c.width/aspect);
  let g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;
  g.font=font+' '+Math.round(c.height*.8)+'px '+family+', "Yu Gothic UI", sans-serif';g.fillText(text,c.width/2,c.height*.54,c.width*.955);
  const m=canvasMaterial(c,'Type_'+text,!bg);cache.set(key,m);return m
 }
 function box(p,n,m,size,pos,rot,r=0){
  let [x,y,z]=size;r=Math.min(r,Math.min(...size)*.4999);
  let count=r>0?(low?3:7):1;
  let g=new T.BoxGeometry(x,y,z,count,count,count);
  if(r>0){
   const v=g.attributes.position,a=g.attributes.normal;
   const q=new T.Vector3,b=new T.Vector3,d=new T.Vector3(x/2-r,y/2-r,z/2-r),neg=d.clone().negate();
   for(let i=0;i<v.count;i++){
    q.fromBufferAttribute(v,i);
    for(let j=0;j<3;j++){
      const k=Math.round((q.getComponent(j)/size[j]+.5)*count),h=(count-1)/2;
      q.setComponent(j,Math.sign(k-count/2)*(d.getComponent(j)+r*(1-Math.min(k,count-k)/h)))
    }
    b.copy(q).clamp(neg,d);q.sub(b).normalize();
    a.setXYZ(i,q.x,q.y,q.z);b.addScaledVector(q,r);v.setXYZ(i,b.x,b.y,b.z)
   }
  }
  return mesh(p,n,g,m,pos,rot)
 }
 function tube(p,n,m,arr,r,segments,radial=10,closed=false){
   const pts=arr.map(a=>a.isVector3?a:new T.Vector3(...a)),line=pts.length===2?new T.LineCurve3(...pts):new T.CatmullRomCurve3(pts,closed);
   return mesh(p,n,new T.TubeGeometry(line,segments||(pts.length===2?1:(pts.length-1)*(low?2:5)),r,low?Math.max(5,radial>>1):radial,closed),m)
 }
 function rod(p,n,m,a,b,r,r2=r,sides=20){
  let x=new T.Vector3(...a),y=new T.Vector3(...b),u=y.clone().sub(x);
  const o=mesh(p,n,new T.CylinderGeometry(r2,r,u.length(),low?Math.max(5,sides>>1):sides),m,x.lerp(y,.5).toArray());
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.normalize());return o
 }
 function oval(p,n,m,rs,pos,rot,segments=24){
  let k=low?Math.max(8,segments>>1):segments;
  let g=new T.SphereGeometry(1,k,Math.max(5,k>>1));g.scale(...rs);return mesh(p,n,g,m,pos,rot)
 }
 function ring(p,n,m,r,t,pos,rot,segments=64){
  return mesh(p,n,new T.TorusGeometry(r,t,low?6:12,low?Math.max(12,segments>>1):segments),m,pos,rot)
 }
 function grid(p,n,m,nu,nv,fn){
  let v=[],uv=[],f=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   let a=i/nu,b=j/nv,pt=fn(a,b);v.push(...(pt.isVector3?pt.toArray():pt));uv.push(a,b);
   let k=i+j*(nu+1);if(j<nv&&i<nu)f.push(k,k+1,k+nu+1,k+1,k+nu+2,k+nu+1)
  }
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(f);g.computeVertexNormals();
  return mesh(p,n,g,m)
 }
 const {dial,setSpeed}=kind==='gyro'?{dial:null,setSpeed:()=>{}}:makeCluster(kind,low,canvasMaterial);
 function setLight(role,on){for(let m of lights[role]||[])m.emissiveIntensity=on?m.userData.strength:0}
 setSpeed(0);
 return {T,kind,low,group,mat,paint,roof,lamp,dial,label,mesh,box,tube,rod,oval,ring,grid,setSpeed,setLight,lights}
};
