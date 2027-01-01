'use strict';
// Model-space contract: metres, +Y up, -Z forward, right hand coordinates.
// Positive steer => left. Presentation and game figures remain separate.
window.VehicleLibrary=(()=>{
 const T=THREE,D=Math.PI/180;
 const catalog={
 gyro:{code:'gyro',make:'HONDA',name:'GYRO CANOPY',type:'2BH-TA03  /  ミニカー仕様',year:'4 STROKE',label:'GYRO CANOPY',dimensions:[1.895,.660,1.69],base:1.410,track:.520,radius:[.2524,.1926],weight:139,info:'水冷4ストローク 49 cm³・3輪',power:'3.4 kW / 7,500 rpm',ride:[0,1.62,4.26],target:[0,.80,-.23],collision:{type:'box',size:[.88,1.7,2.14],centre:[0,.85,.069]},paint:[['シャスタホワイト','#f3f5f4'],['アクアブルー','#80afb9'],['カーボン','#383b42'],['サンド','#d1c3ae'],['ポピー','#b22d31'],['リーフ','#2a6554']]},
 pcx:{code:'pcx',make:'HONDA',name:'PCX 125',type:'8BJ-JK05',year:'2025',label:'PCX',dimensions:[1.935,.740,1.125],base:1.315,track:0,radius:[.2548,.2561],weight:133,info:'水冷4ストローク 単気筒 124 cm³',power:'9.2 kW / 8,750 rpm',ride:[0,1.34,3.65],target:[0,.57,-.25],collision:{type:'box',size:[.74,1.125,1.935],centre:[0,.5625,.01]},paint:[['ポーセリンホワイト','#e6ebee'],['ミッドナイトブルー','#324e6c'],['グラファイト','#454b50'],['チタンシルバー','#9fa5ab'],['カーミンレッド','#b32131'],['フォレスト','#265648']]},
 van:{code:'van',make:'軽ワゴン',name:'DURVAN',reading:'ダーバン',emblem:'DUR:VAN',type:'ダーバン  /  AT',year:'CONCEPT',label:'DURVAN',dimensions:[3.39,1.475,1.88],base:2.42,track:1.28,radius:[.3,.3],weight:null,info:'軽ワゴン　右ハンドル・AT・2人乗り',power:'オリジナル設計',ride:[0,2.35,6.14],target:[0,.84,-.4],collision:{type:'box',size:[1.475,1.88,3.39],centre:[0,.94,-.011]},paint:[['ガンメタリック','#55565d'],['ウォームアイボリー','#ddd6bd'],['ブルーグレー','#486886'],['ポーセリンホワイト','#e6ebee'],['パプリカ','#d45836'],['ティールグリーン','#316563']]}
 };
 const gameplay={gyro:{acceleration:1.47,deceleration:3.25,gradeLoss:.68,cargo:'box',weather:'roof',parking:'compact',fatigue:'medium',maneuver:'medium'},pcx:{acceleration:2.95,deceleration:4,gradeLoss:.39,cargo:'medium',weather:'exposed',parking:'easy',fatigue:'medium',maneuver:'high'},van:{acceleration:2.23,deceleration:3.7,gradeLoss:.54,cargo:'high',weather:'enclosed',parking:'limited',fatigue:'low',maneuver:'limited'}};
 const names=['Swing','BladePivot','SpeedNeedle','FuelNeedle','Odo0','Odo1','Odo2','Odo3','Odo4','Odo5','FrontBrakeLever','RearBrakeLever','Steer','WheelF','WheelR','SteerFL','SteerFR','WheelFL','WheelFR','WheelRL','WheelRR','SteeringWheel','WiperL','WiperR','DeliveryBag'];
 // Shared, seeded fine grain. No photography, no fetched textures.
 const grain={};
 function fabric(fine){
  let id=fine?1:0;if(grain[id])return grain[id];
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),v=g.createImageData(128,128);let seed=2317;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   let i=4*(x+128*y);seed=Math.imul(1664525,seed)+1013904223|0;
   v.data[i]=128+((seed&63)-32)*(fine?.44:1.2)+Math.cos(x*Math.PI/2)*8;
   v.data[i+1]=128+(((seed>>8)&63)-32)*(fine?.44:1.2)+Math.sin(y*Math.PI/2)*8;
   v.data[i+2]=250;v.data[i+3]=255
  }
  g.putImageData(v,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
  t.repeat.set(4,4);t.name=fine?'Fine_polymer':'Seat_grain';return grain[id]=t
 }
 function trim(root,low){
  const mats=new Set;
  root.traverse(o=>{
   if(!o.isMesh)return;
   let m=o.material;if(!m||Array.isArray(m))return;
   o.castShadow=!(m.transparent&&m.opacity<.72)&&!m.isMeshBasicMaterial;
   o.receiveShadow=o.castShadow;
   if(low||mats.has(m)||!m.isMeshStandardMaterial||m.normalMap||!o.geometry.attributes.uv)return;
   const fine=/rubber|tire|tyre|plastic|abs_dark|樹脂|ゴム|dash/i.test(m.name);
   if(fine||/seat|leather|fabric|cushion|textile|bag|シート|布/i.test(m.name)){
    m.normalMap=fabric(fine);m.normalScale.setScalar(fine?.24:.38)
   }
   mats.add(m)
  });
 }
 // Consolidate only opaque shapes sharing a material and a rigid parent.
 function combine(root){
  root.updateMatrixWorld(true);
  const sets=new Map,remove=[];
  root.traverse(m=>{
   if(!m.isMesh||m.children.length||!m.visible||Array.isArray(m.material)||/^(Mirror|MirrorGlass|Interior mirror)$/.test(m.name)||m.material.transparent||m.material.map||m.material.vertexColors||/^RadialTyre/.test(m.name)||m.userData.control||names.includes(m.name))return;
   let p=m.parent;while(p!==root&&!names.includes(p.name)&&!(/^(PlateMount|Badge|SlideDoor|Registration)/.test(p.name)||p.userData.control||p.userData.replaceable)){if(!p.visible)return;p=p.parent}
   let k=p.uuid+'|'+m.material.uuid;if(!sets.has(k))sets.set(k,{p,objs:[]});sets.get(k).objs.push(m)
  });
  for(let {p,objs} of sets.values()){
   if(objs.length<2)continue;
   const inv=p.matrixWorld.clone().invert(),v=[],norm=[],uv=[],idx=[];
   for(let o of objs){
    const geo=o.geometry,rel=inv.clone().multiply(o.matrixWorld),a=geo.attributes,
    worldN=new T.Matrix3().getNormalMatrix(rel),pt=new T.Vector3(),offset=v.length/3;
    if(!a.normal)geo.computeVertexNormals();
    for(let i=0;i<a.position.count;i++){
     pt.fromBufferAttribute(a.position,i).applyMatrix4(rel);v.push(pt.x,pt.y,pt.z);
     pt.fromBufferAttribute(a.normal,i).applyMatrix3(worldN).normalize();norm.push(pt.x,pt.y,pt.z);
     uv.push(a.uv?.getX(i)??0,a.uv?.getY(i)??0)
    }
    if(geo.index)for(let i of geo.index.array)idx.push(offset+i);else for(let i=0;i<a.position.count;i++)idx.push(offset+i);
    remove.push(o)
   }
   let g=new T.BufferGeometry;
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
   let ref=objs[0],o=new T.Mesh(g,ref.material);
   o.castShadow=ref.castShadow;o.receiveShadow=ref.receiveShadow;o.name=(ref.material.name||ref.name)+'_batch';p.add(o)
  }
  for(let o of remove)o.removeFromParent()
 }
 function fromGLB(gltf,bagFile=null){
  const asset=(gltf.scene||gltf).getObjectByName('Vehicle'),id=asset?.userData.vehicle;
  if(!catalog[id])throw Error('Unrecognized vehicle asset');
  const body=asset.getObjectByName('Lean').children[0];
  if(bagFile&&id==='pcx'){
   const bag=(bagFile.scene||bagFile).getObjectByName('DeliveryBag');
   body.add(bag);bag.position.fromArray(body.userData.bag)
  }
  return build(id,asset.userData.detail==='game',false,body)
 }
 function build(id,low=false,merge=true,imported=null){
  const K=makeKit(id,low),model=imported||(id==='pcx'?window.buildPCX:id==='gyro'?window.buildGyro:window.buildVan)(K);
  const coats=new Set,roofs=new Set;
  if(imported){
   const shared=new Map;
   model.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;o.receiveShadow=o.castShadow;
    if(m.name==='DigitalCluster'){o.material=K.dial;return}
    if(!shared.has(m.uuid))shared.set(m.uuid,m.clone());
    const local=o.material=shared.get(m.uuid),r=local.userData?.role;
    if(r){const lights=K.lights[r]??=[];if(!lights.includes(local))lights.push(local)}
    if(local.name==='BodyPaint')coats.add(local);
    if(local.name==='RoofPaint')roofs.add(local)
   })
  }else {coats.add(K.paint);roofs.add(K.roof)}
  // Record tyre vertices in wheel space before grouping rigid batches.
  const triple=id==='gyro',tyres=(triple?['WheelF','WheelRL','WheelRR']:['WheelF','WheelR']).map(n=>{
   const wheel=model.getObjectByName(n),skin=wheel?.children.find(o=>o.isMesh&&/^(RadialTyre|PCX_Rubber_batch)(?:_\d+)?$/.test(o.name))||wheel?.getObjectByName('RadialTyre');
   if(!skin)return null;
   skin.updateWorldMatrix(true,false);
   const rel=wheel.matrixWorld.clone().invert().multiply(skin.matrixWorld);
   return {wheel,verts:skin.geometry.attributes.position.clone().applyMatrix4(rel).array}
  });
  if(!imported)trim(model,low);if(merge)combine(model);
  const def=catalog[id];const mount=K.group(null,'Vehicle'),tilt=K.group(mount,'Lean'),axles={};
  tilt.add(model);
  for(let n of names){const part=model.getObjectByName(n);if(part)axles[n]={node:part,origin:triple&&/^(SpeedNeedle|FuelNeedle|Odo[0-5])$/.test(n)?new T.Quaternion:part.quaternion.clone()}}
  for(let [n,v] of Object.entries({CockpitEye:model.userData.eye,CockpitTarget:model.userData.look,BagMount:model.userData.bag,ChaseEye:def.ride,ChaseTarget:def.target}))if(v&&!imported)K.group(triple&&n.startsWith('Cockpit')?model.getObjectByName('SwingFrame')||model:model,n,v);
  Object.assign(mount.userData,{vehicle:id,version:'0.3',base:def.base,collision:def.collision,unit:'m',forward:'-Z',up:'Y',detail:low?'game':'studio'});
  const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1),q=new T.Quaternion;
  function spin(name,axis,angle){let p=axles[name];if(p)p.node.quaternion.copy(p.origin).multiply(q.setFromAxisAngle(axis,angle))}
  function paint(hex,twoTone=true){for(let m of coats)m.color.set(hex);for(let m of roofs)m.color.set(twoTone?0x191b21:hex)}
  let dist=0,seconds=0,wiping=0;
  const travel={L:0,R:0,F:0};
  function wheelContact({wheel,verts}){
   let e=wheel,xf=new T.Matrix4;
   while(e!==mount){e.updateMatrix();xf.premultiply(e.matrix);e=e.parent}
   const m=xf.elements;let h=Infinity,z0=0;
   for(let j=0;j<verts.length;j+=3){
    const h0=verts[j]*m[1]+verts[j+1]*m[5]+verts[j+2]*m[9]+m[13];
    if(h0<h){h=h0;z0=verts[j]*m[2]+verts[j+1]*m[6]+verts[j+2]*m[10]+m[14]}
   }
   return [h,z0]
  }
  function alignFront(roll){
   // The rear axle stays level. Pitch is solved about the swing joint only.
   const joint=axles.Swing.node;
   let correction=0;
   joint.rotation.set(0,0,roll,'XYZ');
   for(let step=0;step<3;step++){
    const [h,z0]=wheelContact(tyres[0]);
    if(Math.abs(h)<.00001)break;
    correction+=h/(z0-joint.position.z);
    joint.rotation.x=correction
   }
  }
  function needle(key,amount){
   const [a,b]=axles[key].node.userData.range;
   spin(key,z,a+(b-a)*Math.min(1,Math.max(0,amount)))
  }
  const swing=model.getObjectByName('Swing');
  function rider(eye,dir,up){
   const moving=triple?swing:tilt;
   if(triple)eye.sub(moving.position);
   eye.applyQuaternion(moving.quaternion).add(moving.position);
   dir.applyQuaternion(moving.quaternion);up.applyQuaternion(moving.quaternion)
  }
  function apply(state={},dt=0){
   const {speed=0,steer=0,lean=0,head=false,brake=false,signal='off',wiper=false,night=false,bag=false}=state;
   dist+=dt*speed/3.6;seconds+=dt;
   const a=steer*D;tilt.rotation.z=triple?0:lean*D;
   // Uniform sign convention. Separate inside/outside angles for the front axle.
   for(const side of ['L','R']){
    const angle=Math.atan(Math.tan(a)/(1+(side==='L'?-1:1)*def.track*Math.tan(a)/2/def.base));
    spin('SteerF'+side,y,angle);spin('WheelF'+side,x,-dist/def.radius[0]);travel[side]+=dt*speed/3.6*(triple?1+(side==='L'?-1:1)*def.track*Math.tan(a)/(2*def.base):1);
    spin('WheelR'+side,x,-travel[side]/def.radius[1])
   }
   travel.F+=dt*speed/3.6/(triple?Math.cos(a):1);
   spin('Steer',y,a);spin('WheelF',x,-travel.F/def.radius[0]);spin('WheelR',x,-dist/def.radius[1]);
   spin('SteeringWheel',z,Math.max(-7.65,Math.min(7.65,a*14.2)));
   if(wiper)wiping=(wiping+dt*.83)%1;else if(wiping)wiping=Math.min(1,wiping+dt*1.35)%1;
   for(let k of ['WiperL','WiperR','BladePivot'])spin(k,z,(axles[k]?.node.userData.sweep??1.13)*(.5-.5*Math.cos(2*Math.PI*wiping)));
   // Align both tyre envelopes with the support plane, including rake/trail.
   if(triple){
    if(!tyres.every(Boolean))throw Error('Three contact surfaces required');
    alignFront(Math.max(-24,Math.min(24,lean))*D);
    needle('SpeedNeedle',Math.abs(speed)/60);
    needle('FuelNeedle',state.fuel??.82);
    const n=Math.floor(Math.max(0,state.odometer??128)*10+1e-7);
    for(let i=0;i<6;i++)spin('Odo'+i,x,Math.floor(n/10**i)%10*Math.PI/5);
    spin('FrontBrakeLever',y,brake?-.23:0);spin('RearBrakeLever',y,brake?.23:0)
   }else if(tyres[0]&&tyres[1]){
    tilt.rotation.x=0;tilt.position.y=0;tilt.updateMatrix();
    const contacts=tyres.map(({wheel,verts})=>{
     let e=wheel,xf=new T.Matrix4;
     while(e!==mount){e.updateMatrix();xf.premultiply(e.matrix);e=e.parent}
     const m=xf.elements;let h=Infinity;
     for(let j=0;j<verts.length;j+=3)h=Math.min(h,verts[j]*m[1]+verts[j+1]*m[5]+verts[j+2]*m[9]+m[13]);
     return [h,m[14]]
    });
    const [[f,zf],[r,zr]]=contacts,dx=Math.atan2(r-f,zr-zf);
    tilt.rotation.x=dx;tilt.position.y=-f*Math.cos(dx)+zf*Math.sin(dx)
   }
   const flash=seconds%(.74)<.39;
   if(axles.DeliveryBag)axles.DeliveryBag.node.visible=bag;
   K.setLight('drl',true);K.setLight('head',head||state.highBeam);K.setLight('brake',brake);K.setLight('tail',head||state.highBeam||brake);
   K.setLight('cabin',night);K.setLight('display',true);
   for(let d of ['left','right'])K.setLight(d,flash&&(signal===d||signal==='hazard'));
   if(triple){
    const test=!!state.lampTest;
    K.setLight('turn',test||(signal!=='off'&&flash));K.setLight('beam',test||!!state.highBeam);
    K.setLight('speedWarn',test||(speed>30&&flash));K.setLight('fiWarn',test)
   }else K.setSpeed(speed,night,signal,flash,state);
  }
  apply();return {K,def,model,root:mount,axles,paint,apply,low,rider,contacts:()=>tyres.map(t=>t?wheelContact(t)[0]:null)}
 }
 return {catalog,gameplay,build,combine,names,fromGLB}
})();
