/* KiHa 261-1200 driving car. Metres; -Z leads. All shapes and signage drawn here. */
window.TransitModels = window.TransitModels || {};
window.TransitModels.rail = function buildRail(low = false, variant = '') {
  const middle=variant.startsWith('middle'),greenCar=variant==='green';
  const T = THREE, root = new T.Group();
  root.name = middle?'KiHa260_'+variant.slice(-4):greenCar?'KiRo261_1100':'KiHa261_1200';
  const pi = Math.PI;
  function material(name, colour, metalness = 0, roughness = .55, extras = {}) {
    const m = new T.MeshStandardMaterial({color:colour, metalness, roughness,...extras});
    m.name = name;
    return m;
  }
  // The mesh uses the same paint slots in the station, in exported assets and in both eras.
  const finishes = [
    {name:'新塗装・白／紫', cab:0xf0efed,door:0xf2f1ed,gangway:0xf2cb23,band:0x7749b4,edge:0xabb1ba,lower:0x6742a7},
    {name:'旧塗装・スーパーとかち', cab:0x677ccd,door:0xbfc2c4,gangway:0x6075c1,band:0xbabec1,edge:0xbabec1,lower:0x677ccd}
  ];
  function painted(name,base) {
    const m=new T.MeshPhysicalMaterial({color:base,metalness:.15,roughness:.28,clearcoat:.85,clearcoatRoughness:.18});
    m.name=name;return m;
  }
  const body = material('Brushed_stainless',0xbabec1,.77,.35);
  // Grain is generated from independent fixed scanlines. Store it as a linear roughness texture.
  function brushedFinish() {
    const cn=document.createElement('canvas');cn.width=128;cn.height=128;
    const ctx=cn.getContext('2d'),im=ctx.createImageData(128,128);
    let seed=261;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    for(let y=0;y<128;y++){
      const stripe=181+49*rnd();
      for(let x=0;x<128;x++){
        const v=Math.round(stripe+18*rnd()),i=4*(128*y+x);
        im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;
      }
    }
    ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(cn);
    tex.name='Procedural_brushed_stainless_roughness';return tex;
  }
  body.roughness=.47;body.roughnessMap=brushedFinish();
  const nose = painted('Cab_enamel',finishes[0].cab);
  const skirt = painted('Cab_lower_paint',finishes[0].lower);
  const doorPaint = painted('Door_enamel',finishes[0].door);
  const band = painted('Livery_side_band',finishes[0].band);
  const edgePaint = painted('Side_silver_ribbon',finishes[0].edge);
  const cabBand=painted('Cab_band',finishes[0].band),cabEdge=painted('Cab_silver_edge',finishes[0].edge);
  const cabCrown=material('Cab_roof_gloss',0x142733,.26,.21);
  const yellow = painted('Livery_gangway_door',finishes[0].gangway);
  const green = painted('Historical_green_panel',0x86b647);
  const orange = painted('Historical_orange_door',0xf19537);
  const nosing=material('Threshold_safety',0xe4bf54,.16,.57);
  const frame = material('Window_gasket',0x242b30,.08,.56);
  const glass = material('Passenger_glass',0x6799ac,.20,.14,{transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
  const cabGlass = material('Cab_glazing',0x223c49,.18,.14,{transparent:true,opacity:.77,depthWrite:false,side:T.DoubleSide});
  const steel = material('Aluminium',0xc0c5c8,.64,.39);
  const darkMetal = material('Undercarriage',0x42484b,.35,.62);
  const rubber = material('Rubber',0x25292a,0,.83);
  const wheelMetal = material('Wheel_tread',0x90979b,.72,.35);
  function upholsteryTexture(){
    const c=document.createElement('canvas');c.width=96;c.height=96;
    const ctx=c.getContext('2d'),im=ctx.createImageData(96,96);
    let seed=612;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const i=(96*y+x)*4,warp=((x+Math.floor(y/3))%3===0)?12:0;
      const thread=205+warp+28*random();
      im.data[i]=thread;im.data[i+1]=thread;im.data[i+2]=Math.min(255,thread+5);im.data[i+3]=255;
    }
    ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.name='Original_moquette_weave';
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,6);return tex;
  }
  const fabric=material('Indigo_moquette',0x3c5094,0,.96,{map:upholsteryTexture()});
  const cabSeat=material('Cab_seat_cloth',0x503c50,0,.91);
  const linen=material('Linen_headrest_cover',0xf8f6e9,0,.94);
  // Original linen grain, stitching and shallow creases, shared by exports and the live models.
  {
    const size=128,c=document.createElement('canvas'),normalCanvas=document.createElement('canvas');
    c.width=c.height=normalCanvas.width=normalCanvas.height=size;
    const ctx=c.getContext('2d'),normalCtx=normalCanvas.getContext('2d');
    const color=ctx.createImageData(size,size),normal=normalCtx.createImageData(size,size);
    function relief(u,v){
      const wave=Math.cos(22*u+3*Math.sin(v*8))*Math.exp(-8*(v-.31)**2);
      const diagonal=Math.sin(25*v+7*u)*Math.exp(-38*(u-.64+.18*Math.sin(v*6))**2);
      return .52*wave+.48*diagonal+.25*Math.cos(u*46-v*22);
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size,v=1-y/size,i=4*(y*size+x),du=relief(u+.005,v)-relief(u-.005,v),dv=relief(u,v+.005)-relief(u,v-.005);
      const seam=Math.min(Math.abs(v-.211),Math.abs(v-.789))<.004?6:0;
      const shade=241+5*relief(u,v)+1.6*((x%2)+(y%2))-seam;
      color.data.set([shade,shade,shade-2,255],i);
      normal.data.set([128-101*du,128-93*dv,250,255],i);
    }
    ctx.putImageData(color,0,0);normalCtx.putImageData(normal,0,0);
    linen.map=new T.CanvasTexture(c);linen.map.colorSpace=T.SRGBColorSpace;linen.map.name='Original_linen_weave_hem';
    linen.normalMap=new T.CanvasTexture(normalCanvas);linen.normalMap.name='Original_linen_shallow_folds';
  }
  const trim=material('Warm_ivory_lining',0xe7e1c9,.025,.64);
  const ceiling=material('Cream_ceiling',0xf7efd5,.035,.69);
  const spine=material('Centre_ceiling_panel',0xa79f8d,.23,.66);
  const bulkhead=material('Honey_gold_partition',0xd1a735,.06,.54);
  const join=material('Warm_panel_joint',0x91836e,.12,.56);
  const rack=material('Brushed_luggage_rack',0xb5b6af,.60,.34);
  const shoulder=material('Cast_shoulder_grip',0xa9ada1,.48,.40);
  const floor=material('Deck_floor',0x918875,0,.90);
  const tile=material('Buff_diagonal_tile',0xf0dfad,0,.79);
  // A seamless two-colour, diagonal square repeat spans the floor rather than hovering over it.
  {
    const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
    ctx.fillStyle='#b1a992';ctx.fillRect(0,0,128,128);ctx.fillStyle='#eeead5';
    ctx.beginPath();ctx.moveTo(64,0);ctx.lineTo(128,64);ctx.lineTo(64,128);ctx.lineTo(0,64);ctx.closePath();ctx.fill();
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.name='Original_diagonal_floor';
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1,15.63);tile.map=tex;
  }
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
  const oldSignSets=[
    board('Super_Tokachi_Obihiro',['スーパーとかち　帯広','SUPER TOKACHI  /  OBIHIRO'],'#ffc781','#1b2424'),
    board('Super_Tokachi_Sapporo',['スーパーとかち　札幌','SUPER TOKACHI  /  SAPPORO'],'#ffc781','#1b2424')];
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
      wall(edgePaint,a,b,1.65,1.678,1.430,.016);
      box(floor,side*1.288,1.112,(a+b)/2,.18,.076,b-a);
    }
    wall(middle?body:nose,-7.76,-6.55,3.00,3.31);wall(body,-6.55,10.44,3.00,3.31);
    wall(body,-7.76,10.44,3.31,3.45,1.37);
    // Broad fixed picture windows alternate with narrow reveal pillars.
    for(let j=0;j<7;j++){
      const z=-5.74+j*1.92;
      wall(frame,z-.873,z+.873,1.917,1.97);
      wall(frame,z-.873,z+.873,2.944,3.009);
      const gx=side*1.395;
      quad(glass,[gx,1.97,z-.835],[gx,1.97,z+.835],[gx,2.944,z+.835],[gx,2.944,z-.835]);
      // Radiused rubber inserts close the corners of the real picture-window opening.
      for(const sz of sides)for(const sy of sides){
        const r=.096,cz=z+sz*(.835-r),cy=sy<0?1.97+r:2.944-r;
        const corner=[side*1.427,cy+sy*r,cz+sz*r];
        for(let k=0;k<5;k++){
          const rim=a=>[side*1.427,cy+sy*r*Math.cos(a),cz+sz*r*Math.sin(a)];
          const a=rim(k*pi/10),b=rim((k+1)*pi/10);
          if(side*sz*sy>0)triangle(frame,corner,b,a);else triangle(frame,corner,a,b);
        }
      }
      for(const a of [-1,1])wall(frame,z+a*.855-.020,z+a*.855+.020,1.954,2.958);
      if(j<6)wall(body,z+.875,z+1.045,1.94,3.006);
      wall(trim,z-.873,z+.873,2.891,2.979,1.343,.071);
      wall(rack,z-.804,z+.804,1.935,1.958,1.344,.042);
      if(!low){
        wall(trim,z-.803,z+.803,1.886,1.938,1.334,.061);wall(trim,z+.889,z+1.030,1.94,3.006,1.359,.036);
        for(const k of [-1,1])wall(rack,z+k*.843-.010,z+k*.843+.010,1.962,2.910,1.351,.033);
      }
    }
    wall(body,6.655,6.74,1.94,3.006);
    wall(middle?body:nose,-7.76,-7.54,1.94,3.006);
    wall(body,7.7,10.44,1.94,3.006);
    // The end saloon walls carry the passenger door pockets; sliding leaves are independent.
    for(let i=0;i<2;i++){
      const z=doorZ[i], sideName=side<0?'Left':'Right';
      const node=marker('Door_'+sideName+'_'+(i+1),side*1.397,0,z,'slidingDoor');
      doorPivots.push({node,z,side,travel:i===0?1:-1});
      box(doorPaint,0,1.48,0,.060,.993,.929,node);
      box(doorPaint,0,2.91,0,.060,.223,.929,node);
      for(const t of sides)box(doorPaint,0,2.386,t*.329,.060,.833,.270,node);
      box(glass,0,2.386,0,.013,.805,.388,node);
      box(frame,0,2.797,0,.044,.021,.412,node);
      box(frame,0,1.972,0,.044,.02,.412,node);
      box(band,side*.034,1.735,0,.009,.084,.929,node);
      for(const t of sides)box(darkMetal,side*1.405,2.00,z+t*.473,.073,2.05,.016);
      box(darkMetal,side*1.404,3.03,z,.073,.03,.96);
      box(steel,side*1.323,.961,z,.24,.034,.927);
      if(!low){
        for(const t of sides){
          cyl(steel,side*1.22,1.90,z+t*.39,.014,.77);
          box(steel,side*1.271,2.256,z+t*.39,.11,.028,.029);
          box(steel,side*1.271,1.543,z+t*.39,.11,.028,.029);
        }
        box(nosing,side*1.223,1.15,z,.032,.02,.925);
        for(let step=0;step<7;step++)box(rubber,side*(1.235+.027*step),.983,z,.009,.008,.89);
      }
      // Short vertical entrance marks identify the pre-2015 colour blocking.
      box(green,side*1.438,2.205,z+.51,.012,2.37,.074);
      box(orange,side*.040,2.633,-.329,.010,.72,.220,node);
      marker('Boarding_'+sideName+'_'+(i+1),side*1.446,.978,z,'boarding');
      if(!low)box(nosing,side*1.434,.98,z,.016,.016,.929);
    }
    // A saloon wall and a pocket face close the far side of an open leaf.
    box(trim,side*1.29,2.06,-6.05,.048,1.78,.90);
    box(trim,side*1.29,2.06,6.21,.048,1.78,.90);
    // A shallow open rack allows the cream ceiling to remain visible above the glazing.
    for(const x of [ .75,.87,.98,1.10,1.23,1.32 ]){
      cyl(rack,side*x,2.947+(x-.75)*.064,.07,x===.75?.028:.013,13.06,root,pi/2);
    }
    for(let j=0;j<8;j++){
      const z=-6.26+j*1.83;
      box(rack,side*1.047,2.954,z,.592,.035,.045,root,0,0,side*.064);
      box(rack,side*1.31,3.020,z,.044,.162,.055,root,0,0,-side*.18);
      if(!low)box(shoulder,side*.786,2.932,z,.053,.055,.078);
    }
    box(rack,side*.743,2.934,.07,.046,.074,13.07);
    box(rack,side*.798,2.931,.07,.111,.025,13.07,root,0,0,side*.14);
    box(lamp,side*1.279,3.011,.07,.056,.018,13.07);
    // A coved lining, tapered toward the side window head, with thin longitudinal lens panels.
    const lining=[[1.362,2.972],[1.303,3.072],[1.19,3.148],[1.01,3.206],[.75,3.241],[.34,3.263]];
    for(let k=0;k<lining.length-1;k++){
      const [a,ay]=lining[k],[b,by]=lining[k+1];
      const points=[[side*a,ay,-6.51],[side*a,ay,6.66],[side*b,by,6.66],[side*b,by,-6.51]];
      if(side<0)points.reverse();quad(ceiling,...points);
    }
    for(let j=0;j<8;j++){
      const z=-5.69+j*1.62;
      box(rack,side*.378,3.238,z,.148,.024,1.602);
      box(lamp,side*.380,3.221,z,.090,.012,1.532);
      if(!low){
        box(trim,side*.885,3.213,z,.225,.022,.318,root,0,0,-side*.092);
        for(let k=0;k<8;k++)box(join,side*.885,3.200,z-.124+k*.034,.171,.014,.008,root,0,0,-side*.092);
      }
    }
    box(frame,side*1.427,3.184,-5.78,.031,.211,.79);
    sign(side*1.445,3.184,-5.78,.755,.174,side*pi/2);
  }
  const endPositions=[-6.55,6.70],saloonDoors=[],saloonSigns=[];
  const saloonDisplay=board('Cabin_information',['次は　帯広','NEXT   OBIHIRO'],'#ff6246','#222625');
  const saloonDisplay2=board('Cabin_information_Kushiro',['次は　釧路','NEXT   KUSHIRO'],'#ff6246','#222625');
  const nextSapporo=board('Saloon_Sapporo',['次は　札幌','NEXT   SAPPORO'],'#ff6246','#222625');
  const notice=board('Interior_guide',['車内のご案内','SEATS    /    DECK'],'#ffffff','#207f98');
  for(const m of [saloonDisplay,saloonDisplay2,nextSapporo,notice]){m.roughness=1;m.envMapIntensity=.1}
  for(const z of endPositions){
    const inner=z<0?1:-1;
    for(const side of sides){
      box(bulkhead,side*.914,2.158,z,.890,2.016,.073);
      box(join,side*.462,2.023,z+inner*.039,.014,1.746,.014);
      if(!low){
        box(join,side*1.241,2.158,z+inner*.037,.006,2.016,.012);
        box(rack,side*.921,1.188,z+inner*.040,.871,.068,.015);
      }
    }
    box(bulkhead,0,3.105,z,.966,.283,.073);
    box(frame,0,3.071,z+inner*.047,2.55,.232,.044);
    box(trim,0,3.245,z,2.64,.12,.08);
    const display=new T.Mesh(new T.PlaneGeometry(.808,.153),saloonDisplay);
    display.name=z<0?'Saloon_information':'Saloon_information_rear';
    display.position.set(0,3.072,z+inner*.072);display.rotation.y=z<0?0:pi;
    root.add(display);saloonSigns.push(display);
    const leaf=marker('SaloonDoor_'+(z<0?'Front':'Rear'),0,0,z,'slidingDoor');saloonDoors.push(leaf);
    // Narrow safety glazing is fitted to the moving leaf. Both reveals lead into the deck.
    for(const side of sides)box(bulkhead,side*.275,2.055,0,.331,1.815,.054,leaf);
    box(bulkhead,0,1.300,0,.221,.30,.054,leaf);
    for(const sy of [-1,1])box(frame,0,2.186+sy*.712,0,.204,.015,.038,leaf);
    box(glass,0,2.186,inner*.025,.180,1.412,.009,leaf);
    // The dark gasket frames clear glazing on both faces; keep the view into the deck open.
    const gasketWidth=.014;
    for(const s of sides)box(frame,s*.098,2.186,inner*.028,gasketWidth,1.428,.012,leaf);
    box(bulkhead,0,2.94,0,.221,.05,.054,leaf);
    if(!low){
      box(shoulder,.362,2.037,inner*.038,.052,.132,.026,leaf);
      box(frame,-inner*.94,2.37,z+inner*.041,.395,.285,.02);
      box(trim,inner*.94,2.37,z+inner*.042,.408,.300,.02);
        const guide=new T.Mesh(new T.PlaneGeometry(.371,.247),notice);
        guide.name='Seat_guide_'+(z<0?'front':'rear');guide.rotation.y=z<0?0:pi;
        guide.position.set(inner*.94,2.37,z+inner*.054);root.add(guide);
    }
  }
  // Both fabric and antimacassar use one rounded, reclining saddle-shaped back profile.
  // The linen front apron passes over the crown and stops higher on the rear face.
  const profile=[
    [1.647,-.028,.194],[1.702,-.064,.207],[1.84,-.073,.216],[1.978,-.08,.219],
    [2.101,-.074,.221],[2.216,-.066,.220],[2.285,-.051,.211],[2.32,-.027,.204],
    [2.329,0,.200],[2.321,.027,.204],[2.305,.051,.209],[2.267,.066,.215],
    [2.167,.069,.217],[2.02,.069,.217],[1.72,.056,.206],[1.647,.032,.194]
  ];
  const columns=low?[-1,-.70,0,.70,1]:[-1,-.86,-.70,-.5,-.25,0,.25,.5,.70,.86,1];
  const rings=low?[0,1,3,5,6,8,10,12,14,15]:profile.map((_,i)=>i);
  const vertices=[],uv=[],blueFaces=[],linenFaces=[];
  for(const row of rings){
    const [y,z,w]=profile[row];
    for(const u of columns){
      const crown=T.MathUtils.smoothstep(y,2.14,2.31);
      const apron=Math.max(0,1-(u/.70)**2);
      const hem=row===3?-.011*apron:0;
      const fold=(row>=3&&row<=12)?apron*.005*Math.sin(u*10+.42*row):0;
      const y1=y-.025*crown*Math.pow(Math.abs(u),3)+hem;
      const z1=.188+.136*(y-1.9)+z*(1-.43*Math.pow(Math.abs(u),4))+fold;
      vertices.push(w*u,y1,z1);uv.push((u+1)/2,row/(profile.length-1));
    }
  }
  const width=columns.length;
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<width-1;i++){
    const a=j*width+i,b=a+width;
    const covered=rings[j]>=3&&rings[j+1]<=12&&Math.max(Math.abs(columns[i]),Math.abs(columns[i+1]))<=.701;
    (covered?linenFaces:blueFaces).push(a,b,a+1,a+1,b,b+1);
  }
  for(const i of [0,width-1]){
    const center=vertices.length/3;
    vertices.push(Math.sign(columns[i])*.207,1.97,.196);uv.push(.5,.5);
    for(let j=0;j<rings.length;j++){
      const a=j*width+i,b=((j+1)%rings.length)*width+i;
      if(i===0)blueFaces.push(center,b,a);else blueFaces.push(center,a,b);
    }
  }
  for(let i=0;i<width-1;i++){
    const a=i,b=i+width*(rings.length-1);
    blueFaces.push(a,a+1,b,a+1,b+1,b);
  }
  const seatGeom=new T.BufferGeometry();
  seatGeom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  seatGeom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  seatGeom.setIndex([...blueFaces,...linenFaces]);seatGeom.computeVertexNormals();
  const clothGeom=seatGeom.clone();seatGeom.setIndex(blueFaces);clothGeom.setIndex(linenFaces);
  const tip=new T.SphereGeometry(1,low?8:14,low?5:9),seats=[];
  if(greenCar){fabric.color.setHex(0x795948);fabric.roughness=.64;}
  for(let row=1;row<=(greenCar?11:14);row++){
    const z=-6.12+(row-1)*(greenCar?1.145:.96);
    for(const [idx,x] of (greenCar?[-.81,.53,1.02]:[-1.025,-.553,.553,1.025]).entries()){
      if(idx>=2&&(row===1||row===14))continue;
      marker('Seat_'+'ABCD'[idx]+row,x,1.59,z,'passengerSeat');seats.push([x,1.59,z]);
      box(darkMetal,x,1.32,z,.163,.34,.239);
      surface(root,low?cube:pad,fabric,x,1.530,z-.014,.436,.48,.157,pi/2);
      surface(root,seatGeom,fabric,x,0,z);surface(root,clothGeom,linen,x,0,z);
      // The silver cast grip is on the outer shoulder of each pair, alongside the white cloth.
      const gripSide=idx%2===0?-1:1,gripX=x+gripSide*.175;
      surface(root,tip,shoulder,gripX,2.309,z+.246,.024,.043,.038,-.28,0,gripSide*.13);
      if(!low)surface(root,tip,rack,gripX+.005,2.316,z+.246,.003,.041,.030,-.28,0,gripSide*.13);
      for(const side of sides){
        box(frame,x+side*.220,1.669,z+.026,.030,.153,.073);
        box(shoulder,x+side*.218,1.736,z-.012,.041,.051,.322);
      }
      if(!low){
        // A darker, low tray on the passenger behind's side is distinct from the white cloth.
        surface(root,pad,rubber,x,1.915,z+.274,.290,.215,.026,.135);
        box(shoulder,x,2.018,z+.300,.052,.016,.015,root,.135);
      }
    }
  }
  seatGeom.dispose();clothGeom.dispose();tip.dispose();
  quad(tile,[.42,1.152,-6.52],[-.42,1.152,-6.52],[-.42,1.152,6.65],[.42,1.152,6.65]);
  box(ceiling,0,3.312,1.18,2.73,.048,18.50);
  box(spine,0,3.266,.07,.61,.031,13.17);
  for(const x of [-.236,.236])box(join,x,3.247,.07,.015,.010,13.17);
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

  if(middle){
    for(const side of sides){
      box(body,side*carHalf,2.17,-9.10,.055,2.32,2.68);
      box(band,side*1.431,1.733,-9.10,.018,.085,2.68);
      box(frame,side*1.433,2.48,-8.99,.02,.92,1.15);
      box(glass,side*1.447,2.48,-8.99,.012,.84,1.07);
      box(rubber,side*.512,2.07,-10.55,.087,1.87,.20);
    }
    for(let i=1;i<roofSect.length;i++){
      const [a,b]=roofSect[i-1],[c,d]=roofSect[i];
      quad(body,[a,b,-10.44],[a,b,-7.76],[c,d,-7.76],[c,d,-10.44]);
    }
    box(body,0,2.18,-10.406,2.76,2.36,.077);
    box(frame,0,2.1,-10.459,.952,1.85,.027);
    box(rubber,0,3.02,-10.55,1.11,.080,.20);
    box(darkMetal,0,.831,-10.55,.347,.176,.20);
  }else{
  // Height-dependent horizontal sections keep the gangway flat and roll smoothly into
  // the curved shoulders. The shared analytical normal spans glazing, steel and paint.
  const lerp=T.MathUtils.lerp;
  const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  const frontZ=y=>-10.631 + .235*(1-smooth(.53,1.18,y)) + .145*smooth(2.20,3.38,y)+.73*smooth(3.20,3.86,y);
  const halfWidth=y=>1.399-.188*(1-smooth(.53,1.17,y))-.122*smooth(3.15,3.71,y)-.31*smooth(3.65,3.85,y);
  const section=(u,y)=>{
    const s=Math.abs(u),dir=Math.sign(u)||1, flat=.438-.137*smooth(3.21,3.83,y);
    const w=halfWidth(y), front=frontZ(y), reach=.98+.21*smooth(1.15,3.1,y), shoulder=front+reach;
    if(s<=.19)return new T.Vector3(dir*flat*s/.19,y,front);
    if(s<=.71){
      const a=(s-.19)/.52*pi/2;
      return new T.Vector3(dir*(flat+(w-flat)*Math.sin(a)),y,front+reach*(1-Math.cos(a)));
    }
    return new T.Vector3(dir*w,y,lerp(shoulder,-7.76,(s-.71)/.29));
  };
  function patch(mat,s0,s1,bottom,top,nx,ny,offset=0){
    const geom=new T.BufferGeometry(),v=[],n=[],uv=[],ids=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=lerp(s0,s1,i/nx), y=lerp(bottom(u),top(u),j/ny);
      const du=section(u+.00002,y).sub(section(u-.00002,y));
      const dv=section(u,y+.00002).sub(section(u,y-.00002));
      const normal=dv.cross(du).normalize(),p=section(u,y).addScaledVector(normal,offset);
      v.push(p.x,p.y,p.z);n.push(normal.x,normal.y,normal.z);uv.push((u+1)/2,(y-.53)/3.33);
      if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;ids.push(a,b,a+1,a+1,b,b+1);}
    }
    geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geom.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(ids);surface(root,geom,mat,0,0,0);
  }
  const at=h=>()=>h;
  const lowerLine=u=>.674+1.012*smooth(.41,.963,Math.abs(u));
  const upperLine=u=>lowerLine(u)+lerp(.274,.091,smooth(.49,.925,Math.abs(u)));
  const lowerSilver=u=>lowerLine(u)-lerp(.128,.048,smooth(.38,.93,Math.abs(u)));
  const windBottom=u=>3.241+.097*smooth(.44,.85,Math.abs(u))+.16*smooth(.71,.89,Math.abs(u));
  const windTop=u=>3.782-.072*smooth(.48,.84,Math.abs(u))-.136*smooth(.74,.89,Math.abs(u));
  const split=[-1,-.86,-.71,-.19,0,.19,.71,.86,1];
  for(let i=1;i<split.length;i++){
    const a=split[i-1],b=split[i],s=(a+b)/2;
    const count=low?4:10;
    const skirtTop=u=>lerp(.533,lowerSilver(u)-.002,1-smooth(.45,.91,Math.abs(u)));
    patch(skirt,a,b,at(.53),skirtTop,count,low?3:6);
    patch(nose,a,b,skirtTop,lowerSilver,count,low?3:6);
    patch(cabEdge,a,b,lowerSilver,lowerLine,count,3);
    patch(cabBand,a,b,lowerLine,upperLine,count,3);
    patch(nose,a,b,upperLine,windBottom,count,low?8:18);
    if(Math.abs(s)<.86){
      patch(frame,a,b,windBottom,u=>windBottom(u)+.035,count,2);
      patch(cabGlass,a,b,u=>windBottom(u)+.035,u=>windTop(u)-.026,count,low?4:8);
      patch(frame,a,b,u=>windTop(u)-.026,windTop,count,2);
    }else patch(nose,a,b,windBottom,windTop,count,low?4:8);
    patch(Math.abs(s)<.71?cabCrown:nose,a,b,windTop,at(3.83),count,5);
  }
  // Curved mullions are bonded to the glass. Each physical seam has its own finite width.
  for(const u of [-.86,-.18,.18,.86])patch(frame,u-.004,u+.004,windBottom,windTop,2,7,.007);
  const capSteps=low?28:64,top=new T.Vector3(0,3.887,-8.82),rim=[];
  for(let k=0;k<=capSteps;k++)rim.push(section(lerp(-1,1,k/capSteps),3.83));
  for(let k=0;k<rim.length;k++){
    const a=rim[k],b=rim[(k+1)%rim.length];
    triangle(Math.abs(lerp(-1,1,(k+.5)/capSteps))<.71?cabCrown:nose,top.toArray(),b.toArray(),a.toArray());
  }
  for(const s of sides){
    quad(nose,[0,3.83,-7.76],[s*halfWidth(3.83),3.83,-7.76],[s*1.24,3.556,-6.35],[0,3.662,-6.35]);
    quad(nose,[s*halfWidth(3.83),3.83,-7.76],[s*halfWidth(3.35),3.35,-7.76],[s*1.397,3.31,-6.35],[s*1.24,3.556,-6.35]);
  }
  nose.side=T.DoubleSide;
  box(frame,0,3.877,-9.54,.372,.124,.48,root,-.12);
  for(const x of [-.084,.084])cyl(headlamp,x,3.902,-9.784,.047,.027,root,pi/2);
  const crewGlass=material('Cab_side_window',0x263c4b,.27,.19);
  for(const side of sides){
    // Crew entry seam and separate slim cab-side lights.
    for(const zz of [-8.69,-7.95])box(frame,side*1.402,2.07,zz,.012,1.85,.012);
    box(frame,side*1.405,2.993,-8.32,.012,.015,.75);
    box(steel,side*1.412,1.477,-8.06,.025,.032,.074);
    box(frame,side*1.402,2.63,-8.24,.02,.565,.265);
    box(crewGlass,side*1.419,2.63,-8.24,.01,.515,.213);
    box(frame,side*1.404,2.71,-8.975,.013,.444,.180);
    box(crewGlass,side*1.415,2.71,-8.975,.009,.402,.142);
    cyl(steel,side*1.446,1.69,-8.42,.0115,.298);
    for(const y of [1.552,1.828])box(steel,side*1.419,y,-8.42,.052,.024,.025);
    // Oval recessed headlamp cluster aligned to the curved shoulder.
    const u=side*.352, p=section(u,1.939),q=section(u+.0001,1.939).sub(section(u-.0001,1.939));
    const a=Math.atan2(-q.z,q.x), nx=-Math.sin(a),nz=-Math.cos(a);
    surface(root,pad,frame,p.x+.013*nx,1.94,p.z+.013*nz,.240,.394,.037,0,a);
    for(const y of [1.856,2.012]){
      const m=new T.SphereGeometry(1,low?8:16,low?6:12);
      surface(root,m,steel,p.x+.027*nx,y,p.z+.027*nz,.082,.077,.022,0,a);
      surface(root,m,headlamp,p.x+.036*nx,y,p.z+.036*nz,.064,.063,.020,0,a);
      m.dispose();
    }
    const tail=section(side*.53,3.258);
    surface(root,pad,red,tail.x,tail.y,tail.z-.009,.084,.052,.034,0,-side*.60);
  }
  // Follow the raked front face instead of floating a thick transverse slab over it.
  patch(frame,-.19,.19,at(.90),at(3.245),8,low?12:28,.009);
  patch(yellow,-.175,.175,at(.942),at(3.204),8,low?12:28,.018);
  const faceZ=frontZ(1.62);
  surface(root,pad,frame,0,2.618,frontZ(2.618)-.027,.467,.557,.040,-.14);
  surface(root,pad,crewGlass,0,2.618,frontZ(2.618)-.05,.390,.471,.034,-.14);
  surface(root,pad,frame,0,1.586,faceZ-.025,.508,.291,.042);
  sign(0,1.586,faceZ-.051,.464,.241,pi);
  box(steel,-.311,2.04,frontZ(2.04)-.034,.071,.028,.027);
  for(const y of [1.28,2.91])box(steel,.387,y,frontZ(y)-.030,.018,.062,.021);
  box(darkMetal,0,2.995,-9.70,1.78,.16,.487);
  const gauges=board('Cab_instruments',['0      0      0','km/h      kPa      rpm'],'#c9cbbb','#192126');
  const dash=new T.Mesh(new T.PlaneGeometry(.49,.121),gauges);dash.name='Cab_instrument_face';dash.position.set(-.62,3.089,-9.623);dash.rotation.x=-.83;root.add(dash);
  if(!low){
    box(frame,-.18,3.079,-9.614,.092,.036,.16);
    cyl(frame,-.18,3.166,-9.61,.020,.156);
    box(rubber,-.18,3.24,-9.61,.102,.029,.042);
  }
  box(cabSeat,-.66,2.51,-8.86,.47,.14,.44);
  box(cabSeat,-.66,2.79,-8.67,.47,.51,.10);
  // Central coupler pocket with the exposed drawbar, jaw and adjacent air hose.
  surface(root,pad,rubber,0,.801,-10.55,.772,.386,.116);
  cyl(darkMetal,0,.824,-10.643,.087,.277,root,pi/2);
  box(darkMetal,-.046,.831,-10.748,.194,.155,.173);
  surface(root,pad,wheelMetal,.073,.831,-10.769,.14,.14,.127,0,-.24);
  if(!low){
    for(const s of sides){
      cyl(rubber,s*.244,.654,-10.564,.022,.244,root,.23,s*.18);
      cyl(steel,s*.226,.565,-10.598,.030,.054,root,.23,s*.18);
    }
  }
  }
  marker('CouplerFront',0,.83,-10.835,'coupler');
  box(body,0,2.18,10.406,2.76,2.36,.077);
  for(const x of [-.512,.512])box(rubber,x,2.07,10.553,.087,1.87,.187);
  box(rubber,0,3.02,10.553,1.11,.080,.187);
  box(frame,0,2.10,10.459,.952,1.85,.027);
  box(darkMetal,0,.831,middle?10.55:10.62,.347,.176,middle?.20:.430);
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
  const cameraPos={driver:[-.64,3.38,-8.88],passenger:[-.550,2.375,-.466],
    aisle:[0,2.66,-2.00],aisleLook:[0,.35,6.66],
    aisleReverse:[0,2.66,2.12],aisleReverseLook:[0,.35,-6.52]};
  for(const [k,v] of Object.entries(cameraPos))marker('Camera_'+k,...v,k.endsWith('Look')?'cameraTarget':'camera');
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
    liveries:finishes.map(f=>f.name),liveryData:finishes,destinations:['とかち　帯広','おおぞら　釧路']};
  if(middle||greenCar){meta.id=root.name;meta.variant=middle?'キハ260形'+variant.slice(-4)+'番台':'キロ261形1100番台';}
  if(middle){
    meta.length=21.30;meta.couplers[0][2]=-10.65;meta.couplers[1][2]=10.65;
    for(const key of ['Front','Rear'])root.getObjectByName('Coupler'+key).position.z=(key==='Front'?-1:1)*10.65;
    // Short drawbars on the flat ends terminate at the two coupling planes.
  }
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
    const scheme=state.livery?1:0, dest=state.destination?1:0;
    if(scheme!==lastLivery){
      const f=finishes[scheme];
      for(const [m,color] of [[nose,f.cab],[skirt,f.lower],[doorPaint,f.door],[yellow,f.gangway],[band,f.band],[edgePaint,f.edge]])m.color.setHex(color);
      cabBand.color.setHex(scheme?f.cab:f.band);cabEdge.color.setHex(scheme?f.cab:f.edge);
      root.traverse(o=>{
        if(!o.isMesh)return;
        if(o.material===green||o.material===orange)o.visible=!!scheme;
        if(o.material===band||o.material===edgePaint)o.visible=!scheme;
      });
    }
    if(dest!==lastDestination||scheme!==lastLivery){
      for(const m of signs)m.material=(scheme?oldSignSets:signSets)[dest];
      for(const sign of saloonSigns)sign.material=dest?(scheme?nextSapporo:saloonDisplay2):saloonDisplay;
      lastDestination=dest;lastLivery=scheme;
    }
    lamp.emissiveIntensity=state.lights?1.35:.97;headlamp.emissiveIntensity=state.lights?3.1:.28;
    const cabinGain=state.lights?.24:.065;
    for(const m of [trim,ceiling,bulkhead,fabric,linen,tile,floor,shoulder,rack]){
      m.emissive.copy(m.color);m.emissiveIntensity=m===ceiling?cabinGain+.14:cabinGain;
      if(m.map)m.emissiveMap=m.map;
    }
  }
  update();
  return {root,meta,update};
};
