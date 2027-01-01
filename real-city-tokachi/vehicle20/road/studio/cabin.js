'use strict';
// DURVAN. RHD instruments, front seats and cargo module. All sizes in metres.
// Coordinates are local to the body. The navigation display is an original diagram.
window.buildCabin=function(K,root,{emblem,slider=[]}={}){
 const {T,low,group,mat,box,mesh,grid,tube,rod,oval,ring}=K;
 const P=Math.PI,H=P/2,ss=[-1,1],zero=[0,0,0];
 const cabin=group(root,'Cabin'),seat=group(cabin,'FrontSeats');
 seat.userData.replaceable=true;
 const dark=mat('Dash.SoftTouch',0x343336,.04,.66),core=mat('ABS_Dark',0x212124,.03,.54),
 lip=mat('Satin polymer',0x161619,.05,.37),seal=mat('Gaskets',0x0b0b0e,.01,.72),
 steel=mat('Nickel',0xafaba7,.79,.25),satin=mat('Hairline sill',0x948e88,.57,.38),
 inlay=mat('Smoked chrome',0x534f4e,.55,.32),leather=mat('Nappa leather',0x29282b,.04,.52),
 shade=mat('Headliner textile',0x88827d,0,.92),visor=mat('Visor fabric',0x77716d,0,.92),
 fabric=mat('Seat charcoal',0x353437,0,.94),
 weave=mat('Seat herringbone',0x52514e,0,.98),carpet=mat('Floor textile',0x101013,.01,.98),
 pad=mat('Load floor rubber',0x353539,.05,.87),glass=mat('Inside mirror',0xbcb4ad,.8,.19),
 light=K.lamp('cabin',0xffc174,1.6),white=K.lamp('display',0xf9f4ee,.82),
 red=K.lamp('display',0xff482f,.8),indicator=K.lamp('display',0xffce8b,.45);
 const decal=(p,n,m,w,h,x,y,z,r)=>mesh(p,n,new T.PlaneGeometry(w,h),m,[x,y,z],r);
 // A rounded rectangular loft, layered from -Z to +Z. Each section is
 // [depth,width,height,radius,dx,dy]. Corners have continuous side normals.
 function hull(p,n,m,sections,pos,rot,S=low?2:4){
   const v=[],uv=[],idx=[],N=4*(S+1);
   for(let j=0;j<sections.length;j++){
    let [z,w,h,r,x=0,y=0]=sections[j];r=Math.min(r,Math.min(w,h)*.499);
    for(let i=0;i<N;i++){
     let k=Math.floor(i/(S+1)),a=H*(k+i%(S+1)/S);
     let u=(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a),b=(k<2?1:-1)*(h/2-r)+r*Math.sin(a);
     v.push(x+u,y+b,z);uv.push(.5+u/w,.5+b/h);
     if(j){const f=(j-1)*N+i,t=(j-1)*N+(i+1)%N;
      idx.push(f,t,t+N,f,t+N,f+N)}
    }
   }
   // Disconnected caps keep a flat face and crisp transition into the fillet.
   for(let j of [0,(sections.length-1)*N]){
     let o=v.length/3;
     v.push(...v.slice(3*j,3*(j+N)));uv.push(...uv.slice(2*j,2*(j+N)));
     for(let i=1;i<N-1;i++)if(j)idx.push(o,o+i,o+i+1);else idx.push(o,o+i+1,o+i)
   }
   // Unwrap the long side surfaces independently of the end faces. Use
   // actual section distances to avoid smearing grain across the side walls.
   if(m.map||m.normalMap||m===fabric||m===weave||m===dark||m===core||m===shade){
     let z0=sections[0][0],z1=sections.at(-1)[0];
     for(let j=0;j<sections.length;j++){
      let acc=0,a=[0],k=j*N;
      for(let i=0;i<N;i++){
       let m=3*(k+i),n=3*(k+(i+1)%N);
       acc+=Math.hypot(v[m]-v[n],v[m+1]-v[n+1]);a.push(acc)
      }
      for(let i=0;i<N;i++){
       uv[2*(k+i)]=a[i]/acc;uv[2*(k+i)+1]=(sections[j][0]-z0)/(z1-z0)
      }
     }
   }
   let g=new T.BufferGeometry;
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(p,n,g,m,pos,rot)
 }
 function trim(p,n,m,w,h,d,x,y,z,r=.006,b=.002,rot){
   b=Math.min(b,d*.44,r*.91);let z0=d*.5;
   let a=[[-z0,w,h,r],[z0-b,w,h,r]];
   if(!low&&b>.001)a.push([z0-b*.3,w-b*.6,h-b*.6,r-b*.3]);
   a.push([z0,w-2*b,h-2*b,r-b]);
   return hull(p,n,m,a,[x,y,z],rot,r>.029?(low?3:6):(low?1:3))
 }
 function texture(name,w,h,fn,luminous=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.name=name;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return luminous?new T.MeshBasicMaterial({name,map:t,toneMapped:false}):t
 }
 // A stitch belongs to the upholstery's own face, not a second draw surface.
 // Keep paint in the ordinary colour map so the same contact survives GLB,
 // Blender, rigid batching and changes in tessellation. No alpha or depth bias.
 const seams=new Map;
 function sewn(base,id,width,height,draw,tiles=1){
  if(seams.has(id))return seams.get(id);
  const m=base.clone(),scale=low?.5:1;
  m.name=base.name+' / '+id;
  m.userData.stitch=id;
  m.map=texture(id+' upholstery',width*scale,height*scale,(g,w,h)=>{
   g.fillStyle=base.color.getStyle();g.fillRect(0,0,w,h);
   if(base.map){
    g.globalCompositeOperation='multiply';
    for(let i=0;i<tiles;i++)g.drawImage(base.map.image,i*w/tiles,0,w/tiles,h);
    g.globalCompositeOperation='source-over'
   }
   draw(g,w,h)
  },false);
  m.color.set(0xffffff);
  if(m.normalMap&&tiles>1){
   m.normalMap=m.normalMap.clone();m.normalMap.repeat.x*=tiles;m.normalMap.needsUpdate=true
  }
  seams.set(id,m);return m
 }
 // Canvas units for both the torus and the two rounded caps are millimetres.
 function threadLine(g,pitch,width){
  g.lineCap='round';g.setLineDash([pitch*.50,pitch*.50]);
  for(let [ink,d] of [['#211f21',1.7],['#ab845b',1],['#d3ac80',.34]]){
   g.strokeStyle=ink;g.lineWidth=width*d;g.stroke()
  }
 }
 // hull() already isolates each cap from the rolled sides. Give ONLY the
 // selected cap the right-hand tile; its opposite face must not repeat the seam.
 function sewnCap(obj,id,front,w,h,r,inset,start,end,pixels){
  const {position,uv}=obj.geometry.attributes;
  const z=position.getZ(position.count-1);
  let N=1;while(position.getZ(position.count-N-1)===z)N++;
  // The cap at the opposite end separates the final N vertices from the loft.
  const cap=position.count-(front?2:1)*N;
  for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+ +(i>=cap&&i<cap+N))*.5);
  obj.material=sewn(obj.material,id,pixels*2,pixels,(g,W,H)=>{
   g.translate(W/2,0);g.scale(W/(w*2),H/h);
   for(let k of ss){
    g.save();g.translate(w/2,0);g.scale(k,1);g.beginPath();
    g.moveTo(w/2-inset,start);g.lineTo(w/2-inset,r);
    g.arcTo(w/2-inset,inset,w/2-r,inset,r-inset);g.lineTo(end,inset);
    threadLine(g,9,1.25);g.restore()
   }
  },2)
 }
 // The top of an oval is the singular pole of SphereGeometry's UVs. Project
 // the upper half in X/Z. Unwrap the underside into the outer annulus so it
 // cannot mirror, stretch or interrupt stitches near that pole, even in LOD.
 function sewnCushion(obj,k){
  const {position,uv}=obj.geometry.attributes,scale=.31;
  for(let i=0;i<position.count;i++){
   let a=uv.getX(i)*P*2,x=position.getX(i)/.057,z=position.getZ(i)/.213;
   if(position.getY(i)<0){
    const radius=1+.58*(1-Math.hypot(x,z));
    x=-radius*Math.cos(a);z=radius*Math.sin(a)
   }
   uv.setXY(i,.5+x*scale,.5-z*scale)
  }
  obj.material=sewn(fabric,'Cushion '+(k<0?'L':'R'),512,2048,(g,w,h)=>{
   g.translate(w/2,h/2);g.scale(-k*scale*w/57,scale*h/213);
   g.beginPath();g.moveTo(14,-174);g.quadraticCurveTo(6,-36,14,103);
   threadLine(g,277/32,1.24)
  })
 }
 // On the vertical bolster the factory seam axis sits midway around the
 // sphere's longitude. Invert latitude to space dashes in millimetres.
 const sideSeam=sewn(fabric,'Side bolster',1024,1024,(g,w,h)=>{
  for(let i=0;i<42;i++){
   const y=-173+(i+.5)*364/42,latitude=v=>Math.acos(v/229);
   const x=w*.75,dy=h*latitude(y)/P,dx=w/(2*P*65*Math.sin(latitude(y)));
   g.save();g.translate(x,dy);g.scale(dx,1);g.beginPath();
   g.moveTo(0,h*latitude(y-2.2)/P-dy);g.lineTo(0,h*latitude(y+2.2)/P-dy);
   threadLine(g,50,1.24);g.restore()
  }
 });
 // Brushed aluminium: custom deterministic brushed grain in the panel UVs.
 if(!low){
  satin.map=texture('Horizontal brush',256,256,(g,w,h)=>{
   for(let j=0;j<h;j++){
    let v=223+Math.round(14*Math.sin(j*453)+13*Math.cos(j*12)+4*Math.sin(j*.15));
    g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(0,j,w,1)
   }
  },false);
  weave.map=texture('Herringbone',512,512,(g,w,h)=>{
   g.fillStyle='#f0eeec';g.fillRect(0,0,w,h);g.strokeStyle='#b5b1a7';g.lineWidth=1.1;
   for(let x=-4;x<w;x+=8){g.beginPath();for(let y=-4;y<h;y+=4){g.moveTo(x,y);g.lineTo(x+4,y+2);g.lineTo(x+8,y)}g.stroke()}
  },false)
 }

 // Surface grain and local occlusion fields in model UVs. Maps are generated
 // once at build time, stored in GLB, and not dependent on the viewer.
 function surface(label,base,w,h,stops,edge,grain,painter){
   if(low)return base;
   const material=base.clone();material.name=label;material.color.multiplyScalar(1.22);
   material.map=texture(label+' finish',w,h,(g,w,h)=>{
    let fade=g.createLinearGradient(0,0,0,h);stops.forEach((v,i)=>fade.addColorStop(i/(stops.length-1),'rgb('+v+','+v+','+v+')'));
    g.fillStyle=fade;g.fillRect(0,0,w,h);
    if(edge){
      let mask=g.createLinearGradient(0,0,w,0);
      for(let [k,v] of [[0,edge],[.06,edge*.39],[.18,0],[.76,0],[.935,edge*.31],[1,edge]])mask.addColorStop(k,'rgba(0,0,0,'+v+')');
      g.fillStyle=mask;g.fillRect(0,0,w,h)
    }
    if(painter)painter(g,w,h);
    let p=g.getImageData(0,0,w,h),d=p.data,s=123184;
    for(let i=0;i<d.length;i+=4){
      s=Math.imul(1664525,s)+1013904223|0;
      let q=(((s>>16)&255)/255-.5)*grain;
      d[i]+=q;d[i+1]+=q;d[i+2]+=q
    }
    g.putImageData(p,0,0)
   },false);
   return material
 }
 const upper=surface('Dash pad',dark,512,128,[204,235,226,207,150],.28,36,(g,w,h)=>{
   // Side vents and the head unit cast broad contact shadows into the fascia.
   for(let x of [.066,.444,.758,.929]){
    g.save();g.scale(w,h);g.translate(x,.55);g.scale(x<.2||x>.9?.086:.183,.9);
    let f=g.createRadialGradient(0,0,.48,0,0,1);f.addColorStop(0,'rgba(0,0,0,.76)');f.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
   }
 });
 const lower=surface('Dash lower',core,192,128,[196,223,184,145,127],.36,32);
 const arm=surface('Dash door pocket',dark,256,96,[185,228,191,173],.35,27);
 const rimMat=surface('Leather rim',leather,512,96,[243,235,247,234,242],0,35);
 const hubMat=surface('Leather horn',leather,256,256,[220,244,232,214,189],.136,42);
 const upl=surface('Seat cover',fabric,256,256,[193,232,235,229,200],.146,48);
 const deck=surface('Rubber bay liner',pad,256,256,[93,169,205,216,158,84],.53,23,(g,w,h)=>{
   // Four press-in cargo loops and compression ribbing.
   for(let y=0;y<h;y+=3){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,y,w,1)}
   for(let x of [.16,.84])for(let y of [.234,.559]){
    let f=g.createRadialGradient(w*x,h*y,6,w*x,h*y,13);f.addColorStop(0,'rgba(0,0,0,.61)');f.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=f;g.fillRect(w*x-14,h*y-14,28,28)
   }
 });
 const lining=surface('Headliner fabric',shade,256,192,[155,201,232,204,156],.27,24);
 if(!low){
  // A finer normal field than the game profile, shared among touched surfaces.
  let a=texture('Leather grain normals',128,128,(g,w,h)=>{
   let p=g.createImageData(w,h),d=p.data,s=27131;
   for(let i=0;i<d.length;i+=4){
     s=Math.imul(1664525,s)+1013904223|0;
     d[i]=128+(((s>>>25)&127)-64);
     s=Math.imul(1664525,s)+1013904223|0;
     d[i+1]=128+(((s>>>25)&127)-64);d[i+2]=242;d[i+3]=255
   }
   g.putImageData(p,0,0)
  },false);
  a.wrapS=a.wrapT=T.RepeatWrapping;a.colorSpace=T.NoColorSpace;
  for(let [m,u,v,f] of [[rimMat,10,1.3,.33],[hubMat,2.6,2.6,.34],[upper,12,2,.234],[dark,4,3,.17],[lower,4,2,.21],[upl,7,7,.38],[lining,8,10,.29],[deck,9,9,.27]]){
    m.normalMap=a.clone();m.normalMap.repeat.set(u,v);m.normalMap.needsUpdate=true;
    m.normalScale.set(f,f)
  }
 }

 const dash=group(cabin,'Cockpit');
 // Floor and scuttle close the firewall below the lower windshield line.
 box(cabin,'Cab floor',carpet,[1.372,.066,1.39],[0,.598,-.574]);
 box(cabin,'Footwell',carpet,[1.344,.455,.104],[0,.836,-1.186]);
 box(dash,'IP support',seal,[1.318,.312,.226],[0,.963,-1.022]);
 trim(dash,'Passenger lower',core,.481,.226,.19,-.417,.868,-.986,.031,.012);
 trim(dash,'Driver lower',core,.46,.212,.2,.432,.877,-.994,.032,.012);
 trim(dash,'Glove seam',seal,.417,.172,.012,-.422,.828,-.891,.019);
 trim(dash,'Glovebox',lower,.41,.166,.017,-.422,.827,-.89,.016);
 trim(dash,'Glove recess',seal,.088,.06,.008,-.419,.861,-.878,.009);
 trim(dash,'Glove latch',lip,.079,.031,.015,-.419,.870,-.87,.006);
 box(dash,'Glove latch edge',inlay,[.071,.004,.009],[-.419,.853,-.869]);
 trim(dash,'Knee guard',lower,.437,.156,.025,.429,.871,-.888,.017,.007);
 trim(dash,'Ignition panel',seal,.104,.064,.01,.567,.883,-.872,.009);
 for(let i=-1;i<=1;i++)trim(dash,'Switch cap',lip,.027,.042,.01,.567+i*.03,.883,-.866,.003);
 trim(dash,'Dash padding',upper,1.326,.149,.333,0,1.117,-1.024,.046,.023);
 trim(dash,'Dash valance',seal,1.324,.082,.206,0,1.025,-.956,.022,.01);
 trim(dash,'Belt trim',satin,1.318,.076,.182,0,1.023,-.932,.022,.015);
 trim(dash,'Reveal',lip,1.265,.019,.048,0,.98,-.889,.009);
 for(let s of ss){
  // Recessed outboard vents with a bright, narrow border.
  const x=s*.577;
  trim(dash,'Vent well',core,.137,.097,.047,x,1.108,-.857,.016,.006);
  trim(dash,'Vent brightwork',steel,.122,.081,.025,x,1.108,-.827,.014,.004);
  trim(dash,'Vent lip',inlay,.113,.072,.018,x,1.108,-.823,.011,.003);
  trim(dash,'Vent cavity',seal,.104,.062,.01,x,1.108,-.818,.009,.002);
  for(let j=-1;j<=1;j++){box(dash,'Louvre',lip,[.1,.004,.018],[x,1.108+j*.016,-.81],[-.19,0,0]);if(!low)box(dash,'Divider',core,[.002,.054,.004],[x+j*.03,1.108,-.811])}
  trim(dash,'Tab',inlay,.036,.008,.021,x,1.108,-.8,.003);
  box(dash,'Tab highlight',steel,[.029,.002,.003],[x,1.109,-.789]);
  trim(dash,'Defogger',lip,.091,.047,.006,s*.551,1.192,-1.025,.008,.002,[-H,0,0]);
  if(!low)for(let j=-1;j<=1;j++)box(dash,'Vent ribs',dark,[.079,.003,.004],[s*.551,1.196,-1.025+j*.011]);
  box(dash,'IP accent',indicator,[.333,.003,.009],[s*.421,.971,-.862]);
  if(!low){
   const halo=texture('Warm fade',256,48,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'rgba(255,185,111,.44)');grad.addColorStop(.24,'rgba(255,174,94,.19)');grad.addColorStop(.75,'rgba(255,158,66,.04)');grad.addColorStop(1,'rgba(255,143,60,0)');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    let side=g.createLinearGradient(0,0,w,0);
    for(let [i,j] of [[0,0],[.071,1],[.929,1],[1,0]])side.addColorStop(i,'rgba(0,0,0,'+j+')');
    g.globalCompositeOperation='destination-in';g.fillStyle=side;g.fillRect(0,0,w,h)
   });halo.transparent=true;halo.depthWrite=false;
   decal(dash,'Ambient falloff',halo,.344,.041,s*.421,.95,-.858)
  }
  // Fire-wall mats and the two automatic transmission pedals.
  trim(cabin,'Cab mat',carpet,.477,.443,.009,s*.34,.636,-.88,.043,.002,[-H,0,0]);
 }
 for(let x of [.358,.477]){
  let w=x>.4?.044:.087;rod(cabin,'Pedal shaft',lip,[x,.81,-1.122],[x,.692,-1.015],.009);
  trim(cabin,'Pedal',seal,w,.068,.019,x,.688,-1.008,.006,.003,[-.48,0,0]);
  if(!low)for(let i=-2;i<=2;i++)box(cabin,'Pedal grip',core,[w*.91,.004,.006],[x,.693+i*.009,-.999-i*.0047],[-.48,0,0])
 }
 // Driver display, set behind a sculpted visor.
 const cluster=group(dash,'Cluster',[.348,1.073,-.817],[-.181,0,0]);
 hull(cluster,'Cowl',dark,[[-.179,.342,.173,.051,0,.013],[-.031,.367,.161,.058,0,.009],[.017,.358,.149,.055,0,.002],[.023,.348,.14,.049,0,.001]]);
 trim(cluster,'Binnacle',core,.334,.133,.022,0,0,.021,.038,.007);
 trim(cluster,'Outline',lip,.282,.106,.014,0,.001,.031,.029,.004);
 trim(cluster,'Cluster glass',seal,.27,.097,.012,0,.001,.035,.02,.004);
 decal(cluster,'DigitalCluster',K.dial,.232,.082,0,0,.0415);
 const hood=[];
 for(let i=0;i<=24;i++){let u=i/12-1;hood.push([.17*u,.013+.081*Math.pow(1-u**4,.62),.018+.037*(1-u*u)])}
 tube(cluster,'Hood rolled edge',core,hood,.008,low?16:48);
 // Navigation screen and adjustable mount.
 const nav=group(dash,'Navigation',[-.075,1.123,-.808],[-.151,.027,0]);
 trim(nav,'Head unit',lip,.304,.206,.071,0,0,-.035,.021,.009);
 trim(nav,'Display brightwork',inlay,.296,.198,.017,0,0,.002,.017,.003);
 trim(nav,'Display glass',seal,.287,.19,.012,0,0,.007,.016,.003);
 const map=texture('Illustrated route',768,452,(g,w,h)=>{
  g.fillStyle='#b3b5b4';g.fillRect(0,0,w,h);
  const poly=(arr,color,width)=>{
   g.beginPath();for(let [x,y]of arr)g.lineTo(x,y);
   if(width){g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.stroke()}else{g.fillStyle=color;g.fill()}
  };
  poly([[408,145],[673,-25],[787,110],[570,304]],'#97b29c');
  poly([[128,-25],[176,133],[163,222],[210,480]],'#90b3cd',16);
  for(let i=0;i<10;i++)poly([[40+i*68,-6],[202+i*71,211],[276+i*70,470]],'#e1dfd8',3);
  for(let i=0;i<9;i++)poly([[70,-12+i*82],[377,-146+i*85],[758,-317+i*73]],'#dfded8',3);
  for(let path of [[[350,470],[393,325],[386,235],[428,136],[716,-23]],[[124,-21],[301,229],[479,468]],[[80,394],[335,279],[520,357],[739,110]],[[167,0],[357,108],[584,319],[772,432]]]){
   poly(path,'#aaa9a5',11);poly(path,'#eee7da',8)
  }
  poly([[393,325],[386,235],[428,136],[636,20]],'#789aca',6);
  const pointer=[[392,272],[351,361],[392,349],[431,361],[392,272]];
  poly(pointer,'#f7f9fa',10);poly(pointer,'#285790');
  g.fillStyle='#25272a';g.fillRect(0,0,112,h);
  poly([[24,97],[56,70],[88,97],[78,97],[78,126],[62,126],[62,109],[50,109],[50,126],[34,126],[34,97]],'#f8f8f8');
  g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(51,219,17,0,P*2);g.stroke();
  poly([[61,231],[80,250]],'#fff',7);g.beginPath();g.arc(56,349,17,0,P*2);g.stroke();g.beginPath();g.arc(56,349,4,0,P*2);g.stroke();
  for(let i=0;i<4;i++){g.translate(56,349);g.rotate(H);poly([[0,17],[0,30]],'#fff',6);g.translate(-56,-349)}
 });
 decal(nav,'Navigation map',map,.255,.15,0,0,.0135);
 trim(nav,'Hazard switch',lip,.078,.047,.039,0,-.13,-.008,.009,.004);
 trim(nav,'Hazard button',core,.061,.034,.012,0,-.13,.012,.006);
 tube(nav,'Triangle',red,[[0,-.119,.019],[-.01,-.138,.019]],.0015,1);
 tube(nav,'Triangle',red,[[0,-.119,.019],[.01,-.138,.019]],.0015,1);
 box(nav,'Triangle',red,[.022,.003,.002],[0,-.138,.019]);
 const holder=group(dash,'Phone holder',[.132,1.211,-.823],[-.23,.1,0]);
 trim(holder,'Clip stem',lip,.029,.093,.041,0,-.067,-.028,.006);
 trim(holder,'Cradle',core,.058,.094,.027,0,0,0,.012,.005);
 trim(holder,'Grip pad',fabric,.049,.084,.007,0,0,.014,.009);
 for(let s of ss)trim(holder,'Adjustable jaw',lip,.013,.037,.042,s*.034,0,.005,.006);
 trim(holder,'Toe',lip,.034,.007,.018,0,-.046,.018,.003);

 // Control island. The lever, boot, switch plate and cubbies are individual
 // volumes, with open cup wells and a raised rolled lip.
 const consoleIP=group(dash,'Console',[0,.858,-.831],[-.125,0,0]);
 trim(consoleIP,'Lower plinth',lip,.362,.352,.21,-.022,-.039,-.059,.024,.009);
 trim(consoleIP,'Climate fascia',dark,.336,.313,.112,-.019,-.033,.003,.022,.011);
 trim(consoleIP,'Control bezel',lip,.211,.083,.028,-.067,.064,.064,.03,.004);
 const scales=texture('Air scales',768,256,(g,w,h)=>{
   g.fillStyle='#1d1c1e';g.fillRect(0,0,w,h);g.fillStyle='#efeeec';g.font='bold 24px Arial';g.textAlign='center';
   for(let i=0;i<3;i++){
    let x=128+256*i;
    for(let j=0;j<13;j++){
     let a=(.73+1.54*j/12)*P;
     g.strokeStyle=i?'#dbd6cc':j<6?'#7fc1fa':'#ef896e';g.lineWidth=i?4:7;
     g.beginPath();g.arc(x,134,109,a,a+(i?.04:.29));g.stroke()
    }
   }
   g.fillText('A/C',258,221);g.fillText('↺',514,221)
 });
 decal(consoleIP,'Climate panel',scales,.201,.067,-.067,.064,.0784);
 for(let i=0;i<3;i++){
   const p=group(consoleIP,'Climate dial',[-.134+i*.067,.064,.08],[0,0,[.49,-.31,.18][i]]);
   rod(p,'Dial',lip,[0,0,0],[0,0,.013],.025,.024,36);
   ring(p,'Dial rim',steel,.022,.002,[0,0,.014],zero,40);
   rod(p,'Knob',core,[0,0,.014],[0,0,.026],.02,.018,32);
   oval(p,'Cap',lip,[.017,.017,.004],[0,0,.026]);
   if(!low)for(let j=0;j<28;j++){
    let x=Math.cos(j*P/14)*.019,y=Math.sin(j*P/14)*.019;
    box(p,'Grip',core,[.002,.0016,.01],[x,y,.02],[0,0,j*P/14])
   }
   box(p,'Index',white,[.0028,.006,.002],[0,.016,.027]);
   if(!low)decal(p,'Scale',K.label(['°','✤','≋'][i],'#fff',null,1),.013,.013,0,0,.0305)
 }
 trim(consoleIP,'Gear binnacle',core,.109,.189,.074,.102,-.044,.082,.019,.01);
 trim(consoleIP,'Gear bezel',satin,.096,.164,.016,.102,-.043,.119,.013,.004);
 trim(consoleIP,'Selector gate',lip,.091,.159,.016,.102,-.043,.123,.012,.004);
 trim(consoleIP,'Selector slot',seal,.04,.151,.012,.091,-.043,.13,.009);
 const auto=texture('AT range',72,432,(g,w,h)=>{
   g.fillStyle='#18181b';g.fillRect(0,0,w,h);
   g.font='bold 49px Arial';g.textAlign='center';g.textBaseline='middle';
   for(let j=0;j<5;j++){g.fillStyle=j===0?'#ffdeb2':'#f5f6fa';g.fillText('PRNDB'[j],36,45+j*86)}
 });
 decal(consoleIP,'PRNDB',auto,.017,.1,.13,-.049,.132);
 tube(consoleIP,'Gear lever',lip,[[.091,-.038,.131],[.091,-.003,.171],[.091,.027,.18]],.013,5,14);
 hull(consoleIP,'Gear grip',leather,[[-.018,.038,.083,.017],[.006,.053,.093,.023],[.029,.052,.088,.021,0,.004],[.038,.039,.072,.018,0,.008]],[.091,.057,.178],[-.16,0,0]);
 oval(consoleIP,'Shift release',inlay,[.008,.025,.019],[.117,.071,.19]);
 trim(consoleIP,'Open tray',seal,.181,.107,.017,-.079,-.044,.059,.013);
 trim(consoleIP,'Tray back',lip,.156,.055,.01,-.079,-.036,.065,.008);

 // Two real wells with drilled openings, a 52 mm depth and rollover rims.
 const cavity=seal.clone();cavity.name='Well interior';cavity.side=T.DoubleSide;
 const cup=group(consoleIP,'Twin cup holder',[-.079,-.092,.153],[-H,0,0]);
 const insert=new T.Shape;
 insert.moveTo(-.099,-.047);insert.quadraticCurveTo(-.099,-.059,-.087,-.059);insert.lineTo(.087,-.059);insert.quadraticCurveTo(.099,-.059,.099,-.047);insert.lineTo(.099,.073);insert.lineTo(-.099,.073);insert.closePath();
 for(let s of ss){
   let x=.044*s,hole=new T.Path,n=low?12:36;
   for(let i=0;i<n;i++){
    let a=-i*2*P/n;
    hole[i?'lineTo':'moveTo'](x+.039*Math.cos(a),.039*Math.sin(a))
   }
   hole.closePath();insert.holes.push(hole);
   ring(cup,'Cup surround',dark,.04,.002,[x,0,.001],zero,40);
   mesh(cup,'Cup recess',new T.CylinderGeometry(.039,.035,.05,low?12:36,1,true),cavity,[x,0,-.024],[H,0,0]);
   rod(cup,'Tray liner',seal,[x,0,-.054],[x,0,-.049],.038,.038,low?12:36);
   for(let j=0;j<3;j++)box(cup,'Cup clip',lip,[.004,.014,.02],[x+.037*Math.cos(j*2*P/3),.037*Math.sin(j*2*P/3),-.014],[0,0,j*2*P/3])
 }
 mesh(cup,'Cup shelf',new T.ExtrudeGeometry(insert,{depth:.05,bevelEnabled:false,curveSegments:low?6:18}),core,[0,0,-.05]);
 trim(cup,'Shelf front',core,.195,.013,.054,0,-.054,-.026,.006,.003);
 trim(cup,'Pedestal',lip,.191,.191,.102,0,.039,-.104,.023,.008);

 // Column and switch stalks remain stationary as the rim turns.
 const steering=group(cabin,'Column',[.346,1.006,-.686],[-.315,0,0]);
 rod(steering,'Column shell',core,[0,0,-.183],[0,0,-.02],.072,.043,32);
 for(let s of ss){
  rod(steering,'Stalk',lip,[s*.044,.011,-.095],[s*.149,.052,-.08],.009,.013);
  let p=group(steering,'Combination switch',[s*.139,.048,-.08],[0,0,s*.33]);
  rod(p,'Detent',core,[-.028,0,0],[.028,0,0],.014);
  for(let x of [-.021,-.007,.023])rod(p,'Segment',seal,[x-.001,0,0],[x+.001,0,0],.0143);
  if(!low)decal(p,'Function',K.label(s>0?'↔':'≋','#eee',null,1.3),.014,.01,.006,0,.0145)
 }
 const wheel=group(steering,'SteeringWheel');
 const R=.174;
 const leatherRim=sewn(rimMat,'Inner rim',2048,256,(g,w,h)=>{
   // Same stitch line as v0.2 expressed on the torus in UV increments.
   const span=2*P*157.5,y=(1-Math.atan2(9.7,-16.5)/(2*P))*h;
   g.translate(0,y);g.scale(w/span,h/(2*P*19));g.beginPath();
   const pitch=span/146;g.moveTo(pitch*.25,0);g.lineTo(span,0);
   threadLine(g,pitch,1.03)
 });
 ring(wheel,'Rim',leatherRim,R,.019,zero,zero,low?64:112);
 for(let s of ss){
  const shape=[
   [.15,.065,.006],[.144,.036,.011],[.155,.009,.011],[.161,-.027,.009],[.153,-.055,.005]
  ].map(([x,y,z])=>[s*x,y,z-.009]);
  tube(wheel,'Thumb rests',leather,shape,.012,15);
  for(let j of [-1,1]){
   let a=Math.atan2(j*.77,s*.69);
   ring(wheel,'Segment joint',lip,.019,.00082,[R*Math.cos(a),R*Math.sin(a),0],[H,0,0],32).rotation.set(H,0,a,'ZXY')
  }
 }
 const keys=texture('Steering functions',576,224,(g,w,h)=>{
   g.fillStyle='#252427';g.fillRect(0,0,w,h);g.strokeStyle='#0f1011';g.lineWidth=6;
   g.beginPath();g.moveTo(146,0);g.lineTo(146,224);g.moveTo(0,110);g.lineTo(w,110);g.moveTo(422,0);g.lineTo(422,h);g.stroke();
   g.fillStyle='#f6f5f4';g.textAlign='center';g.textBaseline='middle';g.font='bold 34px Arial';
   for(let [a,x,y] of [['◀',65,55],['▶',65,169],['+',219,55],['−',219,169],['SET',363,55],['RES',363,169],['☎',505,55],['↻',505,169]])g.fillText(a,x,y)
 });
 for(let s of ss){
   const spokes=group(wheel,'Spoke',[s*.101,-.003,-.004],[0,0,-s*.051]);
   trim(spokes,'Switch surround',leather,.119,.074,.045,0,0,0,.021,.009);
   trim(spokes,'Bright surround',steel,.108,.058,.014,0,0,.023,.016,.004);
   trim(spokes,'Switch block',lip,.103,.053,.015,0,0,.026,.015,.004);
   if(!low){
    let seg=keys.clone();seg.map=keys.map.clone();seg.map.repeat.x=.5;seg.map.offset.x=s>0?.5:0;seg.map.needsUpdate=true;
    decal(spokes,'Multifunction keys',seg,.061,.038,s*.011,0,.034)
   }
   tube(wheel,'Lower spoke',leather,[[s*.066,-.027,-.007],[s*.048,-.075,-.003],[s*.031,-.121,-.003],[s*.022,-.159,-.003]],.014,10)
 }
 const arch=[[.079,-.027],[.058,-.076],[.039,-.122],[.03,-.143],[.018,-.148],[0,-.149]];
 const bottom=arch.concat(arch.slice(0,-1).reverse().map(([x,y])=>[-x,y]));
 tube(wheel,'Lower spoke surround',leather,bottom.map(([x,y])=>[x,y,.001]),.010,38);
 tube(wheel,'Lower spoke brightwork',steel,bottom.map(([x,y])=>[x,y,.01]),.0037,40);
 trim(wheel,'Spoke infill',core,.073,.066,.018,0,-.093,-.004,.016,.004);
 hull(wheel,'Hub',lip,[[-.067,.098,.099,.036],[-.012,.158,.143,.051],[.019,.167,.146,.049],[.034,.148,.134,.043]],[0,-.009,0]);
 hull(wheel,'Horn pad',hubMat,[[.014,.142,.151,.049],[.032,.154,.14,.041],[.044,.146,.13,.04],[.052,.13,.112,.036],[.055,.115,.094,.036]],[0,-.004,0]);
 if(emblem)emblem(wheel,[0,.004,.056],.073);
 else decal(wheel,'Name',K.label('DUR:VAN','#eee',null,6),.08,.014,0,.004,.056);
 if(!low)decal(wheel,'Airbag legend',K.label('SRS','#555255',null,3),.017,.005,0,-.034,.0556);

 // Front and sliding door trims, grab handles, restraint hardware.
 for(let s of ss){
   const a=group(cabin,'A pillar',[s*.584,1.456,-.829],[.671,0,0]);
   trim(a,'A pillar inner',shade,.074,.69,.074,0,0,0,.031,.021);
   tube(a,'Windshield seal',seal,[[-s*.04,-.35,-.021],[-s*.04,.352,-.021]],.009);
   tube(a,'Entry handle',visor,[[0,-.127,.036],[-s*.016,-.112,.083],[-s*.021,-.079,.092],[-s*.021,.081,.092],[-s*.016,.113,.083],[0,.123,.036]],.013,20);
   const d=group(cabin,'Front door',[s*.682,.956,-.599],[0,-s*H,0]);
   trim(d,'Card',core,.89,.443,.038,0,0,0,.023,.007);
   trim(d,'Sill',dark,.889,.092,.071,0,.197,.014,.017,.009);
   box(d,'Felt wiper',seal,[.878,.012,.024],[0,.245,.009]);
   trim(d,'Pull recess',seal,.201,.104,.017,-s*.158,.061,.023,.018,.005);
   trim(d,'Lever bezel',lip,.185,.088,.012,-s*.158,.061,.03,.014,.004);
   trim(d,'Pull pocket',seal,.137,.051,.009,-s*.156,.063,.037,.011,.004);
   trim(d,'Inside lever',steel,.114,.019,.021,-s*.152,.047,.046,.006,.003,[-.14,s*.045,0]);
   trim(d,'Lever stop',inlay,.015,.021,.019,-s*.212,.048,.044,.006,.002);
   trim(d,'Lock tab',lip,.038,.014,.012,-s*.208,.088,.039,.004,.002);
   box(d,'Lock index',inlay,[.006,.007,.005],[-s*.214,.088,.044]);
   trim(d,'Shoulder accent',satin,.457,.05,.021,s*.188,.071,.021,.009,.005);
   trim(d,'Armrest',arm,.692,.085,.118,s*.024,-.049,.075,.025,.011);
   trim(d,'Grip well',seal,.172,.065,.006,s*.082,-.004,.081,.013,.002,[-H,0,0]);
   trim(d,'Switchplate',lip,.154,.065,.006,-s*.13,-.004,.08,.011,.002,[-H,0,0]);
   for(let i=0;i<(s===1?4:1);i++){
    let x=-s*(.09+.05*(i>>1)),z=.066+.03*(i%2);
    trim(d,'Window rocker',core,.038,.025,.01,x,.002,z,.005,.002,[-H,0,0]);
    box(d,'Window line',inlay,[.009,.002,.012],[x,.007,z]);
   }
   trim(d,'Lower bin',lip,.551,.106,.072,.031,-.174,.043,.027,.008);
   trim(d,'Door storage',seal,.423,.037,.004,.072,-.121,.045,.012,.001,[-H,0,0]);
   trim(cabin,'B pillar',shade,.099,.539,.056,s*.616,1.449,-.097,.024,.01,[0,-s*H,0]);
   trim(cabin,'B lower',core,.101,.563,.058,s*.634,.906,-.097,.014,.009,[0,-s*H,0]);
   trim(cabin,'Belt guide',lip,.062,.048,.043,s*.606,1.526,-.1,.016,.006,[0,-s*H,0]);
   box(cabin,'Seat belt',core,[.006,.748,.046],[s*.59,1.151,-.099],[0,0,.043*s]);
   trim(cabin,'Latch',inlay,.042,.085,.017,s*.582,1.289,-.099,.007,.003,[0,-s*H,0]);
   const slide=group(slider[s<0?0:1]||cabin,'Load door',[s*.665,.946,.426],[0,-s*H,0]);
   trim(slide,'Side panel',arm,.937,.624,.037,0,0,0,.041,.009);
   trim(slide,'Recess frame',lip,.702,.359,.021,0,.015,.017,.043,.008);
   trim(slide,'Recess',core,.685,.338,.011,0,.017,.028,.032,.005);
   trim(slide,'Load pocket',dark,.679,.127,.039,0,-.069,.041,.015,.008);
   trim(slide,'Latch recess',lip,.049,.119,.03,-s*.392,.12,.026,.018,.006);
   trim(slide,'Latch pull',dark,.024,.096,.025,-s*.388,.12,.051,.009,.004);
   const rim=group(slide,'Sliding window surround',[0,.528,.042],[.083,0,0]);
   for(let i of ss){
    trim(rim,'Window rail',core,.928,.035,.042,0,.209*i,0,.012,.004);
    trim(rim,'Window edge',core,.082,.414,.042,.426*i,0,0,.012,.005)
   }
   const q=group(cabin,'Quarter panel',[s*.621,.997,1.208],[0,-s*H,0]);
   trim(q,'Rear liners',core,.629,.828,.049,0,0,0,.045,.012);
   trim(q,'Wheel arch',dark,.585,.283,.149,0,-.24,.043,.079,.02);
   trim(q,'Air return',seal,.314,.167,.026,-s*.048,.104,.026,.017,.006);
   for(let i=-3;i<=3;i++)box(q,'Slats',core,[.295,.008,.007],[-s*.048,.104+i*.019,.043]);
   for(let i of ss)box(q,'Slats',core,[.004,.14,.011],[-s*.048+i*.065,.104,.046]);
   trim(q,'Pillar trim',core,.146,.399,.042,-s*.244,.523,.01,.017,.006);
   trim(q,'Pillar trim',core,.196,.399,.042,s*.207,.523,.01,.017,.006);
   trim(q,'Upper rail',core,.594,.097,.041,0,.666,.013,.019,.006);
   tube(cabin,'Roof rail',visor,[[s*.601,1.694,-.506],[s*.575,1.655,-.497],[s*.573,1.655,-.37],[s*.601,1.694,-.36]],.013,13)
 }
 // Upper equipment.
 trim(cabin,'Headliner',lining,1.19,2.15,.048,0,1.777,.434,.023,.008,[H,0,0]);
 for(let s of ss){
   trim(cabin,'Header',shade,.07,.081,2.10,s*.592,1.725,.424,.025,.01);
   trim(cabin,'Sun visor',visor,.436,.174,.036,s*.352,1.729,-.591,.03,.008,[H-.103,0,0]);
   trim(cabin,'Visor mount',shade,.046,.026,.035,s*.188,1.715,-.645,.009,.004)
 }
 for(let z of [-.59,.566]){
   trim(cabin,'Dome mount',visor,.179,.127,.034,0,1.737,z,.021,.006,[H,0,0]);
   if(!low){
     let l=texture('Warm dome',96,96,(g,w,h)=>{
       let f=g.createRadialGradient(48,48,6,48,48,48);f.addColorStop(0,'rgba(255,199,132,.42)');f.addColorStop(.37,'rgba(245,169,84,.147)');f.addColorStop(1,'rgba(241,170,94,0)');
       g.fillStyle=f;g.fillRect(0,0,w,h)
     });l.transparent=true;l.depthWrite=false;
     decal(cabin,'Dome bounce',l,.49,.402,0,1.752,z,[H,0,0])
   }
   trim(cabin,'Dome bezel',inlay,.115,.089,.014,0,1.716,z,.013,.005,[H,0,0]);
   trim(cabin,'Dome light',light,.083,.055,.013,0,1.704,z,.011,.004,[H,0,0]);
   trim(cabin,'Lamp filament',indicator,.041,.039,.005,0,1.696,z,.008,.002,[H,0,0]);
 }
 trim(cabin,'Rain sensor',lip,.187,.056,.095,0,1.686,-.683,.019,.006,[.2,0,0]);
 rod(cabin,'Rearview stem',lip,[0,1.691,-.69],[0,1.606,-.69],.014);
 const mirror=group(cabin,'Mirror mount',[0,1.597,-.689],[.042,.163,0]);
 trim(mirror,'Mirror housing',lip,.221,.068,.038,0,0,0,.018,.007);
 trim(mirror,'Interior mirror',glass,.209,.058,.006,0,0,.019,.013,.002);
 trim(mirror,'Dip control',lip,.031,.013,.016,0,-.036,.006,.004);
 // Contoured seats. Side bolsters and contrasting inserts follow the rake.
 for(let s of ss){
   const base=group(seat,'Bucket',[s*.338,.793,-.321]);
   trim(base,'Plinth',core,.463,.18,.435,0,-.075,.017,.037,.018);
   hull(base,'Cushion',upl,[[-.258,.36,.074,.032,0,.016],[-.233,.442,.116,.05,0,.019],[-.168,.467,.121,.055,0,.017],[.103,.443,.114,.054,0,-.005],[.217,.392,.108,.048,0,.003]]);
   hull(base,'Seat centre',weave,[[-.251,.269,.026,.012,0,.039],[-.229,.293,.067,.024,0,.048],[-.162,.291,.062,.023,0,.053],[.082,.26,.054,.016,0,.026],[.155,.233,.05,.021,0,.03]]);
   for(let k of ss){
    const wing=oval(base,'Seat bolster',fabric,[.057,.043,.213],[k*.177,.048,-.029],[.064,0,0],20);
    sewnCushion(wing,k)
   }
   const back=group(base,'Backrest',[0,.285,.207],[.171,0,0]);
   const shell=hull(back,'Seat back',upl,[[-.087,.31,.406,.084,0,-.012],[-.061,.39,.476,.081],[-.023,.435,.497,.09],[.037,.427,.495,.085],[.065,.398,.474,.066],[.079,.354,.443,.057]]);
   sewnCap(shell,'Back panel',false,354,443,57,13,384,99,1024);
   trim(back,'Back insert',weave,.282,.411,.049,0,-.017,-.069,.045,.011,[0,P,0]);
   for(let k of ss){
    oval(back,'Side bolster',sideSeam,[.065,.229,.072],[k*.154,0,-.043],[0,0,-k*.045],22);
    rod(back,'Headrest post',steel,[k*.063,.237,0],[k*.063,.286,0],.007);
   }
   const hr=group(back,'Headrest',[0,.365,-.014],[-.116,0,0]);
   const padSurface=hull(hr,'Headrest pad',upl,[[-.087,.179,.162,.034],[-.071,.228,.209,.041],[-.042,.247,.224,.041],[.027,.243,.22,.046],[.051,.218,.202,.041],[.066,.189,.176,.032]]);
   sewnCap(padSurface,'Headrest',true,179,162,34,10,143,2,512);
   trim(base,'Seat belt buckle',lip,.041,.092,.064,-s*.265,.046,.085,.013,.004,[-.34,0,0]);
   trim(base,'Release',mat('Buckle.release',0xad2a16,0,.48),.031,.012,.044,-s*.265,.092,.074,.004,.002,[-.34,0,0])
 }
 // Rear deck and the upright pair of folded cargo cushions.
 const cargo=group(cabin,'Load bay');
 trim(cargo,'Load deck',core,1.369,.097,1.624,0,.579,.775,.018,.006);
 trim(cargo,'Load mat',deck,1.323,1.541,.014,0,.633,.799,.039,.005,[-H,0,0]);
 trim(cargo,'Tailgate liner',core,1.296,.571,.075,0,.937,1.551,.024,.008);
 trim(cargo,'Rear pull recess',lip,.201,.063,.03,0,1.114,1.502,.014,.005);
 for(let s of ss){
   trim(cargo,'Floor scuff plate',inlay,.064,.018,.961,.652*s,.628,.412,.004);
   if(!low){
    for(let k=0;k<4;k++)box(cargo,'Scuff ribs',core,[.005,.005,.934],[s*(.636+k*.011),.638,.41]);
    for(let z of [-.037,.871]){
      box(cargo,'Scuff tip',lip,[.063,.017,.029],[s*.652,.632,z]);
      rod(cargo,'Fixing',[steel,inlay][+(z<0)],[s*.651,.641,z],[s*.651,.644,z],.0045,.0045,10)
    }
    tube(cargo,'Cargo seal',seal,[[s*.622,.64,-.05],[s*.622,1.53,-.05],[s*.617,1.665,-.04],[s*.61,1.701,.05],[s*.61,1.701,.83],[s*.615,1.665,.882],[s*.62,1.513,.894],[s*.62,.64,.894]],.014,40);
    trim(cargo,'Receiver',inlay,.052,.089,.026,s*.638,1.024,-.056,.011,.004,[0,s*H,0]);
    for(let y of [.997,1.05])rod(cargo,'Stud',steel,[s*.646,y,-.057],[s*.656,y,-.057],.005);
    tube(cargo,'Jamb catch',steel,[[s*.65,1.016,-.047],[s*.649,1.016,-.016],[s*.649,1.033,-.016],[s*.65,1.033,-.047]],.004,8,8);
    trim(cargo,'Striker',inlay,.059,.093,.029,s*.606,1.054,.909,.008,.003,[0,s*H,0]);
    trim(cargo,'Striker eye',seal,.03,.048,.017,s*.62,1.057,.904,.006,.002,[0,s*H,0]);
   }
   for(let x of ss){
     const p=group(cargo,'Lashing eye',[.426*x,.641,.639+s*.25],[-H,0,0]);
     trim(p,'Tie rim',inlay,.092,.087,.006,0,0,0,.012,.002);
     trim(p,'Tie recess',seal,.079,.072,.006,0,0,.003,.009,.002);
     tube(p,'Tie down',steel,[[-.021,-.02,.008],[-.022,.016,.008],[0,.021,.008],[.022,.016,.008],[.021,-.02,.008]],.0037,12);
     rod(p,'Tie pivot',inlay,[-.03,-.018,.008],[.03,-.018,.008],.007)
   }
   const f=group(cargo,'Folded pad',[s*.286,.866,.122],[-.031,0,0]);
   trim(f,'Foot',core,.56,.124,.204,0,-.173,.018,.022,.01);
   trim(f,'Pad',upl,.55,.424,.104,0,.011,-.024,.046,.022);
   trim(f,'Back',fabric,.542,.342,.078,0,-.019,.073,.022,.009);
   trim(f,'Access cover',dark,.464,.287,.012,0,-.024,.112,.017,.004);
   for(let x of ss){
    trim(f,'Clip',core,.038,.093,.064,x*.239,.131,.076,.011,.005);
    trim(f,'Catch',inlay,.023,.044,.029,x*.239,.131,.103,.006,.002);
    oval(f,'Side pivot',inlay,[.004,.017,.017],[x*.276,-.092,-.024],zero,12)
   }
 }
 Object.assign(root.userData,{
  eye:[.341,1.382,-.157],look:[.316,1.203,-1.163],fov:71,
  interior:{eye:[.016,1.42,.481],look:[.031,1.216,-.965],fov:47},
  detail:{eye:[.317,1.251,-.199],look:[.32,1.059,-.72],fov:39},
  cargo:{eye:[-1.29,1.116,.38],look:[.107,1.021,.462],fov:77},
  cockpit:{eye:[-.617,1.336,-.185],look:[.177,1.179,-.741],fov:72}
 });
};
