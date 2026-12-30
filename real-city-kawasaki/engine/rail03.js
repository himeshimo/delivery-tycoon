// Himeyama / nambu-simulator f55cace44317. Adapted app/e233.js instance
// pools and app/trains.js destination. Detailed provenance in docs/rail03.md.
'use strict';
globalThis.Rail03=(()=>{
 function destination(T,to){
  if(typeof document==='undefined')return new T.MeshBasicMaterial();
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle='#0a0a0a';g.fillRect(0,0,1024,256);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#ffd400';g.font='bold 92px "BIZ UDPGothic", "Yu Gothic", sans-serif';
  g.fillText('各駅',143,82);g.fillText('停車',143,176);
  g.fillStyle='#ffffff';g.font='bold 190px "BIZ UDPGothic", "Yu Gothic", sans-serif';
  g.fillText(to[0],500,130);g.fillText(to[1],784,130);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
 }

 // Little-endian packed vertex attributes, local +Y up, +Z towards the cab.
 function decode(T,[count,n,encoded],display){
  const s=atob(encoded),raw=new Uint8Array(s.length);
  for(let i=0;i<raw.length;i++)raw[i]=s.charCodeAt(i);
  const bytes=new DataView(raw.buffer),step=display?16:12;
  if(count*step+2*n!==raw.byteLength)throw Error('Rail03 geometry mismatch');
  const p=new Float32Array(count*3),norm=new Int8Array(count*3),c=new Uint8Array(count*3);
  const uv=display?new Uint16Array(count*2):null;
  for(let i=0;i<count;i++){
   const a=i*step;
   for(let j=0;j<3;j++){
    p[3*i+j]=bytes.getInt16(a+2*j,true)/3000;
    norm[3*i+j]=bytes.getInt8(a+6+j);
    c[3*i+j]=bytes.getUint8(a+9+j)
   }
   if(uv){uv[2*i]=bytes.getUint16(a+12,true);uv[2*i+1]=bytes.getUint16(a+14,true)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
  g.setAttribute('color',new T.BufferAttribute(c,3,true));
  if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2,true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer,count*step,n),1));
  g.computeBoundingBox();
  return g
 }

 function stock(T,t,kind,group,data){
  const design=data.types[kind],name=kind?'Odakyu 4000':'E233 Nambu';
  const painted=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.13,side:T.DoubleSide});
  const seats=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const glass=new T.MeshPhongMaterial({color:0x314552,specular:0xb5d3e3,shininess:72,transparent:true,
   opacity:.47,depthWrite:false,side:T.DoubleSide});
  glass.forceSinglePass=true;
  const spandrel=new T.MeshLambertMaterial({color:0x283b46,side:T.DoubleSide});
  const light=new T.MeshBasicMaterial({color:0xfff5d5}),red=new T.MeshBasicMaterial({color:0xff2c17});
  const dark=new T.MeshBasicMaterial({color:0x271e22}),board=destination(T,kind?'新宿':'立川');
  const all=[],shapes=new Map(),dummy=new T.Matrix4(),turn=new T.Matrix4().makeRotationY(Math.PI);
  const widths=new T.Matrix4().makeScale(kind?1:.964,1,1);
  // Height of the original collector head is 4.977 m, local wire is 5.03 m.
  const pan=new T.Matrix4().makeTranslation(0,.053,7);
  function geometry(key,part){
   const index=design[key][part];
   if(!shapes.has(index))shapes.set(index,decode(T,data.buffers[index],part==='display'));
   return shapes.get(index)
  }
  // e233.js #mesh, begin, #add and end. Use the local consist length for
  // capacity so no car is silently lost. Keep the cab LEDs directional.
  function pool(key,parts){
   const meshes=Object.entries(parts).map(([part,mat])=>{
    const mesh=new T.InstancedMesh(geometry(key,part),mat,t.carCount);
    mesh.name=name+' / '+key+' / '+part;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    Object.assign(mesh,{count:0,visible:false,frustumCulled:false,castShadow:false,receiveShadow:true});
    group.add(mesh);return mesh
   });
   const car={count:0,meshes};all.push(car);
   return matrix=>{
    for(const mesh of meshes)mesh.setMatrixAt(car.count,matrix);
    car.count++
   }
  }
  const kits=['cab','middle'].map(key=>({
   body:pool(key,{skin:painted,display:board}),
   inside:pool(key,{seats,glass}),
   opaque:pool(key,{glass:spandrel})
  }));
  const lead=pool('cab',{headlight:light,taillight:dark}),tail=pool('cab',{headlight:dark,taillight:red});
  const collector=pool('collector',{skin:painted});
  const bogie=geometry('bogie','skin'),oldBogie=t.trucks.geometry;
  const applied=new Uint8Array(t.carCount);
  let running=false,detail=false,interiors=0,count=0;
  const restore=()=>{
   t.trucks.geometry=oldBogie;t.wheels.visible=true;
   if(running)for(let i=0;i<t.cars.length;i++)if(applied[i]){
    const d=t.d-i*20-10;
    t.cars[i].m.visible=d>=-10&&d<=t.path.distance+10
   }
   applied.fill(0)
  };
  function update(cam,{enabled=true,full=true,night=false}={}){
   // Never change train controls, positions, dist, speed or signal state.
   let nearest=Infinity;
   if(enabled&&cam&&full){
    for(let i=0;i<t.carCount;i++){
     const d=t.d-i*20-10;
     if(d>=-10&&d<=t.path.distance+10)nearest=Math.min(nearest,t.cars[i].m.position.distanceToSquared(cam.position))
    }
   }
   const near=nearest<(running?218:192)**2;
   if(!near&&!running)return;
   for(const car of all)car.count=0;
   count=interiors=0;
   if(!near)restore();
   else{
    detail=nearest<(detail?113:95)**2;
    t.trucks.geometry=detail?bogie:oldBogie;
    t.wheels.visible=!detail;
    seats.emissive.setHex(night?0x59472d:0x0c0d0d);
    glass.opacity=night?.3:.46;
    spandrel.emissive.setHex(night?0xbf9e71:0x080e11);
    for(let i=0;i<t.carCount;i++){
     const {m}=t.cars[i],d=t.d-i*20-10;
     if(d< -10||d>t.path.distance+10){applied[i]=0;continue}
     // t.place() resets m.visible on every update. Suppress its basic shell
     // and the children (cab, pantograph, opaque glazing) for the detail LOD.
     m.visible=false;applied[i]=1;count++;
     const rear=i===t.carCount-1,kit=kits[i===0||rear?0:1];
     m.updateMatrix();dummy.copy(m.matrix);
     // Three uses -Z as the direction of movement in railway.js.
     if(!rear)dummy.multiply(turn);
     dummy.multiply(widths);kit.body(dummy);
     if(m.position.distanceToSquared(cam.position)<88**2){kit.inside(dummy);interiors++}
     else kit.opaque(dummy);
     if(!i)lead(dummy);
     else if(rear)tail(dummy);
     else if(kind?i%3===1:i===1||i===3)collector(dummy.copy(m.matrix).multiply(pan))
    }
   }
   for(const {count,meshes} of all)for(const mesh of meshes){
    mesh.visible=count>0;mesh.count=count;
    if(count)mesh.instanceMatrix.needsUpdate=true
   }
   running=near
  }
  function dispose(){
   restore();
   for(const car of all)for(const m of car.meshes){group.remove(m);m.dispose()}
   for(const g of shapes.values())g.dispose();
   for(const mat of [painted,seats,glass,spandrel,light,red,dark,board]){
    mat.map?.dispose();mat.dispose()
   }
  }
  return {update,dispose,stats:()=>({name,count,interiors,detailBogies:running&&detail})}
 }
 function attach(T,rail,data=globalThis.Rail03Data,renderer){
  if(globalThis.NambuRail||globalThis.StockDirect03)
   return globalThis.StockDirect03.attach(T,rail,renderer);
  if(!data||!rail?.trains?.length)return null;
  const group=new T.Group();group.name='Rail03';rail.group.add(group);
  const sets=rail.trains.map((t,i)=>stock(T,t,i,group,data));
  return {
   update(cam,settings){for(const set of sets)set.update(cam,settings)},
   stats:()=>sets.map(s=>s.stats()),
   dispose(){for(const set of sets)set.dispose();group.removeFromParent()}
  }
 }
 return {attach}
})();
