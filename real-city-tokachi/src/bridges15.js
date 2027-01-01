// Draw into the shared 512 x 128 sign atlas. Large panels occupy four strips.
// Original polygon, word, line, head, guide label, fonts and palette taken from
// Himeyama/nambu-simulator app/roadsigns.js f55cace, lines 14–16, 21–22, 160–167.
// The local wording, shield, lane arrows and bridge pictograms are from Tokachi.
function bridgeInk16(g,tag){
 if(typeof tag!=='string'||!tag.startsWith('@bridge16:'))return false;
 const [,type,strip]=tag.split(':'),large=type==='route'||type==='lane'||type==='junction';
 const tall=type==='lane'?960:768;
 const height=type==='exp'||type==='road'?234:type.startsWith('west')?262:large?tall/4:type==='name'||type==='river'||type==='seiryu'?248:158;
 // Match Batch.sign's gutter exactly. A full-size drawing is clipped against
 // the current row to preserve lettering without allocating extra materials.
 g.save();g.translate(512*.006,128*.023);g.scale(512*.988/768,128*.954/height);
 if(large||type.startsWith("west"))g.translate(0,-Number(strip)*height);
const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif';
const RED = "#b0101b", BLUE = "#064b96", WHITE = "#f1f2ef", YELLOW = "#f4c812", BLACK = "#17181a";
const polygon = (g, color, points) => { g.fillStyle = color; g.beginPath(); points.forEach((p) => g.lineTo(...p)); g.closePath(); g.fill(); };
const word = (g, text, x, y, size, color, width, font = GOTHIC) => { Object.assign(g, { font: `bold ${size}px ${font}`, fillStyle: color, textAlign: "center", textBaseline: "middle" }); g.fillText(text, x, y, width); };
  const head = (x, y, dx, dy) => polygon(g, WHITE, [[x + dx * 46, y + dy * 46], [x - dy * 40, y + dx * 40], [x + dy * 40, y - dx * 40]]);
  const line = (...points) => { Object.assign(g, { strokeStyle: WHITE, lineWidth: 34, lineCap: "butt", lineJoin: "miter" }); g.beginPath(); points.forEach((p) => g.lineTo(...p)); g.stroke(); };
  const label = (name, x, y, width) => { if (!name) return; word(g, name[0], x, y, 66, WHITE, width); word(g, name[1], x, y + 54, 34, WHITE, width, "Arial, sans-serif"); };
 if(type==='exp'||type==='road'){
  const fast=type==='exp',bg=fast?'#0c654c':'#12477f';
  const arrow=strip.includes('↖')?-.785:strip.includes('←')?-pi/2:strip.includes('→')?pi/2:0;
  const exit=strip.includes('幸福'),ic=strip.includes('川西IC'),river=strip.includes('川西大橋');
  const jp=ic?'帯広川西':river?'川西大橋　札内川':exit?(strip.includes('帯広')?'幸福　帯広空港':'幸 福'):strip.includes('広尾')?'広 尾　帯広空港':'とかち帯広空港';
  const en=ic?'Obihiro-Kawanishi IC':river?'Kawanishi Bridge · Satsunai River':exit?(strip.includes('帯広')?'Kofuku   Obihiro Airport':'Kofuku'):strip.includes('広尾')?'Hiroo   Obihiro Airport':'Tokachi-Obihiro Airport';
  g.fillStyle=bg;g.fillRect(-10,-10,788,254);g.beginPath();g.roundRect(7,6,754,222,15);g.strokeStyle=WHITE;g.lineWidth=5;g.stroke();
  if(river){
   for(let y of [73,105,137]){
    g.beginPath();g.moveTo(32,y);for(let i=0;i<3;i++)g.quadraticCurveTo(51+38*i,y+(i%2?24:-24),70+38*i,y);
    g.lineWidth=11;g.stroke()
   }
  }else{
   g.save();g.translate(102,116);g.rotate(arrow);
   polygon(g,WHITE,[[-16,69],[16,69],[16,-15],[54,-15],[0,-77],[-54,-15],[-16,-15]]);
   g.restore()
  }
  const km=strip.match(/(\d)km/);
  word(g,jp,375,79,74,WHITE,389);
  word(g,en,375,163,39,WHITE,399,'Arial');
  if(km||ic||strip.includes('E60')){
   word(g,km?'出口':'E60',663,84,53,WHITE,122);
   word(g,km?km[1]+' km':'広尾道',663,156,38,WHITE,128);
  }else if(strip.includes('109')){
   const hex=r=>Array.from({length:6},(_,i)=>[668+cos(i*pi/3)*r,119+sin(i*pi/3)*r]);
   polygon(g,WHITE,hex(85));polygon(g,bg,hex(77));word(g,'109',668,119,59,WHITE,121,'Arial')
  }else if(!river){
   // Airport symbol. Authored vectors only.
   g.save();g.translate(672,117);g.rotate(.56);
   g.beginPath();g.roundRect(-8,-72,16,139,8);g.fillStyle=WHITE;g.fill();
   polygon(g,WHITE,[[-65,2],[0,-24],[65,2],[65,16],[0,3],[-65,16]]);
   polygon(g,WHITE,[[-27,56],[0,40],[27,56],[27,65],[0,60],[-27,65]]);g.restore()
  }
 }else if(type.startsWith('west')){
  const i=Number(type.slice(-1)),blue=g.createLinearGradient(0,0,706,524);
  blue.addColorStop(0,'#133f7b');blue.addColorStop(.6,'#104c96');blue.addColorStop(1,'#0b4186');
  g.fillStyle=blue;g.fillRect(-14,-15,800,556);
  g.strokeStyle='#e4eef1';g.lineWidth=5;
  g.beginPath();g.roundRect(9,9,750,506,13);g.stroke();
  if(i===3){
   word(g,'中央線',384,118,111,WHITE,540);
   polygon(g,WHITE,[[305,187],[463,187],[463,315],[625,315],[384,486],[143,315],[305,315]]);
  }else{
   if(i===1){
    word(g,'JR 帯広駅',422,95,106,WHITE,566);
    word(g,'JR Obihiro Sta.',432,183,53,WHITE,515,'Arial');
    line([318,474],[318,392],[345,333],[439,256]);head(439,256,.77,-.64);
   }else{
    const pos=i===0?1:-1;
    const shield=i===0?'236':'241';
    g.strokeStyle=WHITE;g.lineWidth=5;
    g.beginPath();g.moveTo(42,81);g.bezierCurveTo(23,30,227,30,204,81);
    g.bezierCurveTo(188,135,142,190,123,190);g.bezierCurveTo(96,190,54,130,42,81);g.stroke();
    word(g,shield,123,103,55,WHITE,130,'Arial');
    const dest=i===0?['広尾','中札内','Hiroo','Nakasatsunai']:['音更','富良野','Otofuke','Furano'];
    for(let k=0;k<2;k++){
     word(g,dest[k],333+k*251,84,81,WHITE,k?228:184);
     word(g,dest[k+2],333+k*251,163,42,WHITE,224,'Arial')
    }
    const x=t=>384+t*pos;
    line([x(245),470],[x(245),349],[x(203),300],[x(-253),300]);head(x(-253),300,-pos,0);
   }
  }
  for(let y of [262]){
   g.fillStyle='#081b3933';g.fillRect(10,y,748,3);
   g.fillStyle='#edf7fb40';g.fillRect(10,y+3,748,2)
  }
  for(let x of [29,739])for(let y of [27,498]){
   g.fillStyle='#dae2e4';g.beginPath();g.arc(x,y,3.8,0,tau);g.fill()
  }
 }else if(type==='seiryu'){
  g.fillStyle=WHITE;g.fillRect(-10,-10,788,270);
  g.strokeStyle=BLUE;g.lineWidth=6;g.strokeRect(9,9,750,230);
  g.fillStyle='#5a8269';g.fillRect(36,36,173,174);
  g.strokeStyle=WHITE;g.lineWidth=7;g.strokeRect(48,154,149,2);
  g.fillStyle=WHITE;g.fillRect(116,53,11,130);
  for(let j=0;j<5;j++)for(let k of [-1,1]){
   g.beginPath();g.moveTo(121,61+j*13);g.lineTo(121+k*(72-j*12),154);g.lineWidth=2.4;g.stroke()
  }
  word(g,'札内清柳大橋',480,89,82,BLUE,482);
  word(g,'Satsunai Seiryu Bridge',480,175,46,BLUE,478,'Arial')
 }else if(large){
  g.fillStyle=BLUE;g.fillRect(-16,-16,800,tall+32);
  g.strokeStyle=WHITE;g.lineWidth=7;
  g.beginPath();g.roundRect(13,13,742,tall-26,21);g.stroke();
  if(type!=='lane'){
   label(['帯広駅','Obihiro Sta.'],384,70,479);
   label(['釧 路','Kushiro'],144,287,211);
   label(['広 尾','Hiroo'],144,447,195);
   label(['富良野','Furano'],616,268,229);
   label(['清 水','Shimizu'],616,428,212);
   line([384,674],[384,209]);head(384,209,0,-1);
   line([83,620],[384,620],[684,562]);head(83,620,-1,0);head(684,562,.982,-.19);
   g.strokeStyle=WHITE;g.lineWidth=5;g.fillStyle=BLUE;
   g.beginPath();g.moveTo(177,590);g.bezierCurveTo(164,556,300,556,287,590);
   g.bezierCurveTo(284,617,255,663,232,666);g.bezierCurveTo(207,663,181,617,177,590);
   g.fill();g.stroke();
   word(g,'241',232,608,48,WHITE,88,'Arial, sans-serif');
   if(type==='route')word(g,'500m',384,713,66,WHITE,235,'Arial, sans-serif');
  }else{
   g.fillStyle=WHITE;
   for(let x of [265,503])for(let y=72;y<681;y+=118)g.fillRect(x-6,y,12,71);
   for(let x of [178,413]){
    line([x,669],[x,437],[x-73,372]);head(x-73,372,-.76,-.65)
   }
   for(let x of [413,624]){
    line([x,669],[x,180]);head(x,180,0,-1)
   }
   word(g,'この先300m',384,829,115,WHITE,650)
  }
  for(let i=1;i<4;i++){
   g.fillStyle='#10182744';g.fillRect(12,i*height-2,744,2);
   g.fillStyle='#faffff38';g.fillRect(12,i*height,744,2)
  }
 }else if(type==='name'||type==='river'){
  g.fillStyle=WHITE;g.fillRect(-20,-20,808,288);
  g.strokeStyle=BLUE;g.lineWidth=7;g.strokeRect(8,8,752,232);
  g.beginPath();g.roundRect(36,40,173,168,15);g.fillStyle=BLUE;g.fill();
  g.strokeStyle=WHITE;g.lineWidth=6;g.strokeRect(50,143,145,4);
  for(let x of [85,159]){
   g.fillStyle=WHITE;g.fillRect(x-3,type==='name'?65:137,6,type==='name'?111:39);
   if(type==='name')for(let s of [-1,1])for(let i=0;i<5;i++){
    g.lineWidth=2;g.beginPath();g.moveTo(x,71+i*10);g.lineTo(x+s*(33-i*5.5),143);g.stroke()
   }
  }
  const tok=type==='name';
  word(g,tok?'十勝大橋':'札 内 橋',478,82,99,BLUE,472);
  word(g,tok?'Tokachi Ohashi Bridge':'Satsunai Bridge',478,172,54,BLUE,495,'Arial, sans-serif')
 }else{
  g.fillStyle='#aaaba1';g.fillRect(-14,-12,796,182);
  g.lineWidth=4;g.strokeStyle='#555856';g.strokeRect(6,6,756,146);
  word(g,type==='kana'?'とかちおおはし':'十 勝 大 橋',384,80,93,'#292827',618,'"Yu Mincho",serif');
  for(let x of [27,741])for(let y of [26,131]){
   g.beginPath();g.arc(x,y,5,0,tau);g.fill()
  }
 }
 g.restore();return true
}

