/* KiHa 261-1200 driving car. Metres; -Z leads. All shapes and signage drawn here. */
window.TransitModels = window.TransitModels || {};
window.TransitModels.rail = function buildRail(low = false) {
  const T = THREE, root = new T.Group();
  root.name = 'KiHa261_1200';
  const pi = Math.PI;
  function material(name, colour, metalness = 0, roughness = .55, extras = {}) {
    const m = new T.MeshStandardMaterial({color:colour, metalness, roughness,...extras});
    m.name = name;
    return m;
  }
  const body = material('Brushed_stainless',0xc6ccd0,.32,.44);
  const nose = material('Cab_pearl',0xf5f2ee,.18,.32);
  const band = material('Livery_side_band',0x623b97,.15,.35);
  const yellow = material('Livery_gangway_door',0xffda20,.13,.38);
  const frame = material('Window_gasket',0x202b33,.10,.42);
  const glass = material('Passenger_glass',0x91bbcb,.12,.22,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});
  const cabGlass = material('Cab_glazing',0x315469,.17,.18,{transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide});
  const steel = material('Aluminium',0xbabec3,.63,.36);
  const darkMetal = material('Undercarriage',0x42484b,.35,.62);
  const rubber = material('Rubber',0x25292a,0,.83);
  const wheelMetal = material('Wheel_tread',0x90979b,.72,.35);
  const fabric = material('Seat_plum',0x503c50,0,.91);
  const insert = material('Seat_wine',0x895766,0,.9);
  const linen = material('Headrest_cloth',0xeae5d9,0,.9);
  const trim = material('Cabin_warm_grey',0xd8d3c7,.03,.65);
  const floor = material('Carpet_grey',0x79766e,0,.92);
  const tile = material('Carpet_sand',0xb0a594,0,.9);
  const lamp = material('Cabin_light',0xfff3d2,0,.45,{emissive:0xffecd0,emissiveIntensity:.55});
  const headlamp = material('Headlight',0xfff8d9,.18,.26,{emissive:0xffe8b8,emissiveIntensity:.4});
  const red = material('Tail_lens',0xa0281c,.15,.24);
  const cube = new T.BoxGeometry(1,1,1);
  const drum = new T.CylinderGeometry(1,1,1,low ? 12 : 24);
  // A stitched pad with radiused corners and a sunken perimeter.
  const outline=new T.Shape();
  outline.moveTo(-.34,-.47);outline.lineTo(.34,-.47);outline.quadraticCurveTo(.47,-.47,.47,-.34);
  outline.lineTo(.47,.34);outline.quadraticCurveTo(.47,.47,.34,.47);outline.lineTo(-.34,.47);
  outline.quadraticCurveTo(-.47,.47,-.47,.34);outline.lineTo(-.47,-.34);outline.quadraticCurveTo(-.47,-.47,-.34,-.47);
  const pad=new T.ExtrudeGeometry(outline,{depth:.83,bevelEnabled:true,bevelSize:.03,bevelThickness:.085,bevelSegments:low?1:2,curveSegments:low?2:4});
  pad.translate(0,0,-.415);
  // Combine fixed surfaces by material inside each movable part; preserve pivots and anchors.
  const surfaces = new Map();
  const scratch = new T.Object3D(), normalMatrix = new T.Matrix3(), point = new T.Vector3();
  function surface(parent,geometry,mat,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0) {
    scratch.position.set(x,y,z); scratch.scale.set(sx,sy,sz); scratch.rotation.set(rx,ry,rz); scratch.updateMatrix();
    normalMatrix.getNormalMatrix(scratch.matrix);
    if (!surfaces.has(parent)) surfaces.set(parent,new Map());
    const palette = surfaces.get(parent);
    if (!palette.has(mat)) palette.set(mat,{p:[],n:[],uv:[],idx:[]});
    const data=palette.get(mat), {position,normal,uv}=geometry.attributes, offset=data.p.length/3;
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(scratch.matrix); data.p.push(point.x,point.y,point.z);
      point.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize(); data.n.push(point.x,point.y,point.z);
      data.uv.push(uv ? uv.getX(i):0, uv ? uv.getY(i):0);
    }
    const indices=geometry.index;
    for(let i=0;i<(indices ? indices.count:position.count);i++)data.idx.push(offset+(indices?indices.getX(i):i));
  }
  const box=(mat,x,y,z,w,h,l,parent=root,rx=0,ry=0,rz=0)=>surface(parent,cube,mat,x,y,z,w,h,l,rx,ry,rz);
  const cyl=(mat,x,y,z,r,h,parent=root,rx=0,rz=0)=>surface(parent,drum,mat,x,y,z,r,h,r,rx,0,rz);
  function quad(mat,a,b,c,d,parent=root) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();surface(parent,g,mat,0,0,0);
  }
  function triangle(mat,a,b,c){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));
    g.computeVertexNormals();surface(root,g,mat,0,0,0);
  }
  function marker(name,x,y,z,kind,parent=root) {
    const g=new T.Group();g.name=name;g.position.set(x,y,z);g.userData.role=kind;parent.add(g);return g;
  }
  function board(name,lines,fg,bg) {
    const cn=document.createElement('canvas');cn.width=512;cn.height=128;
    const ctx=cn.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=fg;ctx.font='600 63px "Yu Gothic", sans-serif';ctx.fillText(lines[0],256,45,494);
    ctx.font='500 28px sans-serif';ctx.fillText(lines[1],256,100,482);
    const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;map.name=name;
    return material(name,0xffffff,0,.6,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.37});
  }
  const signSets=[board('Tokachi_Obihiro',['とかち　帯広','TOKACHI   •   OBIHIRO'],'#f6d981','#19201f'),
                  board('Ozora_Kushiro',['おおぞら　釧路','OZORA   •   KUSHIRO'],'#b4e4ab','#17201f')];
  const signs=[];
  function sign(x,y,z,w,h,angle){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),signSets[0]);m.name='ServiceDisplay_'+signs.length;
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m);signs.push(m);
  }

  const doorPivots=[],axles=[],bogies=[];
  const sides=[-1,1], doorZ=[-7.06,7.22], carHalf=1.399;
  // Widen the floor beyond the step only in the fixed side sections.
  box(darkMetal,0,.988,.29,2.38,.21,20.17); box(floor,0,1.113,.32,2.48,.074,20.16);
  for(const side of sides){
    const wall=(mat,a,b,lo,hi,halfx=carHalf,w=.055)=>{
      box(mat,side*halfx,(lo+hi)/2,(a+b)/2,w,hi-lo,b-a);
    };
    const intervals=[[-7.76,-7.54],[-6.58,6.74],[7.70,10.44]];
    for(const [a,b] of intervals){
      wall(body,a,b,1.00,1.95);
      wall(band,a,b,1.691,1.776,1.431,.018);
      wall(steel,a,b,1.65,1.678,1.430,.016);
      box(floor,side*1.288,1.112,(a+b)/2,.18,.076,b-a);
    }
    wall(nose,-7.76,-6.55,3.00,3.31);wall(body,-6.55,10.44,3.00,3.31);
    wall(body,-7.76,10.44,3.31,3.45,1.37);
    // Broad fixed picture windows alternate with narrow reveal pillars.
    for(let j=0;j<7;j++){
      const z=-5.74+j*1.92;
      wall(frame,z-.873,z+.873,1.917,1.97);
      wall(frame,z-.873,z+.873,2.944,3.009);
      wall(glass,z-.835,z+.835,1.97,2.944,1.386,.007);
      for(const a of [-1,1])wall(frame,z+a*.855-.020,z+a*.855+.020,1.954,2.958);
      if(j<6)wall(body,z+.875,z+1.045,1.94,3.006);
      if(!low){wall(trim,z-.803,z+.803,1.886,1.938,1.334,.061);wall(trim,z+.889,z+1.030,1.94,3.006,1.359,.036);}
    }
    wall(body,6.655,6.74,1.94,3.006);
    wall(nose,-7.76,-7.54,1.94,3.006);
    wall(body,7.7,10.44,1.94,3.006);
    // The end saloon walls carry the passenger door pockets; sliding leaves are independent.
    for(let i=0;i<2;i++){
      const z=doorZ[i], sideName=side<0?'Left':'Right';
      const node=marker('Door_'+sideName+'_'+(i+1),side*1.397,0,z,'slidingDoor');
      doorPivots.push({node,z,side,travel:i===0?1:-1});
      box(nose,0,1.48,0,.060,.993,.929,node);
      box(nose,0,2.91,0,.060,.223,.929,node);
      for(const t of sides)box(nose,0,2.386,t*.329,.060,.833,.270,node);
      box(glass,0,2.386,0,.013,.805,.388,node);
      box(frame,0,2.797,0,.044,.021,.412,node);
      box(frame,0,1.972,0,.044,.02,.412,node);
      box(band,side*.034,1.735,0,.009,.084,.929,node);
      for(const t of sides)box(darkMetal,side*1.405,2.00,z+t*.473,.073,2.05,.016);
      box(darkMetal,side*1.404,3.03,z,.073,.03,.96);
      box(steel,side*1.323,.961,z,.24,.034,.927);
      marker('Boarding_'+sideName+'_'+(i+1),side*1.446,.978,z,'boarding');
      if(!low)box(yellow,side*1.434,.98,z,.016,.016,.929);
    }
    // A saloon wall and a pocket face close the far side of an open leaf.
    box(trim,side*1.29,2.06,-6.05,.048,1.78,.90);
    box(trim,side*1.29,2.06,6.21,.048,1.78,.90);
    box(steel,side*.96,2.94,.10,.70,.055,13.13);
    box(trim,side*.98,3.08,.10,.70,.23,13.13);
    box(lamp,side*.607,3.016,.10,.025,.037,13.13);
    for(const z of [-4.9,-1.6,1.6,4.9])box(darkMetal,side*.912,3.182,z,.71,.037,.042);
    box(frame,side*1.427,3.184,-5.78,.031,.211,.79);
    sign(side*1.445,3.184,-5.78,.755,.174,side*pi/2);
  }
  function endPanel(parent,z) {
    box(trim,.915,2.139,z,.88,1.978,.057,parent);
    box(trim,-.915,2.139,z,.88,1.978,.057,parent);
    box(trim,0,3.015,z,.97,.23,.057,parent);
  }
  endPanel(root,-6.55);endPanel(root,6.70);
  const saloonDoors=[];
  for(const z of [-6.55,6.70]){
    const leaf=marker('SaloonDoor_'+(z<0?'Front':'Rear'),0,0,z,'slidingDoor');
    saloonDoors.push(leaf);
    box(trim,.419,2.05,0,.064,1.80,.085,leaf);
    box(trim,-.419,2.05,0,.064,1.80,.085,leaf);
    box(trim,0,1.508,0,.799,.71,.061,leaf);
    box(glass,0,2.259,0,.789,.793,.010,leaf);
    box(trim,0,2.798,0,.799,.281,.061,leaf);
  }
  const saloonDisplay=board('Cabin_information',['次は　帯広','NEXT   OBIHIRO'],'#ffb64c','#19201f');
  const saloonDisplay2=board('Cabin_information_Kushiro',['次は　釧路','NEXT   KUSHIRO'],'#ffb64c','#19201f');
  const saloonSign=new T.Mesh(new T.PlaneGeometry(.71,.158),saloonDisplay);
  saloonSign.name='Saloon_information';saloonSign.position.set(0,3.031,-6.519);root.add(saloonSign);
  // Independent upholstered back, inset, anti-macassar, armrest, and underseat pedestal.
  const seats=[];
  for(let row=1;row<=14;row++){
    const z=-6.12+(row-1)*.96;
    for(const [idx,x] of [-1.025,-.553,.553,1.025].entries()){
      if(idx>=2&&(row===1||row===14))continue;
      const key='ABCD'[idx]+row;
      marker('Seat_'+key,x,1.59,z,'passengerSeat');seats.push([x,1.59,z]);
      box(darkMetal,x,1.32,z,.163,.34,.239);
      surface(root,low?cube:pad,fabric,x,1.528,z,.443,.461,.159,pi/2);
      surface(root,low?cube:pad,fabric,x,1.915,z+.187,.444,.755,.132,.128);
      surface(root,low?cube:pad,insert,x,1.893,z+.109,.368,.537,.044,.128);
      surface(root,low?cube:pad,linen,x,2.141,z+.134,.291,.241,.047,.128);
      if(!low){
        for(const s of sides){
          surface(root,pad,fabric,x+s*.184,2.102,z+.122,.078,.345,.105,.121);
          box(trim,x+s*.222,1.692,z,.037,.066,.318);
        }
        box(trim,x,1.99,z+.271,.298,.240,.027,root,.128);
        box(darkMetal,x,2.103,z+.291,.054,.024,.028,root,.128);
      }
    }
  }
  // A diamond runner follows the official ordinary-car interior reference.
  for(let j=0;j<25;j++)box(tile,0,1.151,-6.25+j*.53,.37,.002,.37,root,0,pi/4);
  box(trim,0,3.312,1.18,2.73,.048,18.50);
  box(lamp,0,3.270,.12,.095,.024,13.12);
  // Slightly crowned roof with separate eaves and HVAC intake housings.
  const roofSect=[[-1.399,3.31],[-1.385,3.436],[-1.291,3.551],[-.96,3.627],[0,3.662],
                 [.96,3.627],[1.291,3.551],[1.385,3.436],[1.399,3.31]];
  for(let i=1;i<roofSect.length;i++){
    const [x1,y1]=roofSect[i-1],[x2,y2]=roofSect[i];
    quad(body,[x1,y1,-7.76],[x1,y1,10.44],[x2,y2,10.44],[x2,y2,-7.76]);
  }
  for(const z of [-2.9,3.0]){
    box(steel,0,3.72,z,1.74,.183,3.11);
    box(darkMetal,0,3.815,z,1.42,.017,2.59);
    for(let i=0;i<(low?7:20);i++)box(steel,0,3.828,z-1.23+i*2.46/(low?6:19),1.45,.022,.044);
  }
  for(const side of sides)box(darkMetal,side*1.40,3.323,1.35,.035,.034,18.2);

  // Cross-sections at successive heights taper the cab over both front corners.
  // Each strip consists of a flat gangway panel, swept cab shoulders and the side return.
  const cabRings=[
    [.57,-10.11,.39,-9.57,1.08],[.90,-10.46,.456,-9.70,1.29],
    [1.10,-10.55,.465,-9.77,1.379],[2.32,-10.55,.466,-9.83,1.397],
    [3.01,-10.45,.453,-9.68,1.381],[3.21,-10.32,.438,-9.51,1.365],
    [3.67,-9.93,.342,-9.02,1.230],[3.82,-9.65,.25,-8.81,1.02]
  ];
  function ring([y,zf,half,zs,ws]) {
    const a=[[half,y,zf],[half+(ws-half)*.52,y,zf+(zs-zf)*.24],[ws-.074,y,zf+(zs-zf)*.64],[ws,y,zs],[ws,y,-7.76]];
    return [...a.slice().reverse().map(([x,y,z])=>[-x,y,z]),...a];
  }
  cabRings.forEach((r,i)=>{
    if(i===0)return;
    const bottom=ring(cabRings[i-1]),top=ring(r);
    for(let n=0;n<bottom.length-1;n++){
      const mat=i===6?cabGlass:i===7?frame:i<3?band:nose;
      quad(mat,bottom[n],top[n],top[n+1],bottom[n+1]);
    }
  });
  const cap=ring(cabRings[7]);
  const cabTop=material('Cab_roof',0xe9e7e2,.18,.4,{side:T.DoubleSide});
  for(let k=0;k<cap.length;k++)triangle(cabTop,[0,3.84,-8.49],cap[(k+1)%cap.length],cap[k]);
  // Fair the raised driving cab into the lower passenger roof.
  for(const s of sides){
    quad(cabTop,[0,3.84,-7.77],[s*1.02,3.82,-7.77],[s*1.27,3.55,-6.35],[0,3.662,-6.35]);
    quad(cabTop,[s*1.02,3.82,-7.77],[s*1.37,3.31,-7.77],[s*1.397,3.31,-6.35],[s*1.27,3.55,-6.35]);
  }
  box(frame,0,3.85,-9.24,.346,.18,.51,root,-.12);
  for(const x of [-.077,.077])cyl(headlamp,x,3.899,-9.501,.055,.025,root,pi/2);
  for(const side of sides){
    // Window mullions fitted to the splayed windshield.
    for(const index of side<0?[1,3]:[6,8]){
      const p=ring(cabRings[5])[index],q=ring(cabRings[6])[index];
      quad(frame,[p[0]-.020,p[1],p[2]-.012],[q[0]-.020,q[1],q[2]-.012],[q[0]+.020,q[1],q[2]-.012],[p[0]+.020,p[1],p[2]-.012]);
    }
    // Wrapped diagonal band below the windshield.
    // Interpolate the sampled skin at the decal's height so the stripe hugs the nose.
    const shellX=(z,y)=>{
      const i=cabRings.findIndex(r=>r[0]>=y);
      const f=(y-cabRings[i-1][0])/(cabRings[i][0]-cabRings[i-1][0]);
      const a=ring(cabRings[i-1]).slice(5),b=ring(cabRings[i]).slice(5);
      const section=a.map((p,k)=>[p[0]+f*(b[k][0]-p[0]),p[2]+f*(b[k][2]-p[2])]);
      for(let k=1;k<section.length;k++)if(z<=section[k][1]){
        const [x0,z0]=section[k-1],[x1,z1]=section[k];
        return x0+(x1-x0)*Math.max(0,Math.min(1,(z-z0)/(z1-z0)));
      }
      return section[section.length-1][0];
    };
    const stripe=([z,lo,hi])=>[[side*(shellX(z,lo)+.009),lo,z],[side*(shellX(z,hi)+.009),hi,z]];
    const points=[[-7.74,1.69,1.776],[-8.30,1.65,1.74],[-8.74,1.53,1.68],
      [-9.40,1.04,1.40],[-9.76,.94,1.25],[-10.21,.91,1.18],[-10.42,.93,1.16]];
    band.side=T.DoubleSide;
    for(let j=1;j<points.length;j++){
      let [a,b]=stripe(points[j-1]);
      for(let k=1;k<=8;k++){
        const [c,d]=stripe(points[j-1].map((value,n)=>value+(points[j][n]-value)*k/8));
        quad(band,a,b,d,c);a=c;b=d;
      }
    }
    box(frame,side*1.405,2.675,-8.14,.04,.713,.312);
    box(cabGlass,side*1.432,2.68,-8.14,.009,.648,.249);
    cyl(steel,side*1.446,1.69,-8.42,.0115,.298);
    for(const y of [1.552,1.828])box(steel,side*1.419,y,-8.42,.052,.024,.025);
    box(frame,side*.82,1.96,-10.445,.24,.365,.068,root,0,-side*.26);
    for(const y of [1.88,2.037])cyl(headlamp,side*.82,y,-10.486,.073,.035,root,pi/2);
    cyl(red,side*.95,3.194,-10.114,.044,.043,root,pi/2);
  }
  // Movable front gangway is modelled closed; the yellow leaf has two recessed openings.
  const faceZ=-10.564;
  box(frame,0,2.14,faceZ,.900,2.094,.029);
  box(yellow,0,2.14,faceZ-.024,.805,2.046,.026);
  box(frame,0,2.635,faceZ-.047,.42,.474,.018);
  box(cabGlass,0,2.635,faceZ-.059,.372,.420,.012);
  box(frame,0,1.666,faceZ-.048,.526,.262,.020);
  sign(0,1.666,faceZ-.062,.496,.227,pi);
  box(steel,-.309,2.018,faceZ-.053,.067,.027,.022);
  for(const x of [-.4,.4])box(frame,x,3.199,-10.339,.045,.234,.05,root,-.62);
  box(darkMetal,0,2.995,-9.70,1.78,.16,.487);
  const gauges=board('Cab_instruments',['0      0      0','km/h      kPa      rpm'],'#c9cbbb','#192126');
  const dash=new T.Mesh(new T.PlaneGeometry(.49,.121),gauges);dash.name='Cab_instrument_face';dash.position.set(-.62,3.089,-9.623);dash.rotation.x=-.83;root.add(dash);
  if(!low){
    box(frame,-.18,3.079,-9.614,.092,.036,.16);
    cyl(frame,-.18,3.166,-9.61,.020,.156);
    box(rubber,-.18,3.24,-9.61,.102,.029,.042);
  }
  box(fabric,-.66,2.51,-8.86,.47,.14,.44);
  box(fabric,-.66,2.79,-8.67,.47,.51,.10);
  box(darkMetal,0,.738,-10.455,1.49,.244,.257);
  box(darkMetal,0,.833,-10.64,.325,.181,.390);
  marker('CouplerFront',0,.83,-10.835,'coupler');
  box(nose,0,2.18,10.406,2.76,2.36,.077);
  for(const x of [-.512,.512])box(rubber,x,2.07,10.553,.087,1.87,.187);
  box(rubber,0,3.02,10.553,1.11,.080,.187);
  box(frame,0,2.10,10.459,.952,1.85,.027);
  box(darkMetal,0,.831,10.62,.347,.176,.430);
  marker('CouplerRear',0,.83,10.835,'coupler');
  // Axles pivot in each two-axle bogie. Real train wheel diameter is 810 mm.
  for(const s of sides){
    const truck=marker('Bogie_'+(s<0?'Front':'Rear'),0,0,s*7.20,'bogie');
    bogies.push(truck);
    box(darkMetal,0,.61,0,1.85,.25,1.71,truck);
    for(const t of sides){
      const axle=marker('Wheelset_'+(s<0?'F':'R')+(t<0?'1':'2'),0,.405,t*1.05,'wheelset',truck);
      axles.push(axle);
      cyl(darkMetal,0,0,0,.096,1.42,axle,0,pi/2);
      for(const side of sides){
        cyl(wheelMetal,side*.566,0,0,.405,.088,axle,0,pi/2);
        cyl(darkMetal,side*.612,0,0,.315,.042,axle,0,pi/2);
        if(!low){
          cyl(steel,side*.639,0,0,.12,.024,axle,0,pi/2);
          for(let j=0;j<6;j++)cyl(steel,side*.638,.203*Math.sin(j*pi/3),.203*Math.cos(j*pi/3),.019,.012,axle,0,pi/2);
        }
        box(darkMetal,side*.847,.54,t*.85,.154,.18,.71,truck);
        cyl(rubber,side*.88,.683,t*.67,.153,.174,truck);
        cyl(darkMetal,side*.831,.428,t*1.05,.14,.178,truck,0,pi/2);
      }
    }
  }
  for(const z of [-3.95,3.90]){
    box(darkMetal,0,.628,z,1.65,.563,2.11);
    for(const side of sides){
      box(steel,side*.857,.593,z,.052,.385,1.23);
      if(!low)for(let j=0;j<11;j++)box(darkMetal,side*.898,.593,z-.53+j*.105,.022,.294,.039);
    }
  }
  box(darkMetal,0,.543,0,2.006,.491,3.46);
  const cameraPos={driver:[-.64,3.38,-8.88],passenger:[-.550,2.375,-.466]};
  for(const [k,v] of Object.entries(cameraPos))marker('Camera_'+k,...v,'camera');
  for(const [parent,palette] of surfaces)for(const [mat,buffers] of palette){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(buffers.p,3));
    geom.setAttribute('normal',new T.Float32BufferAttribute(buffers.n,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(buffers.uv,2));
    geom.setIndex(buffers.idx);geom.computeBoundingSphere();
    const mesh=new T.Mesh(geom,mat);mesh.name=parent.name+'_'+mat.name;mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;parent.add(mesh);
  }
  cube.dispose();drum.dispose();pad.dispose();
  const meta={id:'kiha261-1200',category:'RAIL',name:'キハ261系1000番台',variant:'キハ261形1200番台／普通車先頭車',
    length:21.67,width:2.915,height:3.97,railGauge:1.067,bogieCentres:[-7.2,7.2],wheelRadius:.405,
    seats,doorCentres:doorZ,cameras:cameraPos,passengerLook:[-2.08,2.30,-4.1],couplers:[[0,.83,-10.835],[0,.83,10.835]],
    liveries:['新塗色を参照','オリジナル・青緑'],destinations:['とかち　帯広','おおぞら　釧路']};
  root.userData.vehicle=meta;
  let lastLivery=-1,lastDestination=-1;
  function update(state={}){
    const open=T.MathUtils.clamp(Number(state.doors)||0,0,1);
    const side=state.platformSide===1?1:-1;
    for(const d of doorPivots){const t=side===d.side?open:0;d.node.position.z=d.z+d.travel*.987*t;d.node.position.x=d.side*(1.397-.091*Math.min(1,t*5));}
    for(const d of saloonDoors)d.position.x=.89*open;
    for(const axle of axles)axle.rotation.x=-(state.distance||0)/.405;
    const yaw=T.MathUtils.clamp(state.steer||0,-.16,.16);
    bogies[0].rotation.y=yaw;bogies[1].rotation.y=-yaw;
    const scheme=state.livery?1:0;
    if(scheme!==lastLivery){band.color.setHex(scheme?0x046469:0x623b97);yellow.color.setHex(scheme?0x9cd6ce:0xffda20);lastLivery=scheme;}
    const dest=state.destination?1:0;
    if(dest!==lastDestination){
      for(const m of signs)m.material=signSets[dest];
      saloonSign.material=dest?saloonDisplay2:saloonDisplay;lastDestination=dest;
    }
    lamp.emissiveIntensity=state.lights?1.6:.17;headlamp.emissiveIntensity=state.lights?2:.25;
  }
  update();
  return {root,meta,update};
};
