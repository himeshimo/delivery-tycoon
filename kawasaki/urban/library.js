// REAL CITY 0.2.4. Local component catalogue. No map, renderer or network side effects.
'use strict';
window.UrbanLibrary=(()=>{
 const own='REAL CITY / urban/library.js',people='Himeyama / app/people.js → urban/people.js (docs/people24.md)',
 bench='plaza-garden.js → urban/people.js (docs/reuse23.md)',grain='Himeyama / app/surface.js → urban/surface.js',
 rights='制作支援許可に基づく改変。一般公開・再配布は要確認';
 // Sizes are design envelopes, X width, Y height, Z depth in metres.
 const rows=[
  ['building.house','戸建住宅',[7,6.6,7],'外装板・ガラス・鋼板'],
  ['building.flats','集合住宅',[12,12,9],'コンクリート・ガラス'],
  ['building.office','商業ビル',[10,15,9],'金属・ガラス'],
  ['shop.mart','コンビニ',[12,4,9],'タイル・ガラス'],
  ['shop.diner','飲食店',[9,4,8],'木・ガラス'],
  ['shop.panel','壁面サイン',[4.8,.8,.15],'乳白樹脂'],
  ['shop.canopy','入口庇',[4,.24,1.3],'アルミ'],
  ['person.walker','歩行者',[.75,1.78,.65],'頂点色・布',people],
  ['vehicle.compact','小型車',[1.54,1.49,3.46],'塗装・タイヤ','REAL CITY / urban/traffic.js body'],
  ['vehicle.wagon','ワゴン',[1.66,1.53,4.19],'塗装・タイヤ','REAL CITY / urban/traffic.js body'],
  ['vehicle.van','軽バン',[1.48,1.87,3.37],'塗装・タイヤ','REAL CITY / urban/traffic.js body'],
  ['road.signal','信号機',[1.3,4.8,.35],'鋼・レンズ'],
  ['road.stop','一時停止標識',[.75,2.65,.12],'鋼・反射板'],
  ['rail.crossing','踏切警報機',[.95,3.5,.4],'鋼・レンズ'],
  ['utility.pole','電柱',[1.9,9,.32],'コンクリート・碍子'],
  ['utility.span','架空線',[14,.35,.024],'被覆線'],
  ['road.lamp','街灯',[.32,4.5,.72],'塗装鋼・乳白樹脂'],
  ['road.barrier','ガードレール',[4,.83,.26],'溶融亜鉛鋼板'],
  ['street.bench','ベンチ',[1.75,.85,.52],'木・金属',bench],
  ['street.vendor','自動販売機',[1,1.84,.76],'塗装鋼・樹脂'],
  ['rail.gate','改札機',[.34,1.02,1.68],'ステンレス・樹脂'],
  ['green.tree','街路樹',[4,6,4],'樹皮・葉','urban/grove.js prototypeTree'],
  ['green.shrub','植栽帯',[2,.82,.94],'葉・石'],
  ['surface.paving','舗装材見本',[4,.08,4],'骨材・粗面',grain]
 ];
 const variants=['kawasaki','tokachi'],brands=['seven','family','lawson','yoshi','gusto','matsu'];
 const cars=['compact','wagon','van'],catalogue=new Map();
 for(const [id,label,size,material,source=own] of rows){
  const category=id.split('.')[0],brand=['shop.mart','shop.diner','shop.panel'].includes(id);
  const external=[people,bench,grain,'urban/grove.js prototypeTree'].includes(source);
  const distance=category==='building'?110:category==='vehicle'?107:category==='person'?39:55;
  catalogue.set(id,{id,label,category,version:'0.2.4',size,unit:'m',origin:'底面中央',forward:'+Z',up:'+Y',
   model:'UrbanLibrary.create / '+id,material,texture:brand?'signage.js / opt-in':id==='green.tree'?'generated / RGBA 512×768':source===grain?'aggregate / RGBA 512²':'none',
   lod:{nearBelowM:distance,far:'proxy'},collision:['surface','utility'].includes(category)?'none':'local AABB',
   variants:category==='person'?Array.from({length:10},(_,i)=>i):brand?['plain',...brands]:category==='vehicle'?['pearl','navy','red']:['building','green'].includes(category)?variants:['standard'],
   source,license:(external?rights:'プロジェクト内利用。外部公開は管理室確認')+(brand?'。実在ブランドは docs/signage.md と商標を確認':'')})
 }
 const list=()=>JSON.parse(JSON.stringify([...catalogue.values()]));
 const steel=0x697783,white=0xe9e6df,glass=0x3d5b69,black=0x252c32,red=0xc03d30,yellow=0xe6b531;
 function create(T,id,o={}){
  const a=catalogue.get(id);
  if(!a)throw new Error('unknown asset '+id);
  const local=o.region||'kawasaki',north=local==='tokachi';
  if(!variants.includes(local))throw new Error('unknown region '+local);
  const brand=o.brand||'plain';
  if(brand!=='plain'&&!a.variants.includes(brand))throw new Error('invalid brand '+brand);
  const group=new T.Group(),[w,h,d]=a.size,near=(o.distance||0)<a.lod.nearBelowM;
  const wall=north?0xbdb4a4:0xded7c7;
  const mats=new Map();
  function mesh(g,c,x,y,z){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===glass?.21:.68,metalness:c===steel?.46:.04}));
   const m=new T.Mesh(g,mats.get(c));m.position.set(x,y,z);group.add(m);return m
  }
  const box=(W,H,D,c,x=0,y=H/2,z=0)=>mesh(new T.BoxGeometry(W,H,D),c,x,y,z);
  function pole(H,r=.055,c=steel,x=0,z=0){return mesh(new T.CylinderGeometry(.86*r,r,H,10),c,x,H/2,z)}
  function disc(x,y,z,c,r){mesh(new T.CylinderGeometry(r,r,.075,18),c,x,y,z).rotation.x=Math.PI/2}
  function panel(y,z){
   const board=box(4.8,.8,.15,0xfefefe,0,y,z);
   if(brand==='plain'||!near)return;
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
   if(!window.Signage?.paint(canvas.getContext('2d'),brand,768,128))throw new Error('await Signage.ready');
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   board.material.map=map;board.material.color.set(0xffffff)
  }
  const auto=a.category==='vehicle';
  if(auto){
   const g=window.UrbanTraffic.body(T,cars.indexOf(id.slice(8)),near);
   const paint=new T.Color(o.paint??({pearl:0xdbdedc,navy:0x203c56,red:0x9a3536}[o.variant]??0xdbdedc)),{part,color}=g.attributes;
   for(let i=0;i<part.count;i++)if(part.getX(i)===1)color.setXYZ(i,paint.r,paint.g,paint.b);
   const car=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.36}));
   car.rotation.y=Math.PI;group.add(car)
  }else if(id==='person.walker')group.add(window.UrbanPeople.actor(T,o.variant||0,near));
  else if(!near){
   if(id==='green.tree'){pole(3,.12,0x66503a);mesh(new T.IcosahedronGeometry(2),0x5a7945,0,4,0)}
   else box(w,h,d,a.category==='building'||a.category==='shop'?wall:a.category==='green'?0x637945:steel)
  }else if(a.category==='building'||['shop.mart','shop.diner'].includes(id)){
   const shop=a.category==='shop',house=id==='building.house',levels=shop?1:house?2:Math.floor(h/3);
   const eaves=house&&north?.68:.17,base=h-eaves;
   box(w,base,d-.46,id==='shop.diner'?0x906047:wall,0,base/2,-.23);
   box(w,.17,d,steel,0,h-.085,0).rotation.x=house&&north?.11:0;
   for(let i=0;i<levels;i++){
    const n=shop?6:house?3:5;
    for(let j=0;j<n;j++){
     const door=!i&&j===1,x=(j-(n-1)/2)*(w-.52)/n;
     box((w-.52)/n*(shop?.94:north?.47:.74),door?2.34:shop?1.95:1.46,.085,glass,x,i*base/levels+(door?1.17:1.58),d/2-.42);
     if(door)box(.04,.69,.085,white,x+.24,1.1,d/2-.335)
    }
    if(i&&id==='building.flats'){
     box(w,.15,.46,steel,0,3*i,d/2-.23);
     box(w,.83,.05,0xb6c0c1,0,3*i+.42,d/2-.025)
    }
   }
   if(shop){panel(3.31,d/2-.36);box(w,.13,.46,steel,0,2.73,d/2-.23)}
  }else switch(id){
   case 'shop.panel':panel(.4,0);break;
   case 'shop.canopy':box(w,.12,d,steel);box(w,.12,d,white,0,.18);break;
   case 'green.tree':{
    const tree=window.UrbanGrove.prototypeTree(T);
    if(north)tree.scale.multiply(new T.Vector3(.72,1,.72));group.add(tree);break
   }
   case 'green.shrub':
    box(w,.27,d,0x9d988c);
    for(let i=-2;i<=2;i++)mesh(new T.DodecahedronGeometry(.36),north?0x436452:0x758743,i*.34,.5,0);
    break;
   case 'street.bench':group.add(window.UrbanPeople.bench(T));break;
   case 'road.barrier':
    for(const x of [-1.84,1.84])pole(.79,.075,steel,x,-.04);
    for(const y of [.54,.67,.76])box(w,.14,.074,white,0,y,.07).rotation.x=y===.67?-.37:.37;
    break;
   case 'road.signal':
    pole(4.74,.07,steel,0,-.1);box(w,.43,.18,black,0,4.57,0);
    for(const [i,c] of [0x1da589,yellow,red].entries())disc((i-1)*.425,4.57,.121,c,.155);
    break;
   case 'road.stop':{
    pole(2.33,.049,steel,0,-.051);
    const m=mesh(new T.CylinderGeometry(.43,.43,.035,3),red,0,2.42,.014);
    m.rotation.x=Math.PI/2;box(.37,.072,.018,white,0,2.46,.04);break
   }
   case 'rail.crossing':
    pole(3.1,.061,black);
    for(let i=0;i<9;i++)box(.13,.145,.13,yellow,0,.21+i*.298);
    for(const s of [-1,1]){
     box(1.09,.113,.1,yellow,0,3.03,s*.054).rotation.z=s*.73;
     disc(.225*s,2.52,.12,black,.19);disc(.225*s,2.52,.17,red,.127)
    }break;
   case 'utility.pole':
    pole(h,.16,0x93928d);box(w,.1,.092,steel,0,8.58);
    for(const x of [-.78,-.38,.38,.78])box(.1,.21,.1,white,x,8.72);break;
   case 'utility.span':{
    const p=new T.QuadraticBezierCurve3(new T.Vector3(-7,.338,0),new T.Vector3(0,-.314,0),new T.Vector3(7,.338,0));
    mesh(new T.TubeGeometry(p,14,.012,5,false),black,0,0,0);break
   }
   case 'road.lamp':
    pole(4.41,.07,steel,0,-.268);box(.32,.14,d,steel,0,4.43);box(.28,.06,.48,white,0,4.33,.11);break;
   case 'rail.gate':
    box(w,.92,d,0x809197);box(w,.1,d,0x244740,0,.97);
    box(.19,.025,.2,0x488ed3,0,1.025,.56);box(.2,.145,.024,black,0,.76,.85);
    box(.1,.06,.024,0x5be996,0,.76,.868);break;
   case 'street.vendor':
    box(w,h,d-.08,white,0,h/2,-.04);box(.91,.83,.036,glass,0,1.34,.32);
    for(let i=0;i<3;i++)for(let j=0;j<8;j++){
     const x=(j-3.5)*.105,y=1.091+.248*i;
     box(.076,.158,.065,[red,0x4f85ba,white,yellow][(i+j)%4],x,y,.35);
     box(.046,.02,.04,white,x,y-.101,.35)
    }
    box(.7,.21,.06,black,0,.27,.353);box(.21,.32,.08,steel,.32,.706,.34);break;
   case 'surface.paving':{
    const m=box(w,h,d,0xbcb6ac);
    m.material.normalMap=window.UrbanSurface.aggregate(T);m.material.normalScale.set(.26,.26);break
   }
  }
  group.name=id;
  const extent=new T.Box3().setFromObject(group,true);
  group.userData={id,brand,region:local,lod:near?0:1,collision:a.collision==='none'?null:[extent.min.toArray(),extent.max.toArray()]};
  return group
 }
 function dispose(object){
  const trash=new Set();object.removeFromParent();
  object.traverse(m=>{if(m.isMesh)for(const r of [m.geometry,m.material,m.material.map,m.material.normalMap])if(r)trash.add(r)});
  trash.forEach(r=>r.dispose())
 }
 // Coordinates here describe a synthetic lot. Never stamp these onto a real map.
 function plan(region){
  if(!variants.includes(region))throw new Error('unknown region');
  const n=region==='tokachi',setback=n?5:1,spacing=n?18:13;
  const lots=[['building.house',-spacing,-4-setback],['shop.mart',0,-5-setback,{brand:'family'}],
   [n?'building.house':'building.flats',spacing,-5-setback],['green.tree',-7.9,.84],
   ['street.bench',-4,.6],['person.walker',-2,.72,{variant:n?4:2}],['street.vendor',5,-.5],
   ['road.lamp',7.2,1],['green.shrub',-10,1],['vehicle.van',3,n?4.5:3.2,{yaw:Math.PI/2}]];
  return {region,roadWidth:n?9:6,setback,spacing,lots:lots.map(([id,x,z,opts={}])=>({id,x,z,...opts}))}
 }
 return Object.freeze({list,create,dispose,plan})
})();
