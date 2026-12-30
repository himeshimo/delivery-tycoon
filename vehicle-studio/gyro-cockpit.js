// TA03. Hand-built dash and controls, millimetres inside this factory.
// The fixed speedometer is mounted on the apron. Only the handle unit steers.
'use strict';
window.buildGyroCockpit=function(K,model,front,steered){
 const {T,low}=K,{PI,cos,sin,sqrt,abs,sign,pow,max,min}=Math,tau=PI*2,D=PI/180,mm=p=>p.map(v=>v*.001);
 const group=(p,n,v,r)=>K.group(p,n,mm(v),r),box=(p,n,m,v,s,r=0,e)=>K.box(p,n,m,mm(s),mm(v),e,r*.001);
 const rod=(p,n,m,a,b,r,d=r,k=24)=>K.rod(p,n,m,mm(a),mm(b),r*.001,d*.001,k);
 const disk=(p,n,m,x,y,z0,z1,r,d=r,k=64)=>rod(p,n,m,[x,y,z0],[x,y,z1],r,d,k);
 const ring=(p,n,m,x,y,z,r,t,k=64)=>K.ring(p,n,m,r*.001,t*.001,mm([x,y,z]),null,k);
 const sphere=(p,n,m,v,s)=>K.oval(p,n,m,mm(s),mm(v),null,16);
 const tube=(p,n,m,arr,r,k)=>K.tube(p,n,m,arr.map(mm),r*.001,k,8);
 const grid=(p,n,m,nx,ny,fn)=>K.grid(p,n,m,nx,ny,(u,v)=>mm(fn(u,v)));
 const plane=(p,n,m,v,w,h,e)=>K.mesh(p,n,new T.PlaneGeometry(w/1000,h/1000),m,mm(v),e);
 const mat=(n,c,k,r,extra)=>K.mat('GYR_'+n,c,k,r,{side:T.DoubleSide,...extra});
 const resin=mat('Textured_ABS_Dark',0x343438,.08,.63),trim=mat('InnerTrim',0x26262a,.03,.63),
 rubber=mat('HandleRubber',0x16161b,.02,.81),ebony=mat('PolishedEdge',0x141418,.08,.38),
 slot=mat('Recess',0x080809,0,.94),grey=mat('Toggle',0x34353a,.02,.5),
 silver=mat('BrushedAluminium',0xbdbdc0,.72,.31),steel=mat('Cylinder',0x787983,.78,.26),
 yellow=mat('SwitchYellow',0xffc820,.02,.42),amber=mat('SwitchAmber',0xd66a27,.03,.47),
 orange=mat('Needle',0xf12817,.05,.44,{emissive:0xf6220b,emissiveIntensity:.17}),
 glass=mat('InstrumentGlass',0xe6ebf1,.35,.105,{transparent:true,opacity:.096,depthWrite:false});
 const control=(parent,n,v,axis,range,action='rotation')=>{
  const o=group(parent,n,v);o.userData={control:true,axis,range,action};return o
 };
 const label=(n,w,h,fn,alpha=false,glow=false)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';fn(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.name='GYR_'+n;t.anisotropy=8;
  if(glow){
   const m=mat(n,0xfafafa,0,.8,{map:t,emissive:0xffdca2,emissiveMap:t,emissiveIntensity:0});m.userData={role:'cabin',strength:.7};(K.lights.cabin??=[]).push(m);return m
  }
  return new T.MeshBasicMaterial({map:t,name:t.name,toneMapped:false,alphaTest:alpha?.4:0,side:T.DoubleSide})
 };
 const scale=[202*D,69*D],gas=[121*D,59*D],speedPivot=[-3.45,-2.65],fuelPivot=[0,-43.4];
 const lamps=[['turn',0x31ed73,22.7,23.8,3.25],['beam',0x367eff,31.7,11.8,3.18],['speedWarn',0xff3929,33.6,-5.2,2.03],['fiWarn',0xff9327,29.6,-18.7,2.04]];
 const dash=group(front,'GyroCluster',[0,982,-564],[-.655,0,0]);
 // A rolled rubber weather seal around a flared instrument can. Open end faces +Z.
 const bezel=[[42.5,-33],[52,-14],[54.4,-7],[54.9,2],[54.5,6],[53.2,8.3],[51.2,9.6],[49.9,9.8],[47.3,9.7],[46.4,9],[45.6,7.2],[45.1,4.6],[44.7,-.35]];
 grid(dash,'WeatherBezel',resin,low?36:88,bezel.length-1,(u,v)=>{const [r,z]=bezel[Math.round(v*(bezel.length-1))];return [r*cos(u*tau),r*sin(u*tau),z]});
 disk(dash,'InstrumentCase',trim,0,0,-34,-10,47,53);
 ring(dash,'InstrumentSeal',trim,0,0,7.4,46.25,.8);
 ring(dash,'InstrumentLip',ebony,0,0,5.2,45.15,.75);
 disk(dash,'Glass',glass,0,0,5,5.6,45.25);
 const dialTex=label('Dial',low?512:1024,low?512:1024,(g,w,h)=>{
  g.translate(w/2,h/2);g.scale(w/90,-h/90);
  const ivory='#f3f1e9',ink='#1d1e22',red='#ec4b34';
  function mark(x,y,str,size,col=ink,compress=1){
   g.fillStyle=col;g.font='bold '+size+'px Arial';g.save();g.translate(x,y);g.scale(compress,-1);
   g.fillText(str,0,.09*size);g.restore()
  }
  function arc(p,r,a,b,c,l){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(...p,r,a,b);g.stroke()}
  function circle(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
  function segment(x1,y1,x2,y2,c,t){g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  g.fillStyle=ink;g.fillRect(-46,-46,92,92);
  circle(0,0,42,ivory);g.fillStyle=ink;g.beginPath();g.moveTo(...speedPivot);
  g.arc(...speedPivot,52,-.747,1.063);g.closePath();g.fill();circle(...speedPivot,30,ivory);
  circle(...fuelPivot,22.8,ink);arc(speedPivot,29.9,0,tau,ink,1.55);
  const [x,y]=speedPivot;
  for(let j=0;j<=12;j++){
   const a=scale[0]+j*(scale[1]-scale[0])/12,c=cos(a),s=sin(a),r=j%2?26.8:23.5;
   segment(x+c*r,y+s*r,x+c*30,y+s*30,ink,j%2?1.02:1.68);
   if(!(j%2))mark(x+c*35.8,y+s*35.8,j*5,7.1,ink,.72)
  }
  mark(-1,-15,'km/h',4.1,ink,.89);
  g.fillStyle=ink;g.fillRect(-13.75,5.6,24.9,7.4);g.fillRect(6.62,4.55,4.53,2);
  const [gx,gy]=fuelPivot;
  arc(fuelPivot,18.1,gas[1],gas[0],ivory,3.45);
  arc(fuelPivot,18.1,gas[0]-.23,gas[0],red,3.45);
  for(let j=0;j<3;j++){
   const a=gas[0]+j*(gas[1]-gas[0])/2,c=cos(a),s=sin(a);
   segment(gx+c*14.3,gy+s*14.3,gx+c*19.2,gy+s*19.2,j?ivory:red,1.55)
  }
  mark(-13.5,-31,'E',4.2,ivory);mark(13.5,-31,'F',4.2,ivory);
  g.fillStyle=ivory;g.fillRect(-2,-35.8,3.5,4);g.fillRect(-2.4,-35.95,4.2,.58);
  g.fillStyle=ink;g.fillRect(-1.6,-33.7,2.65,1.4);
  segment(1.4,-33.6,2.36,-34.7,ivory,.55);segment(2.36,-34.7,2.36,-32.5,ivory,.55);segment(2.36,-32.5,1.75,-31.95,ivory,.58);
  for(const [,c,x,y,r] of lamps)circle(x,y,r+.37,'#000');
  mark(26.5,18.34,'⇦⇨',4.25,ivory);mark(34.1,-10.35,'SPEED',2.32,ivory,.89);
  g.strokeStyle=ivory;g.lineWidth=.52;g.strokeRect(27.4,-25,4.7,2.88);
  segment(29.75,-21.35,29.75,-22.32,ivory,.48);segment(28.7,-21.6,30.76,-21.6,ivory,.45);
  segment(26.6,-22.55,26.6,-24.35,ivory,.55);segment(32.76,-22.7,32.76,-24.65,ivory,.55);
  arc([34.22,5.74],1.27,-PI/2,PI/2,ivory,.44);segment(34.22,4.46,34.22,7.02,ivory,.43);
  for(let j=0;j<3;j++)segment(31.46,4.82+j*.9,33.63,4.82+j*.9,ivory,.38);
  // Soft shadow cast by the recessed lip, including the masked mechanical counter.
  const fade=g.createRadialGradient(0,0,36,0,0,45);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#0008');
  g.fillStyle=fade;g.fillRect(-45,-45,90,90)
 },false,true);
 const face=new T.Shape();face.absarc(0,0,.045,0,tau,false);
 const windowCut=new T.Path();
 windowCut.moveTo(-.013, .0062);windowCut.lineTo(-.013,.01235);windowCut.lineTo(.01042,.01235);windowCut.lineTo(.01042,.0062);windowCut.closePath();face.holes.push(windowCut);
 const geo=new T.ShapeGeometry(face,low?18:48);
 const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/.09,.5+uv.getY(i)/.09);
 K.mesh(dash,'GyroDial',geo,dialTex);
 for(const [name,c,x,y,r] of lamps){
  const l=K.lamp(name,c,2.6);l.color.multiplyScalar(.081);
  disk(dash,'Lamp_'+name,l,x,y,-.1,.21,r,r,24);
  if(!low)ring(dash,'LampRim',ebony,x,y,.12,r,.18,24)
 }
 // One black or white strip per ten-number drum. The front window exposes a single digit.
 function tape(last){
  return label(last?'Tenths':'Odometer',128,2048,(g,w,h)=>{
   for(let i=0;i<10;i++){
    const start=(9-i)*h/10;
    const a=g.createLinearGradient(0,start,0,start+h/10);
    for(const [k,c] of [[0,last?'#8e8c87':'#111214'],[.5,last?'#f8f8f0':'#25262a'],[1,last?'#7c7c76':'#111214']])a.addColorStop(k,c);
    g.fillStyle=a;g.fillRect(0,start,w,h/10+1);
    g.fillStyle=last?'#17181a':'#f8f8f1';g.font='bold 165px Arial';g.fillText(i,w/2,start+h/20+7)
   }
  },false,true)
 }
 const miles=tape(false),sub=tape(true);
 for(let i=0;i<6;i++){
  const roller=control(dash,'Odo'+i,[8.46-3.9*i,9.275,-11.46],'X',[0,tau]);
  roller.userData.unitKm=10**(i-1);
  grid(roller,'Digit'+i,i?miles:sub,1,low?20:60,(u,v)=>[(u-.5)*3.835,10.9*sin((v-.05)*tau),10.9*cos((v-.05)*tau)])
 }
 // Pointers start along local +X. Applying the stored angle once puts the needle on the graduations.
 function needle(name,pivot,range,length,base,h){
  const parent=control(dash,name,[...pivot,h],'Z',range);
  const s=new T.Shape();s.moveTo(-base*.001,-.00108);s.lineTo(length*.001,-.00035);s.lineTo(length*.001,.00035);s.lineTo(-base*.001,.00108);s.closePath();
  const blade=new T.ExtrudeGeometry(s,{depth:.0009,bevelSize:.00009,bevelThickness:.00009,bevelSegments:1,bevelEnabled:!low});
  K.mesh(parent,name+'Pointer',blade,orange);disk(dash,name+'Axle',ebony,...pivot,.05,h-.03,2.4,2.4,24);
  disk(parent,name+'Cap',orange,0,0,.95,1.62,1.29,1.16,24)
 }
 disk(dash,'SpeedHub',trim,...speedPivot,.1,1.63,5.7,5.3,32);
 needle('SpeedNeedle',speedPivot,scale,29.2,7.6,2.23);
 needle('FuelNeedle',fuelPivot,gas,19,0,1.15);
 for(const [x,y] of [[-13.2,-3.75],[7.5,-3.75],[-9,-41],[9,-41]]){
  disk(dash,'DialRivet',steel,x,y,.04,.59,1.45,1.19,16);
  if(!low)box(dash,'RivetSlot',slot,[x,y,.605],[1.55,.32,.15])
 }
 // Horizontal shroud is a continuous loft. Flat label regions are projected
 // onto the same interpolant that creates the cap, including its end curves.
 const stem=group(steered,'HandleShroud',[0,-5,1]);
 const signed=(a,p)=>sign(a)*pow(abs(a),p),blend=(a,b,f)=>a+(b-a)*f;
 function section(rows,x){
  let i=0;while(i<rows.length-2&&rows[i+1][0]<x)i++;
  const a=rows[i],b=rows[i+1],t=min(1,max(0,(x-a[0])/(b[0]-a[0]))),r=[];
  for(let j=1;j<a.length;j++)r.push(blend(a[j],b[j],t));return r
 }
 // x, centre y, z, half-height, half-depth of injection-moulded casing
 const shroud=[[0,980,-376,36,45],[33,979,-375,36.2,44],[66,978,-373,36,43],[97,977,-369.6,35,41.7],[129,974,-365,34,40],[147,971,-361.7,34,39.5],[155,967,-359.9,36,39],[162,961,-358.3,39,38],[177,959,-354.3,38,36.5],[190,959,-350.1,35.5,34.8],[195,960,-348.7,30.8,32.5],[198,960,-348,24,29],[199,960,-347.7,14,16],[199.7,960,-347.7,.5,.5]];
 const pitch=.56;
 const bend=(x,a)=>{
  const [y,z,h,d]=section(shroud,abs(x));
  return [x,y+h*signed(sin(a),pitch),z+d*signed(cos(a),pitch)]
 };
 const faceDepth=(x,y)=>{
  const [yc,z,h,d]=section(shroud,abs(x));
  return z+d*pow(max(.0001,1-pow(abs(y-yc)/h,2/pitch)),pitch/2)
 };
 const half=shroud.length-1;
 grid(stem,'UpperHandleCover',resin,half*2,low?16:44,(u,v)=>bend(sign(u-.5)*shroud[Math.round(abs(u-.5)*half*2)][0],v*tau));
 for(const k of [-1,1]){
  tube(stem,'MouldSeam',ebony,Array.from({length:31},(_,i)=>bend((i-15)*13,k*PI/2)),.54,low?30:64)
 }
 const col=[[821,-416,68,60],[833,-414,77,62],[853,-410,80,65],[870,-406,81,66],[890,-399,81,68],[918,-389,82,69],[935,-381,87,63],[946,-377,102,59],[958,-376,116,44],[974,-375,85,36]];
 function column(y,t){
  const [z,w,d]=section(col,y);
  const x=w*signed(sin(t),.55),dent=cos(t)>0?max(0,1-pow(x/54,2)-pow((y-858)/14,2)):0;
  return [x,y,z+d*signed(cos(t),.55)-11*dent*dent]
 }
 grid(stem,'SteeringNacelle',resin,low?28:72,low?22:43,(u,v)=>column(821+v*153,u*tau));
 const boot=(y,mult,r,name)=>{
  const p=Array.from({length:32},(_,i)=>{const [x,Y,z]=column(y,i*tau/32);return mm([x*mult,Y,z])});
  K.tube(stem,name,trim,p,r*.001,low?32:68,7,true)
 };
 boot(844,1.009,1.85,'StemJoint');
 rod(stem,'LowerGaiter',trim,[0,812,-418],[0,840,-413],71,76,42);
 rod(front,'ColumnBootSeal',trim,[0,829,-414],[0,842,-414],83,77.5,44);
 const throat=group(stem,'SteeringBoot',[30,879,-331],[-.24,0,0]);
 disk(throat,'StemInset',slot,0,0,-18,1,9);ring(throat,'InsetRadius',trim,0,0,1,9,.9,28);
 disk(throat,'StemBolt',ebony,0,0,.7,1.8,5,4.4,16);
 // The washer reservoir neck remains on the apron, not on the rotating handlebar.
 const reservoir=group(front,'WasherReservoirCap',[54,896,-496],[-1.23,0,0]);
 disk(reservoir,'CapSeat',trim,0,0,-35,-1,28,21);disk(reservoir,'Cap',grey,0,0,-2,4,22,20,28);
 if(!low)for(let i=0;i<16;i++)box(reservoir,'Lug',trim,[21*cos(tau*i/16),21*sin(tau*i/16),.2],[2.5,3,4],.6,[0,0,tau*i/16]);
 const gripRubber=rubber.clone();gripRubber.name='GYR_Knurl';
 if(!low){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),a=ctx.createImageData(64,64);
  for(let i=0;i<64;i++)for(let j=0;j<64;j++){
   const u=cos(tau*(i+j)/64),v=cos(tau*(i-j)/64),k=(64*i+j)*4;
   a.data.set([128+(u+v)*41,128+(u-v)*41,238,255],k)
  }
  ctx.putImageData(a,0,0);const tex=new T.CanvasTexture(c);tex.name='KnurledHandle';tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(43,35);
  gripRubber.normalMap=tex;gripRubber.normalScale.set(.68,.68)
 }
 const leverPoints=[[0,0,0],[17,2,-4],[30,3,-3],[51,2,1.5],[94,0,9],[122,-3,14],[136,-5,19],[145,-6,23]];
 for(const s of [-1,1]){
  const h=group(stem,s>0?'ThrottleCollar':'HandlebarL',[195*s,962,-347],[0,-s*.278,-s*.044]);
  const grip=s>0?control(h,'ThrottleGrip',[0,0,0],'X',[0,1.19]):h;
  const axis=(x)=>[s*x,0,0];
  rod(grip,'GripCollar',trim,axis(-5),axis(6),19,18);
  rod(grip,'GripRoot',rubber,axis(5),axis(8),20.7,24,32);
  rod(grip,'InnerStop',rubber,axis(7.8),axis(11),24.1,24,32);
  rod(grip,'Taper',rubber,axis(10.9),axis(16.1),24,16.85,32);
  rod(grip,'HandGrip',gripRubber,axis(15.5),axis(125),16.86,16.61,44);
  if(!low)for(let j=0;j<4;j++){
   const a=j*PI/2;box(grip,'GripChannel',rubber,[s*70,16.35*sin(a),16.35*cos(a)],[111,2.7,1.25],.6,[-a,0,0])
  }
  rod(grip,'BarEnd',trim,axis(123),axis(132),17,18.24,34);
  rod(grip,'BarEndStop',rubber,axis(132),axis(135),18.26,19.1,34);
  rod(grip,'BarEndPlug',trim,axis(135),axis(136),19.1,16.62,34);
  // Each alloy lever turns around its own vertical pivot. Front brake on the right.
  const mount=[s*174,963,-394];
  box(stem,'LeverPerch',trim,[s*174,963,-389],[36,21,32],6);
  rod(stem,'PivotScrew',steel,[mount[0],948,mount[2]],[mount[0],978,mount[2]],4,4,10);
  const lever=control(stem,s>0?'FrontBrakeLever':'RearBrakeLever',mount,'Y',[0,-s*.23]);
  const line=new T.CatmullRomCurve3(leverPoints.map(([x,y,z])=>new T.Vector3(x*s,y,z)));
  grid(lever,'CastLever',silver,low?10:21,low?8:20,(u,v)=>{
   const pt=line.getPoint(u),a=v*tau;
   return [pt.x,pt.y+signed(cos(a),.64)*(4.8+max(0,.43-u)*4),pt.z+signed(sin(a),.64)*(5.8+max(0,.41-u)*9)]
  });
  sphere(lever,'LeverTip',silver,[145*s,-6,23],[8.7,7.4,8.55]);
 }
 const graphic=(n,rows,bg='#18191c',fg='#eee')=>label(n,480,156,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;
  const d=h/rows.length;
  rows.forEach((s,j)=>{g.font='bold '+d*.66+'px Arial,"Yu Gothic UI",sans-serif';g.fillText(s,w/2,d*(j+.5),w-4)})
 });
 const beamArt=label('BeamMark',192,320,(g,w,h)=>{
  g.fillStyle='#121315';g.fillRect(0,0,w,h);g.strokeStyle='#fcfcfd';g.lineWidth=6;
  for(let k=0;k<2;k++){
   const y=80+k*160;g.beginPath();g.moveTo(100,y-34);g.quadraticCurveTo(186,y,100,y+34);g.closePath();g.stroke();
   for(let j=0;j<4;j++){g.beginPath();g.moveTo(42,y-28+j*17+k*17);g.lineTo(86,y-28+j*17);g.stroke()}
  }
 });
 const washArt=label('WashMark',256,140,(g,w,h)=>{
  g.fillStyle='#49494d';g.fillRect(0,0,w,h);g.strokeStyle='#d2d3d5';g.lineWidth=6;
  g.beginPath();g.moveTo(56,55);g.quadraticCurveTo(128,27,200,55);g.lineTo(177,113);g.quadraticCurveTo(128,101,79,113);g.closePath();g.stroke();
  for(let s of [-1,1]){
   g.beginPath();g.moveTo(128,108);g.quadraticCurveTo(128,25,128+s*44,20);g.stroke()
  }
 });
 plane(reservoir,'CapSymbol',washArt,[0,0,4.6],24,14);
 const switchesL=group(stem,'SwitchPanelL',[-176,960,-319],[-.24,-.34,.056]);
 box(switchesL,'RockerLip',trim,[0,5,1],[28,38,13],3.5);
 box(switchesL,'BeamRecess',slot,[0,5,7.45],[21,33,3],1.2);
 const beam=control(switchesL,'BeamSwitch',[0,5,9],'X',[-.17,.17]);
 box(beam,'Toggle',ebony,[0,0,2],[18.2,28.8,6],2);
 plane(beam,'BeamSymbols',beamArt,[0,0,5.15],16.6,25.2);
 box(switchesL,'TurnLip',trim,[0,-21,2],[31,19,18],3.1);
 box(switchesL,'TurnRecess',amber,[0,-21,10.9],[27,14,3],1);
 plane(switchesL,'TurnArrows',graphic('ArrowPair',['◁　　　▷'],'#c9652b','#8d431f'),[0,-21,12.48],26.5,11.75);
 const turn=control(switchesL,'SignalSwitch',[0,-21,12],'X',[-.006,.006],'translation');
 box(turn,'AmberSlider',amber,[0,0,6.5],[9.6,10.7,14.5],2);
 const starter=group(stem,'SwitchPanelR',[176,960,-319],[-.24,.34,-.056]);
 box(starter,'BlankCover',trim,[0,5,1],[26.7,36,13],3.4);
 box(starter,'BlankInset',ebony,[0,5,7.55],[22.2,31.2,.85],.28);
 box(starter,'BlankFace',resin,[0,5,7.7],[20.4,29.2,1.8],.55);
 box(starter,'WiperLip',trim,[0,-21,2],[31,19,18],3.1);
 plane(starter,'WiperSymbols',graphic('WiperLegend',['OFF        ON'],'#1b1817','#fa6a36'),[0,-19.5,11.3],27,10.5);
 const wiper=control(starter,'WiperSwitch',[5,-22,11.5],'X',[0,-.010],'translation');
 box(wiper,'WiperToggle',ebony,[0,0,6.65],[9.6,10.7,14.5],2);
 if(!low)for(let j=-3;j<=3;j++){
  for(const [ctrl,c] of [[wiper,grey],[turn,amber]])box(ctrl,'ThumbGroove',c,[j*1.145,0,13.69],[.49,8.8,.96],.19)
 }
 for(const [h,n,txt] of [[switchesL,'HornButton','◁)'],[starter,'StarterButton','↻']]){
  box(h,'PushRecess',slot,[0,-33,-.5],[31,14,15],2.6);
  const btn=control(h,n,[0,-33,7],'Z',[0,-.005],'translation');
  box(btn,'PushCap',yellow,[0,0,3.75],[24,11.2,10],3);
  plane(btn,'ButtonMark',graphic(n,[txt],'#efb51a','#b67e16'),[0,0,8.86],18.5,7.41)
 }
 const wash=group(stem,'WasherHousing',[-171,973,-386],[-1.05,-.12,0]);
 box(wash,'WashCase',resin,[0,0,0],[30,36,29],4.7);
 plane(wash,'Spray',washArt,[0,-2,14.58],21.4,12.2);
 const button=control(wash,'WasherButton',[0,16,8],'Z',[0,-.004],'translation');
 box(button,'WasherPad',yellow,[0,0,1],[23,9,10],2.1);
 // Parking latch is on the left. Black key blade is presented edge-on to the rider.
 const latch=group(stem,'ParkingHousing',[-72,932,-325],[-.1,0,0]);
 box(latch,'LatchFairing',resin,[0,2,-22],[25,36,48],7);
 box(latch,'LatchChannel',slot,[0,1,-1],[18,37,16],3.3);
 const lever=control(latch,'ParkingLockLever',[0,0,0],'X',[0,-.97]);
 disk(latch,'LatchScrew',steel,0,0,1,10,4.6,4,12);
 tube(lever,'LatchArm',ebony,[[0,0,0],[0,2,23],[10,3,32],[24,3,33]],6,12);
 rod(latch,'PinnedLever',grey,[-11,0,1],[11,0,1],5.4);
 const paddle=group(lever,'ParkingHandle',[31,3,34],[-.77,0,0]);
 box(paddle,'ParkingGrip',trim,[0,0,0],[62,25,12],4.2);
 plane(paddle,'EmbossedLock',graphic('ParkingLegend',['PARKING LOCK'],'#303135','#19191b'),[0,0,6.14],54,10.6);
 const ignition=group(stem,'IgnitionSwitch',[46,914,-313],[-.28,.058,0]);
 disk(ignition,'BarrelSocket',slot,0,0,-38,0,20.7,20.9,44);
 ring(ignition,'SocketSurround',trim,0,0,0,20.25,1.89,42);
 disk(ignition,'IgnitionBezel',silver,0,0,-2,2.1,17.5,16.8,44);
 const keyLegend=label('KeyLegend',256,256,(g,w,h)=>{
  g.translate(128,128);g.fillStyle='#b0acaa';g.beginPath();g.arc(0,0,124,0,tau);g.fill();
  g.fillStyle='#242425';g.font='bold 20px Arial';for(const [d,x] of [[-.98,'LOCK'],[0,'OFF'],[.94,'ON']]){g.save();g.rotate(d);g.fillText(x,0,-92);g.restore()}
 },true);
 plane(ignition,'KeyLegend',keyLegend,[0,0,2.17],33.5,33.5);
 const key=control(ignition,'IgnitionKey',[0,0,2.36],'Z',[-1,1]);
 ring(key,'LockRing',trim,0,0,.33,9.1,.6,28);disk(key,'IgnitionRotor',steel,0,0,-.12,1,8.64,8.41,36);
 box(key,'Slot',slot,[0,0,1],[3.7,12.4,2.1],.5);
 box(key,'KeyBlade',silver,[0,0,3.4],[2.7,8,6],.7);
 box(key,'KeyHead',ebony,[0,0,17.15],[5.14,19.2,25.7],2.39);
 box(key,'KeyEnd',ebony,[0,0,29],[4.4,15.5,7.9],2.1);
 if(!low)for(let s of [-1,1])rod(key,'KeyHole',slot,[2.52*s,0,26],[2.64*s,0,26],2.71,2.56,20);
 const notice=(n,warn,lines)=>label(n,768,182,(g,w,h)=>{
  g.fillStyle=warn?'#eae5d9':'#17191c';g.fillRect(0,0,w,h);g.fillStyle=warn?'#dc6329':'#444346';g.fillRect(9,9,w-18,48);
  g.fillStyle=warn?'#181515':'#c1c1c0';g.font='bold 36px "Yu Gothic UI",sans-serif';
  g.fillText(warn?'▲  注　意':'始 動 ・ 操 作',w/2,34);g.font='bold 29px "Yu Gothic UI",sans-serif';
  for(let j=0;j<lines.length;j++)g.fillText(lines[j],w/2,83+j*37,w-30)
 });
 function patch(n,m,x,y,w,h){
  grid(stem,n,m,low?6:14,low?4:6,(u,v)=>{
   const a=x+w*(u-.5),b=y+h*(v-.5);return [a,b,faceDepth(a,b)+(low?1.13:.49)]
  })
 }
 patch('HandleWarning',notice('HandleWarning',true,['発進前にパーキングロックの解除を確認してください。','旋回時の車体の傾きと、荷物の固定を確認しましょう。','安全に配慮して運転してください。']),-92,980,68,16.45);
 patch('StartInstructions',notice('StartInstructions',false,['始動時はブレーキレバーを握り、','スロットルを戻してスタータを操作します。','使用方法は取扱説明書で確認してください。']),100,976,69,17.2);
 const lower=notice('StemWarning',true,['駐車時にはパーキングロックを使用。','水平で安全な場所を選んでください。','車両点検は取扱説明書を参照してください。']);
 grid(stem,'StemWarning',lower,low?8:22,6,(u,v)=>{
  const y=896+(v-.5)*15.5,[z,w,d]=section(col,y);
  const x=(u-.5)*62-9,a=Math.asin(signed(x/w,1/.55));
  return [x,y,z+d*pow(cos(a),.55)+.6]
 });
 box(stem,'EmblemFrame',trim,[0,973,-331],[24,20,2.5],1.2);
 box(stem,'EmblemInset',resin,[0,973,-329.96],[22.5,18.5,1],.44);
 if(window.pcxBadges){
  const badge=window.pcxBadges(K)(stem,'GyroHandle','wing',[0,973,-329.3],[0,0,0],16.95,.31);
  badge.traverse(o=>{if(o.isMesh)o.material=trim})
 }
 const namePlate=graphic('FramePlate',['GYRO CANOPY     TA03'],'#151419','#c6c6c2');
 // Frame plate follows the upper portion of the fixed column, below the moving yoke.
 const trimPanel=group(front,'FramePanel',[0,699,-311],[-.07,0,0]);
 box(trimPanel,'FrameShoulder',trim,[0,0,-4],[68,24,13],5);
 plane(trimPanel,'FramePlate',namePlate,[0,0,2.7],59,13);
 Object.assign(model.userData,{
  eye:[0,1.375,.198],look:[0,1.014,-1.184],fov:62,
  cockpit:{eye:[-.389,1.397,.244],look:[.015,.88,-.495],fov:35.4},
  detail:{eye:[0,1.329,-.048],look:[0,.983,-.564],fov:14.6},
  cluster:{mount:[0,.982,-.564],rangeKmh:[0,60],odometerDigits:6,incrementKm:.1}
 });
};

