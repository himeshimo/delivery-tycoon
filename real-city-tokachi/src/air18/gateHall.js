// OBO, Gate 3. Dimensions are fitted to the existing 2F opening, in metres.
// Shared backlit canvas path from app/led.js. No images or remote flight feeds.
const Gate3Hall=(()=>{
 function install({room,point,a,base,kit,b,picture,glowing}){
   const rig=GateHardware.build(THREE),[X,Z]=point(42,-32.44);
   const root=rig.root;root.position.set(X,base,Z);root.rotation.y=-a;
   room.add(root);Boarding3.mount(rig);
   const {put,rod}=kit;
   const ink=0x222429, steel=0x9c9fa3,white=0xdedcd4;
   const box=(x,y,z,w,h,d,col,m)=>b(x+42,y,z-32.44,w,h,d,col,0,m);

   // A single texture sheet serves both displays and the tread markings.
   const tex=picture(2048,1536,g=>{
     const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
     function type(t,x,y,n,c='#fff',align='left',weight=600){
       g.font=weight+' '+n+'px "Yu Gothic","Meiryo",sans-serif';g.fillStyle=c;g.textAlign=align;g.fillText(t,x,y)
     }
     const mint='#6cf5cf';
     fill('#101116',0,0,2048,1536);
     // Historical sample on the supplied panel. No live flight updates.
     type('搭乗口',183,91,58,'#fdfefa','center');
     type('Gate',183,143,42,'#edeff3','center');
     type('登机口  登機口  탑승구',183,195,27,'#cacbd1','center');
     type('3',183,634,491,'white','center',500);
     const sky=g.createLinearGradient(0,16,0,692);
     sky.addColorStop(0,'#292397');sky.addColorStop(.5,'#343bb2');sky.addColorStop(1,'#222570');
     fill(sky,380,0,1188,694);
     type('東京（羽田）',414,140,119);
     type('Tokyo  /  Haneda',421,211,52,'#ddf2ff');
     fill('#191857',1290,23,244,72);type('表示例',1497,76,45,'#dcf0ff','right');
     fill('#f2f4ff',420,255,210,78);type('JAL',521,316,66,'#c82532','center',800);
     type('576',648,315,62);type('19:50',1088,325,84,'#e5e7fa','right');type('▶',1149,316,65,'#fe836c','center');type('19:55',1515,334,104,'#fff','right',500);
     fill('#10143b',380,399,1188,104);type('搭乗中',424,476,66,'#77f6ce');
     type('Now boarding',772,470,50,'#88fbd1');
     type('次の便',422,575,39);type('Next flight',422,622,29,'#c9d6fa');
     fill('#323573',708,522,820,141);
     // Separate direction sign, black backing, white arrow and mint letters.
     fill('#11151a',0,704,2048,328);
     g.fillStyle='#f9fdfb';g.fill(new Path2D('M55 861 L146 770 L181 804 L134 851 H255 V894 H134 L181 939 L146 972 Z'));
     type('1,2',278,965,238,mint);fill('#60635f',970,727,3,281);
     type('搭 乗 口',1352,813,92,mint,'center');
     type('Boarding Gate',1352,902,74,mint,'center');
     type('登机口    登機口    탑승구',1352,976,46,mint,'center');type('3',1855,987,283,mint,'center');
     // Wheeled seat-class information stand. Original diagrams, no photos.
     fill('#ece9e2',0,1040,388,496);
     type('お座席のご案内',194,1105,39,'#242125','center');
     type('BOEING 737-800',367,1136,17,'#515254','right');
     for(let j=0;j<2;j++){
       const y=1152+j*179;
       fill('#ccc9c6',20,y,350,2);
       fill('#af2036',20,y+23,107,29);
       type(j?'クラス J':'普通席',74,y+46,19,'white','center');
       for(let r=0;r<2;r++)for(let i=0;i<(j?4:6);i++){
         const x=80+i*(j?56:37)+r*22+(i>=(j?2:3)?23:0),z=y+70+r*26;
         const w=j?43:28;
         fill('#494751',x,z,w,56);fill('#837f82',x+3,z+3,w-7,41);
         fill(j?'#a43a49':'#353a49',x+7,z+8,w-14,22);fill('#d2cbbe',x+3,z+40,w,13);
       }
     }
     fill('#249770',420,1044,340,340);
     fill('white',460,1088,103,257);
     g.strokeStyle='white';g.lineWidth=24;g.lineJoin='round';
     for(const p of ['M713 1215H649L620 1166 555 1187 572 1242 620 1263 655 1340',
                      'M617 1171L600 1250 555 1314H498'])g.stroke(new Path2D(p));
     g.fillStyle='white';g.beginPath();g.arc(635,1123,30,0,7);g.fill();
   },false);
   const mat=glowing(tex,1.08),faces=[],uv=[];
   function decal(x,y,z,w,h,U,V,W,H){
     for(const i of [0,1,2,2,3,0]){
       const a=+(i===1||i===2),b=+(i>1);
       faces.push(x+(a-.5)*w,y+(b-.5)*h,z);
       uv.push((U+1+a*(W-2))/2048,1-(V+1+(1-b)*(H-2))/1536)
     }
   }
   function panel(x,y,z,w,h,screen){
     const depth=screen ? .157 : .121;
     put('powder',42+x,y,z-32.44,ink,w+.069,h+.074,depth);
     put('bezel',42+x,y,z-32.44+depth*.38,0x393d42,w+.052,h+.054,.048);
     for(const s of [-1,1]){
       const x0=x+s*w*.362,len=3.64-y-h/2;
       box(x0,y+h/2+len/2,z,.036,len,.036,ink,4);
       box(x0,3.64,z,.138,.059,.116,ink,4);
       box(x0,y+h/2,z,.115,.105,.066,steel,4)
     }
     const plane=z+depth/2+.017;
     if(screen)decal(x,y,plane,w,h,0,0,1568,694);
     else decal(x,y,plane,w,h,0,704,2048,328)
   }
   panel(-.12,2.96,.45,1.48,.685,true);
   panel(.93,2.608,-1.47,2.23,.355,false);
   // Broken fascia, brushed threshold, inset fluorescent tubes and trim.
   for(const d of [-1,1]){
     const x=1.28*d;
     box(x,.006,-.956,1.33,.012,.127,steel,4);
     for(const k of [-1,1])box(x,.013,-.956+k*.038,1.325,.003,.009,0x535659,4);
     box(d*2.433,1.5,-.946,.111,3,.134,steel,4);
     for(let i=0;i<17;i++)box(d*2.387,i*.144+.165,-.873,.152,.044,.036,0x757c7c,4);
     box(d*3.72,3.98,-.73,2.45,2.53,.211,white,5);
     box(d*3.72,3.06,-.61,2.45,.107,.08,0x68615c,4);
     box(d*3.72,2.97,-.57,2.39,.054,.11,0xfffeec);
     box(d*2.51,3.53,-.71,.017,1.025,.211,ink);
     for(let j=0;j<4;j++)box(d*2.5,3.068+j*.123,-.861,.046,.085,.032,steel,4)
   }
   box(0,4.12,-.947,4.9,2.17,.18,white,5);
   box(0,3.021,-.94,4.86,.163,.199,steel,4);
   box(0,3.017,-.835,4.8,.097,.017,0x454847,4);
   // Local wall and soffit on the shop side. Window bays remain visible west.
   box(3.78,1.413,-.603,2.55,2.826,.134,0xd5cdbf,5);
   box(3.78,.071,-.523,2.55,.141,.047,0x38302b,7);
   for(const x of [2.55,3.81,4.99])box(x,1.447,-.533,.013,2.587,.022,0x999389,4);
   decal(2.256,2.85,-.751,.255,.255,420,1044,340,340);
   // The paired equipment plinths are flush with the carpet. The central
   // partition and the two windows leave both walking channels open.
   for(const d of [-1,1]){
     box(d*1.28,.004,.008,1.61,.008,1.74,0x4f4d52,4);
     for(const z of [-.81,.84])box(d*1.28,.009,z,1.61,.003,.012,0x989395,4);
   }
   box(.0,1.498,-1.67,1.486,2.996,.139,0xcfc8bc,5);
   box(.0,.072,-1.584,1.487,.144,.043,0x39332f,7);
   for(const d of [-1,1]){
     const x=d*3.08;
     box(x,1.842,-.175,1.18,3.684,1.511,0x5f3c28,7);
     for(let j=0;j<36;j++)box(x-.575+j*.033,1.837,.585,.008,3.673,.01,j%3?0x513320:0x785039,7);
     box(x,.064,.598,1.193,.128,.072,steel,4);
     box(x,3.6,.598,1.198,.034,.078,0x715b4f,7);
   }
   // Backlit escape sign, recessed ceiling returns and linear light diffusers.
   box(2.256,2.85,-.87,.31,.315,.118,0xefefe2);
   box(2.256,2.85,-.803,.264,.261,.028,0x239f7b);
   box(2.23,2.845,-.783,.081,.167,.023,0xfffbe8);
   for(const x of [-4.46,-1.46,1.54,4.54]){
     box(x,3.727,-.025,2.99,.118,2.51,0xc5c3be,3);
     box(x,3.627,.448,2.94,.076,.227,steel,4);
     box(x,3.58,.448,2.89,.024,.163,0xfffeeb);
     for(const z of [-.97,1.13])box(x,3.664,z,2.98,.008,.014,0x726f6d,4)
   }
   box(.036,3.635,.48,.568,.088,.369,0x9d9c98,4);
   for(let i=0;i<9;i++)box(.036,3.589,.37+i*.028,.424,.015,.016,0x514e4a,4);
   for(let i=0;i<3;i++){
     const z=2.47+i*1.85;
     box(0,3.745,z,11.96,.12,1.849,0xcfc9c1,3);
     for(const d of [-1,1]){
       box(d*1.628,3.658,z,2.594,.056,.20,steel,4);
       box(d*1.628,3.62,z,2.54,.021,.157,0xfffee5)
     }
   }
   const placard=-2.645;
   put('powder',42+placard,1.455,-31.496,steel,.75,1.036,.05);
   decal(placard,1.455,.981,.713,.998,0,1040,388,496);
   for(const s of [-1,1]){
     const x=42+placard+s*.252;
     rod([x,.08,-31.496],[x,1.096,-31.496],.033,steel);
     rod([x,.075,-31.78],[x,.075,-31.2],.042,steel);
     for(const z of [-31.763,-31.233])put('tube',x,.047,z,0x373b40,.081,.046,.081,0,0,Math.PI/2);
   }
   // Short baggage trolley and service barrier on the side of the frame.
   const tube=(p,q,d=.028,c=steel)=>rod([p[0]+42,p[1],p[2]-32.44],[q[0]+42,q[1],q[2]-32.44],d,c);
   for(const side of [-1,1]){
     const x=-2.137+.149*side, y=.94;
     tube([x,.146,.578],[x,y,.911],.034);
     tube([x,.145,.57],[x,.145,1.25],.036);
     for(const z of [.6,1.22]){
       put('tube',42+x,.068,z-32.44,0x272729,.119,.049,.119,0,0,Math.PI/2);
       tube([x,.068,z],[x,.148,z],.034);
     }
     for(const h of [.51,.68])tube([x,h,.77],[x,h,1.05],.024);
     tube([x,.51,1.05],[x,.68,1.05],.02);
   }
   tube([-2.286,.94,.911],[-1.988,.94,.911],.045,0x342f29);
   for(const z of [.6,.71,.82,.93,1.04,1.15,1.24])tube([-2.286,.145,z],[-1.988,.145,z]);
   for(const h of [.51,.56,.62,.68])tube([-2.286,h,1.05],[-1.988,h,1.05],.014);
   put('powder',39.863,.614,-31.353,0xbe812d,.273,.211,.039);
   put('lip',39.863,.617,-31.329,0xeaa944,.266,.205,.016);
   // Side rail only. The safety bar across the lane is removed during boarding.
   for(const x of [2.25,2.921]){
     tube([x,.02,.803],[x,.772,.803],.044);
     put('tube',42+x,.018,-31.637,0x363533,.252,.027,.252)
   }
   for(const h of [.139,.754])tube([2.25,h,.803],[2.921,h,.803],.043);
   put('pane',44.59,.441,-31.637,0x8094a4,.642,.576);
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(faces,3));
   geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   const labels=new THREE.Mesh(geo,mat);labels.name='OBO 3 · wayfinding and scanner mats';root.add(labels)
 }
 return {install}
})();
