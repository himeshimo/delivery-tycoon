// Tokachi Obihiro, domestic passenger terminal. Metres, X southeast,
// positive Z towards the curb. Match the authored shell in airport.js.
const Air18=(()=>{
 const a=Math.atan2(2448,922.5), c=Math.cos(a), s=Math.sin(a);
 const point=(x,z)=>[1024+x*c-z*s,20860+x*s+z*c];
 const uv=(X=S.x,Z=S.z)=>[(X-1024)*c+(Z-20860)*s,(Z-20860)*c-(X-1024)*s];
 const f=[.20,4.68,11.55], eye=1.61;
 const stairs=[
   {low:0,x:-13,end:-2,z:-3,w:4,n:27},
   {low:1,x:13,end:-1,z:-8.6,w:2.6,n:40}
 ];
 // Escalators serve 1F—2F. Keep the existing adjacent stair and slab opening.
 const lifts=[{z:-2.65,up:true},{z:-1.55,up:false}];
 let liftBase=0,carriage;
 const entrance=x=>Math.abs(x-6.7)<1.26||Math.abs(x-22.7)<1.26;
 const between=(v,l,h)=>v>l&&v<h;
 const inPlan=(x,z)=>between(x,-34.4,55.8)&&between(z,-33.9,1.5)||
   Pier18R.floor(x,z)!==null;
 function inside(){
   if(S.air||S.drive||S.z<20750)return false;
   const [x,z]=uv();
   return inPlan(x,z)||between(z,1.49,2.55)&&entrance(x);
 }
 const blocked=[
   // Expanded furniture, rails and walls. Each box already includes body clearance.
   [[-34,18.75,-34,-11.9],[18,37,-14,-12.2],[39.8,56,-14,-12.2],
    [12,17,-2.4,1.5],[29,36,-2.3,1.5],[21,46,-31,-27.4],[25,29,-29,-19],
    [-26,-21,-6,-2],[46,51,-6,-2]],
   [[-35,-9.8,-20.8,-17],[-35,-29.6,-18,-8],[-24,-13,-6,-2],[-25,-16,-13.4,-10.7],
    [17.2,35,-13.9,-.3],[24.3,37.3,-20.75,-16.8],[45,56,-22.8,-14],
    [36,56,-16.8,-7],[-34,-3.5,-21.2,-20.6],[1.5,10.6,-21.2,-20.6],[15.4,55.8,-21.2,-20.6],
    [-3.7,-2,-23.9,-19.7],[.2,1.55,-23.9,-19.7],[10.4,11.95,-23.9,-19.7],[14,15.6,-23.9,-19.7],
    [1.5,11,-34,-30.14],[46.4,56,-28.75,-23.1],
    ...[-26,-19,-12,5,12,19,26,33].map(x=>[x-2.45,x+2.45,-27.9,-25.1])],
   [[-.5,20.4,-27.6,-10.4],[16,19.6,-30.1,-27],...[1.3,13.74,23.89].map(x=>[x-.47,x+.47,-33.2,-31.92])]
 ];
 const level=h=>h<(f[0]+f[1])*.5?0:h<(f[1]+f[2])*.5?1:2;
 function walk(x,z,h,car=false){
   if(car){
     return between(z,-34.6,5.97)&&between(x,-35.45,56.9)||between(z,-34.6,2.2)&&between(x,-68,-35)?null:h;
   }
   // Crossing the apron at ground level must never snap the user up to a jetway.
   if(z< -34.25&&h<f[0]+.5)return f[0];
   if(!inPlan(x,z)){
     if(between(x,-67, -34.39)&&between(z,-33.5,-2.9))return null;
     if(between(z,-34.25,5.25)&&between(x,-34.8,56.21)){
       if(z<1.5||!between(x,-6.86,28.3))return null;
       if(z<2.75&&!entrance(x))return null;
       for(const u of [-5.24,2.73,10.7,18.67,26.64])if((x-u)**2+(z-4.47)**2<.74**2)return null;
     }
     return h>f[0]+1?null:f[0];
   }
   if(z< -33&&h>2.8&&h<5.05){
     const floor=Pier18R.floor(x,z);
     return floor!==null&&Math.abs(floor-h)<.31?floor:null;
   }
   for(const t of stairs){
     if(h<f[t.low]-.35||h>f[t.low+1]+.35)continue;
     const r=(x-t.x)/(t.end-t.x),d=Math.abs(z-t.z);
     if(r>0&&r<1&&d<t.w*.5+.24){
       if(!t.low&&z> -3.22){
         for(const lift of lifts)if(lift.lane){
           const y=lift.lane.floor(x+13,z-lift.z,h+liftBase);
           if(y!==undefined)return y===null?null:y-liftBase;
         }
         return null;
       }
       if(d>t.w*.5-.25||!t.low&&z> -3.46)return null;
       const y=f[t.low]+r*(f[t.low+1]-f[t.low]);
       return Math.abs(y-h)<.31?y:null;
     }
   }
   const k=level(h);
   if(Math.abs(f[k]-h)>.31)return null;
   if(k===0){
     if(!between(x,-33.85,55.3)||z< -33.03||z>.93&&!entrance(x))return null;
   }else if(k===1){
     if(!between(x,-33.8,55.25)||z>.84||z< -32.04&&x>39.5&&x<44.5&&Math.abs(x-42)>.58)return null;
   }else if(!between(x,-5.97,25.85)||z< -33.12||z> -6.54)return null;
   if(!k&&Math.abs(z+10.9)<.63&&[-30,-20,-10,0,10,19,29,48].some(q=>Math.hypot(q-x,z+10.9)<.63))return null;
   if(blocked[k].some(([l,r,b,t])=>between(x,l,r)&&between(z,b,t)))return null;
   return f[k];
 }
 function resetTrip(){Pier18R.reset()}
 function resolve(oldX,oldZ,dt=0){
   if(dt&&carriage&&!S.air&&!S.drive&&!S.cab&&Math.abs(oldZ-20860)<29){
     const ride=Lift18R.carry(oldX,oldZ,liftBase+S.h-eye,dt);
     if(ride){S.x+=ride.x;S.z+=ride.z;dirty=freeMoved=true}
   }
   if(oldX===S.x&&oldZ===S.z||S.air||S.drive)return;
   let [x,z]=uv(oldX,oldZ);
   const [u,v]=uv();
   if(Math.abs(u)>95||v>77||v< -81||Math.hypot(x-u,z-v)>120){resetTrip();return}
   if(!dt||S.cab)resetTrip();
   const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.15)),dx=(u-x)/n,dz=(v-z)/n;
   let h=inPlan(x,z)&&!S.cab?S.h-eye:f[0];
   if(h<f[0]||h>f[2]+.3)h=f[0];
   for(let j=0;j<n;j++){
     const px=x,pz=z;
     const X=walk(x+dx,z,h,S.cab);
     if(X!==null){h=X;x+=dx}
     const Z=walk(x,z+dz,h,S.cab);
     if(Z!==null){h=Z;z+=dz}
     if(dt&&!S.cab)Pier18R.step(px,pz,x,z,h);
   }
   [S.x,S.z]=point(x,z);
   if(!S.cab)S.h=h+eye;
   if(S.cab&&Math.hypot(u-x,v-z)>.005)Mobility17.stop();
   if(canTransfer()&&typeof AirLink18!=='undefined'&&Pier18R.take())AirLink18.arrive()

 }
 function canTransfer(){
   if(!inside()||S.cab)return false;
   return Pier18R.ready()&&Pier18R.onDoor(...uv())&&Math.abs(S.h-eye-3.2)<.05;
 }
 function near(){
   if(S.z<20725||S.z>21160||S.air)return false;
   const [x,z]=uv();
   return between(x,-139,258)&&between(z,-77,95);
 }
 function prompt(){
   if(!near())return '';
   if(!inside())return S.cab||S.drive?'空港　降車':'空港　旅客ターミナル';
   const [x,z]=uv(),h=S.h-eye,k=level(h);
   if(z< -33&&h>2.8&&h<5.05)return !Pier18R.armed()?'搭乗口3を通過すると川崎へ接続':z< -71?'機体乗降口　← 川崎へ':z< -51?'搭乗橋 3　↖ 機体乗降口へ':'搭乗橋 3　機体乗降口から川崎へ';
   if(Math.abs(h-f[k])>.15)return h<f[1]?'1F ↔ 2F　出発ロビー':'2F ↔ 3F　展望ホール';
   if(k===2)return '3F　展望ホール';
   if(k===1)return z< -33?'2F　搭乗橋 3':z< -21?'2F　搭乗待合室':'2F　出発ロビー';
   return x>18?'1F　到着ロビー':'1F　チェックイン';
 }
 function alight(){
   if(!near()||inside())return false;
   if(S.drive)leaveTour();
   Mobility17.stop();keys.clear();resetTourView();
   const [x,z]=uv(),door=x>16?22.7:6.7;
   Object.assign(S,{cab:false,h:f[0]+eye,yaw:a+Math.atan2(1-z,door-x),pitch:-.028});
   freeMoved=dirty=true;sync();return true;
 }
 const shots=[
  ['空港 駐車場歩道','CAR PARK',-31.7,33,0,-31.7,-1,2.6],
  ['空港 1F 手続き','CHECK-IN',4.5,-1.14,0,4.58,-13,2.4],
  ['空港 1F 到着','ARRIVALS',25,-5,0,38,-14,2.4],
  ['空港 2F 出発','DEPARTURES',-5.9,-7,1,-1,-21.2,2.09],
  ['空港 2F 搭乗口','BOARDING',35,-29,1,42,-33.2,1.92],
  ['空港 2F 搭乗橋','BRIDGE 3',42,-45,1,42,-24,1.95],
  ['空港 3F 展望','OBSERVATION',8,-32.7,2,21,-74,-3.2]
 ];
 function stops(){
   return shots.map(([name,sub,x,z,k,X,Z,Y])=>{
     const [i,j]=point(x,z),[u,v]=point(X,Z);
     return [name,'OBO · '+sub,[i-74,92,j+36,i,f[k],j],[i,f[k]+eye,j,u,f[k]+Y,v]]
   })
 }

 // Himeyama/nambu-simulator f55cace via station16/led.js (creator permission).
 // Reuse the canvas texture and backlit display directly. Flight data and the
 // airport layout are separate from the independent station timetable.
