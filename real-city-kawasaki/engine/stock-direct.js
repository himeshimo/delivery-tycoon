// Adapter for the optional local Nambu runtime. See docs/stock-direct.md.
(function(root){
'use strict';
const stock=[
 {id:'nambu',key:'JR',file:'e233-nambu-6cars.glb',name:'E233 Nambu',cars:6,to:'立川'},
 {id:'odakyu',key:'ODAKYU',file:'odakyu-4000.glb',name:'Odakyu 4000',cars:10,to:'新宿'}
];
let prepared;
async function prepare(T,api=root.NambuRail){
 if(!api?.bindStock||!api.GLTFLoader||!api.skyMaterial||!T?.PMREMGenerator)
  throw Error('鉄道原本を読み込めません。NambuRail と Three.js を確認してください。');
 const loader=new api.GLTFLoader();
 const models=await Promise.all(stock.map(async item=>{
  const name=item.file;
  const {scene}=await loader.loadAsync(api.url(name));
  // The 4000 uses the six-car source plus the original consist() operation.
  for(let i=1;i<=6;i++)if(!scene.getObjectByName('Car'+i))throw Error(name+' missing Car'+i);
  return scene;
 }));
 prepared={T,api,models};
}

// Keep an untouched prototype for city restarts. markCars annotates geometry
// and tuneTrain changes shared glTF materials, so clone each distinct one once.
function instance(model){
 const geos=new Map(),mats=new Map(),copy=model.clone();
 function own(cache,v){if(!cache.has(v))cache.set(v,v.clone());return cache.get(v)}
 copy.traverse(o=>{
  if(!o.isMesh)return;
  o.geometry=own(geos,o.geometry);
  o.material=own(mats,o.material);
 });
 return copy;
}

function cabinBoards(line,t,way){
 if(!line.heads)return null;
 const stations=t.stops.map(s=>({name:s.name.replace(/^JR/,'')}));
 return (seconds,time,nearest)=>{
  const stopped=t.station!==null&&t.wait>0;
  const at=Math.max(0,Math.min(stations.length-1,t.next-(stopped?1:0)));
  const minutes=i=>t.journey?(t.journey.plan.legs[i].arrive-t.journey.time)/60:
   (t.stops[i].d-t.d)/t.spec.speed/60;
  line.heads.show(true);
  line.heads.update({stations,minutes,at,stopped,soon:!stopped&&minutes(at)<.5,
   time,way,car:nearest+1,seconds});
 };
}

function connect(T,api,scene,renderer,light,train,item,template){
 const {file,id,name,cars,to,key}=item;
 if(train.carCount!==cars)throw Error(name+' consist mismatch');
 const {line,way,place}=api.bindStock({scene,renderer,light,model:instance(template),
  id,stock:api[key],train,to});
 const {root,cars:rolling,doors}=line.train;
 if(rolling.length!==cars||doors.length!==cars)throw Error(name+' missing cars or doors');
 root.name=name;
 train.headNode=rolling[way>0?0:cars-1].node;
 const screens=cabinBoards(line,train,way);
 const long=line.stock.long;
 let count=0,nearest=0;
 const hideLegacy=()=>{
  for(const car of train.cars??[])car.m.visible=false;
  if(train.trucks)train.trucks.visible=false;
  if(train.wheels)train.wheels.visible=false;
 };
 hideLegacy();
 function update(cam,enabled,seconds,time){
  hideLegacy();
  root.visible=false;
  count=0;
  if(!enabled)return;
  place(train.d);
  const side=(train.doors?.side??0)*way,open=train.doors?.open??0;
  let nearest2=Infinity;
  for(const [i,{node}] of rolling.entries()){
   const d=train.d-((way>0?i:cars-1-i)+.5)*long;
   node.visible=d>=-long/2&&d<=train.path.distance+long/2;
   doors[i](side,open);
   if(!node.visible)continue;
   count++;
   const distance2=cam?node.position.distanceToSquared(cam.position):0;
   if(distance2<nearest2){nearest2=distance2;nearest=i}
  }
  root.visible=count>0;
  if(screens&&count)screens(seconds,time,nearest);
 }
 function stats(){
  return {name,count,interiors:count,detailBogies:count>0,source:file,
   consist:rolling.length,lead:rolling[way>0?0:cars-1].node.name,destination:to,
   doorCars:doors.length,side:train.doors?.side??0,open:train.doors?.open??0,
   cabinScreens:line.heads?.screens.length??0};
 }
 return {update,stats};
}

function attach(T,rail,renderer){
 if(!rail?.trains?.length)return null;
 if(T!==prepared?.T||!renderer)throw Error('車両原本の読み込みと描画環境の準備が必要です。');
 const {api,models}=prepared;
 const scene=new T.Group();
 scene.name='Rail03';
 // setupLight's PMREM source, isolated from the city's moving sun and shadows.
 const surroundings=new T.Scene();
 const sky=new T.Mesh(new T.SphereGeometry(50,48,24),api.skyMaterial(true));
 surroundings.add(sky);
 const shine=new T.PMREMGenerator(renderer);
 const glow=shine.fromScene(surroundings,0,1,100);
 sky.material.dispose();sky.geometry.dispose();shine.dispose();
 scene.environment=glow.texture;
 scene.environmentRotation=new T.Euler();
 const glossy=new Map();
 const light={adopt(material){
  if(material.envMap===glow.texture)glossy.set(material,material.envMapIntensity);
 }};
 const sets=rail.trains.map((train,i)=>connect(T,api,scene,renderer,light,train,stock[i],models[i]));
 rail.group.add(scene);
 let dark;
 function update(cam,{enabled=true,night=false,clock}={}){
  if(night!==dark){
   dark=night;
   for(const [mat,intensity] of glossy)mat.envMapIntensity=intensity*(night?.13:1);
  }
  const seconds=rail.seconds?.()??rail.status().seconds;
  const time=clock?.slice(0,5)??new Date(((night?20:12)*3600+seconds)*1000).toISOString().slice(11,16);
  for(const set of sets)set.update(cam,enabled,seconds,time);
 }
 function dispose(){
  scene.removeFromParent();
  const geometries=new Set(),materials=new Set(),maps=new Set();
  scene.traverse(o=>{
   if(!o.isMesh)return;
   geometries.add(o.geometry);
   materials.add(o.material);
   if(o.material.map?.isCanvasTexture)maps.add(o.material.map);
  });
  for(const obj of [...geometries,...materials,...maps,glow])obj.dispose();
 }
 return {update,dispose,stats:()=>sets.map(s=>s.stats())};
}
root.StockDirect03={prepare,attach};
})(globalThis);
