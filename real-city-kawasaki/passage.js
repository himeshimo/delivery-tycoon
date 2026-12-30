// REAL CITY • Noborito, street-level Odakyu concourse.
// Placement adapted from Himeyama/nambu-simulator, build_shops.py FIXED and
// noborito-inside.js STALLS/DOWN. See docs/passage23.md. All geometry in metres.
'use strict';
window.NoboritoPassage=(()=>{
 const {PI,sin,cos,atan2,hypot,max,min}=Math;
 // Inverse local WGS84 tangent plane in build_shops.py; target uses REAL CITY's OSM scale.
 const origin=35.555*PI/180,e2=.00669437999014,A=6378137,L=Math.sqrt(1-e2*sin(origin)**2);
 const en=([x,z])=>[(139.67+x*.1*180/PI/(A/L*cos(origin))-139.5685)*90596,(35.555-z*.1*180/PI/(A*(1-e2)/L**3)-35.616)*110950];
 const left=en([-91462.1,-72810.2]),right=en([-91406.5,-72771]),E=(left[0]+right[0])/2,N=(left[1]+right[1])/2;
 const phi=atan2(left[1]-right[1],right[0]-left[0]),c=cos(phi),s=sin(phi);
 const from=(u,v,z)=>[E+c*u+s*v,N-s*u+c*v,z],to=(x,y)=>[c*(x-E)-s*(y-N),s*(x-E)+c*(y-N)];
 const street=20.27,head=15.44,foot=-2.10,top=27.30,eyeHeight=1.64;
 const clamp=(a,b,t)=>max(a,min(b,t));
 const stairH=v=>(top-street)*clamp(0,1,(v-foot)/(head-foot));
 // Only recess the terrain mesh below the concourse. Road/rail elevation samplers stay intact.
 const bed=(x,y,h)=>{
   if(x<40||x>92||y<502||y>547)return h;
   const [u,v]=to(x,y);
   return u>(v>13.15?-12.55:-10.65)&&u<10.94&&v>9.14&&v<27.32?min(h,street-.19):h
 };
 const obj={bed,views:[],walk:[],eye:()=>null,mount,update:()=>{},from,to,left,right};
 function mount({T,site,H,frame,box,face,beam,plate,panel,world,glassFront,streetFrame}){
  // The camera and public way use survey coordinates. The station kit keeps
  // its own depth coordinate (d increases toward the passage). Only the kit
  // is on the new side. Never transform the actual crossing, passage or deck.
  const mapFrame=frame(E,N,street,c,-s),fire=[],glow=[];
  const roomV=d=>17.35-d;
  const f=(u,d,z=0)=>mapFrame(u,roomV(d),z);
  const roomPoint=(u,d,z)=>from(u,roomV(d),z);
  const mapFloor=(u,v)=>H(...from(u,v))+.097;
  const retail=.729, axis=-7.18, landingV=6.32,first=4.28;
  const flush=(u,d)=>{
   const v=roomV(d),base=mapFloor(u,v);
   // Lip of the cafe, fading into the deck's pavement over the approach.
   if(u>=11.58&&u<14.76&&v>11){
    const mix=clamp(0,1,(14.76-u)/3.08)*clamp(0,1,(v-11)/1.05)*clamp(0,1,(23.07-v)/1.1);
    return base+(street+retail-base)*mix
   }
   return base
  };
  const ivory=0xf2eee2,coal=0x262b31,tile=0xd2cbc0,metal=0xa4a7a6,steel=0x585e61,brass=0xc19863,ill=0xffeac0,gold=0xb49e63,orange=0xf47817,green=0x103e33;
  const target=(u,v,z,a,b,h)=>{const p=mapFrame(u,v,z),q=mapFrame(a,b,h);return [p[0],p[1],atan2(q[0]-p[0],q[1]-p[1]),atan2(q[2]-p[2],hypot(q[0]-p[0],q[1]-p[1])),p[2]]};
  const incline=(u,v)=>street+(flush(u,landingV)-street)*clamp(0,1,(v-first)/(landingV-first))+.055*clamp(0,1,(v-first)/(landingV-first));
  const floor=(u,worldV)=>{
   const v=roomV(worldV);
   if(u>-5.2&&u<-1.78&&worldV>9.71&&worldV<=11.03)
    return mapFloor(u,worldV)+.055*clamp(0,1,(worldV-9.71)/.64);
   if(u>=-5.28&&u<=-1.72&&v>=first&&v<landingV)return incline(u,v);
   if(u>=-9.05&&u< -1.60&&v>=-5.61&&v<first)return street;
   if(u>=-1.71&&u<=4.6&&v>=0&&v<5.55){
    if(v<1.56||v>3.4)return street+retail;
    return street+retail*clamp(0,1,(u+.88)/1.65)
   }
   if(u>=-1.71&&u<=4.6&&v>=-5.58&&v<0)return street;
   if(u>4.6&&u<11.7&&v>=-5.58&&v<5.55)return street+retail;
   if(u>=-5.68&&u<=11.73&&v>=5.45&&v<10.1)return flush(u,v);
   if(u>=11.6&&u<=17.85&&v>=-5.62&&v<=10.16)return flush(u,v);
   if(u>17.85&&u<23.16&&worldV>=-5.56&&worldV<6.24)return mapFloor(u,worldV)+.037;
   if(u>=-12.95&&u<31.7&&Math.abs(worldV-(8.43-.102*u))<2.78)return mapFloor(u,worldV);
   return null
  };
  obj.eye=(x,y,previousEye)=>{
   const [u,w]=to(x,y),z=floor(u,w),v=roomV(w);
   if(Number.isFinite(previousEye)){
    const landing=u>=axis-1.71&&u<=9.895&&v>=head-.08&&v<=head+2.85;
    const link=u>=4.1&&u<=7.76&&w>=1.48&&w<=18.28;
    if((landing||link)&&previousEye>top+eyeHeight-.951)return top+eyeHeight;
    if(Math.abs(u-axis)<1.646&&v>=foot&&v<=head+.18){
     const stair=street+stairH(v)+eyeHeight;
     if(Math.abs(previousEye-stair)<.581)return stair
    }
   }
   return z==null?null:z+eyeHeight
  };
  obj.doors={yoshinoya:[1.46,11.8],yoshiSide:[-1.69,14.87],hidakaya:[-1.69,19.84],starbucks:[7.52,11.8],starbucksPlaza:[11.68,19.35]};
  const route=[[-22,10.94],[-17.8,10.52],[-12.66,10.04],[-9,9.6],[-6,9.19],[-4.7,9.06],[-4.04,9.24],[-3.46,9.72],[-3.24,10.3],[-3.24,11.03],[-3.24,13.07],[-3.21,15.35],[-3.25,17.07],[-3.38,18.8],[-3.88,19.99],[-4.69,20.7],[-5.54,21],[-6.22,20.97],[-6.63,20.67],[-6.53,20.3],[-6.01,20.14],[-5.22,20.14],[-4.43,19.85],[-3.96,19.24],[-3.76,18.18],[-3.79,15.35],[-3.79,13.07],[-3.79,11.03],[-3.58,9.91],[-2.97,9.2],[-2.12,8.71],[-.78,8.51],[1.49,8.46],[3.62,8.4],[5.5,8.23],[7.49,8.01],[9.76,7.89],[11.91,7.91],[12.68,8.16],[13.14,8.68],[13.39,10.94],[13.58,14.3],[13.7,17.28],[13.88,18.52],[14.32,19.36],[15.05,19.55],[15.75,19.24],[16.07,18.33],[16.18,16.93],[16.31,14.19],[16.46,11.74],[17.04,9.35],[18.16,7.42],[19.34,6.36],[22.5,6.1],[24.49,5.9],[28.7,5.48],[32.12,5.12]];
  // Pass behind the moving escalator's rounded handrail on both legs of the shop tour.
  if(window.Escalator03)route.splice(14,9,[-3.88,20.25],[-4.69,21.28],[-5.54,21.69],[-6.22,21.81],[-6.63,21.62],[-6.53,21.31],[-6.01,21.21],[-5.22,21.23],[-4.43,20.51]);
  obj.path=route;obj.walk=route.map(([u,v])=>from(u,v,(floor(u,v)??mapFloor(u,v))+eyeHeight));

  obj.views=[
   {name:'② 踏切側から小田急登戸駅へ',camera:target(-18.42,11.27,2.45,-12.64,9.96,3.1),night:false},
   {name:'③から出る｜左が広場、右が踏切',camera:target(-2.68,12.62,1.79,-2.99,6.32,.87),night:false,fov:64},
   {name:'小下がりから吉野家の駅側扉と日高屋',camera:target(-4.75,20.61,1.64,-1.69,17.22,1.74),night:true}
  ];
  obj.extraViews=[
   {short:'小下がり',name:'階段下では右手に日高屋',camera:target(-4.82,16.93,1.64,-1.69,19.64,1.67),night:false},
   {short:'スタバ広場側',name:'スターバックス｜ロータリー通路の入口',camera:target(16.33,21.3,2.32,11.68,18.53,2.51),night:false},
   {short:'① 店舗前',name:'① スターバックスと吉野家正面',camera:target(12.02,9.12,2.36,6.41,12.23,2.17),night:false,fov:68},
   {short:'③ 駅へ入る',name:'③ 小田急線のりばへ下りる入口',camera:target(.43,7.09,2.45,-4.42,11.02,2.51),night:false,fov:66},
   {short:'駅側の２店',name:'③から入る｜右手前が吉野家、右奥が日高屋',camera:target(-4.72,13.49,1.75,-1.63,18.18,1.64),night:false,fov:72}
  ];

  obj.update=night=>{for(const m of fire)m.color.setScalar(night?1.52:1.0);for(const m of glow)m.opacity=night?.49:.17};
  // Surface decals use CanvasTexture. No store image, logo file or online service is requested.
  function decal(g,x,y,z,w,h,draw){
   const n=site.near.children.length;
   // Orient text from the signed area of the mounting frame. The public
   // passage and the shop kit use different depth axes.
   const o=g(x,y,z),u=g(x+1,y,z),v=g(x,y+1,z);
   const mirrored=(u[0]-o[0])*(v[1]-o[1])<(v[0]-o[0])*(u[1]-o[1]);
   panel(mirrored?((a,b,c)=>g(2*x-a,b,c)):g,x,y,z,w,h,(a,W)=>{
    a.save();a.scale(W/1000,2.56);a.textAlign='center';a.textBaseline='middle';draw(a);a.restore()
   });
   if(site.near.children[n])fire.push(site.near.children[n].material)
  }
  const label=(a,t,x,y,sz,col,w=930,fam='"Yu Gothic UI",Meiryo,sans-serif',weight=800)=>{
   a.fillStyle=col;a.font=weight+' '+sz+'px '+fam;
   const width=a.measureText?.(t)?.width||w;
   a.save();a.translate(x,y);a.scale(w/width,1);a.fillText(t,0,0);a.restore()
  };
  const back=(a,col,x=0,y=0,w=1000,h=100)=>{a.fillStyle=col;a.fillRect(x,y,w,h)};
  const dot=(a,x,y,r,col)=>{a.fillStyle=col;a.beginPath();a.arc(x,y,r,0,PI*2);a.fill()};
  function coffee(a){
   back(a,'#163b32');back(a,'#c59a67',0,96,1000,4);
   label(a,'STARBUCKS  COFFEE',500,53,78,'#fffdfa',942,'Arial,sans-serif',900)
  }
  function seal(a){
   // Simplified two-tone circular sign; the wave and crown motifs are procedural.
   a.save();a.scale(10,1);dot(a,50,50,49.5,'#fffdf3');dot(a,50,50,47.4,'#00754a');
   const fill=(d,c)=>{if(typeof Path2D==='function'){a.fillStyle=c;a.fill(new Path2D(d))}};
   const wh='#fffdf5',gr='#00754a';
   for(let k=0;k<2;k++){
    a.save();if(k){a.translate(100,0);a.scale(-1,1)}
    fill('M47 22 L38 19 L31 13 L35 29 Q44 20 50 22Z',wh);
    fill('M33 25 Q21 36 24 50 Q17 43 11 34 L10 43 Q17 50 22 54 Q21 58 20 59 L7 50 L8 57 L20 64 L17 68 L10 63 L12 70 L21 77 Q19 68 32 57 Q34 55 33 48 Q31 37 39 30 Z',wh);
    fill('M40 28 Q30 38 37 51 C42 60 20 71 24 84 L29 87 Q28 80 37 72 C46 63 38 52 40 47 Z',wh);
    fill('M41 55 Q47 64 39 74 Q34 80 34 90 L39 92 Q37 84 46 71 Q48 61 41 55Z',wh);
    a.restore()
   }
   fill('M38 33 Q50 26 62 33 Q65 47 57 54 Q50 61 43 54 Q35 47 38 33Z M50 7 L53 13 L60 14 L55 19 L56 25 L50 22 L44 25 L45 19 L40 14 L47 13Z M46 61 H54 L58 92 Q50 96 42 92Z',wh);
   fill('M39 38 Q44 35 49 40 L43 39 L42 41Z M51 40 Q56 35 61 38 L58 41 L57 39Z M45 48 Q50 50 55 48 Q50 54 45 48Z',gr);
   a.restore()
  }
  function yoshi(a,W){
   a.save();a.beginPath();a.rect(0,0,1000,100);a.clip();
   const done=window.Signage?.paint?.(a,'yoshi',1228,100);a.restore();
   if(done){back(a,'#185036',0,0,1000,4);back(a,'#185036',0,96,1000,4);return}
   back(a,'#f47b19');label(a,'牛丼　吉 野 家　 YOSHINOYA',500,52,76,'#221a18')
  }
  function poster(a,cafe){
   a.save();a.scale(10,1);
   back(a,cafe?'#21483e':'#f7eeee',0,0,100,100);
   if(cafe){dot(a,52,56,26,'#9c7454');back(a,'#f7dec1',26,41,23,43);back(a,'#fff5ee',24,37,27,5);dot(a,37,61,7,'#00754a')}
   else{dot(a,50,55,33,'#231611');dot(a,50,55,31,'#fffcf0');dot(a,50,55,26,'#d78d40');for(let j=0;j<16;j++)dot(a,50+Math.sin(29*j)*18,55+Math.cos(48*j)*13,5,j%3?'#985125':'#edba68');dot(a,49,53,11,'#fffbef');dot(a,49,53,6,'#ffac0f')}
   label(a,cafe?'COFFEE':'牛丼',50,13,13,cafe?'#ffffef':'#311d12',91);back(a,cafe?'#f6e0ae':'#d04e25',13,91,73,3);a.restore()
  }
  // Survey frame u faces the plaza along the tunnel, v runs towards Shinjuku.
  const wall=0xe6e3d9, steelDark=0x3d4043;
  // Enclose recessed hall above a continuous foundation. Keep street outside at DEM height.
  box(f,0,0,-1.06,23.2,12.2,1.06,0x99968e);
  for(let j=-9;j<10;j++)for(let i=-14;i<-2;i++){
   const x=(i-.375)*.615,y=j*.603;
   if(y>4.2)continue;
   box(f,x,y,0,.608,.596,.016,[0xd8ccbe,0xd7d0c6,0xdcd3c7,0xe0d9d0][(i*5+3*j+80)%4],1)
  }
  const tactile=(x,y,w,d,h=.02)=>{box(f,x,y,h,w,d,.014,0xd3ac53,1);
   for(let i=-1;i<=1;i++)box(f,x+(w<d?i*.074:0),y+(w>d?i*.074:0),h+.015,w<d?.019:w,w>d?.019:d,.006,0xefcb6d,1)};

  tactile(-3.34,.291,.286,7.16);tactile(-5.255,-3.311,4.141,.281);
  tactile(-7.72,-2.918,.28,.938);tactile(-6.984,-2.64,2.69,.339);tactile(-3.51,3.96,3.22,.33);
  // Wall under the street-facing fascia. Lockers opposite the main flight.
  box(f,-.2,-5.67,-.2,10.2,.25,5.58,wall);
  for(let x=-4.6;x<4.8;x+=1.15)box(f,x,-5.531,1.8,.012,.012,1.5,0xa8a5a2,1);
  for(let i=0;i<8;i++){
   const x=-5.078+i*.449,base=i>=4?0x137fc3:0xeaecec;
   box(f,x,-5.17,.05,.447,.709,1.96,steelDark,1);
   for(let j=0;j<4;j++){
    box(f,x,-4.8,.076+j*.477,.438,.041,.462,base,1);
    box(f,x-.162,-4.772,.329+j*.477,.064,.021,.099,coal,1);
    box(f,x+.043,-4.77,.419+j*.477,.144,.021,.055,ivory,1)
   }
  }
  // Short rise from the shop hall to the cross passage. Six risers at the west side.
  for(let j=1;j<=6;j++){
    const d=(landingV-first)/6, v=first+(j-.5)*d,h=incline(-3.4,first+j*d)-street;
    box(f,-3.47,v,-.04,3.578,d+.002,h+.04,0x676668,1);
    box(f,-3.47,v-d/2+.038,h,.0+3.56,.071,.014,0x988a6a,1);
    for(let k=0;k<3;k++)box(f,-3.47,v-d/2+.016+.022*k,h+.014,3.56,.012,.004,0x494640,1);
    box(f,-3.47,v-d/2+.006,h-.032,3.56,.016,.036,0xb9b6a9,1)
  }
  // Span the tapered gap between the straight threshold and the sloping OSM path.
  for(let i=0;i<9;i++){
   const x=-5.64+i*.5,q=(u,v)=>roomPoint(u,v,flush(u,v)+.006);
   face(0x787775,[q(x,landingV),q(x+.5,landingV),q(x+.5,7.31),q(x,7.31)],1)
  }
  for(let x of [-5.19,-1.77]){
   box(f,x,5.48,-.14,.155,2.02,4.33,wall,1);

  }
  function pane(g,x,y,z,w,h,normal){
   const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xaec7d0,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}));
   q.position.set(...world(g(x,y,z)));q.rotation.y=normal;site.near.add(q)
  }
  function hidaka(g){
    back(g,'#fffbec');back(g,'#61382c',0,0,1000,3);back(g,'#61382c',0,97,1000,3);
    back(g,'#b92719',42,16,77,68);label(g,'熱',81,34,34,'#fff6de',56,'Yu Mincho,serif',900);
    label(g,'烈',81,68,34,'#fff6de',56,'Yu Mincho,serif',900);
    label(g,'中華食堂',282,51,45,'#261f18',291,'Yu Mincho,serif',900);
    g.save();g.scale(.78,1);dot(g,643,50,45,'#261d19');dot(g,643,50,41,'#fff5df');
    label(g,'日',643,48,71,'#271e19',68,'Yu Mincho,serif',900);g.restore();
    for(let i=0;i<3;i++){
     const x=605+i*129;
     g.save();g.translate(x,50);g.transform(1,0,-.13,1,0,0);g.rotate((i-1)*.029);
     label(g,'日高屋'[i],0,0,84,'#211713',118,'Yu Mincho,serif',900);g.restore()
    }
  }
  function blackYoshi(g){
    back(g,'#272628');back(g,'#f28124',0,93,1000,7);
    label(g,'吉野家',329,51,72,'#ff8d2d',404);label(g,'YOSHINOYA',735,63,34,'#fff6de',367,'Arial')
  }
  function windowBay(g,x,w,draw,n){
   box(g,x,0,2.32,w,.221,.62,coal,1);decal(g,x,-.124,2.631,w-.065,.54,draw);
   for(let dx of [-w/2,-.76,.76,w/2])box(g,x+dx,0,.016,.063,.132,2.38,coal,1);
   box(g,x,0,2.075,w,.11,.053,coal,1);
   for(let side of [-1,1]){
    let ww=w/2-.78;
    pane(g,x+side*(.773+ww/2),.017,1.065,ww,2.05,n);
    box(g,x+side*(.773+ww/2),0,.018,ww,.089,.089,coal,1);
    box(g,x+side*.79,-.08,.76,.031,.031,.468,brass,1)
   }
   box(g,x,0,.02,1.49,.17,.019,steel,1)
  }
  // The two restaurants are back-to-back along v. Both side openings face -u.
  // Hidakaya and the station side of Yoshinoya sit at the lower landing.
  const food=(x,y,h)=>f(-1.69+y,-x,h);
  const tunnel=(x,y,h)=>f(-x,5.55-y,h+retail);
  const plaza=(x,y,h)=>f(11.68-y,x,h+retail);
  const innerNormal=atan2(c,s)+PI,frontNormal=atan2(-s,c);
  // No wall or chair on the walking line through either cafe door.
  box(f,4.6,0,0,.172,11.16,4.13,0x635648);
  box(f,1.45,0,0,6.29,.132,3.996,wall);
  for(let j=0;j<12;j++){
   const u=-1.36+j*.489;
   box(f,u,-.082,.018,.481,.026,.843,0x68412f,1);
   box(f,u,-.091,.85,.492,.04,.05,0x4e3526,1)
  }
  box(f,1.46,-2.8,.003,6.21,5.53,.016,0xa4856b,1);
  box(f,1.46,2.81,-.06,6.2,5.48,.076,0x83756a,1);
  for(let [v,size] of [[.79,1.55],[4.49,2.17]]){
   box(f,-.44,v,0,2.42,size,retail,0x95795e,1);
   for(let x of [-1.51,.667])box(f,x,v,retail,.054,size,.931,0x644932,1)
  }
  box(f,2.65,2.81,0,3.76,5.48,retail,0xa18168,1);
  box(f,8.14,0,.024,7.04,11.12,retail-.021,0x97775f,1);
  // Estimated level change behind the station-side restaurant door.
  for(let i=1;i<=5;i++){
   const x=-.88+(i-.5)*.33;
   box(f,x,2.48,0,.332,1.83,i*retail/5,0x746860,1);
   box(f,x-.13,2.48,i*retail/5,.05,1.8,.016,brass,1)
  }
  for(let y of [1.56,3.4])beam(f(-.88,y,.89),f(.77,y,retail+.89),.052,brass,1,.05);
  for(let j=0;j<2;j++){
   const base=j?retail:0, mid=j?2.63:-2.72;
   box(f,3.71,mid,base,1.01,4.69,1.05,0x69452f,1);
   box(f,3.65,mid,base+1.05,1.19,4.79,.068,0xc69864,1);
   for(let n=0;n<4;n++){
    let y=mid-1.77+n*1.17;
    box(f,4.48,y,base+1.49,.063,1.08,.856,0x352921,1);
    for(let k=0;k<5;k++)box(f,4.441,y,base+1.58+k*.123,.014,.86-.083*(k%3),.028,0xffe3b2,1);
    box(f,2.57,y,base,.099,.099,.449,coal,1);
    box(f,2.57,y,base+.45,.38,.388,.072,j?0x373634:0xb54a35,1);
    box(f,2.09,y,base+2.24,.024,.024,.75,coal,1);
    box(f,2.09,y,base+2.17,.263,.265,.117,0x613723,1);
    box(f,2.09,y,base+2.138,.216,.217,.049,ill,2)
   }
  }
  // Glass coffee shop wraps the corner, with a single continuous interior.
  box(f,5.52,-.78,retail,1.11,7.41,1.01,0x624332,1);
  box(f,5.52,-.78,1.82,1.28,7.57,.089,0xaf8460,1);
  for(let j=0;j<6;j++){
   box(f,4.72,-3.6+1.09*j,2.51,.08,1,.77,0x1c2f2b,1);
   for(let k=0;k<5;k++)box(f,4.77,-3.6+1.09*j,2.57+.13*k,.024,.72-.088*(k%3),.027,0xf6e7cf,1)
  }
  for(let [x,y] of [[9.8,3.53],[9.8,1.28],[8.02,-4.18],[10.42,-4.18]]){
   box(f,x,y,retail,.121,.121,.744,coal,1);
   box(f,x,y,retail+.744,.842,.86,.062,0xac7343,1);
   for(let side of [-1,1]){
    box(f,x+.74*side,y,retail,.11,.11,.434,0x38261d,1);
    box(f,x+.74*side,y,retail+.43,.446,.413,.086,0x654937,1);
    box(f,x+.936*side,y,retail+.44,.054,.425,.435,0x654937,1)
   }
   box(f,x,y,3.12,.022,.022,.95,coal,1);
   box(f,x,y,3.02,.317,.317,.15,brass,1);
   box(f,x,y,2.99,.284,.284,.043,ill,2)
  }
  box(food,0,0,2.945,11.23,.21,1.23,wall);
  for(const [x,w] of [[-4.78,1.66],[-.292,1.382],[4.988,1.23]]){
   box(food,x,.01,0,w,.148,3.143,wall,1);
   for(let j=0;j<10;j++)box(food,x,-.077,2.32+j*.057,w-.092,.041,.042,0x635f59,1)
  }
  windowBay(food,2.49,4.13,hidaka,innerNormal);
  windowBay(food,-2.48,3.033,blackYoshi,innerNormal);
  for(let x of [-4.69,-.29])decal(food,x,-.118,1.329,.654,1.14,g=>poster(g,false));

  // The landing is still open. Panels, enamel notices and wood wainscot
  // live on the restaurant side of the glazing, clear of both entrances.
  for(const [pos,span,id] of [[2.49,4.13,0],[-2.48,3.033,1]]){
   for(const side of [-1,1]){
    const w=span/2-.806,x=pos+side*(.78+w/2);
    box(food,x,.076,.092,w,.094,.496,0x40271e,1);
    for(let k=1;k<9;k++)box(food,x+w*(k/9-.5),.02,.12,.013,.027,.43,0x683f2b,1);
    box(food,x,.004,.565,w,.048,.033,0x8c6947,1);
    for(let z of [.644,1.953])box(food,x,-.019,z,w,.043,.043,0x251d19,1);
    box(food,x+.08,-.023,1.042,.334,.014,.471,ivory,1);
    decal(food,x+.08,-.034,1.278,.316,.437,a=>{
     back(a,'#fff8de');back(a,id?'#ed741a':'#b32312',0,0,1000,24);
     label(a,id?'吉野家':'日高屋',500,13,14,'white',848);
     a.save();a.scale(14,1);
     for(let i=0;i<3;i++){
      const u=[21,49,35][i],v=[44,45,72][i];
      dot(a,u,v,14,'#39231c');dot(a,u,v,12,'#fffdf6');dot(a,u,v,10,['#c9702f','#e39a48','#98502b'][i]);
      for(let j=0;j<9;j++)dot(a,u+sin(8*j)*7,v+cos(4*j)*5,1.5,['#699346','#efc578','#e89a69'][j%3])
     }a.restore();
     label(a,id?'牛丼・定食':'中華そば・餃子',500,92,9,'#421d11',918)
    })
   }
   for(let j=-1;j<=1;j++){
    const x=pos+span*j*.306;
    box(food,x,-.095,2.993,.126,.112,.065,0x42403e,1);
    box(food,x,-.16,2.985,.101,.035,.046,0xfff4cc,2)
   }
   box(food,pos,0,2.204,span,.21,.033,0x98664b,1);
   box(food,pos,0,2.25,span,.16,.014,0xffedc1,2)
  }
  for(let j=0;j<4;j++){
   const y=-4.49+j*1.17;
   box(f,3.78,y,1.118,.165,.122,.193,0x62291b,1);
   box(f,3.78,y,1.31,.182,.136,.029,0x3b221b,1);
   box(f,3.5,y,1.118,.071,.078,.143,0xa22310,1);
   box(f,3.5,y,1.261,.066,.066,.038,steelDark,1);
   for(let k=0;k<8;k++)box(f,3.64+.016*k,y+.187,1.118,.012,.023,.271+.021*cos(k),0xddb377,1)
  }
  // Illuminated menu sample case, four shelves of miniature bowls and plates.
  box(food,3.766,-.279,0,1.23,.52,1.83,coal,1);
  box(food,3.766,-.547,.357,1.16,.021,1.407,0xd8e4dc,2);
  for(let i=0;i<4;i++){
   box(food,3.766,-.641,.365+i*.342,1.157,.23,.031,steel,1);
   for(let j=0;j<4;j++){
    const x=3.344+j*.281,z=.551+i*.341;
    decal(food,x,-.667,z,.253,.258,g=>{
     g.save();g.scale(10,1);dot(g,50,51,47,'#faf8e8');dot(g,50,51,37,['#bc6533','#edc962','#ebc488','#8a5128'][(i+j)%4]);
     for(let a=0;a<13;a++)dot(g,50+26*sin(5*a+i),52+22*cos(a+j),6,['#f8d690','#82944b','#8a3e27'][a%3]);g.restore()
    })
   }
  }
  decal(food,3.766,-.551,.171,1.15,.304,g=>{back(g,'#1a1818');label(g,'中華食堂 日高屋',500,53,46,'#fff',819,'Yu Mincho,serif')});
  // Front doors open directly onto the cross passage at its existing grade.
  // Individual shopfronts drafted from the supplied view along the passage.
  // This frame has negative x on the right when standing outside the shops.
  {
   const solid=(x,y,z,w,d,h,c,k=1)=>box(tunnel,x,y,z,w,d,h,c,k);
   const ink=0x26262a, trim=0x211c1b, bronze=0x89644d, silver=0xb3aba1;
   // Detail 1. Repaint the small set of tall pieces on high resolution canvases.
   // Keep the standard decal UV solution, with the normalised 1000 by 100 artwork.
   function shopPrint(g,x,y,z,w,h,draw){
    decal(g,x,y,z,w,h,a=>{
     if(a.canvas?.getContext){
      a.canvas.width=Math.min(1536,Math.ceil(w*355));
      a.canvas.height=Math.min(1152,Math.ceil(h*355));
      a.textAlign='center';a.textBaseline='middle';
      a.scale(a.canvas.width/1000,a.canvas.height/100)
     }
     draw(a)
    })
   }
   function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
   function ramp(a,x,y,u,v,...colors){
    const g=a.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>g?.addColorStop(i/(colors.length-1),c));
    return g||colors[0]
   }
   // Custom coffee relief. Scale and draw all three panels in metres.
   function roast(x,w,z,h,offset){
    solid(x,-.041,z,w,.232,h,ink);
    shopPrint(tunnel,x,-.163,z+h/2,w-.005,h-.004,a=>{
     const rng=seed(10042+offset),base='#282727';
     a.scale(1000/w,100/h);
     back(a,ramp(a,0,0,w*.29,h,'#212021','#363333','#252326','#1a191a'),0,0,w,h);
     const stroke=(color,weight,...pts)=>{
      a.strokeStyle=color;a.lineWidth=weight;a.beginPath();a.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)a.lineTo(pts[i],pts[i+1]);
      a.stroke()
     };
     function leaf(x,y,angle,s,tone,bean=false){
      a.save();a.translate(x,y);a.rotate(angle);a.scale(s,s);
      a.fillStyle=tone;a.beginPath();a.moveTo(0,0);
      if(bean)a.ellipse(0,-.106,.066,.105,0,0,PI*2);
      else{
       a.bezierCurveTo(-.129,-.055,-.06,-.161,.013,-.231);
       a.bezierCurveTo(.106,-.09,.084,-.033,0,0)
      }
      a.fill();a.strokeStyle=base;a.lineWidth=.012;a.beginPath();a.moveTo(0,.001);
      a.bezierCurveTo(.053,-.069,-.04,-.108,.007,bean?-.22:-.174);a.stroke();a.restore()
     }
     const tone=()=>['#3b3938','#494643','#514e49','#3a3736','#43403c'][Math.floor(rng()*5)];
     for(let i=-1;i<w/.53;i++)for(let j=-1;j<h/.7;j++){
      a.save();a.translate((i+.53)*.53,(j+.5+(i%2)*.41)*.7);
      const k=(i*3+j*7+offset+70)%5,c=tone();
      a.fillStyle=c;a.strokeStyle=c;a.lineWidth=.024;
      if(k===0||k===4){
       a.rotate((rng()-.5)*.31);
       a.fillRect(-.008,-.214,.016,.51);
       leaf(0,-.176,0,.77,c);
       for(let n=0;n<5;n++)for(const d of [-1,1])leaf(0,-.111+n*.105,d*(.82+n*.12),.77+rng()*.25,tone());
       for(let n=0;n<6;n++)dot(a,(n%2?1:-1)*(.14+rng()*.06),-.31+rng()*.089,.012+rng()*.027,c)
      }else if(k===1){
       a.beginPath();a.arc(.14,.014,.084,-1.64,1.51);a.stroke();
       a.beginPath();a.moveTo(-.174,-.071);a.lineTo(.157,-.071);
       a.quadraticCurveTo(.149,.164,.015,.164);a.quadraticCurveTo(-.172,.164,-.174,-.071);a.fill();
       for(let t=0;t<3;t++)a.fillRect(-.234,.184+t*.046,.468,.019);
       for(let q=-.103;q<=.104;q+=.101)leaf(q,-.123,.4,.87,c,true);
       for(let n=0;n<3;n++)dot(a,n*.104-.092,.006,.017,base)
      }else if(k===2){
       for(let l=0;l<8;l++){
        a.rotate(PI/4);leaf(0,-.016,0,.834,tone())
       }
       dot(a,0,0,.033,base);
       for(let q of [-1,1])for(let n=0;n<5;n++)dot(a,.093*n-.18,q*(.238+rng()*.059),.016+rng()*.023,c)
      }else{
       for(let q=-1;q<=1;q++)for(let l=0;l<3;l++)leaf(q*.137,.304-l*.228,(l+q)%2?.45:-.37,.85,tone(),true)
      }
      a.restore()
     }
     for(let i=0;i<1050;i++)dot(a,w*rng(),h*rng(),.001+rng()*.007,rng()>.4?'#231e1e4b':'#ebe4cf0f');
     for(let i=.692;i<w;i+=.69)stroke('#0f0f0f7a',.006,i,0,i,h);
     back(a,ramp(a,0,0,0,h,'#09080847','#fff7db08','#07070712','#08080870'),0,0,w,h)
    })
   }
   // A faint reflection of the transverse lamps, visible in the fixed glazing.
   // The sliding doors remain fully open, preserving both entrance widths.
   function reflect(){
    const m=site.near.children[site.near.children.length-1]?.material;
    if(!m)return;
    const can=document.createElement('canvas');can.width=128;can.height=256;
    const a=can.getContext('2d');
    back(a,ramp(a,0,0,0,256,'#ffedba19','#f7e6be22','#ceb18710','#d3c7a31e'),0,0,128,256);
    a.transform(1,-.045,.016,1,-5,7);
    for(let y of [28,42]){
     back(a,'#fffadc3b',-4,y,136,2);back(a,'#faf4de14',0,y+3,128,7)
    }
    for(let x of [4,11,105,108])back(a,'#fffce224',x,0,1.5,245);
    const tx=new T.CanvasTexture(can);tx.colorSpace=T.SRGBColorSpace;
    m.color.setHex(0xffffff);m.opacity=.79;m.map=tx
   }

   // Recessed doors and dark mullions. The centre bays are clear to 2.29 m.
   function opening(x,w,cafe){
    const side=w/2,half=.753,span=side-half;
    solid(x,.03,2.29,w,.12,.14,ink);
    solid(x,.027,2.297,w-.1,.131,.017,0x81766c);
    solid(x,-.015,.009,half*2,.262,.018,silver);
    for(const sign of [-1,1]){
     const q=x+sign*(half+span/2);
     pane(tunnel,q,.028,1.152,span-.031,2.258,frontNormal);reflect();
     for(const t of [half,side])solid(x+t*sign,.011,.008,.061,.131,2.36,trim);
     for(const z of [.037,2.231])solid(q,.016,z,span,.094,.067,trim);
     solid(q+sign*.013,.021,.041,.034,.069,2.203,trim);
     const handle=x+sign*(half+.079);
     solid(handle,-.059,.728,.021,.023,.547,cafe?bronze:silver);
     for(const z of [.756,1.218])solid(handle,-.021,z,.021,.091,.025,trim);
     if(!cafe)solid(q,-.023,.914,span,.041,.045,silver)
    }
   }
   // Dark cafe surround, rose-bronze reveals and vertical luminous lettering.
   roast(-10.65,2.034,0,3.212,5);
   roast(-4.871,1.048,0,3.212,2);
   roast(-7.52,4.256,2.432,.78,3);
   opening(-7.52,4.138,true);
   for(const x of [-9.622,-5.418]){
    solid(x,-.09,0,.092,.342,2.474,0xca907f);
    solid(x,-.27,.01,.103,.02,2.443,0xcc9584);
    solid(x,-.285,.02,.019,.015,2.432,0xe4ad93)
   }
   for(const [x,w] of [[-10.65,2.034],[-4.871,1.048]])solid(x,-.172,-.014,w,.027,.142,silver);
   solid(-7.52,-.091,2.406,4.274,.345,.059,bronze);
   solid(-7.52,-.111,2.383,4.03,.043,.018,0xffdfae,2);
   solid(-9.964,-.211,.519,.262,.105,1.892,0x201f22);
   shopPrint(tunnel,-9.964,-.269,1.465,.258,1.89,a=>{
    a.translate(1000,0);a.rotate(PI/2);a.scale(.1,10);
    a.shadowColor='rgba(248,246,219,.48)';a.shadowBlur=6;
    label(a,'STARBUCKS',500,51,72,'#fffdf6',947,'"Arial Black",Arial,sans-serif',900)
   });
   // Illuminated walnut booth, based on the view through the sliding door.
   // Keep the whole centre of the cafe open through to the rotary.
   const mural=(x,y,z)=>mapFrame(6.191-y,14.3+x,retail+z);
   function wood(a){
    const rand=seed(2777);
    back(a,ramp(a,0,0,0,100,'#c88747','#efc173','#d09a61','#976835'));
    for(let i=0;i<680;i++){
     const v=rand()*98;
     back(a,rand()>.42?'#743a1423':'#fff3ba24',rand()*1000,v,.3+rand()*2.2,rand()*65)
    }
    for(let j=0;j<=30;j++)back(a,'#5b311f61',j*33.333,0,.97,100)
   }
   function cherries(a){
    // The wall artwork is a hand-built botanical composition, not a photograph.
    const rng=seed(394);
    back(a,ramp(a,0,0,0,100,'#494724','#75743b','#474126'));
    a.scale(2.9,1);
    for(let i=-1;i<=8;i++)for(let j=-1;j<3;j++){
     const t=(i+2*j+10)%5;
     a.save();a.translate(13+i*44+(j%2)*19,11+j*45);
     a.rotate((.51+rng()*.74)*((i+j)%2?1:-1));
     a.fillStyle=['#cd4324','#456b3a','#be241b','#71863f','#ee8f28'][t];
     a.beginPath();a.moveTo(0,-29);
     a.bezierCurveTo(-23,-29,-21,23,2,23);a.bezierCurveTo(25,24,17,-27,0,-29);
     a.strokeStyle='#ffdd79';a.lineWidth=2.3;a.stroke();a.fill();
     a.beginPath();a.moveTo(0,-29);a.bezierCurveTo(16,-12,-13,7,1,23);
     a.bezierCurveTo(-19,5,10,-8,0,-29);a.fillStyle='#ffce60';a.fill();a.restore()
    }
   }
   solid(-9.792,4.687,.017,3.586,.092,2.798,0xb98955);
   solid(-9.792,4.604,.019,3.581,.127,1.074,0x8f623e);
   solid(-9.792,4.477,.478,3.5,.376,.12,0xd09b64);
   solid(-9.792,4.611,1.211,3.41,.071,1.159,0x673d26);
   decal(tunnel,-9.792,4.565,1.795,3.34,1.091,cherries);
   for(let i=0;i<5;i++)solid(-10.982+i*.567,3.986,2.69,.32,.069,.056,0xffd188,2);
   const seat=(n,y,z,w,d,h,c,k=1)=>box(mural,n,y,z,w,d,h,c,k);
   seat(0,.03,.008,4.323,.24,2.893,0xaa7846);
   shopPrint(mural,0,-.094,1.471,4.309,2.83,wood);
   seat(0,-.146,.453,4.082,.363,.126,0xcd9b66);
   seat(0,-.113,.55,4.052,.081,.552,0xc18d51);
   seat(0,-.101,.01,4.045,.321,.432,0x6b3d23);
   seat(0,-.152,1.071,4.078,.125,.05,0xe5aa60);
   for(let j=-13;j<=13;j++)seat(j*.146,-.159,.56,.012,.018,.538,0x9f6733);
   seat(0,-.122,1.169,3.66,.083,1.167,0x693d1c);
   decal(mural,0,-.17,1.749,3.598,1.11,cherries);
   for(let n of [-1.19,0,1.19]){
    seat(n,-.178,1.158,.033,.024,1.19,0x432812);
    seat(n,-.193,.76,.984,.144,.311,0x905733);
    seat(n,-.524,.014,.313,.274,.034,0x553623);
    seat(n,-.524,.04,.064,.064,.678,0x2e2822);
    seat(n,-.524,.716,.81,.515,.071,0xc38248);
    seat(n,-.783,.76,.813,.014,.022,0xffce79,2);
    seat(n,-.813,.13,.4,.185,.395,0x794723);
    seat(n,-.813,.47,.439,.206,.064,0x94532c);
    for(let a of [-.192,.192])seat(n+a,-.896,.025,.031,.035,.878,0xbf884d);
    seat(n,-.896,.65,.413,.036,.257,0xb47637);
    shopPrint(mural,n,-.919,.78,.403,.243,wood);
    seat(n+.178,-.576,.789,.091,.091,.12,0xfff1d2);
    seat(n+.178,-.576,.905,.103,.103,.013,0x33251a);
    seat(n+.178,-.576,.812,.096,.096,.054,0xc29a70)
   }
   seat(0,-.19,2.361,4.112,.303,.04,0xbc8747);
   seat(0,-.27,2.349,4.05,.044,.016,0xffe3a3,2);
   for(let n of [-1.59,-.48,.63,1.74])seat(n,-.163,2.346,.647,.063,.071,ill,2);

  // Yoshinoya. Metal jambs, recessed glazed opening and raised white logotype.
   solid(-1.325,.035,2.818,6.04,.21,.394,0x58514b);
   for(const [x,w] of [[-3.741,1.21],[1.004,1.378]]){
    solid(x,.014,-.05,w,.186,2.903,0x6e6a69);
    solid(x,-.086,.015,w,.021,.122,0x34302e)
   }
   opening(-1.46,3.318,false);
   for(const x of [-3.181,.261]){
    solid(x,-.068,.01,.143,.247,2.486,silver);
    solid(x,-.202,.01,.032,.033,2.484,0xd2d0c9)
   }
   solid(-1.46,-.084,2.352,3.916,.332,.548,0xa33715);
   solid(-1.46,-.27,2.376,3.85,.051,.502,0xf3631b,2);
   decal(tunnel,-1.46,-.301,2.63,3.786,.46,a=>{
    back(a,ramp(a,0,0,0,100,'#ce4b15','#fd7929','#fa6620','#c93c0a'));
    a.shadowColor='#6e2408';a.shadowOffsetY=6;a.shadowBlur=6;
    a.save();a.scale(.983,1);dot(a,198,52,40,'#fffdf4');a.shadowBlur=0;a.shadowOffsetY=0;
    dot(a,198,52,33,'#302324');dot(a,198,52,30,'#fffdf4');
    label(a,'吉',198,53,48,'#281e1b',56,'Yu Mincho,serif',900);a.restore();
    for(const dx of [3,0]){
     const tone=dx?'#883010':'#fffdf2';
     label(a,'吉野家',405+dx,50+dx,81,tone,326,'Yu Gothic UI,Meiryo,sans-serif',900);
     label(a,'YOSHINOYA',689+dx,66+dx,29,tone,219,'Arial,sans-serif',900)
    }
   });
   solid(-1.46,-.329,2.347,4.04,.083,.049,0x292323);
   solid(-1.46,-.297,2.312,3.67,.039,.027,ill,2);
   // Tall printed menus on weighted feet flank the door, outside its swept path.
   for(const [x,t] of [[-3.801,0],[.967,1]]){
    solid(x,-.163,.002,.934,.336,.063,ink);
    solid(x,-.164,.059,.868,.082,1.891,0x292928);
    for(const z of [.126,1.927])solid(x,-.231,z,.905,.032,.036,silver);
    shopPrint(tunnel,x,-.213,1.027,.845,1.749,a=>{
     const rand=seed(700+t);
     back(a,'#f2e9d8');back(a,'#b9481c',0,1,1000,6.2);
     label(a,t?'ご飯とおかず':'吉野家のお品書き',500,4.1,3.44,'#fff9ea',515);
     for(let r=0;r<5;r++)for(let j=0;j<3;j++){
      const q=8.06+j*16.04,h=14.8+r*17.36,i=(j+r*3+t*2)%6;
      a.save();a.scale(20.7,1);
      back(a,r%2?'#fdf9f4':'#f9f5eb',q-7.8,h-7.2,15.45,16.82);
      a.translate(q,h);a.scale(1,.83);
      dot(a,.3,.6,6.51,'#796353');dot(a,0,0,6.48,'#322222');
      dot(a,0,0,6.17,'#fff');dot(a,0,0,5.65,'#c88748');
      for(let m=0;m<105;m++){
       const d=Math.sqrt(rand())*5.08,o=rand()*PI*2;
       dot(a,cos(o)*d,sin(o)*d,.32+rand()*.83,
        ['#b4764a','#c78c58','#8c4321','#603319','#e4b269','#f0c075','#a14219','#c97337','#773911'][Math.floor(rand()*9)])
      }
      if(i===2||i===5){dot(a,0,0,2.78,'#fff8dc');dot(a,0,0,1.83,'#f09419');dot(a,-.5,-.5,.27,'#ffed99')}
      for(let n=0;n<26;n++)dot(a,-2+rand()*4,-3+rand()*2.3,.29,i%3?'#588331':'#cd3527');
      a.restore();
      label(a,['牛丼','豚丼','月見牛丼','牛皿','牛カルビ丼','ねぎ玉牛丼'][i],q*20.7,h+6.68,1.52,'#342420',186);
      for(let k=0;k<2;k++)back(a,k?'#963e24':'#78716e',q*20.7-92,h+8+k*.71,184-k*58,.34)
     }
    })
   }
   // Timber return wall across from the counter, with a narrow food pickup shelf.
   solid(-.09,5.38,.026,1.66,.097,2.54,0xc88a55);
   shopPrint(tunnel,-.09,5.318,1.29,1.65,2.48,wood);
   solid(-.49,5.209,.952,2.34,.28,.082,0x754120);
   solid(-.49,5.212,2.314,2.34,.262,.018,0xffdd96,2);
   for(const x of [-1.244,-.696,-.13,.431]){
    solid(x,5.086,1.039,.146,.131,.19,0x3c2e23);
    solid(x,5.096,1.22,.145,.129,.025,0xb47d4a)
   }

  }
  for(let j=-5;j<=5;j++){
   if(j!==-2){
    pane(plaza,j,.02,1.39,.989,2.7,atan2(c,s));
    box(plaza,j,.04,.125,1,.09,.083,steelDark,1);
    box(plaza,j,.012,1.031,1,.073,.048,steelDark,1)
   }
   box(plaza,j-.493,0,0,.061,.11,2.814,steelDark,1);
   for(let i=0;i<5;i++)box(plaza,j,.01,2.779+.81*i,.984,.21,.793,i%2?0x93a2a0:0x9caaa6,1)
  }
  for(let k=0;k<=11;k++)box(plaza,k-5.498,-.111,2.784,.024,.036,4.046,0x6e7373,1);
  for(let k=0;k<6;k++)box(plaza,0,-.105,2.762+.809*k,11.013,.039,.037,0x655b54,1);
  box(plaza,5.515,0,-.04,.13,.145,3.06,steelDark,1);
  box(plaza,-2,-.201,0,1.033,.445,.028,0x393b37,1);
  for(let x of [-2.54,-1.46])box(plaza,x,-.087,.792,.037,.045,.586,brass,1);

  box(plaza,-2.09,-.139,2.338,4.916,.34,.46,0x4a4238,1);
  decal(plaza,-2.09,-.321,2.577,2.843,.332,g=>{back(g,'#413a34');label(g,'STARBUCKS',500,52,78,'#fffaec',930,'Arial',900)});
  decal(plaza,1,-.092,1.823,.754,.754,seal);
  decal(plaza,-.35,-.125,5.021,8.11,.754,g=>{back(g,'#c7d289');label(g,'ODAKYU   MARCHE    NOBORITO',500,51,49,'#253330',826,'Arial')});
  for(let i=0;i<5;i++)decal(plaza,2.89-1.62*i,-.136,4.219,1.58,.785,g=>{
   if(i===3)return seal(g);back(g,'#fffbea');label(g,['箱根そば','7-ELEVEN','日高屋','','吉野家'][i],500,54,54,i===1?'#116042':'#292827',841)
  });
  // Wall finishes and a row of price cards behind the main counter.
  for(let i=0;i<4;i++){
   const x=1.295+i*.801;
   box(f,x,.102,2.22,.754,.111,.714,0x3d3025,1);
   decal(tunnel,-x,5.372,1.754,.707,.637,g=>poster(g,false))
  }
  for(let j=0;j<10;j++)box(f,.72+j*.386,.08,.881,.138,.047,1.126,0xb38761,1);
  for(let j=0;j<6;j++)box(f,7.55+j*.63,-5.59,1.07,.577,.097,2.414,0x654738,1);

  // Ground-floor sleeve, columns, stair cladding and overhead opening.
  box(f,0,-5.748,-.57,22.31,.276,6.79,wall);
  // Lap the original terrain beyond the recessed floor without changing the road sampler.
  for(const [v1,v2] of [[-11,-5.85],[5.58,10.4]]){
   for(let i=-13;i<13;i++){
    if(v1>0&&i>=-6&&i<-1)continue;
    const q=(x,y)=>roomPoint(x,y,H(...roomPoint(x,y))+.032);
    face(0xa5a29d,[q(i,v1),q(i+1,v1),q(i+1,v2),q(i,v2)],1)
   }
  }
  for(let x of [-11.39,11.45])for(let i=-7;i<6;i++){
   const q=(u,v)=>roomPoint(u,v,H(...roomPoint(u,v))+.056);
   const x1=x<0?-13:10.52,x2=x<0?-10.65:13;
   face(0xb1aba2,[q(x1,i),q(x2,i),q(x2,i+1),q(x1,i+1)],1)
  }
  for(let i=-10;i<=10;i++)box(f,i,-5.897,.5,.019,.02,5.63,0xb1b1ac,1);
  for(let j=0;j<=6;j++)box(f,0,-5.89,1.12+.71*j,22.22,.033,.017,0xafaead,1);
  // Continuous ceiling over the stores; leave full headroom for the shifted flight.
  const flight=(x,y,h)=>f(axis-x,y,h);
  box(f,3.06,4.893,4.117,17.073,21.31,1.37,0xb2b4ac);
  box(f,-10.09,4.893,4.117,2.208,21.31,1.37,0xb2b4ac);
  box(f,axis,-4.39,4.117,3.58,2.54,1.37,0xc8c6bc);
  box(f,-9.004,.27,-.044,.177,11.47,4.213,wall);
  box(f,-5.36,1.991,.004,.175,8.637,4.111,wall);
  for(let x of [-1.7,-5.36,-9.004])box(f,x,-5.405,.019,.207,.253,4.25,0xbfb8ad,1);
  // Close off the rising shaft below the viaduct; maintain the opening over the pedestrian path.
  for(let x of [axis-1.777,axis+1.777]){
   box(f,x,6.06,4.106,.148,19.016,7.031,wall);
   for(let i=0;i<7;i++)box(f,x+(x<axis?.076:-.076),6.06,4.138+i*.921,.012,19,.021,0xa3a098,1)
  }
  box(f,axis,6.06,11.107,3.65,19.016,.287,0xc4c1bb);
  box(f,axis,-3.45,4.075,3.65,.138,7.115,0xc8c6bc);
  for(let j=0;j<=8;j++){
   let v=-1.714+j*2.06,h=stairH(v)+3.54;
   box(f,axis,v,h,3.415,.19,.154,steelDark,1);
   box(f,axis,v,h-.034,2.916,.157,.045,ill,2)
  }
  box(f,axis,-2.816,3.369,3.465,1.43,.836,0xdad6c8);
  box(f,-6.9,-4.11,-.09,4.31,2.85,.09,0xcdbfaf,1);
  const leftWall=(x,y,h)=>f(-5.25-y,x,h);
  for(let i=0;i<6;i++)box(leftWall,.044+i*.691,-.006,1.421,.022,.012,1.531,metal,1);
  box(leftWall,1.68,-.011,1.021,1.13,.053,1.309,steelDark,1);
  decal(leftWall,1.68,-.049,1.678,1.034,1.205,g=>poster(g,true));
  for(let i=-9;i<=-3;i++)for(let j=-5;j<=5;j++){
   if(i<-5&&j>=-3||i>=-5&&j>3)continue;
   box(f,i+.5,j,3.26,.994,.994,.862,0xe0ded5,1);
   if((i+4)%2===0&&(j+6)%2===0){
    box(f,i+.5,j,3.22,.465,.465,.051,0x8e928d,1);
    box(f,i+.5,j,3.209,.409,.409,.024,ill,2)
   }
  }
  box(f,axis,-3.195,2.76,3.49,.259,1.37,wall,1);
  decal(f,axis,-3.341,3.018,3.36,.477,g=>{back(g,'#0365a3');label(g,'↑  小田急線　中央口',500,51,61,'#fff',842)});
  decal(leftWall,-1.463,-.075,2.12,1.353,.391,g=>{back(g,'#005f97');label(g,'→  中央口',500,51,68,'#fff',819)});
  // Pavement along the two exposed sides of the cafe, including the corner.
  for(let u=11.64;u<16.83;u+=.63)for(let v=-5.7;v<5.65;v+=.63){
    const q=(u,v)=>roomPoint(u,v,flush(u,v)+.004);
    face(0xb6afa2,[q(u,v),q(u+.625,v),q(u+.625,v+.625),q(u,v+.625)],1)
  }
  for(let u=-1.71;u<11.6;u+=.635)for(let v=5.49;v<9.52;v+=.52){
    const q=(u,v)=>roomPoint(u,v,flush(u,v)-.003);
    face(0xa6a09a,[q(u,v),q(u+.631,v),q(u+.631,v+.516),q(u,v+.516)],1)
  }
  // Crossing approach, a SINGLE exterior blue station lightbox.
  const gate=obj.gate=(x,y,h)=>mapFrame(-12.65+y,10-x-.102*y,h+1.013);
  {
   // Retain the surveyed approach, jambs and sign plane. Trim sizes are
   // visual estimates from the two entrance views, not field measurements.
   const part=(x,y,h,w,d,t,col,k=1)=>box(gate,x,y,h,w,d,t,col,k);
   const joint=0x53524e, trim=0x999994, aluminium=0xb7b9b3;
   for(const s of [-1,1]){
    part(s*3.11,1.618,-.38,1.055,4.114,7.87,0xd3d3cd,0);
    part(s*3.11,-.443,-.454,1.053,.035,.183,0xa8a9a4);
    // Panelling returns into the tunnel, with a deep shadow under the trim.
    part(s*2.566,1.619,-.41,.043,4.11,3.54,0xb8bbb4);
    part(s*2.535,1.619,-.399,.047,4.112,.151,0x484947);
    for(let j=0;j<4;j++){
     part(s*3.11,-.447,.379+j*.694,1.055,.017,.014,joint);
     part(s*2.54,1.619,.379+j*.694,.019,4.114,.014,0x444744)
    }
    for(let i=0;i<3;i++)part(s*2.539,.04+i*1.24,-.25,.019,.014,3.32,joint);
    part(s*2.555,-.44,-.409,.053,.057,3.523,trim)
   }
   part(0,.05,3.14,5.46,1.01,4.52,0xd9d9d6,0);
   part(0,-.466,3.14,7.27,.036,4.343,0xb8b8b4);
   for(let j=0;j<6;j++){
    const h=3.146+j*.718;
    for(let i=-1;i<=1;i++){
     const w=i?1.795:3.642;
     part(i*2.735,-.493,h,w,.025,.7,[0xd7d7d3,0xdbdbd6,0xd5d5d1][(j+1+i)%3])
    }
   }
   for(let k=0;k<6;k++)part(0,-.484,3.129+k*.718,7.269,.019,.015,joint);
   for(const s of [-1,1])part(s*1.83,-.489,3.129,.014,.021,4.31,joint);
   // Fine projecting weather caps, mounting brackets and a dark recessed lip.
   part(0,-.496,3.102,7.276,.081,.033,trim);
   part(0,-.515,3.21,5.035,.028,.18,0x95958f);
   part(0,-.537,3.269,5.046,.062,.13,0x767772);
   part(0,-.522,3.351,5.18,.16,1.033,steelDark);
   for(const x of [-2.47,-1.125,.89,2.47]){
    part(x,-.574,3.276,.069,.071,.133,joint);
    part(x,-.594,4.373,.043,.069,.068,trim)
   }
   for(const z of [3.35,4.349]){
    part(0,-.617,z,5.205,.116,.029,aluminium);
    part(0,-.675,z-.006,5.204,.009,.009,0x656563)
   }
   for(const s of [-1,1]){
    part(s*2.565,-.61,3.376,.031,.064,.972,aluminium);
    for(const z of [3.37,4.347])part(s*2.584,-.667,z,.019,.032,.018,steelDark)
   }
   plate(gate,'odBlue',0,-.623,3.87,5.091,5.091/5.35);

   // Flush service door and lever on the left return, beyond the reveal.
   const service=(x,y,h)=>gate(-2.518-y,.658+x,h);
   const trimDoor=(x,y,z,w,d,h,c)=>box(service,x,y,z,w,d,h,c,1);
   trimDoor(0,0,-.398,1.037,.047,2.279,0x464642);
   trimDoor(0,-.026,-.369,.914,.025,2.194,0xaca99f);
   for(const s of [-1,1])trimDoor(s*.491,-.049,-.396,.048,.088,2.285,0xcacac2);
   trimDoor(0,-.043,1.851,1.033,.078,.046,aluminium);
   trimDoor(0,-.054,-.398,1.032,.107,.043,trim);
   trimDoor(0,-.044,-.316,.892,.017,.143,0x96978d);
   trimDoor(-.376,-.053,.499,.053,.041,.151,steelDark);
   trimDoor(-.376,-.087,.57,.026,.064,.038,aluminium);
   trimDoor(-.319,-.117,.567,.141,.031,.03,trim);

   // Tie holes in the first soffit, warm shielded luminaires on the return.
   part(0,1.947,2.555,5.11,.412,.581,0x848780);
   part(0,1.923,2.536,5.106,.387,.021,0x5e605c);
   for(let j=-3;j<=3;j++){
    for(const h of [2.639,2.952])part(j*.741,1.736,h,.032,.019,.031,0x53534d)
   }
   for(const y of [.887,2.987]){
    part(1.712,y,2.702,.096,.222,.39,0x4d4d48);
    part(1.712,y,2.651,.347,.159,.139,0x474641);
    part(1.712,y,2.618,.268,.129,.038,0xffefbd,2)
   }
   part(-2.481,-.133,2.466,.101,.088,.168,0x52524c);
   part(-2.474,-.158,2.48,.119,.052,.071,0x8c8e89);
   // Finish the exposed end of the existing stair wall without spanning the gap.
   part(-1.461,1.292,-.418,.204,.061,2.969,0xa5a69f);
   part(-1.461,1.259,-.416,.214,.026,.151,joint);
   for(let j=0;j<4;j++)part(-1.461,1.255,.379+j*.694,.205,.017,.014,joint);

   // Existing two vending cabinets with recessed
   // shallow glazed trays, with their own painted side panels and footings.
   for(let i=0;i<2;i++){
    const y=1.01+i*1.09,cabinet=i?0xe3e0d6:0x1e3c67;
    const machine=(x,d,h)=>gate(1.78+d,y-x,h);
    const cab=(x,d,h,w,t,r,col,k=1)=>box(machine,x,d,h,w,t,r,col,k);
    cab(0,.353,-.282,.906,.592,.288,0x272b2f);
    cab(0,.363,-.322,.93,.62,.044,0x575954);
    cab(0,.339,-.18,.992,.695,.206,cabinet);
    cab(.494,.338,-.132,.017,.696,2.07,cabinet);
    cab(.504,.338,1.877,.013,.692,.022,steelDark);
    cab(.504,.338,-.131,.013,.692,.044,steelDark);
    cab(0,-.032,-.125,1,.051,2.063,cabinet);
    cab(0,-.062,.908,.952,.019,.964,0x1c2329);
    // Use flat faces for the printed product inserts rather than meshes per can.
    const strip=(x,z,w,h,c,d,k=1)=>face(c,[
     machine(x,d,z),machine(x+w,d,z),machine(x+w,d,z+h),machine(x,d,z+h)
    ],k);
    const inks=[0x99765b,0x7194bb,0x547358,0xc44532,0x2e4862,0xb6a04a,0xb6ccce,0x693b2c];
    for(let r=0;r<4;r++){
     const b=.916+r*.237;
     strip(-.456,b,.912,.209,0xd3d4c7,-.08,2);
     for(let n=0;n<10;n++){
      const x=-.442+.091*n,h=(n+r+i)%3?.139:.115;
      const col=inks[(i*4+Math.floor(n*.7)+3*r)%8];
      strip(x,b+.047,.072,h,col,-.091);
      strip(x+.017,b+.045+h,.038,.014,col,-.093);
      strip(x+.004,b+.084,.064,.019,0xdcded4,-.098);
      strip(x+.009,b-.011,.047,.011,n===3?0xc75237:0x4e91a3,-.099,2)
     }
    }
    cab(-.334,-.068,.485,.189,.051,.313,steelDark);
    cab(-.339,-.107,.688,.139,.036,.076,0xc6c5bd);
    cab(-.334,-.112,.531,.082,.044,.071,0xcedbce);
    cab(.011,-.093,.127,.602,.091,.177,coal);
    cab(.011,-.131,.251,.559,.051,.046,0x6d7070);
    cab(.011,-.127,.141,.533,.033,.11,0x171c20)
   }
  }

  // Street side of the stairwell, view ③. Keep the survey frame and all sill heights.
  const inner=(x,y,h)=>mapFrame(-3.49+x,11.025+y,retail+h);
  // Portrait wayfinding panels need more vertical pixels than platform strips.
  const signPicture=(g,x,y,z,w,h,draw)=>{
   const old=site.near.children.length;
   panel(g,x,y,z,w,h,(a,W)=>{
    let H=256;
    if(a.canvas?.getContext){
     H=h>1?1024:384; W=Math.min(1536,Math.round(H*w/h));
     a.canvas.width=W; a.canvas.height=H
    }
    a.save();a.scale(W/w,H/h);a.textBaseline='middle';a.textAlign='center';draw(a,w,h);a.restore()
   });
   if(site.near.children[old])fire.push(site.near.children[old].material)
  };
  function waymark(a,x,y,w){
   a.save();a.translate(x,y);a.scale(w/100,w/100);
   a.fillStyle='#2965b0';a.beginPath();a.moveTo(-48,-35);
   a.bezierCurveTo(-62,-68,47,-23,49,-9);
   a.bezierCurveTo(52,0,33,46,19,44);
   a.bezierCurveTo(7,43,-38,-12,-48,-35);
   a.moveTo(-4,-34);a.quadraticCurveTo(-4,-3,10,25);
   a.quadraticCurveTo(32,11,44,-8);a.quadraticCurveTo(21,-25,-4,-34);
   a.fill('evenodd');
   a.fillStyle='#5cafe0';a.beginPath();a.moveTo(44,-8);a.quadraticCurveTo(27,12,10,25);a.lineTo(19,44);a.quadraticCurveTo(37,41,49,-9);a.fill();
   a.fillStyle='#31477a';a.font='bold 29px Arial';a.fillText('odakyu',0,68,104);a.restore()
  }
  box(inner,0,.216,2.32,3.76,.451,1.28,0x807973,1);
  box(inner,0,-.019,2.31,3.73,.097,.048,0x413d38,1);
  box(inner,0,-.055,2.386,3.71,.046,.017,0xb1aca0,1);
  box(inner,0,-.044,2.443,2.59,.17,.513,0x302e2d,1);
  box(inner,0,-.132,2.46,2.562,.017,.478,0x77777e,1);
  signPicture(inner,0,-.145,2.70,2.511,.438,(a,w,h)=>{
   a.scale(.00438,.00438);
   a.fillStyle='#3539ae';a.fillRect(0,0,575,100);
   for(let i=0;i<2;i++){
    a.fillStyle=i?'#fbf8fa':'#79a9df';a.beginPath();a.moveTo(0,0);a.lineTo(132-i*10,0);
    a.quadraticCurveTo(121-i*7,60,77-i*14,100);a.lineTo(0,100);a.fill()
   }
   waymark(a,51,41,44);
   a.fillStyle='white';a.beginPath();a.moveTo(151,71);a.lineTo(151,37);
   a.lineTo(140,50);a.lineTo(135,45);a.lineTo(155,22);a.lineTo(175,45);a.lineTo(170,50);
   a.lineTo(159,37);a.lineTo(159,71);a.fill();
   label(a,'小田急線のりば（中央口改札）',369,40,34,'#fff',362);
   label(a,'Odakyu Line Entrance (Central Gate)',364,70,18,'#fff',346,'Arial',600)
  });
  for(let side of [-1,1]){
   box(inner,side*1.768,0,-.106,.16,.361,3.511,wall,1);
   box(inner,side*1.67,0,-.023,.042,.36,2.386,metal,1);
   box(inner,side*1.652,0,-.023,.01,.36,2.347,0x645b4f,1);
   box(inner,side*1.68,-.195,.055,.059,.036,2.247,0xbab3a8,1)
  }
  // Ten separate ochre warning tiles with embossed chamfered studs.
  for(let i=0;i<7;i++)for(let j=0;j<2;j++)box(inner,-1.51+i*.5,-.226-j*.45,-.025,.495,.444,.097,[0xd4c6ac,0xcec0a9,0xdbcdb6][(i*2+j)%3],1);
  box(inner,0,-.224,.076,3.17,.402,.009,0x8d7439,1);
  for(let i=0;i<10;i++){
   const x=(i-4.5)*.317;
   box(inner,x,-.224,.084,.314,.397,.009,[0xbf9a4c,0xc2a053,0xc59f52][i%3],1);
   for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
    const sx=x+.062*j,sy=-.224+k*.072;
    const rim=(r,h)=>Array.from({length:6},(_,t)=>inner(sx+r*cos(t*PI/3),sy+r*sin(t*PI/3),h));
    const a=rim(.014,.092), b=rim(.009,.102);
    for(let t=0;t<6;t++)face([0xd7af58,0xe8c67d,0xe3bc6f,0xc29850,0xa58242,0xbf964c][t],[a[t],a[(t+1)%6],b[(t+1)%6],b[t]],1);
    face(0xf0cb81,[b[0],b[1],b[2],b[3]],1);face(0xf0cb81,[b[0],b[3],b[4],b[5]],1)
   }
  }
  // Recessed luminous soffit; the return above the stair follows the inner wall.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(inner,-1.233+i*.822,.802+j*.864,2.39,.818,.86,.141,0xe3d9ca,1);
  for(let i=0;i<2;i++){
   box(inner,-.27,.86+i*1.39,2.37,.527,.513,.028,0x9f988e,1);
   box(inner,-.27,.86+i*1.39,2.365,.469,.46,.011,0xfff8e8,2)
  }
  box(inner,0,2.782,2.036,3.36,.449,.357,0xe9decb,1);
  // Store directory on the right when entering. Its side faces the departing pedestrian.
  const post=(x,y,h)=>mapFrame(-1.346+x,10.716+y,retail+h);
  box(post,0,.508,-.097,1.029,1.108,3.39,0xd7d2c7,1);
  box(post,0,-.101,.284,.892,.123,1.974,steelDark,1);
  for(let s of [-1,1])box(post,.441*s,-.164,.286,.013,.017,1.971,0x787773,1);
  const drawDirectory=(a,w,h)=>{
   a.scale(w/84,h/192);
   const rect=(x,y,d,t,k)=>{a.fillStyle=k;a.fillRect(x,y,d,t)};
   const words=(v,x,y,sz,co,limit,fam='Meiryo, sans-serif')=>{a.fillStyle=co;a.font='bold '+sz+'px '+fam;a.fillText(v,x,y,limit)};
   rect(0,0,84,192,'#aaa99b');words('O D A K Y U',20,6,4,'#26201c',34);
   label(a,'M A R C H É',42,13.4,9,'#16181a',76,'Arial',800);words('NOBORITO',42,20.3,5,'#26201c',41);
   rect(1.3,24,81.4,167,'#50554d');rect(4,27,76,162,'#ecffc0');
   for(let i=0;i<6;i++){
    const x=6+i%2*37,y=29+Math.floor(i/2)*53,cx=x+17.5,cy=y+20;
    rect(x,y,35,51,'#faffed');rect(x,y+40,35,10,'#666961');
    if(i===0){
     words('名代',cx,y+10,5,'#894c27',20);words('箱根そば',cx,cy,8,'#392c27',31,'Yu Mincho,serif');
     words('HAKONE SOBA',cx,y+28,3,'#935035',30)
    }
    if(i===1){
     dot(a,cx,cy,15,'#02805b');rect(x+7,y+9,21,22,'#fff');
     words('7',cx,cy,25,'#e34427',19,'Arial');rect(x+10,y+10,15,3,'#ea861f');
     rect(x+7,y+20,21,4,'white');words('ELEVEN',cx,y+22,4,'#00725b',20,'Arial')
    }
    if(i===2){words('熱烈中華食堂',cx,y+13,4,'#612a1c',29);words('日高屋',cx,y+24,10,'#251916',33,'Yu Mincho,serif')}
    if(i===3){
     rect(x+2,y+10,31,14,'#ffad19');words('吉野家',cx,y+17,9,'#1d1615',28);
     words('YOSHINOYA',cx,y+27,4.9,'#312c2a',30,'Arial');rect(x+2,y+30,31,1,'#ffad19')
    }
    if(i===4){a.save();a.translate(x+2,y+4);a.scale(.031,.31);seal(a);a.restore()}
    if(i===5){
     rect(x,y,35,40,'#dae699');dot(a,cx,cy+5,13,'#f5f7d9');words('小田急',cx,cy+2,4,'#a8b965',19);
     words('マルシェ',cx,cy+7,4,'#a8b965',23)
    }
    words(i<2?'2F':'1F',cx,y+45,5.7,'white',24,'Arial')
   }
  };
  signPicture(post,0,-.167,1.273,.833,1.916,drawDirectory);
  // Recessed blue return and pale ceramic panel joints. Keep the arrows on
  // their respective jambs; reversing one would send people out of the gate.
  const sidePost=(x,y,h)=>mapFrame(-1.869+y,11.14-x,retail+h);
  function sideSign(sheet,x,y,z,arrow){
   box(sheet,x,y+.02,z-.589,.646,.036,1.178,0x747675,1);
   box(sheet,x,y,z-.577,.627,.009,1.154,0xc4c3bd,1);
   signPicture(sheet,x,y-.009,z,.601,1.13,(a,w,h)=>{
    a.scale(w/60,h/113);a.fillStyle='#0062aa';a.fillRect(0,0,60,113);
    for(let i=0;i<2;i++){
     a.fillStyle=i?'#e9e9e5':'#46aae1';a.beginPath();a.moveTo(0,0);a.lineTo(60,0);
     a.quadraticCurveTo(58,37-i*6,0,48-i*13);a.fill()
    }
    waymark(a,26,12.4,21);
    a.save();a.translate(39,70);a.rotate(PI/2);
    label(a,'小田急線のりば',0,0,8.9,'#fbfbfa',63);
    label(a,'（中央口改札）',0,10,6.7,'#fbfbfa',51);
    label(a,'Odakyu Line Entrance (Central Gate)',0,-8,3.9,'#fbfbfa',78,'Arial',600);
    a.restore();a.save();a.translate(14,84);if(arrow==='→')a.scale(-1,1);
    a.beginPath();a.moveTo(9,-1.7);a.lineTo(-3,-1.7);a.lineTo(1,-6);a.lineTo(-2,-6);
    a.lineTo(-9,0);a.lineTo(-2,6);a.lineTo(1,6);a.lineTo(-3,1.7);a.lineTo(9,1.7);a.fill();a.restore()
   })
  }
  for(let j=0;j<5;j++){
   const h=.041+j*.634;
   box(sidePost,-.129,.011,h,1.15,.043,.628,[0xe4dfd3,0xe1ddd5][j%2],1);
   box(post,0,-.051,h,1.027,.019,.622,0xc9c6bb,1)
  }
  box(sidePost,-.114,-.016,.017,1.124,.036,.114,0x88847c,1);
  for(let j=0;j<4;j++)box(sidePost,.03,-.017,.504+j*.019,.66,.018,.009,0xb6aa9f,1);
  sideSign(sidePost,.03,-.041,1.194,'←');
  box(sidePost,-.806,.026,.414,.835,.16,1.941,0x4f5251,1);
  box(sidePost,-.806,-.052,.433,.816,.032,1.908,0xd5d1bd,1);
  signPicture(sidePost,-.806,-.074,1.402,.757,1.818,drawDirectory);
  const jamb=(x,y,h)=>mapFrame(-5.67+x,10.91+y,retail+h);
  box(jamb,0,.124,-.102,.827,.348,2.423,0xb4b0a8,1);
  for(let j=0;j<4;j++)box(jamb,0,-.051,.072+j*.558,.82,.018,.549,0xc2bfb9,1);
  box(jamb,0,-.067,-.02,.831,.042,.165,0x534e47,1);
  sideSign(jamb,0,-.106,1.503,'→');
  // Staggered wall panels and maintenance door down the short flight.
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)
   box(f,-5.112,4.689+.469*j,.252+k*.764,.024,.464,.757,0xeee4d3,1);
  for(let k=0;k<4;k++){
   box(leftWall,3.345,-.001,.132+k*.769,2.181,.028,.761,0xf1e5d3,1);
   box(leftWall,4.004,-.018,.132+k*.769,.011,.012,.761,0xb5aa9b,1)
  }
  box(leftWall,3.272,-.039,.024,1.015,.056,2.209,0x99907f,1);
  box(leftWall,3.272,-.075,.031,.944,.032,2.157,0xe6dac9,1);
  box(leftWall,3.647,-.101,.941,.068,.026,.143,0x6f6456,1);
  box(leftWall,3.58,-.129,.979,.159,.039,.026,0xa49987,1);
  for(let k=0;k<9;k++)box(leftWall,3.272,-.097,.132+.025*k,.679,.012,.011,0x786e60,1);
  decal(leftWall,4.012,-.056,1.648,.248,.358,a=>{
   back(a,'#f6f4ea');back(a,'#126b9a',0,0,1000,14);label(a,'禁煙',500,78,21,'#343943',683);
   a.save();a.translate(500,43);a.scale(14.4,1);dot(a,0,0,22,'#bc3529');dot(a,0,0,18,'#fff');
   back(a,'#343637',-13,-1,26,4);a.rotate(.76);back(a,'#bc3529',-21,-2,42,4);a.restore()
  });
  for(let x of [-5.19,-1.77])for(let j=0;j<2;j++){
   const gx=x+(x<-4?.156:-.156),stop=x<-4?landingV:landingV-.63;
   const h=t=>.627+.275*j+(t-first+.204)*(.733/(landingV-first+.204));
   const path=[[first-.347,h(first-.204)],[first-.204,h(first-.204)],[stop,h(stop)],[stop+.12,h(stop)]];
   for(let k=1;k<path.length;k++){
    let [a,z]=path[k-1],[b,r]=path[k];
    beam(f(gx,a,z),f(gx,b,r),.041,0x936b43,1,.043);
    beam(f(gx,a,z+.021),f(gx,b,r+.021),.025,0xc09a6e,1,.004)
   }
   for(let t of [first-.14,first+.621,stop-.079]){
    box(f,gx,t,h(t)-.09,.019,.02,.073,steelDark,1);
    beam(f(gx,t,h(t)-.08),f(x,t,h(t)-.08),.02,steel,1,.022)
   }
   if(j===0)beam(f(x<-4?-5.096:-1.856,first,.109),f(x<-4?-5.096:-1.856,landingV,.842),.034,0x827c76,1,.128)
  }

  // Opposite ③: equipment wall, two white doors, wire mesh and locker pointer.
  const backWall=(x,y,h)=>mapFrame(-x,6.21-y,retail+h);
  box(backWall,.03,.96,-.36,20.88,.38,3.998,0x4c5e59,1);
  box(backWall,5.366,.109,-.25,5.494,.262,3.42,0xb5b2aa,1);
  for(let i=0;i<=4;i++)box(backWall,5.373,-.031,.676*i,5.46,.032,.016,0x535250,1);
  for(let i=0;i<5;i++)box(backWall,3.143+i*1.224,-.029,.013,.017,.023,2.938,steelDark,1);
  box(backWall,5.62,-.038,.019,4.51,.051,.108,0x393731,1);
  // Closer cylinders, hinges, thresholds and a dark narrow double-door reveal.
  for(const x of [4.512]){
   box(backWall,x,-.066,-.017,1.628,.133,2.414,0x514e46,1);
   box(backWall,x,-.134,2.331,1.61,.028,.06,0xb6aca0,1);
   for(let d of [-1,1]){
    const a=x+d*.381;
    box(backWall,x+d*.779,-.132,.027,.045,.035,2.324,0xb9b1a9,1);
    box(backWall,a,-.15,.021,.749,.042,2.303,d<0?0xe4dbcf:0xded7cf,1);
    box(backWall,a+d*.17,-.186,2.19,.236,.059,.065,0x958e82,1);
    beam(backWall(a+d*.19,-.217,2.22),backWall(a-d*.183,-.202,2.284),.018,steelDark,1,.014);
    for(let z of [.32,1.03,2.04])box(backWall,x+d*.761,-.171,z,.018,.022,.104,0x665e50,1)
   }
   box(backWall,x,-.173,.026,.009,.008,2.292,0x8a8378,1);
   box(backWall,x-.069,-.184,1.017,.082,.032,.278,0x232323,1);
   box(backWall,x-.126,-.219,1.029,.167,.04,.026,0xb9b1a2,1);
   box(backWall,x-.068,-.201,1.18,.019,.01,.028,0x716959,1);
   box(backWall,x,-.167,-.013,1.628,.127,.057,steelDark,1);
   decal(backWall,x+.932,-.059,1.414,.141,.078,g=>{
    back(g,'#e8e1d6');back(g,'#545873',0,0,1000,22);label(g,'関係者専用',500,60,26,'#322e26',911)
   })
  }
  box(backWall,2.711,.016,-.178,1.42,.559,3.44,0xa49b8e,1);
  for(let j=0;j<4;j++)box(backWall,2.724,-.275,.568+j*.749,1.475,.019,.014,0x625c57,1);
  for(const [a,b] of [[-9.82,1.473],[1.473,3.528],[7.72,10.279]]){
   for(let x=a;x<=b;x+=.072)box(backWall,x,-.453,.016,.007,.011,1.981,0x363738,1);
   for(let k=0;k<=15;k++)box(backWall,(a+b)/2,-.453,.071+k*.121,b-a,.014,.008,0x393b38,1);
   for(let x of [a,b])box(backWall,x,-.451,.013,.045,.048,1.995,coal,1);
   for(let z of [.12,1.91])box(backWall,(a+b)/2,-.454,z,b-a,.043,.03,coal,1)
  }
  // Dark receding bicycle silhouettes, small reflectors and basket mesh.
  for(let k=0;k<4;k++){
   const x=.69-k*2.28;
   const bike=(a,b,h)=>backWall(x+a,.12+b,h+.089);
   const rod=(a,b,t,c)=>beam(bike(a,0,b),bike(t,0,c),.032,0x222827,1,.026);
   for(let l of [-.552,.552]){
    const rim=i=>bike(l+.308*cos(i*PI/9),0,.33+.308*sin(i*PI/9));
    for(let i=0;i<18;i++){
     beam(rim(i),rim(i+1),.035,0x212021,1,.035);
     if(i%3===0)beam(rim(i),bike(l,0,.33),.007,0x757668,1,.007)
    }
   }
   rod(-.55,.33,-.18,.781);rod(-.55,.33,.023,.312);rod(.023,.312,-.18,.781);
   rod(.023,.312,.377,.75);rod(-.15,.68,.38,.73);rod(.552,.33,.329,1.03);
   box(bike,-.2,0,.754,.22,.168,.055,0x1f2422,1);box(bike,.29,0,1.023,.131,.339,.029,0x1c2020,1);
   for(let i=0;i<6;i++)box(bike,.57,0,.737+i*.039,.33,.26,.014,0x1d2627,1);
   for(let dx of [-.244,.244])box(backWall,x+dx,-.219,0,.044,.048,.55,brass,1);
   box(backWall,x,-.219,.546,.535,.053,.051,brass,1)
  }
  box(backWall,2.75,-.48,1.489,.567,.019,.348,0x433c2d,1);
  decal(backWall,2.75,-.494,1.663,.547,.332,a=>{
   back(a,'#d7b838');a.fillStyle='#962614';a.beginPath();a.moveTo(348,91);a.lineTo(77,91);
   a.lineTo(77,30);a.lineTo(25,30);a.lineTo(145,7);a.lineTo(264,30);a.lineTo(210,30);
   a.lineTo(210,76);a.lineTo(348,76);a.fill();
   label(a,'コイン',649,29,43,'#292663',581);label(a,'ロッカー',655,72,43,'#292663',592)
  });
  decal(backWall,2.707,-.299,2.212,.609,.327,a=>{
   back(a,'#b7afa1');label(a,'駐輪場',500,33,48,'#35312a',832);
   back(a,'#302b24',262,68,604,14);a.fillStyle='#302b24';a.beginPath();a.moveTo(118,75);a.lineTo(330,54);a.lineTo(330,96);a.fill()
  });
  for(let i=0;i<6;i++){
   const x=-10.86+i*.948;
   box(mapFrame,x,11.326,-.01,.946,.171,3.151,0xada99d,1);
   for(let j=0;j<10;j++)box(mapFrame,x,11.221,1.03+.158*j,.936,.023,.024,0x898781,1)
  }
  box(f,-8.75,6.106,.011,6.71,.321,2.708,wall,1);
  box(f,-8.76,6.278,.082,6.699,.062,.132,0x5b574f,1);
  for(let j=0;j<7;j++)box(f,-5.845-j*.917,6.273,.101,.013,.03,2.579,0x6f6a63,1);
  for(let j=0;j<4;j++)box(f,-8.76,6.274,.74+j*.623,6.696,.03,.016,0x625f59,1);
  // Set back the quiet side of the walkway behind the wire fence.
  for(let i=0;i<8;i++){
    box(backWall,6.625,-.048,.442+i*.103,1.482,.035,.059,0x6d6d69,1);
    const x=-7.92+i*1.13;
    box(backWall,x,.654,.025,.955,.12,1.913,0x55665f,1);
    box(backWall,x,.573,.182,.869,.061,1.536,i%2?0x637975:0x777872,1);
    box(backWall,x+.236,.507,.931,.048,.043,.076,metal,1)
  }
  box(backWall,.132,-.338,.022,20.03,.51,.063,0x6a6963,1);
  for(let i=0;i<2;i++)box(backWall,.066,-.688,.076+i*.006,19.91,.033,.01,steelDark,1);


  // Plinth and drainage at the service wall, behind the pedestrian strip.
  box(backWall,.132,-.338,-.19,20.03,.51,.23,0x423e36,1);
  box(backWall,.132,-.666,-.155,20.03,.132,.225,0x393934,1);
  for(let i=0;i<5;i++)box(backWall,.132,-.61-i*.025,.064,20.03,.011,.013,0x696861,1);
  box(backWall,3.84,.206,2.748,12.68,.692,.914,0x86837c,1);
  for(let x of [3.525,5.513])box(backWall,x,-.157,.047,.014,.034,2.678,steelDark,1);
  // Battered column corners and hairlines between cast sections.
  for(let z of [1.07,1.93,2.525])box(backWall,2.708,-.282,z,1.394,.014,.009,0x817d72,1);
  // Horizontal concrete cross beams and recessed light strips over the entry.
  for(let u of [-5.59,-1.16,2.69,6.82,10.73]){
   const cement=0xaba9a2;
   box(mapFrame,u,8.991,3.606,.462,5.676,.523,cement,1);
   for(let side of [-1,1]){
    box(mapFrame,u+.23*side,8.991,3.625,.012,5.676,.009,0x756f65,1);
    for(let j=0;j<7;j++){
     // Concentric marks at form-tie centres.
     const hole=(r,i,offset)=>mapFrame(u+side*offset,6.67+j*.73+r*cos(i*PI/4),3.835+r*sin(i*PI/4));
     for(let i=0;i<8;i++){
      face(i>3?0x908b7e:0xcac6bf,[hole(.025,i,.234),hole(.025,i+1,.234),hole(.016,i+1,.235),hole(.016,i,.235)],1);
      face(0x615c55,[hole(.016,i,.235),hole(.016,i+1,.235),hole(0,0,.234)],1)
     }
    }
   }
   box(mapFrame,u+.361,9.79,4.014,.174,1.816,.109,steelDark,1);
   box(mapFrame,u+.361,9.79,3.994,.152,1.784,.024,0xfff9eb,2);
   // Downward-pointing black shop spotlights under the edge of the soffit.
   if(u>0){
    const x=u-.44;
    box(mapFrame,x,11.581,3.758,.171,.088,.24,coal,1);
    beam(mapFrame(x,11.58,3.84),mapFrame(x,11.253,3.84),.035,coal,1);
    const rim=(i,t,r)=>mapFrame(x+cos(i*PI/6)*r,11.25+sin(i*PI/6)*r*.744+t*.671,3.815+sin(i*PI/6)*r*.671-t*.744);
    for(let j=0;j<12;j++){
     face(0x1a1817,[rim(j,0,.081),rim(j+1,0,.081),rim(j+1,.193,.091),rim(j,.193,.091)],1);
     face(0xffefce,[rim(j,.195,.076),rim(j+1,.195,.076),rim(0,.195,0)],2)
    }
    for(let j=0;j<12;j++){
     const point=k=>mapFrame(x+.114*cos(k*PI/6),11.477,3.787+.128*sin(k*PI/6));
     beam(point(j),point(j+1),.009,coal,1)
    }
   }
  }
  for(let j=0;j<2;j++)box(mapFrame,4.764,11.555+j*.038,3.918,.0+13.61,.029,.032,0x45443f,1);
  // Close the small slit above the equipment room, below the escalator.
  box(backWall,6.731,.223,2.84,3.31,.74,.42,0x716e67,1);
  for(let x=-5.112;x<11.66;x+=.51){
   for(let j=0;j<4;j++){
    const y=10.181+j*.467;
    const pt=(a,b)=>from(a,b,mapFloor(a,b)+.025);
    if(x<-1.72&&y>10.82)continue;
    face((j&1)?0xb29f89:0xb5a28d,[pt(x,y),pt(x+.507,y),pt(x+.507,y+.465),pt(x,y+.465)],1);
   }
  }

  for(let i=0;i<2;i++)box(gate,2.125,1.01+i*1.09,.008,.674,.985,1.93,i?0xdadbd6:0x164076,1);
  // Stair and up escalator, with stainless skirt, twin handrails and grooved treads.
  const rise=top-street,run=head-foot,lo=-1.598,hi=1.598,count=39,step=run/count;
  if(window.Escalator03)beam(flight(.646,foot,-.16),flight(.646,head,rise-.16),1.931,0xbab7ae,0,.295);
  else beam(flight(0,foot,-.16),flight(0,head,rise-.16),3.324,0xbab7ae,0,.295);
  for(let k=0;k<count;k++){
   const v=foot+step*(k+.5),h=rise*(k+1)/count;
   box(flight,.646,v,h-.239,1.847,step+.003,.262,0xb6b2aa,1);
   box(flight,.646,v-step*.417,h+.021,1.827,.043,.017,0xe5b73a,1);
   if(window.Escalator03)continue;
   box(flight,-.994,v,h-.228,1.023,step+.005,.248,0x454a4f,1);
   box(flight,-.994,v-step*.479,h+.019,1.034,.027,.016,0xe9b644,1);
   for(let j=-4;j<=4;j++)box(flight,-.998+j*.101,v,h+.024,.021,step-.036,.014,0x71787c,1)
  }
  for(let x of [lo,-.337,hi]){
   const esc=x<0;
   if(esc&&window.Escalator03)continue;
   beam(flight(x,foot,.385),flight(x,head,rise+.385),esc?.125:.112,esc?0x819199:0xd5d3c6,1,.965);
   beam(flight(x,foot,.981),flight(x,head,rise+.981),esc?.117:.069,esc?0x24262d:0xa0a4a7,1,.072);
   if(esc){
    for(let v of [foot,head]){
     box(flight,x,v,stairH(v),.132,.635,.972,0x88939a,1);
     box(flight,x,v,stairH(v)+.961,.146,.682,.066,coal,1);
     box(flight,x,v-.337,stairH(v)+.492,.098,.021,.148,0x48d687,2)
    }
   }else for(let j=0;j<=13;j++)box(flight,x,foot+run*j/13,rise*j/13+.691,.057,.047,.287,metal,1)
  }
  if(!window.Escalator03)for(const x of [-.449,-1.504])beam(flight(x,foot,.032),flight(x,head,rise+.032),.026,0xecbe43,1,.032);
  // Landing beyond the risers connects to the existing concourse; the transverse
  // OSM pedestrian path remains clear underneath it.
  box(f, .572,head+1.423,rise-.367,18.876,2.912,.372,0xb9b6ae);
  for(let i=0;i<8;i++){
   box(f,.591,head+.144+i*.362,rise+.007,18.76,.016,.007,0x8d8883,1);
  }
  box(f,.258,head+1.403,rise+.008,17.94,.284,.021,gold,1);
  for(let z of [rise+.176,rise+1.026])box(f,.537,head+2.886,z,18.975,.096,.078,steel,1);
  for(let i=0;i<=19;i++)box(f,axis-1.646+i*.955,head+2.886,rise,.042,.044,1.081,steel,1);

  // Return from the shifted upper landing to the original gate above the shops.
  box(mapFrame,5.93,9.995,rise-.367,3.65,16.428,.372,0xb9b6ae);
  box(mapFrame,5.94,9.741,rise+.006,.265,16.025,.019,gold,1);
  for(const x of [4.138,7.724]){
   for(let z of [rise+.211,rise+1.016])box(mapFrame,x,8.559,z,.093,13.681,.071,steel,1);
   for(let i=0;i<14;i++)box(mapFrame,x,1.943+.989*i,rise,.049,.049,1.053,steel,1)
  }
  box(mapFrame,8.831,16.856,rise-.366,2.407,2.978,.372,0xb9b6ae);
  // Taxi-side link: the older blue entrance now leads directly to OSM w32695400.
  for(let n=0;n<9;n++){
   let v=.53+n*.851;
   const Q=(x,y,h)=>{const p=streetFrame(x,y);return [p[0],p[1],H(...p)+h]};
   for(let u of [-3.85,-2.915,-1.98,-1.045]){
    face(0x87837a,[Q(u,v,.12),Q(u+.934,v,.12),Q(u+.934,v+.844,.12),Q(u,v+.844,.12)],1)
   }
   face(0xe1b533,[Q(-1.94,v,.144),Q(-1.685,v,.144),Q(-1.685,v+.852,.144),Q(-1.94,v+.852,.144)],1);
   if(n<7){
     box(streetFrame,-2,v+.426,3.049,3.745,.855,.107,0x494642,1);
     for(let x of [-3.85,-.15])if(n>3)box(streetFrame,x,v+.426,-.129,.129,.846,3.188,0x696760,1);
     box(streetFrame,-2,v+.426,3.018,1.263,.134,.03,ill,2)
   }
  }
  // w32695400, transverse footway from the Nambu crossing to the JR deck.
  // Preserve the measured vertices. The guide strip alone bends around the
  // existing under-deck pier. Keep all added columns beyond the 2 m aisle.
  const spine=[[-12.71,10.04],[-11.39,9.95],[-2.49,8.79],[1.15,8.31],[9.63,7.44],[13.68,7.02],[18.4,6.52],[24.49,5.90],[32.12,5.12],[35.7,4.78]];
  const stripPoint=(u,v,h)=>from(u,v,mapFloor(u,v)+h);
  for(let i=1;i<spine.length;i++){
   const [a,b]=spine[i-1],[d,e]=spine[i],n=Math.ceil((d-a)/.72);
   const point=(r,y,z)=>stripPoint(a+(d-a)*r,b+(e-b)*r+y,z);
   for(let j=0;j<n;j++){
    for(let k=-4;k<4;k++){
     const lo=k*.53,hi=(k+1)*.53;
     face((j+k)%2?0x72716b:0x70706a,[point(j/n,lo,.013),point((j+1)/n,lo,.013),point((j+1)/n,hi,.013),point(j/n,hi,.013)],1)
    }
    for(let h of [-2.13,2.13]){
     const mid=a+(d-a)*(j+.5)/n;
     if(h>0&&mid>-5.87&&mid<11.8)continue;
     beam(point(j/n,h,.021),point((j+1)/n,h,.021),.107,0x786e61,1,.039)
    }
   }
  }
  const yellowLine=[[-12.71,10.04],[-11.39,9.95],[-2.49,8.79],[1.15,8.31],[9.63,7.44],[11.88,7.65],[13.36,8.26],[14.93,8.18],[16.53,7.45],[19.34,6.36],[22.5,6.1],[24.49,5.90],[32.12,5.12],[35.7,4.78]];
  for(let i=1;i<yellowLine.length;i++){
   const p=yellowLine[i-1],q=yellowLine[i];
   beam(stripPoint(...p,.047),stripPoint(...q,.047),.266,gold,1,.027);
   for(let k of [-.067,0,.067])beam(stripPoint(p[0],p[1]+k,.062),stripPoint(q[0],q[1]+k,.062),.026,0xd8cb98,1,.011)
  }
  for(let u of [-3.22]){
   const end=8.43-.102*u;
   const approach=(v,z)=>stripPoint(u,v,z+.055*clamp(0,1,(v-9.67)/.69));
   for(let i=0;i<6;i++){
    let lo=end+.171+i*.279,hi=lo+.278;
    beam(approach(lo,.041),approach(hi,.041),.281,0xb39b5f,1,.013);
    for(let x of [-.09,-.03,.03,.09]){
     const a=mapFrame(x,0,0),o=mapFrame(0,0,0);
     const pt=v=>approach(v,.052).map((k,j)=>k+a[j]-o[j]);
     beam(pt(lo+.012),pt(hi-.012),.027,0xd8c489,1,.011)
    }
   }
   const base=mapFloor(u,end)-street;
   box(mapFrame,u,end,base+.068,.358,.356,.013,gold,1);
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    box(mapFrame,u+i*.062,end+j*.064,base+.081,.026,.026,.008,0xe6d39b,1)
  }
  for(let u of [-9,-5,4.15,7.45,11.85,16.12,20.4,24,27.71,31.69,35.5]){
   const v=8.43-.102*u,alt=4.24;
   if(u<0||u>=11){
    let h=alt-.248;
    for(let k of [-1,1]){
     if((u===20.4||u===-5&&k<0)||(u===-5&&k>0)||(u===11.85&&k>0))continue;
     let y=v+k*2.4;
     if(u>26&&k<0)y+=.306;
     const z=mapFloor(u,y)-street;
     box(mapFrame,u,y,z-.195,.309,.295,h-z+.339,0xaaa597,1);
     box(mapFrame,u,y,z-.071,.349,.33,.53,0x595a58,1);
     box(mapFrame,u,y,2.963,.362,.362,.94,0x716f69,1);
     box(mapFrame,u,y,3.586,.531,.53,.343,0x888784,1)
    }
   }
   if(Math.abs(u-axis)>1.93)box(mapFrame,u,v,3.91,.279,5.37,.365,0xa8a499,1);
   for(let dy of (u>=-5&&u<=11.85?[]:[-1.26,1.26])){
    box(mapFrame,u,v+dy,3.849,.159,1.817,.074,0x463f34,1);
    box(mapFrame,u,v+dy,3.82,.114,1.721,.042,0xfff4d5,2)
   }
   if(u===24){
    const way=(x,y,h)=>mapFrame(u+y,v-x,h+1.03);
    box(way,0,0,2.576,3.201,.17,.789,0x151915,1);
    for(let x of [-1.29,1.29])box(way,x,0,3.355,.076,.092,.577,0x42413f,1);
    decal(way,0,-.098,2.962,3.115,.737,a=>{
     back(a,'#1a2829');back(a,'#ffcc3a',0,0,1000,8);
     label(a,'↑',75,55,57,'#fdda61',104);
     label(a,'JR 南武線　生田緑地口',556,42,44,'#fff',795);
     label(a,'Nambu Line    Ikuta Ryokuchi Exit',556,77,23,'#f7f4e8',808,'Arial',500)
    });
    const rev=(x,y,h)=>way(-x,-y,h);
    decal(rev,0,-.095,2.962,3.115,.737,a=>{
     back(a,'#123553');back(a,'#42ccf2',0,0,1000,8);
     label(a,'↑',79,55,61,'#fff',121);
     label(a,'小田急線　改札方面',555,42,44,'#fff',785);
     label(a,'Odakyu Line   Central Gate',555,77,22,'#eee',748,'Arial',500)
    });
   }
  }
  // Longitudinal canopy skins interrupted above the two stairs.
  for(let [a,b] of [[-12.71,axis-1.837],[axis+1.837,35.58]]){
   const p=(u,t,h)=>mapFrame(u,8.43-.102*u+t,h);
   face(0x777977,[p(a,-2.7,4.25),p(b,-2.7,4.25),p(b,2.7,4.25),p(a,2.7,4.25)],1);
   for(let y of [-2.58,-1.84,1.84,2.58])beam(p(a,y,4.178),p(b,y,4.178),.118,0xadaaa1,1,.159);
   for(let t of [-1,1])beam(p(a,t*2.702,4.394),p(b,t*2.702,4.394),.077,0x7c8380,1,.328);
  }
  // Upper concourse fascia on the station side. The opening is centred on the landing.
  const high=(u,v,h)=>mapFrame(8.82+v,16.84-u,rise+h);
  box(high,0,.164,2.71,5.126,.539,1.164,0xdcdcd6,1);
  for(let x of [-2.11,2.11])box(high,x,0,.002,.384,.542,2.799,0xc4c1b8,1);
  decal(high,0,-.121,3.149,3.878,.715,a=>{
   back(a,'#10496b');label(a,'↑ 小田急線 中央口',500,39,52,'#fff',858);
   label(a,'Odakyu Line   Central Gate',500,77,24,'#fff',837,'Arial',500)
  });
  for(let k of [-1.39,-.49,.49,1.39]){
   box(high,k*1.262,.983,.039,.266,1.4,.824,0x969c9d,1);
   box(high,k*1.262,.983,.861,.272,1.429,.067,0x1470bb,1);
   box(high,k*1.262,.265,.529,.097,.03,.141,0x49e58d,2)
  }

  // A soft, view-dependent wash of daylight seen from the dark passage.
  // This is a light volume only. The portal frame and all collision surfaces
  // keep their original positions.
  {
   const vertices=[[-2.55,-.355],[2.55,-.355],[2.55,3.13],[-2.55,3.13]];
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(([x,z])=>world(gate(x,-.326,z))),3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);
   const day={value:1};
   const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{day,axis:{value:new T.Vector3(c,0,s)}},
    vertexShader:`varying vec2 v;varying vec3 ray;
     void main(){v=uv;ray=cameraPosition-position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;varying vec3 ray;uniform float day;uniform vec3 axis;
     void main(){
       float depth=dot(ray,axis);
       float light=day*smoothstep(2.,10.,depth)*smoothstep(.52,.94,depth/max(.1,length(ray)));
       vec2 d=(v-.5)*vec2(1.51,1.13);
       gl_FragColor=vec4(.93,.961,1.,light*exp(-dot(d,d))*.69);
     }`
   });
   const opening=new T.Mesh(g,mat);
   opening.userData.lightVolume=true;site.near.add(opening);
   const adjust=obj.update;obj.update=night=>{adjust(night);day.value=night?0:1}
  }
  // Warm pools underneath downlights and shop windows; no external light map.
  for(let [x,v,rx,ry,col] of [[-4,-4.21,2.31,1.14,0xffefbc],[-2.13,-2.28,1.63,2.19,0xffb65e],[-2.14,2.32,1.2,1.8,0xffde99],[1.46,5.94,2.55,1.3,0xffb563],[7.52,5.93,2.69,1.57,0xffda88],[12,-2,1.34,2.46,0xffdfa0]]){
   const pts=[],colors=[],idx=[],color=new T.Color(col);
   for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
    const a=i/6-1,b=j/6-1,light=max(0,1-a*a-b*b)**2*.51,h=x>0?flush(x+rx*a,v+ry*b)-street+.04:.045;
    pts.push(...world(f(x+rx*a,v+ry*b,h)));colors.push(light*color.r,light*color.g,light*color.b);
    const n=pts.length/3-1;if(i&&j)idx.push(n-14,n-13,n,n-14,n,n-1)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);
   const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending});
   const mesh=new T.Mesh(g,mat);site.near.add(mesh);glow.push(mat)
  }
 }
 return obj
})();
