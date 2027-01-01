// ROAD • keep the Studio vehicle rig separate from Nambu's traffic solver.
// Only the selected vehicle needs a working interior. Static LODs share meshes.
const Road20=(()=>{
 const limits=Object.freeze({van:140,pcx:98});
 const choices=[['van','DURVAN　'+limits.van+' km/h'],['pcx','PCX 125　'+limits.pcx+' km/h'],['gyro','GYRO CANOPY'],
                ['outside','追従／運転席'],['garage','南口の駐車場'],['stock','従来の運転席']];
 const ids=['van','pcx','gyro'],pi=Math.PI,D=pi/180,theta=.6655;
 const lot=(u,v)=>[110.91+Math.cos(theta)*u-Math.sin(theta)*v,
                     262.58+Math.sin(theta)*u+Math.cos(theta)*v];
 // Empty bays 3 and 4 of the original south car park (zero-based).
 const slots={van:lot(15.275,-5.63),pcx:lot(12.12,-5.33),gyro:lot(13.36,-5.33)};
 const fleet=new Map(),eye=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3();
 let id='',chase=false,speed=0,steer=0,lean=0,signal='off',brake=false;
 let activeTraffic=null,lastTraffic=null,shadowMap,stopped=null;
 const active=()=>!!id&&S.cab&&!S.air&&Studio20.enabled;
 const topSpeed=()=>active()?(limits[id]??60):60;
 function contact(asset){
   if(!shadowMap){
     const c=document.createElement('canvas');c.width=c.height=64;
     const g=c.getContext('2d'),d=g.createRadialGradient(32,32,2,32,32,32);
     d.addColorStop(0,'#0009');d.addColorStop(.56,'#0006');d.addColorStop(1,'#0000');
     g.fillStyle=d;g.fillRect(0,0,64,64);
     shadowMap=new T.CanvasTexture(c)
   }
   const [w,,l]=asset.def.collision.size;
   const sm=new T.Mesh(new T.PlaneGeometry(1.6*w,1.45*l),
    new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
   sm.rotation.x=-pi*.5;sm.position.y=.016;asset.root.add(sm)
 }
 function make(k){
   if(fleet.has(k))return fleet.get(k);
   const v=RoadFactory.build(k,true,true);
   // Avoid stale sun shadows after leaving a bay. Retain Studio's materials,
   // control hierarchy, lamp roles and merged rigid geometry.
   v.root.traverse(o=>{if(o.isMesh)o.castShadow=false});
   v.paint(v.def.paint[k==='van'?2:k==='pcx'?4:0][1]);
   v.root.name='ROAD20 '+k;v.root.visible=false;
   contact(v);world.add(v.root);fleet.set(k,v);return v
 }
 function park(k,v){
   const [x,z]=slots[k];
   if(v.parked)return;
   v.root.position.set(x,ground(x,z)+.082,z);
   const h=Math.sin(theta),c=Math.cos(theta);
   const pitch=Math.atan2(ground(x-h,z+c)-ground(x+h,z-c),2);
   const roll=Math.atan2(ground(x-c,z-h)-ground(x+c,z+h),2);
   v.root.rotation.set(pitch,pi-theta,roll,'YXZ');
   v.parked=true
 }
 // Runtime proxies have no full interior. The traffic instance shares its
 // mesh buffers with the parked van, except for brake lamp state.
 const bays=new Map();
 function display(k){
   if(bays.has(k))return bays.get(k);
   const source=RoadLOD[k];
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(source):Uint8Array.from(atob(source),x=>x.charCodeAt(0));
   const d=new DataView(bytes.buffer),root=new T.Group();
   const matte=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.18});
   const lut=Float32Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,0,0),T.SRGBColorSpace).r);
   for(let j=0;j<bytes.length;){
     const key=String.fromCharCode(...bytes.subarray(j,j+12)).replace(/\0/g,'');
     const size=d.getUint32(j+12,true),count=d.getUint32(j+16,true);
     const p=new Float32Array(size*3),n=new Int8Array(size*3),c=new Float32Array(size*3);
     const g=new T.BufferGeometry(),m=key==='glass'?matte.clone():matte;
     if(key==='glass')Object.assign(m,{transparent:true,depthWrite:false,opacity:.29,forceSinglePass:true});
     const mesh=new T.Mesh(g,m);
     mesh.name=key;mesh.receiveShadow=true;
     mesh.position.fromArray(new Float32Array(bytes.buffer,j+20,3));
     j+=32;
     for(let i=0;i<size*3;i+=3,j+=12){
       for(let q=0;q<3;q++){
         p[i+q]=d.getInt16(j+2*q,true)*.00025;
         n[i+q]=d.getInt8(j+6+q);
         c[i+q]=lut[d.getUint8(j+9+q)]
       }
     }
     g.setAttribute('position',new T.BufferAttribute(p,3));
     g.setAttribute('normal',new T.BufferAttribute(n,3,true));
     g.setAttribute('color',new T.BufferAttribute(c,3));
     g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,j,count),1));
     j+=(count+count%2)*2;
     root.add(mesh)
   }
   const unit={def:RoadFactory.catalog[k],root};
   root.name='ROAD20 bay '+k;root.visible=false;
   contact(unit);world.add(root);bays.set(k,unit);
   park(k,unit);return unit
 }
 let npc,scheduled=false;
 function prepare(){
   if(npc||scheduled)return;
   scheduled=true;
   const work=()=>{
     if(!Studio20.enabled)return;
     const root=display('van').root.clone();
     const light=root.getObjectByName('brake');
     const brakeMat=light.material=light.material.clone();
     const wheels=root.children.filter(o=>o.name.startsWith('Wheel'));
     root.name='ROAD20 traffic';root.visible=false;world.add(root);
     npc={root,wheels,brakeMat};dirty=true
   };
   if(typeof requestIdleCallback==='function')requestIdleCallback(work,{timeout:2300});
   else setTimeout(work,100)
 }
 function beginTraffic(){
   if(!npc)return;
   npc.root.visible=false;
   activeTraffic=null;
 }
 function traffic(car,obj,distance,dt){
   if(!npc||activeTraffic||distance>68||!Studio20.enabled||car.half>2.65||car.half<1.69||car.taxi)return false;
   if(lastTraffic&&lastTraffic!==car&&!lastTraffic.gone&&npc.lock>0)return false;
   const {root,wheels,brakeMat}=npc;
   root.visible=true;root.position.copy(obj.position);
   root.rotation.set(-obj.rotation.x,obj.rotation.y+pi,0,'YXZ');
   const brake=lastTraffic===car&&car.v<npc.speed-.025||car.v<.1;
   brakeMat.emissive.setHex(brake?0xff1212:0);
   for(const mesh of wheels)mesh.rotation.x-=car.v*dt/.30;
   activeTraffic=lastTraffic=car;npc.lock=.16;npc.speed=car.v;
   return true
 }
 function dimensions(){
   if(!active())return null;
   return RoadFactory.catalog[id]
 }
 // The engine's existing eye exclusion only covers the camera's position.
 // Include the vehicle and the segment between it and the chase lens, but
 // keep traffic alongside us and traffic on a different deck.
 function obstructs(car,obj){
   if(!active())return false;
   const v=fleet.get(id);
   if(!v||Math.abs(obj.position.y-v.root.position.y)>2.75)return false;
   const x=obj.position.x-S.x,z=obj.position.z-S.z,c=Math.cos(S.yaw),s=Math.sin(S.yaw);
   const back=-x*c-z*s,side=z*c-x*s;
   const a=obj.rotation.y+S.yaw;
   const along=Math.abs(Math.sin(a)),across=Math.abs(Math.cos(a));
   const dx=car.half*along+across,dy=car.half*across+along;
   return Math.abs(side)<dy+v.def.collision.size[0]*.5 &&
     back>=-dx-v.def.collision.size[2]*.5 &&
     back<=dx+(chase?v.def.ride[2]:v.def.collision.size[2]*.5)
 }
 function floorAt(x,z){return roadElevation(x,z)+(window.stationRamp12?.(x,z)||0)}
 function switchCab(cab){
   if(!id||!Studio20.enabled||S.drive||S.air||S.cab===cab)return true;
   if(cab){
     if(!stopped)return true;
     if(Math.hypot(S.x-stopped.x,S.z-stopped.z)>3.5){
       notify('降りた車両に近づくか、車両メニューから選び直してください');
       return false
     }
     Mobility17.stop();Object.assign(S,stopped,{pitch:0,look:0,h:1.61});
     stopped=null;freeMoved=true;return true
   }
   if(Math.abs(S.v)>.35){
     notify('停車してから C で降車してください');return false
   }
   const def=dimensions(),c=Math.cos(S.yaw),s=Math.sin(S.yaw),y=floorAt(S.x,S.z);
   const span=def.collision.size[0]/2+.64;
   // The driver of the van sits on the right. For scooters prefer the left.
   for(const dir of (id==='van'?[1,-1]:[-1,1])){
     const x=S.x-s*span*dir,z=S.z+c*span*dir,height=floorAt(x,z);
     if(Math.abs(height-y)>.38||!Mobility17.canStand(x,height,z))continue;
     const at={x,y:height,z};
     if(pushParked(at,.35))continue;
     stopped={x:S.x,z:S.z,yaw:S.yaw};
     Mobility17.stop();
     Object.assign(S,{x,z,h:1.61,pitch:-.16,look:0,yaw:Math.atan2(stopped.z-z,stopped.x-x)});
     speed=steer=lean=0;signal='off';brake=false;
     fleet.get(id).apply({},0);freeMoved=true;
     notify('停車中 ・ 車両のそばで C を押すと再乗車できます');return true
   }
   notify('左右に降りられる場所がありません');return false
 }
 function avoid(at,r,v,a){
   if(!v?.root.visible)return 0;
   const p=v.root.position,dx=at.x-p.x,dz=at.z-p.z;
   if(Math.abs(dx)>4||Math.abs(dz)>4||Math.abs(at.y-p.y)>1.85)return 0;
   const c=Math.cos(a),s=Math.sin(a),x=dx*c+dz*s,z=dz*c-dx*s;
   const [w,,l]=v.def.collision.size;
   const a0=l*.5+r-Math.abs(x),b0=w*.5+r-Math.abs(z);
   if(a0<=0||b0<=0)return 0;
   const f=a0<b0?Math.sign(x||1)*a0:0,t=a0<b0?0:Math.sign(z||1)*b0;
   at.x+=c*f-s*t;at.z+=s*f+c*t;
   return Math.min(a0,b0)
 }
 function pushParked(at,r){
   if(!Studio20.enabled)return 0;
   let move=stopped&&!S.cab?avoid(at,r,fleet.get(id),stopped.yaw):0;
   if(Math.abs(at.x-124)<12&&Math.abs(at.z-266)<12)
     for(const v of bays.values())move+=avoid(at,r,v,theta+pi*.5);
   return move
 }
 function place(v){
   const a=S.yaw,c=Math.cos(a),s=Math.sin(a);
   const h=v.def.base*.5,front=roadElevation(S.x+h*c,S.z+h*s),rear=roadElevation(S.x-h*c,S.z-h*s);
   const slope=Math.atan2(front-rear,v.def.base);
   const floor=floorAt(S.x,S.z);
   v.root.position.set(S.x,Math.max(floor,(front+rear)*.5)+.098,S.z);
   v.root.rotation.set(Math.max(-.19,Math.min(.19,slope)),-a-pi/2,0,'YXZ');
   v.root.visible=true;v.parked=false
 }

 function visit(k){
   if(!Studio20.enabled)return false;
   if(k==='outside'){
     if(!active()){notify('先に運転する車両を選択してください');return false}
     chase=!chase;dirty=true;
     notify(chase?'追従カメラ ・ Cで降車':'運転席 ・ Cで降車');
     return true
   }
   if(!ids.includes(k)&&k!=='garage'&&k!=='stock')return false;
   Seats19R2.reset();Mobility17.stop();
   if(id&&fleet.has(id))fleet.get(id).root.visible=false;
   stopped=null;id=ids.includes(k)?k:'';speed=steer=lean=0;chase=false;signal='off';brake=false;
   if(k==='garage'){
     S.cab=false;jump(5,false,true);
     const [x,z]=lot(13.4,1.6),[u,w]=lot(13.72,-5.63);
     pose(x,1.67,z,u,.81,w);
     freeMoved=true;refresh(true,true);
     notify('帯広駅南口 ・ 車両を選ぶと試走地点に移動します');
     return true
   }
   if(!S.cab||S.air||Air18.inside()||Hall16.active){
     beginTour(185,false);leaveTour()
   }
   S.h=1.61;S.pitch=0;S.look=0;mode12(true);
   if(id)place(make(id));
   fullRender=dirty=true;
   notify('WASDで運転 ・ Cで降車／乗車'+(id?' ・ 追従視点は車両メニューから':''));
   return true
 }
 function step(dt,time){
   if(!Studio20.enabled)return;
   const running=active();
   if(stopped&&(running||S.drive||Math.hypot(S.x-stopped.x,S.z-stopped.z)>48))stopped=null;
   if(npc){
     npc.lock-=dt;
     if(S.drive||Hall16.active||S.air&&S.h>=300||S.z>=5300)beginTraffic()
   }else if(!S.air&&!S.drive&&S.z<5300)prepare();
   const near=!S.air&&Math.hypot(S.x-124,S.z-266)<32;
   let added=false;
   for(const k of ids){
     const player=fleet.get(k);
     if(player)player.root.visible=k===id&&(running||!!stopped);
     let v=bays.get(k);
     if(!v&&near&&!added){v=display(k);added=dirty=true}
     if(!v)continue;
     v.root.visible=near&&!((running||stopped)&&k===id)
   }
   if(running){
     const v=make(id),w=Mobility17.steering();
     const next=S.drive?(S.run?speedAt(S.s)/3.6:0):S.v;
     steer=(w?.bend||0)/D;
     lean=id==='van'?0:(w?.lean||0)/D;
     signal=steer>1.5?'left':steer< -1.5?'right':'off';
     brake=!!w?.braking||Math.abs(next)<Math.abs(speed)-dt*2;
     speed=next;
     v.apply({speed:speed*3.6,steer,lean,brake,head:true,signal},dt);
     place(v);
     Studio20.sound('road',S.x,S.z,Math.abs(speed),0)
   }else if(npc?.root.visible){
     const p=npc.root.position;Studio20.sound('road',p.x,p.z,npc.speed,0)
   }
 }
 const angles=new T.Euler();
 function camera(cam){
   if(!active())return false;
   const v=make(id);place(v);
   const q=v.root.quaternion;
   eye.fromArray(chase?v.def.ride:v.model.userData.eye);
   const pitch=(chase?-.255:id==='van'?-.136:-.235)+S.pitch+(S.drive?S.tilt:0);
   look.set(0,0,-1).applyEuler(angles.set(pitch,-S.look,0,'YXZ'));up.set(0,1,0);
   if(id!=='van'&&!chase)v.rider(eye,look,up);
   eye.applyQuaternion(q).add(v.root.position);look.applyQuaternion(q).add(eye);
   cam.position.copy(eye);cam.up.copy(up).applyQuaternion(q);cam.lookAt(look);
   cam.up.set(0,1,0);
   return true
 }
 function status(){
   return {id,active:active(),chase,speed,steer,lean,signal,brake,stopped:!!stopped,
    loaded:[...fleet.keys()],parked:[...bays.values()].filter(v=>v.root.visible&&v.parked).length,
    traffic:!!npc?.root.visible,trafficMeshes:npc?.root.children.length||0}
 }
 return {choices,visit,active,topSpeed,step,camera,status,dimensions,beginTraffic,traffic,switchCab,pushParked,obstructs}
})();
