const $=s=>document.getElementById(s);
const stops=[
 ['帯広駅','OBIHIRO STATION',[312,147,47,190,2,203],[208.6,1.88,192.1,209.6,7.96,225.6]],
 ['札内北栄町','SATSUNAI HOKUEICHO',[3202,182,505,3015,1,292],[2996,1.81,354.5,3046,2.96,346.8]],
 ['柏林台','HAKURINDAI',[-2834,171,-799,-2981,3,-1039],[-2856,1.91,-1023.2,-2907,6.4,-990]],
 ['フレスポ帯広稲田','FRESPO OBIHIRO INADA',[68,275,3292,-95,1,3533],[-112,1.88,3590.45,-171,4.6,3601]],
 ['とかち帯広空港','TOKACHI OBIHIRO AIRPORT',[780,228,21072,1080,0,20850],[1013.67,2.03,20900.23,1022.85,7,20871.12]],
 ['帯広駅 南口','OBIHIRO SOUTH',[20,135,413,163,2,229],[153.89,1.96,291.33,166,6.2,237.6]],
 ['札内・国道38号','SATSUNAI · ROUTE 38',[3570,166,8,3444,1,185],[3453,2,87,3395,5,144]],
 ['西帯広駅','NISHI-OBIHIRO',[-5999.7,42,-365.13,-6060.73,2,-424.5],[-6056.37,1.86,-392.07,-6058.39,2.52,-406.74]],
 ['札内駅','SATSUNAI STATION',[4531.72,44,680.69,4530.65,2,754.61],[4550.28,1.9,730.96,4538.41,2.81,747.2]],
 ['十勝川','TOKACHI RIVER',[425,290,-1552,250,0,-1957],[165.9,1.9,-1873.5,150,1.75,-1813]],
 ['稲田・南町','INADA · MINAMIMACHI',[-890,282,4126,-1120,0,3890],[-1227,2,4023,-1310,3,4031]],
 ['空港 全景','OBO · AIRFIELD',[91,1740,21140,1422,0,20708],[995.5,2.1,20836.6,1021,5,20869]],
 ['稲田・バーガーキング','BURGER KING',[118,55,3096,173,2,3047],[146,1.86,3033,170,3,3047]],
 ['稲田・スターバックス','STARBUCKS',[-72,40,3214,-36,1,3174],[-25,1.85,3193,-37,2.6,3178]],
 ['札内橋','ROUTE 38',[2406,58,-521,2514,4,-584],[2468,2.12,-622,2670,2.1,-482]],
 ['札内川鉄道橋','NEMURO MAIN LINE',[2138,19,1091,2216,7,1012],[2223,2.1,1077,2280,6,1035]],
 ['札内・踏切','LEVEL CROSSING',[3370,52,589,3442,1,637],[3431,1.92,618,3442,2.3,637]],
 ['札内・立体交差','OVERPASS',[3719,54,492,3659,4,532],[3678,11,520,3659,7,532]],
 ['帯広駅 北口広場','OBIHIRO NORTH',[268,59,161,211,4,228],[224.07,1.79,208.5,212.65,7.6,226.96]],
 ['帯広駅 南口広場','SOUTH ENTRANCE',[52,52,269,132,4,215],[142.39,1.97,246.65,134,6.3,220.29]],
 ['空港ターミナル','PASSENGER TERMINAL',[965.78,68,20974.91,1042.96,5,20859.27],[999.87,2.05,20849.86,1022.49,6,20870.19]],
 ['フレスポスズランプラザ','SUZURAN PLAZA',[-25,109,3426,-141,4,3347],[-57,1.95,3335,-100,6,3347]],
 ['柏林台駅 駅前','HAKURINDAI JR',[-2842,47,-1032,-2899,3,-986],[-2886,1.87,-1006,-2899,6.5,-987]],
 ['柏林台・西17条','NISHI 17 / ROUTE 38',[-2941,24,-1037,-2985,7,-970],[-2989,1.93,-1040,-2984,3.1,-980]],
 ['帯広・駅前通り','OBIHIRO DOWNTOWN',[297,112,-335,201,2,-58],[187,1.9,-108,205,3.8,55]]
];
for(let more of [window.stationStops12,window.railStops12,window.districtStops12,hokueiView12])if(more)stops.push(...more());
stops.push(...window.airportStops13());
stops.push(['柏林台 国道38号交差点','R38 · R241',[-2930,56,-971,-2986,3,-1014],[-2954,1.84,-1012.1,-2987,4.15,-1009.6]]);
stops.push(['帯広駅北 タクシー待機場','OBIHIRO · TAXI',[204,40,106,176,1,164],[183.3,1.9,135,177,1.4,162]],
 ['帯広駅北 地下車路','OBIHIRO · RAMP',[224,24,199,201,0,158],[198.8,1.8,171,203,1.1,150]]);
