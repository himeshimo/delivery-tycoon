// Foliage generated locally. Sector split inspired by Himeyama app/forest.js;
// crown displacement adapted from app/props.js (f55cace), no tree photos.
'use strict';
window.UrbanGrove=(()=>{
 function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
 function lump(T){
  const g=new T.IcosahedronGeometry(.5,1),a=g.attributes.position,c=[];
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),y=a.getY(i),z=a.getZ(i),f=Math.sin(x*37+y*11)*Math.cos(y*22+z*33);
   let d=.94+.143*f,s=.62+y*.535+f*.155;
   a.setXYZ(i,x*d,y*d,z*d);c.push(s,s,s*.96)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
 }
 function leafy(T,onlyCrown=false){
  const canvas=document.createElement('canvas'),r=seed(3056),w=512,h=onlyCrown?512:768;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  function branch(x,y,tx,ty,line){
   c.strokeStyle='#524337';c.lineWidth=line;c.lineCap='round';c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+(tx-x)*.32,y+(ty-y)*.79,tx,ty);c.stroke()
  }
  if(!onlyCrown)branch(256,780,241,180,14);
  let list=[];
  for(let i=0;i<95;i++){
   let t=r()*Math.PI*2,d=Math.sqrt(r()),x=252+196*d*Math.cos(t),y=261+206*d*Math.sin(t);
   if(!onlyCrown&&i%3===0)branch(253,Math.min(609,y+138),x,y,2+r()*5);
   list.push([x,y,r()])
  }
  for(let [x,y,d] of list){
   const s=25+r()*34;
   for(let i=0;i<370;i++){
    const a=r()*6.283,b=Math.pow(r(),.73)*s,dy=b*Math.sin(a);
    const light=17+d*15+(450-y)*.022-15*dy/s+(r()-.5)*18;
    c.fillStyle='hsl('+(76+r()*22)+', '+(24+r()*24)+'%, '+light+'%)';
    c.beginPath();c.ellipse(x+b*Math.cos(a),y+dy,2+r()*3,1+r()*1.6,4*r(),0,6.284);c.fill()
   }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.30});
  const p=[],uv=[],normal=[];
  for(let j=0;j<3;j++){
   let t=j*Math.PI/3;
   for(let [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    let a=(x-.5)*(onlyCrown?1:4);
    p.push(a*Math.cos(t),onlyCrown?y-.5:y*6,a*Math.sin(t));uv.push(x,y);
    normal.push(.38*(x-.5)*Math.cos(t),.93,.38*(x-.5)*Math.sin(t))
   }
  }
  const geo=new T.BufferGeometry();
  for(let [name,data,size] of [['position',p,3],['normal',normal,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  return {geo,mat}
 }
 function prototypeTree(T){const {geo,mat}=leafy(T);return new T.Mesh(geo,mat)}
 function make(T,scene,items){
  const group=new T.Group(),dummy=new T.Object3D(),color=new T.Color(),cells=new Map();
  const {geo,mat}=leafy(T),far=lump(T),distant=new T.MeshLambertMaterial({vertexColors:true});
  for(let o of items){
   let a=Math.floor(o[0]/180),b=Math.floor(o[2]/180),key=a*100+b;
   if(!cells.has(key))cells.set(key,{x:a*180+90,z:b*180+90,rows:[]});
   cells.get(key).rows.push(o)
  }
  for(let cell of cells.values()){
   const near=cell.near=new T.InstancedMesh(geo,mat,cell.rows.length);
   const low=cell.low=new T.InstancedMesh(far,distant,cell.rows.length);
   near.castShadow=near.receiveShadow=low.receiveShadow=true;
   cell.rows.forEach(([x,h,z,r,t],i)=>{
    dummy.rotation.y=6.28*t;dummy.position.set(x,h-.14,z);dummy.scale.set(r*.51,r*(.38+.12*t),r*.51);dummy.updateMatrix();
    near.setMatrixAt(i,dummy.matrix);near.setColorAt(i,color.setRGB(.6+.58*t,.72+.37*t,.69+.33*t));
    dummy.position.y=h+r*1.52;dummy.scale.set(r*2,r*(1.8+t*.54),r*2);dummy.updateMatrix();
    low.setMatrixAt(i,dummy.matrix);low.setColorAt(i,color.setHSL(.209+.085*t,.30,.29+.11*t))
   });
   group.add(near,low)
  }
  group.userData.update=cam=>{
   for(let c of cells.values()){
    const dist=Math.hypot(c.x-cam.position.x,c.z-cam.position.z,cam.position.y);
    c.near.visible=dist<(c.near.visible?332:302);c.low.visible=!c.near.visible&&dist<2600
   }
  };
  scene.add(group);return group
 }
 return {make,prototypeTree,lump,leafy}
})();
