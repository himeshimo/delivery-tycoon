/* Vehicle Studio • dimensions in metres. Local front -Z, left entrance -X. */
window.TransitModels = window.TransitModels || {};
window.TransitModels.bus = function buildTokachiBus(low = false, operatorId='') {
  const T = THREE, PI = Math.PI;
  const root = new T.Group();
  root.name = 'BUS_KV290Q1';
  const spec=window.TransitFleet?.buses[operatorId];
  const layout=TransitBusLayout(spec);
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
  const glass=new T.MeshPhysicalMaterial({color:0x385251,metalness:.08,roughness:.065,clearcoat:1,ior:1.51,envMapIntensity:1.45,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide});glass.name='Laminated_Glazing';
  const windshield=glass.clone();windshield.name='Windscreen_Laminate';windshield.opacity=.235;
  const upperGlass=glass.clone();upperGlass.name='Smoke_Upper_Glazing';upperGlass.opacity=.48;
  const metal=mat('Brushed_Alloy',0xa9ada8,.65,.35), chrome=mat('Hub_Lip',0xc5c9c6,.77,.24);
  const partition=mat('Interior_Walls',0xcccac0,0,.75), lining=mat('Ceiling',0xe9e6dd,0,.9);
  const floor=mat('Flooring',0x434b56,.04,.82), amber=mat('Safety_Rails',0xe77e27,.11,.34);
  const seat=mat('Moquette_Blue',0x234b9f,.025,.88), bolster=mat('Seat_Frame',0x202a35,0,.79);
  const seatPanel=mat('Seat_Back_Shell',0xbac4c6,0,.61),headrest=mat('Blue_Head_Cover',0x254daa,.025,.76);
  const yellow=mat('Step_Nosing',0xeec22e,0,.62);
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
  function bend(p,m,coords,radius){
    const path=new T.CatmullRomCurve3(coords.map(a=>V(...a)),false,'centripetal');
    const geo=new T.TubeGeometry(path,low?8:16,radius,low?5:8,false);
    add(p,m,geo,V(0,0,0),quat(),V(1,1,1));
  }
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
  function windowSeal(p,x,y,z,w,h,r,thickness,deep,ry=0) {
    const outline=roundedProfile(w,h,r),hole=roundedProfile(w-thickness*2,h-thickness*2,Math.max(.008,r-thickness));
    outline.holes.push(new T.Path(hole.getPoints(low?3:7).reverse()));
    const geo=new T.ExtrudeGeometry(outline,{depth:deep,bevelEnabled:false,curveSegments:low?3:7});
    geo.translate(0,0,-deep/2);add(p,gasket,geo,V(x,y,z),quat(0,ry),V(1,1,1));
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
    ctx.putImageData(img,0,0);
    if(kind==='cloth'){
      // Original woven tile, using standard dyes and an offset repeat.
      ctx.fillStyle='#235897';ctx.fillRect(0,0,size,size);
      for(let row=0;row<8;row++)for(let col=0;col<8;col++){
        const x=col*16,y=row*16,odd=(row+col)%2;
        ctx.fillStyle=odd?'#244c81':'#27609d';ctx.fillRect(x,y,16,16);
        ctx.fillStyle=odd?'#193d79':'#326ba5';
        ctx.beginPath();ctx.moveTo(x,y+1);ctx.lineTo(x+12,y+1);ctx.lineTo(x+3,y+14);ctx.closePath();ctx.fill();
        if((row*3+col)%9===0){
          ctx.fillStyle=(row+col)%2?'#c4a16d':'#74a8bc';ctx.fillRect(x+10,y+6,2,4);ctx.fillRect(x+7,y+9,2,2);
        }
      }
      for(let t=0;t<size;t+=2){
        ctx.fillStyle='rgba(180,201,220,.08)';ctx.fillRect(t,0,.6,size);
        ctx.fillStyle='rgba(12,33,65,.10)';ctx.fillRect(0,t,size,.7);
      }
    }
    const t=new T.CanvasTexture(c);t.name=name;t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  seat.color.setHex(0xffffff);seat.map=surfaceTexture('Moquette_Twill','cloth');seat.map.repeat.set(1.3,1.8);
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
  const anchors=group('Passenger_Attachments'), entrance=layout.entrance,exit=layout.exit;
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
    // The same arch and door cutouts continue through the interior waist lining.
    add(interior,partition,g,V(side<0?-1.161:1.199,0,0),quat(0,-PI/2),V(1,1,1));
    for(const z of wheelZ) if(z-.57>a&&z+.57<b){
      const arc=new T.TorusGeometry(.572,.018,5,low?12:28,PI);
      add(structure,ink,arc,V(side*1.246,.51,z),quat(0,-PI/2),V(1,1,1));
    }
    // Pinstripes across the unmoulded upper belt; blue lower skirt interrupted by wheels.
    if(spec)return;
    for(const y of [1.19,1.12,1.05]){
      const cutWidth=Math.sqrt(Math.max(0,.591**2-(y-.51)**2));
      const ends=[a,...(cutWidth?wheelZ.filter(z=>z-.59>a&&z+.59<b).flatMap(z=>[z-cutWidth,z+cutWidth]):[]),b];
      for(let i=0;i<ends.length;i+=2)box(structure,band,side*1.244,y,(ends[i]+ends[i+1])/2,.009,.014,ends[i+1]-ends[i]);
    }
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
  const hvacPath=[[-3.25,.612,2.985],[-3.16,.689,3.068],[-3.01,.753,3.138],[-2.69,.775,3.174],[-2.19,.776,3.184],[.006,.770,3.174],[.188,.73,3.147],[.294,.69,3.099],[.389,.61,3.013]];
  if(spec){
    const scale=operatorId==='takushoku'?.89:operatorId==='tokyu'?1.05:1;
    for(const row of hvacPath)row[0]=-1.45+(row[0]+1.45)*scale;
  }
  const hvPos=[],hvIdx=[];
  hvacPath.forEach(([z,w,h],i)=>{
    hvPos.push(-w,2.978,z,-w,h-.048,z,-w+.091,h,z,w-.091,h,z,w,h-.048,z,w,2.978,z);
    if(i)for(let j=0;j<5;j++){const k=(i-1)*6+j;hvIdx.push(k,k+1,k+6,k+1,k+7,k+6)}
  });
  const hvGeo=new T.BufferGeometry();hvGeo.setAttribute('position',new T.Float32BufferAttribute(hvPos,3));hvGeo.setIndex(hvIdx);hvGeo.computeVertexNormals();
  acShell.side=T.DoubleSide;add(structure,acShell,hvGeo,V(0,0,0),quat(),V(1,1,1));
  for(const side of [-1,1])for(let i=0;i<(low?8:19);i++)
    box(structure,ink,side*.779,3.042,-2.79+i*(2.72/(low?7:18)),.009,.079,.035,side*.14);
  for(const z of [-4.11,3.83]){trim(structure,ink,0,2.96,z,.71,.74,.07,.11,PI/2);trim(structure,acShell,0,3.012,z,.67,.72,.07,.11,PI/2);}
  for(const side of [-1,1]){
    const ranges=side>0?[[-5.43,-3.92],[-3.87,-2.39],[-2.34,-.93],[-.88,.48],[.53,1.9],[1.95,3.55],[3.60,5.43]]:[[-4.36,-2.78],[-2.73,-1.47],[-1.42,-.02],[1.19,2.69],[2.74,4.12],[4.17,5.43]];
    for(const [index,[a,b]] of ranges.entries()){
      let mid=(a+b)/2,len=b-a;
      // Glued large panes at the front, hopper vents and split sliders at the rear.
      const fixed=side<0?[1,2,3].includes(index):index===1||index===3;
      const sill=index>=ranges.length-2?1.35:1.28;
      windowSeal(structure,side*1.223,(sill+2.664)/2,mid,len+.04,2.664-sill,.048,.069,.054,side*PI/2);
      face(structure,fixed?windshield:glass,side*1.222,(sill+2.664)/2,mid,len-.075,2.664-sill-.076,side*PI/2);
      box(structure,gasket,side*1.225,2.602,mid,.062,.13,len+.035);
      box(structure,gasket,side*1.221,sill+.031,mid,.046,.101,len+.041);
      if(!fixed){
        const vent=side<0&&index===0?1.87:2.22;
        box(structure,ink,side*1.237,vent,mid,.028,.043,len-.065);
        box(structure,metal,side*1.254,vent-.017,mid,.005,.008,len-.08);
        face(structure,upperGlass,side*1.223,(2.53+vent)/2,mid,len-.096,2.52-vent,side*PI/2);
        box(structure,ink,side*1.236,(2.53+vent)/2,mid+len*.112,.03,2.54-vent,.031);
        if(!low)box(structure,ink,side*1.20,vent+.042,mid+len*.10,.035,.028,.083);
      }
      box(interior,partition,side*1.19,1.18,mid,.043,.22,len);
      const overlapsArch=wheelZ.some(z=>a<z+.59&&b>z-.59);
      box(interior,lining,side*1.172,overlapsArch?1.172:1.064,mid,.054,overlapsArch?.105:.316,len-.045);
      box(interior,floor,side*1.175,sill+.017,mid,.057,.028,len);
      if(!low)box(interior,partition,side*1.179,1.93,b,.047,1.37,.064);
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
  deck(.30,.10,-5.52,1.91,wheelZ[0]);
  const riser=mat('Step_riser_graphite',0x303a43,.075,.74);
  const treadEdge=mat('Antislip_bronze',0xcab15f,.40,.47);
  // Walkable steps finite in width, independently of the higher right and left seat risers.
  for(let i=1;i<layout.floorProfile.length-1;i++){
    const {z,y}=layout.floorProfile[i],next=layout.floorProfile[i+1].z;
    const width=i===1?.82:i===2?.749:i<4?.733:.77;
    box(interior,riser,0,(y+.35)/2,(z+next)/2,width,y-.35,next-z);
    box(interior,floor,0,y-.010,(z+next)/2,width,.020,next-z);
    box(interior,treadEdge,0,y-.008,z+.015,width,.024,.037);
    box(interior,yellow,0,y+.006,z+.016,width-.015,.004,.011);
  }
  for(const [a,b,y] of [[1.48,2.155,.861],[2.155,3.477,1.085],[3.477,3.89,.948],[3.89,4.65,1.002],[4.65,5.44,1.115]]){
    for(const side of [-1,1]){
      const width=.762,cx=side*.807,sec=b-a,h=y-.335;
      // Wheelhouse encloses the tyre volume. A slab over the axle would slice into the rubber.
      if(a>2&&b<3.48){box(interior,riser,side*.530,.674,(a+b)/2,.19,.652,sec);box(interior,floor,cx,y-.018,(a+b)/2,width,.036,sec);}
      else box(interior,floor,cx,y-h/2,(a+b)/2,width,h,sec);
    }
  }
  const caution=textured('Step_caution_triangle',256,196,(c,w,h)=>{
    c.clearRect(0,0,w,h);c.fillStyle='#f2b329';c.beginPath();c.moveTo(128,10);c.lineTo(235,167);c.lineTo(20,167);c.closePath();c.fill();
    c.strokeStyle='#30281e';c.lineWidth=9;c.stroke();c.fillStyle='#232629';c.textAlign='center';c.font='bold 103px sans-serif';c.fillText('!',128,148);
  },{transparent:true,alphaTest:.4});
  face(interior,caution,0,.441,1.314,.18,.138,PI);
  for(const z of [-2.78,-1.63,-.39,.33,2.27,3.96])for(const side of [-1,1]){
    const y=z>3.78?.850:z>1.63?.688:.352;
    box(interior,metal,side*.216,y,z,.072,.006,.10);
    box(interior,ink,side*.216,y+.004,z,.046,.003,.064);
    box(interior,chrome,side*.216,y+.006,z-.018,.032,.0015,.018);
  }
  for(const side of [-1,1])for(const z of wheelZ){
    box(interior,bolster,side*.793,.711,z,.045,.808,1.123);
    const shell=new T.Shape();
    shell.absarc(0,0,.565,0,PI,false);shell.absarc(0,0,.528,PI,0,true);shell.closePath();
    const arch=new T.ExtrudeGeometry(shell,{depth:.405,bevelEnabled:false,curveSegments:low?8:16});
    add(interior,bolster,arch,V(side<0?-1.209:.804,.49,z),quat(0,PI/2),V(1,1,1));
    const housing=group('Wheelhouse_'+(z<0?'Front':'Rear')+(side<0?'Left':'Right'),root,side*.889,0,z);
    trim(housing,z<0?seatPanel:floor,0,1.054,0,.583,.055,1.328,.022);
    trim(housing,partition,-side*.302,.751,0,.065,.61,1.307,.024);
    for(const end of [-1,1])trim(housing,partition,0,.747,end*.665,.596,.594,.047,.02);
    if(z<0){
      trim(housing,bolster,0,1.086,0,.474,.013,1.029,.006);
      bend(housing,amber,[[side*.171,1.086,-.499],[side*.171,1.153,-.492],[side*.171,1.167,-.44],[side*.171,1.167,.43],[side*.171,1.153,.491],[side*.171,1.086,.498]],.015);
    }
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
    if(!spec)for(const y of [1.13,1.08])coachPanel(p,band,2.38,y,y+.016,sign,5.62,.100,.004);
    for(const side of [-1,1]){
      trim(p,paint,side*1.175,1.968,sign*5.49,.12,1.53,.17,.055);
      trim(p,gasket,side*1.127,1.934,sign*5.537,.062,1.47,.08,.027);
    }
  }
  coachPanel(front,windshield,2.27,1.267,2.55,-1,5.609,.092,.095);
  box(front,gasket,.118,1.916,-5.564,.018,1.293,.019,-.073);
  coachPanel(front,gasket,2.34,1.204,1.284,-1,5.618,.086,.004);
  coachPanel(front,gasket,2.315,2.479,2.536,-1,5.527,.085,.007);
  trim(front,paint,0,2.677,-5.475,2.344,.358,.247,.123);
  trim(front,gasket,0,2.673,-5.559,2.230,.284,.093,.095);
  // Bonded rear window has a high bottom edge. Engine access occupies the full panel below.
  trim(rear,paint,0,1.443,5.514,2.359,.528,.128,.055);
  trim(rear,paint,0,2.666,5.505,2.325,.314,.151,.112);
  windowSeal(rear,0,2.144,5.560,2.237,.957,.123,.072,.053);
  coachPanel(rear,glass,2.156,1.711,2.569,1,5.569,.036,.012);
  coachPanel(rear,gasket,2.10,2.446,2.551,1,5.574,.033,.012);
  for(const s of [-1,1])trim(rear,paint,s*1.117,1.477,5.531,.168,.57,.147,.047);
  trim(rear,reveal,0,.942,5.619,1.51,.58,.021,.042);
  trim(rear,paint,0,.94,5.634,1.484,.552,.017,.034);
  for(const x of [-.48,.48])trim(rear,ink,x,.692,5.646,.122,.032,.017,.011);
  const mirrorShell=spec?mat('Mirror_shell',operatorId==='takushoku'?0x24282a:0xf4f3e9,.08,.32):gasket;
  const rearMid=label('RearFleet_ID',spec?.number||'1601',spec?'#e5e5dd':'#f1c932','#263537',256,72);
  face(rear,rearMid,.917,1.379,5.608,.23,.065,0);
  for(const side of [-1,1]){
    const x=side*.91;
    // This generation has a deep black corner casting rising above the white optic.
    const lampOutline=new T.Shape();
    lampOutline.moveTo(side*.688,.604);lampOutline.lineTo(side*1.133,.604);
    lampOutline.quadraticCurveTo(side*1.178,.636,side*1.161,.714);lampOutline.lineTo(side*1.148,.990);
    lampOutline.quadraticCurveTo(side*1.116,1.062,side*1.038,1.074);lampOutline.lineTo(side*.865,1.042);
    lampOutline.quadraticCurveTo(side*.795,1.027,side*.762,.967);lampOutline.lineTo(side*.695,.884);lampOutline.closePath();
    const housing=new T.ExtrudeGeometry(lampOutline,{depth:.040,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:low?3:6});
    add(front,gasket,housing,V(0,0,-5.636),quat(),V(1,1,1));
    trim(front,ink,x,.747,-5.646,.351,.212,.030,.040);
    trim(front,bezel,x,.742,-5.660,.293,.170,.019,.033);
    const optic=new T.SphereGeometry(1,low?12:22,low?6:10);
    add(front,chrome,optic,V(side*.878,.742,-5.672),quat(),V(.066,.061,.020));
    add(front,lamp,optic,V(side*.878,.742,-5.689),quat(),V(.037,.037,.015));
    if(!low)for(let k=0;k<4;k++)box(front,chrome,x+.069*side,.690+.032*k,-5.684,.066,.006,.012);
    trim(front,lens,x,.746,-5.687,.299,.171,.020,.031);
    trim(front,signal,side*1.085,.733,-5.657,.048,.121,.018,.014);
    trim(front,gasket,side*.932,.414,-5.637,.234,.089,.023,.024);
    trim(front,lamp,side*.918,.414,-5.655,.129,.055,.019,.017);
    box(front,signal,side*1.022,.414,-5.652,.040,.048,.018);
    rod(front,ink,[side*.69,1.27,-5.638],[side*.15,1.773,-5.594],.015);
    rod(front,ink,[side*.731,1.27,-5.631],[side*.187,1.777,-5.594],.009);
    rod(front,ink,[side*.186,1.505,-5.609],[side*.102,2.118,-5.570],.013);
    rod(front,ink,[side*1.10,2.58,-5.45],[side*1.43,2.4,-5.61],.023);
    rod(front,ink,[side*1.43,2.4,-5.61],[side*1.46,2.13,-5.68],.023);
    trim(front,spec?mirrorShell:gasket,side*1.46,2.08,-5.70,.152,.307,.086,.051);
    trim(front,chrome,side*1.46,2.08,-5.655,.12,.263,.015,.036);
    if(side<0)trim(front,ink,-1.42,2.328,-5.666,.145,.10,.069,.031,0,-.26);
    trim(rear,gasket,side*.981,1.205,5.591,.331,.214,.085,.038);
    for(const [dx,m] of [[-.062,tail],[.059,signal]]){
      trim(rear,bezel,side*(.981+dx),1.209,5.639,.126,.161,.025,.023);
      trim(rear,m,side*(.981+dx),1.209,5.658,.108,.144,.028,.024);
      if(!low)for(let f=0;f<4;f++)box(rear,lens,side*(.981+dx),1.163+f*.03,5.677,.092,.004,.004);
    }
    trim(rear,gasket,side*.996,.420,5.645,.223,.096,.024,.019);
    trim(rear,lamp,side*.995,.420,5.661,.151,.061,.017,.018);
    for(const z of [-2.42,2.03,4.83])box(structure,signal,side*1.25,.62,z,.018,.04,.102);
  }
  for(const side of [-1,1]){
    bend(front,reveal,[[side*.66,1.111,-5.627],[side*.702,1.086,-5.628],[side*.697,1.026,-5.627],[side*.619,.706,-5.631],[side*.582,.637,-5.632]],.0045);
    trim(front,bumper,side*.560,.427,-5.647,.125,.125,.019,.028);
    trim(front,reveal,side*.560,.427,-5.659,.083,.083,.009,.021);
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
  trim(rear,reveal,-.956,.817,5.619,.201,.400,.024,.023);
  for(let j=0;j<(low?6:11);j++)box(rear,ink,-.956,.651+j*(low?.065:.033),5.634,.159,.015,.019);
  const plate=textured('Commercial_Plate_Demo',256,128,(c,w,h)=>{
    const plates={kawasaki:['川崎 200','か','21-25'],tokyu:['横浜 200','か','45-56'],odakyu:['川崎 200','か','20-01'],takushoku:['帯広 230','あ','・・60']};
    const registration=plates[operatorId],light=operatorId==='tokyu';
    c.fillStyle=light?'#eeeee6':'#224839';c.fillRect(0,0,w,h);c.strokeStyle='#bdd1b8';c.lineWidth=3;c.strokeRect(4,4,w-8,h-8);
    c.fillStyle=light?'#255139':'#edf2df';c.textAlign='center';c.font='600 27px sans-serif';c.fillText(registration?registration[0]:'帯 広　試 作',128,37);
    c.font='bold 64px monospace';c.fillText(registration?registration[2]:'04-01',registration?144:130,104);if(registration){c.font='600 32px sans-serif';c.fillText(registration[1],29,91)}
    for(const x of [19,237]){c.beginPath();c.arc(x,16,5,0,2*PI);c.fill();}
  });
  face(front,plate,0,.483,-5.645,.43,.219,PI);face(rear,plate,-.36,.51,5.644,.43,.219,0);
  // Original coach lettering in normalized sign-writer's squares. Each panel uses the
  // same master and clear space. Open counters in 勝 stay visible at side-view distance.
  const operator=textured('Operator_Bilingual',low?768:1024,low?192:256,(c,w,h)=>{
    if(spec){c.fillStyle='#20292b';c.textAlign='center';c.font='bold '+Math.round(h*.44)+'px sans-serif';c.fillText(spec.name,w/2,h*.49,w*.94);c.font='bold '+Math.round(h*.21)+'px sans-serif';c.fillText(spec.title+'   '+spec.number,w/2,h*.84,w*.96);return}
    c.save();c.scale(w/1024,h/256);
    const kanji=[
      ['M6 41 Q45 43 76 40 L84 35 L96 41 L90 47 L57 49 L55 91 L46 97 L45 50 L6 51 Z',
       'M42 8 L57 10 L56 44 L46 46 L46 18 Z'],
      ['M9 11 L16 14 L36 12 L41 16 L37 86 Q36 96 22 95 L17 87 L27 88 L29 65 L16 65 Q13 82 3 92 L1 89 Q10 67 10 39 Z',
       'M17 21 L17 37 L31 36 L32 20 Z M17 43 L17 59 L30 58 L31 42 Z',
       'M45 9 Q54 12 59 21 L52 25 Q49 18 43 12 Z',
       'M74 6 L84 9 Q79 18 68 25 L64 24 Z',
       'M43 28 L82 26 L87 23 L93 29 L89 33 L70 34 L68 42 L85 41 L90 37 L97 43 L93 47 L77 48 Q84 55 98 58 L91 65 Q76 59 68 48 L64 48 Q55 61 38 68 L36 65 Q47 57 53 49 L40 50 L40 44 L58 43 L61 34 L42 35 Z',
       'M46 66 L58 65 L60 57 L70 57 L68 64 L84 63 L88 60 L94 65 L89 87 Q87 96 76 97 L67 88 L78 89 Q82 88 84 69 L65 70 Q58 89 39 97 L36 94 Q50 83 55 71 L44 72 Z'],
      ['M37 29 L49 33 Q43 52 31 68 Q18 82 4 88 L3 84 Q23 67 32 44 Z',
       'M59 30 Q72 42 80 55 Q88 66 94 77 L83 87 Q74 61 55 34 Z',
       'M72 13 L77 11 L87 22 L82 27 Z M83 8 L88 6 L98 17 L93 22 Z'],
      ['M14 22 Q43 22 67 19 L73 15 L84 22 Q76 41 63 55 Q76 62 94 79 L85 89 Q72 72 57 61 Q32 82 6 88 L4 83 Q47 62 69 28 Q46 31 19 32 Z']
    ];
    const origins=[107,304,505,695];
    c.fillStyle='#142d33';
    kanji.forEach((strokes,i)=>{
      c.save();c.translate(origins[i],11);c.transform(1.82,0,-.10,1.72,9,0);
      // The left radical's two counters are cut out of its outline.
      if(i===1){
        c.fill(new Path2D(strokes[0]+' '+strokes[1]),'evenodd');
        strokes.slice(2).forEach(d=>c.fill(new Path2D(d)))
      }else strokes.forEach(d=>c.fill(new Path2D(d)));
      c.restore()
    });
    // Squared, open counterforms for a small second line under the painted name.
    const alphabet={T:'M1 2H18M9.5 2V21',O:'M5 2H14Q18 2 18 7V16Q18 21 14 21H5Q1 21 1 16V7Q1 2 5 2Z',
      K:'M2 2V21M17 2L3 13M8 10L18 21',A:'M1 21L8 2H11L18 21M5 14H14',
      C:'M17 5Q16 2 13 2H6Q2 2 2 7V16Q2 21 6 21H13Q16 21 18 18',
      H:'M2 2V21M17 2V21M2 11H17',I:'M5 2V21',
      B:'M2 2H12Q17 2 17 7Q17 11 12 11H2M12 11Q18 11 18 16Q18 21 12 21H2V2',
      U:'M2 2V16Q2 21 7 21H12Q17 21 17 16V2',S:'M17 4Q15 2 12 2H6Q2 2 2 7Q2 10 6 11L13 12Q18 13 17 17Q17 21 12 21H6Q3 21 1 18'};
    const text='TOKACHI BUS',advance=ch=>ch==='I'?13:ch===' '?17:26;
    const width=[...text].reduce((a,ch)=>a+advance(ch),0)-6;
    c.save();c.translate((1024-width*1.92)/2,200);c.scale(1.92,1.59);
    c.strokeStyle='#204d57';c.lineWidth=3.2;c.lineCap='square';c.lineJoin='round';
    for(const ch of text){if(alphabet[ch])c.stroke(new Path2D(alphabet[ch]));c.translate(advance(ch),0)}
    c.restore();
    c.fillStyle='#246275';
    c.fill(new Path2D('M110 218L224 215H247L244 220H110Z M777 215H800L914 218V220H780Z'));
    c.restore()
  },{transparent:true,alphaTest:.22,depthWrite:false});
  if(!spec){face(front,operator,0,.884,-5.626,1.135,.32,PI);
  face(rear,operator,0,1.414,5.603,1.213,.327,0);
  for(const side of [-1,1])face(structure,operator,side*1.253,.806,-1.43,2.06,.527,side*PI/2);
  }
  if(spec){
   const mark=(name,words,color,font='700')=>textured(name,768,112,(c,w,h)=>{
    c.fillStyle=color;c.font=font+' 83px "Yu Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(words,w/2,h*.53,w*.96)
   },{transparent:true,alphaTest:.3,depthWrite:false});
   const silver=operatorId==='tokyu',city=operatorId==='kawasaki',retro=operatorId==='takushoku';
   const title=city?'川崎市バス　KAWASAKI CITY BUS':retro?'拓 殖 バ ス':silver?'東 急 バ ス':'小 田 急 バ ス';
   const letters=mark('Operator_lettering_'+operatorId,title,city?'#f6f2e6':silver?'#eee8ce':retro?'#f8f1df':'#8d2031');
   for(const side of [-1,1]){
    const placardY=city?2.805:retro?.477:silver?1.13:1.36;
    face(structure,letters,side*1.251,placardY,city?-1.8:retro?3.93:-1.44,city?2.38:1.25,city?.100:.124,side*PI/2);
    face(structure,mark('Side_fleet_'+side,spec.number,'#253440'),side*1.251,city?.884:.873,3.57,.55,.093,side*PI/2);
    if(retro)face(structure,mark('Restoration_header_'+side,'T.B.K.','#a02328'),side*1.251,2.802,.7,.80,.111,side*PI/2);
   }
   const service=mark('Low_floor',silver?'ノンステップバス':city?'ノンステップ':'NON-STEP BUS',silver?'#f9fbff':city?'#fff6dd':'#40484a');
   if(silver)trim(front,mat('Blue_service_panel',0x185093,.10,.37),0,.752,-5.639,.92,.147,.012,.014);
   if(!retro)face(front,service,city?.53:0,city?1.139:.753,-5.652,city?.58:.88,.103,PI);
   if(city||retro){
    const emblem=textured('Front_identity',256,256,(c,w,h)=>{
     const override=window.VehicleLocalMarks?.[operatorId];
     if(override){c.drawImage(override,0,0,w,h);return}
     c.fillStyle=city?'#f5f3e9':'#9d252e';c.font='bold 98px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(city?'川崎':'拓',128,132,228)
    },{transparent:true,alphaTest:.28,depthWrite:false});
    face(front,emblem,0,city?.999:.895,-5.65,.22,.22,PI);
   }
   if(silver||retro)for(let i=0;i<(retro?9:13);i++)box(rear,ink,.91,.745+i*.024,5.617,.236,.011,.019);
   if(city)for(const side of [-1,1])for(const y of [.69,.77])trim(front,lamp,side*.975,y,-5.69,.235,.025,.015,.008);
  }
  const serviceSigns=TransitBusSigns({T,root,group,box,trim,face,mat,low,operatorId});
  const access=textured('Accessibility_Pictogram',112,144,(c,w,h)=>{
    c.fillStyle='#16578b';c.fillRect(0,0,w,h);if(operatorId==='kawasaki'){c.strokeStyle='#ed6397';c.lineWidth=11;c.strokeRect(5,5,w-10,h-10)}c.strokeStyle=c.fillStyle='#eff8fa';c.lineWidth=7;c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.arc(50,39,9,0,PI*2);c.fill();
    c.beginPath();c.moveTo(48,53);c.lineTo(51,80);c.lineTo(72,80);c.lineTo(82,100);c.stroke();
    c.beginPath();c.arc(48,87,22,.32,4.38);c.stroke();
  });
  for(const side of [-1,1])face(front,access,side*1.002,2.67,-5.625,.127,.190,PI);
  face(rear,access,-.84,2.378,5.586,.125,.160,0);
  // Doors are modelled as full glazed leaves; no hidden side wall closes the openings.
  const frontDoors=[], midDoor=group('Door_Middle_Slide',root,-1.221,0,.59);
  function leaf(g,z,length,sill){
    box(g,sill?gasket:paint,0,sill?.51:.784,z,.059,sill?.45:1.004,length);
    box(g,glass,0,sill?1.61:1.949,z,.018,sill?1.76:1.295,length-.07);
    for(const k of [-1,1])box(g,ink,0,1.51,z+k*(length/2-.019),.064,2.27,.038);
    box(g,ink,0,2.619,z,.062,.083,length);
    box(g,ink,0,1.05,z,.06,.045,length);
    box(g,ink,0,.351,z,.066,.068,length);
    if(sill)box(g,amber,.054,1.34,z,.022,.44,.027);
    else if(!spec)for(const y of [1.19,1.12,1.05])box(g,band,-.032,y,z,.008,.014,length-.06);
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
  const wheelFinish=mat('Pressed_wheel_silver',0xb4b8ba,.67,.285);
  const wheelHub=mat('Axle_casting',0x47474a,.47,.37);
  const flange=mat('Arch_liner',0x171a1c,0,.97),lugGeo=new T.CylinderGeometry(1,1,1,6);
  function radialShell(p,m,side,profile){
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),low?24:48);
    m.side=T.DoubleSide;add(p,m,g,V(0,0,0),quat(0,0,-side*PI/2),V(1,1,1));
  }
  function stampedWeb(axle){
    const outer=.296,center=.15,s=new T.Shape();s.absarc(0,0,outer,0,2*PI,false);
    const centerHole=new T.Path();centerHole.absarc(0,0,center,0,2*PI,true);s.holes.push(centerHole);
    for(let k=0;k<8;k++){
      const a=k*PI/4+.11,h=new T.Path();
      h.absellipse(.248*Math.cos(a),.248*Math.sin(a),.030,.043,0,PI*2,true,a);s.holes.push(h);
    }
    const g=new T.ShapeGeometry(s,low?6:12),p=g.attributes.position,normals=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const xx=p.getX(i),yy=p.getY(i),rad=Math.hypot(xx,yy),slope=(axle?.069:-.074)/(outer-center);
      p.setZ(i,(axle?.104:.247)+(rad-center)*slope);
      const normal=V(-slope*xx/rad,-slope*yy/rad,1).normalize();normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    return g;
  }
  const wheelWeb=[stampedWeb(false),stampedWeb(true)];
  const linerShape=new T.Shape();linerShape.absarc(0,0,.602,0,PI,false);linerShape.absarc(0,0,.524,PI,0,true);linerShape.closePath();
  const upperLiner=new T.ShapeGeometry(linerShape,low?12:28);flange.side=T.DoubleSide;
  for(const side of [-1,1])for(const [axle,z] of wheelZ.entries()){
    const mount=group('Axle_'+(axle?'Rear':'Steer')+'_'+(side<0?'L':'R'),root,side*1.008,radius,z);
    const spin=group('Wheel_'+(axle?'R':'F')+(side<0?'L':'R'),mount);
    add(spin,rubber,tyreGeometry,V(0,0,0),quat(0,0,PI/2),V(1,1,1));
    add(interior,flange,upperLiner,V(side*1.198,.510,z),quat(0,side*PI/2),V(1,1,1));
    box(interior,flange,side*.993,.295,z+.551,.43,.38,.046);
    radialShell(spin,rubber,side,[[.311,.147],[.35,.159],[.38,.176],[.411,.174],[.417,.170]]);
    diskX(spin,wheelHub,side*.067,0,0,.32,.026);
    radialShell(spin,wheelFinish,side,[[.280,.128],[.300,.149],[.304,.168],[.318,.183],[.329,.180],[.332,.171]]);
    radialShell(spin,chrome,side,[[.285,.168],[.293,.178],[.298,.179],[.301,.174]]);
    add(spin,wheelFinish,wheelWeb[axle],V(0,0,0),quat(0,side*PI/2),V(1,1,1));
    radialShell(spin,wheelFinish,side,axle?[[.129,.097],[.151,.103],[.156,.111]]:[[.112,.235],[.139,.248],[.153,.247]]);
    diskX(spin,wheelHub,side*(axle?.128:.239),0,0,.124,axle?.098:.046);
    radialShell(spin,axle?wheelHub:chrome,side,axle?[[.066,.201],[.093,.197],[.124,.172],[.127,.159]]:[[.044,.289],[.081,.279],[.108,.264],[.113,.256]]);
    diskX(spin,axle?wheelHub:chrome,side*(axle?.202:.289),0,0,axle?.068:.046,.008);
    for(let j=0;j<8;j++){
      const a=j*PI/4-.080,y=.163*Math.sin(a),cz=.163*Math.cos(a),dx=axle?.130:.242;
      diskX(spin,wheelHub,side*dx,y,cz,.025,.014);
      add(spin,chrome,lugGeo,V(side*(dx+.016),y,cz),quat(0,0,PI/2),V(.019,.031,.019));
    }
    wheelParts.push({mount,spin,axle});
  }
  const seats=layout.seats.map(s=>s.position);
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
  function pad(p,m,x,y,z,w,h,l,a=0){add(p,m,cushion,V(x,y,z),quat(a),V(w,h,l));}
  function upholsteredFace(){
    // Lateral rolls project forward; a softer lumbar bulge varies with height.
    const cols=low?6:12,rows=low?5:10,pos=[],idx=[],uv=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols*2-1,v=j/rows;
      const top=Math.max(0,(v-.82)/.18),bottom=Math.max(0,(.16-v)/.16);
      const sideRound=1-.105*top*top-.075*bottom*bottom;
      const lateral=.83*Math.exp(-Math.pow((Math.abs(u)-.78)/.22,2));
      const lumbar=.46*Math.exp(-Math.pow((v-.32)/.24,2))*(1-u*u);
      pos.push(u*.5*sideRound,v-.5-.024*Math.pow(Math.abs(u),4)*v,-.22-lateral-lumbar);
      uv.push(i/cols,v);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;idx.push(a,c,b,b,c,d);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const upholstered=upholsteredFace();
  const priority=mat('Priority_weave_cobalt',0xa3c2ea,0,.85,{map:seat.map});
  const shellSkin=mat('Moulded_seat_back',0x9eacaa,.03,.50);
  // Cross sections describe the pelvis pocket, lumbar curve and narrower shoulders.
  // The rear face of this single-piece shell and the front cushion have different geometry.
  function moldedShell(){
    const profile=[[0,.75,.02],[.07,.94,.018],[.25,1,.022],[.47,.94,.098],[.69,.88,.153],[.87,.93,.207],[.965,.865,.226],[1,.752,.236]];
    const points=[],ix=[],uv=[];
    for(const [h,w,zz] of profile){
      const ring=[[-.50*w,zz+.009],[-.458*w,zz-.040],[-.32*w,zz-.064],[.32*w,zz-.064],[.458*w,zz-.040],[.50*w,zz+.009],[.443*w,zz+.059],[.27*w,zz+.077],[-.27*w,zz+.077],[-.443*w,zz+.059]];
      for(const [index,[xx,z]] of ring.entries()){points.push(xx,h,z);uv.push(index/10,h)}
    }
    for(let j=0;j<profile.length-1;j++)for(let i=0;i<10;i++){const a=j*10+i,b=j*10+(i+1)%10;ix.push(a,a+10,b,b,a+10,b+10)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  const backShell=moldedShell();shellSkin.side=T.DoubleSide;
  const madeGroups=new Set();
  function chair(s,driver=false){
    const [x,,z]=s.position,base=s.floorY,y=base+.435,w=s.width;
    const selectable=s.id===layout.boardingSeat;
    const assembly=selectable?group('SeatInspection_'+s.id,root,x,base,z):interior;
    const cx=selectable?0:x,cz=selectable?0:z,cy=selectable?.435:y,fy=selectable?0:base;
    if(!driver){
      const marker=group(s.id,anchors,...s.position);
      marker.userData={role:'passenger',kind:s.kind,group:s.group,facing:s.facing,floorY:base,usable:s.usable};
      if(selectable)assembly.userData={role:'seatInspection',seatAnchor:s.id};
    }
    if(s.folded){
      // Both pads are latched vertically. The clear patch of floor remains available for a wheelchair.
      trim(assembly,bolster,1.048,.935,cz,.419,.454,.117,.052,0,PI/2);
      pad(assembly,priority,1.011,1.226,cz,.134,.362,.422,.02);
      trim(assembly,shellSkin,.934,.877,cz,.422,.408,.072,.045,0,PI/2);
      for(const dz of [-.143,.143]){diskX(assembly,metal,.922,.683,cz+dz,.038,.04);box(assembly,metal,1.054,.687,cz+dz,.216,.045,.057)}
      box(assembly,yellow,.892,.967,cz+.117,.028,.052,.064);return;
    }
    const paired=s.kind==='double',bench=s.kind==='bench',single=!paired&&!bench;
    const tall=paired||s.kind==='wheelPerch'||driver;
    const backH=tall?.735:bench?.651:.579,cloth=driver?bolster:s.kind==='prioritySingle'?priority:seat;
    if(single){
      // Front singles use a welded wall-side cantilever and bolted feet instead of a square pedestal.
      const sign=x>=0?1:-1,leg=cx+sign*w*.29;
      box(assembly,bolster,cx,cy-.044,cz,.317,.050,.359);
      for(const dz of [-.123,.145]){
        trim(assembly,metal,leg,fy+.014,cz+dz,.117,.029,.115,.012);
        bend(assembly,chrome,[[leg,fy+.024,cz+dz],[leg,cy-.136,cz+dz],[leg-sign*.019,cy-.07,cz+dz],[cx-sign*.115,cy-.055,cz+dz]],.020);
      }
    }else if(paired&&!madeGroups.has(s.group)){
      madeGroups.add(s.group);const sign=cx<0?-1:1,mid=sign*.708;
      box(assembly,bolster,mid,cy-.065,cz,.87,.087,.085);
      for(const dz of [-.105,.149]){
        trim(assembly,metal,mid,fy+.0135,cz+dz,.169,.028,.103,.012);
        bend(assembly,metal,[[mid,fy+.02,cz+dz],[mid,cy-.155,cz+dz],[mid+sign*.032,cy-.095,cz+dz],[mid+sign*.246,cy-.080,cz+dz]],.024);
      }
    }
    pad(assembly,bolster,cx,cy+.008,cz,w+.016,.453,.070,PI/2);
    pad(assembly,cloth,cx,cy+.052,cz-.035,w,.452,.090,PI/2);
    add(assembly,cloth,upholstered,V(cx,cy+.090,cz-.037),quat(PI/2),V(w*.963,.422,.023));
    add(assembly,shellSkin,backShell,V(cx,cy+.034,cz+.151),quat(),V(w+.016,tall?backH*.855:backH,.74));
    pad(assembly,cloth,cx,cy+.315,cz+.131,w-.011,backH*.81,.103,.140);
    add(assembly,cloth,upholstered,V(cx,cy+.31,cz+.088),quat(.140),V(w-.02,backH*.775,.044));
    if(tall||bench){
      pad(assembly,driver?bolster:headrest,cx,cy+backH*.878,cz+.282,w+.008,backH*.244,.146,.146);
      if(!driver)add(assembly,headrest,upholstered,V(cx,cy+backH*.884,cz+.209),quat(.146),V(w-.024,backH*.183,.021));
    }
    const top=cy+backH+.059,grab=single?.16:.133;
    bend(assembly,bolster,[[cx-grab,top-.144,cz+.236],[cx-grab,top-.038,cz+.255],[cx-grab+.034,top,cz+.256],[cx+grab-.035,top,cz+.256],[cx+grab,top-.038,cz+.255],[cx+grab,top-.139,cz+.237]],.018);
    if(!driver&&(!paired||Math.abs(x)<.55)&&!bench){
      const arm=cx+(x<0?1:-1)*(w*.505);
      bend(assembly,metal,[[arm,cy-.006,cz+.12],[arm,cy+.16,cz+.141],[arm,cy+.216,cz+.094],[arm,cy+.216,cz-.142]],.016);
      trim(assembly,bolster,arm,cy+.220,cz-.045,.045,.041,.22,.018);
    }
    if(!low&&tall&&!bench)trim(assembly,ink,cx,cy+.442,cz+.243,.119,.028,.017,.009);
  }
  if(operatorId==='takushoku')for(const z of [1.93,2.78,3.68,4.37])for(const x of [-1,1]){trim(interior,bolster,x*1.144,1.51,z,.045,.084,.098,.013);box(interior,chrome,x*1.117,1.51,z,.007,.016,.038)}
  const rearBase=group('Bench_base',root);
  trim(rearBase,riser,0,1.320,5.055,2.307,.411,.447,.049);
  trim(rearBase,metal,0,1.405,4.832,2.212,.043,.027,.010);
  layout.seats.forEach(s=>chair(s));
  const bay=group('WheelchairBay',root);bay.userData={role:'wheelchair',bounds:layout.zones.wheelchair};
  const bayFloor=mat('Wheelchair_floor_inset',0x53616a,.055,.86,{map:floor.map});
  box(bay,bayFloor,.704,.352,.445,.722,.005,1.5);
  for(const z of [-.23,1.12])for(const x of [.419,.978]){
    trim(bay,metal,x,.357,z,.112,.076,.011,.014,PI/2);
    box(bay,ink,x,.364,z,.071,.007,.032);
  }
  for(const s of [-1,1])box(bay,metal,.704+s*.361,.355,.445,.013,.005,1.5);
  for(const z of [-.30,1.193])box(bay,metal,.704,.355,z,.723,.005,.014);
  const chairSign=textured('Wheelchair_Bay_Notice',384,116,(c,w,h)=>{
    c.fillStyle='#1e5789';c.fillRect(0,0,w,h);c.fillStyle='#f3f7fa';c.textAlign='center';
    c.font='bold 41px "Yu Gothic",sans-serif';c.fillText('車いすスペース',w*.5,54,w*.94);
    c.font='21px Arial,sans-serif';c.fillText('WHEELCHAIR SPACE',w*.5,94);
  });
  face(bay,chairSign,1.151,1.306,1.034,.354,.108,-PI/2);
  for(const z of [-.307,1.215]){box(bay,ink,1.077,1.028,z,.095,.092,.136);box(bay,chrome,1.013,1.028,z,.036,.041,.062)}
  bend(bay,amber,[[1.122,.947,.813],[1.038,.955,.813],[.999,.995,.813],[.994,1.205,.813],[.994,1.251,.873],[.994,1.251,1.158],[1.015,1.232,1.190],[1.106,1.232,1.190]],.018);
  const prioritySign=label('Priority_Seat_Sign','優先席　 PRIORITY SEAT','#314c68','#ffffff',540,116);
  face(interior,prioritySign,-1.146,1.262,-.810,.451,.094,PI/2);
  serviceSigns.stopButton(bay,.994,1.183,.813,-PI/2,true);
  // Aisle grab rails, straps and stop requests.
  for(const s of [-1,1]){
    rod(interior,metal,[s*.517,2.381,-2.64],[s*.517,2.381,1.395],.022);
    bend(interior,metal,[[s*.517,2.381,1.395],[s*.502,2.381,1.475],[s*.260,2.381,1.779],[s*.223,2.381,1.868],[s*.223,2.381,1.953]],.022);
    rod(interior,metal,[s*.223,2.381,1.953],[s*.223,2.381,4.63],.022);
    for(const z of [-2.43,-.61,1.54,3.82]){
      const x=s*(z===-2.43&&s<0?.68:z<1?.54:z<3?.44:.255);
      const baseY=z<1?.35:z<3?.861:.848;
      rod(interior,amber,[x,baseY+.02,z],[x,2.05,z],.024);
      bend(interior,amber,[[x,2.05,z],[x,2.128,z],[x+s*.043,2.218,z],[x+s*.195,2.435,z],[x+s*.247,2.512,z],[x+s*.25,2.55,z]],.024);
      rod(interior,metal,[x+s*.25,2.53,z],[x+s*.25,2.69,z],.024);
      box(interior,chrome,x,baseY+.016,z,.106,.028,.112);
      rod(interior,metal,[x,baseY+.016,z],[x,baseY+.094,z],.033);
      rod(interior,metal,[x,1.482,z],[x,1.535,z],.031);
      serviceSigns.stopButton(interior,x,baseY+.97,z,-s*PI/2);

    }
    for(const z of [-2,-1.22,-.30,.63,1.37,2.32,3.15,4.09]){
      const x=s*(z>1.9?.223:.517);
      box(interior,bolster,x,2.304,z,.025,.151,.016);
      const rim=[[x,2.23,z-.017],[x,2.23,z+.017],[x,2.132,z+.080],[x,2.106,z+.069],[x,2.106,z-.069],[x,2.132,z-.080]];
      for(let i=0;i<rim.length;i++)rod(interior,lining,rim[i],rim[(i+1)%rim.length],.013);
    }
    for(const z of [-3.26,-1.25,.74,2.7,4.65]){
      box(interior,seatPanel,s*.713,2.659,z,.133,.038,1.54);
      box(interior,light,s*.713,2.634,z,.105,.025,1.48);
    }
  }
  // Radiused division panels at the centre door, and an entry hold rail below the window.
  for(const s of [-1,1]){
    const x=s*.70,z=s<0?1.504:-2.542;
    trim(interior,lining,x,.992,z,.587,.874,.055,.083);
    bend(interior,amber,[[x-s*.288,.603,z],[x-s*.288,1.26,z],[x-s*.279,1.417,z],[x-s*.202,1.454,z],[x+s*.208,1.454,z],[x+s*.281,1.402,z],[x+s*.284,1.316,z]],.021);
    rod(interior,metal,[x+s*.20,.378,z],[x+s*.20,.606,z],.024);
  }
  for(const side of [-1,1]){
    const x=side*1.123;
    for(const z of [-2.62,-.39,2.64,4.44]){
      bend(interior,amber,[[x,1.072,z-.416],[x-side*.051,1.092,z-.409],[x-side*.056,1.099,z-.355],[x-side*.056,1.099,z+.354],[x-side*.051,1.092,z+.411],[x,1.072,z+.421]],.014);
    }
  }
  for(const s of [-1,1]){
    box(interior,partition,s*.942,2.602,-.07,.328,.091,10.68,0,0,-s*.22);
    box(interior,lining,s*1.102,2.535,-.07,.191,.081,10.68,0,0,-s*.48);
    rod(interior,metal,[s*1.114,2.486,-5.08],[s*1.114,2.486,5.05],.011);
    if(!low)for(const z of [-3.8,-2.34,-.88,.58,2.04,3.5,4.93]){
      box(interior,metal,s*.91,2.558,z,.22,.02,.28);
      for(let j=0;j<4;j++)box(interior,floor,s*.91,2.541,z-.097+j*.061,.18,.012,.011);
    }
  }
  box(interior,partition,0,2.641,.05,.402,.064,9.64);
  for(const z of [-3.88,-2.09,-.30,1.49,3.28,4.76]){
    box(interior,seatPanel,0,2.607,z,.358,.021,.453);
    for(const side of [-1,1])for(let j=0;j<(low?4:9);j++)box(interior,ink,side*.103,2.594,z-.168+j*(low?.108:.041),.097,.013,.015);
    if(!low)for(const x of [-.58,.58])box(interior,partition,x,2.676,z-.522,.884,.013,.011);
  }
  chair({id:'Driver',position:[.682,.981,-4.306],width:.484,floorY:.432,kind:'driver'},true);
  const cab=group('Driver_enclosure',root),fare=group('Farebox',root,.035,0,-4.630),issue=group('TicketDispenser',root,-.979,0,-.074);
  group('FareboxMount',anchors,.035,1.32,-4.63);group('TicketMachineMount',anchors,-.979,1.079,-.074);
  trim(cab,partition,-.505,.787,-5.438,1.268,.855,.077,.036);
  trim(cab,bolster,-.506,1.197,-5.406,1.271,.080,.159,.023);
  trim(cab,floor,.729,.404,-4.577,.864,.113,1.275,.037);
  trim(cab,partition,.241,.708,-4.515,.091,.613,1.095,.040);
  bend(cab,amber,[[.242,.974,-3.988],[.242,1.128,-3.988],[.242,1.203,-4.040],[.242,1.210,-4.735],[.242,1.185,-4.812]],.019);
  // Driver screen behind the right-hand seat. Lower fascia protects the forward passenger section.
  trim(cab,partition,.741,.996,-3.802,.917,.420,.065,.040);
  trim(cab,windshield,.745,1.669,-3.795,.885,.940,.016,.031);
  for(const x of [.290,1.180])rod(cab,metal,[x,.440,-3.802],[x,2.192,-3.802],.020);
  bend(cab,metal,[[.290,2.160,-3.802],[.295,2.222,-3.802],[.341,2.249,-3.802],[1.14,2.249,-3.802],[1.18,2.219,-3.802],[1.18,2.172,-3.802]],.019);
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
  const equipmentFinish=mat('Fare_equipment_enamel',0xa8bfc6,.13,.42),faceplate=mat('Fare_reader_graphite',0x293842,.22,.39);
  const reader=mat('Reader_LCD',0x74c0be,.02,.24,{emissive:0x397272,emissiveIntensity:.27});
  trim(fare,ink,0,.407,0,.339,.098,.518,.035);
  trim(fare,equipmentFinish,0,.835,0,.378,.842,.552,.050);
  trim(fare,faceplate,0,1.187,.108,.399,.267,.366,.039,-.102);
  trim(fare,metal,0,1.302,-.032,.405,.103,.484,.028,-.102);
  trim(fare,ink,-.044,1.382,-.119,.221,.057,.218,.022,-.115);
  trim(fare,reader,-.044,1.412,-.108,.145,.014,.127,.006,-.115);
  trim(fare,bolster,.074,1.344,.084,.126,.028,.157,.012);
  box(fare,chrome,.074,1.362,.086,.082,.009,.114);
  box(fare,ink,.074,1.369,.086,.029,.007,.100);
  trim(fare,faceplate,.002,.937,.284,.297,.157,.032,.017);
  trim(fare,ink,.003,.957,.306,.219,.054,.014,.006);
  trim(fare,chrome,-.115,.742,.279,.054,.096,.024,.008);
  face(fare,label('Fare_customer','運賃・整理券','#233d4a','#fdf5dd'),.006,1.204,.308,.286,.081,0);
  face(fare,label('Fare_exchange','両 替','#637579','#f3f4e1'),.037,.873,.289,.148,.042,0);
  // Inclined ticket delivery face beside the middle door, including the throat and paper tongue.
  rod(issue,chrome,[0,.361,0],[0,1.028,0],.042);
  trim(issue,metal,0,.366,0,.159,.026,.164,.011);
  trim(issue,faceplate,0,1.067,0,.257,.358,.256,.052);
  trim(issue,equipmentFinish,0,1.109,.041,.281,.348,.227,.043);
  trim(issue,amber,0,1.242,.146,.258,.100,.043,.019);
  trim(issue,faceplate,0,1.088,.159,.208,.084,.032,.017);
  box(issue,ink,0,1.099,.178,.151,.029,.015);
  box(issue,lining,0,1.084,.197,.073,.040,.060,-.55);
  face(issue,label('Ticket_Label','整 理 券','#8b5129','#fff5e1'),0,1.242,.171,.223,.052,0);
  face(issue,label('Ticket_hint','お取りください','#d8e2dd','#26393b'),0,.990,.160,.219,.038,0);
  for(const z of [-5.201,-4.457])bend(cab,amber,[[-1.126,.474,z],[-1.022,.505,z],[-.947,.625,z],[-.947,1.196,z],[-.972,1.276,z],[-1.104,1.284,z]],.019);
  trim(cab,faceplate,.693,1.158,-5.059,.771,.209,.222,.062,-.095);
  for(const x of [.278,1.061]){
    trim(cab,faceplate,x,1.022,-4.892,.179,.089,.396,.033,-.12);
    for(let j=0;j<3;j++)box(cab,bolster,x,1.073,-5.007+j*.076,.093,.020,.044,-.12);
  }
  rod(cab,metal,[.816,.594,-4.813],[.816,.786,-4.721],.014);
  trim(cab,bolster,.816,.786,-4.721,.093,.025,.151,.011,-.63);
  trim(cab,gasket,.254,2.278,-4.902,.276,.144,.048,.025,0,-.220);
  trim(cab,chrome,.254,2.278,-4.872,.240,.112,.013,.006,0,-.220);
  function doorNotice(enter){
    return textured(enter?'Board_Green':'Exit_Red',256,144,(c,w,h)=>{
      c.fillStyle='#f5f2dd';c.fillRect(0,0,w,h);c.fillStyle=enter?'#235d4c':'#ab392f';
      c.fillRect(0,0,8,h);c.fillRect(8,0,w-8,5);
      c.font='bold 62px "Yu Gothic",sans-serif';c.fillText(enter?'↑入口':'⊖出口',16,81,221);
      c.fillStyle='#223337';c.font='bold 25px sans-serif';c.fillText(enter?'ENTRANCE':'EXIT',enter?84:100,122);
    });
  }
  face(structure,doorNotice(!spec?.frontEntry),-1.254,1.007,1.374,.274,.155,-PI/2);
  face(structure,doorNotice(!!spec?.frontEntry),-1.254,1.017,-4.133,.274,.155,-PI/2);
  // Completed buffers contain only parts sharing a material and a rigid reference frame.
  for(const [parent,materials] of shapes)for(const [m,a] of materials){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(a.norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setIndex(a.idx);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,m);mesh.name=parent.name+'_'+m.name;mesh.castShadow=!m.transparent;mesh.receiveShadow=true;parent.add(mesh);
  }
  const inspectionPaint=spec?TransitExteriorPaint(T,root,{paint},operatorId,low):null;
  const cameras={driver:[.67,1.772,-4.39],passenger:layout.views.seated.eye,aisle:layout.views.aisle.eye,aisleLook:layout.views.aisle.look,marking:[-6.30,1.21,-1.43],markingLook:[-1.22,1.44,-.71]};
  for(const k of ['driver','passenger','aisle','marking'])group('Camera_'+k,anchors,...cameras[k]);
  const meta={id:'hino-kv290q1-tokachi',category:'BUS',name:'日野ブルーリボン',operator:'十勝バス',variant:'QPG-KV290Q1 / 1601号車参考',length:11.28,width:2.49,height:3.185,wheelbase:6,cameras,passengerLook:layout.views.seated.look,aisleFov:layout.views.aisle.fov,markingFov:32,seats,layout,boarding:entrance,alighting:exit,doors:[entrance,exit],destinations:['60 広尾','60 帯広駅'],liveries:['1601 復刻色','一般色参考（試作）'],lod:low?'game':'high'};
  meta.stopButtons=serviceSigns.positions;
  if(spec){Object.assign(meta,{id:operatorId,operator:spec.name,name:spec.name+' '+spec.number,variant:spec.type,entry:spec.frontEntry?'front':'middle',payment:spec.frontEntry?'prepaid':'ticket',liveries:[spec.name+' 参考塗装','検査色']});
    if(spec.frontEntry){issue.visible=false;meta.boarding=layout.exit;meta.alighting=layout.entrance}
    meta.destinations=[spec.stops.at(-1),spec.stops[0]];
    if(spec.frontEntry)delete layout.equipment.ticketMachine;
    seat.color.setHex(spec.seat);TransitFleet.fitBus(root,meta,spec.short);
  }
  root.userData={...meta,units:'m',forward:'-Z',up:'+Y'};
  let lastPaint=-1;
  function update(state={}){
    const frontOpening=T.MathUtils.clamp(state.frontDoor??state.doors??0,0,1);
    const middleOpening=T.MathUtils.clamp(state.middleDoor??state.doors??0,0,1);
    frontDoors[0].rotation.y=frontOpening*1.46;frontDoors[1].rotation.y=-frontOpening*1.46;
    midDoor.position.x=-1.221+.106*Math.min(middleOpening*5,1);midDoor.position.z=(spec?.short?TransitFleet.shortZ(.59):.59)+middleOpening*1.16;
    for(const w of wheelParts){w.mount.rotation.y=w.axle?0:state.steer||0;w.spin.rotation.x=-(state.distance||0)/radius;}
    serviceSigns.update(spec?{...state,busService:{routeNumber:'試',destination:spec.stops.at(-1),nextStop:spec.stops[1],...state.busService,monitorProfile:state.busService?.monitorProfile??operatorId}}:state);
    const code=state.livery?1:0;
    if(code!==lastPaint){
      paint.color.setHex(code?0xffc51c:0xf6c72b);band.color.setHex(code?0xffc51c:0x2188b7);
      bumper.color.setHex(code?0xe8b725:0xa0a5a5);acShell.color.setHex(code?0x737c7c:0xe9bf2c);
      if(spec){paint.color.setHex(code?0xd7d9db:spec.body);band.color.setHex(spec.stripe);bumper.color.setHex(operatorId==='tokyu'||operatorId==='odakyu'?0x292e32:spec.skirt);acShell.color.setHex(0xe5e6e2);inspectionPaint(!!code)}
      lastPaint=code;
    }
    lamp.emissiveIntensity=state.lights?.93:.02;tail.emissiveIntensity=state.lights?.66:.07;light.emissiveIntensity=state.lights?1:.05;
  }
  update();return {root,meta,update};
};
