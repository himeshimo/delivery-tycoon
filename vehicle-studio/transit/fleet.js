'use strict';
window.TransitFleet=(()=>{
 const buses={
  kawasaki:{name:'川崎市バス',title:'KAWASAKI CITY BUS',number:'S-3469',type:'日野ブルーリボン 2RG-KV290Q4',body:0xf3f1e7,stripe:0x1578b9,roof:0x137bbf,skirt:0xe3e4df,seat:0x416aa8,frontEntry:true,stops:['川崎駅','市役所前','試験停留所','営業所']},
  tokyu:{name:'東急バス',title:'TOKYU BUS',number:'AO1622',type:'日野ブルーリボン QDG-KV290Q1',body:0xbabdc2,stripe:0xb61d29,roof:0xbebec2,skirt:0x267bad,seat:0x38457e,frontEntry:true,stops:['青葉台駅','試験停留所Ａ','試験停留所Ｂ','折返場']},
  odakyu:{name:'小田急バス',title:'ODAKYU BUS',number:'16-F9377',type:'いすゞエルガ QDG-LV290N1',body:0xfffaf1,stripe:0xb52630,roof:0xf5f3e9,skirt:0xae2630,seat:0x61aab6,frontEntry:true,short:true,stops:['登戸駅','試験停留所Ａ','試験停留所Ｂ','営業所']},
  takushoku:{name:'北海道拓殖バス',title:'TAKUSHOKU BUS',number:'60',type:'いすゞエルガ 2TG-LV290Q3',body:0xf7f5ed,stripe:0xb71f2b,roof:0xb3212f,skirt:0xbd2931,seat:0x576e98,frontEntry:false,stops:['帯広駅','試験停留所Ａ','試験停留所Ｂ','営業所']}
 };
 // Retain axle assemblies and steps at full scale. Take 700 mm out of the low floor bay and 150 mm out of the extremities.
 const longZ=z=>z+.075*THREE.MathUtils.clamp((-4.6-z)/.93,0,1)-.075*THREE.MathUtils.clamp((z-4.68)/.85,0,1);
 const shortZ=z=>longZ(z)+.35-.70*THREE.MathUtils.clamp((z+2.44)/1.03,0,1);
 function fitBus(root,meta,short){
  const mapZ=short?shortZ:longZ;
  root.updateMatrixWorld(true);
  const pt=new THREE.Vector3(),origin=new THREE.Vector3(),original=new Map();
  root.traverse(n=>original.set(n,n.matrixWorld.clone()));
  root.traverse(n=>{
   if(n===root)return;
   const m=original.get(n);origin.setFromMatrixPosition(m);origin.z=mapZ(origin.z);
   n.position.copy(n.parent.worldToLocal(origin));n.updateMatrixWorld(true);
   if(!n.isMesh)return;
   const g=n.geometry.clone(),p=g.attributes.position,inv=n.matrixWorld.clone().invert();
   for(let i=0;i<p.count;i++){pt.fromBufferAttribute(p,i).applyMatrix4(m);pt.z=mapZ(pt.z);pt.applyMatrix4(inv);p.setXYZ(i,pt.x,pt.y,pt.z)}
   p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();n.geometry=g;
  });
  const seen=new Set();
  function remap(o,key){if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);
   if(Array.isArray(o)&&o.length===3&&o.every(Number.isFinite)){if(key!=='size')o[2]=mapZ(o[2]);return}
   if(Number.isFinite(o.z))o.z=mapZ(o.z);
   for(const [k,v] of Object.entries(o)){if(['fromZ','toZ','from','to','axleZ'].includes(k)&&Number.isFinite(v))o[k]=mapZ(v);else remap(v,k)}
  }
  remap(meta,'');meta.length=short?10.43:11.13;meta.wheelbase=short?5.30:6.0;
 }
 function createBridge(){
  const g=new THREE.Group();g.name='Passenger_boarding_bridge';
  const box=(size,col,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color:col,roughness:.68}));m.position.set(x,y,z);g.add(m);return m};
  const terminal=-101;
  // Fixed concourse joins the test terminal facade at x=-127 m.
  box([26,1.96,2.44],0xc2cbcf,-114,3.65,0);
  for(const side of [-1,1]){
    box([25.8,.82,.035],0x587782,-114,3.83,side*1.23);
    for(let x=-126;x<=-102;x+=2.5)box([.075,1,.07],0xb8c2c4,x,3.83,side*1.24);
  }
  for(const x of [-122,-110])box([.55,2.75,.68],0x828e92,x,1.37,0);
  box([.65,3,.65],0x707b80,terminal,1.5,0);
  box([8,1.85,2.22],0xc5d1d3,terminal+4,3.63,0);
  const tunnel=box([1,1.66,2.04],0xaebfc2,terminal+8,3.62,0),seal=box([.40,1.94,2.18],0x465151,terminal+8,3.65,0);
  g.userData.place=(time,pose,meta)=>{
   const parked=pose.phase==='駐機',t=time%TransitFlight.duration;
   const smooth=x=>THREE.MathUtils.smoothstep(x,0,1);
   const u=parked?smooth(t/2)*(1-smooth((t-5)/3)):0;
   const [x,,z]=meta.anchors.boardingLeftFront;g.position.z=150+z;
   const start=terminal+7.6,end=start+1.4+u*(-80+x-.20-start-1.4);
   tunnel.position.x=(start+end)/2;tunnel.scale.x=end-start;seal.position.x=end;
   g.userData.extension=u;
  };
  return g
 }
 const tokachiConsist=[
  {car:4,asset:'rail',kind:'',reverse:false,length:21.67},
  {car:3,asset:'rail-middle1200',kind:'middle1200',reverse:false,length:21.30},
  {car:2,asset:'rail-middle1100',kind:'middle1100',reverse:false,length:21.30},
  {car:1,asset:'rail-green',kind:'green',reverse:true,length:21.67}
 ];
 function assetPath(asset,low=false,oldPaint=false){
   return 'assets/transit/'+asset+(oldPaint&&asset.startsWith('rail')?'-old':'')+(low?'-lite':'-high')+'.glb';
 }
 // Adapter for the Nambu route API. Chainage increases towards the first car.
 // Local forward in VEHICLE STUDIO is -Z. The incoming heading is used only for the track offset.
 function placeOnNambuRoute(route,center,side=()=>0){
   const point=s=>{const p=route.at(s),a=route.angle(s),d=side(s);return new THREE.Vector3(p.x+Math.cos(a)*d,p.h,p.z-Math.sin(a)*d)};
   let at=center+tokachiConsist.reduce((sum,c)=>sum+c.length,0)/2;
   let previousCoupler;
   return tokachiConsist.map(car=>{
     const station=at-car.length/2;at-=car.length;
     const front=point(station+7.2),rear=point(station-7.2);
     const axis=front.clone().sub(rear).normalize();
     const position=previousCoupler?previousCoupler.clone().addScaledVector(axis,-car.length/2):front.add(rear).multiplyScalar(.5);
     previousCoupler=position.clone().addScaledVector(axis,-car.length/2);
     if(car.reverse)axis.negate();
     return {asset:car.asset,car:car.car,position:position.toArray(),yaw:Math.atan2(-axis.x,-axis.z),pitch:Math.asin(axis.y),reverse:car.reverse};
   });
 }
 return {buses,shortZ,longZ,fitBus,createBridge,tokachiConsist,assetPath,placeOnNambuRoute};
})();