function picture(width, height, draw, repeat = true) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}
const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", sans-serif';

// 中から光る板。日陰でも読めるように、光の影響を受けない材質にする
const glowing = (map, power = 0.75) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(0.35 + power * 0.65) });
 const boards=new Map();
 function screen(arrival){
   if(!boards.has(arrival)){
     const map=picture(1024,392,g=>{
       const row=(x,y,text,size,color)=>{g.font='bold '+size+'px '+GOTHIC;g.fillStyle=color;g.fillText(text,x,y)};
       g.fillStyle='#0d1a2a';g.fillRect(0,0,1024,392);
       g.fillStyle='#0b1119';g.fillRect(0,0,1024,86);
       row(28,58,arrival?'到着便　Arrivals':'出発便　Departures',46,'#fff');
       row(841,54,'表示例',30,'#cbd9dd');
       [arrival?'到着':'出発','航空会社',arrival?'出発地':'行先',arrival?'到着口':'搭乗口','ご案内'].forEach((str,j)=>row([29,211,423,680,821][j],131,str,26,'#bed7df'));
       for(let j=0;j<3;j++){
         const sky=j===1,y=147+j*80;
         g.fillStyle=j%2?'#184675':'#11335c';g.fillRect(0,y,1024,76);
         row(26,y+55,(arrival?['09:20','11:10','13:40']:['10:10','12:05','14:30'])[j],43,'#fff');
         row(211,y+55,sky?'AIRDO':'JAL',40,sky?'#ffe675':'#ff8479');
         row(419,y+55,'東京 羽田',39,'#fff');
         row(695,y+55,arrival?'2':sky?'2':'3',43,'#fff');
         row(821,y+54,arrival?(j?'定刻':'到着済'):(j?'定刻':'搭乗中'),37,j?'#dae7ed':'#6ae4bb');
       }
     },false);
     boards.set(arrival,glowing(map,1.37));
   }
   return boards.get(arrival)
 }
 // The sun is outside. Evaluate the ceiling light pattern in terminal metres
 // on a single batch instead of allocating a point light for every fixture.
 function lightMaterial(){
   const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
   m.onBeforeCompile=program=>{
     const decl='varying vec3 hallPos18; varying vec3 hallN18;\n';
     program.vertexShader=decl+program.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec2 dq=position.xz-vec2(1024.,20860.);
       mat2 R=mat2(@C@,-@S@,@S@,@C@);
       hallPos18=vec3(R*dq,position.y-@BASE@).xzy;
       hallN18=vec3(R*normal.xz,normal.y).xzy;
     `.replaceAll('@C@',String(c)).replaceAll('@S@',String(s)).replace('@BASE@',ground(1024,20860).toFixed(4)));
     program.fragmentShader=decl+program.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 hp=hallPos18, hn=hallN18;
       vec2 grid=mod(hp.xz+vec2(2.5,2.),vec2(5.,4.))-vec2(2.5,2.);
       float lit=exp(-dot(grid,grid)*.21);
       float edge=smoothstep(.0,.7,min(abs(hp.z+33.4),abs(hp.z-1.1)));
       vec3 light=vec3(1.05,1.0,.97)*(.73+.21*hn.y+.09*hn.x+.23*lit);
       float fl=min(abs(hp.y-.2),min(abs(hp.y-4.68),abs(hp.y-11.55)));
       if(fl<.008 && hn.y>.9){
         light*=.79+.21*edge;
         light+=.16*exp(-dot(grid,grid)*1.7);
         // Diffuse contact bands beneath the standing counters and chairs.
         float shadow=1.;
         if(hp.y<1.){
           float column=length(vec2(mod(hp.x+5.,10.)-5.,hp.z+10.9));
           if(hp.x<18.)shadow*=.46+.54*smoothstep(0.,1.74,hp.z+12.36);
           if(hp.x>19.)shadow*=.65+.35*smoothstep(.0,1.5,hp.z+13.);
           if(hp.x>14.)shadow*=.79+.21*smoothstep(.0,1.5,abs(hp.z+.8)-.64);
           if(hp.x<13.)shadow*=.55+.45*smoothstep(.22,.91,column);
           if(hp.x< -2.)shadow*=.71+.29*smoothstep(0.,.83,abs(hp.z+3.)-2.);
         }else if(hp.y<6.){
           if((hp.x< -9.7)||(hp.x>2.6&&hp.x<35.3)){
             float pos=mod(hp.x+(hp.x<0.?1.5:-1.5),7.)-3.5;
             vec2 d=max(vec2(abs(pos)-1.62,abs(hp.z+26.5)-.84),vec2(0.));
             shadow*=.58+.42*smoothstep(0.,1.26,length(d));
           }
           shadow*=.72+.28*smoothstep(.08,.89,abs(hp.z+21.));
         }
         light*=shadow;
       }
       if(abs(hn.y)<.2){
         light*=.7+.3*smoothstep(0.,.47,fl);
         float matCoord=abs(hn.x)>.9?hp.z:hp.x;
         float strip=abs(fract(matCoord*.74+.5)-.5);
         light*=.91+.09*smoothstep(.0,.009,strip);
       }
       if(min(diffuseColor.r,diffuseColor.g)>.92&&diffuseColor.b>.68)light=vec3(2.85,2.59,2.29);
       diffuseColor.rgb*=light;
     `);
     Finish18R.shader(program);
   };
   return m;
 }
 let hallMaterial;
 function build(k){
   const room=new T.Group(),g=new Batch(),H=f[k],top=[4.34,9.97,15.22][k],pi=Math.PI;
   const sea=0x16485e,ink=0x222e39,off=0xe1dcd0,bright=0xfffee2,amber=0xf1ba40,cream=0xf2ebe0;
   const wood=0xba855b,grain=0xe0b682,edge=0x59473b,glass=0x62818b,chrome=0xb0b7b8,stone=0x797d7c;
   const base=ground(1024,20860);g.offset=()=>base;
   if(k===1){
     liftBase=base;
     carriage=new T.Group();
     carriage.name='OBO lifts';
     world.add(carriage);
     for(const lift of lifts){
       lift.lane=Lift18R.add(carriage,{at:d=>point(-13+d,lift.z),long:11,y0:base+f[0],y1:base+f[1],wide:.604,body:1.08,up:lift.up,glass:true});
     }
   }
   const signs=Finish18R.atlas(room,point,a,base+H,glowing);
   // Mark material in the otherwise unused texture coordinate of this local batch.
   // No new draw calls or atlas allocations per chair, placard or wall panel.
   function material(first,m){
     if(m)for(let j=first;j<g.uv.length;j+=2)g.uv.buf[j]=m;
   }
   function b(x,y,z,w,h,d,col,rot=0,m=0){
     const [X,Z]=point(x,z),i=g.uv?.length||0;
     g.box(X,H+y,Z,w,h,d,a+rot,col);
     material(i,m||(col===chrome?4:col===glass?6:col===cream||col===off?5:col===wood||col===grain||col===edge?7:0))
   }
   function board(x,y,z,w,h,text,bg=sea,fg=0xffffff,r=0){
     signs.add(x,y,z,w,h,text,bg,fg,r)
   }
   function hung(x,y,z,w,text,rot=0){
     const co=Math.cos(rot),si=Math.sin(rot),len=top-H-y;
     for(const side of [-1,1])b(x+w*side*.36*co,y+len/2,z+w*side*.36*si,.035,len,.035,ink);
     b(x,y,z,w,.54,.16,ink,rot);
     for(const offset of [-.257,.257])b(x,y+offset,z,w+.032,.035,.182,chrome,rot);
     for(const side of [-1,1])b(x+w*side*.492*co,y,z+w*side*.492*si,.076,.59,.18,ink,rot);
     board(x-.094*si,y,z+.094*co,w-.06,.465,text,ink,0xffe1a2,rot)
   }
   function flights(x,y,z,w,arr=false){
     const h=w*392/1024;
     b(x,y,z,w+.13,h+.13,.16,ink);
     const face=new T.Mesh(new T.PlaneGeometry(w,h),screen(arr));
     const [X,Z]=point(x,z+.102);face.position.set(X,base+H+y,Z);face.rotation.y=-a;room.add(face);
     for(const side of [-1,1])b(x+w*side*.33,(y+top-H)/2,z,.065,top-H-y,.07,ink);
   }
   function panel(l,r,t,u,y,color,depth=.2){
     if(r>l&&u>t)b((l+r)/2,y-depth/2,(t+u)/2,r-l,depth,u-t,color,0,y===0?(k===2?2:1):y>.1?3:2)
   }
   function slab(t,y,col,depth){
     const l=k===2?-6.7:-34,r=k===2?28:55.8,end=k===2?-6.2:1.3;
     if(!t){panel(l,r,-33.5,end,y,col,depth);return}
     const low=t.z-t.w/2,high=t.z+t.w/2;
     panel(l,r,-33.5,low,y,col,depth);
     panel(l,r,high,end,y,col,depth);
     panel(l,Math.min(t.x,t.end),low,high,y,col,depth);
     panel(Math.max(t.x,t.end),r,low,high,y,col,depth);
   }
   slab(stairs[k-1],0,k===0?0xb28473:k===1?0xe2dfda:0xb49292,.04);
   slab(stairs[k],top-H+.12,cream,.12);
   // A luminous grid, panel seams and downstands stop at real stair openings.
   for(let x=k===2?-5:-30;x<(k===2?27:54);x+=5){
     for(let z=-32;z<(k===2?-7:0);z+=4){
       if(stairs[k]&&Math.abs(z-stairs[k].z)<stairs[k].w/2&&x>=-13&&x<=15)continue;
       b(x,top-H-.042,z,4.91,.078,.24,chrome);
       if((x/5+z/4)%3===0)b(x+.72,top-H-.015,z+1.3,.64,.027,.64,cream,0,8);
       b(x,top-H-.089,z,4.82,.029,.148,bright);
       b(x,top-H-.013,z-1.2,4.99,.026,.04,0xa19f9c);
     }
   }
   function seats(x,z,n,col){
     const w=n*.64;
     b(x,.024,z,w+.08,.029,.78,0x736d65);
     for(const s of [-1,1]){
       b(x+s*(w/2-.28),.236,z,.09,.4,.5,ink);
       b(x+s*(w/2-.28),.075,z,.13,.059,.8,chrome);
     }
     b(x,.39,z,w,.077,.18,chrome);
     for(let i=0;i<n;i++){
       const q=x+.64*(i-(n-1)/2);
       b(q,.47,z,.59,.13,.56,col,0,2);
       b(q,.748,z-.24,.59,.55,.12,col,0,2);
       b(q,.745,z-.17,.532,.44,.032,col,0,2);
       b(q,.399,z+.162,.573,.027,.164,chrome);
       for(const t of [-.24,.24])b(q+t,.758,z-.151,.013,.398,.009,0xaca49a);
       b(q,.971,z-.24,.59,.038,.13,0x708b92);
       b(q-.307,.56,z,.033,.36,.064,chrome);b(q-.307,.718,z,.045,.053,.49,ink);
     }
   }
   if(k<2){
     const t=stairs[k],rise=f[k+1]-H,run=t.end-t.x,dx=run/t.n,dy=rise/t.n;
     const stair=k===0?-4.1:-8.6;
     for(let i=0;i<t.n;i++){
       const x=t.x+dx*(i+.5),y=dy*(i+1);
       b(x,y*.5,stair,Math.abs(dx)+.002,y,k?2.52:1.75,0xb8aca0);
       b(x,y+.009,stair,Math.abs(dx),.025,k?2.52:1.75,0xd3c5b3);
       b(x-dx*.39,y+.025,stair,.046,.009,k?2.52:1.75,0x60564b);
     }
     for(const z of k?[-9.84,-7.36]:[-4.92,-3.25]){
       for(let i=0;i<t.n;i++){
         const x=t.x+dx*(i+.5),y=dy*(i+1);
         if(i%3===0)b(x,y+.43,z,.082,.96,.093,chrome);
       }
       const pt=(r,h,d)=>{const [X,Z]=point(t.x+r*run,z+d);return [X,H+h+r*rise,Z]};
       for(const d of [-.061,.061]){
         g.face([pt(0,.98,d),pt(1,.98,d),pt(1,1.06,d),pt(0,1.06,d)],edge);
       }
       g.face([pt(0,1.06,-.061),pt(1,1.06,-.061),pt(1,1.06,.061),pt(0,1.06,.061)],ink);
     }
   }
   if(k>0){
     const t=stairs[k-1];
     for(const side of [-1,1]){
       const z=t.z+side*t.w/2,mid=(t.end+t.x)/2,w=Math.abs(t.x-t.end);
       b(mid,.085,z,w,.145,.12,stone);b(mid,1.12,z,w,.11,.096,edge);
       for(let i=.1;i<w;i+=.83)b(mid-w*.5+i,.58,z,.035,1.12,.067,chrome);
     }
     b(t.x,1.12,t.z,.106,.1,t.w,edge);
     for(let i=.08;i<t.w;i+=.54)b(t.x,.58,t.z-t.w/2+i,.058,1.12,.069,chrome);
   }

   if(k<2){
     for(const x of [-33.75,55.38])b(x,(top-H)/2,-16,.24,top-H,34.7,cream);
     const hz=top-H;
     for(const [l,r] of [[-33.85,-7.1],[28.63,55.4]])b((l+r)/2,hz/2,1.26,r-l,hz,.19,cream);
     for(const x of [-33.62,55.24])for(let z=-31.8;z<1;z+=2){
       b(x,hz/2,z,.1,hz,.025,stone);
     }
     for(const [x,z] of k?[[23.8,-15.4],[-12.85,-16],[-28.8,-24],[22.6,-23.9],[38.5,-23.9],[54.4,-17.15]]:
                                [[-30,-10.9],[-20,-10.9],[-10,-10.9],[0,-10.9],[10,-10.9],[19,-10.9],[29,-10.9],[48,-10.9]]){
       const idx=g.uv.length;
       g.pole(...point(x,z),H,hz,.32,0x956546,24);
       material(idx,7);
       g.pole(...point(x,z),H,.256,.347,edge,16);
       g.pole(...point(x,z),top-.18,.18,.356,grain,16);
       for(const y of [.3,1.22,2.86])g.pole(...point(x,z),H+y,.034,.324,grain,16);
     }
   }
   if(k===0){
     // The landside lobby, counters and domestic baggage hall.
     for(const x of [6.7,22.7]){
       board(x,3,1.21,3.7,.4,'出口   Exit',sea,0xffffff,pi);
       b(x,.012,.42,3.67,.023,1.52,stone);
       for(const d of [-1,1])b(x+d*1.68,1.48,.86,.1,2.99,.98,chrome);
       b(x,.017,-3.55,.31,.023,6.32,amber);
     }
     b(13,.014,-6.88,56,.02,.31,amber);
     b(-15,.014,-4.5,.31,.02,4.8,amber);
     b(-14,.014,-2.1,2.25,.02,.31,amber);
     b(37.89,.014,-10,.31,.023,6.35,amber);
     b(-9,2.06,-16.42,53.1,4.12,6.71,off);
     b(-9,3.6,-13.08,53.1,.79,.44,wood);
     for(let x=-32;x<=15;x+=1.37)b(x,2,-13,.018,4,.088,stone);
     function checkIn(x,count,name,tint){
       const w=2.4*count;
       const check=name==='JAL'||name==='AIRDO';
       b(x,3.55,-12.9,w,.88,.46,check?0xeeeeea:tint);
       b(x,3.995,-12.9,w,.04,.5,chrome);
       b(x,3.08,-12.77,w,.064,.49,bright);
       board(x,3.56,-12.65,w*.57,.66,name,tint);
       for(let j=0;j<count;j++){
         const u=x+(j-(count-1)*.5)*2.4;
         b(u,.511,-12.65,1.48,1.023,.77,cream);b(u,.36,-12.25,1.48,.12,.024,tint);
         b(u,1.04,-12.64,1.57,.104,.91,edge);
         b(u+.13,1.21,-12.53,.064,.39,.066,stone);
         b(u+.13,1.41,-12.5,.54,.34,.11,ink);
         b(u,.113,-12.235,1.59,.22,.06,stone);
         b(u+1.18,.13,-12.78,.81,.26,1.66,ink);
         for(let z=-13.3;z< -11.92;z+=.13)b(u+1.18,.266,z,.81,.01,.015,chrome);
         for(const d of [.8,1.56])b(u+d,.27,-12.78,.034,.37,1.64,chrome);
         if(check){
           b(u,2.966,-12.405,2.396,.342,.158,ink);
           board(u,2.97,-12.318,2.35,.32,'desk:'+(j+1)+':'+name,tint);
           for(const side of [-1,1])b(u+.667*side,.701,-12.25,.022,.51,.031,chrome);
           b(u,.944,-12.221,1.45,.018,.052,chrome);
           b(u+.559,1.23,-12.47,.18,.28,.12,cream);
           b(u+.559,1.25,-12.402,.14,.18,.018,tint);
           b(u+.13,1.41,-12.438,.493,.283,.02,glass)
         }
         b(u,2.41,-12.42,1.21,.724,.12,ink);
         board(u,2.41,-12.349,1.15,.65,name+(name==='レンタカー'?'\nRent a Car':name==='エアロＫ'?'\n国際線':'\n東京 羽田'),tint)
       }
       if(check){
         for(let j=1;j<count;j+=2){
           const q=x+(j-count/2)*2.4;
           for(const z of [-10.41,-8.07]){
             g.pole(...point(q,z),H,.932,.033,chrome,10);
             g.pole(...point(q,z),H+.013,.057,.162,stone,12);
             g.pole(...point(q,z),H+.804,.166,.049,ink,12)
           }
           b(q,.879,-9.24,.022,.076,2.34,tint);
           b(q,.017,-7.701,1.64,.019,.059,0x427d6d)
         }
       }
       for(const side of [-1,1]){
         const q=x+side*(w/2-.24);
         b(q,.86,-9.1,.042,.092,2.56,tint);
         for(const z of [-7.82,-10.38]){
           g.pole(...point(q,z),H,.95,.039,chrome);
           g.pole(...point(q,z),H+.014,.077,.21,stone);
         }
       }
     }
     checkIn(-30.9,2,'エアロＫ',0x254553);
     checkIn(-22.3,5,'AIRDO',0x12618a);
     checkIn(-3,10,'JAL',0x9b2636);
     checkIn(14,3,'レンタカー',0x196159);
     flights(7.8,2.75,-9.11,4.18);
     flights(28.7,2.81,-10,4.1,true);
     hung(1.7,2.85,-5.84,5.85,'← ２階 出発ロビー　 Departures');
     hung(21.1,2.87,-5.84,5.41,'手荷物受取　Arrivals  →');
     hung(-14.77,2.87,-3.28,3.38,'↑ 2F  出発　Gates',Math.PI/2);
     for(const x of [14.5,32.5]){
       b(x,.53,-.77,4.33,1.06,1.14,wood);b(x,1.1,-.77,4.59,.09,1.21,edge);
       b(x,2.46,.71,4.5,.75,.38,sea);
       board(x,2.46,.509,4.33,.63,x===14.5?'ⓘ  総合案内所':'バス券売機   Bus tickets',sea,0xffffff,pi);
       for(const d of [-1,1])b(x+d,1.47,-1,.62,.59,.19,ink);
     }
     seats(-23.5,-3.53,6,0x536661);seats(48.4,-3.53,6,0x57706c);
     for(const [x,w] of [[27.9,18.4],[47.63,15.55]]){
       b(x,2.04,-13.05,w,4.08,.21,off);
       b(x,1.64,-12.917,w,1.33,.125,glass);
       for(let d=.3;d<w;d+=1.46)b(x-w/2+d,1.64,-12.82,.06,1.41,.11,chrome);
     }
     b(38.48,3.49,-12.74,5.36,1.29,.73,sea);
     board(38.48,3.43,-12.33,5.21,.81,'到着口  2　Arrivals',sea,amber);
     for(const x of [37,39.8])b(x,1.57,-12.94,.17,3.14,1.1,chrome);
     b(18.3,2.05,-23.22,.3,4.1,20.3,off);
     b(36,2.05,-33.28,37.4,4.1,.25,off);
     for(const [x,z,w,d] of [[33,-29.5,24,2.8],[27,-23,2.96,9.95]]){
       b(x,.36,z,w,.72,d,chrome);b(x,.74,z,w-.1,.095,d-.1,ink);
       b(x,.824,z,w-1.18,.16,d-1.18,stone);
     }
     for(let j=0;j<5;j++){
       const x=23+j*4.3;
       b(x,1.03,-28.51,1.14,.48,.63,[ink,sea,wood,0x753637,stone][j]);
       b(x,1.31,-28.51,.37,.11,.06,ink);
     }
   }
   if(k===1){
     for(const [l,r] of [[-34,40],[43.96,55.3]]){
       b((l+r)/2,2.61,-33.31,r-l,5.22,.21,0xb8c6c3);
       b((l+r)/2,.33,-33.172,r-l,.657,.116,wood);
       b((l+r)/2,3.116,-33.158,r-l,.319,.151,wood);
       for(let x=l+1;x<=r-1;x+=2){
         if(x< -28||Math.abs(x+25)<3.35||Math.abs(x-6.12)<5.3)continue;
         b(x,1.79,-33.165,1.879,2.242,.112,glass);
         b(x,2.255,-33.1,1.89,.063,.083,chrome);
         b(x+.96,1.79,-33.104,.11,2.347,.087,chrome);
       }
     }
     // Airside security channel A and B. Only schematic portals, not procedures.
     for(const [l,r] of [[-33.8,-3.5],[1.52,10.65],[15.45,55.4]]){
       b((l+r)/2,1.8,-21.02,r-l,3.6,.24,0xb8c4c5);
       b((l+r)/2,3.22,-21,r-l,.47,.34,wood);
       for(let x=l+.3;x<r;x+=1.5)b(x,1.47,-20.87,.071,2.94,.115,chrome);
     }
     for(const [x,t] of [[-.92,'A'],[13,'B']]){
       for(const side of [-1,1]){
         b(x+side*1.21,1.29,-21.08,.22,2.59,.78,cream);
         b(x+side*1.21,2.43,-20.67,.17,.11,.065,0x3ade94);
         b(x+side*1.98,.57,-21.25,1.29,1.14,3.91,stone);
         b(x+side*1.98,1.22,-21.25,1.23,.15,4.04,ink);
         b(x+side*1.98,1.84,-21.56,1.32,1.16,1.71,chrome);
         b(x+side*1.98,1.77,-20.68,1.05,.85,.07,ink);
       }
       b(x,2.64,-21.08,2.64,.29,.74,stone);
       b(x,3.68,-20.52,5.55,1.09,.51,ink);
       board(x,3.68,-20.247,5.36,.94,'出発口  '+t+'\nSecurity Check',sea);
     }
     flights(6.2,3.4,-19.4,5.35);
     hung(13.6,2.97,-7.21,3.96,'← 3F　展望ホール');
     hung(4.81,3.4,-6.46,5.7,'↑ 搭乗口　　展望ホール →');
     hung(-2.03,3.57,-11.86,5.77,'← 売店　　出発口 ↑',0);
     function stall(x,z,w,name,col,side=false){
       b(x,1.6,z,w,3.2,.21,grain);
       b(x,3.38,z+.97,w,.83,2.18,col);
       board(x,3.37,z+2.068,w-.14,.74,name,col);
       b(x,2.93,z+1.74,w-.31,.046,.23,bright);
       b(x,1.1,z+.47,w-.34,2.2,.51,wood);
       for(let i=0;i<4;i++){
         const y=.42+i*.51;
         b(x,y,z+.72,w-.42,.084,.81,cream);
         for(let j=.57;j<w-.34;j+=.51){
           const h=.21+.11*Math.abs(Math.sin(i+j));
           b(x-w/2+j,y+h/2+.049,z+.831,.415,h,.43,[0x9e4a39,off,0x477268,amber,0x742a37][(i+Math.floor(j*2))%5]);
           b(x-w/2+j,y+h/2+.049,z+1.051,.23,.119,.015,cream);
         }
       }
       b(x, .47,z+2.42,w-.44,.94,.9,wood);b(x, .98,z+2.42,w-.28,.1,.93,edge);
       if(side)board(x,3.36,z-.139,w-.14,.72,name,col,cream,pi);
     }
     stall(-23.32,-20.45,5.32,'六花亭',0x792f3e);
     stall(-18.18,-20.45,4.9,'こじま',0x335f52);
     stall(-12.81,-20.45,5.64,'メークイン産業',0x375576);
     stall(-31.49,-14.35,3.92,'JAL PLAZA',0x962937);
     stall(-21.1,-5.67,5,'名店会',0x644732,true);
     stall(-15.98,-5.67,5.03,'フクハラ',0x382b50,true);
     stall(6.12,-33.22,8.6,'JAL PLAZA',0x962937);
     stall(50,-28.4,5.97,'とかち野マルシェ',0x265c3d);
     for(const x of [-21.8,-17.68]){
       b(x,.48,-12.03,3.66,.97,1.77,wood);
       for(let i=-4;i<=4;i++)for(let d of [-1,1])b(x+i*.38,1.11,-12.03+d*.44,.345,.26,.68,i%3?cream:0xb54c27);
     }
     b(26,1.88,-6.84,17.16,3.76,13.16,0x574230);
     b(26,1.66,-13.44,16.8,2.69,.21,glass);
     for(let d=-8;d<=8;d++)b(26+d,1.56,-13.58,.075,2.93,.14,wood);
     board(26,3.31,-13.62,12.5,.71,'レストラン　ハートフィールド',edge,cream,pi);
     b(31,1.76,-18.97,12.4,3.52,3.59,stone);
     board(31,2.51,-17.117,8,.69,'ハートフィールド   カフェ',stone);
     b(45.6,1.78,-11.23,18,3.56,8.31,off);
     board(45.62,2.44,-15.51,7,.66,'プレミアムラウンジ',sea,cream,pi);
     for(const x of [-26,-19,-12,5,12,19,26,33]){
       panel(x-2.47,x+2.47,-28.52,-24.48,.011,0xa19994,.024);
       for(const side of [-1,1])b(x+side*2.24,.016,-26.5,.065,.008,3.72,0x8ba3ad);
       seats(x,-27.32,6,0xb29883);seats(x,-25.7,6,0x947861);
     }
     for(const [x,text] of [[-25,'2   AIRDO'],[42,'3   JAL']]){
       for(const side of [-1,1]){
         b(x+side*1.76,1.55,-32.74,.21,3.1,.58,chrome);
         b(x+side*2.54,.51,-32.33,1.39,1.02,.78,wood);
         b(x+side*2.54,1.07,-32.33,1.48,.092,.92,edge);
       }
       b(x,3.35,-32.71,5.51,1.32,.81,ink);
       for(const d of [-1,1]){
         b(x+d*.79,.568,-32.67,.232,1.14,.97,cream);
         b(x+d*.79,1.15,-32.67,.245,.032,1,glass);
         b(x+d*.79,1.178,-32.37,.17,.031,.23,ink);
         b(x+d*.79,.638,-32.174,.156,.87,.026,x>0?0x2dffab:0x4c5961);
         b(x+d*.79,.623,-32.15,.124,.819,.023,cream);
         b(x+d*1.18,.6,-32.54,.527,.87,.051,glass);
         b(x+d*1.18,1.045,-32.54,.532,.047,.056,chrome)
       }
       board(x,3.33,-32.28,5.4,1.1,'搭乗口   '+text,sea,amber);
       if(x<0){
         b(x,1.45,-33.11,3.29,2.92,.17,glass);
         b(x,1.45,-33,.104,2.92,.14,chrome)
       }
     }
     hung(12.85,2.94,-24.63,6.97,'← ２　 搭乗口　 ３ →');
     hung(21,3.31,-24,6.7,'← ３　 搭乗口　 ２ →',pi);
     // The fixed gallery and the telescopic jetway share the same walk surface.
     // End of the PBB follows the authored aircraft at (22.5,-87).
     b(42,-.071,-43.23,4.99,.142,19.47,0xbdb7ac,0,2);
     b(42,3.05,-43.21,4.96,.15,19.68,cream,0,3);
     for(const d of [-1,1]){
       b(42+2.24*d,.008,-43.23,.24,.013,19.4,0x4b4a4a);
       b(42+2.47*d,.64,-43.23,.104,1.28,19.47,off);
       b(42+2.47*d,2.71,-43.23,.104,.51,19.47,off);
       b(42+2.47*d,.071,-43.23,.153,.141,19.47,ink);
       for(const y of [.68,.91])b(42+d*2.27,y,-43.23,.071,.064,19.41,grain);
       for(let z=-34.4;z> -53;z-=1.53){
         b(42+2.47*d,1.88,z,.156,1.22,.115,chrome);
         b(42+2.50*d,1.88,z-.76,.057,1.21,1.424,glass);
         b(42+2.34*d,.79,z,.2,.046,.053,chrome)
       }
     }
     for(let z=-34;z> -53;z-=2.37)b(42,2.945,z,1.46,.059,.235,bright);
     b(42,2.54,-51.26,3.15,.414,.141,ink);
     board(42,2.54,-51.17,3.02,.383,'BRIDGE',ink);
     for(const d of [-1,1]){
       b(42+d*1.72,1.2,-52.26,1.394,2.44,.11,off);
       b(42+d*1.14,1.18,-52.14,.104,2.34,.12,chrome)
     }
     Pier18R.draw((quads,col,m)=>{
       const i=g.uv.length;
       g.face(quads.map(([x,y,z])=>{const [X,Z]=point(x,z);return [X,y,Z]}),col);
       material(i,m)
     },true);
     const foot=3.2-H;
     b(25.49,foot-.061,-74,2.19,.121,2.138,stone,0,2);
     b(25.49,foot+2.315,-74,2.19,.12,2.138,cream,0,3);
     b(25.82,foot+2.219,-74,.32,.106,.781,bright);
     b(25.64,foot+1.13,-75.068,2.278,2.31,.129,stone);
     b(24.873,foot+1.13,-72.93,.976,2.31,.129,stone);
     // The rubber gaiter wraps the narrow body door.
     for(const side of [-1,1])for(let i=0;i<6;i++){
       b(24.61+.114*i,foot+1.11,-74+side*(.88+.071*(i%2)),.115,2.26,.086,i%2?stone:ink);
     }
     for(const side of [-1,1]){
       b(24.54,foot+1.12,-74+.834*side,.103,2.263,.576,cream);
       b(24.62,foot+1,-74+.515*side,.066,1.69,.078,chrome);
       for(const t of [-1,1])for(let i=0;i<10;i++){
         const r=(i+.5)*pi/20;
         b(24.62,foot+1+t*(.81+.181*Math.sin(r)),-74+side*(.333+.181*Math.cos(r)),.075,.059,.08,chrome);
       }
     }
     b(24.556,foot+2.075,-74,.14,.219,1.09,cream);
     b(24.634,foot+.015,-74,.19,.03,.835,chrome);
     b(24.577,foot+1.992,-74,.078,.037,.675,chrome);
     b(24.647,foot+2.104,-74,.035,.124,.389,ink);
     board(24.675,foot+2.104,-74,.368,.107,'搭乗口',0x9b2636,0xffffff,-pi/2);
     // Partial galley beyond the threshold. The handoff fires before the jamb.
     b(24.485,foot+1,-74,.03,1.934,1.006,0x7b858b);
     for(let i=0;i<3;i++)for(let j=0;j<2;j++){
       b(24.508,foot+.371+.578*i,-74.201+.398*j,.02,.552,.366,cream);
       b(24.524,foot+.523+.578*i,-74.201+.398*j,.018,.078,.236,chrome)
     }
     b(24.524,foot+1.84,-74,.018,.064,.79,bright);
     b(24.732,foot+.561,-74.668,.194,.757,.148,0x962737);
     b(24.732,foot+.931,-74.668,.226,.069,.154,ink);
   }

   if(k===2){
     // Enclosed third-floor gallery. Preserve the original high window frame.
     b(10.18,1.77,-19,20.98,3.54,16.69,off);
     b(10.18,.19,-27.41,20.98,.37,.13,wood);
     for(const x of [-6.38,26.36]){
       b(x,1.85,-20,.19,3.71,28,cream);
       b(x,.21,-20,.24,.41,28,wood);
       for(let j=-33;j< -6;j++)b(x,1.45,j,.22,2.85,.038,grain);
     }
     b(10.25,1.85,-6.21,33.34,3.71,.22,off);
     board(7.69,1.93,-6.332,5.3,.54,'↓  2F　出発ロビー',sea,cream,pi);
     board(9,1.98,-10.627,6.84,.61,'← 展望ホール   Observation',sea);
     for(let z=-13;z>=-25;z-=4){
       b(-6.13,1.63,z,.23,1.16,2.36,edge);
       for(let i=0;i<9;i++)b(-5.99,1.34+i*.085,z,.049,.088,2.2,[wood,grain,sea,0x597d57,chrome,glass,glass,glass,glass][i]);
     }
     for(let x=0;x<20;x+=1.26)b(x,1.73,-27.37,.025,3.46,.115,wood);
     b(17.8,1.29,-28.65,2.87,2.59,2.04,ink);
     b(17.8,1.17,-29.68,2.56,2.16,.068,glass);
     b(17.8,1.17,-29.72,.071,2.16,.081,chrome);
     board(17.8,2.409,-29.702,2.68,.315,'テレキューブ',ink,cream,pi);
     b(10.49,.35,-33.95,33.73,.74,1.79,wood);
     b(10.49,.789,-33.95,33.73,.14,1.93,edge);
     b(10.49,.99,-33.41,33.73,.084,.099,chrome);
     for(let x=-5.7;x<27;x+=1.92)b(x,.85,-33.41,.046,.36,.065,chrome);
     for(const x of [1.3,13.74,23.89]){
       g.pole(...point(x,-32.54),H,.064,.264,ink);
       g.pole(...point(x,-32.54),H,1.25,.086,chrome);
       b(x,1.29,-32.54,.45,.26,.43,glass);
       for(let i of [-1,1])b(x+i*.149,1.42,-32.54,.13,.16,.69,ink);
     }
   }
   signs.finish();
   const chunk=g.finish(false);
   chunk.children[0].material=hallMaterial??=lightMaterial();
   room.add(chunk);room.name='OBO · '+(k+1)+'F';world.add(room);
   return room
 }
 const rooms=[];
 // Warm the same meshes subsequently used at the terminal. Keep both
 // street levels invisible until update() selects them. Deck stays lazy.
 function prepare(renderer){
   for(const k of [0,1]){
     if(!rooms[k])rooms[k]=build(k);
     rooms[k].visible=false;
   }
   carriage.visible=false;
   for(const texture of Object.values(Finish18R.textures()))renderer.initTexture(texture)
 }
 function update(){
   const show=!S.air&&!S.drive&&S.z>20725&&S.z<21010&&Math.hypot(S.x-1024,S.z-20860)<126;
   const [x,z]=show?uv():[0,0],h=show&&inPlan(x,z)?S.h-eye:0;
   // Separate batches so the apron and the automatic tour pay no interior
   // draw cost. On stairs both rooms are present, including the landing.
   for(let k=0;k<3;k++){
     const on=show&&(k===0?h<5.1:k===1?(h>.37||Math.abs(x+7.5)<38&&z> -14)&&h<12.2:h>4.84);
     if(on&&!rooms[k])rooms[k]=build(k);
     if(rooms[k])rooms[k].visible=on;
   }
   if(carriage)carriage.visible=show&&h<9&&z> -25;
 }
 return {point,uv,walk,resolve,inside,near,alight,prompt,canTransfer,stops,prepare,update,resetTrip};
})();
