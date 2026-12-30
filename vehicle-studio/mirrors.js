'use strict';
// Auxiliary rear cameras. Map the apertures in local space, never the housings.
window.makeRearViews=function(T,scene,renderer,stage){
 const rear=new T.PerspectiveCamera(41,1.68,.12,420);
 const tmp=new T.Vector3,seen=new Map;
 let prev=null,i=0,last=-1,frames=0,passes=0;
 function slots(v){
  if(seen.has(v))return seen.get(v);
  const out=[],bike=v.def.code!=='van';
  v.root.updateMatrixWorld(true);
  v.root.traverse(o=>{
   if(!o.isMesh||!['Mirror','Interior mirror','MirrorGlass'].includes(o.name))return;
   const inside=o.name==='Interior mirror';
   const g=o.geometry.clone(),p=g.attributes.position;
   g.computeBoundingBox();const bd=g.boundingBox,size=bd.getSize(new T.Vector3),mid=bd.getCenter(new T.Vector3);
   const side=inside?0:Math.sign(v.root.worldToLocal(o.localToWorld(mid.clone())).x),u=[];
   for(let i=0;i<p.count;i++)u.push(1-(p.getX(i)-bd.min.x)/size.x,(p.getY(i)-bd.min.y)/size.y);
   g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
   const rt=new T.WebGLRenderTarget(inside?384:240,144,{depthBuffer:true,minFilter:T.LinearFilter});
   const face=new T.MeshBasicMaterial({name:'Rear feed',map:rt.texture,side:T.DoubleSide,color:0xe3eef6});
   out.push({o,g,mid,side,rt,face,bike,inside,material:o.material,old:o.geometry})
  });
  seen.set(v,out);return out
 }
 function update(v,enabled,t){
  if(prev&&(!enabled||v!==prev)){
   for(let a of slots(prev)){a.o.geometry=a.old;a.o.material=a.material}
   prev=null
  }
  passes=0;if(!enabled)return;
  const mirrors=slots(v),init=v!==prev;prev=v;
  if(!init&&t-last<.016)return;
  last=t;
  if(!mirrors.length)return;
  const prior=renderer.getRenderTarget(),was=renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate=false;
  v.root.updateMatrixWorld(true);
  stage.contact.visible=false;v.root.visible=false;
  for(let k=0;k<(init?mirrors.length:1);k++){
   const a=mirrors[(i++)%mirrors.length];
   let eye=a.o.localToWorld(a.mid.clone());
   // Interior feed represents a camera just above the rear window.
   if(a.inside)eye=v.root.localToWorld(new T.Vector3(0,1.56,1.66));
   const q=v.root.getWorldQuaternion(new T.Quaternion);
   rear.position.copy(eye);rear.up.set(0,1,0).applyQuaternion(q);
   rear.aspect=a.inside?2.6:1.68;rear.fov=a.inside?27:41;rear.updateProjectionMatrix();
   rear.lookAt(tmp.set(a.side*(a.bike?.23:.19),-.13,1).applyQuaternion(q).add(eye));
   renderer.setRenderTarget(a.rt);renderer.render(scene,rear);passes+=renderer.info.render.calls;
   a.o.material=a.face;a.o.geometry=a.g;frames++
  }
  renderer.setRenderTarget(prior);renderer.shadowMap.autoUpdate=was;
  stage.contact.visible=true;v.root.visible=true
 }
 return {update,get count(){return prev?slots(prev).length:0},get frames(){return frames},get calls(){return passes}}
};
