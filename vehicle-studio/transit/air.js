/* AIRDO Boeing 737-700 at Obihiro. Metres, nose -Z; visual geometry and paint drawn for this project. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const V = (x,y,z) => new T.Vector3(x,y,z);

  // Project both sides of the skin onto the same metre-based drawing.
  // Wing/fin colour and signage are independent of the hull/control-surface mesh.
  function skinMap(low, alternate, starboard) {
    const n = low ? 1024 : 2048;
    const c = document.createElement('canvas'); c.width = n; c.height = n / 2;
    const g = c.getContext('2d'), sx = n / 34, sy = c.height / 13;
    g.setTransform(sx,0,0,-sy,17*sx,13*sy);
    const blue = alternate ? '#15666c' : '#75c5e9', gold = alternate ? '#dc7b41' : '#ffde23';
    g.fillStyle='#f9f9f6';g.fillRect(-17,0,34,13);
    function ribbon(fill,points) {
      g.fillStyle=fill;g.beginPath();g.moveTo(...points[0]);
      points.slice(1).forEach(p=>p.length===2 ? g.lineTo(...p):g.bezierCurveTo(...p));
      g.closePath();g.fill();
    }
    ribbon(blue,[[-.8,0],[.3,3,1.6,4.3,3.9,5.65],[6,6.45,10.4,6.5,12,8.8],[14,12.4],[17,13],[17,11.6],[14.5,10,12.2,8.7,9.4,7.5],[6.5,6.6,5.5,5.95,4.65,5.26],[2.8,3.8,2.1,1.5,1.6,0]]);
    ribbon(gold,[[2.1,0],[3,3.3,4.3,4.9,6.5,5.8],[9,6.8,12.7,6.9,16.7,10.45],[16.7,8.05],[13,7.2,10,6.7,7.35,6.0],[5.9,4.8,5.4,2.2,5.1,0]]);
    // Plain identification text. No company logo artwork or manufacturer photos.
    g.save();g.translate(-7.4,3.75);g.scale(starboard?-1:1,-1);
    g.fillStyle='#243340';g.textAlign='center';g.font='bold 0.85px Arial';g.fillText(alternate?'STUDIO 04':'AIRDO',0,0,4.55);g.restore();
    g.save();g.translate(14.69,8.72);g.scale(starboard?-1:1,-1);
    g.fillStyle='#263843';g.textAlign='center';g.font='bold 0.54px Arial';
    g.fillText(alternate?'04':'AIRDO',0,0,2.02);g.restore();
    // Window cut-outs, rounded interior reveal, reflected sky and sill.
    for(let i=0;i<34;i++){
      const z=-10.88+i*.645;
      if(Math.abs(z-.64)<.48)continue;
      g.fillStyle='#b3b8ba';g.beginPath();g.roundRect(z-.147,4.04,.294,.445,.119);g.fill();
      const grad=g.createLinearGradient(0,4.45,0,4.07);grad.addColorStop(0,'#52677a');grad.addColorStop(.40,'#273a49');grad.addColorStop(1,'#526a77');
      g.fillStyle=grad;g.beginPath();g.roundRect(z-.113,4.068,.226,.383,.098);g.fill();
    }
    function door(z,bottom,width,height) {
      const left=z-width/2,top=bottom+height;
      g.fillStyle='#c2c6c8';g.beginPath();g.roundRect(left-.022,bottom-.022,width+.044,height+.044,.12);g.fill();
      g.fillStyle='#e9ebea';g.beginPath();g.roundRect(left,bottom,width,height,.10);g.fill();
      g.strokeStyle='#626c71';g.lineWidth=.014;g.stroke();
      g.fillStyle='#3b4f5b';g.beginPath();g.roundRect(z-.085,top-.42,.17,.20,.07);g.fill();
      g.fillStyle='#8c9497';g.fillRect(z-.145,bottom+.82,.29,.06);
      g.fillStyle='#d76557';g.fillRect(z-.14,bottom+.80,.10,.028);
    }
    door(-11.85,2.72,.82,1.82);door(11.37,2.86,.82,1.78);door(.64,3.65,.63,.98);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    map.name='B737_'+(alternate?'Studio':'Hokkaido')+(starboard?'_R':'_L');return map;
  }

  const fuselage=[ // station Z, centre height, half breadth, half depth
    [-16.80,3.48,.035,.05],[-16.65,3.48,.41,.31],[-16.28,3.50,.82,.56],
    [-15.65,3.62,1.13,.82],[-14.80,3.78,1.40,1.17],[-14.0,3.88,1.55,1.42],
    [-13.1,3.97,1.73,1.73],[-12.0,4.01,1.84,1.95],[-10.8,4.02,1.88,2.00],
    [7.9,4.02,1.88,2.0],[9.5,4.07,1.83,1.94],[11.15,4.16,1.65,1.73],
    [12.8,4.34,1.37,1.37],[14.2,4.56,.96,.99],[15.60,4.69,.55,.55],
    [16.5,4.76,.23,.24],[16.8,4.78,.12,.13]
  ];
  function section(z) {
    const i=Math.max(1,fuselage.findIndex(r=>r[0]>=z));
    const a=fuselage[i-1],b=fuselage[i],t=clamp((z-a[0])/(b[0]-a[0]));
    return a.slice(1).map((v,j)=>v+t*(b[j+1]-v));
  }
  function geom(points,indices,uv) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();return g;
  }

  window.TransitModels=window.TransitModels||{};
  window.TransitModels.air=function(low=false){
    const root=new T.Group();root.name='B737_700';
    function material(name,col,metal=.04,rough=.46,props={}) {
      const m=new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal,side:T.DoubleSide,...props});m.name=name;return m;
    }
    const white=material('Pearl white',0xf3f5f5,.13,.32);
    const panel=material('Alloy grey',0xbec7ca,.36,.42),edge=material('Brushed leading edge',0xd8dedf,.61,.28);
    const dark=material('Glass',0x1f3648,.29,.15), liner=material('Intake acoustic liner',0x252b2e,.14,.57);
    const metal=material('Titanium',0x858c90,.71,.37), flap=material('Control surfaces',0xa7b3b8,.27,.4);
    const rubber=material('Tyre',0x262a2d,.04,.82),fanMat=material('Fan blade',0x677178,.71,.38);
    const finTip=material('Winglet paint',0xf4d41b,.10,.32);
    const sun=material('Position light red',0x9c2726,.06,.39,{emissive:0xe31c20});
    const green=material('Position light green',0x1c9552,.06,.39,{emissive:0x32e277});
    const beacon=material('Anti-collision beacon',0xa92713,.06,.39,{emissive:0xff3020});
    const landing=material('Landing lights',0xffeedc,.03,.32,{emissive:0xfff2d6});
    const skins=[false,true].map(alt=>[false,true].map(right=>skinMap(low,alt,right)));
    const skinMat=skins[0].map((map,i)=>material(i?'Airframe right':'Airframe left',0xffffff,.08,.39,{map}));
    function mesh(p,name,g,m){const o=new T.Mesh(g,m);o.name=name;p.add(o);o.castShadow=true;o.receiveShadow=true;return o;}
    function group(p,name,x,y,z){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;}
    function sphere(p,name,x,y,z,rx,ry,rz,m){
      const o=mesh(p,name,new T.SphereGeometry(1,low?8:14,low?6:9),m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;
    }
    function strut(p,name,a,b,r,m,rb=r){
      const dir=V(...b).sub(V(...a)),o=mesh(p,name,new T.CylinderGeometry(rb,r,dir.length(),low?7:12),m);
      o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o;
    }
    function sheet(p,name,vertices,m){
      return mesh(p,name,geom(vertices.flat(),Array.from({length:vertices.length-2},(_,j)=>[0,j+1,j+2]).flat()),m);
    }
    for (const side of [-1,1]) {
      const pos=[],uv=[],ind=[],n=low?12:28;
      for(const [z,cy,rx,ry] of fuselage){
        for(let j=0;j<=n;j++){
          const a=(j/n-.5)*Math.PI, x=side*rx*Math.cos(a), y=cy+ry*Math.sin(a);
          pos.push(x,y,z);uv.push((z+17)/34,y/13);
        }
      }
      for(let i=0;i<fuselage.length-1;i++)for(let j=0;j<n;j++){
        const a=i*(n+1)+j,b=a+1,c=b+n+1,d=a+n+1;
        ind.push(...(side>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]));
      }
      mesh(root,'PressureHull'+(side>0?'R':'L'),geom(pos,ind,uv),skinMat[side>0?1:0]);
      // Individual cockpit panes lie directly on the sloping nose cross-sections.
      const pane=(z,u)=>{const [cy,rx,ry]=section(z);return [side*(rx+.025)*Math.cos(u),cy+(ry+.028)*Math.sin(u),z];};
      const cockpit=[
        [[-15.43,1.45],[-15.16,.65],[-14.32,.79],[-14.62,1.45]],
        [[-15.03,.62],[-14.02,.39],[-13.49,.63],[-14.21,.77]],
        [[-13.88,.382],[-13.29,.354],[-13.03,.596],[-13.38,.617]]
      ];
      for(let i=0;i<cockpit.length;i++){
        const [a,b,c,d]=cockpit[i],pos=[],idx=[];
        const n=low?3:7;
        for(let row=0;row<=n;row++)for(let col=0;col<=n;col++){
          const v=row/n,u=col/n;
          const sample=k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v;
          pos.push(...pane(sample(0),sample(1)));
        }
        for(let row=0;row<n;row++)for(let col=0;col<n;col++){
          const j=row*(n+1)+col;idx.push(j,j+1,j+n+2,j,j+n+2,j+n+1);
        }
        mesh(root,'CockpitGlass'+side+'_'+i,geom(pos,idx),dark);
      }
      // Airfoil sections, expressed as span, elevation, leading edge Z, chord, thickness.
      function foil(name,sections,m){
        const pos=[],idx=[];
        const ring=[[0,0],[.035,.55],[.13,.90],[.33,1],[.72,.47],[1,.025],[1,-.04],[.68,-.26],[.22,-.40],[.045,-.29]];
        const n=ring.length;
        for(const [span,y,z,chord,thick] of sections)for(const [c,h] of ring)pos.push(side*span,y+h*thick,z+c*chord);
        for(let a=0;a<sections.length-1;a++)for(let j=0;j<n;j++){
          const v=a*n+j,w=a*n+(j+1)%n;idx.push(v,w,w+n,v,w+n,v+n);
        }
        const base=(sections.length-1)*n;
        for(let i=1;i<n-1;i++)idx.push(base,base+i,base+i+1,0,i+1,i);
        if(side<0)for(let k=0;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]];
        return mesh(root,name+side,geom(pos,idx),m);
      }
      const wing=[[.86,2.97,-4.52,9.55,.62],[3.52,2.93,-3.47,8.05,.50],[5.45,3.11,-2.39,5.94,.37],
        [10.9,3.55,.52,3.24,.25],[15.96,4.06,3.24,1.32,.14],[16.70,4.23,3.63,1.07,.10]];
      foil('MainWing',wing,panel);
      foil('Winglet',[[16.55,4.18,3.58,1.12,.10],[16.97,4.49,3.85,.96,.09],[17.29,5.20,4.18,.77,.071],
        [17.90,6.76,4.91,.33,.04]],finTip);
      foil('HorizontalStabilizer',[[.67,4.53,11.21,4.15,.32],[2.6,4.75,12.10,3.07,.23],[6.95,5.31,14.10,1.06,.11]],panel);
      // Inboard trailing edge, spoilers, aileron and three flap track fairings.
      if(!low){
        [[3.55,2.96,1.85,4.49],[5.42,3.14,2.12,3.42],[9.86,3.55,2.31,3.73],[15.72,4.10,3.96,4.57]].slice(0,-1).forEach(([sx,y,z,end],i)=>{
          const next=[[5.42,3.14,2.12,3.42],[9.86,3.55,2.31,3.73],[15.72,4.10,3.96,4.57]][i];
          sheet(root,'Flap'+side+i,[[side*sx,y+.16,z],[side*next[0],next[1]+.1,next[2]],[side*next[0],next[1]+.056,next[3]],[side*sx,y+.06,end]],flap);
        });
        for(const [sx,y,z] of [[5.0,2.99,3.74],[8.2,3.18,3.59],[11.0,3.46,3.98]])
          sphere(root,'FlapFairing'+side+sx,side*sx,y-.13,z,.15,.20,.98,panel);
        for(let j=0;j<wing.length-1;j++){
          const a=wing[j],b=wing[j+1];strut(root,'SlatEdge'+side+j,[side*a[0],a[1]+.04,a[2]+.02],[side*b[0],b[1]+.04,b[2]+.02],.057,edge);
        }
      }
      sphere(root,'WingtipLight'+side,side*16.68,4.27,3.73,.10,.074,.18,side>0?green:sun);
    }
    // A fin with a swept leading edge, root fillet and a separate rear rudder seam.
    const fin=[[5.5,6.10,15.9,.43],[6.15,7.38,15.7,.39],[6.55,9.35,15.6,.32],
      [7.20,10.35,15.60,.32],[12.37,14.10,16.30,.11],[12.50,14.36,16.14,.035]];
    for(const side of [-1,1]){
      const vertices=[],indices=[],uv=[];
      for(const [y,a,b,h] of fin){
        for(const t of [0,.19,.64,.76,1]){
          const z=a+t*(b-a), x=side*h*Math.sin(Math.PI*t)**.55;
          vertices.push(x,y,z);uv.push((z+17)/34,y/13);
        }
      }
      for(let j=0;j<fin.length-1;j++)for(let k=0;k<4;k++){
        const i=j*5+k;indices.push(i,i+5,i+6,i,i+6,i+1);
      }
      mesh(root,'VerticalFin'+side,geom(vertices,indices,uv),skinMat[side>0?1:0]);
      if(!low)for(let j=0;j<fin.length-1;j++){
        const line=([y,a,b,h])=>[side*(h*.82+.005),y,a+(b-a)*.76];
        strut(root,'RudderHinge'+side+j,line(fin[j]),line(fin[j+1]),.014,flap);
      }
    }
    strut(root,'APUExhaust',[0,4.78,16.50],[0,4.78,16.80],.18,liner,.11);
    const fans=[];
    for(const side of [-1,1]){
      const e=group(root,'Engine'+(side>0?'R':'L'),side*4.86,1.97,-1.88);
      sheet(e,'Pylon',[[-.16,1.05,-.94],[.12,1.34,-.25],[.16,1.44,2.70],[.04,.71,2.04],[-.12,.69,.12]],panel);
      // CFM56 nacelle has a flattened lower inlet lip. Interior tunnel runs back to the fan.
      const profile=[[-2.59,.81],[-2.65,.92],[-2.56,1.01],[-2.29,1.08],[-1.62,1.13],[-.47,1.13],[.27,1.08],
        [1.27,.96],[1.37,.93],[1.36,.77],[.87,.65],[-1.56,.75],[-2.59,.81]];
      const pos=[],idx=[];const n=low?18:36;
      for(const [z,r] of profile)for(let j=0;j<n;j++){
        const a=j*TAU/n;pos.push(Math.cos(a)*r,Math.max(-.80,Math.sin(a))*r,z);
      }
      const g=geom(pos,[],null);
      for(let i=0;i<profile.length-1;i++){
        for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n);}
        g.addGroup(i*n*6,n*6,i<3?1:i<8?0:2);
      }
      g.setIndex(idx);g.computeVertexNormals();mesh(e,'FanCowling',g,[white,edge,liner]);
      const fan=group(e,'FanRotor',0,0,-1.59);fans.push(fan);
      strut(fan,'FanDisc',[0,0,.11],[0,0,.15],.77,liner);
      const blades=low?10:22,fp=[],fi=[];
      for(let j=0;j<blades;j++){
        const a=j*TAU/blades,b=a+TAU/blades*.70,base=fp.length/3;
        [[.18,a,0],[.76,a+.20,.065],[.77,b+.23,.10],[.26,b,0]].forEach(([r,t,z])=>fp.push(r*Math.cos(t),r*Math.sin(t),z));
        fi.push(base,base+1,base+2,base,base+2,base+3);
      }
      mesh(fan,'FanStage',geom(fp,fi),fanMat);
      strut(fan,'Spinner',[0,0,-.31],[0,0,.04],.055,metal,.22);
      strut(e,'HotNozzle',[0,0,1.12],[0,.08,2.06],.67,metal,.43);
      strut(e,'ExhaustCone',[0,.08,1.88],[0,.12,2.50],.33,liner,.09);
      sphere(root,'LandingLight'+side,side*2.37,3.05,-3.76,.21,.095,.12,landing);
    }

    const pivots=[],wheels=[];
    function gear(name,x,z,top,r,half,nose){
      const pivot=group(root,name+'Hinge',x,top,z);pivots.push({pivot,nose,side:Math.sign(x)});
      const y=r-top;
      strut(pivot,name+'Strut',[0,0,0],[0,y,0],nose?.088:.13,metal);
      strut(pivot,name+'Brace',[0,.06,.61],[0,y+.33,.05],.065,panel);
      strut(pivot,name+'Axle',[-half-.05,y,0],[half+.05,y,0],nose?.07:.10,metal);
      for(const side of [-1,1]){
        const g=group(pivot,name+'Wheel'+(side>0?'R':'L'),side*half,y,0);wheels.push({pivot:g,r});
        const t=mesh(g,'WheelTyre',new T.CylinderGeometry(r,r,nose?.19:.27,low?12:28),rubber);
        t.rotation.z=Math.PI/2;
        const hub=mesh(g,'WheelHub',new T.CylinderGeometry(r*.62,r*.62,nose?.198:.279,low?10:20),panel);
        hub.rotation.z=Math.PI/2;
        if(!low)for(let j=0;j<6;j++){
          const a=TAU*j/6;sphere(g,'HubOpening'+j,side*(nose?.102:.145),r*.40*Math.cos(a),r*.40*Math.sin(a),.009,.046,.043,liner);
        }
      }
    }
    gear('Nose',0,-10.65,2.45,.342,.138,true);gear('MainL',-2.85,2.40,2.78,.56,.215,false);gear('MainR',2.85,2.40,2.78,.56,.215,false);
    sphere(root,'DorsalBeacon',0,6.04,-.4,.11,.093,.14,beacon);
    sphere(root,'BellyBeacon',0,2.0,-1.3,.10,.07,.13,beacon);
    if(!low){
      sphere(root,'BellyFairing',0,2.48,1.52,2.10,.42,5.51,panel);
      for(const z of [-5.7,6.55])sheet(root,'Antenna'+z,[[0,5.98,z-.20],[0,6.37,z+.04],[0,6.36,z+.16],[0,5.98,z+.20]],white);
    }
    group(root,'Boarding_L1',-1.83,2.72,-11.85);group(root,'Boarding_L2',-1.62,2.86,11.37);
    group(root,'BaggageHold_Fwd',1.74,2.91,-6.70);
    group(root,'Camera_Deck',-38,10,-16);
    let paint=0;
    const meta={name:'Boeing 737-700',operator:'AIRDO',category:'AIR',length:33.6,width:35.8,height:12.5,
      identifier:'air.boeing737-700.73d',capacity:144,cameras:{passenger:[-38,10,-16],deck:[-38,10,-16]},
      liveryNames:['AIRDO 参考配色','スタジオ'],boarding:['Boarding_L1','Boarding_L2'],forward:'-Z',
      anchors:{boardingLeftFront:[-1.83,2.72,-11.85],boardingLeftRear:[-1.62,2.86,11.37]},seatPositions:[]};
    root.userData={...meta,lod:low?'game':'detail',registration:'unspecified'};
    function update(s){
      const next=s.livery?1:0;
      if(next!==paint){paint=next;skinMat.forEach((m,i)=>{m.map=skins[paint][i];m.needsUpdate=true;});finTip.color.setHex(next?0xda884c:0xf4d41b);}
      const down=clamp(s.gear??1);
      pivots.forEach(({pivot,nose,side})=>{if(nose)pivot.rotation.x=-1.52*(1-down);else pivot.rotation.z=-side*1.56*(1-down);pivot.visible=down>.025;});
      wheels.forEach(({pivot,r})=>{if(down>.93)pivot.rotation.x=-(s.distance||0)/r;});
      fans.forEach(f=>{f.rotation.z=(s.time||0)*9;});
      const glow=s.lights?2.3:.45;sun.emissiveIntensity=green.emissiveIntensity=glow;
      landing.emissiveIntensity=(s.lights&&down>.9)?3:.14;
      beacon.emissiveIntensity=((s.time||0)%1.22)<.10?3:.16;
    }
    update({});return {root,meta,update};
  };
  // Descriptive, independent demonstration circuit. Coordinates are not an airport survey.
  // Smooth speed at both ends of a phase; integrated speed supplies arc length.
  const phases=[];
  let X=-80,Z=150,H=0,elapsed=0,travel=0;
  function add(name,length,v0,v1,turn=0,opts={}){
    const duration=opts.hold||2*length/(v0+v1);
    const p={name,length,v0,v1,turn,duration,at:elapsed,from:travel,x:X,z:Z,h:H,opts};
    phases.push(p);
    if(turn){const k=turn/length;X+=(Math.cos(H)-Math.cos(H+turn))/k;Z-=(Math.sin(H+turn)-Math.sin(H))/k;}
    else{X+=length*Math.sin(H);Z-=length*Math.cos(H);}
    H+=turn;elapsed+=duration;travel+=length;
  }
  add('駐機',0,0,0,0,{hold:9});
  add('駐機場を出発',36,0,5);
  add('誘導路へ',10*Math.PI,5,5,Math.PI/2);
  add('誘導路走行',40,5,5);
  add('滑走路へ進入',10*Math.PI,5,5,-Math.PI/2);
  add('離陸滑走',940,5,69,0,{rotate:true});
  add('上昇',1334,69,76,0,{rise:true});
  add('周回旋回',700*Math.PI,76,76,Math.PI,{aloft:true,bank:true});
  add('ダウンウィンド',4500,76,76,0,{aloft:true});
  add('最終進入旋回',700*Math.PI,76,65,Math.PI,{aloft:true,bank:true,deploy:true});
  add('最終進入',1300,65,62,0,{descend:true});
  add('着陸滑走',750,62,6,0,{rollout:true});
  add('滑走路を離脱',10*Math.PI,6,5,-Math.PI/2);
  add('駐機場へ',40,5,5);
  add('スポットへ旋回',10*Math.PI,5,4,Math.PI/2);
  add('スポットへ進入',60,4,0);
  if(Math.hypot(X+80,Z-150)>1e-5)throw Error('Aircraft path does not close');
  function flight(seconds){
    const t=((seconds%elapsed)+elapsed)%elapsed;
    const p=phases.find(s=>t<s.at+s.duration)||phases[phases.length-1];
    const u=clamp((t-p.at)/p.duration), speed=p.v0+(p.v1-p.v0)*smooth(u);
    const d=p.duration*(p.v0*u+(p.v1-p.v0)*(u**3-.5*u**4));
    const f=p.length?clamp(d/p.length):0, h=p.h+p.turn*f;
    let x=p.x+d*Math.sin(p.h), z=p.z-d*Math.cos(p.h);
    if(p.turn){const k=p.turn/p.length;x=p.x+(Math.cos(p.h)-Math.cos(h))/k;z=p.z-(Math.sin(h)-Math.sin(p.h))/k;}
    let y=0,pitch=0,roll=0,gear=1;
    if(p.opts.rotate)pitch=.07*smooth((f-.85)/.15);
    if(p.opts.rollout)pitch=.068*(1-smooth(f/.30));
    if(p.opts.aloft){y=105;gear=p.opts.deploy?smooth((u-.38)/.53):0;}
    if(p.opts.rise||p.opts.descend){
      const rise=p.opts.rise;
      const v=rise?f:1-f;y=105*smooth(v);
      const slope=(rise?1:-1)*105*6*v*(1-v)/p.length;
      pitch=rise?Math.atan(slope)+.07*(1-smooth(v/.4)):.035*smooth((1-v)/.21)+.033*(1-smooth(v/.23));
      gear=rise?1-smooth((v-.10)/.28):1;
    }
    // Pitch about the main tyre contact while rotating and lowering the nose on rollout.
    if(gear>.995)y+=Math.max(0,2.40*Math.sin(pitch)+.56*(1-Math.cos(pitch)))*(1-smooth(y/2));
    if(p.opts.bank){
      // Roll in and out separately to keep passengers' horizon continuous on entry and exit.
      roll=-.36*smooth(u/.16)*smooth((1-u)/.16);
    }
    return {x,y,z,yaw:-h,pitch,roll,speed,distance:p.from+d,gear,phase:p.name,duration:elapsed};
  }
  flight.duration=elapsed;
  flight.phases=phases.map(p=>({name:p.name,time:p.at,duration:p.duration}));
  window.TransitFlight=flight;
})();
