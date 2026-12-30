// GYRO CANOPY / 2BH-TA03. Local drafting coordinates in mm, scene in metres.
// The deck and cab are on the tilting frame. The power unit and rear tyres stay upright.
'use strict';
window.buildGyro=function(K){
 const {PI,sin,cos,sqrt,abs,min,max,atan2}=Math,{T,low,paint}=K,PI2=PI*2,sides=[-1,1];
 const mm=a=>a.map(v=>v*.001),lerp=(a,b,t)=>a+(b-a)*t,spow=(a,n)=>Math.sign(a)*Math.pow(abs(a),n);
 const group=(g,n,p=[0,0,0],a)=>K.group(g,n,mm(p),a);
 const rod=(g,n,m,a,b,r,d=r,k=16)=>K.rod(g,n,m,mm(a),mm(b),r*.001,d*.001,k);
 const line=(g,n,m,ps,r=1.5,L=0,cyclic=false)=>K.tube(g,n,m,ps.map(mm),r*.001,L||((ps.length-1)*(low?1:3)),8,cyclic);
 const box=(g,n,m,p,s,r=0,a)=>K.box(g,n,m,mm(s),mm(p),a,r*.001);
 const ball=(g,n,m,p,s,a,k=18)=>K.oval(g,n,m,mm(s),mm(p),a,k);
 const ring=(g,n,m,p,r,s,a=[0,PI/2,0],k=52)=>K.ring(g,n,m,r*.001,s*.001,mm(p),a,k);
 const patch=(g,n,m,U,V,f)=>K.grid(g,n,m,U,V,(a,b)=>mm(f(a,b)));
 const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
 const mat=(n,c,k,r,x)=>K.mat('Gyro_'+n,c,k,r,{side:T.DoubleSide,...x});
 const ink=mat('ABS',0x191c20,.05,.52),flange=mat('Graphite',0x30343a,.11,.49),charcoal=mat('Charcoal',0x484b50,.04,.54),
 inset=mat('Deep_recess',0x080b0d,.04,.73),satin=mat('Satin',0x20232a,.27,.35),rubber=mat('Rubber',0x17191b,0,.78),
 groove=mat('Tread',0x090b0d,0,.89),foam=mat('Seat_vinyl',0x1c1e22,.05,.63),
 alloy=mat('Alloy',0xb0b5b9,.65,.36),zinc=mat('Zinc',0x696e72,.59,.46),mirror=mat('Mirror',0xadbfc9,.79,.11),
 polished=mat('Chrome',0xd3d7da,.83,.16),power=mat('Crankcase',0x52575b,.53,.58),
 roof=mat('Smoked_roof',0x393e43,.41,.33),outer=mat('FRP',0xe2e7e9,.14,.31),
 glass=mat('Windshield',0x6596ac,.23,.11,{transparent:true,opacity:.218,depthWrite:false,envMapIntensity:1.31}),
 glassTrim=mat('Screen_edge',0x879ca1,.26,.23,{transparent:true,opacity:.60,depthWrite:false}),
 lens=mat('Lens',0xeffaff,.12,.19,{transparent:true,opacity:.24,depthWrite:false}),
 yellow=mat('Amber',0xd96a15,.20,.27),red=mat('Stoplens',0x9a1d18,.16,.28),
 head=K.lamp('head',0xa3a3a0,2.3),tail=K.lamp('tail',0xba1812,1.8),brake=K.lamp('brake',0xe62110,3.2),
 left=K.lamp('left',0xe67709,2.3),right=K.lamp('right',0xe67709,2.3);
 head.metalness=.47;head.roughness=.24;head.emissive.set(0xfff3d2);
 for(let m of [head,tail,brake,left,right])m.side=T.DoubleSide;
 const model=group(null,'GyroCanopy'),pivot=group(model,'Swing',[0,205,335]),body=group(pivot,'SwingFrame',[0,-205,-335]),base=group(model,'PowerUnit');
 const rake=Math.atan(.39),axis=group(body,'SteeringAxis',[0,1000,-380],[rake,0,0]),
 steer=group(axis,'Steer'),parallel=group(steer,'SteeringInverse',[0,0,0],[-rake,0,0]),front=group(parallel,'SteeredAssembly',[0,-1000,380]);
 Object.assign(model.userData,{units:'m',vehicle:'gyro',wheelbase:1.41,wheelRadii:[.2524,.1926],track:.52,seat:[0,.70,.166],
  nominal:[1.895,.660,1.690],payloadMount:[0,.735,.757],pivot:[0,.205,.335],swing:{eye:[1.10,.235,1.67],look:[0,.355,.568],fov:30},
  rear:{eye:[-1.62,1.05,3.67],look:[0,.785,.28],fov:31},eye:[0,1.37,.196],look:[0,1,-.95],fov:72});
 pivot.userData={joint:'swing',axis:[0,0,1]};steer.userData={axis:[0,1,0],joint:'steering'};
 function fix(g,n,p,dir=[0,0,1],rr=4,m=zinc){
   const tip=d=>p.map((v,i)=>v+d*dir[i]);
   rod(g,n,m,tip(-1.8),tip(1.7),rr,rr*.92,12);
   if(!low)rod(g,n+'Recess',inset,tip(1.65),tip(1.85),rr*.49,rr*.47,6)
 }
 // Shape-preserving cubic interpolation of a family of sections.
 function section(rows,t){
  let k=Math.min(rows.length-2,Math.floor(t)),f=t-k,a=rows[Math.max(k-1,0)],b=rows[k],c=rows[k+1],d=rows[Math.min(k+2,rows.length-1)];
  const grad=(a,b)=>a*b>0?2*a*b/(a+b):0;
  return b.map((v,i)=>lerp(v,c[i],f*f*(3-2*f))+f*(1-f)*((1-f)*grad(v-a[i],c[i]-v)-f*grad(c[i]-v,d[i]-c[i])))
 }
 // Vertical stations [height, half width, front, back, corner exponent, centre X].
 function loft(g,n,m,rows,res=low?16:40,caps=true){
  function shape(u,b){
   const [h,w,z,e,r=.33,x=0]=b,angle=u*PI2;
   return [x+w*spow(sin(angle),r),h,lerp(z,e,.5-.5*spow(cos(angle),r))]
  }
  let a=patch(g,n,m,res,(rows.length-1)*(low?1:3),(u,v)=>shape(u,section(rows,v*(rows.length-1))));
  if(caps)for(let row of [rows[0],rows.at(-1)])patch(g,n+'Closure',m,res,1,(u,v)=>{
   const [x,y,z]=shape(u,row);return [lerp(row[5]||0,x,v),y,lerp((row[2]+row[3])/2,z,v)]
  });
  return a
 }
 function wheel(parent,rear,side){
  const R=rear?192.6:252.4,W=rear?65:50,rim=rear?101.6:152.4,N=low?32:84;
  const hub=group(parent,rear?(side<0?'WheelRL':'WheelRR'):'WheelF',[side*260,R,rear?715:-695]);
  hub.userData={axis:[1,0,0],radius:R/1000};
  const radial=(x,r,t)=>[x,r*cos(t),r*sin(t)];
  // Rear tyre has a flatter shoulder than the single front tyre.
  const q=rear?[[0,R],[32,R-.8],[47,R-4],[57,R-10],[63,R-22],[65,146],[61,120],[53,103],[46,96]]:
    [[0,R],[13,R-1.5],[25,R-6],[37,R-15],[45,R-28],[50,R-47],[49,184],[43,164],[35,150]];
  const profile=q.slice(1).reverse().map(([x,y])=>[-x,y]).concat(q);
  patch(hub,'RadialTyre',rubber,N,profile.length-1,(u,v)=>radial(...profile[Math.round(v*(profile.length-1))],PI2*u));
  for(let s of sides){
   const out=rear?54:38,lip=rim+7;
   ring(hub,'Bead',rubber,[s*(out+3),0,0],lip+6,1.35);
   ring(hub,'Lip',alloy,[s*out,0,0],lip,3.8);
   if(!low){
    ring(hub,'LoadStripe',rubber,[s*W,0,0],rear?146:202,.86);
    ring(hub,'TyreSeam',rubber,[s*(W-1),0,0],rear?158:190,.78);
    const gp=rear?33:19;
    // Circumferential grooves and chevron cuts are independent of rolling radius.
    for(let k of [1,2]){
     let x=gp*k*.56,t=k===1?(rear?.15:1):(rear?1.66:4.6);
     ring(hub,'BeltGroove',groove,[s*x,0,0],R-t-1.75,1.73,[0,PI/2,0],100);
    }
    for(let i=0;i<(rear?34:40);i++){
     let a=PI2*(i+(s+1)*.23)/(rear?34:40);
     const pts=(rear?[[2,0],[20,.038],[31,.043],[38,.058],[47,.093],[58,.105],[61,.109]]:
     [[2,0],[13,.041],[24,.05],[32,.071],[37,.103],[43,.121]]).map(([x,w])=>{
      const i=q.findIndex(p=>p[0]>=x),a=q[i-1],b=q[i];return radial(x*s,lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))-1.24,w)
     });
     patch(hub,'TractionCut',groove,1,pts.length-1,(u,v)=>{
       const [x,y,z]=pts[Math.round(v*(pts.length-1))],t=a+atan2(z,y)+(u-.5)*.014;
       return radial(x,Math.hypot(y,z)+1.20,t)
     })
    }
   }
  }
  const cylinder=(n,m,X1,X2,r,d=r,N=low?48:76)=>rod(hub,n,m,[X1,0,0],[X2,0,0],r,d,N);
  patch(hub,'RimWell',alloy,N,1,(u,v)=>radial(lerp(-1,1,v)*(rear?53:38),rim+5,PI2*u));
  patch(hub,'InnerRim',zinc,N,1,(u,v)=>radial(lerp(-1,1,v)*(rear?53:38),rim-4,PI2*u));
  for(let s of sides)patch(hub,'RimFace',alloy,N,1,(u,v)=>radial((rear?53:38)*s,rim-4+10*v,PI2*u));
  if(rear){
   const px=[[53,100],[47,94],[28,91],[21,85],[18,76],[19,66],[29,54],[35,47],[37,31],[32,22],[33,10]];
   patch(hub,'Dish',alloy,N,px.length-1,(u,v)=>{let [a,r]=px[Math.round(v*(px.length-1))];return radial(a*side,r,PI2*u)});
   cylinder('Barrel',zinc,-51*side,18*side,96,85);
   ring(hub,'SteelTrim',polished,[47*side,0,0],95,1.65);
   cylinder('AxleFlange',zinc,31*side,37*side,22,21);
   cylinder('HubBolt',power,36*side,45*side,13,13,12);
   rod(hub,'Valve',ink,radial(36*side,93,2.82),radial(46*side,78,2.82),4,3);
   for(let i=0;i<4;i++)fix(hub,'HubBolt',radial(36*side,38,i*PI/2),[side,0,0],5.1,zinc);
  }else{
   cylinder('BrakeDrum',alloy,-38,40,74);
   cylinder('BrakeFace',alloy,-45,45,64);
   cylinder('HubCap',zinc,-50,51,24);
   for(let i=0;i<6;i++){
    let g=group(hub,'RadialSpoke',[0,0,0],[i*PI/3,0,0]);
    loft(g,'DieCast',alloy,[[65,14,-26,26],[80,12,-17,17],[105,10,-10,10],[138,12,-13,13],[151,18,-24,24]],low?8:16);
    if(!low)for(let s of sides)box(g,'SpokeSpine',alloy,[s*10,108,0],[6,69,4],1.15)
   }
   for(let s of sides){
    ring(hub,'DrumRim',polished,[s*44,0,0],61,1.45);
    if(!low)for(let i=0;i<6;i++)fix(hub,'DrumBolt',radial(45*s,49,i*PI/3),[s,0,0],3.7,zinc)
   }
  }
 }
 wheel(front,false,0);for(let s of sides)wheel(base,true,s);
 // Bottom link front suspension. The cowl does not share the fork's steering angle.
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  rod(front,'ForkUpper',satin,p(84,581,-572),p(84,296,-632),19,23);
  rod(front,'LinkShield',power,p(84,333,-624),p(84,284,-610),23,19);
  rod(front,'SwingLink',satin,p(84,285,-610),p(80,252,-695),17,14);
  rod(front,'SpringDamper',ink,p(85,296,-687),p(85,478,-613),14,14);
  rod(front,'Piston',zinc,p(85,251,-695),p(85,344,-672),9,10);
  rod(front,'Axle',power,p(48,252,-695),p(90,252,-695),11);
  fix(front,'ForkBolt',p(93,252,-695),[s,0,0],8,alloy);
  fix(front,'PivotBolt',p(101,285,-610),[s,0,0],8,alloy);
  if(!low)line(front,'BrakeCable',rubber,[p(54,264,-755),p(76,329,-715),p(73,473,-664),p(34,624,-529)],3.6)
 }
 rod(front,'Yoke',power,[-84,574,-574],[84,574,-574],26);
 rod(front,'SteeringShaft',zinc,[0,550,-582],[0,941,-403],30,25);
 // Shoulder of the painted mudguard flares at the bottom of the arch.
 const mud=(u,v)=>{
  const s=2*u-1,a=lerp(-.99,1.23,v),w=108+23*(1-v);
  return [w*s,252.4+(314-78*abs(s)**2.95)*cos(a)-12*s*s,-695+(279-47*abs(s)**3)*sin(a)+34*abs(s)**2]
 };
 patch(front,'Mudguard',paint,low?10:24,low?12:32,mud);
 for(let b of [0,1])line(front,'MudguardRolledEdge',paint,sample(16,u=>mud(u,b)),3,18);
 for(let k of [0,1])line(front,'MudguardSide',paint,sample(14,v=>mud(k,v)),3.5,17);

 const shell=group(body,'LegShield');
 // The nose wraps to the footboard on both sides, leaving the middle open for steering.
 const nose=[
 [550,217,-683,-503,.49],[582,244,-721,-501,.48],[658,247,-734,-514,.54],[773,254,-725,-477,.56],
 [799,260,-722,-460,.55],[827,290,-721,-451,.58],[852,300,-718,-448,.59],
 [975,307,-689,-463,.64],[1019,302,-674,-492,.63],[1038,294,-664,-506,.65]];
 loft(shell,'FrontApron',paint,nose,low?34:80);
 for(let mesh of shell.children){
   const geo=mesh.geometry,pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i)*1000,y=pos.getY(i)*1000,z=pos.getZ(i)*1000;
     if(y<805)continue;
     const h=max(815,min(1038,942-1.25*(z+579)));
     pos.setY(i,.805+(y-805)*(h-805)/233000)
   }
   geo.computeVertexNormals()
 }
 // Deep inner return and outer through arch.
 const foot=group(body,'Footboard');
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  const edge=[
    [145,144,204,-386,-235],[173,151,215,-438,-203],[240,159,224,-514,-293],
    [355,168,233,-584,-376],[470,171,238,-647,-435],[550,157,238,-689,-480],
    [574,131,237,-688,-489],[584,84,237,-695,-492],[590,2,237,-697,-496]];
  const lip=(u,v)=>{
   const [y,x,w,z,b]=section(edge,v*(edge.length-1));
   return [s*lerp(x,w,u),y,lerp(z,z+92,u**2.68)]
  };
  patch(shell,'Arch',paint,low?6:16,low?12:23,lip);
  for(let k of [0,1])patch(shell,k?'SideFlank':'WheelWell',paint,5,low?12:23,(u,v)=>{
   const [x,y,z]=lip(k,v),back=section(edge,v*(edge.length-1))[4];
   return [x+s*(k?1:-1)*9*sin(PI*u),y,lerp(z,back,u)]
  });
  patch(shell,'ArchClosing',paint,1,low?12:23,(u,v)=>{
    const [y,x,w,z,b]=section(edge,v*(edge.length-1));return [s*lerp(x,w,u),y,b]
  });
  line(shell,'WingEdge',paint,sample(18,v=>lip(0,v)),3.2);
  box(shell,'HeelProtector',flange,p(225,270,-395),[24,39,126],10,[.97,0,0]);
  for(let y of [238,302])fix(shell,'SkirtScrew',p(238,y,-395-(y-270)*.64),[s,0,0],4.3);
 }
 loft(foot,'StepPan',paint,[[143,178,-315,275,.32],[153,207,-341,291,.29],[171,220,-364,282,.26],[195,223,-372,266,.22],[209,217,-382,233,.23]]);
 loft(foot,'StandingMat',flange,[[197,219,-383,248],[220,217,-375,222,.26],[224,203,-348,211,.24]]);
 for(let s of sides)for(let i=0;i<(low?3:7);i++){
  const x=s*(44+22*i);
  box(foot,'MouldedRidge',rubber,[x,224,-113],[7,3.3,305],low?0:1.5);
  if(!low)for(let j=0;j<8;j++)box(foot,'GripStrip',ink,[x,225,68+14*j],[15,2,3],0)
 }
 for(let s of sides)for(let z of [-238,-13,151])fix(foot,'MatFastener',[181*s,224,z],[0,1,0],6);
 // Black inner shroud rises from the flat step to the bar stem and speedometer.
 loft(shell,'LegShieldLiner',flange,[
 [218,214,-402,-265,.31],[250,224,-427,-278,.35],[378,233,-505,-338,.38],[501,238,-571,-390,.37],
 [613,236,-574,-402,.33],[772,236,-541,-357,.33],[814,248,-521,-350,.33],[856,258,-539,-387,.32],[900,269,-574,-453,.26]]);
 loft(shell,'StemBoot',ink,[[234,55,-341,-239],[276,63,-362,-261],[431,76,-444,-320],[601,69,-457,-328],[741,81,-473,-308],[834,77,-493,-316]]);
 // Instrument surround with recessed ventilation openings. Nominal face at y=976, z=-579.
 const dash=group(shell,'ClusterPanel',[0,976,-579],[-.655,0,0]);
 box(dash,'MeterBezel',charcoal,[0,-20,-12],[551,171,26],12);
 for(let s of sides){
   box(dash,'VentWell',ink,[s*119,50,1],[129,23,4],1.85);
   for(let i=0;i<9;i++){
    let x=s*(64+13.8*i);
    ball(dash,'VentEdge',flange,[x,50,3],[5.9,9.2,2]);
    ball(dash,'VentHole',inset,[x,50,4.3],[4,7.4,1.75]);
   }
   const cheek=(u,v)=>[s*(lerp(172,286,u)-15*(1-v)),lerp(-105,60,v),7-u*12+88*u**2.5*(.69+.31*v)];
   patch(dash,'MeterSide',flange,9,5,cheek);
   line(dash,'MeterEnd',ink,sample(7,v=>cheek(1,v)),6);
   patch(dash,'DashReturn',flange,4,8,(u,v)=>{let [x,y,z]=cheek(1,v);
    return [lerp(x,s*274,u),y,lerp(z,-5,u)]});
   patch(dash,'DashTop',flange,8,4,(u,v)=>{let [x,y,z]=cheek(u,1);
    return [x,y-5*v,z-13*v]});
   for(let v of [.065,.905])fix(dash,'TrimScrew',cheek(.952,v),[0,0,1],5,alloy)
 }
 box(dash,'TrimLip',ink,[0,60,2],[399,4,5],1.6);
 // Asymmetric details of the front mask.
 for(let i=0;i<4;i++){
  let x=-53+18*i;
  box(shell,'HornIntake',ink,[x,699,-732.3+x*x*.00036],[9,46,6],2.8,[.055,0,0]);
  box(shell,'HornGrille',inset,[x,699,-735+x*x*.00036],[5,40,3],1.4,[.055,0,0])
 }
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z],light=group(shell,'LampBody',p(175,720,-711),[.08,-s*.289,-.041*s]);
  box(light,'LampMount',paint,[0,0,35],[140,148,92],24);
  box(light,'OpticSeal',ink,[0,0,-8],[117,120,29],14);
  box(light,'ChromeBezel',polished,[0,0,-14],[108,110,21],10.1);
  box(light,'Bowl',zinc,[0,0,-21],[103,104,17],8);
  // Fresnel flutes over a recessed warm reflector.
  const dish=(u,v)=>{let x=2*u-1,y=2*v-1;return [46*x,47*y,-29.7-1.4*(x*x+y*y)]};
  patch(light,'Reflector',head,10,8,dish);
  ball(light,'Bulb',head,[0,0,-31],[14,16,4]);
  const cover=(u,v)=>[91*(u-.5),94*(v-.5),-32-4*sin(PI*u)*sin(PI*v)];
  patch(light,'HeadLens',lens,14,6,cover);
  if(!low){
   for(let i=1;i<20;i++)line(light,'OpticRib',i%4===0?polished:lens,sample(7,v=>cover(i/20,v)),.61,7);
   for(let i=1;i<7;i++)line(light,'Fresnel',lens,sample(9,u=>cover(u,i/7)),.79,9);
  }
  let signal=group(shell,'CornerSignal',p(265,915,-653),[.129,-s*.80,0]);
  box(signal,'Return',paint,[0,0,20],[86,113,55],13);
  box(signal,'SignalGasket',ink,[0,0,-2],[72,97,17],8);
  box(signal,'AmberLens',yellow,[0,0,-8],[67,91,24],11.6);
  box(signal,'TurnSignal',s<0?left:right,[0,0,-18],[56,76,10],4);
  if(!low)for(let i=-4;i<5;i++)box(signal,'Fluting',yellow,[i*5.5,0,-23.2],[1.1,70,1.1]);
  box(shell,'CornerBumper',flange,p(298,909,-534),[26,140,113],12,[.12,0,0]);
  for(let y of [891,953])fix(shell,'CornerScrew',p(311,y,-531),[s,0,0],5.6,ink)
 }
 // Curvature of the windscreen, with rising sides, separate pillars and translucent return.
 const glassPt=(u,v)=>{
  let x=2*u-1,h=538*v;
  return [x*(257-25*v-3*sin(PI*v)),1038+h+29*x*x*(1-v)-10*x*x*v,
    -659+.545*h+.000205*h*h+123*x**4+31*x*x+32*x*x*v-42*x*x*sin(PI*v)]
 };
 const screen=patch(body,'CurvedWindscreen',glass,low?21:47,low?14:35,glassPt);
 screen.renderOrder=3;
 patch(body,'GlassToPanel',charcoal,low?18:50,3,(u,v)=>{
   const [x,y,z]=glassPt(u,0);
   return [x*(1-.028*v),lerp(y,1015,v),lerp(z,-611+86*(x/257)**6,v)]
 });
 for(let s of sides){
   const p=(x,y,z)=>[s*x,y,z];
   loft(shell,'ApronCheek',paint,[[828,26,-606,-463,.45,268*s],[866,26,-617,-476,.34,270*s],
    [969,26,-628,-549,.40,273*s],[1011,31,-620,-526,.45,263*s],[1037,33,-605,-524,.45,249*s],[1057,27,-556,-518,.55,246*s]]);
   box(shell,'EndCap',flange,p(264,949,-482),[49,192,41],15,[-.574,0,0]);
   ball(shell,'MirrorFootSeal',flange,p(246,1030,-480),[33,37,16],[-.574,0,0]);
   line(shell,'PillarGasket',ink,[p(270,852,-421),p(277,927,-451),p(260,1000,-489),p(252,1063,-508)],9,12);
  }
  patch(body,'PaintReturn',paint,low?28:56,8,(u,v)=>{
   const [x,y,z]=glassPt(u,0);
   return [x*(1+.115*v),lerp(y,940,v),lerp(z,-689+49*(x/257)**4,v)]
 });
 line(body,'Weatherseal',ink,sample(42,u=>glassPt(u,0)),6.3,42);
 line(body,'ScreenToRoof',satin,sample(42,u=>glassPt(u,1)),6,42);
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  line(body,'ScreenRail',ink,sample(20,v=>glassPt((1+s)/2,v)),9,low?14:32);
  line(body,'Weatherstrip',glassTrim,sample(17,v=>glassPt(.5+s*.487,v)),3,17);
  const mount=group(body,'MirrorBracket',p(261,1089,-504),[.34,0,0]);
  ball(mount,'Base',ink,[0,0,0],[33,56,34]);
  box(mount,'BoltPlate',ink,[0,0,13],[48,93,23],10);
  for(let y of [-20,20])fix(mount,'BaseScrew',[0,y,25],[0,0,1],4.6,zinc);
  line(body,'MirrorArm',zinc,[p(268,1098,-495),p(294,1127,-501),p(320,1140,-547),p(339,1145,-546)],6.45,low?5:16);
  rod(body,'MirrorBoot',rubber,p(317,1136,-547),p(350,1152,-535),11,16);
  const mir=group(body,'MirrorUnit',p(354,1164,-501),[-.03,-s*.436,s*.232]);
  ball(mir,'MirrorHousing',ink,[0,0,-17],[64,43,31],null,30);
  const face=(u,v,scale=1)=>{let a=u*PI2;return [scale*v*58*spow(cos(a),.83),scale*v*37*spow(sin(a),.87),16+3*(1-v*v)]};
  patch(mir,'MirrorGlass',mirror,low?18:40,low?3:9,face);
  line(mir,'MirrorLip',ink,Array.from({length:30},(_,i)=>face(i/30,1)),3.55,low?22:48,true)
 }
 const top=group(body,'Roof');
 // A silver-black canopy with three radii at the front lip, spaced rivets, recessed underside.
 const canopy=(u,v)=>{
  let x=2*u-1,k=sin(v*PI/2),r=1-(1-v)**3;
  let [X,Y,Z]=glassPt(u,1);
  return [x*(232+19*r-8*k**4),Y+(1691.5-Y)*(1-(1-v)**7.7)-17*x*x*r-11*k**7,
      lerp(Z,521-48*x**8,v)+(-80)*r*(1-v)]
 };
 const uu=low?16:38,vv=low?16:33;
 patch(top,'RainRoof',roof,uu,vv,canopy);
 patch(top,'Headliner',charcoal,uu,vv,(u,v)=>{let [x,y,z]=canopy(u,v);return [x,y-14,z+7*(1-v)**6]});
 for(let k of [0,1]){
  patch(top,'DripEdge',flange,1,vv,(a,v)=>{let [x,y,z]=canopy(k,v);return [x,y-14*a,z+7*a*(1-v)**6]});
  line(top,'RoofRail',satin,sample(26,v=>canopy(k,v)),2.9,28);
  patch(top,'CapEdge',flange,uu,1,(u,a)=>{let [x,y,z]=canopy(u,k);return [x,y-14*a,z+7*a*(1-k)]})
 }
 for(let u of [.035,.255,.5,.745,.965]){
  fix(top,'GlazingRivet',canopy(u,.012),[0,.38,-.92],6,ink);
  if(!low)fix(top,'CapRivet',canopy(u,.074),[0,.65,-.76],6,zinc)
 }
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  rod(top,'BackStay',satin,p(90,983,405),p(90,1668,420),14.2);
  rod(top,'BackStaySeal',ink,p(90,1012,405),p(90,1053,406),21,18);
  box(top,'StayShoe',ink,p(90,1650,420),[49,26,86],8);
  box(top,'StayBoltBlock',ink,p(90,1457,415),[43,61,46],10);
  fix(top,'StayBolt',p(90,1457,440),[0,0,1],5)
 }
 box(top,'RoofBrace',satin,[0,1457,415],[206,51,44],15);
 // Two parallel cranks and the counter-rotating blade carrier form a pantograph.
 const wipeBase=group(body,'Washer',[-18,921,-737],[.59,0,0]);
 ball(wipeBase,'WiperBase',rubber,[0,0,18],[33,32,31]);
 const armAngle=.407,len=405,tip=[-sin(armAngle)*len,cos(armAngle)*len,-4];
 for(let [n,x] of [['WiperL',0],['WiperR',22]]){
  const arm=group(wipeBase,n,[x,0,0]);arm.userData={sweep:-.86,axis:[0,0,1]};
  rod(arm,'PivotBoss',zinc,[0,0,22],[0,0,-7],11,11);
  rod(arm,'Pantograph',ink,[0,0,0],tip,n==='WiperL'?7:4.7,n==='WiperL'?5:3.3);
  if(n==='WiperL'){
   box(arm,'DriveCap',flange,[-20,46,-2],[15,106,15],5,[0,0,armAngle]);
   const holder=group(arm,'BladePivot',tip);holder.userData={sweep:.86,axis:[0,0,1]};
   rod(holder,'BladeYoke',satin,[0,0,0],[24,0,0],8);
   for(let x of [0,22])fix(holder,'Pin',[x,0,-9],[0,0,-1],4,alloy);
   const bar=group(holder,'BladeSpine',[7,0,14]);
   for(let s of sides){
    line(bar,'BladeBridge',flange,[[0,0,-17],[0,s*40,-13],[0,s*100,-6],[0,s*123,-3]],4.5);
    rod(bar,'SpringBlade',ink,[0,0,0],[0,201*s,2],4.1,3)
   }
   box(bar,'WiperRubber',rubber,[0,0,6],[6,404,9],1.9)
  }
 }
 for(let y of [912,967])fix(body,'WasherScrew',[57,y,-709+(y-912)*.32],[0,0,-1],5.6,ink);
 rod(body,'SprayNozzle',satin,[75,948,-692],[75,958,-719],8,5);

 // Raised footwell, storage under the seat and integrated deck.
 const seat=group(body,'Saddle');
 loft(seat,'UnderseatShell',flange,[
  [188,161,72,268,.37],[233,177,76,310,.39],[287,176,67,352,.44],[373,166,90,381,.40],
  [498,170,34,397,.42],[579,180,-2,397,.46],[594,176,-4,391,.45]]);
 loft(seat,'SeatWelt',ink,[[593,173,-2,383,.5],[604,174,-1,387,.5],[611,169,3,390,.47]]);
 loft(seat,'SeatPad',foam,[
  [610,166,3,373,.48],[624,177,-8,378,.48],[659,181,-9,378,.51],
  [686,168,4,366,.55],[699,132,21,351,.58],[702,83,76,317,.68]],low?28:64);
 loft(seat,'BackrestSkin',paint,[
  [535,216,349,495,.31],[614,263,342,510,.25],[717,279,345,478,.21],[945,269,351,470,.19],
  [1015,256,356,456,.25],[1033,232,361,446,.24]]);
 loft(seat,'Backrest',flange,[
  [627,243,333,381,.27],[684,271,329,393,.27],[783,269,327,382,.22],[946,264,333,386,.25],
  [1001,256,339,390,.22],[1027,232,349,397,.23],[1033,218,364,398,.29]]);
 for(let i=0;i<3;i++)box(seat,'BackrestRib',ink,[0,740+64*i,331+i*1.6],[280,22,13],6);
 for(let s of sides){
  const p=(x,y,z)=>[x*s,y,z];
  const spine=[
   [165,168,244,270],[191,183,218,329],[230,192,195,370],[260,201,205,401],[313,206,238,451],
   [429,225,278,546],[540,247,314,620],[622,264,335,628],[683,265,345,516]];
  const cheek=(u,v)=>{
    const [h,x,z,b]=section(spine,v*(spine.length-1));return [s*(x+8*sin(PI*u)),h,lerp(z,b,u)]
  };
  patch(seat,'RearSpine',paint,5,low?10:24,cheek);
  patch(seat,'UnderSpine',paint,3,low?10:24,(u,v)=>{
    const [h,x,z,b]=section(spine,v*(spine.length-1));return [s*x*u,h,b]
  });
  patch(seat,'RearKickPanel',flange,6,low?9:24,(u,v)=>{
    let [x,y,z]=cheek(0,v);
    return [x-s*(lerp(55,-4,u)),y,z-17*sin(PI*u)+u*22]
  });
  line(seat,'SideGasket',ink,sample(15,v=>cheek(0,v)),4,24);
  const fin=group(seat,'AirIntake',p(247,506,362),[.475,0,-s*.2]);
  box(fin,'SideGrille',flange,[0,0,0],[16,167,108],7);
  for(let i=-2;i<=2;i++)box(fin,'Louvre',inset,[s*8,i*24,0],[5,11,76],2);
  if(!low){
   line(seat,'SeatEdge',ink,[p(145,622,5),p(176,621,80),p(181,622,181),p(174,616,339)],1.5);
   line(seat,'InnerMoulding',ink,[p(162,592,94),p(159,457,134),p(158,365,158),p(165,272,139)],1.9);
  }
 }
 const deck=group(body,'LoadDeck');
 loft(deck,'CarrierPanel',paint,[
 [556,212,473,844,.34],[574,266,449,891,.29],[611,281,402,935,.25],[678,281,393,947.5,.22],
 [696,270,397,943,.23],[701,259,401,935,.2]]);
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  for(let z of [718,883]){
   line(deck,'LashingEye',satin,[p(276,681,z),p(294,681,z),p(298,642,z),p(281,631,z)],4);
   fix(deck,'LashingBolt',p(280,632,z),[s,0,0],5)
  }
  box(deck,'SideGrip',ink,p(287,638,802),[21,37,151],9);
  rod(deck,'MountRail',zinc,p(181,710,469),p(181,710,935),11.5);
  for(let z of [531,864])box(deck,'MountClamp',ink,p(181,710,z),[44,26,26],5);
 }
 for(let z of [521,888])box(deck,'LoadSupport',power,[0,724,z],[472,20,40],4);
 // The stock red/amber lamp block and number holder are attached to the tilting deck.
 box(deck,'TailBlock',ink,[0,565,903],[456,82,77],16);
 box(deck,'TailBack',red,[0,573,941],[209,54,15],7);
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  box(deck,'TailSignal',s<0?left:right,p(163,567,943),[104,52,15],7);
  box(deck,'TailLens',tail,p(53,573,949),[96,45,9],4);
  box(deck,'StopLight',brake,p(57,571,954),[73,29,5],2);
  if(!low)for(let i=-4;i<=4;i++){
   box(deck,'TurnRib',yellow,p(163+10*i,567,951),[1.8,45,1.8]);
   box(deck,'StopRib',red,p(55+9*i,571,956.6),[1.2,37,1.2])
  }
 }
 const bracket=group(deck,'RearBracket',[0,457,944],[-.081,0,0]);
 for(const s of [-1,1])box(bracket,'BracketStay',ink,[s*61,59,-12],[16,58,14],2,[0,0,0]);
 box(bracket,'RegistrationHolder',ink,[0,0,0],[192,119,14],6);
 box(bracket,'LicenceLamp',zinc,[0,55,13],[79,11,15],4);
 window.fitPlate(K,bracket,'rear',[0,0,.0072]);
 // Standalone delivery trunk. Its hatch, latch and hinge retain individual mounting axes.
 const cargo=group(body,'DeliveryBox',[0,734,765]);
 cargo.userData={replaceable:true,accessory:'delivery',size:[.55,.6,.50]};
 loft(cargo,'TrunkShell',outer,[[0,229,-211,185,.25],[8,247,-229,208,.22],[37,265,-245,221,.24],
  [136,271,-247,227,.22],[450,275,-250,230,.20],[523,268,-246,227,.21],
  [576,256,-237,223,.24],[596,228,-209,193,.24],[600,178,-164,152,.29]],low?28:60);
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  box(cargo,'HingeBlock',satin,p(144,541,219),[69,28,20],5);
  rod(cargo,'HingePin',zinc,p(109,539,232),p(180,539,232),6);
  const strip=(u,v)=>{
   const y=56+119*v;
   return [s*(267+lerp(2,7,v)-10*(2*u-1)**6),y,lerp(-217,214,u)]
  };
  if(!low)for(let t of [0,.23]){
   line(cargo,'TrunkShoulder',outer,sample(18,u=>strip(u,t)),3.25,24);
  }
  box(cargo,'SideMarker',yellow,p(270,94,119),[9,20,80],4);
 }
 const hatch=group(cargo,'BoxDoor',[0,539,232]);
 hatch.userData={axis:[1,0,0],joint:'hatch',replaceable:true};
 box(hatch,'DoorSeal',ink,[0,-241,-14],[492,472,30],14);
 box(hatch,'DoorRim',outer,[0,-241,-8],[483,464,34],16);
 box(hatch,'InsetPanel',outer,[0,-239,4],[445,413,19],9);
 box(hatch,'LockPlate',ink,[0,-425,7],[120,50,16],7);
 const lock=group(hatch,'BoxLatch',[0,-412,14]);lock.userData={axis:[1,0,0],joint:'latch',replaceable:true};
 box(lock,'Handle',zinc,[0,-12,2],[102,28,10],4);
 rod(lock,'KeyCylinder',polished,[0,-15,4],[0,-15,12],9.5);
 box(lock,'Slot',ink,[0,-15,12.5],[11,2,1]);
 for(let s of sides){
  box(hatch,'Reflector',red,[s*150,-408,13],[99,20,5],2.3);
  fix(lock,'LockScrew',[s*40,-12,7],[0,0,1],3.5,polished)
 }
 // Vertical seams above the hinge and under the lid catch light from the studio.
 box(cargo,'BrakeBezel',ink,[0,562,221],[203,29,17],8);
 box(cargo,'HighStop',brake,[0,562,230],[184,20,10],4);
 // Upright rear module and swinging centre joint. No wheel is parented to the body shell.
 const trans=group(base,'Differential');
 rod(trans,'Beam',power,[-244,192.6,715],[244,192.6,715],35);
 rod(trans,'GearHub',alloy,[-150,193,715],[150,193,715],77,78,40);
 loft(trans,'ReductionCase',power,[[105,99,469,738,.72],[121,135,454,777,.55],[197,153,423,799,.41],[267,148,465,768,.43],[289,109,493,689,.38]]);
 box(trans,'CylinderHead',zinc,[0,242,539],[171,117,130],18);
 box(trans,'AirCleaner',ink,[0,350,614],[269,94,199],22);
 box(trans,'Intake',flange,[0,368,680],[267,90,159],20);
 for(let i=-2;i<3;i++)box(trans,'FilterFin',ink,[i*34,415,681],[9,9,133],2);
 for(let s of sides){
  const p=(x,y,z)=>[s*x,y,z];
  rod(trans,'Reducer',zinc,p(137,190,716),p(192,191,716),72,56);
  rod(trans,'TrailingBeam',power,p(73,160,351),p(114,142,609),20);
  rod(trans,'Damper',ink,p(80,152,476),p(122,360,537),15);
  if(!low){
   line(trans,'Coil',zinc,sample(99,t=>p(80+42*t+20*cos(PI2*9*t),167+178*t-6*sin(PI2*9*t),480+52*t+19*sin(PI2*9*t))),3.5,112);
   for(let j=0;j<6;j++)fix(trans,'Gearbolt',p(143,141+j*15,595),[s,0,0],5)
  }
  line(trans,'TransferGuard',zinc,[p(37,123,353),p(109,138,490),p(154,142,702)],8);
  line(trans,'BrakeLine',ink,[p(112,155,374),p(128,250,472),p(166,265,593),p(185,193,713)],4);
 }
 rod(base,'SwingJournal',zinc,[0,205,317],[0,205,464],55,49,36);
 rod(body,'PivotCollar',ink,[0,205,299],[0,205,359],67,68,36);
 for(let i=0;i<5;i++)ring(base,'Bellows',rubber,[0,205,365+12*i],52,7,[0,0,0]);
 rod(body,'DownTube',zinc,[0,197,132],[0,205,319],39,54);
 box(base,'Muffler',satin,[12,232,806],[252,87,91],23);
 rod(base,'MufflerTip',zinc,[109,210,828],[109,198,886],19,17);
 rod(base,'Outlet',inset,[109,198,886],[109,197.8,887],12);
 // Two continuous crowned mudguards joined by a low valance with horizontal vents.
 for(let s of sides){
  const arch=(u,v)=>{
   const a=lerp(-1.58,1.68,v),q=2*u-1;
   let x=245+q*84,h=248-21*q**4;
   return [x*s,193+h*cos(a)+26*(1-v),715+(229-19*q**4)*sin(a)-47*(1-v)**4]
  };
  patch(base,'RearGuard',paint,low?8:18,low?17:36,arch);
  for(let k of [0,1]){
   patch(base,'RolledGuard',paint,low?3:7,low?17:36,(u,v)=>{
    let [x,y,z]=arch(k,v),a=lerp(-1.58,1.68,v);
    return [x+4*s*(k?1:-1)*sin(u*PI),y-u*25*cos(a),z-u*18*sin(a)]
   });
   line(base,'GuardLip',paint,sample(22,v=>arch(k,v)),2.7,32);
  }
  box(base,'LowerAirInlet',ink,[s*174,303,460],[38,92,20],7,[.19,0,0]);
 }
 loft(base,'RearValance',paint,[[211,174,811,885,.32],[231,194,764,914,.37],[310,206,762,907,.41],[339,202,759,883,.38],[349,193,749,846,.39]]);
 for(let s of sides)for(let j of [0,1]){
  box(base,'HeatVent',ink,[s*79,294+21*j,909-j*6],[113,10,11],3,[.47,0,0]);
 }
 if(window.gyroDecals)window.gyroDecals(K,body,base);
 if(window.buildGyroCockpit)window.buildGyroCockpit(K,model,body,front);
 return model
};