stops.push(
 ['柏林台・国道38号案内','ROUTE 38 · WEST',[-2880,36,-962,-2954,3,-1016],[-2908,1.68,-1017,-2942,5.63,-1014]],
 ['西17条北・信号','JUNCTION',[-2943,22,-1006,-2986,1,-1015],[-2959.7,1.63,-1013,-2989.4,5.7,-1010.2]],
 ['駅前通り 西側歩道','DOWNTOWN · WEST',[233,49,-74,172,2,-111],[178.5,1.64,-99,171.6,2.66,-109]],
 ['柏林台・ラーメン光林坊','HAKURINDAI · RAMEN',[-2852,41,-1002,-2831,2,-1052],[-2840,1.74,-1026,-2830,3.1,-1046]],
 ['札内・国道38号案内','ROUTE 38 · EAST',[3554,62,223,3617,3,184],[3587,1.68,162,3620,6.4,186]]
);
for(const setup of [window.bridgeStops15,window.interiorStops15,window.districtStops15,window.avenueStops15]){
 if(setup)stops.push(...setup())
}
// Append new perspectives so existing links, favourites and capture IDs remain valid.
for(const [overview,title,subtitle,span,u,v,h,U,V,H] of [
 [50,'十勝大橋・橋名板','TOKACHI · ROUTE 241',bridges15.tok,517,8.6,1.68,505.7,9.5,6],
 [53,'札内橋・分岐予告','SATSUNAI · ROUTE 38',bridges15.sat,279,7,1.68,259,8,5],
 [51,'十勝大橋・河川敷','TOKACHI · RIVERBANK',bridges15.tok,56,-48,11.1,125,26,40]
]){
 const [x,z]=span.point(u,v),[X,Z]=span.point(U,V);
 stops.push([title,subtitle,stops[overview][2].slice(),[x,h,z,X,H,Z]])
}
stops.push(...terrainStops17R());
stops.push(...Levees18.stops(),...Seiryu18.stops(),...Cuts18.stops(),...Routes18.stops(),...Air18.stops());
// Append acceptance viewpoints. Keep all 96 prior bookmark indices stable.
for(const [i,id] of [177181946,1371940175,463809468,1371944229].entries()){
 const [x,z,y,w,r,a,name]=Joints18.nodes[i],path=unpack(OSM.roads.find(o=>o[0]===id)[7]);
 const [p,q]=path.at(-1);
 const [u,v]=path.slice().reverse().find(([X,Z])=>hypot(X-x,Z-z)>30);
 const ratio=clamp(24/hypot(u-p,v-q),0,1);
 stops.push([name,'BRIDGE · JUNCTION',[x-cos(a)*56,82,z-sin(a)*56,x,1,z],
  [mix(p,u,ratio),1.66,mix(q,v,ratio),p,1.66,q]])
}
{
 const [x,z]=Seiryu18.point(-27,8.5),[X,Z]=Seiryu18.point(-62,8.5);
 stops.push(['清柳大橋・方向案内','SEIRYU · WESTBOUND',stops[79][2],[x,1.67,z,X,6.07,Z]]);
 const a=.553889;
 for(const [name,u,v,h,b,k] of [['改札内・階段下',37.2,10.1,1.8,a+pi,.18],['上りエスカレーター',37.2,9.335,1.8,a,.11],['ホームから改札へ',60.7,10.865,11.01,a+pi,-.33]]){
  const x=149.01+cos(a)*u-sin(a)*v,z=188.42+sin(a)*u+cos(a)*v;
  stops.push(['帯広駅 '+name,'OBIHIRO · PLATFORM',stops[57][2],[x,h,z,x+cos(b)*8,h+8*Math.tan(k),z+sin(b)*8]])
 }
}
// Street survey 19 · append only, keep saved places and deep links stable.
stops.push(
 ["西2南14・図書館前","LIBRARY · SOUTH",[182,46,358,152,0,324],[164,1.71,329,152,5.55,324]],
 ["西2南9・駅前通","DOWNTOWN",[199.6,46,-145.3,186,0,-159],[181.6,1.72,-174.3,186,5.2,-159]],
 ["西2南11・北口へ","STATION AVENUE",[225,46,110,211,0,101],[207,1.7,81,211,4.5,101]],
 ["西3南11・高架手前","WEST APPROACH",[93,46,122,78.4,0,111],[75,1.87,93,78.4,4.2,111]],
 ["すき家 38号帯広柏林台店","STREET FRONT",[-2770,46,-999,-2787,0,-1019],[-2788,1.6,-1028,-2787,2.95,-1019]],
 ["セイコーマート 柏林台駅前店","STREET FRONT",[-3008.4,46,-992,-3029,0,-1030],[-3026.4,1.63,-1021,-3029,2.1,-1030]],
 ["マクドナルド 38号札内店","STREET FRONT",[3547,46,157.4,3521.3,0,141.1],[3529,1.68,128.4,3521.3,3.14,141.1]],
 ["ローソン 幕別札内中央店","STREET FRONT",[4953,46,484,4924,0,472],[4935,1.55,455,4924,2.34,472]],
 ["元祖豚丼のぱんちょう","STREET FRONT",[300,46,124,277,0,86],[282,1.62,95,277,2.4,86]],
 ["六花亭 帯広本店","STREET FRONT",[192.8,46,-221,183.17,0,-245.65],[174.8,1.62,-250,183.17,3,-245.65]],
 ["マクドナルド 帯広白樺通店","STREET FRONT",[-4234.52,46,261.90999999999997,-4262.35,0,248.95],[-4252.52,1.61,232.91,-4262.35,3.82,248.95]],
 ["カメラのキタムラ 帯広・弥生通り店","STREET FRONT",[-346,46,2460,-370,0,2444],[-364,1.58,2431,-370,2.5,2444]],
 ["バーガーキング 帯広店","STREET FRONT",[169,46,3066,165,0,3046],[151,1.61,3037,165,2.8,3046]],
 ["スターバックス コーヒー 帯広稲田店","STREET FRONT",[-9,46,3221,-36,0,3179],[-27,1.63,3192,-36,2.8,3179]],
 ["エディオン 帯広本店","STREET FRONT",[-164,46,3524,-194,0,3499],[-182,1.6,3495,-194,3.47,3499]],
 ["美容室 TIARE","STREET FRONT",[2955,46,404,2929,0,377],[2937,1.63,375,2929,2.13,377]],
 ["札内北栄町・公園南","HOKUEI · GARDENS",[3032.44,46,380.97,3028,0,363.05],[3014.44,1.72,351.97,3028,2.13,363.05]],
 ["札内北栄町・側庭","HOKUEI · HOMES",[3043,46,482,3042,0,460],[3025,1.75,453,3042,3.83,460]],
 ["札内北栄町・生活道路","HOKUEI · LOCAL",[3039.7,46,472.5,3015,0,378],[3021.7,1.78,443.5,3015,2.54,378]],
 ["帯広空港線・矢羽根","ROUTE 109",[-511.6,46,18720,-523.3,0,18716],[-529.6,1.61,18691,-523.3,4.7,18716]]
);
const airportFirst19=stops.length;
for(const [name,[x,h,z,u,t,v]] of TERMINAL_VIEWS){
 const [X,Z]=Air18.point(x,z),[U,V]=Air18.point(u,v);
 stops.push(['空港・'+name,'OBO · INTERIOR',[X-57,81,Z+32,X,4,Z],[X,h,Z,U,t,V]])
}
// Seat approaches in the authored platform and airport frames. Preserve
// existing place IDs and the sixteen interior views on I / Shift + I.
const firstSeat19R2=stops.length;
for(const [name,en,ref,point,x,z,Z,h,H] of [
 ['帯広駅・ホームのベンチ','OBIHIRO · SEATING',58,StationWalk18R.point,71.55,11.46,10.36,11.01,10.3],
 ['空港・搭乗待合席','OBO · SEATING',133,Air18.point,18.68,-28.52,-27.32,6.29,5.54]
]){
 const [a,b]=point(x,z),[c,d]=point(x,Z);
 stops.push([name,en,stops[ref][2].slice(),[a,h,b,c,H,d]])
}
// Keep the earlier jumps stable. At each footprint, E reads the terminal.
for(const [name,x,z,target,pitch] of [['全景',42,-26.91,42,6.53],['左レーン',40.72,-30.62,40.72,5.77],['右レーン',43.28,-30.62,43.28,5.77]]){
 const [x1,z1]=Air18.point(x,z),[x2,z2]=Air18.point(target,-32.5);
 stops.push(['搭乗口3・'+name,'OBO · GATE 3',stops[airportFirst19+10][2].slice(),[x1,6.29,z1,x2,pitch,z2]])
}
const overviewCount12=stops.length;
let dirty=true,low=false,fullRender=true;
function base(){
 let g=new Batch();
 terrain();Levees18.install();Joints18.install();pave17.junctions();
 for(let [s,txt] of [[15515,'←  帯広空港   109'],[17955,'↑  とかち帯広空港'],[21160,'↑  空港   AIRPORT'],[24455,'↑  帯広空港   OBO']]){
  let [x,z]=sampleRoute(s),[X,Z]=sampleRoute(s+2);
  let F=local(g,x,z,atan2(Z-z,X-x)+pi/2);
  F.box(-5.4,3.6,0,.25,7.2,.25,metal);
  F.box(-3.75,6.25,0,5.91,1.67,.23,0x375673);
  F.sign(-3.75,6.25,.13,5.82,1.6,"@bridge16:road:"+txt,0x185492)
 }
 world.add(g.finish(false))
}
let state={area:0,air:false,cab:false,x:0,z:0,h:0,yaw:0,pitch:0,drive:false,run:false,s:0,v:0,rate:4,look:0,tilt:0,slide:0,forward:0};
const S=state;
function pose(x,y,z,X,Y,Z){
 Seats19R2.reset();
 Seiryu18.reset();
 Object.assign(S,{x,z,h:y,yaw:atan2(Z-z,X-x),pitch:atan2(Y-y,hypot(X-x,Z-z)),look:0,v:0});
 dirty=true
}
function jump(area,air=S.air,progressive=false){
 V20.leave();Seats19R2.reset();
 Air18.resetTrip?.();
 Object.assign(S,{area,air,drive:false,run:false});pose(...stops[area][air?2:3]);if(!S.air&&(Air18.inside()||area>=firstSeat19R2&&area<firstSeat19R2+2))S.cab=false;refresh(true,progressive)
}
function focus(){
 let d=S.air?S.h/max(.13,-Math.tan(S.pitch)):0;
 return [S.x+cos(S.yaw)*d,S.z+sin(S.yaw)*d]
}
function refresh(force=false,progressive=false){
 if(force){engine17.snap();fullRender=true}
 let [x,z]=focus();stream(x,z,force,progressive);dirty=true;
 if(typeof sync==='function')sync()
}
function placeCamera17(camera){
 reflectionQuality14.value=!low;
 if(Studio20.enabled&&S.cab&&!S.air&&Road20.camera(camera))return {height:1.5,field:68,force:fullRender};
 let [x,z]=focus();
 let elevation=S.air?ground(x,z):roadElevation(S.x,S.z)+(window.stationRamp12?.(S.x,S.z)||0);
 const platform15=S.h>9.4&&S.h<12.1&&S.x>100&&S.x<280&&S.z>165&&S.z<295;
 let eye=S.cab&&!S.air?1.36+(platform15?9.4:0):S.h;
 // During a guided drive the route pose stays independent of camera drags.
 let cx=S.x,cz=S.z,yaw=S.yaw+S.look,pitch=S.pitch;
 if(S.drive){
  pitch=clamp(pitch+S.tilt,S.air?-1.55:-1.45,S.air?-.26:1.4);
  cx+=S.slide*sin(S.yaw)+S.forward*cos(S.yaw);
  cz+=-S.slide*cos(S.yaw)+S.forward*sin(S.yaw);
  if(S.air&&(S.look||S.tilt)){
   let before=-S.h/Math.tan(S.pitch),after=-S.h/Math.tan(pitch);
   cx+=before*cos(S.yaw)-after*cos(yaw);
   cz+=before*sin(S.yaw)-after*sin(yaw)
  }
 }
 if(!S.air&&!S.cab&&!S.drive)eye+=Mobility17.eyeOffset()+Seats19R2.eyeOffset();
 camera.position.set(cx,eye+elevation,cz);
 camera.lookAt(cx+cos(yaw)*cos(pitch),eye+elevation+sin(pitch),cz+sin(yaw)*cos(pitch));
 return {height:S.h,field:S.air?50:S.cab?64:Air20.scope()?21:61,force:fullRender}
}
// The map cartridge exposes geographic content to the Nambu runtime.
const Tokachi17 = {
 programs:Air18.programs,center:focus,place:placeCamera17,build:cellMesh,park:park16,
 sight:()=> (low?810:1390)-TILE*.75,
 ring:()=>S.air?clamp(S.h*1.2,232,520):176,
 detail(d,shade,prior){
  const near=shade?395:250,mid=shade?955:660;
  const lod=d<near?0:d<mid?1:2;
  return prior<lod&&d<(prior===0?near:mid)+29?prior:lod
 },
 visit({x,z}){
  parkingDirty13=true;
  let next, nearest=Infinity;
  for(const area of staticAreas){
   const gap=hypot(x-area.x,z-area.z)-area.r;
   const show=gap<0;
   if(show&&!area.mesh)buildArea16(area);
   if(!show&&!area.mesh&&!area.warm&&gap<375&&gap<nearest){next=area;nearest=gap}
   if(area.mesh)area.mesh.visible=show
  }
  // Prime one neighbouring shop per spatial change, never the full district.
  if(next&&S.drive&&S.run)buildArea16(next);
 },
 land({x,z}){
  // Retain the expanded fringe until the next visibility test. No exposed
  // terrain disappears between tests. Reset immediately on zoom/quality.
  if(this.landH===S.h && this.landLow===low && (x-this.landX)**2+(z-this.landZ)**2<36)return;
  this.landX=x;this.landZ=z;this.landH=S.h;this.landLow=low;
  updateTerrain(x,z,6);railwater17.update(x,z,6)
 },
 around(){Air18.update();Hall16.visible();parking13();Mobility17.populate()},
 overlay(){
  fullRender=false;
  if(S.cab&&!S.air&&(!Studio20.enabled||!Road20.active()))(drawCab12||(drawCab12=driverRig12()))();
  dirty=false
 },
 step:dt=>advanceTokachi17(dt),
 visible:()=>!modal()&&(dirty||queue.length),
 moving:()=>S.drive&&S.run||abs(S.v)>.2,
 hud:()=>hud(),controls:()=>startInterface17(),
 finish(){ $('loading').hidden=true;V20.start();window.ready=true },
 async load(stage,gradually,precompile){
 await Promise.all(decoded);
 await stage(.07,'道路・鉄道・建物を索引化しています',()=>{indexWorld();setSpecial();engine17.city.load(cells,TILE)});
 await stage(.21,'根室本線と河川を組み立てています',railwater17.build);
 await stage(.32,'標高と地表を準備しています',base);
 await stage(.46,'帯広駅周辺を組み立てています',()=>{jump(0,false);if(!location.hash.includes('place=')&&Math.hypot(S.x-171,S.z-223)<255)Hall16.install()});
 // Assemble expensive single-use landmark meshes in bounded batches. Spatial
 // activation still follows the exact 0.1.5 distances, including both bridges.
 const heavy=staticAreas.filter(l=>!l.mesh&&l.r>=1250&&!l.warm);
 await gradually(.60,.76,'駅・商業施設・空港を準備しています',heavy.length||1,()=>{
  const area=heavy.shift();if(area)buildArea16(area);
  return heavy.length!==0
 });
 // Submit the original Studio paint, glazed surfaces and destination boards to
 // Kawasaki's existing async compiler before a moving camera first sees them.
 // Keep special interiors and aircraft lazy. No second render loop.
 if(Studio20.enabled&&precompile){
   await stage(.81,'駅前の試験循環を準備しています',()=>Bus20.step(0,0));
   await stage(.85,'根室本線の試験編成を準備しています',()=>Rail20.prime());
 }
 }
};
