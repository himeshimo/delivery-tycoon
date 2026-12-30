// VEHICLE STUDIO 0.2 · PCX 125 (8BJ-JK05, Japan 2025)
// Independent parametric build. Dimensions below in local mm, Three.js output in metres.
// Mirrored patches share the same control curves, never a negative object transform.
'use strict';
window.buildPCX=function(K){
 const {T,low,paint}=K,{PI,sin,cos,abs,min,max,atan2}=Math,TAU=2*PI;
 const m=a=>a.map(v=>v*.001),flip=(a,s)=>[a[0]*s,a[1],a[2]],mix=(a,b,t)=>a+(b-a)*t;
 const root=K.group(null,'PCX125'),shell=K.group(root,'Bodywork'),drive=K.group(root,'Swingarm'),
 // Published 26°30′ steering axis and 80 mm trail. Local Y is the steering axis.
 rake=26.5*PI/180,steeringAxis=K.group(root,'SteeringAxis',[0,0,-.7375],[rake,0,0]),
 steer=K.group(steeringAxis,'Steer'),front=K.group(steer,'ForkOffset',[0,.7375*sin(rake),.7375*cos(rake)],[-rake,0,0]),
 cockpit=K.group(root,'InstrumentPanel'),handle=K.group(front,'Handlebar');
 root.userData={eye:[0,1.432,.287],look:[0,.71,-1.3],fov:69,bag:[0,.88,.77],phone:[-.136,1.054,-.321],seat:[0,.764,.238],
  detail:{eye:[0,1.522,.305],look:[0,.983,-.286],fov:20.35},
  units:'m',dimensions:[.74,1.125,1.935],rakeDegrees:26.5,trail:.08,wheelbase:1.315,wheelRadii:[.2548,.2561],modelYear:2025};
 const mat=(n,c,k,r,opts)=>K.mat('PCX_'+n,c,k,r,opts);
 const absBlack=mat('ABS',0x161b22,.11,.39), trim=mat('Gunmetal',0x333943,.52,.33),shadow=mat('Recess',0x06070a,.05,.54),
 rubber=mat('Rubber',0x16181a,.02,.74),groove=mat('Tread',0x060708,.01,.92),alloy=mat('CastAluminium',0x747e88,.83,.32),
 rim=mat('Graphite',0x252830,.72,.31),alum=mat('HeelPlate',0xb5bbc3,.7,.33),chrome=mat('Chrome',0xc5ccd0,.91,.19),
 seat=mat('SaddleSeat',0x191c23,.02,.73),pad=mat('BolsterSeat',0x232630,.03,.59),thread=mat('Stitch',0x6d6d6f,.15,.58),
 screen=mat('Smoke',0x0c101a,.28,.23), mirror=mat('Mirror',0xb0c8d6,.84,.075),
 amber=mat('Amber',0xdc7211,.2,.26),red=mat('Reflector',0x9d191d,.18,.2),steel=mat('Rotor',0xa8acb1,.82,.29),
 cover=mat('ClearPolycarbonate',0xd8edff,.29,.13,{transparent:true,opacity:.15,depthWrite:false}),
 head=K.lamp('head',0xecf8ff,2.4),daylight=K.lamp('drl',0xd8f2ff,1.75),brake=K.lamp('brake',0xff1c0a,3.2),
 tail=K.lamp('tail',0xff2620,1.45),ind=[K.lamp('left',0xff8709,2.5),K.lamp('right',0xff8709,2.5)];
 const badge=window.pcxBadges(K);
 const rod=(g,n,a,p,q,r,d=r,b=low?10:20)=>K.rod(g,n,a,m(p),m(q),r*.001,d*.001,b);
 const tube=(g,n,a,pts,r,N=pts.length*3,S=low?5:8,closed=false)=>K.tube(g,n,a,pts.map(m),r*.001,N,S,closed);
 const line=(g,n,a,pts,r=1.4)=>tube(g,n,a,pts,r,pts.length*2,low?4:6);
 const box=(g,n,a,p,b,r=0,e=[0,0,0])=>K.box(g,n,a,m(b),m(p),e,low?0:r*.001);
 const oval=(g,n,a,p,b,e=[0,0,0])=>K.oval(g,n,a,m(b),m(p),e,low?10:20);
 const ring=(g,n,a,p,r,d,e=[0,PI/2,0])=>K.ring(g,n,a,r*.001,d*.001,m(p),e,low?32:60);
 const sign=(g,n,a,p,w,h,e)=>K.mesh(g,n,new T.PlaneGeometry(w/1000,h/1000),a,m(p),e);
 const surf=(g,n,a,U,V,fn,side=1)=>{
  a.side=T.DoubleSide;
  return K.grid(g,n,a,low?max(1,Math.ceil(U*.5)):U,low?max(1,Math.ceil(V*.5)):V,(u,v)=>m(flip(fn(side>0?u:1-u,v),side)))
 };
 function scalar(seq,i,t){const a=seq[max(0,i-1)],b=seq[i],c=seq[i+1],d=seq[min(seq.length-1,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a)))}
 function at(seq,u){const t=(seq.length-1)*u,i=min(seq.length-2,Math.floor(t));return seq[0].map((_,k)=>scalar(seq.map(p=>p[k]),i,t-i))}
 // Bicubic patch rows. Split the adjacent surfaces at each styling fold for sharp normal breaks.
 function net(g,n,a,rows,s=1,steps=3){
  const count=rows[0].length;
  return surf(g,n,a,(count-1)*steps,(rows.length-1)*steps,(u,v)=>at(rows.map(row=>at(row,u)),v),s)
 }
 function dual(g,n,a,rows,res=3){for(const s of [-1,1])net(g,n,a,rows,s,res)}
 function sample(keys,x){
  if(x<=keys[0][0])return keys[0][1];
  for(let j=1;j<keys.length;j++)if(x<=keys[j][0])return mix(keys[j-1][1],keys[j][1],(x-keys[j-1][0])/(keys[j][0]-keys[j-1][0]));
  return keys.at(-1)[1]
 }
 // Wheels. A rounded radial tyre profile, swept 5x Y spokes, floaters, tone ring and ventilated 220 mm disc.
 function wheel(g,frontAxle){
  const F=frontAxle,s=F?-1:1,r=F?254.8:256.1,b=F?55:65,z=F?-657.5:657.5,h=F?177.8:165.1;
  const w=K.group(g,F?'WheelF':'WheelR',[0,r/1000,z/1000]),disc=F?55:68;
  const rot=(a,b,r)=>[b,cos(a)*r,sin(a)*r];
  const profile=[[b*.72,h-2],[b*.86,h+6],[b,h+(r-h)*.48],[b*.97,r-24],[b*.82,r-13],[b*.61,r-5],[b*.36,r-1.2],[0,r]];
  profile.push(...profile.slice(0,-1).reverse().map(([x,r])=>[-x,r]));
  const tread=(u,a,delta=0)=>{let [x,d]=at(profile,u);return rot(a,x,min(r,d+delta))};
  surf(w,'RadialTyre',rubber,low?32:30,88,(u,v)=>tread(u,v*TAU));
  for(let k of [-1,1]){
   ring(w,'Bead',rubber,[k*b*.865,0,0],h+7,2.3);
   ring(w,'RimLip',rim,[k*b*.77,0,0],h-1.3,5.5);
   if(!low)ring(w,'TurnedEdge',alloy,[k*b*.816,0,0],h-3.9,.85)
  }
  surf(w,'RimBarrel',rim,10,64,(u,v)=>rot(v*TAU,b*mix(-.76,.76,u),h-3-11*sin(PI*u)));
  if(!low){
   // All tread cuts in one strip mesh, separated by collapsed transitions.
   const cuts=F?30:32;
   for(let side of [-1,1]){
    const vert=[],idx=[];
    for(let i=0;i<cuts;i++)for(let j=0;j<=9;j++){
     const d=j/9;
     for(const v of [-1,1]){
      const a=(i+(side<0?.5:0))*TAU/cuts+.33*d-.18*d*d+.04*sin(4*d)+v*.010*sin(PI*d);
      const k=vert.length/3;vert.push(...m(tread(.5+side*(.028+.263*d),a,.66)));
      if(j&&v>0)idx.push(k-3,k-2,k-1,k-1,k-2,k)
     }
    }
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(vert,3));gg.setIndex(idx);gg.computeVertexNormals();
    groove.side=T.DoubleSide;K.mesh(w,'TreadChannels',gg,groove)
   }
  }
  function axle(n,a,x,y,outer){rod(w,n,a,[x,0,0],[y,0,0],outer,outer,low?18:36)}
  axle('Hub',rim,-b,b,F?34:55);axle('Axle',alloy,-b-9,b+9,18);
  for(let j=0;j<5;j++){
   const a=j*TAU/5+.2;
   const pt=(d,off,x=0)=>rot(a+off,x,d);
   rod(w,'SpokeRoot',rim,pt(22,0),pt(98,-.09),17.5,10,8);
   for(let k of [-1,1]){
    const u=pt(86,-.08),v=pt(h-9,.278*k-.02,k*4);
    rod(w,'SpokeFork',rim,u,v,11,7,8)
   }
   rod(w,'RotorWeb',trim,pt(23,0,s*disc),pt(85,.22,s*disc),9.5,10,7);
   if(!low)rod(w,'RotorBolt',chrome,pt(69,.18,s*disc),pt(69,.18,s*(disc+6)),5,5,6)
  }
  surf(w,'Disc220',steel,1,64,(u,v)=>rot(v*TAU,s*disc,79+31*u));
  ring(w,'DiscEdge',steel,[s*disc,0,0],109.15,1.5);
  if(!low){
   for(let i=0;i<32;i++){
    let a=TAU*i/32,p=rot(a,s*disc,i%2?101:91);
    rod(w,'Vent',shadow,[p[0]-1,p[1],p[2]],[p[0]+1,p[1],p[2]],3.1,3.1,7)
   }
   if(F)ring(w,'SpeedRing',alloy,[s*(disc+3),0,0],49,3)
  }
  const ax=disc*s;
  box(g,'HydraulicCaliper',trim,[ax,r+(F?32:-52),z+(F?92:-81)],[37,84,41],12,[F?-.32:-.65,0,0]);
  for(let j of [-1,1])rod(g,'Piston',absBlack,[ax,r+j*15+(F?31:-51),z+(F?97:-82)],[ax+s*29,r+j*15+(F?31:-51),z+(F?97:-82)],15);
 }
 wheel(front,true);wheel(root,false);
 for(let s of [-1,1]){
  const f=(h,x=85)=>[s*x,h,-657.5+(h-254.8)*Math.tan(rake)];
  rod(front,'ForkSlider',trim,f(231),f(460),19,24);
  rod(front,'ForkSeal',shadow,f(454),f(469),26);
  rod(front,'ForkTube',chrome,f(466),f(666),16);
  rod(front,'Clamp',absBlack,f(641),f(670),22);
  rod(front,'AxleNut',alloy,f(254.8),f(254.8,112),13,12,6);
  rod(front,'AxleReflectorRim',shadow,f(390),f(390,119),29);
  rod(front,'AmberReflector',amber,f(390,119),f(390,122),25);
  if(!low)line(front,'BrakeHose',absBlack,[f(300,75),f(407,72),f(486,56),f(651,58)],4.5)
 }
 rod(front,'Yoke',absBlack,[85,652,-466],[-85,652,-466],25);
 // Painted split mudguard over the 14 inch wheel.
 const guard=[[-878,416,11,413],[-867,435,52,416],[-792,514,74,431],[-698,544,79,438],[-638,546,78,431],[-567,526,68,408],[-493,474,65,345]];
 dual(front,'FrontFender',paint,guard.map(([z,y,b,l])=>[[0,y,z],[b*.58,y-(y-l)*.12,z],[b*.89,y-(y-l)*.48,z],[b,l,z]]));
 dual(front,'FrontFenderLip',trim,guard.map(([z,y,b,l])=>[[b,l,z],[b-1,l-4,z]]),2);
 for(let s of [-1,1]){
  // Twin rear coilovers.
  const p=t=>[s*116,259+367*t,698-86*t];
  rod(drive,'Damper',trim,p(.02),p(.53),19);
  rod(drive,'DamperShaft',chrome,p(.49),p(1),10);
  for(let u of [.02,.21,.89])rod(drive,'SpringSeat',absBlack,p(u),p(u+.08),24);
  if(!low)tube(drive,'CoilSpring',rim,Array.from({length:121},(_,i)=>{let [x,y,z]=p(.22+.68*i/120),a=i*TAU/11;return[x+21*sin(a),y+5*cos(a),z+21*cos(a)]}),4.5,145,6)
  else rod(drive,'SpringLOD',rim,p(.22),p(.89),22)
 }
 // End-to-end clad floor and painted sill. The upper surface doubles as the fuel tunnel.
 const base=[[-547,120,381,458,110,505],[-466,205,283,420,128,580],[-343,216,142,290,137,555],[-241,216,135,248,119,558],[-105,214,135,251,118,540],[45,211,138,264,137,566],[197,202,140,306,153,615],[303,175,224,338,141,603],[348,139,311,369,114,623]];
 dual(shell,'BellyPan',absBlack,base.map(([z,b,y,t])=>[[0,y,z],[b*.48,y+9,z],[b*.68,t-44,z],[b*.83,t,z]]));
 dual(shell,'RockerBlade',paint,base.map(([z,b,y,t])=>[[b+4,t-2,z],[b,t-17,z],[b*.927,mix(t,y,.51),z],[b*.756,y+6,z],[b*.4,y,z]]));
 dual(shell,'RiderFloor',rubber,base.map(([z,b,y,t,x,h])=>[[b+4,t,z],[b+3,t+8,z],[x+6,t+12,z],[x,t+29,z]]));
 dual(shell,'FloorInner',absBlack,base.map(([z,b,y,t,x,h])=>[[x,t+12,z],[x+2,t+50,z],[x+1,(h+t)*.48,z],[x+6,(h+t)*.48+31,z]]));
 dual(shell,'FuelTunnel',paint,base.map(([z,b,y,t,x,h])=>[[x+12,(h+t)*.48+30,z],[x+22,(h+t)*.48+67,z],[x*.69,h-30,z],[x*.47,h-6,z],[0,h,z]]));
 for(let s of [-1,1]){
  if(!low)for(let j=0;j<4;j++)line(shell,'StepRibs',absBlack,base.slice(1,-2).map(([z,b,y,t])=>[s*(b-12-j*9),t+10,z]),2);
  line(shell,'FloorEdge',rim,base.slice(1,-1).map(([z,b,y,t])=>[s*(b+3),t+3,z]),4);
  net(shell,'AirExit',trim,[[[161,141,-86],[184,192,0],[192,236,135],[187,250,234]],[[125,136,-86],[154,140,0],[161,151,135],[140,163,227]]],s);
  for(let j=0;j<4;j++)line(shell,'IntakeSlot',shadow,[[s*(164+j*4),176+14*j,83+12*j],[s*(193+j),196+14*j,157+8*j]],4);
 }
 // Multi-station lower cowl rising from the toe of the footboard. Independent side faces meet at a drawn-back shoulder.
 dual(shell,'ToeWing',paint,[
  [[147,136,-360],[184,191,-394],[217,262,-449],[221,359,-500],[205,418,-474]],
  [[119,258,-453],[178,281,-475],[220,375,-511],[236,430,-558],[212,478,-436]],
  [[107,468,-575],[180,469,-560],[226,502,-610],[242,539,-569],[210,550,-393]],
  [[77,555,-643],[157,570,-662],[218,588,-692],[249,597,-629],[214,581,-381]],
  [[0,591,-758],[106,596,-749],[196,609,-741],[241,636,-653],[185,608,-433]]
 ]);
 dual(shell,'NoseRim',paint,[
 [[0,624,-748],[111,629,-723],[187,638,-681],[223,649,-556]],
 [[0,610,-762],[121,612,-733],[193,613,-722],[232,636,-647]],
 [[0,597,-758],[106,598,-749],[196,607,-733],[228,619,-639]]
 ]);
 dual(shell,'ApronCove',trim,[
 [[0,598,-750],[113,601,-731],[198,606,-712],[219,623,-631]],
 [[0,579,-667],[126,574,-646],[181,566,-606],[211,590,-513]],
 [[0,573,-497],[128,541,-507],[175,524,-484],[184,574,-483]]
 ]);
 dual(shell,'WheelArchLiner',absBlack,[
 [[0,591,-758],[81,577,-671],[100,519,-536],[108,324,-435],[92,249,-404]],
 [[0,600,-743],[0,588,-671],[0,563,-536],[0,400,-435],[0,276,-404]]
 ]);
 // The inner apron returns from the front beak to the fuel lid and the fixed instrument housing.
 const inner=[[-93,531,109,-145,470],[-217,557,128,-332,557],[-304,594,147,-422,616],[-322,659,150,-437,676],[-289,735,157,-402,763],[-239,801,192,-357,835],[-208,864,203,-318,897],[-259,925,198,-335,938]];
 dual(shell,'InnerApron',absBlack,inner.map(([z,y,x,b,h])=>[[0,y,z],[x*.59,y-7,z-2],[x*.938,y-13,z-20],[x,y,z-43],[x,h,b]]));
 dual(shell,'KickShield',paint,[
 [[0,546,-66],[59,540,-63],[85,525,-79],[116,504,-77]],
 [[0,548,-170],[78,553,-163],[108,551,-157],[127,516,-130]],
 [[0,585,-292],[79,572,-281],[113,564,-257],[130,543,-241]],
 [[0,602,-339],[112,594,-331],[137,567,-298],[152,562,-286]]
 ]);
 dual(shell,'TunnelBridge',paint,[
 [[0,526,-62],[58,522,-67],[98,494,-50],[128,474,-55]],
 [[0,526,-114],[54,526,-120],[91,499,-127],[121,458,-130]],
 [[0,541,-226],[67,534,-261],[98,512,-247],[126,457,-235]],
 [[0,551,-330],[123,535,-341],[132,507,-334],[128,465,-313]]
 ]);
 // Fairing sockets overlap under the floor return and hide the interrupted edge of the saddle base.
 dual(shell,'TunnelCheek',paint,[
  [[161,564,-442],[182,528,-437],[181,496,-439],[158,467,-430]],
  [[149,569,-312],[168,534,-326],[156,473,-319],[124,438,-315]],
  [[115,557,-204],[146,531,-211],[145,478,-201],[128,428,-197]],
  [[97,547,-92],[139,527,-101],[154,470,-91],[136,435,-94]],
  [[105,553,-23],[144,540,-22],[153,478,-23],[141,444,-19]],
  [[119,577,42],[142,549,46],[157,496,48],[149,449,55]],
  [[130,594,108],[163,561,115],[162,521,118],[145,456,107]]
 ]);
 dual(shell,'SaddleJoin',seat,[
  [[0,586,-53],[34,584,-53],[42,574,-44],[75,559,-29]],
  [[0,566,-77],[35,563,-71],[67,562,-45],[103,550,-7]],
  [[0,545,-102],[52,545,-92],[97,542,-37],[124,531,-21]]
 ]);
 dual(shell,'SmartLid',trim,inner.slice(0,3).map(([z,y,x])=>[[0,y+5,z+4],[.34*x,y+2,z+3],[.5*x,y-1,z+1]]));
 for(let s of [-1,1]){
  line(shell,'ApronFold',rim,inner.slice(3).map(([z,y,x])=>[s*.62*x,y-7,z]),1.5);
  line(shell,'FairingSeam',trim,[[s*211,426,-475],[s*209,547,-419],[s*214,579,-461],[s*237,613,-600],[s*222,622,-653]],1.4);
 }
 rod(shell,'SmartKey',trim,[74,818,-237],[74,825,-221],33);
 rod(shell,'SmartKeyRing',alloy,[74,825,-221],[74,826,-217],27);
 rod(shell,'Ignition',absBlack,[74,826,-217],[74,829,-207],24);
 box(shell,'IgnitionGrip',trim,[74,829,-204],[12,37,12],4);
 // Front fairing: nose in elevation with a constant quadratic transversal crown.
 const profile=[[590,-756],[622,-781],[658,-795],[696,-793],[740,-763],[828,-663],[929,-536],[970,-475],[983,-446]];
 const hood=(x,y,d=0)=>[x,y,sample(profile,y)+.00275*x*x-d];
 const fair=[[590,0,95,181,-614,176,-427],[622,143,193,238,-588,175,-421],[658,157,199,230,-573,157,-435],[696,166,205,235,-559,166,-446],[740,177,212,242,-514,174,-429],[828,197,218,254,-394,186,-350],[929,212,227,251,-314,216,-268],[970,189,221,238,-284,212,-260],[983,159,202,217,-308,195,-290]];
 dual(shell,'NoseCrown',paint,fair.map(([y,a,b])=>[hood(0,y),hood(b*.25,y),hood(b*.5,y),hood(b*.75,y),hood(b,y)]));
 dual(shell,'Shoulder',paint,fair.map(([y,a,b,x,z])=>[hood(b,y),[(b+x)*.5+4,y+3,(hood(b,y)[2]+z)*.5],[x,y,z]]));
 dual(shell,'SideScallop',paint,fair.map(([y,a,b,x,z,t,q])=>[[x,y,z],[x-17,y-14,mix(z,q,.55)],[t,y-24,q]]));
 dual(shell,'ReturnShadow',absBlack,fair.map(([y,a,b,x,z,t,q])=>[[t,y-24,q],[t*.59,y-40,q+5],[0,y-40,q+18]]));
 dual(shell,'UpperCowl',paint,[[hood(0,983),hood(100,983),hood(160,983),hood(202,983)],[[0,969,-360],[130,976,-355],[192,981,-345],[219,976,-315]],[[0,937,-235],[137,948,-234],[182,951,-239],[208,954,-258]]]);
 // Shield is moulded smoked resin. The crest over the LCD is 1125 mm.
 const shield=[[766,28,-750],[778,63,-740],[847,93,-670],[967,139,-541],[1016,148,-477],[1044,144,-440]];
 const sh=shield.map(([y,x,z])=>[[0,y,z],[x*.27,y-.4,z+3],[x*.55,y-3,z+15],[x*.79,y-5,z+32],[x*.935,y-5,z+49],[x,y-6,z+63]]);
 sh.push([[0,1086,-375],[40,1084,-374],[79,1078,-369],[107,1068,-362],[123,1053,-348],[136,1040,-337]],
 [[0,1125,-325],[43,1122,-324],[82,1114,-323],[106,1104,-321],[120,1086,-320],[135,1042,-313]]);
 const underside=sh.map(row=>row.map(([x,y,z],i)=>[x*(i===5?1.01:1),y-5,z+6]));
 dual(shell,'SmokedVisor',screen,sh,5);
 dual(shell,'ShieldBack',shadow,underside,5);
 dual(shell,'ShieldBead',rim,[sh.at(-1),underside.at(-1)],5);
 dual(shell,'ShieldFlank',shadow,[sh.map(r=>r.at(-1)),underside.map(r=>r.at(-1))],5);
 dual(shell,'ClusterSoffit',screen,[underside.at(-1),
 [[0,1094,-340],[42,1091,-337],[80,1086,-336],[107,1077,-335],[125,1050,-323],[133,1040,-315]],
 [[0,1060,-364],[55,1058,-361],[81,1052,-355],[109,1042,-347],[123,1034,-338],[144,1001,-327]],
 [[0,974,-404],[66,982,-379],[115,982,-367],[150,979,-348],[167,965,-337],[207,960,-325]]],5);
 for(let s of [-1,1]){
  line(shell,'VisorLip',screen,sh.map(r=>flip(r.at(-1),s)),2.65);
  line(shell,'ScreenEdge',rim,sh.at(-1).map(([x,y,z])=>[x*s,y-1.7,z+2]),1.7)
 }
 dual(shell,'CowlShoulder',paint,[
 [[109,970,-426],[130,973,-426],[153,971,-411],[175,964,-395],[194,965,-378]],
 [[124,1013,-363],[154,1016,-359],[177,1005,-341],[204,978,-322],[231,946,-312]],
 [[131,997,-321],[155,996,-314],[180,979,-298],[211,960,-285],[232,941,-284]],
 [[114,954,-327],[167,951,-312],[189,940,-283],[191,929,-266],[201,918,-252]]
 ]);
 for(let s of [-1,1])line(shell,'CowlSplit',shadow,[[132,1011,-354],[156,1004,-330],[184,979,-294],[201,962,-288],[217,943,-286]].map(a=>flip(a,s)),1.6);
 // Inscription follows the front curvature to avoid a detached badge in profile.
 badge(shell,'HondaNose','honda',[0,813,-712],[.765,PI,0],68,1,shell.children.filter(o=>o.name==='SmokedVisor'));
 // Segmented light pipe and Fresnel reflector cavities. Geometry sits off the crown, never a photo sticker.
 for(let s of [-1,1]){
  const ribbon=(n,a,edge,d=6)=>net(shell,n,a,edge.map(([x,y,X,Y])=>[hood(x,y,d),hood((x+X)/2,(y+Y)/2,d+1),hood(X,Y,d)]),s,3);
  const dark=[[0,719,0,654],[33,721,36,625],[81,751,112,643],[160,809,165,672],[166,825,193,789],[171,866,206,855],[181,914,210,926]];
  ribbon('OpticFrame',shadow,dark,8);
  const drop=[[0,707,0,677],[29,711,33,687],[81,747,82,722],[153,797,167,775],[172,813,185,796],[180,853,195,848],[186,911,200,917]];
  if(!low){
   ribbon('LampShoulder',screen,[[0,714,0,666],[31,717,39,681],[78,753,86,717],[151,804,169,765],[166,819,191,791],[174,865,204,848],[181,921,206,923]],13);
   for(const j of [0,2]){
    const edge=drop.map(a=>[hood(a[j],a[j+1],21),hood(a[j]+(j===0?-5:5),a[j+1]+(j===0?4:-4),14),hood(a[j]+(j===0?-9:9),a[j+1]+(j===0?8:-8),0)]);
    net(shell,'LampFlank',trim,edge,s)
   }
  }
  const beam=[[9,675,39,633],[39,689,64,635],[101,724,113,654],[162,763,157,677],[175,779,172,739]];
  ribbon('ReflectorBand',alloy,beam,16);
  ribbon('HeadlightLens',cover,beam,28);
  ribbon('Headlight',head,[[24,669,41,642],[70,683,80,654],[132,709,140,674],[158,733,151,695]],19);
  if(!low){
   for(let j=0;j<11;j++){
    const x=41+j*11,ya=632+(x-39)*.37,yb=681+(x-39)*.64;
    line(shell,'LensFlute',chrome,[hood(x,ya,23),hood(x+4,(ya+yb)/2,24),hood(x+3,yb,23)].map(p=>flip(p,s)),1.35);
   }
  }
  ribbon('LightPipe',daylight,drop.slice(0,6),19);
  ribbon('Indicator',ind[s<0?0:1],drop.slice(5),19);
  ribbon('SignalLens',cover,drop,24);
  line(shell,'HeadlampBrow',trim,[[0,716],[36,720],[95,758],[166,810],[174,865],[183,914]].map(([x,y])=>flip(hood(x,y,13),s)),2.5);
 }
 // Power unit, air box and rear swingarm. Side-specific cases and exhaust.
 oval(drive,'Crankcase',rim,[0,311,326],[164,145,201]);
 oval(drive,'AirFilter',absBlack,[-133,407,490],[54,84,204],[-.184,0,0]);
 rod(drive,'Swingarm',alloy,[92,287,257],[99,255,662],49,34);
 rod(drive,'CVT',trim,[-123,302,341],[-114,257,670],97,73);
 for(let [x,y,z,r] of [[-145,296,321,103],[-132,256,656,79]]){
  rod(drive,'FinalDrive',rim,[x+70,y,z],[x-37,y,z],r,r*.9);
  rod(drive,'Cover',trim,[x-37,y,z],[x-41,y,z],r*.71,r*.65);
  if(!low)for(let j=0;j<6;j++){
   const a=j*TAU/6;rod(drive,'Fastener',alloy,[x-38,y+.8*r*cos(a),z+.8*r*sin(a)],[x-43,y+.8*r*cos(a),z+.8*r*sin(a)],4.6,4.6,6)
  }
 }
 net(drive,'CVTCover',rim,[[[-179,210,323],[-183,276,268],[-179,378,321]],[[-169,193,456],[-187,261,489],[-171,367,481]],[[-152,182,619],[-172,255,638],[-156,337,659]]]);
 badge(drive,'HondaDrive','honda',[-217,284,432],[0,-PI/2,0],93,1.5,drive.children.filter(o=>o.name==='CVT'||o.name==='Cover'));
 // Exhaust pipe and swept heat shield.
 tube(drive,'Header',trim,[[63,214,192],[99,167,226],[167,169,349],[194,215,483]],23);
 rod(drive,'Silencer',absBlack,[194,211,445],[191,439,875],63,75,20);
 rod(drive,'MufflerCap',alloy,[191,436,867],[191,461,903],75,59,18);
 rod(drive,'Outlet',shadow,[191,461,903],[191,473,925],31);
 const exh=[[432,236,207],[503,328,202],[646,407,247],[772,474,327],[844,491,361],[868,450,383]];
 net(drive,'HeatGuard',trim,exh.map(([z,t,b])=>[[206,t,z],[240,t-4,z],[264,(t+b)*.5,z],[253,b+12,z],[216,b,z]]));
 for(let [y,z] of [[307,618],[417,803]])rod(drive,'Fixing',shadow,[243,y,z],[272,y,z],10);
 for(let j=0;j<2;j++)line(drive,'ExhaustVent',shadow,[[264,349+j*17,748],[264,357+j*17,779],[263,355+j*17,815]],4.6);
 for(let j=0;j<6;j++)line(drive,'CrankRibs',absBlack,[[148,191,222+15*j],[169,301,226+15*j],[162,325,275+15*j]],6);
 line(drive,'SideStand',rim,[[-201,190,194],[-204,140,330],[-203,142,455]],12);
 // Rider and pillion panels sweep rearward below the seat. The upper crease and lower return follow different paths.
 const tailRows=[[-60,563,62,521,74],[3,571,96,465,118],[90,612,130,462,148],[190,660,156,473,184],[320,733,178,489,209],[449,776,182,547,211],[612,800,177,621,203],[743,815,155,688,174],[854,821,116,736,144],[948,815,32,780,35]];
 dual(shell,'TailEndCap',absBlack,[
 [[0,818,950],[74,818,927],[139,812,881],[164,808,849]],
 [[0,762,962],[81,757,920],[143,761,881],[163,751,842]],
 [[0,691,921],[76,691,884],[131,702,843],[156,713,826]],
 [[0,661,881],[100,658,820],[151,681,798],[175,710,754]]
 ]);
 dual(shell,'LampDeck',absBlack,[
 [[0,845,757],[94,847,748],[170,841,717],[182,807,706]],
 [[0,844,908],[99,844,890],[173,828,807],[184,772,781]],
 [[0,829,961],[103,830,935],[170,818,849],[177,772,801]],
 [[0,824,943],[86,822,899],[130,785,834],[151,745,812]]
 ]);
 dual(shell,'RearClosure',absBlack,[
 [[0,798,880],[103,810,846],[166,801,830],[195,785,786]],
 [[0,742,908],[97,745,871],[161,745,831],[177,749,769]],
 [[0,661,881],[100,658,820],[151,681,798],[175,710,754]],
 [[0,625,740],[110,612,713],[166,655,691],[171,681,654]]
 ]);
 dual(shell,'SeatNeck',paint,[
 [[0,546,-45],[56,550,-49],[113,506,-60]],
 [[0,571,25],[102,559,23],[136,514,15]],
 [[0,611,98],[123,607,97],[152,517,91]]
 ]);
 dual(shell,'UnderseatLiner',absBlack,tailRows.map(([z,y,x,b,w])=>[[x-11,y,z],[w-9,b,z],[w*.6,b-24,z],[0,b-31,z]]));
 dual(shell,'TailLensLine',paint,tailRows.map(([z,y,x,b,w])=>[[0,y-2,z],[x*.62,y,z],[x,y,z],[x+13,y-12,z],[w+4,mix(b,y,.73),z]]));
 dual(shell,'RearBody',paint,tailRows.map(([z,y,x,b,w])=>[[w+4,mix(b,y,.73),z],[w,mix(b,y,.58),z],[w-12,b+18,z],[w-20,b,z]]));
 for(let s of [-1,1]){
  line(shell,'TailCrease',paint,tailRows.slice(2,-1).map(([z,y,x,b,w])=>[s*(x+12),y-12,z]),2.1);
  rod(shell,'PillionBracket',trim,[s*169,463,354],[s*165,367,303],31,20);
  net(shell,'HeelGuard',alum,[[[141,494,392],[187,485,384],[206,474,351]],[[159,420,294],[196,408,282],[211,385,269]],[[171,384,238],[188,390,234],[198,394,234]]],s);
  rod(shell,'PassengerPeg',rim,[s*170,377,291],[s*215,377,370],21,17);
 }
 // Stepped saddle. Crown and stitching follow the foam section.
 const foam=[[-53,586,31,565],[-36,648,68,556],[47,745,104,581],[109,764,125,613],[231,764,159,674],[327,783,177,729],[413,829,184,765],[477,843,185,789],[637,848,158,813],[736,855,97,818],[783,843,22,814]];
 const seam=foam.map(([z,y,x,b])=>[x*.842,y-.227*(y-b),z]);
 dual(shell,'SeatCushion',pad,foam.map(([z,y,x,b],i)=>[[0,y,z],[x*.47,y-4,z],seam[i]]),5);
 dual(shell,'SeatBolster',seat,foam.map(([z,y,x,b],i)=>[seam[i],[x,y-.46*(y-b),z],[x-2,b+5,z],[x*.8,b-2,z],[0,b-2,z]]),4);
 for(let s of [-1,1]){
  line(shell,'SeatPiping',thread,seam.map(a=>flip(a,s)),1.3);
  line(shell,'SeatBase',shadow,foam.map(([z,y,x,b])=>[s*(x-2),b+2,z]),3);
 }
 for(let [i,k] of [[2,-1],[6,1]]){
  const [z,y,x,b]=foam[i];
  line(shell,'SeatStitch',seat,[[-.836*x,y-.21*(y-b),z],[-.54*x,y-4,z-11*k],[0,y+1,z-15*k],[.54*x,y-4,z-11*k],[.836*x,y-.21*(y-b),z]],2.4)
 }
 // Pillion grab loop wraps around the lamp.
 const rail=[[512,814,171,189],[631,837,177,207],[782,857,110,193],[879,866,79,157],[960,868,0,91],[978,863,0,0]];
 dual(shell,'GrabRail',paint,rail.map(([z,y,x,w])=>[[x,y-13,z],[x+5,y,z],[(x+w)*.5,y+1,z],[w,y-7,z],[w-4,y-21,z],[x,y-22,z]]));
 const rearFace=(x,y,o)=>[x,y,947-abs(x)*.52+(y-775)*.40+o*.68];
 for(let s of [-1,1]){
  const rr=(n,a,rows,d)=>net(shell,n,a,rows.map(([x,h,b])=>[rearFace(x,h,d),rearFace(x,(h+b)/2,d+3),rearFace(x,b,d)]),s);
  rr('RearLampBezel',shadow,[[0,824,678],[55,824,671],[114,829,681],[166,824,726],[194,817,794]],12);
  rr('RearSignal',ind[s<0?0:1],[[83,738,724],[118,735,703],[154,753,729],[167,766,759]],29);
  rr('TailLED',tail,[[0,769,735],[76,771,740],[136,790,768],[181,797,792]],31);
  rr('StopLED',brake,[[0,792,775],[81,790,774],[137,806,788],[178,808,802]],29);
  rr('TailLens',cover,[[0,807,732],[64,807,730],[129,815,694],[184,815,781]],37);
 }
 // Rear licence carrier, drop guard, plate and reflector. Rear extremity at z=1.0227 m.
 dual(drive,'PlateSupport',absBlack,[[[0,704,735],[113,683,745],[124,625,732]],[[0,645,818],[96,611,840],[101,599,818]],[[0,554,880],[77,539,895],[78,514,879]],[[0,438,960],[62,434,952],[57,439,940]],[[0,310,1022.7],[36,315,1015],[34,319,1002]]]);
 box(drive,'PlateBack',trim,[0,532,916],[176,105,15],4,[-.49,0,0]);
 window.fitPlate(K,drive,'rear',[0,.5356,.92265],[-.49,0,0]);
 box(drive,'PlateTail',absBlack,[0,633,868],[157,52,62],10,[-.31,0,0]);
 box(drive,'PlateCrest',absBlack,[0,667,877],[146,25,34],6,[-.28,0,0]);
 badge(drive,'HondaTail','honda',[0,671.7,893.5],[-.28,0,0],66,.86);
 box(drive,'Reflector',red,[0,642,901],[118,28,17],3);
 const bag=K.group(root,'DeliveryBag',root.userData.bag);
 for(let s of [-1,1]){
  tube(bag,'RackStay',trim,[[s*156,-48,-160],[s*120,-7,-113],[s*126,6,167]],12);
  box(bag,'Clamp',shadow,[s*151,-37,-146],[42,29,47],5)
 }
 const bagFabric=mat('Canvas',0x242b30,.03,.84),stripe=mat('Reflective',0xe77332,.23,.32);
 box(bag,'Rack',absBlack,[0,0,0],[376,19,366],7);
 box(bag,'InsulatedBag',bagFabric,[0,204,6],[416,387,382],29);
 box(bag,'TopFlap',absBlack,[0,373,6],[432,58,393],19);
 for(let s of [-1,1]){
  for(let k of [-1,1])box(bag,'Webbing',shadow,[s*133,198,k*193+6],[27,349,8],2);
  box(bag,'Pocket',rim,[s*202,145,6],[42,220,311],16);
  box(bag,'Tape',stripe,[s*223,229,6],[3,26,278],1)
 }
 box(bag,'ReflectorStripe',stripe,[0,76,201],[398,36,8],3);
 sign(bag,'DeliveryType',K.label('DELIVERY','#f9f9e9',null,5),[0,225,202],248,54,[0,0,0]);
 // Fixed cluster and handlebar are mounted on separate axes. Dimensions remain mm.
 // 910 × 210 instrument drawing units map to a 227.5 × 52.5 mm aperture.
 const cowl=mat('DashPolymer',0x20242f,.08,.49),soft=mat('DashLiner',0x151924,.13,.54),
 enamel=mat('PianoBlack',0x090d18,.29,.24),satin=mat('SatinNickel',0x898f9d,.71,.30),
 darkMetal=mat('Powdercoat',0x171a22,.43,.35),edge=mat('DiamondEdge',0xd3e0f6,.76,.24),
 keyMat=mat('Button',0x252b38,.21,.52);
 const dash=K.group(cockpit,'DashFrame',[0,1.014,-.315],[-.740,0,0]);
 function shape(pts){
  const q=new T.Shape();q.moveTo(...pts[0]);
  for(let a of pts.slice(1))q[a.length===2?'lineTo':a.length===4?'quadraticCurveTo':'bezierCurveTo'](...a);
  q.closePath();return q
 }
 function slab(parent,name,a,pos,outline,thick,lip=0,rot){
  let g=new T.ExtrudeGeometry(shape(outline),{steps:1,curveSegments:low?2:5,depth:thick,bevelEnabled:!low&&lip>0,bevelSegments:1,bevelSize:lip,bevelThickness:lip});
  g.clearGroups();g.scale(.001,.001,.001);return K.mesh(parent,name,g,a,m(pos),rot)
 }
 function reflect(half){return [...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])]}
 function rim3d(g,name,a,pts,s){
  return net(g,name,a,pts.map(([x,y,z,X,Y,Z])=>[[x,y,z],[X,Y,Z]]),s,low?1:3)
 }
 dual(cockpit,'DashBack',cowl,[
 [[0,1059,-369],[78,1051,-367],[121,1025,-351],[145,986,-339]],
 [[0,1045,-383],[101,1038,-351],[139,1012,-338],[197,965,-317]],
 [[0,1021,-379],[115,1013,-349],[170,982,-331],[202,946,-297]],
 [[0,933,-314],[127,936,-300],[171,919,-294],[191,916,-278]]
 ]);
 dual(dash,'InstrumentApron',soft,[
 [[0,66,-21],[83,62,-25],[126,38,-19],[154,11,-24],[177,-11,-31]],
 [[0,48,-13],[74,49,-8],[128,25,-16],[146,12,-14],[181,-16,-24]],
 [[0,-38,-11],[66,-37,-7],[122,-36,-7],[154,-47,-17],[190,-54,-28]],
 [[0,-67,4],[85,-64,1],[126,-62,-4],[144,-58,-12],[157,-54,-22]],
 [[0,-97,5],[95,-93,7],[134,-83,-6],[153,-66,-12],[175,-67,-29]],
 [[0,-124,-39],[91,-121,-36],[149,-122,-32],[174,-99,-38],[183,-82,-47]]
 ]);
 // The sloping ribs are independent patches to preserve crisp transitions at the upper lip.
 const skin=[
  [[0,64,1],[40,64,1],[70,63,0],[86,59,-1],[101,49,-1],[117,36,-1],[135,17,-2],[156,-10,-4],[180,-36,-9],[182,-40,-11],[176,-44,-12],[138,-61,-14],[102,-71,-16],[0,-85,-17]],
  [[0,61,1],[44,61,1],[71,60,0],[87,55,0],[102,45,0],[116,32,1],[132,13,0],[152,-11,1],[172,-35,-3],[174,-38,-8],[171,-43,-10],[136,-61,-11],[101,-68,-12],[0,-76,-14]],
  [[0,56,-7],[40,56,-6],[64,54,-6],[80,50,-6],[96,37,-6],[113,23,-6],[130,6,-6],[141,-4,-6],[159,-30,-6],[158,-33,-7],[146,-39,-9],[127,-48,-9],[96,-59,-10],[0,-64,-12]],
  [[0,33,-6],[34,33,-6],[61,34,-6],[77,30,-6],[93,24,-6],[109,17,-6],[122,7,-5],[125,-2,-5],[116,-14,-5],[106,-24,-5],[91,-34,-6],[71,-41,-6],[48,-45,-6],[0,-42,-6]]
 ];
 dual(dash,'MouldedHood',cowl,skin);
 dual(dash,'HoodEdge',rim,[skin[0],skin[1]],4);
 dual(dash,'HoodReturn',soft,[skin[0],skin[0].map(([x,y,z])=>[x+min(x*.08,4),y+1,z-3]),skin[0].map(([x,y,z])=>[x+min(x*.16,17),y-7,z-31])]);
 dual(dash,'ClusterGasket',shadow,[skin.at(-1),skin.at(-1).map(([x,y,z])=>[x*.999,y*1.008,z+3]),skin.at(-1).map(([x,y,z])=>[x*.977,y*.98,z+3])]);
 const housing=reflect([[0,30],[35,30],[56,31],[63,31],[68,30],[108,14],[119,9],[122,6],[122,1],[113,-11],[100,-24],[86,-33],[66,-40],[45,-43],[19,-41],[0,-40]]);
 slab(dash,'ClusterBody',soft,[0,0,-13],housing,9.5,1.1);
 slab(dash,'GlassSeat',enamel,[0,0,-4],housing.map(([x,y])=>[x*.97,y*.98]),1.4,.75);
 for(const s of [-1,1]){
  // Polished outer bezel, shallow inset lip and lower V sloping into the LCD.
  const bezel=[[0,26.1,1.8,0,23.1,.9],[39,25.9,1.8,39,23,.9],[54,25.6,1.6,54,22.8,.9],[60,24.1,1.6,59,21.7,.9],[104,5.7,1.6,101,4.3,.8],[111,2.2,1.9,105,1.8,.9],[112,-.4,1.9,106,-.9,.9],[105,-9,1.6,102,-8,.8],[91,-25,.6,89,-24,.4]];
  rim3d(dash,'DialRim',satin,bezel,s);
  rim3d(dash,'RimDepth',alloy,bezel.map(([x,y,z])=>[x,y,z,x*1.003,y*1.02,-1.9]),s);
  rim3d(dash,'RimReflection',edge,[[0,-25,1.3,0,-26.3,.5],[27,-24.9,1.4,27,-26.3,.5],[34,-24.5,1.4,34,-26.2,.5],[39,-22.4,1.4,40,-24,.5],[65,-5,1.4,66,-7,.5],[72,-1,1.4,73,-3,.5],[96,-.6,1.4,96,-2.4,.5],[109,.2,1.4,110,-1.8,.5]],s);
  // Raised SEL/SET buttons and their concave seats.
  const btn=K.group(dash,s<0?'SelectKey':'SetKey',m([s*43,-39,-2]),[0,0,s*.085]);
  const key=reflect([[0,6],[7,5.4],[12,3.7],[18,.2],[10,-3.4],[6,-4.6],[0,-5]]);
  slab(btn,'SelectorSeat',shadow,[0,0,-1],key,2,.75);
  slab(btn,'Selector',soft,[0,0,1.3],key.map(([x,y])=>[x*.88,y*.82]),1,.4);
  if(!low){
   oval(btn,'ThumbPad',cowl,[0,.1,2.3],[8.5,3.5,1.35]);
   sign(btn,'SelectorLabel',K.label(s<0?'SEL':'SET','#727881',null,3.4),[0,0,3.69],11,4.5,[0,0,0])
  }
 }
 const aperture=shape(reflect([[0,24.6],[40,24.5],[55,24.4],[62,22.5],[106,4.5],[110,1.3],[110,-2],[99,-15],[90,-26],[0,-26]]));
 const glass=new T.ShapeGeometry(aperture),posAttr=glass.attributes.position;
 for(let i=0;i<posAttr.count;i++)glass.attributes.uv.setXY(i,.5+posAttr.getX(i)/227.5,.5+posAttr.getY(i)/52.5);
 glass.scale(.001,.001,.001);K.mesh(dash,'SpeedLCD',glass,K.dial);
 const pcxSlot=reflect([[0,3.6],[14,3.6],[20.2,1.6],[15,-2.4],[12,-3.4],[0,-3.4]]);
 slab(dash,'PCXRecess',shadow,[0,-30.7,-3],pcxSlot,.9,.4);
 slab(dash,'PCXFacet',darkMetal,[0,-30.7,-1.7],pcxSlot.map(([x,y])=>[.95*x,.87*y]),.5,.12);
 // Moving cockpit. The dark upper cover, machined lip and satin V are separate surfaces.
 rod(handle,'Steerer',trim,[0,635,-476],[0,950,-257],28);
 const yoke=K.group(handle,'HandlebarClamp',[0,.953,-.221],[-.9,0,0]);
 yoke.scale.set(1.115,1.11,1);
 const outer=[[0,52,10],[15,52,10],[29,51,10],[42,50,9],[84,45,7],[110,41,6],[113,40,5],[111,27,6],[106,10,10],[101,2,11],[73,-23,11],[48,-44,9],[26,-61,7],[20,-63,7],[11,-63,7],[0,-63,7]];
 const insert=[[0,47,12],[15,47,12],[27,47,12],[44,45,11],[79,42,9],[99,40,9],[102,39,9],[100,26,12],[96,12,17],[92,5,18],[64,-18,16],[44,-35,17],[23,-53,17],[18,-55,17],[11,-55,17],[0,-55,17]];
 const innerEdge=[[0,40,18],[9,40,18],[18,39,18],[23,37,18],[27,35,18],[30,32,17],[31,29,17],[30,23,17],[28,12,19],[26,3,20],[22,-12,20],[19,-22,20],[16,-26,20],[11,-28,20],[7,-28,20],[0,-28,20]];
 const ridge=[[0,46,13],[14,46,13],[24,45,13],[36,43,12],[43,41,12],[46,39,12],[48,36,11],[50,26,10],[51,16,14],[49,9,17],[36,-7,17],[27,-19,17],[22,-27,20],[17,-32,20],[10,-33,20],[0,-33,20]];
 const shift=(row,k,dz)=>row.map(([x,y,z])=>[x*k,y*k,z+dz]);
 dual(yoke,'CoverLower',soft,[shift(outer,1,-1),shift(outer,1.014,-5),shift(outer,.975,-29),shift(outer,.82,-38)]);
 dual(yoke,'ClampBack',soft,[shift(outer,.82,-38),[[0,0,-41],...outer.slice(1).map(()=>[0,0,-41])]]);
 dual(yoke,'TrimGasket',enamel,[outer,shift(outer,.998,2),shift(insert,1.012,.2),shift(insert,.988,.2)]);
 dual(yoke,'BarCrispEdge',edge,[insert,shift(insert,.99,1.4)]);
 dual(yoke,'BarOuter',satin,[shift(insert,.99,1.4),ridge]);
 dual(yoke,'BarCentre',satin,[ridge,shift(innerEdge,1.023,1.1)]);
 dual(yoke,'BarInnerChamfer',alloy,[shift(innerEdge,1.023,1.1),innerEdge,shift(innerEdge,.996,-4)]);
 const centre=[[0,38],[11,38],[18,37],[24,34],[29,30],[30,27],[28,15],[22,-8],[18,-21],[15,-25],[11,-27],[0,-27]];
 slab(yoke,'SteeringInset',shadow,[0,0,-14],reflect(centre),28,.8);
 slab(yoke,'SteeringBoss',soft,[0,0,12],reflect(centre).map(([x,y])=>[x*.969,min(29,y)*.972]),4.3,1);
 net(yoke,'ClampShoulder',cowl,[
 [[-29,28,16],[-21,34,16],[-12,37,16],[0,37,16],[12,37,16],[21,34,16],[29,28,16]],
 [[-29,28,17],[-20,29,18],[-12,30,18],[0,30,18],[12,30,18],[20,29,18],[29,28,17]],
 [[-29,27,17],[-20,28,17],[-12,28,17],[0,28,17],[12,28,17],[20,28,17],[29,27,17]]
 ]);
 box(yoke,'WingRecess',shadow,[0,-3,17.6],[19.2,16.5,2.9],1.3);
 box(yoke,'WingBezel',alloy,[0,-3,18.7],[17.6,14.9,1.7],.78);
 box(yoke,'WingTablet',trim,[0,-3,19.4],[16.45,13.75,.7],.3);
 badge(yoke,'HondaWing','wing',[0,-3,19.8],[0,0,0],13.65,.26);
 for(let s of [-1,1]){
  const pos=(x,y,z)=>[x*s,y,z],R=s<0?'Left':'Right';
  const p=x=>pos(x,956-(x-236)*.065,-173+(x-236)*.27);
  tube(handle,'Bar'+R,darkMetal,[[0,931,-275],pos(88,932,-263),pos(146,954,-214),p(221),p(352)],13,18);
  net(handle,'BarNeck',soft,[
   [[18,916,-214],[39,937,-216],[61,960,-239],[41,977,-267],[11,938,-275],[18,916,-214]],
   [[79,926,-185],[93,948,-183],[106,969,-208],[107,962,-237],[90,921,-240],[79,926,-185]],
   [[121,932,-175],[127,948,-164],[133,966,-182],[140,965,-209],[128,926,-215],[121,932,-175]],
   [[155,924,-157],[158,942,-147],[163,967,-162],[166,973,-193],[161,929,-199],[155,924,-157]]
  ],s);
  rod(handle,'Grip'+R,rubber,p(232),p(351),18.7);
  rod(handle,'GripFlange',shadow,p(232),p(239),24.7);
  rod(handle,'GripRim',rubber,p(235),p(237),25);
  rod(handle,'Counterweight',rim,p(351),p(365),19,17);
  rod(handle,'BarEndBolt',alloy,p(365),p(367),8,7,6);
  if(!low){
   for(let j=0;j<17;j++)rod(handle,'GripTread',shadow,p(241+j*6.4),p(242.3+j*6.4),19.15,19.15,14);
   for(let j=0;j<18;j++){
    let angle=TAU*j/18,a=cos(angle)*18.6,b=sin(angle)*18.6;
    tube(handle,'GripKnurl',rubber,[p(241),p(351)].map(([x,y,z])=>[x-s*b*.27,y+a,z+b]),.91,1,4)
   }
  }
  const sw=K.group(handle,'Switchgear'+R,m(p(207)),[-.74,-s*.25,-s*.35]);
  const socket=K.group(handle,'MasterCylinder'+R,m(pos(154,979,-234)),[-.24,-s*.293,-s*.274]);
  box(sw,'BackShell',absBlack,[0,0,-10],[55,65,49],13);
  box(sw,'MouldSeam',shadow,[0,0,4],[55.4,63,8],3);
  box(sw,'SwitchBlock',keyMat,[0,-1,13],[55.5,64,35],12);
  box(sw,'RockerSocket',shadow,[s*3,6,30],[22,32,4],1.9);
  box(sw,'Rocker',darkMetal,[s*3,6,32],[20.2,30.2,5],2,[s*.12,0,0]);
  slab(sw,'Paddle',alloy,[0,-20,29],[[s*14,-6],[s*-12,-6],[s*-12,1],[s*-9,5,s*6,4,s*14,0]],5,1.4);
  box(sw,'Thumb',shadow,[0,-32,17],[34,10,17],3);
  if(!low){
   if(s>0){
    sign(sw,'IdleStop',K.label('Ⓐ','#e8eff8',null,1,'bold','Segoe UI Symbol'),[3,13,35.58],8.1,8.1,[.12,0,0]);
    sign(sw,'IdleDisable',K.label('Ⓐ','#e8eff8',null,1,'bold','Segoe UI Symbol'),[3,-1,33.96],8.1,8.1,[.12,0,0]);
    sign(sw,'OffLegend',K.label('OFF','#e8eff8',null,2.1),[3,9.8,35.26],5.3,2.1,[.12,0,0]);
    line(sw,'Hazard',red,[[-5,-22,35.49],[-2,-17,35.49],[1,-22,35.49],[-5,-22,35.49]],.51)
   }else{
    for(let i of [-1,1]){
     const q=7+i*8;
     line(sw,'BeamIcon',satin,[[13,q-1.9,30.8],[15.3,q-.9,30.8],[15.3,q+.9,30.8],[13,q+2,30.8],[13,q-1.9,30.8]],.29);
     for(let j=-1;j<=1;j++)rod(sw,'BeamRay',satin,[9,q+j*1.23-(i<0?.9:0),30.8],[11.8,q+j*1.23,30.8],.28,.28,5)
    }
    line(sw,'HornIcon',darkMetal,[[3,-19,35.49],[-1,-20,35.49],[-3,-19,35.49],[-3,-22,35.49],[-1,-21,35.49],[3,-22,35.49]],.38)
   }
  }
  box(socket,'Reservoir',enamel,[0,-8,0],[48,33,34],5.1);
  box(socket,'ReservoirGasket',shadow,[0,5,0],[49.6,5,33],2.2);
  box(socket,'Cap',darkMetal,[0,8,0],[49,4.7,32.5],1.8);
  rod(socket,'ReservoirCollar',darkMetal,[-s*12,-6,16],[-s*12,-6,18],8.1);
  rod(socket,'FluidWindow',screen,[-s*12,-6,18],[-s*12,-6,19],6.3);
  if(!low){
   for(let j of [-1,1]){
    rod(socket,'CapScrew',alloy,[j*19.3,10.1,0],[j*19.3,10.7,0],3.15,3,12);
    for(let angle of [.46,2.03])box(socket,'ScrewCut',shadow,[j*19.3,10.78,0],[3.9,.19,.7],0,[0,angle,0])
   }
   let items=['BRAKE FLUID','DOT 4','KEEP CAP CLEAN'];
   items.forEach((t,i)=>sign(socket,'FluidLegend',K.label(t,'#777d88',null,7),[0,10.47,i*5-5],29,3.8,[-PI/2,0,0]));
   rod(handle,'PerchMount',enamel,pos(169,955,-181),pos(169,974,-240),10);
   rod(handle,'MirrorClamp',alloy,pos(182,964,-215),pos(183,985,-215),12,13,6);
   box(handle,'LeverPerch',rim,pos(177,959,-220),[34,22,42],4,[0,-s*.24,0]);
   for(let z of [-151,-179]){
    rod(handle,'UnionNut',darkMetal,pos(168,949,z),pos(168,958,z+6),6,6,6);
    rod(handle,'HexSocket',shadow,pos(168,958,z+6),pos(168,959,z+7),3,3,6)
   }
  }
  const lever=[pos(168,963,-225),pos(196,959,-247),pos(222,955,-247),pos(247,948,-237),pos(318,936,-202),pos(359,933,-196)];
  tube(handle,'Lever',alum,lever,5.2,25);
  net(handle,'LeverCrown',satin,lever.map(([x,y,z],i)=>[[abs(x),y,z-5],[abs(x),y+6,z],[abs(x),y,z+(i<3?12:5)]]),s);
  K.oval(handle,'LeverBall',alum,m([10.8,10.8,10.8]),m(pos(359.2,933,-196)),[0,0,0],low?16:20);
  tube(handle,'BrakeHose',shadow,[pos(153,968,-251),pos(136,947,-272),pos(91,903,-322),pos(46,832,-337)],4.7);
  tube(handle,'ControlCable',rubber,[pos(197,937,-184),pos(172,912,-184),pos(118,896,-203),pos(72,881,-274)],3.8);
  const stem=[pos(181,967,-213),pos(197,1025,-210),pos(222,1046,-211),pos(283,1082,-222),pos(306,1158,-228)];
  tube(handle,'MirrorStalk',enamel,stem,5.2,34,12);
  rod(handle,'MirrorFoot',absBlack,stem[0],stem[1],11.8,8.1);
  rod(handle,'MirrorBoot',absBlack,stem[3],stem[4],8,13);
  oval(handle,'MirrorJoint',absBlack,pos(308,1158,-224),[16,18,13]);
  rod(handle,'MirrorSocket',rim,pos(309,1160,-225),pos(319,1169,-223),14,18,14);
  // Surface normal faces the rider, mirror aperture tapers inboard.
  const rimRows=[
   [[284,1148,-222],[288,1164,-226],[296,1176,-235],[318,1185,-242]],
   [[313,1143,-206],[330,1161,-229],[338,1201,-247],[344,1221,-242]],
   [[377,1156,-179],[390,1179,-197],[403,1220,-209],[401,1231,-210]],
   [[423,1177,-155],[432,1184,-163],[438,1214,-172],[428,1223,-176]]
  ];
  const frontRows=rimRows.map(row=>row.map(([x,y])=>[x,y,-212+(x-284)*.416]));
  net(handle,'MirrorHousing',absBlack,rimRows,s,4);
  net(handle,'MirrorGlass',mirror,frontRows,s,4);
  for(let i of [0,3]){
   net(handle,'MirrorRim',absBlack,[frontRows.map(r=>r[i]),rimRows.map(r=>r[i])],s);
   net(handle,'MirrorCap',absBlack,[frontRows[i],rimRows[i]],s);
   line(handle,'GlassGasket',shadow,frontRows.map(r=>flip(r[i],s)),3.3);
   line(handle,'EndGasket',shadow,frontRows[i].map(p=>flip(p,s)),3.3)
  }
 }
 K.group(handle,'PhoneMount',root.userData.phone);
 K.group(root,'BagSocket',root.userData.bag);
 K.group(root,'RiderEye',root.userData.eye);
 return root
};

