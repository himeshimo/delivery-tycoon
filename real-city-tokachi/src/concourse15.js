// Obihiro concourse and elevated platform fit-out. See station/INTERIOR15.md.
// u points towards Satsunai and v towards the south plaza. Heights above grade.
function interiorStops15(){
 const S=local(null,149.01,188.42,.553889);
 const pose=(u,h,v,x,y,z)=>{const [a,b]=S.point(u,v),[c,d]=S.point(x,z);return [a,h,b,c,y,d]};
 return [
  ['帯広駅 東通り南北自由通路','EAST CONCOURSE',pose(78,4.46,9.57,72,1.3,21),pose(75.67,1.85,3.72,72.94,2.27,21)],
  ['帯広駅 東西自由通路・改札','TICKET HALL',pose(50.3,3.66,17.54,36,1.23,17.25),pose(...East16.camera)],
  ['帯広駅 北改札・1・2番線','NORTH GATES',pose(31.7,4.04,19.7,37.1,1.23,11.9),pose(35.5,1.81,19.74,37.6,2.05,12.13)],
  ['帯広駅 改札内・昇降設備','ESCALATORS',pose(35.36,4.62,6.07,42,.7,10.1),pose(36.81,1.75,8.16,45.93,2.59,10.38)],
  ['帯広駅 高架ホーム・3・4番線','PLATFORMS',pose(88,12.74,21.77,66.23,9.95,24.6),pose(81.69,11.03,22.2,65.7,11.79,24.24)]
 ]
}
// Preserve the mapped perimeter. Cut the two openings through both platforms.
function stationDeck15(g,S,p,v){
 const c=Math.cos(.553889),s=Math.sin(.553889);
 const u=([x,z])=>c*(x-149.01)+s*(z-188.42);
 function clip(points,t,side){
  const edge=[];
  points.forEach((a,j)=>{
   const b=points[(j+1)%points.length],fa=side*(u(a)-t),fb=side*(u(b)-t);
   if(fa>=0)edge.push(a);
   if((fa<0)!==(fb<0))edge.push(a.map((x,i)=>x+(b[i]-x)*fa/(fa-fb)))
  });
  return edge
 }
 const deck=[];
 const floor=q=>{deck.push(q);g.poly(q,9.4,0xaaa69e)};
 for(const [i,j] of [[-80,15.9],[29.96,44.34],[59.97,161]]){
  floor(clip(clip(p,i,1),j,-1))
 }
 // Straight portions of the mapped sides bordering the openings.
 const low=v<17?.001524:.00336*-1,high=v<17?-.00342:.000289;
 const lower=x=>v<17?6.531+low*x:20.772+low*x,upper=x=>v<17?13.513+high*x:28.394+high*x;
 for(const [a,b,d] of [[15.9,29.96,1.34],[44.34,59.97,1.57]]){
  for(const side of [-1,1]){
   const far=side<0?lower:upper,h=v+side*d;
   floor([S.point(a,h),S.point(b,h),S.point(b,far(b)+side*.014),S.point(a,far(a)+side*.014)]);
   S.box((a+b)/2,8.68,h+side*.04,b-a,1.419,.08,0x9c9a93,11)
  }
 }
 StationWalk18R.deck(v,p,deck);
}
// Station-only bounce and strip-light pool. No global lights or extra render pass.
(function(){
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'-hall15';
 mat.onBeforeCompile=function(shader,renderer){
  prev.call(this,shader,renderer);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(geo12.x>118.&&geo12.x<235.&&geo12.z>179.&&geo12.z<267.){
      vec2 b15=mat2(.850486,-.525998,.525998,.850486)*(geo12.xz-vec2(149.01,188.42));
      if(b15.x> -8.14&&b15.x<82.54&&b15.y>2.08&&b15.y<32.42&&agl12<5.48){
        float ring15=min(abs(b15.x),abs(b15.x-74.4));
        vec2 l15=ring15<8.1?vec2(abs(ring15-3.22),mod(b15.y+1.8,4.6)-2.3):vec2(mod(b15.x+2.2,4.4)-2.2,abs(abs(b15.y-17.25)-1.85));
        float local15=exp(-.37*dot(l15,l15));
        outgoingLight=outgoingLight*.78+diffuseColor.rgb*vec3(.61,.54,.46)*(.69+.63*local15);
        float wall15=ring15<8.1?abs(ring15-6.23):abs(abs(b15.y-17.25)-4.21);
        float ambient15=smoothstep(.1,1.17,wall15+max(0.,agl12-.2));
        outgoingLight*=.67+.33*ambient15;
        if(agl12<.29&&abs(geomNormal.y)>.88){
          float spec15=exp(-2.8*dot(l15,l15));
          outgoingLight+=vec3(.115,.096,.077)*spec15;
          if(ring15>8.2&&abs(b15.x-37.2)<4.37){
            vec2 q=vec2(abs(b15.x-37.2),abs(b15.y-17.25)-4.1);
            float depth=length(vec2(max(0.,q.x-3.31),q.y))*.83;
            outgoingLight*=.59+.41*smoothstep(.1,1.2,depth);
          }
        }
        // The paid hall is part of the same ceiling and pavement as the aisle.
        vec2 pos=b15-vec2(37.2,17.25);
        vec2 extent=abs(pos);
        bool paid=extent.y>4.2 && extent.y<11.47 && extent.x<23.8;
        if((b15.x>8.15 && b15.x<66.25 && extent.y<4.21)||paid) {
          vec2 lamps=vec2(mod(pos.x+1.2,2.4)-1.2,mod(extent.y+.6,2.4)-1.2);
          float fall=exp(-1.2*dot(lamps,lamps));
          float indirect=.13+.7*exp(-.135*pos.x*pos.x);
          outgoingLight*=vec3(.89,1.,1.15);
          outgoingLight+=diffuseColor.rgb*vec3(.126,.15,.193)*(.8+indirect+fall*.33);
          if(abs(agl12-.183)<.0035&&abs(geomNormal.y)>.89){
            // Two rows of inset mosaics either side of the guidance strip.
            // Each square has four corner stones and a smaller centre stone.
            vec2 field=vec2(pos.x,extent.y)-vec2(0.,.2);
            vec2 grid=field*10.;
            vec2 cell=floor(grid);
            vec2 zone=abs(mod(cell,26.)-12.5);
            float border=max(zone.x,zone.y);
            vec2 corner=abs(zone-6.);
            bool inset=extent.y>.2&&extent.y<2.8&&extent.x<26.&&abs(pos.x)>.21;
            if(paid){
              field=vec2(extent.y-5.45,abs(pos.x)-.2);
              grid=field*10.;
              cell=floor(grid);
              zone=abs(mod(cell,26.)-12.5);
              corner=abs(zone-6.);
              border=max(zone.x,zone.y);
              inset=field.x>=0.&&field.x<5.2&&field.y>0.&&field.y<5.2;
            }
            bool stone=inset&&(border<2.||max(corner.x,corner.y)<3.);
            float chip=hash12(cell);
            vec3 tile;
            if(!inset){
              grid=field/.52;
              tile=vec3(.59,.55,.51)*(.91+.15*hash12(floor(grid)));
            }else if(stone){
              vec2 block=mod(grid,26.)-13.;
              grid=border<2.?block/4.+.5:(abs(block)-3.)/6.;
              tile=vec3(.27,.295,.326)*(.94+.08*hash12(floor(grid)));
            }else if(border>11.){
              tile=vec3(.42,.411,.40);
            }else{
              float pattern=mod(cell.x+cell.y+floor(cell.x/3.)+floor(cell.y/3.),2.);
              tile=mix(vec3(.668,.63,.582),vec3(.935,.942,.944),pattern)*(.91+.16*chip);
            }
            vec2 dist=abs(fract(grid)-.5);
            vec2 aa=max(fwidth(grid),vec2(.0001));
            vec2 grout=smoothstep(vec2(.5-((inset&&!stone)?.014:.004))-aa*.54,vec2(.5)+aa*.52,dist);
            float seam=max(grout.x,grout.y)*(1.-smoothstep(.26,1.,max(aa.x,aa.y)));
            outgoingLight=outgoingLight*vec3(.09,.113,.145)+tile*(.505+.055*fall);
            outgoingLight*=1.-.34*seam;
            outgoingLight*=.973+.054*hash12(floor(b15*386.));
            float edge=length(vec2(max(abs(pos.x-5.)-2.2,0.),max(3.33-extent.y,0.)));
            outgoingLight*=.59+.41*smoothstep(0.,.58,edge);
            float nearGate=length(vec2(max(extent.x-3.6,0.),max(abs(extent.y-4.88)-.73,0.)));
            outgoingLight*=.54+.46*smoothstep(.01,.76,nearGate);
            float ax=pos.y<0.?pos.x:-pos.x;
            float machine=min(min(abs(ax+1.51),abs(ax+.55)),min(abs(ax-.55),min(abs(ax-1.52),abs(ax-2.41))));
            float foot=length(max(vec2(machine-.144,abs(extent.y-4.94)-.849),0.));
            outgoingLight*=.42+.58*smoothstep(.03,.31,foot);
            outgoingLight+=vec3(.078,.079,.077)*exp(-1.22*abs(extent.y-2.87));
            outgoingLight*=.77+.23*smoothstep(.0,.44,abs(extent.y-11.47));
            outgoingLight+=vec3(.085,.09,.102)*exp(-1.65*dot(lamps,lamps));
          }
          if(agl12>3.78&&diffuseColor.r>.93&&diffuseColor.g>.86)
            outgoingLight+=vec3(.38,.47,.58);
        }
        if(b15.x>8.15&&b15.x<30.&&abs(b15.y-17.25)<4.24){
          outgoingLight+=vec3(.39,.402,.43)*smoothstep(30.,48.,48.-b15.x);
        }
        if(b15.x>30.&&b15.x<44.3&&extent.y<11.46){
          float ceiling=4.18;
          if(extent.y>8.9)outgoingLight+=diffuseColor.rgb*.28*exp(-1.45*abs(4.1-agl12));
          float coving=1.-smoothstep(.01,.34,abs(agl12-ceiling));
          if(agl12<3.8)outgoingLight*=1.-.18*coving;
          if(agl12>3.78&&abs(geomNormal.y)>.8){
            vec2 p=(b15-vec2(38.74,17.25))*vec2(.81967,1.);
            float glow=exp(-4.*abs(length(p)-2.34));
            outgoingLight+=vec3(.318,.31,.293)*glow;
          }
        }
        if(agl12>3.4&&diffuseColor.r>.91&&diffuseColor.g>.72)
          outgoingLight+=vec3(.68,.64,.56);
      }
    }
    #include <opaque_fragment>
  `)
 }
})();
// Graphic fragments adapted from app/concourse.js. Text is specific to Obihiro.
function stationInk15(g,key){
 if(typeof key!=='string'||!key.startsWith('@obi15'))return false;
 const NAVY='#1c303e',pale='#faf7ec',mint='#208963',amber='#f3b63a';
 const arrow = (g, x, y, size, left) => {
  g.save(); g.translate(x, y); if (left) g.scale(-1, 1);
  Object.assign(g, { strokeStyle: "#fff", lineWidth: size * 0.15, lineJoin: "miter", lineCap: "butt" });
  g.beginPath(); g.moveTo(-size / 2, 0); g.lineTo(size * 0.42, 0); g.moveTo(size * 0.05, -size * 0.4); g.lineTo(size * 0.45, 0); g.lineTo(size * 0.05, size * 0.4); g.stroke();
  g.restore();
};
/** 白い枠の中の、電車やバスの正面の絵。 */
const icon = (g, x, y, s, bus) => {
  Object.assign(g, { strokeStyle: "#fff", fillStyle: "#fff", lineWidth: s * 0.035 });
  g.strokeRect(x, y, s, s);
  const at = (...v) => v.map((k, i) => (i % 2 ? y : x) * (i < 2) + k * s);
  g.beginPath();
  if (bus) { // 横から見たバス
    g.roundRect(...at(0.12, 0.3, 0.76, 0.38), s * 0.05); g.fill();
    g.fillStyle = NAVY; for (let i = 0; i < 4; i++) g.fillRect(...at(0.18 + i * 0.17, 0.36, 0.13, 0.13));
    for (const c of [0.3, 0.7]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x + c * s, y + 0.69 * s, s * 0.085, 0, 7); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(x + c * s, y + 0.69 * s, s * 0.04, 0, 7); g.fill(); }
  } else {
    g.roundRect(...at(0.27, 0.14, 0.46, 0.56), s * 0.09); g.fill();
    g.fillStyle = NAVY; g.fillRect(...at(0.33, 0.25, 0.34, 0.2)); for (const c of [0.37, 0.63]) { g.beginPath(); g.arc(x + c * s, y + 0.57 * s, s * 0.04, 0, 7); g.fill(); }
    g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(...at(0.36, 0.72)); g.lineTo(x + 0.25 * s, y + 0.87 * s); g.moveTo(...at(0.64, 0.72)); g.lineTo(x + 0.75 * s, y + 0.87 * s); g.stroke();
  }
};

 function text(value,x,y,size,color=pale,width=408){
  g.fillStyle=color;g.font='bold '+size+'px "Yu Gothic",Meiryo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(value,x,y,width)
 }
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const k=key.slice(6),north=k==='N';
 rect(0,0,512,128,NAVY);
// Figures and type are drawn in the shared sign atlas. No photo pixels.
 const motif=(base)=>{
  rect(0,0,512,128,'#fafaf9');rect(0,0,512,18,base);
  g.save();g.translate(250,10);g.scale(5.7,1);
  text(k==='map'?'構内のご案内':k==='leaflet'?'列車のご案内':'帯広駅  ご案内',0,0,11,'#fff',78);g.restore();
  for(let row=0;row<12;row++){
   rect(24,23+row*8,465,5,row%2?'#d9e5e5':'#e8ebee');
   for(let i=0;i<10;i++)rect(29+46*i,24+row*8,19+(row*3+i*57)%21,1.68,i===0?base:'#78858c')
  }
 };
 const dir=(x,y,angle,size,color)=>{
  g.save();g.translate(x,y);g.rotate(angle);
  g.lineWidth=size*.146;g.strokeStyle=color;g.lineCap='square';g.lineJoin='miter';
  g.beginPath();g.moveTo(0,size*.49);g.lineTo(0,-size*.46);
  g.moveTo(-size*.39,-size*.083);g.lineTo(0,-size*.47);g.lineTo(size*.39,-size*.083);g.stroke();g.restore()
 };
 if(k==='p12L'||k==='p12R'||k==='p34L'||k==='p34R'){
  const left=k.endsWith('L'),x=left?184:102;
  rect(0,0,512,128,'#151d32');
  dir(left?65:446,62,left?-.785:.785,66,'#fff');
  text('のりば',x,43,36,'white',132);text('Tracks',x,85,23,'white',129);

  text(k.startsWith('p12')?'1·2':'3·4',left?371:284,68,98,'#fff',182);
 }else if(k==='serviceN'||k==='serviceS'){
  rect(0,0,512,128,'#424d64');
  const north=k==='serviceN';
  for(const i of [0,1]){
   let x=256*i;
   if(!i&&north){
    rect(x+3,28,55,72,'#14934b');dir(x+30,64,0,33,'white')
   }else{
    g.fillStyle='white';g.beginPath();g.ellipse(x+31,65,24,38,0,0,7);g.fill();
    text(i===1&&!north?'¥':'?',x+31,68,56,'#344054',43)
   }
   const name=i===0&&north?'北改札口':i===1&&!north?'精算所':'案内所';
   text(name,x+147,53,38,'white',154);
   text(name==='案内所'?'Question & Answer':north?'North Gates':'Fare Adjustment',x+147,92,20,'white',183)
  }
 }else if(k==='office'){
  const glass=g.createLinearGradient(0,0,0,128);
  glass.addColorStop(0,'#878c90');glass.addColorStop(.31,'#dce6e7');glass.addColorStop(1,'#94a6af');
  rect(0,0,512,128,glass);
  for(let i=0;i<4;i++){
   const a=i*128;
   rect(a+7,13,106,4,'#f7fffd');rect(a+53,33,69,51,'#a3b2b9');
   for(let j=0;j<8;j++)rect(a+j*6,40,5,35,j%2?'#92a597':'#e9eadf');
   rect(a,70,84,4,'#83908e');
   rect(a+77,81,7,28,'#464955');rect(a+54,62,53,32,'#4c5156');
   rect(a+11,68,35,47,'#eee');
   for(let j=0;j<7;j++)rect(a+15,80+j*4,24,1,'#616b69');
   rect(a+15,70,25,6,i%2?'#b4494c':'#549874');
   g.fillStyle='#ffffff36';g.beginPath();g.moveTo(a,122);g.lineTo(a+66,0);g.lineTo(a+117,0);g.lineTo(a+65,124);g.fill()
  }
 }else if(k==='travel'){
  rect(0,0,512,128,'#80bad6');
  g.fillStyle='#ebeeeb';g.beginPath();g.moveTo(0,68);
  for(let i=0;i<9;i++)g.lineTo(i*66,41+(i*73)%22);g.lineTo(512,84);g.lineTo(0,84);g.fill();
  for(let i=0;i<7;i++)rect(0,73+i*8,512,9,['#82a152','#829d4a','#c0b646','#beb357','#397554','#356046','#2e5353'][i]);
  for(let i=0;i<39;i++){
   const x=11+i*12,y=58+(i*87)%14;
   rect(x,y,4,81-y,'#455156');rect(x-3,y,11,14,'#365952');rect(x,y-3,5,4,'#467463')
  }
  rect(0,88,512,3,'#d1c8b2');rect(0,107,512,21,'#1e3940');
  for(let i=0;i<3;i++){
   const x=i*147-35;
   rect(x,77,143,10,'#e9ece7');rect(x,84,143,2,'#497960');
   for(let j=0;j<7;j++)rect(x+8+17*j,78,12,4,'#314a59')
  }
  g.save();g.translate(256,0);g.scale(6.7,1);
  text('十 勝',0,20,16,'white',58);text('TOKACHI',0,116,9,'white',61);g.restore()
 }else if(k==='map'){
  motif('#438355');rect(33,22,445,62,'#c6dab9');
  for(let i=0;i<13;i++){
   rect(45+i*33,26,26,53,'#ebefec');
   rect(45+i*33,29+(i*35)%34,26,8,i%2?'#87ac9a':'#a7b9c2')
  }
  rect(35,55,442,3,'#4277aa')
 }else if(k==='leaflet'){
  motif('#359867')
 }else if(k==='exitW'||k==='exitE'){
  rect(0,0,512,128,'#ffdf3b');dir(34,62,0,59,'#231f18');dir(477,62,0,59,'#231f18');
  for(const [x,w,s,e] of [[115,86,k==='exitW'?'西通り':'東通り',k==='exitW'?'West Walkway':'East Walkway'],
      [221,84,'待合所','Waiting Room'],[326,96,'駅前交番','Police Box'],[416,52,'TAXI','タクシー']]){
   text(s,x,50,35,'#231f18',w);text(e,x,88,20,'#282520',w)
  }
 }else if(k==='teal'){
  rect(0,0,512,128,'#258979');rect(0,95,512,33,'#49a598')
 }else if(k==='rental'){
  rect(0,0,512,128,'#168572');text('駅レンタカー',260,52,58,'#fff',432);text('JR Rent-A-Car',260,97,23);
 }else if(k==='N'||k==='S'){
  icon(g,24,21,85,north);rect(121,15,2,98,pale);
  text(north?'北 口':'南 口',223,49,55,amber);text(north?'North Exit':'South Exit',223,96,26);
  text(north?'バス・タクシー':'タクシー',403,54,34,pale,179);text(north?'Bus / Taxi':'Taxi',403,93,24);
 }else if(k==='L'||k==='R'){
  arrow(g,k==='L'?52:460,64,67,k==='L');icon(g,k==='L'?108:309,22,83,false);
  text('の り ば',k==='L'?342:154,47,51);text('Tickets & Trains',k==='L'?342:154,96,29)
 }else if(k==='stairs12'||k==='stairs34'||k==='return'){
  const back=k==='return',n=k==='stairs12',fg=back?'#21272e':'#fcfcf9',bg=back?'#f9cf44':'#263549';
  rect(0,0,512,128,bg);
  // Screen-printed stair symbol, with a yellow/black exit version on the return.
  rect(13,12,102,102,fg);rect(17,16,94,94,bg);
  g.save();g.strokeStyle=fg;g.lineWidth=6;g.lineCap='square';
  g.beginPath();g.moveTo(28,97);for(let i=0;i<4;i++){g.lineTo(45+i*18,97-i*15);g.lineTo(45+i*18,82-i*15)}
  g.stroke();g.restore();dir(51,45,back?3.927:.785,33,fg);
  if(back){
   text('改 札 口',251,46,52,fg,224);text('Ticket gates',249,91,27,fg,203);
   rect(376,18,1,91,'#88773d');dir(443,63,Math.PI,58,fg);
  }else{
   text('のりば',200,53,35,fg,128);text('Tracks',196,91,23,fg,125);
   text(n?'1・2':'3・4',387,61,82,fg,211);
   rect(0,121,512,7,'#88b75e');
  }
  for(const y of [8,118])for(const x of [9,501]){rect(x,y,5,5,'#777e88');rect(x,y,4,2,'#dededf')}
 }else if(k==='climb'||k==='noEntry'){
  rect(0,0,512,128,'#202423');rect(0,114,512,14,'#a7cc46');
  if(k==='climb')dir(61,57,0,58,pale);
  else{
   g.fillStyle='#b43d32';g.beginPath();g.arc(61,58,43,0,7);g.fill();
   rect(30,49,62,18,'#fff')
  }
  text(k==='climb'?'昇り専用':'進入禁止',308,42,54,pale,329);
  text(k==='climb'?'Up only':'No entry',309,88,24,pale,313)
 }else if(k==='seatN'||k==='seatS'){
  rect(0,0,512,128,'#f2f3ef');rect(0,0,512,9,'#519059');
  text(k==='seatN'?'池田・釧路方面':'新得・札幌方面',256,36,44,NAVY,448);
  rect(20,67,230,50,'#347255');rect(261,67,230,50,'#366284');
  text('指定席',135,92,34,pale,180);text('自由席',378,92,34,pale,180)
 }else if(k==='K31'||k==='K31b'){
  rect(0,0,512,128,pale);rect(0,72,512,30,mint);rect(8,7,60,59,'#0c467c');
  text('K31',38,39,30,pale,56);text('お び ひ ろ',248,32,45,NAVY);text('Obihiro',247,59,19,NAVY);
  text('帯 広',246,88,22);text(k==='K31'?'← 柏林台':'← 札 内',71,115,21,NAVY);text(k==='K31'?'札 内 →':'柏林台 →',450,115,21,NAVY)
 }else return false;
 return true
}
function concourse15(g,S){
 const V=17.25,Q=37.2,axis=.553889;
 const cream=0xeae6d8,light=0xfff5db,metal=0xabb2b2,shell=0x59626a,slate=0x31373a,wall=0xccc6b8,
  green=0x22865b,coal=0x191d21,blue=0x466d79,paver=0xc6b8a4,yellow=0xf1bd31,red=0xb42a21;
 const box=S.box,sign=S.sign,at=(x,y,z)=>{const [X,Z]=S.point(x,z);return [X,y,Z]};
 function prism(a,b,c,d,bottom,top,tint,tex=-1){
  box((a+b)*.5,(bottom+top)*.5,(c+d)*.5,b-a,top-bottom,d-c,tint,tex)
 }
 function guide(x,y,z,w,h,txt,angle=0){
  const F=local(g,...S.point(x,z),axis+angle);
  F.box(0,y,0,w+.11,h+.112,.165,slate);
  for(const i of [-1,1]){
   F.box(i*w*.355,(y+h*.5+5.23)*.5,0,.045,5.23-y-h*.5,.046,metal);
   const verso={'@obi15N':'@obi15S','@obi15S':'@obi15N','@obi15R':'@obi15L','@obi15L':'@obi15R'};
   F.sign(0,y,i*.089,w,h,i>0?txt:verso[txt]||txt,slate,cream,i<0)
  }
 }
 // The retail volumes stop short of both transverse halls. The longitudinal
 // concourse is open, including passages between the opposed ticket gates.
 for(const [a,b] of [[-51,15.9],[29.96,44.34],[59.97,165.1]])prism(a,b,-.22,34.72,7.45,8.07,wall);
 for(const [a,b,d] of [[15.9,29.96,1.34],[44.34,59.97,1.57]]){
  prism(a,b,-.22,10.1-d,7.45,8.07,wall);prism(a,b,10.1+d,24.3-d,7.45,8.07,wall);
  prism(a,b,24.3+d,34.72,7.45,8.07,wall)
 }
 for(const s of [-1,1]){
  const p=(a,b,c,d,t=wall)=>prism(a,b,V+s*(c+d)/2-(d-c)/2,V+s*(c+d)/2+(d-c)/2,0,7.58,t,10);
  p(8.15,66.25,11.46,V);p(8.15,13.55,4.26,11.46);p(61.1,66.25,4.26,11.46);
  for(const [a,b] of [[8.15,33.71],[40.71,66.25]]){
   p(a,b,4.26,4.62);
   prism(a,b,V+s*4.2-.073,V+s*4.2+.073,.19,.69,0x6a5e55)
  }
  for(const [a,b] of [[13.59,29.96],[44.34,61.1]]){
   const v=s<0?10.1:24.3;
   for(const j of [-1,1])prism(a,b,v+j*1.85-.12,v+j*1.85+.12,5.12,7.77,wall)
  }
 }
 const floor=(x,z,w,d)=>box(x,.123,z,w,.12,d,paver,x===Q?-1:12);
 floor(Q,V,58.22,22.94);
 prism(8.12,66.28,12.93,21.57,5.19,7.47,0xb4ada4);
 prism(31.42,44.3,5.83,28.66,5.22,7.47,0xbcb7ad);
 function tactile(x,z,w,d){
  const walk=w>60||x===Q;
  box(x,.195,z,w,.022,d,walk?0x7d7975:0x938881);
  for(const j of [-1,0,1])box(x+(d>w?j*.084:0),.209,z+(w>d?j*.084:0),w>d?w:.036,.011,d>w?d:.036,walk?0x565355:0x877d73)
 }
 tactile(Q,V,74.4,.32);
 for(const u of [0,74.4]){
  floor(u,V,16.31,37.46);
  box(u,6.379,V,16.36,2.24,34.5,0xd0cdc4);
  tactile(u,V,.32,35.3);
  for(let j=-8;j<9;j++){
   box(u+j*.94,5.229,V,.032,.032,29.68,metal);
   if(j%4===0)box(u+j*.94,.188,V,.094,.008,30.59,0x7e7162);
  }
  for(let z=3;z<32;z+=4.6){
   box(u,5.17,z,16.23,.14,.19,0xa5a292);
   for(const s of [-1,1]){
    box(u+6.23*s,2.72,z,.695,5.22,.67,0xc7bca8,11);
    box(u+6.23*s,.57,z,.75,.74,.74,0x6a5b55);
    box(u+6.23*s,4.94,z,.94,.49,.89,metal);
    box(u+3.22*s,5.036,z,.498,.153,3.55,shell);
    box(u+3.22*s,4.949,z,.427,.026,3.44,light);
    for(let j=-2;j<=2;j++)box(u+3.22*s,4.923,z+j*.671,.432,.031,.03,metal)
   }
  }
  const side=u===0?-1:1,F=local(g,...S.point(u+side*8.06,V),axis+side*Math.PI/2);
  for(let j=-2;j<=2;j++){
   F.box(j*5.58,2.07,.17,5.54,3.79,.32,0x486269,15);
   F.box(j*5.58,3.79,.45,5.55,.88,.46,j%2?0x876849:0x755a48);
   F.box(j*5.58,.55,.44,5.61,.69,.31,0x65534a);
   F.box(j*5.58,3.24,.51,5.46,.054,.239,light);
   for(let i=-2;i<=2;i++)F.box(j*5.58+i*1.09,1.995,.379,.067,2.76,.092,metal);
   for(let i=-3;i<=3;i++){
    F.box(j*5.58+i*.72,1.61,.375,.61,.63,.015,i%3?0xa88d6d:0x99866c);
    F.box(j*5.58+i*.72,1.852,.396,.43,.08,.014,cream)
   }
   if(j%2===0)F.sign(j*5.58,3.836,.707,4.23,.49,'ESTA   エスタ帯広',0x755a48)
  }
  for(let j of [8.2,25.9])guide(u,3.46,j,3.52,.83,'@obi15N');
  guide(u,3.41,14.29,3.21,.78,u===0?'@obi15R':'@obi15L');
  for(let x of [-6.41,6.87]){
   F.box(x,1.126,1.083,1.129,1.886,.771,0x922f27);
   F.box(x,.571,1.489,.861,.205,.041,coal);
   F.box(x+.294,.891,1.557,.217,.293,.149,metal);
   F.sign(x-.154,.892,1.505,.567,.182,'DRINK',red,cream);
   for(let k=0;k<3;k++)F.sign(x,1.223+k*.257,1.474,1.02,.253,'@drinks14-'+k,ivory,coal)
  }
  // Tile threshold, contrasting edge bands and booth windows beside cross-corridor.
  for(const s of [-1,1]){
   const G=local(g,...S.point(u-side*8.046,V+s*8.97),axis-side*Math.PI/2);
   G.box(0,2.18,.14,8.89,4.1,.173,0xc7b296,10);
   G.box(0,1.97,.257,7.54,2.18,.081,blue,15);
   for(let k=-3;k<=3;k++)G.box(k*1.199,1.964,.347,.049,2.27,.162,metal);
   G.box(0,.87,.368,7.92,.11,.39,0x7e6250)
  }
 }
 for(let x=10;x<66;x+=4.4){
  if(x>29&&x<46)continue;
  for(let side of [-1,1]){
   const spot=S.point(x+1.26,V+side*3.168);
   g.pole(...spot,5.066,.124,.24,slate,12);g.disc(...spot,5.056,.189,light,12);
   box(x,4.853,V+side*4.004,4.4,.34,.425,shell);
   box(x,4.737,V+side*3.779,4.393,.052,.045,light)
  }
  box(x,5.075,V,.137,.24,8.45,metal);
  for(const s of [-1,1]){
   if(x>46)continue;
   box(x,4.956,V+s*1.93,3.2,.12,.425,shell);
   box(x,4.88,V+s*1.93,3.092,.047,.337,light);
   if(x<10.1||x>62)box(x,.188,V+s*2.36,4.396,.007,.189,0x725f51);
   box(x,.188,V+s*3.85,4.396,.008,.154,0x887365)
  }
 }
 for(let i=-16;i<=16;i++)box(Q,5.141,V+i*.251,57.9,.05,.021,0x898884);
 for(const j of [-1,1]){
  const n=j<0;
  tactile(Q,V+j*4.54,.32,8.75);
  const v=n?10.1:24.3;
  escalators15(g,S,v);
  const face=local(g,...S.point(Q,V+j*11.446),axis+(j>0?Math.PI:0));
  // White horizontal panel joints, plain staff doors, notices under the
  // separate LED. The north return is inferred from the south entrance.
  face.box(0,2.192,.059,46.88,4.04,.112,0xd7d9d8);
  face.box(0,.32,.121,46.86,.27,.05,0x56585b);
  for(let i=1;i<8;i++)face.box(0,.237+i*.52,.116,46.86,.012,.015,0x979b9c);
  for(let i=-7;i<=7;i++)face.box(i*3.12,2.182,.114,.009,3.96,.011,0xadafb0);
  for(const side of [-1,1]){
   const x=side*2.22;
   face.box(x,1.316,.175,1.306,2.26,.128,0x72797b);
   face.box(x,1.295,.239,1.19,2.156,.016,0xbbbebd);
   face.box(x,1.391,.256,.196,.118,.016,metal);
   face.box(x-side*.465,1.139,.31,.034,.271,.053,0x3a3d3f);
   face.box(x-side*.401,1.16,.356,.156,.035,.034,0x333839);
   face.box(x,.214,.256,1.234,.044,.074,metal)
  }
  face.box(0,1.988,.151,1.679,.502,.059,metal);
  face.sign(0,1.988,.187,1.643,.469,n?'@obi15seatN':'@obi15seatS',cream);
  for(let i=-2;i<=2;i++){
   face.box(i*.419,1.243,.152,.407,.746,.061,i%2?0x91ad57:metal);
   face.sign(i*.419,1.243,.188,.376,.69,i===0?'@obi15travel':i%2?'@obi15map':'@obi15leaflet',cream)
  }
  for(const side of [-1,1]){
   const E=local(g,...S.point(40.32,v+side*.765),axis+pi/2);
   E.box(0,2.837,0,1.382,.393,.134,slate);
   E.sign(0,2.837,.072,1.328,.35,side<0?'@obi15climb':'@obi15noEntry',coal);
   for(const t of [-1,1]){
    E.box(.516*t,3.607,0,.032,1.166,.031,0x747876);
    E.box(.516*t,3.051,0,.087,.055,.083,0x565961);
    E.box(0,2.837+.184*t,.067,1.36,.016,.008,t>0?0xabb0ad:0x373c41);
   }
  }
  // Suspend the stair sign inside the paid hall only. No panels over the gates.
  const stairs=local(g,...S.point(34.1,v),axis-pi/2);
  stairs.box(0,3.381,0,2.02,.521,.123,slate);
  stairs.sign(0,3.381,.066,1.962,.472,n?'@obi15stairs12':'@obi15stairs34',slate);
  for(const t of [-1,1]){
   stairs.box(.725*t,3.912,0,.035,.547,.033,metal);
   stairs.box(.725*t,4.153,0,.132,.056,.112,slate);
  }
  const back=local(g,...S.point(31.355,v),axis+pi/2);
  back.box(0,4.708,0,2.276,.583,.107,shell);
  back.sign(0,4.708,.059,2.217,.526,'@obi15return',0xf9cf44);
  // Bright non-slip warning tiles before the stair edge and before each comb.
  for(const [u,h,w] of [[35.04,.209,2.48],[39.56,.209,2.88],[15.34,9.419,2.48],[60.58,9.419,2.89]]){
   box(u,h,v,.325,.022,w,0xcab455);
   for(let d=-w*.5;d<w*.5;d+=.302){
    box(u,h+.013,v+d,.319,.004,.011,0x917b42);
    for(let i=-2;i<=2;i++)box(u+i*.059,h+.015,v+d+.14,.026,.012,.195,0xe5d174);
   }
  }
  for(let i=0;i<5;i++){
   const x=44.9+3.56*i,at=v+j*1.687;
   box(x,5.62,at,.108,.144,1.327,shell);
   box(x,5.531,at,.094,.046,1.32,light)
  }
  for(const side of [-1,1]){
    for(const u of [31.09,42.91]){
    if(side>0)box(u,11.5,v,.27,4.1,.189,metal);
    if(side>0)box(u,13.49,v,.21,.195,7.37,metal);
    box(u,11.989,v+side*.153,1.77,.741,.092,0x484e56);
    sign(u,11.99,v+side*.212,1.72,.718,n?(side>0?'2　池 田':'1　釧 路'):(side>0?'4　札 幌':'3　新 得'),0x21436a,cream,side<0)
   }
   for(let u of [-26.5,9.5,36.95,73.55,117.5]){
    if(side>0)box(u,11.95,v,3.35,.912,.127,metal);
    if(side>0)for(let t of [-1,1])box(u+t*1.12,12.944,v,.061,1.086,.058,metal);
    sign(u,11.95,v+side*.076,3.313,.866,side<0?'@obi15K31b':'@obi15K31',cream,coal,side<0)
   }
  }
 }
 // The ticket-counter entrance and waiting room are opposite one another.
 for(const j of [-1,1]){
  const G=local(g,...S.point(52,V+j*4.03),axis+(j>0?Math.PI:0));
  G.box(0,1.69,0,16.1,3.1,.33,0x496170,15);
  for(let i=-7;i<=7;i++)G.box(i*1.13,1.72,.197,.055,2.78,.119,metal);
  G.box(0,3.49,.126,16.35,.919,.68,j<0?green:0x63594e);
  G.sign(0,3.49,.479,6.86,.63,j<0?'みどりの窓口    Tickets':'待 合 室    Waiting Room',j<0?green:0x63594e);
  G.box(0,.62,.24,16.12,.886,.37,0x8a735d);
  if(j<0){
   for(let i=0;i<3;i++){
    let x=-3.76+i*1.25;
    G.box(x,1.217,.503,1.205,2.15,.66,0x819091);
    G.box(x,1.611,.851,.976,.683,.125,slate);
    G.box(x,1.602,.931,.703,.53,.043,0xa5d2c7);
    G.box(x,1.161,.981,1.116,.102,.36,shell);
    G.box(x,2.164,.859,1.131,.202,.084,green);
    G.sign(x,2.164,.915,1.083,.178,'きっぷ',green)
   }
  }else for(let x of [-5,3.68])for(let i=-2;i<=2;i++){
   G.box(x+i*.574,.671,.795,.56,.133,.525,0x9e6349);
   G.box(x+i*.574,.991,.527,.56,.68,.108,0x9e6349);
   G.box(x+i*.574,.431,.803,.125,.512,.126,shell)
  }
 }
 for(let x of [56.9])guide(x,3.61,V,2.95,.723,'帯 広 駅    OBIHIRO',Math.PI/2);
 East16.structure(g,S);
}

// The animated pairs themselves belong to Hall16. The surrounds and stairs
// use the static station batch; collision uses this exact same step table.
function escalators15(g,S,v){
 const black=0x191a1b,steel=0xb8bcbf,glass=0x879c9e,y0=.193,y1=9.4;
 const pt=(x,y,z)=>{const [X,Z]=S.point(x,z);return [X,y,Z]};
 const strip=(x,y,X,Y,a,b,col)=>g.face([pt(x,y,a),pt(x,y,b),pt(X,Y,b),pt(X,Y,a)],col);
 const sheet=(x,y,X,Y,z,d,h,col)=>g.face([pt(x,y+d,z),pt(X,Y+d,z),pt(X,Y+h,z),pt(x,y+h,z)],col);
 function rail(x,y,X,Y,z,h){
  sheet(x,y,X,Y,z,h,h+.061,0x33383a);
  strip(x,y+h+.061,X,Y+h+.061,z-.041,z+.041,0x666764);
  const inside=Math.sign(v-z);
  sheet(x,y,X,Y,z+inside*.034,h-.029,h+.009,0xadb5bc);
  sheet(x,y,X,Y,z+inside*.026,h-.049,h-.031,0xf8e9c0)
 }
 for(const s of [-1,1]){
  const z=v+s*1.62;
  for(const [l,r] of [[15.9,29.96],[44.34,59.97]]){
   const at=z+(l===15.9?-s*.218:0);
   S.box((l+r)*.5,6.332,at,r-l,2.36,.131,0xc3c5c4,10);
   S.box((l+r)*.5,9.89,at,r-l,.917,.061,glass);
   S.box((l+r)*.5,10.37,at,r-l,.073,.104,steel);
   for(let i=l;i<r;i+=2)S.box(i,9.887,at,.063,1.05,.072,steel);
   const x=l===15.9?r:l;
   S.box(x,9.89,v,.201,.918,2*Math.abs(at-v),steel);
   S.box(x,10.37,v,.209,.073,2*Math.abs(at-v),black)
  }
 }
 for(const [u,b,y,Y] of StationWalk18R.steps){
  strip(u,y,u,Y,v-1.34,v+1.34,0x75726b);
  strip(u,Y,b,Y,v-1.34,v+1.34,0xbdbcb7);
  strip(u,Y+.003,u-.052,Y+.003,v-1.34,v+1.34,0x323638);
 }
 for(const s of [-1,1]){
  const z=v+s*1.348;
  for(let [x,y,X,Y] of [[34.48,y0,26.02,4.8],[26.02,4.8,24.36,4.8],[24.36,4.8,15.9,y1]]){
   sheet(x,y,X,Y,z,-.47,1.046,0xb5aa9b);
   rail(x,y,X,Y,z-.08*s,.89)
  }
 }
}
