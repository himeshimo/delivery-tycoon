// OBO 3. Local frame in metres: +Y up, +Z arrivals from the holdroom.
// Air18 owns the floors and collisions. No clocks, input or navigation here.
const GateHardware=(()=>{
 const half=Math.PI/2;
 const finish={
   ivory:[0xf7f7fb,.34,.04],pearl:[0xd1d5d7,.33,.24],black:[0x222c37,.26,.18],
   joint:[0x161c22,.57,.09],chrome:[0xc9ced1,.23,.83],steel:[0xa3a9ac,.37,.64],
   lens:[0x082434,.14,.38],glass:[0x96c8d4,.16,.07],tint:[0x46a8b5,.23,.36]
 };

 // Himeyama/nambu-simulator f55cace app/wickets.js via station16/wickets.js.
 const bow = (cl, ch, rl, rh, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cl - Math.cos(a) * rl, ch + Math.sin(a) * rh]; });
 const arcs=[];
 const offset=(L,a,b)=>(L[4]||0)*a+(L[5]||0)*b+L[1]*Math.abs(a)*.5+
   L[2]*Math.abs(b)*.5+L[3]*(1-Math.abs(a)-Math.abs(b));

 // Sweep rounded sections along the local normal. Varying widths, offsets
 // and slopes describe the moulded end caps, waist and terminal housings.
 function fabrication(T){
   const data=[],indices=[];
   function loft(color,x,y,z,bands,pitch=0,yaw=0,steps=4){
     const [hex,rough,metal,emissive=0]=color,rgb=new T.Color(hex);
     const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
     function vertex(u,v,d,a,b,c,s,t){
       const q=d*cp-v*sp,n=c*cp-b*sp;
       data.push(x+u*cy+q*sy,y+v*cp+d*sp,z-u*sy+q*cy,
                 a*cy+n*sy,b*cp+c*sp,-a*sy+n*cy,s,t,
                 rgb.r,rgb.g,rgb.b,color[4]||0,rough,metal,emissive,4);
     }
     const count=4*(steps+1);
     const corners=arcs[steps]??=[0,1,2,3].map(i=>bow(0,0,1,1,180-i*90,90-i*90,steps));
     let last=0;
     for(let k=0;k<bands.length;k++){
       const [d,w,h,r,u0=0,v0=0]=bands[k],start=data.length/16;
       const prev=bands[Math.max(k-1,0)],next=bands[Math.min(k+1,bands.length-1)];
       const end=!k||k===bands.length-1;
       let path=0,prevX=0,prevY=0;
       for(let corner=0;corner<4;corner++){
         const ex=corner===0||corner===3?1:-1,ey=corner<2?1:-1;
         for(const [a,b] of corners[corner]){
           const u=u0+ex*(w/2-r)+r*a,v=v0+ey*(h/2-r)+r*b;
           if(end)vertex(u,v,d,0,0,k?1:-1,u,v);
           else{
             if(data.length/16!==start)path+=Math.hypot(prevX-u,prevY-v);
             prevX=u;prevY=v;
             const slope=(offset(prev,a,b)-offset(next,a,b))/(next[0]-prev[0]);
             const s=1/Math.sqrt(1+slope*slope);
             vertex(u,v,d,s*a,s*b,s*slope,path,d);
           }
         }
       }
       if(end){
         const mid=data.length/16;
         vertex(u0,v0,d,0,0,k?1:-1,u0,v0);
         for(let i=0;i<count;i++){
           const l=start+i,r=start+(i+1)%count;
           indices.push(mid,k?l:r,k?r:l);
         }
       }else if(k>1)for(let i=0;i<count;i++){
         const l=last+i,r=last+(i+1)%count;
         indices.push(l,r,r+count,l,r+count,l+count);
       }
       last=start;
     }
   }
   // Round over both lips of a pressed section. The duplicated caps keep
   // the front planar while neighbouring bands share a smooth normal.
   function shell(color,x,y,z,w,h,d,r,b=.003,pitch=0,yaw=0,steps=r<.005?1:r<.014?2:3){
     b=Math.min(b,r*.85,d*.46);
     const edge=(pos,bite)=>[pos,w-2*bite,h-2*bite,r-bite];
     const a=edge(-d*.5,b),f=edge(d*.5,b);
     loft(color,x,y,z,[a,a,edge(-d*.5+b,0),edge(d*.5-b,0),f,f],pitch,yaw,steps);
   }
   function pipe(color,path,radius){
     const offset=data.length/16;
     const geo=new T.TubeGeometry(path,20,radius,12,false);
     const {position:p,normal:n,uv}=geo.attributes,rgb=new T.Color(color[0]);
     for(let i=0;i<p.count;i++)
       data.push(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i),
         rgb.r,rgb.g,rgb.b,0,color[1],color[2],0,4);
     for(const i of geo.index.array)indices.push(i+offset);
     geo.dispose();
   }
   function mesh(parent,name,count=1,pane=false){
     const g=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(data),16);
     for(const [label,n,start] of [['position',3,0],['normal',3,3],['uv',2,6],['paint',4,8],['finish',4,12]])
       g.setAttribute(label,new T.InterleavedBufferAttribute(buf,n,start));
     g.setIndex(indices);
     if(typeof BakeR3!=='undefined')BakeR3.mesh(name.slice('OBO 3 · '.length),g);
     const inst=new T.InstancedMesh(g,TerminalKit.material(pane),count);
     inst.name=name;
     const white=new T.Color(0xffffff);
     for(let i=0;i<count;i++)inst.setColorAt(i,white);
     parent.add(inst);
     return inst;
   }
   return {loft,shell,mesh,pipe}
 }

 const postX=[-1.935,-.727,.727,1.935];
 // A pair of separate heads leaves a pocket for the sliding pane.
 function cases(T,root){
   const {ivory,pearl,joint,black,steel,chrome,lens}=finish;
   const m=fabrication(T),s=m.shell;
   const lit=[0x23e4df,.22,.04,.87,1];
   for(const dir of [-1,1]){
     const z=dir*.426;
     s(joint,0,.021,z,.281,.796,.042,.01,.005,half);
     s(steel,0,.071,z,.276,.786,.058,.014,.004,half);
     const low=[.094,.257,.768,.023],high=[.942,.175,.692,.037,0,dir*.004];
     m.loft(ivory,0,0,z,[
       low,low,[.11,.275,.792,.03],[.85,.275,.792,.03],
       [.894,.273,.79,.031],[.921,.266,.778,.037],
       [.936,.237,.751,.044],[.94,.21,.705,.041],high,high
     ],half,0,6);
     // Back-painted acrylic light guide and recessed pearl service hatch.
     s(pearl,0,.512,z,.76,.811,.276,.049,.006,0,half,5);
     s(lit,0,.512,z,.739,.792,.278,.041,.003,0,half,5);
     s(pearl,0,.512,z,.703,.753,.281,.032,.004,0,half,5);
     s(ivory,0,.512,z,.694,.745,.282,.028,.004,0,half,5);
     s(steel,0,.451,z,.03,.142,.283,.014,.002,0,half);
     s(lens,0,.451,z,.021,.131,.287,.01,.002,0,half);
     for(const y of [.287,.714]){
       s(chrome,0,y,z-dir*.158,.053,.053,.285,.026,.003,0,half);
       s(joint,0,y,z-dir*.158,.044,.044,.286,.021,.002,0,half);
       s(lens,0,y,z-dir*.158,.032,.032,.29,.015,.002,0,half);
     }
     // Dark moulding at the retraction slit, with a rubber sweep.
     s(black,0,.504,dir*.031,.263,.79,.017,.036);
     s(joint,0,.504,dir*.021,.225,.742,.01,.027);
     s(pearl,0,.812,dir*.823,.122,.082,.006,.019);
   }
   // Four heads share identical, symmetrical casings.
   const cases=m.mesh(root,'OBO 3 · return housings',4);
   const mat=new T.Matrix4();
   for(let i=0;i<4;i++)cases.setMatrixAt(i,mat.makeScale(.84,1,.72).setPosition(postX[i],0,0));
   cases.computeBoundingSphere();
   const colors=[0x27d4d7,0x21e583,0xe92749,0xfe6187].map(c=>new T.Color(c)),last=[-1,-1];
   return (lane,state)=>{
     if(last[lane]===state)return;
     last[lane]=state;
     for(let n=2*lane;n<2*lane+2;n++)cases.setColorAt(n,colors[state]);
     cases.instanceColor.needsUpdate=true;
   }
 }
 // Passenger-facing touch-free reader on the right-hand side of both lanes.
 const readerAngle=.23;
 const readerX=i=>postX[i*2+1];
 function detector(T,root){
   const {ivory,pearl,steel,lens,joint}=finish;
   const m=fabrication(T),s=m.shell;
   const clearance=.15;
   const v=(x,y)=>new T.Vector3(x,y+clearance,-.12);
   // Upright and quarter turn to the downward-facing detector.
   s(pearl,0,1.243+clearance/2,-.12,.051,.051,.62+clearance,.025,.003,half,0,5);
   s(pearl,.247,1.671+clearance,-.12,.267,.049,.049,.024,.003,0,0,5);
   m.pipe(pearl,new T.CubicBezierCurve3(v(0,1.55),v(0,1.617),v(.054,1.671),v(.121,1.671)),.025);
   s(steel,0,.946,-.12,.084,.084,.024,.038,.004,half);
   s(ivory,.34,1.663+clearance,-.12,.126,.077,.046,.019,.006,half);
   s(steel,.34,1.639+clearance,-.12,.11,.063,.018,.012,.002,half);
   s(lens,.34,1.628+clearance,-.12,.045,.044,.008,.021,.002,half);
   s(ivory,.008,1.405,-.118,.078,.084,.081,.014,.004,-.33);
   s(joint,.015,1.392,-.077,.04,.043,.012,.008,.002,-.33);
   s(lens,.015,1.391,-.07,.022,.022,.008,.01,.001,-.33);
   const arm=m.mesh(root,'OBO 3 · over-lane detectors',2);
   for(let i=0;i<2;i++)arm.setMatrixAt(i,new T.Matrix4().makeTranslation(postX[2*i],0,0));
   arm.computeBoundingSphere();
 }
 function readers(T,root){
   const {ivory,pearl,joint,black,steel,chrome,lens}=finish;
   const m=fabrication(T),s=m.shell;
   s(steel,0,.608,.616,.131,.131,.127,.025,.008,half);
   s(steel,0,.634,.723,.092,.206,.034,.017,.004,half);
   s(ivory,0,.669,.7,.203,.316,.111,.018,.007,half);
   s(pearl,0,.671,.857,.153,.086,.005,.009,.002);
   s(chrome,0,.726,.717,.142,.203,.008,.018,.002,half);
   s(lens,0,.729,.717,.132,.186,.008,.01,.002,half);
   for(const d of [-1,1])s(black,d*.084,.725,.717,.013,.207,.01,.006,.002,half);
   s(steel,0,.955,.358,.088,.071,.102,.021,.009,half);
   s(chrome,0,.983,.358,.128,.081,.037,.017,.007,half);
   const pos=(z)=>[0,1.074+Math.sin(readerAngle)*z,.382+Math.cos(readerAngle)*z];
   s(steel,...pos(-.017),.151,.189,.064,.02,.008,readerAngle);
   s(ivory,...pos(.008),.169,.204,.056,.019,.008,readerAngle);
   s(joint,...pos(.035),.144,.178,.007,.006,.002,readerAngle);
   s(lens,...pos(.039),.142,.175,.006,.006,.001,readerAngle);
   // Powder-coated read head, bezel gasket, screw recesses and service vents.
   s(joint,0,.697,.8584,.164,.002,.002,.0008,.0003);
   for(const side of [-1,1]){
     for(let i=0;i<5;i++)s(joint,.1015*side,.65,.642+i*.012,.005,.022,.0015,.002,.0004,0,half);
     const x=side*.0728,y=.091;
     s(steel,x,1.074+Math.cos(readerAngle)*y+.036*Math.sin(readerAngle),.382-Math.sin(readerAngle)*y+.036*Math.cos(readerAngle),
       .005,.005,.003,.0024,.0005,readerAngle);
   }
   const terminals=m.mesh(root,'OBO 3 · optical readers',2);
   const mat=new T.Matrix4();
   for(let i=0;i<2;i++)terminals.setMatrixAt(i,mat.makeTranslation(readerX(i),0,0));
   terminals.computeBoundingSphere();
 }
 function desk(T,root){
   const {ivory,pearl,joint,black,steel,chrome,lens}=finish;
   const m=fabrication(T),s=m.shell;
   s(joint,0,.018,.093,1.188,1.104,.036,.018,.004,half);
   s(steel,0,.094,.093,1.181,1.091,.146,.015,.004,half);
   s(pearl,0,.528,.093,1.19,1.1,.735,.013,.004,half);
   s(joint,0,.53,.652,1.276,.022,.775,.009,.004,half);
   s(steel,0,.086,.658,1.27,.053,.153,.009,.004,half);
   s(pearl,0,.47,.669,1.269,.614,.026,.008,.003);
   s(ivory,0,.879,.668,1.267,.19,.026,.008,.003);
   for(const d of [-1,1]){
     for(const y of [.329,.706])s(pearl,.297*d,y,-.469,.589,.371,.022,.01,.005);
     s(chrome,.163*d,.79,-.488,.113,.019,.034,.009,.003);
     s(black,.641*d,.488,.663,.011,.953,.044,.004,.002);
   }
   s(steel,0,.915,.079,1.191,1.136,.06,.016,.003,half);
   s(ivory,0,.967,.079,1.199,1.142,.049,.017,.004,half);
   s(ivory,0,.99,.113,1.198,1.136,.037,.02,.006,half);
   // Two folded fascia panels with an inset lower trim and fixing buttons.
   s(steel,0,.162,.6825,1.262,.012,.004,.002,.0007);
   s(joint,0,.779,.682,1.259,.005,.003,.001,.0005);
   s(steel,0,.785,.682,1.258,.003,.002,.001,.0004);
   for(const x of [-.581,.581])for(const y of [.19,.748]){
     s(steel,x,y,.683,.012,.012,.003,.0058,.0008);
     s(joint,x,y,.685,.005,.001,.0005,.0003,.0001);
   }
   // Lavender card holder and its folded foot on the passenger's right.
   s(pearl,.376,1.016,.519,.334,.124,.016,.01,.002,half);
   s([0xb79fbc,.37,.04],.376,1.111,.574,.314,.197,.009,.006,.002,.084);
   // Service monitor facing the pier, hinge, cable grommet and thermal printer.
   s(black,.084,1.019,-.064,.272,.19,.02,.035,.004,half);
   s(joint,.084,1.141,-.072,.066,.051,.245,.017,.006,half);
   s(steel,.084,1.276,-.039,.123,.102,.081,.031);
   s(black,.084,1.29,.002,.423,.264,.041,.021,.007,-.118);
   s(joint,.084,1.29,.031,.27,.189,.034,.02,.005,-.118);
   for(let n=0;n<10;n++)s(steel,.084,1.257+n*.008,.05-(n-5)*.001,.128,.003,.004,.001,.0004,-.118,0,1);
   s(black,.084,1.02,-.306,.339,.136,.021,.012,.004,half);
   s(pearl,-.274,1.078,.067,.219,.295,.14,.034,.014,half);
   s(ivory,-.274,1.156,.067,.215,.288,.036,.037,.006,half);
   s(black,-.274,1.176,.061,.161,.017,.006,.007,.002,half);
   s(chrome,-.274,1.209,.061,.127,.003,.076,.001,.0003,half-.24);
   // Fixed vision panels ahead of the retraction pockets.
   const guard=fabrication(T);
   for(const side of [-1,1]){
     s(joint,side*2.307,.016,0,.109,.27,.032,.014,.006,half);
     s(ivory,side*2.307,.394,0,.103,.27,.728,.014,.006,half);
     for(const y of [.163,.649]){
       s(steel,side*2.161,y,.078,.298,.023,.035,.006);
       s(chrome,side*2.092,y,.102,.042,.042,.046,.02);
     }
     guard.shell(finish.glass,side*2.16,.441,.081,.242,.687,.011,.012);
     guard.shell(finish.glass,side*2.16,.441,-.081,.242,.687,.011,.012);
     s(chrome,side*2.16,.786,.081,.242,.008,.016,.003);
   }
   guard.mesh(root,'OBO 3 · fixed glass',1,true);
   m.mesh(root,'OBO 3 · service counter');
 }

 function artwork(T){
   // One atlas for both readers, their lights, the glass labels and the desk.
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=1024;
   const g=canvas.getContext('2d');
   const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", sans-serif';
   // Drawing helpers copied from the Nambu wicket atlas.
   const fill = (color, ...r) => { g.fillStyle = color; g.fillRect(...r); };
   const text = (value, x, y, size, color, width) => { Object.assign(g, { fillStyle: color, font: `bold ${size}px ${GOTHIC}`, textAlign: "center", textBaseline: "middle" }); g.fillText(value, x, y, width); };
   const round = (color, x, y, w, h, r) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
   const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
   const dark='#102331',paper='#f6fbf9';
   fill(dark,0,0,1024,1024);
   for(let i=0;i<4;i++){
     const color=['#117aff','#00bb76','#db3526','#007e70'][i];
     g.save();g.translate(0,i*256);
     fill(paper,0,0,184,252);
     fill(color,0,0,184,40);
     text(['搭乗手続き','認証完了','読取エラー','ご搭乗'][i],92,21,23,paper,160);
     if(!i){
       // Illustrate phone orientation without generating a usable boarding pass.
       g.save();g.translate(92,117);g.rotate(.31);
       round(dark,-33,-60,66,120,9);fill(paper,-28,-49,56,94);
       fill('#52aedf',-28,-49,56,23);
       for(let k=0;k<8;k++)for(let j=0;j<8;j++)if((k*3+j*j+k*j)%7<3)
         fill(dark,k*5-20,j*5-19,5,5);
       dot(0,53,4,paper);g.restore();
       fill('#69cadd',18,167,148,4);
     }else{
       dot(92,118,56,color);
       g.beginPath();
       if(i===2){g.moveTo(70,96);g.lineTo(114,140);g.moveTo(114,96);g.lineTo(70,140)}
       else{g.moveTo(64,118);g.lineTo(84,140);g.lineTo(122,95)}
       g.lineWidth=10;g.strokeStyle=paper;g.stroke();
     }
     text(['かざしてください','お進みください','もう一度どうぞ','お気をつけて'][i],92,201,19,dark,167);
     text(['SCAN HERE','PROCEED','TRY AGAIN','THANK YOU'][i],92,227,13,color,168);
     fill('#e9f3f8',200,0,212,252);
     for(const x of [213,399])for(const y of [13,239]){
       fill(color,x<300?x:x-33,y<100?y:y-5,33,5);
       fill(color,x<300?x:x-5,y<100?y:y-33,5,33);
     }
     text(['QR / IC','OK','RETRY','OK'][i],306,122,34,color,154);
     text('SCAN',306,154,16,'#66849c');
     // Two rows of separated, circular LEDs, plus the down-left matrix.
     for(let n=0;n<18;n++)dot(613,9+n*13.7,5.2,i?color:'#6db9ff');
     fill('#08121b',424,0,166,80);
     for(let u=-9;u<=9;u++)for(let v=-5;v<=5;v++){
       const active=i<2?Math.abs(u+v)<2&&Math.max(Math.abs(u),Math.abs(v))<=4||u>=-4&&u<=1&&v===4||v>=-1&&v<=4&&u===-4:
                        Math.abs(Math.abs(u)-Math.abs(v))<1.45;
       dot(507+u*7.3,40+v*6.8,2.81,active?(i<2?'#5bff90':i===2?'#ff3045':'#ff456b'):'#1e3039');
     }
     g.restore();
   }
   fill('#ffcd34',640,0,376,95);
   text('⚠　扉にご注意',828,33,33,'#161c1d',356);
   text('CAUTION    AUTOMATIC GATE',828,72,21,'#161c1d',345);
   fill('#c8d1d2',640,104,376,165);
   for(let i=0;i<14;i++)for(let j=0;j<5;j++)dot(670+i*24,130+27*j,7.6,'#273342');
   fill('#132b38',640,280,376,223);
   fill('#2b6583',640,280,376,46);
   text('OBO    03        BOARDING',823,302,23,paper,330);
   for(let j=0;j<7;j++)for(const x of [660,752,850,936])
     fill(j===1?'#8af7c8':'#778e98',x,347+j*21,58+(x+j*7)%15,7);
   fill('#26313a',640,520,376,140);
   for(let j=0;j<5;j++)for(let i=0;i<15;i++)fill('#596571',650+i*24,531+j*24,20,20);
   const map=new T.CanvasTexture(canvas);
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   return new T.MeshBasicMaterial({map,color:0xeeeeee});
 }
 function decals(T){
   const xyz=[],uvs=[],idx=[],panels=[];
   function patch(x,y,z,w,h,pitch,rect,lane=-1,rear=false){
     const [u,v,a,b]=rect,at=xyz.length/3,begin=uvs.length;
     for(const [i,j] of [[0,1],[1,1],[1,0],[0,0]]){
       const localY=(.5-j)*h;
       xyz.push(x+(i-.5)*w*(rear?-1:1),y+Math.cos(pitch)*localY,z-Math.sin(pitch)*localY);
       uvs.push((u+i*a)/1024,1-(v+j*b)/1024);
     }
     idx.push(at,at+1,at+2,at,at+2,at+3);
     if(lane>=0)panels.push({lane,begin,state:0,original:new Float32Array(uvs.slice(begin))})
   }
   function finish(parent,mat,count=1){
     const geo=new T.BufferGeometry(),uv=new T.Float32BufferAttribute(uvs,2);
     geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
     geo.setAttribute('uv',uv);geo.setIndex(idx);
     const face=count>1?new T.InstancedMesh(geo,mat,count):new T.Mesh(geo,mat);
     face.name=count>1?'OBO 3 · door labels':'OBO 3 · terminal graphics';
     parent.add(face);
     if(count>1)return face;
     if(panels.length)uv.setUsage(T.DynamicDrawUsage);
     return function indicate(lane,state){
       // Nambu Wickets16.indicate: only update regions of the active lane.
       for(const panel of panels){
         if(panel.lane!==lane||panel.state===state)continue;
         const dx=0,dy=-state*.25;
         for (let i = 0; i < panel.original.length; i += 2) {
           uv.array[panel.begin + i] = panel.original[i] + dx;
           uv.array[panel.begin + i + 1] = panel.original[i + 1] + dy;
         }
         panel.state = state;
         uv.needsUpdate = true;
       }
     }
   }
   return {patch,finish};
 }
 function faces(T,root,mat){
   const d=decals(T);
   for(let i=0;i<2;i++){
     const x=readerX(i);
     d.patch(x,1.074+Math.sin(readerAngle)*.044,.382+Math.cos(readerAngle)*.044,
       .136,.171,readerAngle,[3,3,178,246],i);
     d.patch(x,.735,.717,.128,.177,half,[204,4,204,244],i);
     d.patch(x,.671,.862,.145,.076,0,[428,4,158,72],i);
     for(const sign of [-1,1]){
       d.patch(x+.084*sign,.732,.717,.012,.199,half,[605,2,16,248],i);
       const u=postX[2*i+(sign===1?1:0)];
       d.patch(u,.812,.597,.095,.047,0,[644,108,368,157]);
       d.patch(u,.812,-.597,.095,.047,0,[644,108,368,157],-1,true);
     }
   }
   d.patch(.084,1.287,-.021,.395,.234,-.118,[642,282,372,219],-1,true);
   d.patch(.084,1.032,-.306,.33,.126,half,[643,523,370,134]);
   return d.finish(root,mat);
 }

 // Each mirrored pair slides laterally into its two-piece housing. One
 // instance buffer per material, no new transforms or UV buffers per frame.
 function leaves(T,root,mat){
   const pane=fabrication(T),edge=fabrication(T),signs=decals(T);
   const {glass,tint,joint,chrome}=finish;
   pane.shell(glass,.268,.538,0,.512,.701,.012,.037,.002,0,0,6);
   edge.shell(tint,.015,.538,0,.006,.635,.014,.002,.001);
   for(const sign of [-1,1]){
     edge.shell(tint,.267,.538+sign*.348,0,.452,.005,.013,.002,.001);
     signs.patch(.35,.787,sign*.009,.203,.055,0,[644,4,368,87],-1,sign<0);
   }
   for(const y of [.235,.821]){
     edge.shell(chrome,.484,y,0,.033,.033,.019,.016);
     edge.shell(joint,.484,y,0,.026,.026,.025,.012);
   }
   const pieces=[pane.mesh(root,'OBO 3 · sliding glass',4,true),
                 edge.mesh(root,'OBO 3 · clamps',4),signs.finish(root,mat,4)];
   const matrix=new T.Matrix4(),last=[-1,-1];
   const update=(lane,turn)=>{
     const fraction=Math.max(0,Math.min(1,turn));
     if(last[lane]===fraction)return;
     last[lane]=fraction;
     for(const s of [-1,1]){
       matrix.makeRotationY(s>0?0:Math.PI);
       matrix.setPosition((lane?1:-1)*1.28+s*.501*fraction,0,0);
       for(const m of pieces){
         m.setMatrixAt(2*lane+(s>0?1:0),matrix);
         m.instanceMatrix.needsUpdate=true;
       }
     }
   };
   for(const m of pieces){
     m.instanceMatrix.setUsage(T.DynamicDrawUsage);
     m.boundingSphere=new T.Sphere(new T.Vector3(0,.54,0),2.37);
   }
   update(0,0);update(1,0);
   return update;
 }
 function build(THREE){
   const root=new THREE.Group();
   root.name='OBO 3 · automatic boarding gates';
   const atlas=artwork(THREE);
   const illuminate=cases(THREE,root);
   readers(THREE,root);detector(THREE,root);desk(THREE,root);
   const indicate=faces(THREE,root,atlas),slide=leaves(THREE,root,atlas);
   const states={ready:0,ok:1,error:2,passing:3};
   function update(index,turn,status){
     slide(index,turn);
     const state=states[status]??0;
     illuminate(index,state);
     indicate(index,state);
   }
   update(0,0,'ready');update(1,0,'ready');
   return {root,update};
 }
 return {build}
})();
