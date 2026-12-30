// Obihiro concourse and elevated platform fit-out. See station/INTERIOR15.md.
// u points towards Satsunai and v towards the south plaza. Heights above grade.
function interiorStops15(){
 const S=local(null,149.01,188.42,.553889);
 const pose=(u,h,v,x,y,z)=>{const [a,b]=S.point(u,v),[c,d]=S.point(x,z);return [a,h,b,c,y,d]};
 return [
  ['帯広駅 東通り南北自由通路','EAST CONCOURSE',pose(78,4.46,9.57,72,1.3,21),pose(75.67,1.85,3.72,72.94,2.27,21)],
  ['帯広駅 東西自由通路・改札','TICKET HALL',pose(51,4.08,17.57,36,1.4,17.3),pose(47.1,1.84,17.21,37.1,2.03,17.4)],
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
 for(const [i,j] of [[-80,15.9],[29.96,44.34],[59.97,161]]){
  g.poly(clip(clip(p,i,1),j,-1),9.4,0xaaa69e)
 }
 // Straight portions of the mapped sides bordering the openings.
 const low=v<17?.001524:.00336*-1,high=v<17?-.00342:.000289;
 const lower=x=>v<17?6.531+low*x:20.772+low*x,upper=x=>v<17?13.513+high*x:28.394+high*x;
 for(const [a,b,d] of [[15.9,29.96,1.34],[44.34,59.97,1.57]]){
  for(const side of [-1,1]){
   const far=side<0?lower:upper,h=v+side*d;
   g.poly([S.point(a,h),S.point(b,h),S.point(b,far(b)+side*.014),S.point(a,far(a)+side*.014)],9.4,0xaaa69e);
   S.box((a+b)/2,8.68,h+side*.04,b-a,1.419,.08,0x9c9a93,11)
  }
 }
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
 const k=key.slice(6),n=k==='12',north=k==='N';
 rect(0,0,512,128,NAVY);
 if(k==='12'||k==='34'){
  rect(5,6,502,116,pale);rect(9,10,145,108,n?'#214b74':'#177651');
  text(n?'1・2':'3・4',82,67,67,pale,128);
  text(n?'池田・釧路方面':'新得・札幌方面',329,48,49,NAVY,312);
  text(n?'for Ikeda, Kushiro':'for Shintoku, Sapporo',329,93,26,NAVY,305)
 }else if(k==='N'||k==='S'){
  icon(g,24,21,85,north);rect(121,15,2,98,pale);
  text(north?'北 口':'南 口',223,49,55,amber);text(north?'North Exit':'South Exit',223,96,26);
  text(north?'バス・タクシー':'タクシー',403,54,34,pale,179);text(north?'Bus / Taxi':'Taxi',403,93,24);
 }else if(k==='L'||k==='R'){
  arrow(g,k==='L'?52:460,64,67,k==='L');icon(g,k==='L'?108:309,22,83,false);
  text('の り ば',k==='L'?342:154,47,51);text('Tickets & Trains',k==='L'?342:154,96,29)
 }else if(k==='t12'||k==='t34'){
  icon(g,23,22,82,false);
  text('のりば',197,44,46);text('Tracks',197,95,30);
  text(k==='t12'?'1・2':'3・4',349,68,59);text('↗',464,68,60);
 }else if(k==='K31'||k==='K31b'){
  rect(0,0,512,128,pale);rect(0,72,512,30,mint);rect(8,7,60,59,'#0c467c');
  text('K31',38,39,30,pale,56);text('お び ひ ろ',248,32,45,NAVY);text('Obihiro',247,59,19,NAVY);
  text('帯 広',246,88,22);text(k==='K31'?'← 柏林台':'← 札 内',71,115,21,NAVY);text(k==='K31'?'札 内 →':'柏林台 →',450,115,21,NAVY)
 }else if(k==='clock'){
  rect(0,0,512,128,pale);g.save();g.scale(4,1);g.translate(64,64);
  g.fillStyle=NAVY;for(let i=0;i<12;i++){g.fillRect(-1.7,-56,3.4,i%3?6:13);g.rotate(Math.PI/6)}
  g.rotate(-.95);g.fillRect(-3,-36,6,42);g.rotate(2.1);g.fillRect(-2,-48,4,55);g.restore()
 }else{
  rect(3,4,506,120,'#151d21');
  text(k==='east'?'1　普通　　 池 田':'4　特急　　 札 幌',261,35,45,amber);
  text(k==='east'?'2　特急　　 釧 路':'3　普通　　 新 得',261,96,45,'#7bd497');
  for(let i=1;i<128;i+=3)rect(0,i,512,1,'#13151888')
 }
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
 const floor=(x,z,w,d)=>box(x,.123,z,w,.12,d,paver,12);
 floor(Q,V,58.22,22.94);
 prism(8.12,66.28,12.93,21.57,5.19,7.47,0xb4ada4);
 prism(30,44.3,5.83,28.66,5.22,7.47,0xbcb7ad);
 function tactile(x,z,w,d){
  box(x,.195,z,w,.022,d,yellow);
  for(const j of [-1,0,1])box(x+(d>w?j*.084:0),.209,z+(w>d?j*.084:0),w>d?w:.036,.011,d>w?d:.036,0xe6a724)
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
  for(let side of [-1,1]){
   const spot=S.point(x+1.26,V+side*3.168);
   g.pole(...spot,5.066,.124,.24,slate,12);g.disc(...spot,5.056,.189,light,12);
   box(x,4.853,V+side*4.004,4.4,.34,.425,shell);
   box(x,4.737,V+side*3.779,4.393,.052,.045,light)
  }
  box(x,5.075,V,.137,.24,8.45,metal);
  for(const s of [-1,1]){
   box(x,4.956,V+s*1.93,3.2,.12,.425,shell);
   box(x,4.88,V+s*1.93,3.092,.047,.337,light);
   box(x,.188,V+s*2.36,4.396,.007,.189,0x725f51);
   box(x,.188,V+s*3.85,4.396,.008,.154,0x887365)
  }
 }
 for(let i=-16;i<=16;i++)box(Q,5.141,V+i*.251,57.9,.05,.021,0x898884);
 for(const j of [-1,1]){
  const F=local(g,...S.point(Q,V+j*4.25),axis+(j>0?Math.PI:0));
  const n=j<0;
  for(const x of [-3.66,3.66]){
   F.box(x,2.72,.015,.68,5.27,.81,wall,11);F.box(x,.64,.015,.735,.91,.844,slate);
   F.box(x,4.91,.015,1.1,.52,1,0x9b9183);
   F.box(x,2.06,.457,.43,.91,.116,cream);F.sign(x,2.07,.519,.411,.87,n?'１\n２':'３\n４',n?0x214b74:green)
  }
  const D=local(g,...F.point(5.96,1.89),axis+Math.PI*.5+(j>0?Math.PI:0));
  D.box(0,3.236,0,2.88,.775,.138,slate);
  for(let t of [-1,1])D.box(t*.964,4.343,0,.034,1.529,.035,slate);
  D.sign(0,3.241,-.076,2.792,.697,n?'@obi15t12':'@obi15t34',slate,cream,true);
  D.sign(0,3.241,.076,2.792,.697,n?'@obi15t12':'@obi15t34',slate,cream);
  F.box(0,3.53,-.08,6.89,1.66,.56,0x414343);
  F.box(0,2.672,.16,6.86,.098,.168,n?0x25589c:green);
  F.sign(-1.302,3.52,.225,3.85,1.018,n?'@obi1512':'@obi1534',cream,coal);
  F.box(1.94,3.52,.192,2.549,1.071,.046,green);
  F.sign(1.94,3.52,.226,2.44,.938,n?'@obi15east':'@obi15west',coal,cream);
  for(let i=-3;i<=3;i++)F.box(i*.914,2.605,.06,.42,.031,.128,light);
  F.box(-2.416,1.338,-.51,1.647,2.368,2.37,0x7c786d);
  F.box(-2.416,1.796,-.47,1.692,1.067,2.512,blue,15);
  for(const t of [-1,1]){
   F.box(-2.416+t*.784,1.74,.798,.052,1.157,.061,metal);
   F.box(-2.416+t*.746,2.456,.314,.098,.205,1.082,slate)
  }
  F.box(-2.416,2.398,.779,1.77,.192,.098,slate);
  F.box(-2.416,1.677,.814,1.526,.081,.062,metal);
  F.box(-2.526,1.931,.815,.894,.382,.035,0x658690,15);
  F.box(-2.416,1.23,.739,1.8,.094,.492,metal);
  F.sign(-2.416,1.013,.686,1.13,.307,'案 内',green);
  tactile(Q,V+j*1.74,.32,3.49);
  for(let x of [-1.476,-.374,.352,1.079,1.804,2.529])stationGate15(g,F,x);
  F.box(2.82,.786,-.584,.56,1.052,.113,metal);
  for(let i=-3;i<=3;i++)F.box(2.82+i*.079,.812,-.529,.032,1.04,.032,shell);
  const v=n?10.1:24.3;
  escalators15(g,S,v);
  const face=local(g,...S.point(Q,V+j*11.446),axis+(j>0?Math.PI:0));
  for(let x of [-2.7,2.7]){
   face.box(x,1.668,.103,2.39,2.96,.115,metal);
   for(const t of [-1,1])face.box(x+t*.473,1.53,.186,.928,2.66,.084,0x406869);
   face.box(x,2.99,.185,.96,.192,.052,slate);
   face.sign(x,2.99,.218,.92,.183,'▲   2 F    ▼',slate,light)
  }
  face.box(0,2.52,.23,2.41,.686,.114,slate);
  face.sign(0,2.52,.295,2.39,.671,n?'@obi15t12':'@obi15t34',slate);
  for(let x of [38.58,42.38]){
   box(x,5.06,v,.482,.156,4.794,shell);
   box(x,4.967,v,.366,.059,4.711,light)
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
   for(let u=-28;u<127;u+=9){
    box(u,13.28,v+side*2.51,5.96,.098,.32,slate);
    box(u,13.197,v+side*2.51,5.87,.034,.271,light)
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
    let x=-6.873+i*1.25;
    G.box(x,1.217,.503,1.205,2.15,.66,0x819091);
    G.box(x,1.611,.851,.976,.683,.125,slate);
    G.box(x,1.602,.931,.703,.53,.043,0xa5d2c7);
    G.box(x,1.161,.981,1.116,.102,.36,shell);
    G.box(x,2.164,.859,1.131,.202,.084,green);
    G.sign(x,2.164,.915,1.083,.178,'きっぷ',green)
   }
  }else for(let x of [-5,5])for(let i=-2;i<=2;i++){
   G.box(x+i*.574,.671,.795,.56,.133,.525,0x9e6349);
   G.box(x+i*.574,.991,.527,.56,.68,.108,0x9e6349);
   G.box(x+i*.574,.431,.803,.125,.512,.126,shell)
  }
 }
 for(let x of [22.68,56.9])guide(x,3.61,V,2.95,.723,'帯 広 駅    OBIHIRO',Math.PI/2);
 for(let t of [-1,1]){
  if(t>0)box(Q,4.39,V,.219,1.08,1.088,slate);
  g.sign(...clockArgs15(S,Q,t,axis),'@obi15clock',cream,coal)
 }
}
function clockArgs15(S,x,t,axis){
 const [u,v]=S.point(x+t*.121,17.25);return [u,4.39,v,1.023,1.023,axis-t*Math.PI*.5]
}

// Himeyama/nambu-simulator app/wickets.js. Transfer both body profiles to
// the Tokachi slab batch. Flaps are open and the indicators are static.
function stationGate15(g,F,x){
 const LENGTH = 1.6, WIDTH = 0.175, SHELL = 0.13, LANE = 0.55, BROAD = 0.9, TALL = 1;
const bow = (cl, ch, rl, rh, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cl - Math.cos(a) * rl, ch + Math.sin(a) * rh]; });
const FOOT = bow(0.09, 0.15, 0.09, 0.09, -80, 0, 5);
const PLAIN = [...FOOT, ...bow(0.22, 0.6, 0.22, 0.23, 0, 78, 9), [0.34, 0.853], [0.5, 0.864], [0.8, 0.868]];
const HOOP = [...FOOT, ...bow(0.32, 0.7, 0.32, 0.3, 0, 90, 12), [0.8, TALL]];
const whole = (near, far) => [...near, ...far.toReversed().slice(1).map(([l, h]) => [LENGTH - l, h])];
 const steel=0xabadac,black=0x232b30,green=0x299464;
 const at=(u,[d,h])=>{const [X,Z]=F.point(x+u,.27-d);return [X,.19+h,Z]};
 for(const [a,b,curve,col] of [[-WIDTH*.5,-WIDTH*.5+SHELL,PLAIN,steel],[-WIDTH*.5+SHELL,WIDTH*.5,HOOP,black]]){
  const outline=whole(curve,curve);
  const front=outline.map(z=>at(a,z)),back=outline.map(z=>at(b,z));
  for(let i=1;i<outline.length;i++){
   g.face([front[i-1],front[i],back[i],back[i-1]],col);
   if(i>1)for(const f of [front,back])g.face([f[0],f[i-1],f[i]],f===front?col:steel)
  }
 }
 F.box(x,.228,-.53,.158,.08,1.51,black);
 F.box(x,.704,.279,.157,.241,.033,black);
 F.box(x,.774,.297,.123,.033,.01,0xfbc640);
 F.box(x,.651,.297,.095,.058,.01,x>2?0xda5131:0x50eb83);
 F.box(x-.021,1.043,-.123,.123,.042,.15,black);
 F.box(x-.021,1.067,-.124,.092,.014,.104,green);
 for(const j of [-1,1])F.box(x+j*.094,.723,-.532,.023,.555,.275,green)
}
// Adapted from Himeyama/nambu-simulator app/escalators.js. Preserve the end
// transitions and nominal angle. Emit static risers on the sampled profile.
function escalators15(g,S,v){
 const y0=.193,y1=9.4,long=19.9,SLOPE=Math.PI/6;
   const rise = y1 - y0, slant = rise / Math.tan(SLOPE), spare = Math.max(2.6, long - slant), w0 = spare * 0.53, w1 = w0 + slant, C0 = Math.min(1, w0 - 0.6), C1 = long - Math.min(0.92, long - w1 - 0.55); // w0〜w1 が斜めの線、C0・C1 がくし板の先
  const tilt = Math.tan(SLOPE), bend = [1.1, 1.5].map((r, i) => Math.min(r * Math.tan(SLOPE / 2), (i ? C1 - w1 : w0 - C0) - 0.02));
  /** 踏段の面の高さ。両端は水平で、丸くつながる。 */
  const level = (d) => {
    if (d <= w0 - bend[0]) return y0;
    if (d >= w1 + bend[1]) return y1;
    if (d < w0 + bend[0]) { const u = d - (w0 - bend[0]); return y0 + (tilt * u * u) / (4 * bend[0]); }
    if (d > w1 - bend[1]) { const u = w1 + bend[1] - d; return y1 - (tilt * u * u) / (4 * bend[1]); }
    return y0 + (d - w0) * tilt;
  };

 const black=0x25282d,steel=0xb0b2ac,glass=0x6f8788,gold=0xe6b945;
 const pt=(x,y,z)=>{const [X,Z]=S.point(x,z);return [X,y,Z]};
 const strip=(x,y,X,Y,a,b,col)=>g.face([pt(x,y,a),pt(x,y,b),pt(X,Y,b),pt(X,Y,a)],col);
 const sheet=(x,y,X,Y,z,d,h,col)=>g.face([pt(x,y+d,z),pt(X,Y+d,z),pt(X,Y+h,z),pt(x,y+h,z)],col);
 function rail(x,y,X,Y,z,h){
  sheet(x,y,X,Y,z,h,h+.061,black);
  strip(x,y+h+.061,X,Y+h+.061,z-.041,z+.041,black)
 }
 for(const s of [-1,1]){
  const z=v+s*.765;
  const n=Math.ceil((C1-C0)/.351);
  for(let i=-1;i<=n;i++){
   const a=i===-1?0:C0+(C1-C0)*i/n,b=i===n?long:C0+(C1-C0)*(i+1)/n;
   const x=40.1+a,X=40.1+b,y=level(a),Y=level(b);
   strip(x,y,X,y,z-.538,z+.538,i<0||i===n?steel:0x575953);
   strip(X,y,X,Y,z-.538,z+.538,black);
   strip(x,y+.004,x+.024,y+.004,z-.537,z+.537,gold)
  }
  for(const j of [-1,1]){
   const d=z+j*.605;
   const samples=[.54,w0-bend[0],w0,w0+bend[0],w1-bend[1],w1,w1+bend[1],long-.47];
   for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],x=40.1+a,X=40.1+b,y=level(a),Y=level(b);
    sheet(x,y,X,Y,d,-.43,.207,steel);
    sheet(x,y,X,Y,d,.207,.921,glass);
    strip(x,y+.207,X,Y+.207,d-.083,d+.083,steel);
    rail(x,y,X,Y,d,.928);
    if(i===1||i===samples.length-1)S.box(i===1?x:X,y+.48,d,.128,.996,.097,black)
   }
  }
 }
 for(const s of [-1,1]){
  const z=v+s*1.62;
  for(const [l,r] of [[15.9,29.96],[44.34,59.97]]){
   const at=z+(l===15.9?-s*.218:0);
   S.box((l+r)*.5,6.332,at,r-l,2.36,.131,0xa8a39c,10);
   S.box((l+r)*.5,9.89,at,r-l,.917,.061,glass);
   S.box((l+r)*.5,10.37,at,r-l,.073,.104,steel);
   for(let i=l;i<r;i+=2)S.box(i,9.887,at,.063,1.05,.072,steel);
   const x=l===15.9?r:l;
   S.box(x,9.89,v,.201,.918,2*Math.abs(at-v),steel);
   S.box(x,10.37,v,.209,.073,2*Math.abs(at-v),black)
  }
 }
 let u=34.48;
 for(let i=0;i<54;i++){
  const d=i===26?1.991:.313,y=y0+(y1-y0)*i/54,Y=y0+(y1-y0)*(i+1)/54;
  strip(u,y,u,Y,v-1.34,v+1.34,0x75726b);
  strip(u,Y,u-d,Y,v-1.34,v+1.34,0xbdbcb7);
  strip(u,Y+.003,u-.052,Y+.003,v-1.34,v+1.34,0x323638);
  u-=d
 }
 for(const s of [-1,1]){
  const z=v+s*1.348;
  for(let [x,y,X,Y] of [[34.48,y0,26.02,4.8],[26.02,4.8,24.36,4.8],[24.36,4.8,15.9,y1]]){
   sheet(x,y,X,Y,z,-.47,1.046,0xb5aa9b);
   rail(x,y,X,Y,z-.08*s,.89)
  }
 }
}
