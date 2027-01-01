'use strict';
/* Closed test oval with two tangent straights. Distance is measured on the centreline. */
window.TransitGrounds=(()=>{
 const T=THREE;
 function track(mode){
  const straight=mode==='bus'?108:230,r=mode==='bus'?24:115,arc=Math.PI*r,total=2*(straight+arc);
  function sample(distance){
   let s=((distance+straight/2)%total+total)%total;
   if(s<straight)return {x:0,z:straight/2-s,yaw:0,curve:0};
   s-=straight;
   if(s<arc){const a=s/r;return {x:r*(1-Math.cos(a)),z:-straight/2-r*Math.sin(a),yaw:-a,curve:1/r}}
   s-=arc;
   if(s<straight)return {x:2*r,z:-straight/2+s,yaw:-Math.PI,curve:0};
   const a=(s-straight)/r;return {x:r*(1+Math.cos(a)),z:straight/2+r*Math.sin(a),yaw:-Math.PI-a,curve:1/r}
  }
  return {sample,total};
 }
 function build(mode){
  const air=mode==='air',rail=mode==='rail',root=new T.Group(),batches=new Map(),dummy=new T.Object3D();
  function box(color,x,y,z,w,h,l,yaw=0){
   if(!batches.has(color))batches.set(color,[]);
   dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();batches.get(color).push(dummy.matrix.clone())
  }
  const route=track(mode),field=air?16000:3000;
  box(0x92a384,0,-.65,0,field,1,field);
  function strip(width,height,y,color,lateral){
   const p=[],idx=[],N=Math.ceil(route.total/2);
   for(let i=0;i<=N;i++){
    const a=route.sample(route.total*i/N);
    for(const k of [-.5,.5]){const off=lateral+k*width;p.push(a.x+off*Math.cos(a.yaw),y+height,a.z-off*Math.sin(a.yaw))}
    if(i>0){const n=i*2;idx.push(n-2,n-1,n,n,n-1,n+1)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();root.add(new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:1,side:T.DoubleSide})))
  }
  if(air){
   box(0x495053,0,-.08,0,45,.14,2800);box(0x828781,-70,-.09,160,98,.14,198);
   for(const z of [94,230])box(0x69716b,-28,-.07,z,76,.12,33);
   for(let z=-1380;z<1390;z+=36)box(0xe1e4dc,0,.003,z,.7,.012,17);
   for(const s of [-1,1]){
    box(0xdce0d8,21*s,0,0,.3,.02,2700);
    for(let i=0;i<6;i++)box(0xe8ece7,s*(2+3*i),.008,-1330,1.6,.02,34);
   }
   box(0xe3be58,-80,.015,143,.18,.03,48);
   box(0xdfddce,-144,4,150,34,8,125);box(0x647e83,-126.9,5,150,.25,4,122);box(0xc0c8c3,-143.4,8.3,150,36,.65,129);
   for(let z=91;z<=210;z+=6)box(0xced6cf,-126.5,5,z,.4,4.3,.22);
   box(0xbec4b7,-160,13,64,5,26,5);box(0x526b70,-160,26,64,10,4,10);
  }else{
   strip(rail?4.6:8,0,rail?-.13:-.015,rail?0x696b63:0x454e50,0);
   if(rail){
    for(let s=0;s<route.total;s+=.72){const a=route.sample(s);box(0x504e47,a.x,-.09,a.z,2.4,.13,.2,a.yaw)}
    for(const off of [-.5335,.5335])strip(.09,0,-.002,0x929b9b,off)
   }else{
    for(const off of [-3.7,3.7])strip(.09,0,.003,0xd6dad1,off);
    for(let s=0;s<route.total;s+=9){const a=route.sample(s);box(0xecead9,a.x+1.65*Math.cos(a.yaw),.003,a.z-1.65*Math.sin(a.yaw),.12,.012,4,a.yaw)}
   }
   const p=rail?-4.1:-4.8,deck=rail?.92:.16,zlen=rail?122:36,w=rail?5:6.3;
   box(0xb5b9ae,p,deck/2-.012,rail?32:6,w,deck,zlen);
   box(0xe4c965,p+w/2-.31,deck+.001,rail?32:6,.22,.014,zlen-.4);
   if(!rail){const stop=route.sample(route.total/2),x=stop.x-p;
    box(0xb5b9ae,x,deck/2-.012,0,w,deck,zlen);box(0xe4c965,x-w/2+.31,deck+.001,0,.22,.014,zlen-.4);
    box(0x54645d,x,1.25,4,.085,2.5,.085);box(0xdde8dd,x,2.42,4,.14,.52,.55)}
   const shelter=rail?22:14;
   for(const z of [shelter-3,shelter+3])box(0x54645d,p-1,deck+1.55,z,.12,3.1,.12);
   box(0xb8c9bd,p-.45,deck+3.14,shelter,2.7,.13,7.4);
   box(0x384d51,p-1.1,deck+2.36,shelter,.15,.50,2.2);
   box(0x8e6d4b,p-.36,deck+.49,shelter,.5,.13,2.8);
   for(const n of [-1,1])box(0x43565a,p-.36,deck+.24,shelter+n,.3,.5,.14);
   // Rural horizon and field windbreaks are scenery for a synthetic test course.
   for(let i=0;i<18;i++){
    const x=26+(i%3)*17,z=-190+i*24;
    if(rail && x<55)continue;
    box(i%2?0xaaa999:0xbeab91,x,2.5,z,8,5,10);box(0x647775,x,5.12,z,8.5,.45,10.5);
    for(const u of [-3,0,3]){box(0x58747b,x-4.03,3.2,z+u,.1,1.45,1.7);box(0xe0d9c4,x-4.1,2.43,z+u,.18,.1,1.85)}
   }
  }
  const treePositions=[];
  for(let i=0;i<64;i++){
   const z=(i-32)*(air?48:8),x=(air?260:-32)-Math.cos(i*19)*6;
   box(0x716950,x,1.7,z,.5,3.4,.5);
   treePositions.push([x,4.2+Math.sin(i)*.5,z])
  }
  const foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x638163,flatShading:true}),treePositions.length);
  treePositions.forEach(([x,y,z],i)=>{dummy.position.set(x,y,z);dummy.scale.set(2.1,3.2,2);dummy.rotation.set(0,i,0);dummy.updateMatrix();foliage.setMatrixAt(i,dummy.matrix)});
  root.add(foliage);
  const geometry=new T.BoxGeometry();
  for(const [color,matrices] of batches){const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color,roughness:.88}),matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();root.add(mesh)}
  return root
 }
 return {track,build}
})();
