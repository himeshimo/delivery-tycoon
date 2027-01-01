/* Vehicle Studio • dimensions in metres. Local front -Z, left entrance -X. */
window.TransitModels = window.TransitModels || {};
window.TransitModels.bus = function buildTokachiBus(low = false) {
  const T = THREE, PI = Math.PI;
  const root = new T.Group();
  root.name = 'BUS_KV290Q1';
  const wheelZ = [-3.18,2.82], radius = 0.49;
  function group(name, parent = root, x=0,y=0,z=0) {
    const g = new T.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
  }
  function mat(name,color,metalness=0,roughness=0.55,properties={}) {
    const m=new T.MeshStandardMaterial({color,metalness,roughness,...properties}); m.name=name; return m;
  }
  const paint=new T.MeshPhysicalMaterial({color:0xffc51c,metalness:.08,roughness:.32,clearcoat:.8,clearcoatRoughness:.21});paint.name='Enamel_Yellow';
  const band=mat('Enamel_Azure',0x228bc2,.14,.32);
  const ink=mat('Window_Gaskets',0x23282b,0,.5),rubber=mat('Tyres',0x202225,0,.92);
  const glass=new T.MeshPhysicalMaterial({color:0x37575c,metalness:.02,roughness:.095,clearcoat:1,ior:1.51,envMapIntensity:1.23,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});glass.name='Laminated_Glazing';
  const metal=mat('Brushed_Alloy',0xa9ada8,.65,.35), chrome=mat('Hub_Lip',0xc5c9c6,.77,.24);
  const partition=mat('Interior_Walls',0xcccac0,0,.75), lining=mat('Ceiling',0xe9e6dd,0,.9);
  const floor=mat('Flooring',0x6c7377,.04,.88), amber=mat('Safety_Rails',0xf69b38,.08,.42);
  const seat=mat('Moquette_Blue',0x234b9f,.025,.88), bolster=mat('Seat_Frame',0x202a35,0,.79);
  const seatPanel=mat('Seat_Back_Shell',0xbac4c6,0,.61),headrest=mat('Blue_Head_Cover',0x254daa,.025,.76);
  const yellow=mat('Step_Nosing',0xeec22e,0,.62),red=mat('Stop_Button',0xe03625,0,.44);
  const lamp=mat('Headlamps',0xe1ebe5,.18,.25,{emissive:0xffeed2}),tail=mat('Tail_Lamps',0xb83325,.13,.28,{emissive:0xd82616});
  const signal=mat('Indicator',0xf19831,.06,.35),light=mat('Cabin_Light',0xeae7dc,0,.33,{emissive:0xffe5b2});
  const bumper=mat('Bumper_Finish',0xa0a5a5,.48,.35), reveal=mat('Panel_Reveal',0x55513c,0,.68);
  const gasket=mat('Window_Frit',0x101a1e,.1,.30), bezel=mat('Optic_Reflector',0xc2ccd1,.83,.18);
  const lens=mat('Lamp_Lens',0xdef2f7,.05,.10,{transparent:true,opacity:.27,depthWrite:false});
  const acShell=mat('HVAC_Cover',0xedc32a,.1,.39);
  const shapes = new Map(), V=(x,y,z)=>new T.Vector3(x,y,z);
  const cube=new T.BoxGeometry(1,1,1), round=new T.CylinderGeometry(1,1,1,low?12:24), tube=new T.CylinderGeometry(1,1,1,low?5:8);
  // Merge fixed trim by material and moving assembly. Rigid animation pivots survive GLB export.
  function add(parent,material,geometry,position,quaternion,scale) {
    let byMat=shapes.get(parent); if(!byMat){byMat=new Map();shapes.set(parent,byMat);}
    let a=byMat.get(material); if(!a){a={pos:[],norm:[],uv:[],idx:[]};byMat.set(material,a);}
    const matrix=new T.Matrix4().compose(position,quaternion,scale), normal=new T.Matrix3().getNormalMatrix(matrix);
    const p=geometry.attributes.position,n=geometry.attributes.normal,u=geometry.attributes.uv, off=a.pos.length/3, v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(matrix);a.pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();a.norm.push(v.x,v.y,v.z);
      a.uv.push(u?u.getX(i):0,u?u.getY(i):0);
    }
    for(let i=0;i<(geometry.index?geometry.index.count:p.count);i++)a.idx.push(off+(geometry.index?geometry.index.getX(i):i));
  }
  const quat=(a=0,b=0,c=0)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c));
  function box(p,m,x,y,z,w,h,l,a=0,b=0,c=0){add(p,m,cube,V(x,y,z),quat(a,b,c),V(w,h,l));}
  function rod(p,m,start,end,r,g=tube){
    const d=V(...end).sub(V(...start)); const len=d.length();
    add(p,m,g,V(...start).add(V(...end)).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(r,len,r));
  }
  function diskX(p,m,x,y,z,r,w){add(p,m,round,V(x,y,z),quat(0,0,PI/2),V(r,w,r));}
  // Profiles are authored in metres. Smooth radii catch the environment along caps and lamp openings.
  function roundedProfile(w,h,r) {
    const s=new T.Shape(),x=w/2,y=h/2;
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
    s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
    s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath();return s;
  }
  function trim(p,m,x,y,z,w,h,l,r,rx=0,ry=0,rz=0) {
    const b=Math.min(.014,l*.18,r*.27), g=new T.ExtrudeGeometry(roundedProfile(w-2*b,h-2*b,r-b),
      {depth:l-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:low?1:2,curveSegments:low?2:5});
    g.translate(0,0,-(l-2*b)/2);add(p,m,g,V(x,y,z),quat(rx,ry,rz),V(1,1,1));
  }
  // Grey procedural microtextures keep the albedo of each replaceable material intact.
  function surfaceTexture(name,kind){
    const size=128,c=document.createElement('canvas');c.width=c.height=size;
    const ctx=c.getContext('2d'),img=ctx.createImageData(size,size);let seed=81465;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const noise=seed/4294967296,i=(y*size+x)*4;
      const value=kind==='cloth'?215+5*Math.sin(PI*x/2)+8*Math.sin(PI*(x+y)/4)+(noise-.5)*12:
        kind==='floor'?214+(noise>.94?-55:(noise-.5)*35):203+13*Math.sin(PI*y/2)+(noise-.5)*23;
      img.data[i]=img.data[i+1]=img.data[i+2]=value;img.data[i+3]=255;
    }
    ctx.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.name=name;t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  seat.map=surfaceTexture('Moquette_Twill','cloth');headrest.map=seat.map;
  floor.map=surfaceTexture('Linoleum_Fleck','floor');floor.map.repeat.set(3,7);
  rubber.map=surfaceTexture('Tyre_Grain','rubber');rubber.map.repeat.set(6,2);
  function textured(name,w,h,draw,options={}) {
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);
    const tex=new T.CanvasTexture(c);tex.name=name;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const m=mat(name,0xffffff,0,.68,{map:tex,...options});return m;
  }
  function face(p,m,x,y,z,w,h,angle){
    add(p,m,new T.PlaneGeometry(1,1),V(x,y,z),quat(0,angle,0),V(w,h,1));
  }
  function label(name,text,bg,fg,w=512,h=96) {
    return textured(name,w,h,(c,x,y)=>{
      c.fillStyle=bg;c.fillRect(0,0,x,y);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
      c.font='600 '+Math.floor(y*.70)+'px "Yu Gothic",sans-serif';c.fillText(text,x*.5,y*.52,x*.95);
    });
  }
  const structure=group('Coachwork'),interior=group('Passenger_Saloon'),front=group('Front_Mask'),rear=group('Rear_Mask');
  const anchors=group('Passenger_Attachments'), entrance=[-1.24,.35,.59],exit=[-1.24,.35,-4.84];
  group('Boarding_Middle',anchors,...entrance);group('Alighting_Front',anchors,...exit);
  // The waist panels have actual openings for both axles and doors.
  function skirt(a,b,side){
    const s=new T.Shape();const bottom=.265;
    s.moveTo(a,bottom);
    for(const z of wheelZ)if(z-.57>a&&z+.57<b){
      s.lineTo(z-.57,bottom);s.lineTo(z-.57,.51);
      s.absarc(z,.51,.57,PI,0,true);s.lineTo(z+.57,bottom);
    }
    s.lineTo(b,bottom);s.lineTo(b,1.28);s.lineTo(a,1.28);s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:.038,bevelEnabled:false,curveSegments:low?5:12});
    add(structure,paint,g,V(side<0?-1.20:1.242,0,0),quat(0,-PI/2),V(1,1,1));
    for(const z of wheelZ) if(z-.57>a&&z+.57<b){
      const arc=new T.TorusGeometry(.572,.018,5,low?12:28,PI);
      add(structure,ink,arc,V(side*1.246,.51,z),quat(0,-PI/2),V(1,1,1));
    }
    // Pinstripes across the unmoulded upper belt; blue lower skirt interrupted by wheels.
    for(const y of [1.19,1.12,1.05])box(structure,band,side*1.244,y,(a+b)/2,.009,.014,b-a);
    const cuts=[a,...wheelZ.filter(z=>z-.59>a&&z+.59<b).flatMap(z=>[z-.59,z+.59]),b];
    for(let i=0;i<cuts.length;i+=2)box(structure,band,side*1.244,.365,(cuts[i+1]+cuts[i])/2,.009,.185,cuts[i+1]-cuts[i]);
  }
  skirt(-5.49,5.49,1);
  [[-5.49,-5.40],[-4.37,.00],[1.18,5.49]].forEach(ab=>skirt(...ab,-1));
  box(structure,ink,0,.198,0,1.51,.128,9.81);
  // Rounded shoulder running along the roof; black pilling inset below roof rails.
  function roofCap(){
    const rings=[[-5.626,1.105,2.815],[-5.610,1.154,2.841],[-5.566,1.204,2.880],[-5.505,1.233,2.907],[-5.39,1.245,2.925],[5.39,1.245,2.925],[5.505,1.233,2.907],[5.566,1.204,2.880],[5.610,1.154,2.841],[5.626,1.105,2.815]];
    const p=[],idx=[];
    for(const [z,x,y] of rings)p.push(-x,2.65,z,-x,y-.10,z,-x+.035,y-.042,z,-x+.12,y,z,x-.12,y,z,x-.035,y-.042,z,x,y-.1,z,x,2.65,z);
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<7;j++){const k=8*i+j;idx.push(k,k+1,k+8,k+1,k+9,k+8);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
    const m=paint;m.side=T.DoubleSide;add(structure,m,g,V(0,0,0),quat(),V(1,1,1));
  }
  roofCap();
  box(interior,lining,0,2.73,0,2.37,.09,10.98);
  trim(structure,ink,0,2.977,-1.43,1.54,3.23,.107,.16,PI/2);
  trim(structure,acShell,0,3.047,-1.43,1.56,3.61,.176,.28,PI/2);
  trim(structure,acShell,0,3.13,-1.43,1.45,3.39,.108,.24,PI/2);
  for(const side of [-1,1])for(let i=0;i<(low?8:19);i++)
    box(structure,ink,side*.779,3.042,-2.79+i*(2.72/(low?7:18)),.009,.079,.035,side*.14);
  for(const z of [-4.11,3.83]){trim(structure,ink,0,2.96,z,.71,.74,.07,.11,PI/2);trim(structure,acShell,0,3.012,z,.67,.72,.07,.11,PI/2);}
  for(const side of [-1,1]){
    const ranges=side>0?[[-5.43,-3.92],[-3.87,-2.39],[-2.34,-.93],[-.88,.48],[.53,1.9],[1.95,3.55],[3.60,5.43]]:[[-4.36,-2.78],[-2.73,-1.47],[-1.42,-.02],[1.19,2.69],[2.74,4.12],[4.17,5.43]];
    for(const [a,b] of ranges){
      let mid=(a+b)/2,len=b-a;
      box(structure,ink,side*1.221,1.299,mid,.047,.068,len+.05);
      box(structure,ink,side*1.221,2.638,mid,.047,.085,len+.05);
      box(structure,ink,side*1.22,1.97,a,.052,1.36,.068);
      box(structure,ink,side*1.22,1.97,b,.052,1.36,.068);
      box(structure,glass,side*1.22,1.965,mid,.012,1.27,len-.058);
      box(structure,ink,side*1.23,2.28,mid,.025,.032,len-.048);
      box(structure,ink,side*1.23,2.47,mid,.025,.35,.03);
      box(interior,partition,side*1.19,1.18,mid,.043,.22,len);
      if(!low)box(interior,floor,side*1.175,1.323,mid,.057,.028,len);
    }
    box(structure,paint,side*1.219,2.73,0,.052,.11,11);
    box(structure,ink,side*1.232,2.665,0,.032,.024,10.98);
  }
  // Floor and raised rear deck: independent plinths under high-back seats.
  // Narrow the floor locally around the wheel volumes. A full-width slab here cuts through the visible tyres.
  function deck(y,h,zMin,zMax,axle){
    const skin=.58;
    for(const [a,b,w] of [[zMin,axle-skin,2.39],[axle-skin,axle+skin,1.53],[axle+skin,zMax,2.39]])
      box(interior,floor,0,y,(a+b)/2,w,h,b-a);
  }
  deck(.292,.10,-5.52,1.58,wheelZ[0]);
  box(interior,floor,0,.49,1.62,2.38,.34,.44);
  deck(.68,.43,1.835,5.445,wheelZ[1]);
  for(const [y,z] of [[.36,1.39],[.662,1.82],[.9,1.85]])box(interior,yellow,0,y,z,.62,.023,.055);
  for(const side of [-1,1])for(const z of wheelZ){
    box(interior,bolster,side*.793,.711,z,.045,.808,1.123);
    const shell=new T.Shape();
    shell.absarc(0,0,.565,0,PI,false);shell.absarc(0,0,.528,PI,0,true);shell.closePath();
    const arch=new T.ExtrudeGeometry(shell,{depth:.405,bevelEnabled:false,curveSegments:low?8:16});
    add(interior,bolster,arch,V(side<0?-1.209:.804,.49,z),quat(0,PI/2),V(1,1,1));
  }
  // Across the front the fascia wraps around the two corner pillars; adjacent profile rows also lean backwards.
  function coachPanel(p,m,w,y0,y1,sign,station,bow,rake=0){
    const vertices=[],indices=[],uv=[],count=low?8:16;
    for(let j=0;j<2;j++)for(let i=0;i<=count;i++){
      const u=i/count,x=(2*u-1)*w/2,y=j?y1:y0;
      vertices.push(x,y,sign*(station-bow*Math.pow(Math.abs(2*u-1),4)-rake*j));uv.push(u,j);
    }
    for(let i=0;i<count;i++){
      const a=i,b=i+1,c=i+count+1,d=c+1;
      if(sign<0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    add(p,m,g,V(0,0,0),quat(),V(1,1,1));
  }
  for(const [p,sign] of [[front,-1],[rear,1]]){
    trim(p,paint,0,.792,sign*5.475,2.416,1.055,.253,.115);
    coachPanel(p,paint,2.40,.46,1.278,sign,5.618,.102,.004);
    trim(p,bumper,0,.41,sign*5.538,2.40,.242,.20,.077);
    for(const y of [1.13,1.08])coachPanel(p,band,2.38,y,y+.016,sign,5.62,.100,.004);
    for(const side of [-1,1]){
      trim(p,paint,side*1.175,1.968,sign*5.49,.12,1.53,.17,.055);
      trim(p,gasket,side*1.127,1.934,sign*5.537,.062,1.47,.08,.027);
    }
  }
  coachPanel(front,glass,2.254,1.258,2.54,-1,5.602,.083,.055);
  box(front,gasket,0,1.902,-5.58,.025,1.28,.019,-.043);
  coachPanel(front,gasket,2.34,1.21,1.282,-1,5.608,.086,.004);
  trim(front,paint,0,2.677,-5.475,2.344,.358,.247,.123);
  trim(front,gasket,0,2.673,-5.561,2.266,.302,.112,.092);
  box(rear,glass,0,2.01,5.55,2.185,1.14,.019);
  box(rear,ink,0,1.448,5.55,2.29,.08,.052);
  box(rear,paint,0,2.68,5.52,2.32,.28,.14);
  for(const side of [-1,1]){
    const x=side*.91;
    trim(front,gasket,x,.719,-5.602,.427,.293,.067,.058,0,0,side*.075);
    trim(front,bezel,x,.739,-5.639,.320,.160,.027,.049,0,0,side*.095);
    const optic=new T.SphereGeometry(1,low?12:22,low?6:10);
    add(front,lamp,optic,V(side*.891,.743,-5.651),quat(),V(.093,.056,.023));
    trim(front,lens,x,.746,-5.665,.325,.157,.035,.048,0,0,side*.095);
    trim(front,signal,side*1.076,.754,-5.632,.08,.105,.026,.019);
    trim(front,gasket,side*.932,.414,-5.637,.234,.089,.023,.024);
    trim(front,lamp,side*.918,.414,-5.655,.129,.055,.019,.017);
    box(front,signal,side*1.022,.414,-5.652,.040,.048,.018);
    rod(front,ink,[side*.69,1.27,-5.646],[side*.13,1.77,-5.631],.017);
    rod(front,ink,[side*.7,1.27,-5.63],[side*.17,1.77,-5.613],.009);
    rod(front,ink,[side*.124,1.48,-5.63],[side*.124,2.13,-5.613],.017);
    rod(front,ink,[side*1.10,2.58,-5.45],[side*1.43,2.4,-5.61],.023);
    rod(front,ink,[side*1.43,2.4,-5.61],[side*1.46,2.13,-5.68],.023);
    trim(front,gasket,side*1.46,2.08,-5.70,.152,.307,.086,.051);
    trim(front,chrome,side*1.46,2.08,-5.655,.12,.263,.015,.036);
    if(side<0)trim(front,ink,-1.42,2.328,-5.666,.145,.10,.069,.031,0,-.26);
    for(const [y,m] of [[.82,tail],[.72,signal],[.62,lamp]])box(rear,m,side*1.02,y,5.628,.265,.071,.025);
    for(const z of [-2.42,2.03,4.83])box(structure,signal,side*1.25,.62,z,.018,.04,.102);
  }
  for(const side of [-1,1]){
    // Separate lower service panels, yellow marker lights and cooling vents behind the rear axle.
    for(const z of [-1.96,-.64,2.0,3.91,5.05]){
      if(side<0&&z===-.64)continue;
      box(structure,reveal,side*1.246,.829,z,.004,.58,.009);
      box(structure,ink,side*1.249,1.002,z+.094,.005,.026,.072);
    }
    for(let i=0;i<(low?4:8);i++)box(structure,reveal,side*1.248,.73+i*(low?.061:.03),4.48,.007,.012,.71);
  }
  for(let j=0;j<(low?5:12);j++)box(rear,ink,0,.78+j*.033,5.615,1.39,.013,.019);
  const plate=textured('Commercial_Plate_Demo',256,128,(c,w,h)=>{
    c.fillStyle='#224839';c.fillRect(0,0,w,h);c.strokeStyle='#bdd1b8';c.lineWidth=3;c.strokeRect(4,4,w-8,h-8);
    c.fillStyle='#edf2df';c.textAlign='center';c.font='600 27px sans-serif';c.fillText('帯 広　試 作',128,37);
    c.font='bold 64px monospace';c.fillText('04-01',130,104);
    for(const x of [19,237]){c.beginPath();c.arc(x,16,5,0,2*PI);c.fill();}
  });
  face(front,plate,0,.483,-5.645,.43,.219,PI);face(rear,plate,-.36,.51,5.644,.43,.219,0);
  const operator=textured('Operator_Bilingual',768,168,(c,w,h)=>{
    c.clearRect(0,0,w,h);c.textBaseline='middle';c.textAlign='center';c.fillStyle='#17272b';
    c.font='600 103px "Yu Gothic",sans-serif';c.fillText('十勝バス',w/2,60,w*.9);
    c.fillStyle='#146785';c.font='bold 41px sans-serif';c.fillText('T O K A C H I   B U S',w/2,141,w*.94);
  },{transparent:true,alphaTest:.40,depthWrite:false});
  face(front,operator,0,.916,-5.626,1.10,.245,PI);
  for(const side of [-1,1])face(structure,operator,side*1.253,.806,-1.41,2.00,.438,side*PI/2);
  function display(labelName,x,y,z,w,h,angle,caption,type='outside'){
    const mount=group(labelName,root,x,y,z);mount.rotation.y=angle;
    box(mount,ink,0,0,-.01,w+.07,h+.04,.032);
    const maps=caption.map((txt,i)=>textured(labelName+'_Page_'+i,512,96,(ctx,W,H)=>{
      ctx.fillStyle=type==='inside'?'#172932':'#100f0e';ctx.fillRect(0,0,W,H);
      ctx.fillStyle=type==='inside'?'#9cffff':'#ffc465';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 74px "Yu Gothic",sans-serif';ctx.fillText(txt,W/2,H*.51,W*.95);
      if(type==='outside'){ctx.fillStyle='rgba(5,3,2,.3)';for(let j=0;j<H;j+=4)ctx.fillRect(0,j,W,1);for(let j=0;j<W;j+=4)ctx.fillRect(j,0,1,H);}
    }).map);
    const m=mat(labelName+'_Face',0xffffff,0,.76,{map:maps[0],emissive:0xffffff,emissiveMap:maps[0],emissiveIntensity:.45});
    face(mount,m,0,0,.014,w,h,0);return {m,maps};
  }
  const displays=[
    display('Front_Destination',0,2.67,-5.617,1.85,.242,PI,['60　広 尾','60　帯広駅']),
    display('Side_Destination',-1.248,2.36,1.91,1.31,.25,-PI/2,['60　広尾営業所','60　帯広駅前']),
    display('Rear_Destination',0,2.47,5.575,.84,.20,0,['60　広尾','60　帯広駅']),
    display('Cabin_Information',.03,2.38,-4.10,.87,.184,0,['次は　中札内','次は　帯広駅'],'inside')
  ];
  // Doors are modelled as full glazed leaves; no hidden side wall closes the openings.
  const frontDoors=[], midDoor=group('Door_Middle_Slide',root,-1.221,0,.59);
  function leaf(g,z,length,sill){
    box(g,sill?gasket:paint,0,.51,z,.059,.45,length);
    box(g,glass,0,1.61,z,.018,1.76,length-.07);
    for(const k of [-1,1])box(g,ink,0,1.51,z+k*(length/2-.019),.064,2.27,.038);
    box(g,ink,0,2.619,z,.062,.083,length);
    box(g,ink,0,1.05,z,.06,.045,length);
    box(g,ink,0,.351,z,.066,.068,length);
    if(sill)box(g,amber,.054,1.34,z,.022,.44,.027);
    else for(const y of [1.19,1.12,1.05])box(g,band,-.032,y,z,.008,.014,length-.06);
  }
  for(const [index,z] of [-5.40,-4.37].entries()){
    const pivot=group('Door_Front_'+(index?'Aft':'Fore'),root,-1.22,0,z);
    leaf(pivot,index?-.254:.254,.508,true);frontDoors.push(pivot);
  }
  leaf(midDoor,0,1.157,false);
  box(interior,yellow,-1.16,.355,-4.88,.14,.016,1.05);box(interior,yellow,-1.16,.355,.59,.14,.016,1.18);
  const wheelParts=[];
  const tyreSection=[[.316,-.15],[.38,-.175],[.446,-.167],[.477,-.14],[radius,-.107],[radius,.107],[.477,.14],[.446,.167],[.38,.175],[.316,.15]].map(([r,y])=>new T.Vector2(r,y));
  const tyreGeometry=new T.LatheGeometry(tyreSection,low?20:40);
  for(const side of [-1,1])for(const [axle,z] of wheelZ.entries()){
    const mount=group('Axle_'+(axle?'Rear':'Steer')+'_'+(side<0?'L':'R'),root,side*1.008,radius,z);
    const spin=group('Wheel_'+(axle?'R':'F')+(side<0?'L':'R'),mount);
    add(spin,rubber,tyreGeometry,V(0,0,0),quat(0,0,PI/2),V(1,1,1));
    diskX(spin,ink,side*.176,0,0,.393,.014);diskX(spin,metal,side*.19,0,0,.318,.028);
    diskX(spin,chrome,side*.212,0,0,axle?.181:.209,.036);diskX(spin,metal,side*(axle?.258:.238),0,0,axle?.12:.103,axle?.09:.028);
    for(let j=0;j<(low?6:8);j++){
      const a=j*2*PI/(low?6:8);
      diskX(spin,ink,side*.213,.255*Math.sin(a),.255*Math.cos(a),.038,.012);
      if(!low)diskX(spin,chrome,side*.235,.146*Math.sin(a),.146*Math.cos(a),.018,.026);
    }
    wheelParts.push({mount,spin,axle});
  }
  const seats=[];
  const cushionProfile=new T.Shape();
  cushionProfile.moveTo(-.40,-.48);
  cushionProfile.quadraticCurveTo(-.49,-.48,-.49,-.34);
  cushionProfile.lineTo(-.48,.32);
  cushionProfile.quadraticCurveTo(-.47,.47,-.34,.47);
  cushionProfile.quadraticCurveTo(0,.51,.34,.47);
  cushionProfile.quadraticCurveTo(.47,.47,.48,.32);
  cushionProfile.lineTo(.49,-.34);
  cushionProfile.quadraticCurveTo(.49,-.48,.40,-.48);
  cushionProfile.closePath();
  const cushion=new T.ExtrudeGeometry(cushionProfile,{depth:.83,bevelEnabled:true,bevelThickness:.085,bevelSize:.018,bevelSegments:low?1:2,curveSegments:low?2:4});
  cushion.translate(0,0,-.415);
  function pad(m,x,y,z,w,h,l,a=0){add(interior,m,cushion,V(x,y,z),quat(a),V(w,h,l));}
  function chair(x,z,base,driver=false){
    const y=base+.43, w=driver?.48:.39;
    box(interior,ink,x,base+.21,z,.105,.41,.13);
    box(interior,bolster,x,y-.01,z,w+.03,.12,.435);
    pad(driver?ink:seat,x,y+.052,z-.025,w,.40,.10,PI/2);
    pad(bolster,x,y+.39,z+.163,w+.03,.75,.116,.096);
    pad(driver?ink:seat,x,y+.36,z+.109,w-.028,.54,.084,.096);
    pad(driver?ink:headrest,x,y+.667,z+.197,w+.017,.214,.145,.096);
    if(!driver)pad(seatPanel,x,y+.333,z+.227,w-.065,.475,.025,.096);
    if(!driver){
      rod(interior,ink,[x-.105,y+.57,z+.238],[x+.105,y+.57,z+.238],.018);
      if(!low&&(x<0?x>-.6:x<.6)){
        const arm=x+(x<0?.205:-.205);
        rod(interior,ink,[arm,y+.22,z+.13],[arm,y+.23,z-.16],.02);
      }
    }
    if(!driver){
      const pos=[x,y+.14,z-.032];seats.push(pos);
      const anchor=group('Seat_'+String(seats.length).padStart(2,'0'),anchors,...pos);
      anchor.userData={role:'passenger',facing:'-Z',floorY:base};
    }
  }
  for(const [z,side] of [[-2.11,-1],[-1.38,-1],[-.65,-1],[-2.1,1],[-1.32,1],[-.54,1],[.24,1],[1.0,1]]){
    for(const a of [.47,.91])chair(side*a,z,.36);
  }
  for(const z of [2.01,2.81,3.61,4.41,5.12]){
    for(const x of [-.91,-.47,.47,.91])chair(x,z,.905);
  }
  // Aisle grab rails, straps and stop requests.
  for(const s of [-1,1]){
    const x=s*.38;
    rod(interior,amber,[x,2.38,-2.51],[x,2.38,4.63],.023);
    for(const z of [-2.46,-.62,1.54,3.82]){
      rod(interior,amber,[x,.39+(z>1.9?.52:0),z],[x,2.12,z],.024);
      rod(interior,amber,[x,2.12,z],[x+s*.11,2.33,z],.024);
      rod(interior,amber,[x+s*.11,2.33,z],[x+s*.25,2.53,z],.024);
      rod(interior,metal,[x+s*.25,2.53,z],[x+s*.25,2.69,z],.024);
      trim(interior,yellow,x,1.31,z,.08,.136,.079,.02);
      trim(interior,red,x,1.32,z-.046,.054,.070,.024,.016);
      box(interior,lining,x,1.30,z-.060,.028,.007,.005);
    }
    for(const z of [-2,-1.22,-.30,.63,1.37,2.32,3.15,4.09]){
      box(interior,bolster,x,2.304,z,.025,.151,.016);
      const rim=[[x,2.23,z-.017],[x,2.23,z+.017],[x,2.132,z+.080],[x,2.106,z+.069],[x,2.106,z-.069],[x,2.132,z-.080]];
      for(let i=0;i<rim.length;i++)rod(interior,lining,rim[i],rim[(i+1)%rim.length],.013);
    }
    for(const z of [-3.26,-1.25,.74,2.7,4.65]){
      box(interior,seatPanel,s*.713,2.659,z,.133,.038,1.54);
      box(interior,light,s*.713,2.634,z,.105,.025,1.48);
    }
  }
  for(const s of [-1,1]){
    box(interior,partition,s*.94,2.63,-.07,.43,.105,10.68,0,0,-s*.12);
    if(!low)for(const z of [-3.8,-2.34,-.88,.58,2.04,3.5,4.93]){
      box(interior,metal,s*.91,2.558,z,.22,.02,.28);
      for(let j=0;j<4;j++)box(interior,floor,s*.91,2.541,z-.097+j*.061,.18,.012,.011);
    }
  }
  chair(.67,-4.38,.42,true);
  box(interior,ink,.65,.88,-4.99,1.07,.37,.48);
  box(interior,floor,.64,1.085,-5.009,.88,.12,.46,-.13);
  const instruments=textured('Dashboard_Instruments',512,160,(c,w,h)=>{
    c.fillStyle='#101d20';c.fillRect(0,0,w,h);c.lineWidth=3;
    for(const cx of [95,417]){
      c.strokeStyle='#bac8c2';c.beginPath();c.arc(cx,85,62,2.48,6.92);c.stroke();
      for(let i=0;i<=12;i++){
        const a=2.48+i*.37;c.beginPath();c.moveTo(cx+58*Math.cos(a),85+58*Math.sin(a));c.lineTo(cx+50*Math.cos(a),85+50*Math.sin(a));c.stroke();
      }
      c.strokeStyle='#fa7b46';c.lineWidth=5;c.beginPath();c.moveTo(cx,85);c.lineTo(cx-40,114);c.stroke();c.lineWidth=3;
    }
    c.fillStyle='#7ea6a5';c.fillRect(194,43,123,69);c.fillStyle='#1a3739';c.font='34px monospace';c.fillText('N  0',213,88);
  });
  face(interior,instruments,.66,1.184,-4.941,.46,.112,0);
  rod(interior,ink,[.68,.62,-4.93],[.68,1.16,-4.74],.047);
  const steering=new T.TorusGeometry(.205,.025,8,low?16:32);
  add(interior,ink,steering,V(.68,1.185,-4.76),quat(1.07),V(1,1,1));
  box(interior,ink,.68,1.183,-4.76,.36,.048,.065);
  trim(interior,bolster,-.005,.826,-4.39,.374,.92,.43,.054);
  trim(interior,metal,-.005,1.292,-4.39,.39,.068,.452,.028);
  trim(interior,ink,-.005,1.333,-4.38,.24,.027,.18,.011);
  box(interior,lining,-.028,1.351,-4.37,.134,.009,.017);
  trim(interior,seatPanel,.055,1.009,-4.161,.140,.094,.031,.011);
  box(interior,ink,.055,1.021,-4.139,.095,.019,.013);
  face(interior,label('Fare','運賃','#43636a','#ffffff'),-.005,1.13,-4.152,.263,.084,0);
  trim(interior,amber,-.91,.984,-.075,.248,.326,.245,.034);
  box(interior,ink,-.91,1.02,.053,.164,.026,.018);
  box(interior,lining,-.91,1.006,.068,.066,.041,.018);
  face(interior,label('Ticket_Label','整理券','#263a41','#fff5e1'),-.91,1.086,.053,.176,.043,0);
  rod(interior,amber,[-.90,.36,-.08],[-.90,1.2,-.08],.03);
  box(interior,glass,.75,1.61,-3.91,.79,.86,.024);
  rod(interior,metal,[.345,.39,-3.91],[.345,2.66,-3.91],.025);
  const sideCards=label('Entry_Label','入口','#172d3e','#f5eac0',140,72);
  face(structure,sideCards,-1.249,1.38,1.365,.231,.123,-PI/2);
  // Completed buffers contain only parts sharing a material and a rigid reference frame.
  for(const [parent,materials] of shapes)for(const [m,a] of materials){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(a.norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setIndex(a.idx);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,m);mesh.name=parent.name+'_'+m.name;mesh.castShadow=!m.transparent;mesh.receiveShadow=true;parent.add(mesh);
  }
  const cameras={driver:[.67,1.772,-4.39],passenger:[-.88,2.15,3.55]};
  for(const [k,v] of Object.entries(cameras))group('Camera_'+k,anchors,...v);
  const meta={id:'hino-kv290q1-tokachi',category:'BUS',name:'日野ブルーリボン',operator:'十勝バス',variant:'QPG-KV290Q1 / 1601号車参考',length:11.28,width:2.49,height:3.185,wheelbase:6,cameras,passengerLook:[-2.04,2.06,2.07],seats,boarding:entrance,alighting:exit,doors:[entrance,exit],destinations:['60 広尾','60 帯広駅'],liveries:['1601 復刻色','一般色参考（試作）'],lod:low?'game':'high'};
  root.userData={...meta,units:'m',forward:'-Z',up:'+Y'};
  let lastDest=-1,lastPaint=-1;
  function update(state={}){
    const door=T.MathUtils.clamp(state.doors||0,0,1);
    frontDoors[0].rotation.y=door*1.46;frontDoors[1].rotation.y=-door*1.46;
    midDoor.position.x=-1.221+.106*Math.min(door*5,1);midDoor.position.z=.59+door*1.16;
    for(const w of wheelParts){w.mount.rotation.y=w.axle?0:state.steer||0;w.spin.rotation.x=-(state.distance||0)/radius;}
    const dest=state.destination?1:0;
    if(dest!==lastDest){for(const {m,maps} of displays){m.map=maps[dest];m.emissiveMap=maps[dest];m.needsUpdate=true;}lastDest=dest;}
    const code=state.livery?1:0;
    if(code!==lastPaint){
      paint.color.setHex(code?0xffc51c:0xf6c72b);band.color.setHex(code?0xffc51c:0x2188b7);
      bumper.color.setHex(code?0xe8b725:0xa0a5a5);acShell.color.setHex(code?0x737c7c:0xe9bf2c);
      lastPaint=code;
    }
    lamp.emissiveIntensity=state.lights?.93:.02;tail.emissiveIntensity=state.lights?.66:.07;light.emissiveIntensity=state.lights?1:.05;
  }
  update();return {root,meta,update};
};