// Two whole-span structures. Local u increases toward Otofuke or Makubetsu,
// v<0 on the left carriageway. Coordinates are OSM decimetres converted to m.
// The engineering length applies to the girder. End plates absorb the small
// difference between the OSM projection and the published length.
const bridges15=(()=>{
 const ids=new Set(),ways=new Map(OSM.roads.map(r=>[r[0],r])),zones=[];
 // Keep a batch private until all members are complete. Streaming can take
 // over the generator if the player jumps here before the idle work ends.
 function register(x,z,r,b){
  let task;
  const begin=()=>{
   if(!task){
    const batch=new Batch(true);
    task={batch,steps:members(batch,b)}
   }
   return task
  };
  const zone={x,z,r,fn(g){
   const {batch,steps}=begin();
   while(!steps.next().done){}
   Object.assign(g,batch);task=null
  },warm(deadline){
   const {batch,steps}=begin();
   do{
    if(steps.next().done){
     zone.mesh=batch.finish();zone.mesh.visible=false;
     world.add(zone.mesh);task=null;break
    }
   }while(performance.now()<deadline)
  }};
  zones.push(zone);staticAreas.push(zone)
 }
 if(typeof requestIdleCallback==='function'){
  const prepare=idle=>{
   if(!window.ready){setTimeout(()=>requestIdleCallback(prepare),80);return}
   const zone=zones.find(z=>!z.mesh);
   if(!zone)return;
   zone.warm(performance.now()+min(3,idle.timeRemaining()));
   requestIdleCallback(prepare,{timeout:250})
  };
  requestIdleCallback(prepare)
 }
 function span(name,en,axis,reverse,paths,length,width,crown){
  const [a,b]=unpack(ways.get(axis)[7]),[B,A]=unpack(ways.get(reverse)[7]);
  const x=(a[0]+A[0])/2,z=(a[1]+A[1])/2,dx=(b[0]+B[0])/2-x,dz=(b[1]+B[1])/2-z;
  const run=hypot(dx,dz),C=dx/run,D=dz/run,inset=(run-length)/2;
  const local15=(X,Z)=>[(X-x)*C+(Z-z)*D-inset,(Z-z)*C-(X-x)*D];
  const point=(u,v)=>[x+(u+inset)*C-v*D,z+(u+inset)*D+v*C];
  const list=[axis,reverse,...paths];for(let id of list)ids.add(id);
  const ends=[[a,b],[A,B]].map(([p,q],k)=>[structure011.roadH(...p,list[k]),structure011.roadH(...q,list[k])]);
  const main=axis===177181808;
  function grade(u,v){
   const t=clamp((u+inset)/run,0,1),c=clamp(.5+v/(main?13.65:10.57),0,1);
   // Smooth the estimated approach heights across the span. No DEM following
   // over the water. The crest shape is an estimate from the elevation drawing.
   let h=mix(mix(...ends[0],t),mix(...ends[1],t),c);
   return h+4*t*(1-t)*crown
  }
  const obj={point,local15,grade,name,en,main,length,width,axis,reverse,paths,list,angle:atan2(D,C),run,inset};
  const [X,Z]=point(length/2,0);
  register(X,Z,main?1730:1660,obj);
  return obj
 }
 const tok=span('十 勝 大 橋','Tokachi Bridge',177181808,177181804,[902244335,1044504830],501,32.8,3.74);
 const sat=span('札 内 橋','Satsunai Bridge',177735249,463809942,[557687879,557687880],622.4,25.2,.24);
 function elevation(x,z,id){
  const b=x>2200&&x<3010&&z> -770?sat:x>10&&x<325&&z> -2180&&z< -1610?tok:null;
  if(!b||(id!=null&&!b.list.includes(id)))return;
  let [u,v]=b.local15(x,z);
  if(abs(v)>b.width/2+.15||u< -b.inset-.06||u>b.length+b.inset+.06)return;
  return b.grade(u,v)
 }
 const rc=0xb8b8af,pale=0xd5d4ce,cast=0xa3a49e,zinc=0x9da9ab,inox=0xbac5c6,carbon=0x444d51;
 function* members(g,b){
  const {main,point,grade,angle,length:L,width,inset}=b,save=g.offset;
  const F=local(g,...point(0,0),angle),box=F.box;
  g.offset=(x,z)=>grade(...b.local15(x,z));
  const at=(u,y,v)=>{let [x,z]=point(u,v);return [x,y,z]};
  // Longitudinal shell from two transverse profiles. Use for box girders,
  // sloping webs and kerbs, including soffits visible from the riverbanks.
  function shell(u,U,q,col,tex=11){
   for(let j=0;j<q.length;j++){
    const [v,y]=q[j],[w,Y]=q[(j+1)%q.length];
    g.face([at(u,y,v),at(U,y,v),at(U,Y,w),at(u,Y,w)],Array.isArray(col)?col[j]:col,tex)
   }
  }
  function lamp(u,s,v){
   if(main){tokachiLamp(u,s);return}
   let m=v*s,y=9.43;
   const pole=(h,H,r,tint)=>g.pole(...point(u,m),h,H,r,tint,9);
   if(s===-1){
    box(u,.36,m,.49,.71,.48,cast,11);
    pole(.54,.29,.165,carbon);pole(.8,y-1.3,.107,zinc);
    for(let h of [1.2,1.56,y-1.31])pole(h,.085,.128,carbon)
   }
   const head=(z,h,Z,H,w)=>{
    const q=[[z*s,h],[Z*s,H],[Z*s,H-w],[z*s,h-w]];
    shell(u-w/2,u+w/2,q,zinc,-1);
    for(let a of [-1,1])g.face(q.map(([V,Y])=>at(u+w*.5*a,Y,V)),zinc)
   };
   {
    head(0,y-.52,-.68,y+.48,.138);
    head(-.68,y+.48,-2.03,y+1.18,.126);
    y+=1.32;v=-1.39;m=v*s
   }
   head(v-.64,y-.14,v-1.9,y,.119);
   box(u,y-.074,m-1.93*s,.436,.175,.89,carbon);
   box(u,y-.128,m-1.93*s,.444,.073,.9,inox);
   box(u,y-.185,m-2.02*s,.345,.065,.62,0xf6f2dc)
  }
  // Project sign stations onto the existing approach roads. The supports
  // straddle the verge; each board and both arms share one horizontal datum.
  function plate(u,s,off,kind,marker=false){
   const B=local(g,...point(u,s*off),angle-s*pi/2);
   const slope=g.offset;
   // Warm-up can run during the airport tour. Always sample the approach
   // by way ID so roadH cannot filter the bridge out of the active route.
   const access=u>L?177181840:s<0?1354861095:177181936;
   const base=(u<0||u>L)?roadElevation(...point(u,s*8.64),access):grade(u,s*off);
   g.offset=()=>base;
   const post=(y,h,r,c=zinc)=>g.pole(...B.point(0,0),y,h,r,c,12);
   const frame=kind==='route'||kind==='junction'||kind==='lane';
   const foot=ground(...point(u,s*off))-base;
   const root=u<0||u>L ? min(0,foot)-.12 : .18;
   post(root,(frame?7.84:3.29)-root,frame ? .131 : .078);
   B.box(0,.24,0,.46,.29,.48,rc,11);
   B.box(0,.397,0,.36,.045,.37,zinc);
   for(let a of [-1,1])for(let b of [-1,1])B.box(a*.135,.429,b*.135,.046,.042,.046,carbon);
   if(frame){
    const w=kind==='lane'?2.35:3.12,h=kind==='lane'?2.93:3.12;
    const y=5.08+h*.5,x=w/2+.83,arm=x+w/2-.096;
    for(let k of [-.30,.30]){
     const level=y+h*k;
     post(level-.104,.208,.169,inox);
     B.box(.25,level,0,.45,.158,.162,zinc);
     for(let j=0;j<8;j++){
      const pt=(t,l)=>{const [X,Z]=B.point(l,.085*sin(t*pi/4));return [X,level+.085*cos(t*pi/4),Z]};
      g.face([pt(j,.2),pt(j,arm),pt(j+1,arm),pt(j+1,.2)],zinc)
     }
     B.box(x,level,.086,w-.08,.142,.082,zinc)
    }
    post(7.783,.067,.153,carbon);
    for(let k=-2;k<=2;k++){
     B.box(x+k*w*.215,y,.139,.062,h-.08,.076,inox);
     for(let s of [-.30,.30])B.box(x+k*w*.215,y+h*s,-.098,.151,.21,.051,carbon)
    }
    B.box(x,y,.21,w+.045,h+.045,.072,inox);
    for(let j=0;j<4;j++)B.sign(x,y+h*(.375-j/4),.255,w,h/4,'@bridge16:'+kind+':'+j,0x064b96);
   }
   if(marker){
    const w=main?2.16:1.945,h=w*248/768,x=frame?-.46:0;
    B.box(x,2.926,.175,w+.038,h+.038,.066,zinc);
    for(let Y of [2.71,3.14]){
     post(Y-.041,.082,frame ? .144 : .101);
     B.box(x,Y,.121,w-.068,.05,.04,inox)
    }
    B.sign(x,2.926,.216,w,h,main?'@bridge16:name':'@bridge16:river',0xf1f2ef)
   }
   g.offset=slope
  }
  // The cast stone wing at each end is bevelled in plan. Its plaque
  // faces someone walking onto the bridge, rather than the river.
  function endStone(s,start){
   const u=start?0:L,dir=start?1:-1;
   const E=local(g,...point(u,s*(width/2-.68)),angle+dir*pi/2);
   const stone=0x38383e;
   E.box(0,.65,-.614,1.3,1.15,1.23,stone);
   const facing=s*dir;
   const p=(x,z,h)=>{const [X,Z]=E.point(x*facing,z);return [X,h,Z]};
   const contour=[[-.65,1.426],[.24,1.426],[.42,1.34],[.65,1.303]];
   for(let i=1;i<contour.length;i++){
    const [A,Y]=contour[i-1],[B,H]=contour[i];
    g.face([p(A,0,Y),p(B,0,H),p(B,-1.23,H),p(A,-1.23,Y)],stone);
    for(let z of [0,-1.23])g.face([p(A,z,Y),p(B,z,H),p(B,z,1.2),p(A,z,1.2)],stone)
   }
   E.box(0,1.298,-.615,1.296,.152,1.227,stone);
   E.box(-.106*facing,1.009,.018,.76,.175,.035,carbon);
   E.sign(-.106*facing,1.009,.041,.745,.153,s>0?'@bridge16:kana':'@bridge16:kanji',0xaba999)
  }
  function tokachiLamp(u,s){
   // A curved silver shaft, two asymmetric blades over the carriageway,
   // and a shorter pedestrian lamp on the back of the stem.
   const v=11.49,p=(x,h,d)=>at(u+x,h,s*(v+d));
   const tube=(y,h,r,c)=>g.pole(...point(u,s*v),y,h,r,c,10);
   tube(.19,1.57,.195,0x54433e);tube(1.76,.134,.169,0xe1bc6c);
   tube(1.894,6.01,.111,0xa5abab);
   const ring=(t,i)=>p(.108*cos(t*pi/5),7.904+.53*i,.108*sin(t*pi/5)-.021*i*i);
   for(let j=0;j<6;j++)for(let k=0;k<10;k++)
    g.face([ring(k,j),ring(k+1,j),ring(k+1,j+1),ring(k,j+1)],0xa5abab);
   function blade(y,offset,d,length,thick){
    const a=p(0,y,offset),b=p(-.18,y+.54,offset+d*.29*length),
          c=p(-.116,y+.78,offset+d*length),e=p(.116,y+.78,offset+d*length),
          f=p(.18,y+.54,offset+d*.29*length),m=p(0,y+.48,offset+d*.55*length);
    for(let [c1,c2] of [[a,b],[b,c],[c,e],[e,f],[f,a]])g.face([c1,c2,m],0x8c6d60);
    const cap=q=>[q[0],q[1]+thick,q[2]];
    for(let [C,D] of [[b,c],[c,e],[e,f]])g.face([C,D,cap(D),cap(C)],carbon);
    g.face([cap(b),cap(c),cap(e),cap(f)],0xbcc5c7);
    g.face([p(-.11,y+.51,offset+d*.65*length),p(-.1,y+.726,offset+d*.94*length),
     p(.1,y+.726,offset+d*.94*length),p(.11,y+.51,offset+d*.65*length)],0xfff4de)
   }
   blade(8.27,-.02,-1,1.04,.071);
   blade(9.59,-.248,-1,1.19,.074);
   blade(4.064,0,1,.84,.074)
  }
  function markerLamp(u,s){
   for(let j of [-1,1])box(u+j*.286,3.358,s*11.463,.131,6.33,.146,zinc);
   const verts=[[-.477,6.594],[.477,6.594],[0,5.39]];
   for(let d of [-.09,.09])g.face(verts.map(([x,y])=>at(u+x,y,s*11.463+d)),0xf1ede0);
   for(let i=0;i<3;i++){
    let [X,Y]=verts[i],[U,V]=verts[(i+1)%3];
    g.face([at(u+X,Y,s*11.463-.09),at(u+U,V,s*11.463-.09),at(u+U,V,s*11.463+.09),at(u+X,Y,s*11.463+.09)],carbon)
   }
  }
  const mid=main?2.78:1.17,edge=main?10.92:9.31,half=width/2,outer=half-.18;
  const lanes=main?6.825:5.285;
  // Build up both verges and close the gap between the two independent
  // approach decks. Follow the existing OSM polylines and road profiles,
  // including the taper on the Otofuke bank. Leave the carriageways intact.
  function* approach(){
   const routes=[177181845,177181840].map((id,j)=>{
    const path=unpack(ways.get(id)[7]).map(p=>b.local15(...p)).sort((a,b)=>a[0]-b[0]);
    const s=j===0?-1:1;
    return u=>{
     const endIndex=path.findIndex(p=>p[0]>=u);
     const i=endIndex<0?path.length-1:max(1,endIndex);
     const [a,A]=path[i-1],[c,C]=path[i],v=mix(A,C,clamp((u-a)/(c-a),0,1));
     const y=structure011.roadH(...point(u,v),id);
     const P=(d,h)=>at(u,y+h,v+d*s);
     const inner=P(-4,.105),walk=P(4,.112);
     const w=4+mix(5.47,2.1,clamp((u-L)/63,0,1));
     const end=P(w,.192);
     return [inner,P(-4,.277),P(-4.19,.277),P(-4.19,.186),P(-4,.042),
             walk,P(4,.31),P(4.235,.31),P(4.235,.196),end,
             [end[0],ground(end[0],end[2])-.54,end[2]],P(4,.042)]
    }
   });
   const slope=g.offset;
   g.offset=()=>0;
   let prev;
   const n=130;
   for(let t=0;t<=n;t++){
    if(t%24===0)yield;
    const p=routes.map(fn=>fn(L+t));
    if(prev){
     g.face([prev[0][3],p[0][3],p[1][3],prev[1][3]],0x919275,11);
     for(let j=0;j<2;j++){
      // A recessed asphalt underlay seals the seams between road chunks.
      g.face([prev[j][4],p[j][4],p[j][11],prev[j][11]],0x666d75);
      for(let k of [0,1,2,5,6,7,8,9]){
       const color=k===9?cast:k===8?0xaaa8a3:0xd5d1c7;
       g.face([prev[j][k],p[j][k],p[j][k+1],prev[j][k+1]],color,11)
      }
     }
    }
    prev=p
   }
   g.offset=slope
  }
  if(main)yield* approach()
  const parts=Math.ceil(L/6);
  for(let j=0;j<parts;j++){
   if(j%3===0)yield;
   const u=j*L/parts,U=(j+1)*L/parts,m=(u+U)/2,w=U-u;
   const apron=j===0?u-inset:u,end=j===parts-1?U+inset:U;
   if(main){
    // 4-cell PC girder with deepened root at the two pylons.
    const H=3.34+1.35*max(0,1-min(abs(m-125),abs(m-376))/69);
    // The change in crossfall must be a vertex on both the wearing
    // course and the slab. Otherwise an interpolated concrete chord cuts
    // through the road even when the raycast height is within tolerance.
    shell(u,U,[[-16.4,.02],[-6.825,.02],[6.825,.02],[16.4,.02],[16.4,-.58],[11.5,-1.13],[10.32,-H],[-10.32,-H],[-11.5,-1.13],[-16.4,-.58]],[rc,rc,rc,pale,cast,rc,0x787b79,rc,cast,pale]);
    box(m,.078,0,w,.235,mid*2-.12,0xaaa7a2,11)
   }else{
    // New downstream carriageway box and old upstream T beams. The separate
    // river-side footway is carried on galvanized outriggers.
    shell(u,U,[[-12.6,.021],[-5.285,.021],[-.82,.021],[-.82,-.36],[-2.5,-.59],[-3.12,-1.96],[-9.06,-1.96],[-9.9,-.68],[-12.6,-.42]],rc);
    shell(u,U,[[.98,.015],[5.285,.015],[9.48,.015],[9.48,-.39],[.98,-.39]],0xacafac);
    for(let k=0;k<5;k++){
     let v=1.66+k*1.775;
     box(m,-1.119,v,w,1.5,.325,0xa4a6a0,11);
     box(m,-1.89,v,w,.31,.77,0x989a96,11)
    }
    const footway=435.6,stop=min(footway,U);
    if(u<footway){
     shell(u,stop,[[9.49,.024],[12.6,.024],[12.6,-.273],[9.49,-.273]],0x869192);
     for(let v of [9.82,12.24])box((u+stop)*.5,-.38,v,stop-u,.293,.156,0x667976);
     const braces=[[8.68,-.42],[12.38,-.24],[8.68,-1.57]];
     shell(m-.134,m+.134,braces,0x83928f,-1);
     for(let d of [-.134,.134])g.face(braces.map(([v,y])=>at(m+d,y,v)),0x778887);
    }
    if(U>footway)shell(max(u,footway),U,[[9.48,.024],[12.6,.024],[12.6,-.34],[9.48,-.67]],rc);
    box(m,-.1,0,w,.297,2.18,0x727974)
   }
   for(const s of [-1,1]){
    // Match the transverse interpolation break at each lane divider. A
    // single 8 m strip could otherwise hide paint on the lower carriageway.
    for(let [centre,span] of [[(lanes+mid)*.5,lanes-mid],[(lanes+edge)*.5,edge-lanes]])
     g.line(...point(apron,s*centre),...point(end,s*centre),span,.082,0x676e76,17);
    for(let side of [mid+.407,edge-.415])F.line(u,s*side,U,s*side,.153,.107,ivory);
    const kerb=main?0xd4d6d3:0xbbbdb8;
    box(m,.11,s*(edge+half)*.5,w,.176,half-edge,main?0x9e9d98:0xacaba9,11);
    box(m,.245,s*(edge+.114),w,.265,.269,kerb,11);
    box(m,.269,s*outer,w,.215,.36,rc,11);
    box(m,.225,s*(mid-.17),w,.318,.34,kerb,11);
    for(let k of [.465,.72])box(m,k,s*(mid-.137),w,.127,.106,inox);
    if(main){
     box(m,.577,s*(edge+.17),w,.061,.084,0x35363b);
     box(m,.953,s*(edge+.17),w,.127,.128,0x60636b);
     box(m,.997,s*(edge+.17),w,.052,.132,0x9b9693)
    }else for(let h of [.55,.82,1.088])box(m,h,s*(edge+.17),w,.093,.113,inox);
    if(main){
     box(m,.478,s*outer,w,.074,.089,0x555456);
     box(m,1.327,s*outer,w,.15,.145,0x644f49);
     // Wash marks on the exposed fascia, seeded by segment rather than runtime RNG.
     for(let k=0;k<9;k++){
      const f=(k*29+j*7)%41/41,t=u+w*f,l=.23+.347*((13*j+k*37)%53/53);
      const d=half+.006,dx=.029+.089*((j*17+3*k)%19/19);
      g.face([at(t,.015,s*d),at(t+dx,.015,s*d),at(t+dx*.71,.015-l,s*d),at(t+dx*.29,.015-l,s*d)],k%3?0xb2afa6:0x8a8982)
     }
    }else for(let h of [.51,.865,1.294])box(m,h,s*outer,w,h>1?.114:.069,.115,0x829794);
    box(m,-.252,s*(half+.005),w,.063,.03,carbon)
   }
  }
  for(const s of [-1,1]){
   for(let j=0;j<L;j+=10)F.line(j,lanes*s,min(L,j+5),lanes*s,.146,.108,0xf1eee6);
   for(let u=.46;u<L;u+=2.5){
    if(round((u-.46)/2.5)%20===0)yield;
    box(u,.523,s*(mid-.183),.1,.594,.119,zinc);
    box(u,main?.648:.705,s*(edge+.182),.113,main?.742:.855,.119,main?0x4f4f51:zinc);
    box(u,.814,s*outer,.127,1.03,.149,main?0x414247:0x7a918c);
    if(round((u-.46)/2.5)%4===0){
     box(u,.98,s*(mid-.193),.11,.4,.13,carbon);
     box(u,1.126,s*(mid-.193),.129,.108,.139,s<0?0xf7c048:ivory)
    }
   }
   let n=main?13:16;
   for(let j=0;j<n;j++)lamp((j+.5)*L/n,s,main?edge+.69:0);
   {
    // Powder-coated vertical infill below the tubular guard, seen on R38.
    // A folded strip keeps its depth in oblique views with four triangles.
    const pitch=main?.159:.3125;
    for(let j=.22;j<L;j+=pitch){
     if(round((j-.22)/pitch)%130===0)yield;
     const v=s*outer;
     for(let d of [-1,1])g.face([at(j,.53,v-.018*s),at(j,1.26,v-.018*s),at(j+d*(main?.017:.029),1.26,v+.018*s),at(j+d*(main?.017:.029),.53,v+.018*s)],main?0x474646:0x70817e)
    }
   }
   if(main){
    if(s<0)plate(-3.28,s,edge+.71,null,true);
    else{
     plate(L+4.7,s,edge+.77,'route',true);
     plate(-6.34,s,edge+.71,'junction')
    }
    endStone(s,true);endStone(s,false);
    for(let u of [8.85,125,250.5,376,L-8.85])markerLamp(u,s)
   }else{
    plate(s<0?18:L-18,s,edge+1.695,null,true);
    if(s>0)plate(259.4,s,edge+.574,'lane')
   }
   if(!main)for(let t of [1.35,L-1.35]){
    box(t,.727,s*outer,1.1,1.407,.49,0x94938a,11);
    box(t,1.427,s*outer,1.19,.118,.556,carbon)
   }
  }
  for(let k of [.64,L-.64]){
   const depth=grade(k,0)-ground(...point(k,0))+2.5;
   box(k,-depth*.5-.13,0,1.31,depth,width-.7,cast,11);
   for(let d of [-.12,0,.12])F.line(k+d,-edge,k+d,edge,.076,.117,d===0?0x383d3e:0x777c7b)
  }
  // Use a horizontal datum for the tower and tension members, independent of
  // deck camber. Twin 200 mm sheaths at every anchorage in one central plane.
  function* pylon(u){
   const y0=grade(u,0);
   const under=max(8,y0-ground(...point(u,0))+2);
   g.offset=()=>y0;
   box(u,-under+.57,0,10.1,1.64,22.2,0x878986,11);
   box(u,-(under+4.25)/2,0,4.54,under-4.25,17.23,0xb8b9b5,11);
   box(u,-4.92,0,5.75,.865,19.78,0x9ea19c,11);
   const corners=(w,d,t)=>[[w-t,d],[w,d-t],[w,-d+t],[w-t,-d],[-w+t,-d],[-w,-d+t],[-w,d-t],[-w+t,d]];
   const foot=corners(1.94,2.25,.36),crown=corners(1.68,2.4,.349);
   for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const pt=(C,k,h)=>at(u+C[k][0],h,C[k][1]);
    g.face([pt(foot,i,.11),pt(foot,j,.11),pt(crown,j,67.71),pt(crown,i,67.71)],i%2?0xeae9e5:0xd1d1ce,-1)
   }
   const cap=corners(1.32,2.036,.29);
   for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const pt=(C,k,h)=>at(u+C[k][0],h,C[k][1]);
    g.face([pt(crown,i,67.71),pt(crown,j,67.71),pt(cap,j,68),pt(cap,i,68)],0xf0f1ec)
   }
   box(u,67.94,0,2.62,.128,4.012,0xe8e8e5);
   box(u,68.041,0,2.57,.08,3.86,0x849095);
   box(u,.81,0,4.219,1.4,4.68,0xb3b6b3,11);
   g.pole(...point(u,0),68,1.15,.044,zinc);
   box(u,68.283,0,.561,.385,.71,inox);
   for(let s of [-1,1]){
    box(u+s*1.24,68.13,0,.34,.247,.382,carbon);
    box(u+s*1.24,68.35,0,.19,.203,.197,0xb23927)
   }
   // Lines and bands use the same inclined frame as the stay. Each ring
   // closes at the same section so there are no floating anchor cylinders.
   function stay(U,h,v,level){
    const target=grade(U,v)+.591-y0;
    const P=u+Math.sign(U-u)*1.48,X=U-P,Y=target-h,length=hypot(X,Y);
    function tube(a,b,r,R,tint,lit=tint){
     function vertex(f,i,size){
      const t=i*pi/3,A=cos(t)*size/length;
      return at(P+X*f-Y*A,h+Y*f+X*A,v+sin(t)*size)
     }
     for(let i=0;i<6;i++)g.face([vertex(a,i,r),vertex(a,i+1,r),vertex(b,i+1,R),vertex(b,i,R)],(X<0?i===2||i===3:i===0||i===5)?lit:tint)
    }
    // Four top pairs catch the sky. The remaining pairs have dark sheaths.
    tube(0,1,.1,.1,level>=12?0x858e98:0x252b36,level>=12?0xd8dfe6:0x5c6976);
    const edge=1.94-(1.94-1.68)*(h-.11)/67.6;
    box(u+Math.sign(X)*edge,h-.33,v,.118,.724,.384,0x383e47);
    tube(0,1.48/length,.213,.138,0x444d5c,0x808d96);
    tube(1-2.06/length,1,.157,.236,0x8795a3,0xc6cdd1);
    tube(1-2.191/length,1-2.051/length,.179,.179,carbon);
    const s=Math.sign(U-P);
    box(U,.5+target,v,1.03,1.085,.527,0x919b9e);
    box(U+s*.32,1.055+target,v,.255,.105,.541,0x616a6d);
   }
   for(let side of [-1,1])for(let j=0;j<16;j++){
    if(j%4===0)yield;
    const U=u+side*(14.1+j*7);
    for(let v of [-.471,.471])stay(U,11.91+3.48*j,v,j);
    box(U,.411+grade(U,0)-y0,0,1.89,.516,2.39,0xaeb4b2,11);
    box(U,.7+grade(U,0)-y0,0,1.493,.087,1.96,carbon)
   }
   g.offset=(x,z)=>grade(...b.local15(x,z))
  }
  if(main){
   yield* pylon(125);yield* pylon(376)
  }else{
   // 12 + 4 spans. Retain published span ratios; gaps and bearings interpolated.
   for(let k=1;k<16;k++){
    if(k%4===0)yield;
    const u=L*(min(k,12)*39.10+max(0,k-12)*36.25)/(12*39.10+4*36.25);
    for(let side of [-1,1]){
     const v=side*5.32,depth=max(3,grade(u,v)-ground(...point(u,v))+1.94);
     box(u,-depth+.28,v,3.13,.78,10.31,0x878781,11);
     box(u,-(depth+2.33)/2,v,1.87,depth-2.33,7.36,cast,11);
     box(u,-2.488,v,2.61,.667,side<0?10.93:9.21,0xb8b9b1,11);
     for(let m of [-3.3,-1.65,0,1.65,3.3])box(u,-2.078,v+m,1.06,.34,.784,carbon);
     if(side===1||k%4===0)F.line(u,side*mid,u,side*edge,.091,.114,0x434a4d)
    }
   }
  }
  g.offset=save;yield
 }
 function view(b,title,en,u,v,U,yawHeight,air){
  return [title,en,air,[...eye(b,u,v,1.71),...eye(b,U,v,yawHeight)]]
 }
 function eye(b,u,v,y){let [x,z]=b.point(u,v);return [+x.toFixed(4),y,+z.toFixed(4)]}
 function tours(){
  return [
   view(tok,'十勝大橋・帯広側','TOKACHI · NORTHBOUND',-18.28,-8.64,137,12.14,[-130,145,-1652,174,26,-1900]),
   view(tok,'十勝大橋・音更側','TOKACHI · SOUTHBOUND',526.4,8.59,355,12.6,[388,107,-2205,171,16,-1911]),
   ['十勝大橋・主塔','TOKACHI · PYLON',[28,115,-1815,134,57,-1782],[...eye(tok,84,-5,1.65),...eye(tok,126,-.3,17.55)]],
   view(sat,'札内橋・幕別方面','SATSUNAI · EASTBOUND',1.64,-7.02,126,3.85,[2385,143,-416,2571,3,-554]),
   view(sat,'札内橋・帯広方面','SATSUNAI · WESTBOUND',sat.length-3.1,7.02,495,4.04,[2740,158,-770,2654,4,-493])
  ]
 }
 return {ids,tok,sat,tours,elevation}
})();
window.bridgeStops15=bridges15.tours;
