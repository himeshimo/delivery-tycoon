import * as THREE from "three";
const window={};
'use strict';
// Live LCD textures. Both skins use the same input state. All coordinates are local to the display.
window.makeCluster=function(kind,low,canvasMaterial){
 const bike=kind==='pcx',c=document.createElement('canvas'),W=bike?910:780,H=bike?210:276;
 c.width=W*(low?1:2);c.height=H*(low?1:2);
 const g=c.getContext('2d'),dial=canvasMaterial(c,'DigitalCluster');
 g.scale(c.width/W,c.height/H);dial.map.anisotropy=8;
 const rev=[0x3f,6,91,79,102,109,125,7,127,111];
 function shape(points,col){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()
 }
 function bar(x,y,w,h,col,r=0){
  g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(t,x,y,size,col,align='center',style='bold'){
  g.font=style+' '+size+'px Arial,sans-serif';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)
 }
 function stroke(points,col,t=2){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=t;g.lineJoin='round';g.lineCap='round';g.stroke()
 }
 function ring(x,y,r,col,t=2,a=0,b=2*Math.PI){g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=col;g.lineWidth=t;g.stroke()}
 function lcd(text,x,y,height,col,wide=.74,align='left',angle=.07){
  let list=String(text).split(''),width=height*wide;
  const advance=d=>width*(d===':'||d==='.'?.43:1.15);
  let start=x-list.reduce((sum,d)=>sum+advance(d),0)*(align==='right'?1:align==='center'?.5:0);
  function seg(x1,y1,x2,y2,on){
   g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));let m=Math.hypot(x2-x1,y2-y1);
   shape([[.75,0],[6,-6.6],[m-6,-6.6],[m-.75,0],[m-6,6.6],[6,6.6]],on?col:'#a4c1fe0d');g.restore()
  }
  for(let d of list){
   g.save();g.translate(start,y);g.transform(width/78,0,-height*angle/100,height/100,0,0);
   if(d===':'||d==='.'){bar(6,82,13,14,col,2);if(d===':')bar(6,31,13,14,col,2)}
   else{
    const k=rev[d]||0;
    seg(8,7,70,7,k&1);seg(70,7,70,50,k&2);seg(70,50,70,93,k&4);seg(8,93,70,93,k&8);seg(8,50,8,93,k&16);seg(8,7,8,50,k&32);seg(8,50,70,50,k&64)
   }
   g.restore();start+=advance(d)
  }
 }
 function pump(x,y,k,col){
  g.save();g.translate(x,y);g.scale(k,k);
  bar(0,0,12,18,col,1);bar(2,2,8,6,'#172238');bar(-1,17,14,2,col);
  stroke([[12,10],[14,10],[14,15],[18,15],[18,6],[15,3]],col,1.75);g.restore()
 }
 function beam(x,y,col){
  g.beginPath();g.moveTo(x,y-8);g.bezierCurveTo(x+20,y-10,x+20,y+10,x,y+8);g.closePath();g.fillStyle=col;g.fill();
  for(let j=-6;j<8;j+=4)bar(x-13,y+j-1,11,2.3,col)
 }
 const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
 let last='';
 function setSpeed(kmh,night=false,signal='off',pulse=false,state={}){
  const speed=clamp(Math.round(Math.abs(kmh)),0,199),test=!!state.lampTest,blue=!!state.highBeam||test;
  const fuel=clamp(state.fuel??.82,0,1),clock=state.clock||'10:00',odo=clamp(state.odometer??128,0,999999);
  const gear=['P','R','N','D','L'].includes(state.gear)?state.gear:(speed?'D':'P');
  const lit=d=>test||(pulse&&(signal===d||signal==='hazard'));
  const left=lit('left'),right=lit('right'),bars=Math.ceil(fuel*(bike?9:8));
  const distance=bike?odo.toFixed(1):('000000'+Math.floor(odo)).slice(-6);
  const status=[speed,night,clock,bars,distance,blue,test,left,right,gear,!!state.idle,!!state.warning];
  const key=status.join('|');if(key===last)return;last=key;
  const white=night?'#c7e0ff':bike?'#fff4d9':'#f8fbff',black=night?'#030711':'#101520',green='#27ff96',amber='#ffb727',off=night?'#101722':'#252b37';
  g.save();g.clearRect(0,0,W,H);
  if(bike){
   let bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,night?'#060911':'#222939');bg.addColorStop(1,black);
   bar(0,0,W,H,bg);
   const field=g.createLinearGradient(0,0,0,210);field.addColorStop(0,night?'#06132c':'#122457');field.addColorStop(.57,night?'#102759':'#1b3571');field.addColorStop(1,'#0a1632');
   shape([[272,9],[637,9],[639,102],[618,167],[587,194],[324,194],[296,171],[269,102]],field);
   // Silver return along the cluster outline, then two chevron-shaped indicator windows.
   for(let d of [-1,1]){
    g.save();if(d>0){g.translate(910,0);g.scale(-1,1)}
    const on=d<0?left:right;
    stroke([[15,105],[157,105],[189,117],[322,199],[455,199]],'#555e6c',4);
    shape([[37,102],[115,68],[62,101]],on?'#1a7e5a':'#1b3634');
    if(on){g.shadowColor='#00ec76';g.shadowBlur=13}
    shape([[42,96],[162,94],[183,99],[217,125],[222,137],[173,111],[156,107],[40,106]],on?green:night?'#12302e':'#1f4d44');
    stroke([[196,114],[210,124],[201,122],[202,127],[188,116],[196,119],[196,114]],on?'#072f24':'#102b26',2);
    g.restore()
   }
   lcd(clock,287,19,20,white,.63);lcd(speed,531,25,84,white,.731,'right',.016);
   label('km/h',560,104,16,white,'center','bold italic');
   let v=test?amber:off;
   if(test){bar(286,54,78,15,white,3);label('OIL CHANGE',325,62,10,'#183255','center','bold italic')}
   label('E',292,125,14,'#ff5545','left');label('F',612,125,14,white,'left');
   pump(316,99,.85,bars<2?amber:white);
   for(let i=0;i<9;i++){
    let x=306+33.6*i,high=i<bars?(i===0&&bars<2?'#ff5d36':white):'#344363';
    const curve=xx=>128-10*Math.pow((xx-457)/154,2);
    shape([[x,curve(x)],[x+31,curve(x+31)],[x+30,curve(x+30)+14],[x+1,curve(x)+14]],high)
   }
   stroke(Array.from({length:24},(_,j)=>[306+j*13,147-10*Math.pow((306+j*13-457)/154,2)]),white,1.4);
   label('AVG',342,156,11,white,'left','italic bold');lcd('48.0',342,164,17.7,white,.67);label('km/L',396,177,10.5,white,'left');
   label('TOTAL',460,156,11,white,'left','italic bold');lcd(distance,561,164,17,white,.61,'right');label('km',564,177,11,white,'left');
   beam(169,72,blue?'#26beff':off);
   ring(736,65,5,v,3);stroke([[741,65],[755,65],[755,72],[751,72]],v,3);
   ring(725,147,9,v,2,0,5);label('T',725,148,12,v);label('ABS',770,172,9,v);
   ring(770,172,12,v);ring(710,184,9,test||state.idle?green:off);label('A',710,185,13,test||state.idle?green:off);
   stroke([[192,187],[192,180],[197,180],[197,177],[207,177],[211,181],[215,181],[215,190],[201,190],[201,187],[192,187]],test||state.warning?amber:off,2.8)
  }else{
   const background=g.createLinearGradient(0,0,0,H);background.addColorStop(0,'#050609');background.addColorStop(.52,night?'#080e17':'#101318');background.addColorStop(1,'#030409');
   bar(0,0,W,H,background,28);
   label(gear,168,51,46,white);
   if(blue)beam(298,48,'#2aaaff');
   if(test||state.warning){ring(495,49,16,amber,3);label('!',495,50,22,amber)}
   for(let d of [-1,1]){
    g.save();if(d>0){g.translate(W,0);g.scale(-1,1)}
    if(d<0?left:right)shape([[217,48],[243,30],[243,41],[261,41],[261,55],[243,55],[243,66]],green);g.restore()
   }
   label(speed,414,126,117,white,'center','italic 800');label('km/h',425+g.measureText(String(speed)).width/2,155,21,white,'left','italic bold');
   label('F',43,99,23,white);label('E',43,218,23,white);label('H',715,99,23,white);label('C',715,218,23,white);
   stroke([[44,117],[31,117],[31,198],[44,198]],white,4);stroke([[729,96],[744,96],[744,218],[730,218]],white,4);
   for(let j=0;j<8;j++){bar(53,199-j*13.3,11,11,j<bars?(j===0&&bars===1?amber:white):off,2);bar(726,193-j*13.2,9,11,j<4?white:j===7?'#ff5131':off,1)}
   pump(82,148,1.58,bars<2?amber:white);stroke([[693,141],[693,163],[687,168],[690,175],[697,175],[700,168],[695,163]],white,4);
   stroke([[671,185],[677,182],[685,185],[693,182],[701,185],[709,182]],white,3);
   let l=g.createLinearGradient(206,0,574,0);l.addColorStop(0,'#14161c');l.addColorStop(.5,'#adb6c6');l.addColorStop(1,'#14161c');bar(206,206,368,2.2,l);
   label('ODO',303,234,16,white);label(distance,397,234,24,white);label('km',459,235,17,white,'left')
  }
  g.restore();dial.map.needsUpdate=true;dial.userData.readout={speed,night,clock,bars,distance,blue,test,left,right,gear}
 }
 setSpeed(0);
 return {dial,setSpeed}
};

const makeCluster=window.makeCluster;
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

const makeKit=window.makeKit;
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

const VehicleLibrary=window.VehicleLibrary;
export {VehicleLibrary};
