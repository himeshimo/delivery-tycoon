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
const overviewCount12=stops.length;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.2,8500),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
const dom=renderer.domElement;
dom.id='world';document.body.prepend(dom);
let dirty=true,low=false,shadowX=0,shadowZ=0,shadowR=0,fullRender=true;
const sun=new T.DirectionalLight(0xfff1db,3.42);
const hemi=new T.HemisphereLight(0xd9eaff,0xcabeb4,1.44);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-.00018;sun.shadow.normalBias=.013;sun.shadow.radius=2;
scene.add(sun,sun.target,hemi);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
scene.fog=new T.FogExp2(0xdcebf3,.00123);
function skyDome(){
 const sky=new T.Mesh(new T.SphereGeometry(6100,40,26),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vPos;
  float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.545);}
  float ns(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),a.x),a.y);}
  float fb(vec2 p){return .5*ns(p)+.25*ns(p*2.08)+.125*ns(p*4.13)+.0625*ns(p*8.26)+.03125*ns(p*16.53);}
  void main(){vec3 p=normalize(vPos);
  float y=max(0.,p.y);
  vec3 col=mix(vec3(.74,.84,.93),vec3(.052,.223,.531),pow(smoothstep(0.,.88,y),.44));
  float c=fb(p.xz/(y+.014)*2.3+vec2(8.,2.));
  col=mix(col,vec3(.98,.965,.93),smoothstep(.5,.755,c)*smoothstep(.02,.16,y)*.88);
  // Layered distant silhouettes, strongest toward the Hidaka range.
  float west=smoothstep(-.3,.94,-p.x);
  float mount=(.05+.073*west)*fb(8.*p.xz)+.013*ns(74.*p.xz);
  float ridge=.023*fb(21.*p.xz)+.019*west+.006*ns(116.*p.xz);
  float sun13=max(0.,dot(p,normalize(vec3(-427.,580.,295.))));
  col+=vec3(.23,.18,.13)*pow(sun13,13.)+vec3(.97,.84,.75)*pow(sun13,640.);
  col=mix(col,vec3(.415,.54,.675)+.09*ns(61.*p.xz),1.-smoothstep(mount-.001,mount+.001,p.y));
  col=mix(col,vec3(.257,.397,.498)+.084*ns(112.*p.xz),1.-smoothstep(ridge-.001,ridge+.001,p.y));
  col=mix(vec3(.51,.633,.71),col,smoothstep(-.025,.015,p.y));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`
 }));
 sky.renderOrder=-100;scene.add(sky);return sky
}
const sky=skyDome();
function base(){
 let g=new Batch();
 terrain();
 for(let [s,txt] of [[15515,'←  帯広空港   109'],[17955,'↑  とかち帯広空港'],[21160,'↑  空港   AIRPORT'],[24455,'↑  帯広空港   OBO']]){
  let [x,z]=sampleRoute(s),[X,Z]=sampleRoute(s+2);
  let F=local(g,x,z,atan2(Z-z,X-x)+pi/2);
  F.box(-5.4,3.6,0,.25,7.2,.25,metal);
  F.box(-3.75,6.25,0,5.91,1.67,.23,0x375673);
  F.sign(-3.75,6.25,.13,5.82,1.6,txt,0x185492)
 }
 scene.add(g.finish(false))
}
let state={area:0,air:false,cab:false,x:0,z:0,h:0,yaw:0,pitch:0,drive:false,run:false,s:0,v:0,rate:4,look:0,tilt:0,slide:0,forward:0};
const S=state;
function resize(){
 renderer.setPixelRatio(low?.8:min(devicePixelRatio,1.55));renderer.setSize(innerWidth,innerHeight);
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true
}
function pose(x,y,z,X,Y,Z){
 Object.assign(S,{x,z,h:y,yaw:atan2(Z-z,X-x),pitch:atan2(Y-y,hypot(X-x,Z-z)),look:0,v:0});
 dirty=true
}
function jump(area,air=S.air){
 Object.assign(S,{area,air,drive:false,run:false});pose(...stops[area][air?2:3]);refresh(true)
}
function focus(){
 let d=S.air?S.h/max(.13,-Math.tan(S.pitch)):0;
 return [S.x+cos(S.yaw)*d,S.z+sin(S.yaw)*d]
}
function refresh(force=false){
 let [x,z]=focus();stream(x,z,force);dirty=true;
 if(typeof sync==='function')sync()
}
function draw(){
 reflectionQuality14.value=!low;
 let [x,z]=focus(),r=S.air?clamp(S.h*1.72,145,530):99;
 camera.near=max(.17,S.h*.038);camera.fov=S.air?50:S.cab?64:61;
 camera.updateProjectionMatrix();updateTerrain(x,z);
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
 camera.position.set(cx,eye+elevation,cz);
 camera.lookAt(cx+cos(yaw)*cos(pitch),eye+elevation+sin(pitch),cz+sin(yaw)*cos(pitch));
 sky.position.copy(camera.position);parking13();
 scene.fog.density=(low?.00165:.00099)/max(1,S.h/410);
 if(abs(r-shadowR)>8||hypot(x-shadowX,z-shadowZ)>r*.21||fullRender){
  shadowX=x;shadowZ=z;shadowR=r;
  sun.position.set(x-427,580+elevation,z+295);sun.target.position.set(x,elevation,z);
  Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:80,far:1620});
  sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;fullRender=false
 }
 renderer.info.autoReset=false;renderer.info.reset();renderer.render(scene,camera);
 if(S.cab&&!S.air)(drawCab12||(drawCab12=driverRig12()))();
 dirty=false
}
function start(){
 resize();indexWorld();setSpecial();base();jump(0,false);draw();window.addEventListener('resize',resize);window.ready=true
}
