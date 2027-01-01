// Tokachi Obihiro Airport. Geometry data © OpenStreetMap contributors, ODbL 1.0.
// Local X follows the runway towards the southeast, Z faces the parking lot.
// Buildings, pavement details, layout of parking bays and vehicles are approximations.
window.airportStops13=()=>[
  ['空港 滑走路側','OBO · APRON',[1164.58,49,20796.34,1048.93,5,20858.09],[1106.69,1.95,20821.36,1059.93,8.7,20856.08]],
  ['空港 立体駐車場','OBO · PARKING',[832.56,40,20737.65,976.34,1,20846.97],[953.15,1.91,20762.74,979.01,5,20834.21]]
];
function airport(g) {
  const a = Math.atan2(2448,922.5), c=Math.cos(a), s=Math.sin(a), PI=Math.PI;
  const at=(u,v)=>[1024+u*c-v*s,20860+u*s+v*c];
  function box(u,y,v,w,h,d,col,rot=0) {
    const [x,z]=at(u,v); g.box(x,y,z,w,h,d,a+rot,col);
  }
  function sign(u,y,v,w,h,t,bg,fg='#ffffff',rot=0) {
    const [x,z]=at(u,v); g.sign(x,y,z,w,h,a+rot,t,bg,fg);
  }
  function line(u,v,r,q,w,y,col){g.line(...at(u,v),...at(r,q),w,y,col)}
  function pole(u,v,y,h,r,col){g.pole(...at(u,v),y,h,r,col)}
  function face(p,col){
    g.face(p.map(([u,y,v])=>{const [x,z]=at(u,v);return [x,y,z]}),col);
  }
  function plane(p,y,col){g.poly(p.map(([u,v])=>at(u,v)),y,col)}
  function strip(u,v,w,d,y,col) { line(u-w/2,v,u+w/2,v,d,y,col) }
  function path(p,width,y,col,extra=0) {
    for (let i=1;i<p.length;i++) {
      const [u,v]=p[i-1],[r,q]=p[i],f=extra/(Math.hypot(r-u,q-v)||1);
      line(u-(r-u)*f,v-(q-v)*f,r+(r-u)*f,q+(q-v)*f,width,y,col);
    }
  }
  const white=0xf8f5e8, metal=0xd7d9d3, zinc=0x8f999e, ink=0x303b47, glass=0x4b7180;
  const brick=0xa55c44, trim=0x874837, safety=0xf4bb37, navy=0x125384;
  // Georeferenced airfield. The published 2500 × 45 m runway is centered on
  // the longer OSM paved axis, leaving about 58 m of pavement at either end.
  const surfaces=[["holding_position","",[[-1239.7,-348.5]]],["holding_position","",[[-751.8,-350.0]]],["holding_position","",[[-1.3,-349.4]]],["holding_position","",[[737.4,-347.7]]],["holding_position","",[[1236.6,-349.5]]],["aerodrome","",[[-1109.3,-95.1],[-1048.6,-87.7],[-937.5,-58.7],[-900.8,-50.9],[-848.9,-41.1],[-324.9,86.3],[-247.9,106.9],[-266.5,154.6],[-190.5,208.6],[-180.4,205.2],[-168.7,183.6],[-161.4,160.9],[-158.3,109.1],[248.1,108.8],[496.8,48.7],[1065.4,-89.4],[1368.1,-160.2],[1365.0,-411.1],[1507.8,-412.8],[1545.9,-397.7],[1585.9,-410.9],[1991.3,-415.0],[2151.8,-414.6],[2170.3,-406.4],[2200.0,-406.7],[2199.3,-417.8],[2215.8,-419.1],[2215.4,-437.1],[2198.1,-436.7],[2197.9,-453.4],[2167.8,-452.2],[2150.1,-443.3],[1992.4,-443.3],[1368.1,-431.0],[1371.1,-601.5],[1242.5,-606.6],[1230.7,-614.6],[1230.3,-683.5],[900.8,-608.7],[887.5,-614.8],[874.0,-695.8],[719.6,-689.8],[381.5,-633.2],[-854.2,-598.5],[-1376.3,-602.9],[-1376.6,-567.4],[-1473.9,-530.6],[-1525.9,-531.2],[-1525.4,-448.0],[-1558.2,-447.3],[-1557.4,-430.3],[-1673.9,-431.3],[-1673.5,-413.3],[-1647.5,-414.2],[-1642.5,-278.2],[-1109.3,-95.1]]],["apron","",[[-599.7,-71.0],[-451.4,-67.3],[-449.7,-67.3],[-450.7,-124.0],[-598.8,-125.9],[-599.7,-71.0]]],["apron","",[[103.1,-45.6],[100.9,-254.7],[-128.8,-255.7],[-128.5,-46.7],[103.1,-45.6]]],["runway","17/35",[[1305.3,-426.9],[1199.1,-426.7],[783.2,-427.7],[686.7,-427.8],[48.0,-427.3],[-51.8,-427.3],[-466.8,-427.4],[-706.8,-427.7],[-795.5,-427.8],[-1200.5,-428.5],[-1310.8,-427.0]]],["taxiway","",[[-466.1,-220.5],[-462.2,-227.2],[-458.1,-233.1],[-453.6,-237.5],[-449.4,-240.2],[-443.1,-243.2]]],["taxiway","",[[788.3,-243.0],[782.2,-245.5],[773.6,-248.8],[766.2,-252.0],[759.0,-257.8],[751.6,-264.8],[746.3,-271.9],[741.6,-280.5],[738.9,-289.4],[737.5,-301.0]]],["taxiway","",[[-1.0,-375.2],[1.3,-385.3],[4.8,-393.4],[9.7,-402.6],[14.6,-408.2],[21.1,-414.2],[27.5,-418.8],[33.5,-421.7],[41.6,-424.7],[48.0,-427.3]]],["taxiway","",[[-802.0,-244.0],[-795.8,-246.2],[-788.9,-248.3],[-782.2,-251.4],[-774.6,-257.2],[-767.9,-263.8],[-762.4,-270.9],[-757.1,-280.6],[-754.4,-289.6],[-752.6,-300.0]]],["taxiway","",[[687.4,-244.1],[691.5,-245.5],[698.4,-248.3],[706.8,-252.2],[714.0,-256.2],[719.9,-262.0],[726.3,-268.9],[731.3,-278.5],[735.4,-288.7],[737.5,-301.0]]],["taxiway","",[[-466.1,-220.5],[-469.4,-228.0],[-473.2,-233.4],[-478.3,-238.0],[-483.4,-241.1],[-489.3,-243.6]]],["taxiway","",[[-1.0,-375.2],[-4.0,-385.5],[-8.4,-394.9],[-12.7,-402.1],[-18.1,-409.0],[-25.2,-414.8],[-33.7,-419.6],[-41.8,-423.1],[-51.8,-427.3]]],["taxiway","",[[-752.6,-300.0],[-751.8,-350.0],[-751.5,-372.6]]],["taxiway","",[[737.5,-301.0],[737.4,-347.7],[737.3,-373.6]]],["taxiway","",[[-751.5,-372.6],[-749.8,-382.4],[-746.8,-391.1],[-743.3,-398.0],[-738.6,-404.9],[-732.5,-410.5],[-727.5,-415.2],[-722.5,-418.9],[-715.2,-422.7],[-706.8,-427.7]]],["taxiway","",[[-696.3,-242.4],[-705.7,-245.2],[-714.9,-248.7],[-722.3,-252.0],[-730.2,-257.1],[-736.0,-262.3],[-741.3,-269.2],[-744.8,-275.4],[-748.7,-283.0],[-750.8,-290.6],[-752.6,-300.0]]],["taxiway","",[[737.3,-373.6],[739.5,-384.7],[742.9,-393.8],[746.7,-400.3],[753.0,-408.2],[758.3,-413.4],[765.6,-418.0],[770.8,-421.4],[777.6,-424.4],[783.2,-427.7]]],["taxiway","",[[49.2,-243.5],[38.1,-247.9],[29.2,-252.2],[22.1,-257.5],[13.6,-264.8],[8.8,-271.3],[3.9,-280.0],[-0.2,-289.5],[-1.9,-300.7]]],["taxiway","",[[-466.8,-427.4],[-466.8,-402.2],[-466.4,-243.8],[-466.1,-220.5],[-464.3,-138.3],[-463.4,-84.3]]],["taxiway","",[[116.0,-243.5],[526.7,-243.9],[539.8,-243.9],[687.4,-244.1],[788.3,-243.0],[1185.2,-243.3],[1200.1,-247.2],[1211.1,-253.9],[1219.7,-260.4],[1227.8,-272.2],[1234.7,-285.8],[1236.3,-301.2],[1236.6,-349.5],[1236.7,-374.6],[1234.8,-384.4],[1232.0,-393.6],[1225.9,-403.4],[1218.8,-412.4],[1211.9,-419.2],[1207.2,-422.1],[1199.1,-426.7]]],["taxiway","",[[737.3,-373.6],[735.2,-385.0],[731.6,-394.0],[726.6,-402.0],[720.9,-409.3],[713.4,-415.9],[704.6,-420.6],[696.7,-423.8],[686.7,-427.8]]],["taxiway","",[[-1.9,-300.7],[-1.3,-349.4],[-1.0,-375.2]]],["taxiway","",[[-53.9,-243.5],[-40.1,-247.7],[-31.1,-252.9],[-23.2,-258.2],[-15.0,-265.1],[-9.2,-273.7],[-4.0,-288.1],[-1.9,-300.7]]],["taxiway","",[[-751.5,-372.6],[-754.2,-384.0],[-757.3,-393.2],[-761.3,-400.5],[-765.8,-407.6],[-771.8,-412.9],[-780.1,-419.4],[-787.0,-424.3],[-795.5,-427.8]]],["taxiway","",[[-1200.5,-428.5],[-1207.1,-423.2],[-1215.6,-414.9],[-1222.2,-408.8],[-1232.1,-396.6],[-1236.0,-388.7],[-1238.6,-381.3],[-1239.7,-370.9],[-1239.7,-348.5],[-1239.8,-305.5],[-1237.7,-287.7],[-1231.0,-272.9],[-1222.5,-261.4],[-1211.7,-253.8],[-1201.1,-248.0],[-1189.3,-243.8],[-802.0,-244.0],[-696.3,-242.4],[-489.3,-243.6],[-466.4,-243.8],[-443.1,-243.2],[-146.6,-243.5],[-114.7,-243.5],[-95.6,-243.5],[-53.9,-243.5],[-44.4,-243.5],[15.6,-243.5],[25.4,-243.5],[49.2,-243.5],[69.1,-243.5],[87.5,-243.5],[116.0,-243.5]]],["taxiway","",[[539.8,-243.9],[536.3,-241.4],[534.9,-238.9],[534.4,-235.1]]],["taxiway","",[[533.5,-147.8],[530.8,-141.0],[526.6,-139.3],[519.7,-138.4]]],["apron","",[[520.1,-96.6],[518.3,-147.6],[499.1,-147.6],[499.8,-96.7],[520.1,-96.6]]],["taxiway","",[[534.4,-235.1],[533.5,-147.8],[533.2,-120.0],[531.0,-115.4],[527.2,-112.9],[523.4,-112.0],[519.8,-111.9]]],["taxiway","",[[526.7,-243.9],[530.4,-241.1],[532.6,-239.6],[534.4,-235.1]]],["taxiway","1",[[-106.0,-68.9],[-103.3,-210.7]]],["taxiway","1",[[-103.3,-210.7],[-107.6,-213.3],[-111.2,-216.6],[-114.4,-220.3],[-116.4,-225.3],[-117.8,-230.1],[-117.9,-234.9],[-116.9,-239.4],[-114.7,-243.5]]],["taxiway","1",[[-103.3,-210.7],[-100.2,-213.2],[-97.3,-216.3],[-94.6,-220.3],[-92.7,-225.0],[-91.6,-230.8],[-91.9,-236.1],[-93.1,-240.4],[-95.6,-243.5]]],["taxiway","2",[[-48.1,-68.6],[-48.0,-204.9]]],["taxiway","2",[[-48.0,-204.9],[-51.3,-208.4],[-54.2,-212.9],[-56.5,-217.7],[-58.2,-224.1],[-58.4,-229.1],[-57.5,-234.2],[-56.0,-238.8],[-53.9,-243.5]]],["taxiway","2",[[-48.0,-204.9],[-43.2,-209.0],[-40.7,-213.5],[-38.7,-218.6],[-37.6,-223.8],[-37.7,-229.6],[-39.4,-234.8],[-41.3,-239.4],[-44.4,-243.5]]],["taxiway","3",[[22.5,-68.8],[21.1,-204.8]]],["taxiway","3",[[21.1,-204.8],[17.0,-208.5],[13.9,-212.3],[11.1,-217.5],[10.0,-223.0],[10.4,-228.3],[11.7,-233.4],[13.2,-238.5],[15.6,-243.5]]],["taxiway","3",[[21.1,-204.8],[25.8,-208.8],[29.2,-214.1],[31.2,-219.6],[32.2,-225.4],[31.9,-230.6],[30.3,-235.7],[28.3,-240.2],[25.4,-243.5]]],["taxiway","5",[[79.8,-69.1],[78.3,-210.2]]],["taxiway","5",[[78.3,-210.2],[74.0,-213.0],[70.3,-216.8],[67.5,-220.7],[65.5,-226.1],[64.9,-230.5],[65.5,-235.7],[66.9,-239.5],[69.1,-243.5]]],["taxiway","5",[[78.3,-210.2],[82.5,-213.2],[85.4,-216.4],[88.1,-219.9],[90.1,-224.3],[91.0,-229.6],[90.8,-234.4],[89.5,-239.4],[87.5,-243.5]]],["deck","",[[-83.1,42.4],[-52.4,42.3],[-52.4,39.2],[-52.5,36.2],[-31.3,36.2],[-23.8,36.2],[-23.8,65.2],[-25.9,65.2],[-27.8,65.2],[-27.8,75.7],[-77.2,75.7],[-77.2,71.8],[-83.1,71.8],[-83.1,42.4]]]];
  for(const [kind,ref,p] of surfaces) {
    if(kind==='aerodrome') plane(p,.016,0x9cac68);
    if(kind==='apron') plane(p,.105,0xb5b5ab);
    if(kind==='taxiway'){
      if(!ref){
        const width=p[0][0]>490 && p[0][0]<550 ? 10 : p[0][0]===-466.8 ? 15 : 23;
        path(p,width,.094,0x83898b,1.8);
      }
      path(p,.31,.118,safety,.035);
    }
    if(kind==='holding_position') {
      const [u,v]=p[0];
      for(const z of [v,v+.65]) strip(u,z,22,.28,.119,safety);
      for(let i=-10;i<11;i+=2) strip(u+i,v-.65,1,.3,.119,safety);
    }
  }
  const runwayZ=-427.5;
  strip(-2.8,runwayZ,2616,54,.123,0x777c80);
  strip(-2.8,runwayZ,2500,45,.128,0x565d63);
  for(const m of [-1,1]){
    strip(-2.8,runwayZ+m*21.9,2500,.85,.145,white);
    for(let i=-1200;i<=1200;i+=60) box(i-2.8,.28,runwayZ+m*24,.63,.45,.6,white);
    const runwayEnd = -2.8-1250*m;
    for(let j=-6;j<6;j++) strip(runwayEnd+m*20,runwayZ+(j+.5)*3.25+Math.sign(j+.5)*.9,30,1.8,.145,white);
    for(const side of [-1,1]){
      strip(runwayEnd+m*315,runwayZ+side*11,45,6,.145,white);
      for(const i of [150,450,600,750]) for(let j=0;j<(i<600?2:1);j++)
        strip(runwayEnd+m*i,runwayZ+side*(9+3*j),22,1.65,.145,white);
      for(const i of [8,25,42]) line(runwayEnd-m*i,runwayZ,runwayEnd-m*(i+10),runwayZ+side*21,1.2,.145,safety);
    }
    const digits=m===1?['1','7']:['3','5'];
    const stencil={'1':['010','110','010','010','111'],'7':['111','001','010','010','010'],
      '3':['111','001','111','001','111'],'5':['111','100','111','001','111']};
    digits.forEach((digit,k)=>stencil[digit].forEach((r,i)=>r.split('').forEach((d,j)=>{
      if (d==='1') strip(runwayEnd+m*(67-i*3.4),runwayZ+m*(k*9+(j-1)*2.25-4.5),3.42,2.28,.146,white);
    })));
  }
  for(let u=-1140;u<=1140;u+=60) strip(u-2.8,runwayZ,31,.82,.145,white);
  for(let i=-125;i<=100;i+=12.5) line(i,-48,i,-221,.07,.109,0x969b94);
  for(let i=-48;i>-221;i-=12) strip(-13,i,227,.08,.11,0x969b94);
  for(const x of [-106,-48,22.5,79.8]){
    path([[x-20,-111],[x-20,-70],[x-12,-61],[x+12,-61],[x+20,-70],[x+20,-111]],.34,.123,0xc85d41,.04);
    strip(x,-69,6,.59,.127,safety);
  }
  for(const x of [-117,-59,-10,63,96]){
    pole(x,-44,0,21,.21,zinc); box(x,21,-44,3.8,1,.85,ink);
    for(let i=-2;i<=2;i++)box(x+i*.74,21,-44.48,.65,.8,.15,white);
    pole(x,-44,.1,1,.35,metal);
    pole(x,-44,21,1.1,.044,zinc);
  }
  strip(-12,-41,229,14,.071,0x969b9b);
  strip(-8,-42,211,.17,.078,white);
  for(let x=-109;x<=98;x+=8) strip(x,-38.5,4,.14,.079,white);
  // Concrete expansion joints and a group of service vehicles visible
  // between the terminal's boarding gates, away from the aircraft stands.
  for(let u=-121;u<100;u+=6)line(u,-47,u,-117,.027,.108,0x999a93);
  for(let v=-49;v>-118;v-=6)strip(-12,v,225,.027,.109,0x999a93);
  for(let x of [-119,-63,-15,57,88,-23,1]) {
    const t=x===1||x===-23?-55:-47;
    const cart=(u,y,v,w,h,d,col)=>box(x+u,y,t+v,w,h,d,col);
    cart(0,.75,0,2.7,1.13,1.5,white);
    cart(-.63,1.61,0,1.18,.79,1.46,glass);
    cart(-.63,2.06,0,1.31,.15,1.6,white);
    cart(-.96,2.21,0,.23,.16,.26,0xe98c26);
    cart(0,.61,0,2.75,.14,1.53,0x3a718f);
    for(const j of [-1,1]){
      cart(-1.36,.73,j*.42,.07,.27,.24,0xf3e2b2);
      for(const i of [-.77,.85])cart(i,.42,j*.75,.55,.55,.12,ink);
    }
    cart(4.12,.42,0,5.67,.09,.16,zinc);
    for(let i=1;i<=3;i++){
      cart(i*2.3,.55,0,1.7,.25,1.34,ink);
      cart(i*2.3,1.17,0,1.6,1.06,1.28,i===3?0x5a7292:metal);
      cart(i*2.3,1.74,0,1.72,.08,1.43,white);
      for(let side of [-1,1]){
        cart(i*2.3+side*.58,.34,0,.31,.37,1.37,ink);
        cart(i*2.3+side*.71,1.17,0,.059,1.05,1.33,zinc);
      }
    }
  }
  // The forecourt lies between the terminal and two one-way lanes. Keep
  // the centre lines, pedestrian crossings and bus bays separate.
  plane([[-146,36],[-136,21],[-120,9],[-110,4],[-90,3],[91,3],[127,15],[168,15],[174,26.9],[-98,26.9],[-133,40]],.057,0x727578);
  plane([[-132,36],[-120,27],[-79,25.8],[229,24],[235,39],[228,85],[-96,87],[-134,74]],.047,0x83888b);
  strip(2,0,145,16,.081,0xd1ccc0);
  strip(-49,4,52,8,.087,0xd1ccc0);
  strip(0,14.2,124,1.8,.086,0xe0d9ca);
  const ceramic=0xd49a76, sand=0xeabf8e, rust=0xa36754, bronze=0x665240,
    brass=0xbda17a, smoked=0x23333a, slate=0x393943, slateLight=0x4d4d56;
  const rect=(x,y,X,Y,v,col)=>face([[x,y,v],[X,y,v],[X,Y,v],[x,Y,v]],col);
  // Hollow-sided struts, with the axis following two arbitrary points.
  function strut(a,b,r,col,n=6){
    const d=b.map((t,i)=>t-a[i]),l=Math.hypot(...d);
    if(l<.0001)return;
    const [X,Y,Z]=d.map(t=>t/l),m=Math.hypot(X,Z);
    const u=m<1e-6?[1,0,0]:[Z/m,0,-X/m];
    const v=[Y*u[2],Z*u[0]-X*u[2],-Y*u[0]];
    const p=(org,j)=>org.map((t,i)=>t+r*(u[i]*Math.cos(2*PI*j/n)+v[i]*Math.sin(2*PI*j/n)));
    for(let j=0;j<n;j++)face([p(a,j),p(b,j),p(b,j+1),p(a,j+1)],col);
  }
  const mainX=10.7, entranceL=-7.3,entranceR=28.7;
  // Main block with an actual deep recess behind the brick-faced lintel.
  // Leave the interior open. The landside, airside and side walls are
  // independent skins. The walkable floors are separate near-field batches.
  box(mainX,.02,-16.13,90.3,.26,34.94,brick);
  box(mainX,10.44,-21.75,90.3,.3,23.7,brick);
  box(mainX,10.44,-2.93,90.3,.3,8.54,brick);
  box(-17.725,10.44,-8.6,33.45,.3,2.6,brick);
  box(34.425,10.44,-8.6,42.85,.3,2.6,brick);
  for(const [l,r] of [[-34.45,entranceL],[entranceR,55.85]]){
    const mid=(l+r)/2,w=r-l;
    box(mid,5.34,2.98,w,10.68,3.46,ceramic);
    for(let y of [1.31,5.51,9.48])box(mid,y,3.07,w+.03,.28,3.35,sand);
    // Vertical expansion joints, base course and horizontal masonry courses.
    rect(l,.12,r,.36,4.736,rust);
    for(let i=1;i<=57;i++)rect(l,.36+i*.179,r,.374+i*.179,4.732,0xc48a6d);
    for(let j=1;j<6;j++){
      const x=l+j*w/6;
      rect(x-.017,.18,x+.017,10.6,4.758,0x985e47);
    }
    box(mid,7.19,4.79,3.13,2.58,.21,bronze);
    for(let i of [-1,0,1])for(let j of [-1,1])
      rect(mid+i-.454,7.19+.61*j-.559,mid+i+.454,7.19+.61*j+.559,4.91,0x50636a);
    box(mid,3.36,4.82,1.16,1.14,.27,brass);
    rect(mid-.51,2.88,mid+.51,3.87,4.97,0x516466);
    for(let i=0;i<8;i++)rect(mid-.51,2.91+.119*i,mid+.51,2.93+.119*i,4.98,0x809292);
    const door=mid+(l<0?-1:1)*8.34;
    box(door,2.34,4.93,4.58,4.58,.48,bronze);
    for(let i of [-1,0,1]){
      rect(door+1.46*i-.676,.32,door+1.46*i+.676,2.94,5.19,glass);
      rect(door+1.46*i-.676,3.09,door+1.46*i+.676,4.51,5.19,smoked);
    }
    box(door,1.15,5.19,4.49,.071,.064,brass);
  }
  for(let x of [-34.49,55.89]){
    box(x,5.31,-14.45,.18,10.62,38.31,0xbc7c60);
    for(let y of [1.31,5.51,9.48])box(x,y,-14.45,.24,.28,38.33,sand);
    for(let v of [-27,-23,-19,-12,-8,-4])box(x,6.94,v,.29,2.17,3.54,smoked);
  }
  // North international extension. A projecting bronze-framed transparent
  // lobby contrasts with the original brickwork and charcoal hip roof.
  box(-50.7,5.37,-18.55,32.6,10.74,29.8,0xb5afa0);
  box(-39.6,4.65,-4.4,11.6,9.3,11.9,ceramic);
  box(-51.1,10.96,-18.6,33.8,.54,31.3,0x736f68);
  box(-55.8,4.47,-3.57,20.2,8.72,.15,glass);
  for(let i=-65.6;i<=-46;i+=1.46)box(i,4.51,-3.39,.105,8.81,.16,metal);
  for(let y of [.44,3.04,4.43,7.15,8.78])box(-55.8,y,-3.4,20.24,.144,.17,metal);
  for(let i=-66.4;i<-34.4;i+=1.08)box(i,9.98,-3.41,.12,2.18,.43,metal);
  // Continue the first-floor service front and upper gallery on the airside
  // of the international extension, leaving the bridge throat clear.
  for(let i=0;i<11;i++){
    const x=-58.9+i*2.18;
    box(x,6.64,-33.59,2.11,2.09,.34,i%3?glass:smoked);
    box(x,7.17,-33.78,2.11,.12,.13,metal);
    box(x-1.07,6.6,-33.78,.12,2.46,.18,metal);
  }
  box(-48,4.92,-33.95,24.4,1.28,1.28,metal);
  for(let x of [-57,-49,-41]){
    box(x,2.14,-33.59,6.82,4.26,.48,ink);
    box(x-3.59,2.14,-34.24,.52,4.36,.74,metal);
    for(let y=.28;y<4.19;y+=.35)box(x,y,-33.87,6.68,.32,.13,zinc);
  }
  box(-55.9,3.67,.92,20.78,.3,9.32,metal);
  sign(-55.9,3.11,1.43,8,.64,'国際線    INTERNATIONAL','#4b4a47');
  for(let x of [-64,-58,-52,-46])pole(x,4.4,.1,3.56,.116,zinc);
  // Airside windows and curtain mullions behind the boarding bridges.
  // One-sided exterior spandrel glass. The transparent inner glazing and
  // clear opening are separate. Preserve the Gate 3 gallery aperture.
  const panes=[];
  function pane(x,y,z,w,h,turn=PI){
    const u=Math.cos(turn)*w/2,v=Math.sin(turn)*w/2;
    const q=(sign,t)=>[x+sign*u,y+t*h/2,z+sign*v];
    panes.push(...q(-1,-1),...q(1,-1),...q(1,1),...q(-1,-1),...q(1,1),...q(-1,1))
  }
  for(const [l,r] of [[-27.3,40.1],[43.9,48.7]])pane((l+r)/2,6.83,-33.72,r-l,4.28);
  box(mainX,2.1,-33.72,73,3.9,.26,0x33505d);
  for(let i=0;i<=38;i++)if(Math.abs(-27.3+i*2-42)>1.8)box(-27.3+i*2,4.55,-33.94,.09,8.89,.13,metal);
  for(let y of [4.33,9.24])box(mainX,y,-33.94,77,.16,.15,metal);
  box(6.4,7.16,-33.94,67.4,.16,.15,metal);
  box(mainX,9.63,-33.55,90,.99,.25,brick);
  for(let x of [-30.7,52.1]){
    box(x,5.24,-33.98,6.6,10.48,.55,brick);
    for(let y of [1.31,5.51,9.48])box(x,y,-34.27,6.6,.29,.08,sand);
  }
  // Airside service gates and narrow ventilating louvres.
  for(let x of [-21,-8,12,28,47]){
    box(x,1.75,-34.22,5,3.5,.4,ink);
    for(let j=0;j<12;j++)box(x,.23+j*.26,-34.45,4.62,.213,.091,zinc);
  }
  // Central glass hall, bronze spandrels, circular column shoes and entrance
  // doors set back behind the colonnade. Relative sizes follow the reference.
  box(mainX,6.29,1.41,36.02,6.5,.15,smoked);
  for(let j=0;j<18;j++){
    const x=entranceL+2*j;
    const door=Math.min(Math.abs(x-6.7),Math.abs(x-22.7))<1;
    if(j!==6&&j!==7&&j!==14&&j!==15)rect(x+.04,.2,x+1.96,3.03,1.52,j%3?0x3a4e55:0x2b393f);
    rect(x+.04,3.18,x+1.96,4.65,1.52,0x45565b);
    rect(x+.04,4.82,x+1.96,7.39,1.52,j%4?0x71909a:0x587783);
    rect(x+.04,7.55,x+1.96,9.5,1.52,0x405964);
    box(x,door?6.315:4.79,1.62,.092,door?6.38:9.43,.19,brass);
    if(j%2)face([[x,5.1,1.55],[x+.16,5.1,1.55],[x+1.96,7.3,1.55],[x+1.83,7.3,1.55]],0x799ca4);
  }
  for(let y of [3.11,4.72,7.44,9.17])box(mainX,y,1.62,36,.12,.2,brass);
  for(let x of [6.7,22.7]){
    box(x,3.16,1.96,5.56,.49,.81,bronze);
    for(let j of [-1,1]){
      const p=x+2.16*j-.51;
      box(p+.51,1.5,1.94,1.1,2.89,.78,bronze);
      rect(p,.24,p+1.02,2.87,2.38,j%2?0x283037:0x303f46);
      rect(p,.29,p+1.02,.45,2.4,brass);
      rect(p,.98,p+1.02,1.06,2.4,brass);
      rect(p+.34,1.69,p+.68,1.8,2.4,white);
    }
    box(x,3.32,2.16,4.8,.14,.99,0x463e39);
    sign(x,3.11,2.42,3.64,.34,x<18?'出発　Departures':'到着　Arrivals',0x286151);
    strip(x,3.11,4.66,1.34,.142,0x7e6250);
    for(let dz=0;dz<5;dz++)strip(x,2.62+.18*dz,4.33,.035,.146,0xa48266);
  }
  for(let x of [-5.24,2.73,10.7,18.67,26.64]){
    pole(x,4.47,.12,9.31,.415,0x726151);
    pole(x,4.47,.15,.36,.46,brass);
    pole(x,4.47,8.97,.42,.472,brass);
    for(let y of [2.27,4.53,6.76])pole(x,4.47,y,.032,.42,0x45372e);
  }
  box(mainX,10.54,3.15,32.58,2.43,4.66,0xbe8163);
  box(mainX,9.29,3.15,32.63,.125,4.7,0x634b40);
  box(mainX,10.31,3.36,32.6,.31,4.29,sand);
  for(let j=1;j<10;j++)rect(-5.59+3.258*j,9.39,-5.57+3.258*j,11.74,5.512,0x8e5f4d);
  for(let y of [9.45,9.63,9.81,9.99,10.65,10.83,11.01,11.19,11.37,11.55,11.73])
    rect(-5.53,y,26.93,y+.018,5.517,0xb57a5c);
  const clear=typeof signmat!=='undefined'&&signmat.alphaTest>0?'rgba(0,0,0,0)':0xbd866a;
  if(typeof clear==='string')sign(mainX+.055,10.43,5.56,24,2.21,'と か ち 帯 広 空 港',clear,0x563f31);
  sign(mainX,10.54,5.665,24,2.21,'と か ち 帯 広 空 港',clear,0xffcf97);
  // Clerestory at the base of the cut-out rises above the regular eave.
  box(mainX,12.64,2.12,32.61,1.82,2.66,smoked);
  for(let i=0;i<=20;i++)box(-5.58+1.628*i,12.65,3.54,.088,1.83,.123,brass);
  for(let y of [11.83,12.47,13.52])box(mainX,y,3.54,32.57,.1,.14,brass);
  for(let i=0;i<20;i++){
    const x=-5.53+1.628*i;
    rect(x,11.9,x+1.54,12.4,3.486,i%2?0x7e98a0:0x617f92);
    rect(x,12.53,x+1.54,13.45,3.486,i%3?0x415563:0x465e68);
  }
  // Folded charcoal metal skin. Front hip is split around a three-sided
  // raised reveal rather than a square signboard. Each strip lies on its slope.
  const eave=10.74,crown=18.48,ridge=-1.76,start=-36.1,end=57.5;
  function roof(l,r,L,R,v,V,y,Y,n,shade=slate){
    for(let j=0;j<n;j++){
      const x=l+(r-l)*j/n,X=x+(r-l)/n,b=L+(R-L)*j/n,B=b+(R-L)/n;
      face([[x,y,v],[X,y,v],[B,Y,V],[b,Y,V]],j%6===1?0x40404a:shade);
      face([[x,y+.023,v],[x+.043,y+.023,v],[b+.043,Y+.023,V],[b,Y+.023,V]],slateLight);
      if(j&&j%14===0)face([[x-.079,y+.036,v],[x+.083,y+.036,v],[b+.083,Y+.036,V],[b-.079,Y+.036,V]],0x82645a);
    }
  }
  roof(start,-5.58,-26.8,-5.58,6.23,ridge,eave,crown,44);
  roof(26.98,end,26.98,48.2,6.23,ridge,eave,crown,44);
  roof(-5.58,26.98,-5.58,26.98,5.67,ridge,13.73,crown,49);
  roof(start,-6.9,-26.8,-6.9,-35.2,-24.3,eave,crown,38);
  roof(28.3,end,28.3,48.2,-35.2,-24.3,eave,crown,38);
  // Apron side. A high glazed observation bay interrupts the dark folded roof.
  roof(-6.9,28.3,-6.9,28.3,-36.8,-24.3,15.69,crown,48);
  for(const x of [-6.9,28.3]){
    face([[x,eave,-35.2],[x,15.69,-36.8],[x,crown,-24.3]],slate);
    box(x,12.95,-34.86,.28,5.52,3.56,slate);
  }
  for(let i=0;i<18;i++){
    const x=-6.7+i*1.93;
    box(x+.953,15.23,-34.94,1.9,.78,.2,i%3===1?0x4f6365:0x556a64);
    box(x,13.41,-35.15,.09,4.45,.18,metal);
  }
  for(const y of [11.83,14.57,15.55])box(mainX,y,-35.15,35.21,.12,.21,metal);
  box(mainX,15.65,-35.53,35.25,.19,2.6,slate);
  box(mainX,10.4,-35.32,40.56,3.58,3.42,0xccc8bc);
  box(mainX,8.54,-35.32,40.61,.18,3.54,0x797675);
  for(let i=-9;i<10;i++)box(mainX+2.08*i,10.4,-37.06,.029,3.53,.07,zinc);
  for(const [y,v,color] of [[10.29,-37.19,0x4b3837],[10.46,-37.26,0xa92f2c]])
    sign(mainX,y,v,32.1,3.08,'TOKACHI  OBIHIRO',clear,color,PI);
  box(8.5,5.03,-35.26,61.6,1.21,3.81,0xcac8be);
  for(let i=-12;i<=12;i++){
    const x=mainX+2.61*i;
    if(x>38)continue;
    pane(x,7.08,-36.16,2.56,2.85);
    box(x-1.29,7.08,-36.34,.12,2.94,.24,metal);
    box(x,7.71,-36.35,2.59,.081,.2,metal);
    box(x,6.12,-37.13,.062,1.13,.075,zinc);
    if(i%4===0)box(x,2.21,-35.88,.48,4.43,.62,metal);
  }
  box(8.5,6.67,-37.13,61.6,.078,.09,zinc);
  for(let x of [-5.58,26.98]){
    face([[x,eave,6.23],[x,13.73,5.67],[x,crown,ridge]],0x282b34);
    face([[x,11.67,3.39],[x,13.69,3.39],[x,13.73,5.67],[x,eave,6.23]],0x332d2e);
    box(x,12.64,2.11,.15,1.86,2.88,slate);
  }
  for(let [x,X] of [[start,-26.8],[end,48.2]]){
    face([[x,eave,6.23],[x,eave,-35.2],[X,crown,-24.3],[X,crown,ridge]],0x41404b);
    for(let j=1;j<48;j++){
      const v=6.23-41.43*j/48,V=ridge-(24.3+ridge)*j/48;
      face([[x,eave+.02,v],[x,eave+.02,v-.055],[X,crown+.02,V-.055],[X,crown+.02,V]],0x545460);
    }
    box((x+X)*.5,10.63,-14.49,Math.abs(X-x),.23,41.41,0x634d40);
  }
  for(let x of [-20.84,42.24]){
    box(x,10.64,4.74,30.52,.21,2.98,0x634d40);
    box(x,10.77,6.235,30.52,.18,.11,slate);
  }
  box(mainX,13.66,4.33,32.56,.2,2.7,0x312d2e);
  for(let j=0;j<14;j++)box(-4.26+2.297*j,13.53,4.69,.27,.04,.24,0xffefc9);
  box(mainX,10.63,-34.35,93.57,.2,1.68,slate);
  box(mainX,18.42,-13.03,75,.134,22.54,slateLight);
  for(let x=-25.8;x<48;x+=1.23)box(x,18.502,-13.03,.052,.042,22.45,0x676670);
  for(let i=0;i<6;i++)box(3+4*(i%3),18.98,-11-5*Math.floor(i/3),3.47,.92,3.16,zinc);
  for(let u of [-14.5,36])pole(u,-20,18.5,3.59,.05,zinc);

  // Boarding bridges follow terminal OSM ways 424773669 and 796374868.
  function bridge(x,z,x2,z2,fixed){
    const mid=(x+x2)/2, vz=(z+z2)/2, ang=Math.atan2(z2-z,x2-x),len=Math.hypot(z2-z,x2-x);
    const unit=(x2-x)/len, f=(z2-z)/len;
    function beam(l,h,r,w,H,d,col){
      box(x+l*unit-r*f,h,z+l*f+r*unit,w,H,d,col,ang);
    }
    if(fixed){
      beam(len/2,4.405,0,len,.34,5.5,metal);
      for(const side of [-1,1]){
        beam(len/2,5.04,side*2.66,len,.94,.16,metal);
        if(x===42)pane(mid+side*2.73,6.44,vz,len,1.95,-side*PI/2);
        else beam(len/2,6.44,side*2.73,len,1.95,.12,glass);
        beam(len/2,7.04,side*2.75,len,.08,.19,metal);
        beam(len/2,7.91,side*2.66,len,1,.16,metal);
        for(let i=0;i<len;i+=1.64)beam(i,6.44,side*2.76,.08,2,.15,metal);
      }
      beam(len/2,8.56,0,len+.21,.32,5.77,zinc);
      for(let i=4;i<len;i+=9)beam(i,2.12,0,.61,4.24,3.41,metal);
      if(x===42){
        beam(len-.46,2.09,0,5.8,4.18,6.01,0xbabbb5);
        beam(len-.46,8.59,0,5.8,.9,6.01,0xbabbb5);
        for(const side of [-1,1])beam(len-.46,6.19,2.86*side,5.8,4.05,.18,metal)
      }else beam(len-.5,4.52,0,5.8,9.04,6.01,0xbabbb5);
    }else{
      if(x===42)Pier18R.draw(face,false);
      else for(let i=0;i<3;i++){
        const d=len/3;
        beam(d*(i+.5),5.29,0,d+.18,3.29-.15*i,3.36-.21*i,metal);
        beam(d*(i+.5),5.66,0,.6,.82,3.4-.21*i,smoked);
        beam(d*i,5.29,0,.17,3.35-.15*i,3.42-.21*i,zinc);
      }
      if(x===42)beam(len-3.7,1.66,0,.91,2.78,1.74,zinc);
      else beam(len-3.7,2.32,0,.91,3.66,1.74,zinc);
      for(const side of [-1,1])beam(len-3.7,.56,side*1.05,1.28,.98,.62,ink);
      for(let j=0;j<19;j++)beam(len-2.46-.265*j,3.9-.2*j,2,.29,.21,1.05,zinc);
      for(const r of [1.53,2.5]){
        const point=(i,h)=>[x+i*unit-r*f,h,z+i*f+r*unit];
        strut(point(len-2.46,4.91),point(len-7.23,1.31),.057,metal);
        for(let i=0;i<19;i+=3)beam(len-2.46-.265*i,4.41-.2*i,r,.065,1.04,.065,metal);
      }
    }
  }
  for(const [n,x,v,u] of [[1,-64,-86,-102],[2,-32,-32,-45],[3,42,42,26]]) {
    bridge(x,-32,v,-53,true); bridge(v,-53,u,-74,false);
    if(n===3){
      box(u,2.94,-74,3.3,.3,3.28,ink);
      box(u,5.88,-74,3.27,.4,3.28,metal);
      box(u,4.37,-75.54,3.3,2.72,.17,metal);
      box(u+1.54,4.37,-74.86,.17,2.72,1.4,metal);
    }else box(u,5,-74,3.9,3.6,3.9,ink);
    sign(v,7.79,-55.98,2.4,1.6,String(n),'#ffcb40','#242f37',PI);
  }
  // The street canopy is a thin wing supported by tapered, branched metal
  // uprights. All supports stay behind the curb of the through traffic lane.
  box(2.85,4.31,6.79,122.2,.13,4.29,0xb3b3aa);
  box(2.85,4.37,8.903,122.2,.104,.082,0x6a6662);
  box(2.85,4.23,6.94,122.2,.076,.126,bronze);
  strip(2,7.68,123,.51,.139,0xb6a795);
  strip(2,7.94,123,.113,.164,white);
  strip(2,6.33,123,.29,.148,0xe8ba55);
  for(let i=0;i<=17;i++){
    const x=-56.95+i*7.02,v=7.03;
    pole(x,v,.116,2.45,.209,0x947763);
    pole(x,v,.116,.137,.239,brass);
    pole(x,v,2.48,.125,.224,brass);
    for(let dx of [-1,1])for(let dv of [-1,1]){
      strut([x,2.55,v],[x+dx*1.61,4.245,v+dv*1.45],.051,0xc8b59c);
      box(x+dx*1.61,4.181,v+dv*1.45,.18,.113,.245,brass);
    }
    box(x,4.208,v,.061,.079,3.97,0xd0c9b8);
    if(i<17)box(x+3.51,4.207,v,1.11,.073,.275,0xfff2cd);
  }
  // Passenger island with an open section opposite the name lintel.
  for(let [l,r] of [[-60,-24],[33,53]]){
    box((l+r)/2,4.04,14.32,r-l,.163,2.16,metal);
    box((l+r)/2,4.04,15.45,r-l,.21,.11,ink);
    for(let i=l+1;i<=r;i+=6){
      pole(i,14.35,.08,3.96,.117,zinc);
      for(let k of [-1,1])strut([i,3.07,14.35],[i+k*1.09,3.97,14.35],.047,zinc);
    }
  }
  strip(-2.3,14.37,114,.36,.138,0xe7b957);
  for(let v of [13.28,15.45])strip(-2.3,v,114,.092,.147,white);
  for(let i=-58;i<52;i+=2.4){
    if(Math.abs(i+32)<2.34)continue;
    box(i,.48,14.41,.103,.8,.103,zinc);
    box(i,.65,14.41,.11,.124,.11,white);
  }
  for(const [i,label] of [[-43,'空港連絡バス'],[-17,'路線バス'],[10,'タクシー'],[42,'貸切バス']]){
    const bg=label==='タクシー'?0x172127:0x24506a;
    pole(i,7.77,.14,3.72,.069,0x595751);
    box(i,2.01,7.77,.68,1.01,.116,metal);
    rect(i-.29,1.58,i+.29,2.44,7.843,white);
    for(let j=0;j<8;j++)rect(i-.23,1.67+j*.094,i+.23,1.686+j*.094,7.859,j===7?bg:0x83989f);
    pole(i,7.77,2.99,.154,.419,bg);
    box(i,3.53,7.81,3.55,.76,.153,bg);
    const title=label==='タクシー'?'TAXI　タクシー':label;
    sign(i,3.53,7.91,3.51,.714,title,bg);
    sign(i,3.53,7.71,3.51,.714,title,bg,white,PI);
    box(i,3.97,7.81,.12,.22,.15,zinc);
  }
  for(let x of [-28,-21,29,46]){
    box(x,.79,5.52,2.31,.48,.112,0x96745b);
    box(x,.56,5.71,2.34,.078,.48,0x9e7b5d);
    for(let k of [-1,1])box(x+k*.87,.34,5.65,.07,.43,.49,bronze);
  }
  for(const x of [-31.7,54]){
    for(let v=8;v<29;v+=1.04)strip(x,v,3.7,.45,.156,white);
    for(const y of [8,14.1,27.9])for(const dx of [-1.7,1.7])pole(x+dx,y,0,5.18,.095,metal);
    box(x,5.28,18.3,3.74,.24,22.4,metal);
    for(const dx of [-1.86,1.86])box(x+dx,5.19,18.3,.09,.29,22.4,ink);
    for(let v=9;v<28;v+=3.3)box(x,5.121,v,3.63,.11,.088,zinc);
    for(let v of [7.55,13.54,15.29,28.71])strip(x,v,3.49,.41,.174,0xf9bd47);
    for(let v of [10.3,18.43,24.05])line(x-4.33,v-1.63,x-4.33,v+1.63,.331,.161,white);
    for(let dz of [7.14,14.53]){
      pole(x+2.7,dz,.1,2.56,.059,white);
      box(x+2.7,2.37,dz,.075,.67,.67,navy);
      sign(x+2.65,2.37,dz,.65,.65,'△',navy,white,PI/2);
    }
  }
  // Orange no-parking hatching and flexible markers in front of the garage.
  for(const [l,r] of [[-67,-36.2],[-27.8,-4],[22,45],[59,87]]){
    const orange=0xe48642;
    for(const v of [27.33,29.14])line(l,v,r,v,.098,.173,orange);
    for(let x=l;x<r-1.42;x+=1.68)line(x,27.33,x+1.4,29.14,.116,.175,orange);
    for(let x=l+.17;x<r;x+=4.2){
      pole(x,27.92,.15,.099,.17,ink);
      pole(x,27.92,.24,.772,.065,orange);
      for(let y of [.65,.78,.91])pole(x,27.92,y,.062,.067,white);
    }
  }
  // Two-sided taxiway edges and blue runway-link edge fixtures follow
  // sampled source polylines. This is scenery, not aeronautical guidance.
  for(const [kind,ref,p] of surfaces){
    if(kind!=='taxiway'||ref)continue;
    const hw=p[0][0]>490&&p[0][0]<550?5:p[0][0]===-466.8?7.5:11.5;
    for(let j=1;j<p.length;j++){
      const [x,z]=p[j-1],[X,Z]=p[j],len=Math.hypot(X-x,Z-z);
      if(len<25||z> -150)continue;
      const ux=(X-x)/len,uz=(Z-z)/len;
      for(const side of [-1,1]){
        for(let i=3;i<len-2;i+=45){
          const u=x+i*ux+side*(hw-.5)*uz,v=z+i*uz-side*(hw-.5)*ux;
          if(v< -394||v> -225||Math.abs(u)<132&&v> -255)continue;
          box(u,.22,v,.34,.23,.34,zinc);
          box(u,.425,v,.201,.197,.201,0x397bda);
        }
        if(len<85||Math.abs(uz)>.45)continue;
        for(let k of [hw-.45,hw-.88]){
          line(x+12*ux+side*k*uz,z+12*uz-side*k*ux,X-12*ux+side*k*uz,Z-12*uz-side*k*ux,.134,.117,safety);
        }
      }
    }
  }
  for(let u of [-1239.7,-751.8,-1.3,737.4,1236.6]){
    for(let x of [u-15,u+15]){
      box(x,.44,-343,2.68,.89,.29,ink);
      sign(x,.48,-342.83,2.59,.73,'17 – 35',0xb43227,white);
      sign(x,.48,-343.17,2.59,.73,'17 – 35',0xb43227,white,PI);
    }
    for(let j=-9;j<=9;j+=3)box(u+j,.157,-350.81,.21,.059,.21,0xe5533e);
  }
  // Small stop bars, stand shoulders and ground-service equipment.
  for(let [i,x] of [[1,-106],[2,-48],[3,22.5],[5,79.8]]){
    for(let k=0;k<4;k++)strip(x,-71.3-k*1.51,4.9-k*.86,.173,.129,safety);
    for(let dir of [-1,1]){
      for(let j=0;j<5;j++)line(x+dir*20,-112-j*12,x+dir*20,-118-j*12,.186,.127,white);
    }
    box(x,1.05,-53,.11,1.93,.13,ink);
    box(x,2.06,-53,1.27,.97,.21,ink);
    sign(x,2.06,-53.13,1.21,.91,String(i),0xf8c945,0x2f3539,PI);
  }
  // Kerbs, parking ticket machines, accessible bays and staggered shade beds.
  for(let u=2;u<224;u+=32){
    for(let v of [38.5,77.2]){
      strip(u,v,5.89,1.34,.126,0xb4b4a8);
      strip(u,v,5.35,.98,.138,0x8b995b);
      for(let k=-2;k<=2;k++){
        pole(u+k,v,.134,.54,.45,0x5e7948);
        g.disc(...at(u+k,v),.679,.45,0x79904f,8);
      }
    }
  }
  for(let u of [-101.6,-86.6,139.9,153.9]){
    box(u,.78,35.55,.58,1.43,.53,0x175587);
    box(u,1.34,35.55,.62,.39,.57,white);
    box(u,1.34,35.24,.38,.179,.06,ink);
    box(u,.94,35.236,.33,.078,.068,safety);
  }
  for(let j=0;j<3;j++){
    const x=3.1+3.36*j;
    strip(x,32.52,3.26,4.91,.115,0x507898);
    for(let k of [-1,1])line(x+k*1.58,30.1,x+k*1.58,34.94,.1,.122,white);
    g.disc(...at(x,32.42),.125,.69,white,16);g.disc(...at(x,32.42),.13,.54,0x507898,16);
    strip(x,32.47,.98,.11,.138,white);line(x-.44,32.5,x-.44,31.58,.11,.139,white);
    g.disc(...at(x-.44,31.31),.14,.19,white);
  }
  // Reflected vehicle outlines, taxi beacons and plate marks.
  for(let u of [6,12,18]){
    box(u,1.696,10.5,.42,.23,.3,0xe9be40);
    box(u,1.82,10.5,.406,.064,.273,white);
    box(u-2.044,.596,10.5,.032,.207,.43,0x34544d);
  }

  for(let x=-106;x<116;x+=14) strip(x,21.15,7,.16,.152,white);
  for(const x of [-99,-65,-9,30,78,109]){
    strip(x,24,2.7,.21,.156,white);
    plane([[x+2.5,24],[x+.85,23.3],[x+.85,24.7]],.157,white);
  }
  for(const [x,v,t,offset] of [[-100,19,'降車レーン  ↑',-4],[-76,24,'↑  通過・Ｂ駐車場',3],[74,20,'出口  ↑',-4]]){
    pole(x,v+offset,.07,5.42,.12,zinc);
    box(x,5.33,v+offset*.5-Math.sign(offset)*1.25,.23,.22,Math.abs(offset)+2.5,zinc);
    sign(x-.13,4.85,v,4.51,1.15,t,'#125384','#ffffff',PI/2);
  }
  // Public transport, taxi rank and freestanding name pylon.
  function coach(x,v){
    box(x,1.74,v,11.75,3.16,2.48,white);
    box(x,2.32,v,11.88,1.45,2.52,0x254150);
    box(x,1.1,v,11.85,.37,2.54,0x2576aa);
    box(x,1.41,v,11.84,.1,2.55,0xe5aa3d);
    box(x-.2,3.46,v,6.1,.28,1.75,metal);
    for(let i=-5;i<=5;i+=1.5) box(x+i,2.32,v,.11,1.45,2.58,ink);
    for(const dx of [-3.64,3.64]) box(x+dx,.54,v,1.07,1.07,2.6,ink);
    sign(x,1.08,v+1.29,5,.36,'AIRPORT LINER','#2576aa');
    sign(x-5.96,2.71,v,1.82,.37,'帯広駅前','#1f2429','#ffcb6c',PI/2);
    for(const dv of [-.99,.99]) box(x-5.9,.74,v+dv,.06,.35,.35,0xbf4032);
    box(x-5.9,.61,v,.06,.28,.49,0x356347);
  }
  coach(-49,10.45);
  for(const x of [6,12,18]) registerCar13(g,...at(x,10.5),a-PI/2,white,true);
  box(-141,3.5,9,2.1,7,.51,navy);
  sign(-141,4.95,9.3,1.95,1.5,'OBO','#125384');
  sign(-141,3.67,9.3,1.95,.58,'帯広空港','#125384');
  // The completed 2025 garage has two covered levels, including the shared
  // vehicle floor. Keep the deck's surveyed outline and open side ventilation.
  const deck=surfaces.find(r=>r[0]==='deck')[2];
  plane(deck,3.77,0x8f9698);
  plane(deck,7.8,0x525961);
  for(let i=1;i<deck.length;i++) {
    const [u,v]=deck[i-1],[r,q]=deck[i];
    const a=Math.atan2(q-v,r-u),len=Math.hypot(r-u,q-v);
    for(const [y,h,d,col] of [[3.61,.42,.52,0x434751],[4.49,1.51,.38,0x574e46],[7.54,.64,.57,0x474c53],[7.85,.13,.65,zinc]]){
      box((u+r)/2,y,(v+q)/2,len+.09,h,d,col,a);
    }
    for(let j=0;j<6;j++)box((u+r)/2,3.9+j*.23,(v+q)/2,len,.053,.42,0x756760,a);
    const n=Math.ceil(len/7.42);
    for(let j=0;j<n;j++){
      const U=u+(r-u)*j/n,V=v+(q-v)*j/n;
      box(U,3.9,V,.29,7.72,.31,0xd5d6d5);
      if(len<8||v<43&&q<43||u>-29&&r>-29)continue;
      const X=U+(r-u)/n,Z=V+(q-v)/n;
      strut([U,.16,V],[(U+X)/2,3.43,(V+Z)/2],.105,zinc);
      strut([X,.16,Z],[(U+X)/2,3.43,(V+Z)/2],.105,zinc);
      box((U+X)*.5,.47,(V+Z)*.5,len/n,.9,.22,0xb3b5b0,a);
    }
  }
  for(let x=-82.7;x<=-24;x+=.81){
    const L=x< -52.42?42.4:36.2,R=x< -77.2?71.8:x< -27.8?75.7:65.2;
    box(x,7.84,(L+R)/2,.061,.071,R-L,0x757a80);
  }
  for(let x=-79;x<=-29;x+=7){
    box(x,3.76,57,.38,7.51,.4,metal);
    for(let y of [3.25,7.36])box(x,y,57,.21,.29,28.7,zinc);
  }
  box(-31.7,4.39,32.75,3.74,.23,7.19,metal);
  for(const x of [-33.48,-29.92]){
    box(x,4.29,32.75,.15,.3,7.19,ink);
    pole(x,34,.12,4.2,.1,zinc);
  }
  strip(-31.7,32.75,3.7,7.19,.099,0xc4bdad);
  line(-31.7,29,-31.7,36.2,.46,.134,safety);
  // Pedestrian links and information pylons at the covered crossings.
  line(-31.7,6.32,-31.7,7.98,.31,.18,safety);
  for(const [x,v] of [[-34.3,29.8],[51.4,29.6],[-35,5.1],[27,5.64]]){
    box(x,1.29,v,.94,2.5,.31,bronze);
    box(x,2.55,v,1.03,.1,.38,safety);
    sign(x,2.06,v+.163,.88,.73,'↑','#204955',white);
    sign(x,1.52,v+.163,.88,.31,v>20?'旅客ビル':'出発   2F','#204955',white);
    sign(x,.99,v-.163,.88,.48,v>20?'駐車場':'バス','#194b68',white,PI);
    for(let j=0;j<5;j++)box(x,.39+j*.135,v+.16,.76,.11,.02,j%2?zinc:metal);
  }
  for(const [l,r,v] of [[-23,-14,28.9],[16,26,29.2],[72,91,30.3]]){
    box((l+r)/2,.24,v,r-l,.33,1.12,0x9c968a);
    for(let j=l+.62;j<r;j+=1.02){
      pole(j,v,.36,.53,.49,0x546939);
      g.disc(...at(j,v),.9,.5,j%3>1?0x7d9851:0x698448,10);
    }
  }
  for(const x of [-75,-62]){
    box(x,2.98,41.87,4.54,.66,.155,navy);
    sign(x,2.98,41.74,4.5,.59,x===-75?'入口   IN':'出口   OUT',navy,white,PI);
  }
  function spruce(u,v,h){
    if(overRoad(...at(u,v),2.5))return;
    pole(u,v,0,h*.77,.13,0x5a513e);
    for(let j=0;j<6;j++){
      const H=h*(.19+j*.117),r=h*(.207-.022*j);
      const p=i=>{
        const ang=i*PI/6+u+j*.82,R=r*(i%2?.53:1.04+.19*Math.sin(i+u+j));
        return [u+R*Math.cos(ang),H+.16*Math.sin(i*8+u)-R*.139,v+R*Math.sin(ang)];
      };
      for(let i=0;i<12;i++)face([p(i+1),p(i),[u,H+h*.235,v]],j<2?0x385344:i%3?0x466b53:0x577758);
    }
  }
  for(let u=-163;u<-80;u+=6.9)spruce(u,1.9,9.3+2.31*Math.cos(u*2.71));
  for(let u=-138;u<229;u+=7.3)spruce(u,103.4+1.4*Math.sin(u),8.1+2.3*Math.sin(u*7.37));
  // Mark the splitter between OSM ways 177863446 and 177863858.
  plane([[-147.8,85.6],[-143,83],[-137,84.3],[-145.7,89.5]],.154,0x83878a);
  for(let j=0;j<5;j++)line(-147+j*1.35,85-j*.19,-146+j*1.35,89-j*.88,.29,.159,white);
  pole(-139,75,.16,3.7,.09,zinc);
  box(-139,3.22,75,4.82,1.58,.19,navy);
  sign(-139,3.22,75.11,4.69,1.52,'↑  降車レーン\n→   駐車場',navy,white);
  for(let x=-134;x<-70;x+=7.2){
    const z=14+Math.max(0,-x-110)*.42;
    line(x,z-.68,x+1.55,z+.65,.32,.15,white);
  }
  plane(deck,.067,0x7b8284);
  for(let x=-78.5;x<-30;x+=3.5) {
    for(const v of [47,66]){
      line(x,v-2.5,x,v+2.5,.1,.098,white);
      if((x>-59||v===66)&&Math.sin(x*4.71+v)>.18)g.car(...at(x+1.75,v),a);
      line(x,v-2.7,x,v+2.7,.1,3.79,white);
      if(Math.abs(Math.sin(x*12+v))>.45) {
        box(x+1.56,4.4,v,1.87,1.03,4.21,x%4> -2?white:ink);
        box(x+1.56,5.04,v,1.63,.6,2.52,glass);
        box(x+1.56,5.36,v,1.65,.14,2.15,metal);
      }
    }
  }
  sign(-43,4.45,35.86,10.3,1.25,'P    立体駐車場','#175486','#ffffff',PI);
  let k=0;
  function bays(u,v,n,direction=1){
    for(let i=0;i<=n;i++){
      line(u-2.41,v+i*2.65,u+2.41,v+i*2.65,.12,.069,white);
      if(i<n && Math.cos(++k*46.374+u)>.38) g.car(...at(u,v+i*2.65+1.325),a+direction*PI/2);
    }
  }
  for(const u of [-116,-100]){bays(u-2.55,46,10,-1);bays(u+2.55,46,10)}
  for(let i=0;i<15;i++) {
    const u=-5+i*16;
    bays(u-2.48,40.8,13,-1);bays(u+2.48,40.8,13);
    if(i%3===0) {
      pole(u,76.8,0,9.3,.115,zinc);
      box(u,9.34,76.8,2,.24,.65,metal);
    }
  }
  bays(257.4,13,23,-1);bays(269,13,23);
  for(let u=185;u<251;u+=2.65){
    line(u,-20.5,u,-10.9,.12,.069,white);
    if(Math.sin(u*7)>.12) g.car(...at(u+1.32,-18.2),a);
  }
  for(const [u,v,t] of [[-95,35.8,'P   A'],[-1.1,88.9,'出口'],[101,90.4,'出口'],[147,88.1,'P   A'],[247,6,'P   B']]) {
    for(const r of [-2.75,2.75]) box(u+r,1.83,v,.42,3.6,.52,white);
    box(u,3.82,v,6.5,.54,4.7,navy);
    sign(u,3.85,v+2.4,5.8,.62,t,'#125384');
  }
  // Service buildings, cargo and flight training apron.
  for(const [u,v,w,d,h,r] of [[-101,-29.6,52,18.6,8,.035],[-167.4,-20.7,14.6,31,7,0],[-139,-30,9.5,16,5,0],[-215,-20,54,31,8,0],[-550,-22,55,31,11,-.015],[-487,-15,67,20,9,-.4],[-419,-17,73,19,9,.39],[-633,-29,18,31,7,0],[521,-71,28,22,9,0],[84,-20,7.7,11,6,0],[111,-18,45,15,8,.025],[155,-16,31,17,8,.025]]) {
    box(u,h/2,v,w,h,d,metal,r);
    box(u,h+.21,v,w+.8,.42,d+.8,zinc,r);
    for(let j=0;j<Math.floor(h/3);j++){
      const offset=d/2+.07;
      box(u-offset*Math.sin(r),2.4+3*j,v+offset*Math.cos(r),w*.84,1.03,.18,glass,r);
    }
  }
  for(let i=0;i<5;i++) box(-234+i*9,2.82,-35.6,7.5,5.45,.3,0xb74e3e);
  strip(-550,-55,54,34,.061,0xb1b2a9);
  for(let x=-572;x<=-527;x+=9) box(x,3.78,-38.12,8.7,7.6,.82,0x61768a);
  for(let x=-583;x<=-500;x+=20){
    box(x,1.45,-89,1.25,1.45,8.2,white);
    box(x,1.89,-87.8,1.34,.9,1.65,glass);
    box(x,2.44,-88,10.52,.25,1.78,white);
    box(x,2.1,-92.2,3.75,.18,1.14,metal);
    box(x,2.89,-92.27,.21,1.78,1.13,navy);
    for(const dx of [-.68,.68]) box(x+dx,.51,-88,.2,.75,1.3,ink);
  }
  // Hexagonal air traffic control tower at OSM way 796374870.
  function tower(y1,y2,r1,r2,col) {
    for(let i=0;i<6;i++){
      const p=(i,y,r)=>[-96+r*Math.cos(i*PI/3),y,-33+r*Math.sin(i*PI/3)];
      face([p(i,y1,r1),p(i+1,y1,r1),p(i+1,y2,r2),p(i,y2,r2)],col);
      if(r2>0) face([p(i,y2,r2),p(i+1,y2,r2),[-96,y2,-33]],col);
    }
  }
  tower(7,23,6,5,metal); tower(23,25,5,7.1,ink); tower(25,28.5,6.5,7.35,glass);
  tower(28.5,29.5,7.95,7.95,ink);
  pole(-96,-33,29.5,6,.1,white);
  for(let i=0;i<6;i++){
    const t=i*PI/3;
    pole(-96+6.69*Math.cos(t),-33+6.69*Math.sin(t),24.8,4,.17,ink);
  }
  // Two parked short-haul aircraft. Fuselages and engines use axial sections.
  function aircraft(x,z,livery){
    const part=(u,y,v,w,h,d,col)=>box(x+u,y,z+v,w,h,d,col);
    const panel=(p,col)=>face(p.map(([u,y,v])=>[x+u,y,z+v]),col);
    function hull(x0,y0,rings,n) {
      const p=([v,r,h],i)=>[x0+r*Math.cos(i*2*PI/n),y0+h+r*Math.sin(i*2*PI/n),v];
      for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++) {
        const A=rings[j-1],B=rings[j];
        panel([p(A,i),p(A,i+1),p(B,i+1),p(B,i)],B[3]);
      }
    }
    hull(0,3.65,[[18.5,.06,-.55],[17.4,1.24,-.37,white],[15.3,1.87,-.1,white],[12.8,1.98,0,white],[-11,1.98,0,white],[-16,1.05,.37,metal],[-20,.15,1,white]],14);
    for(const h of [-1,1]) {
      const f=(p,col)=>panel(p.map(([u,y,v])=>[u*h,y,v]),col);
      f([[1.5,2.7,3.7],[17.5,3.72,-5.3],[17.45,3.72,-6.65],[1.5,2.7,-4]],metal);
      f([[1.5,2.7,-4],[17.45,3.72,-6.65],[17.45,3.57,-6.65],[1.5,2.38,-4]],zinc);
      f([[17.5,3.72,-5.3],[17.45,3.72,-6.65],[18.3,5.6,-7.3],[18.27,5.6,-6.65]],livery);
      f([[0,4.5,-14.5],[6.8,5.2,-18.5],[6.8,5.2,-19.5],[0,4.5,-18.5]],metal);
      hull(h*5.75,2.34,[[3.1,.05,0],[3.1,.98,0,ink],[3.1,1.11,0,metal],[2.65,1.17,0,white],[0,1,0,livery],[-1,.73,0,ink]],10);
      part(h*2.6,1.2,-1,.29,2.2,.42,zinc);
      part(h*2.6,.64,-1,1.4,1.19,1.33,ink);
      for(let i=-10;i<=12;i+=1.05) part(1.97*h,4.06,i,.06,.35,.21,ink);
      f([[0,4.09,17.61],[1.71,4.11,15.62],[1.35,4.85,15.52],[0,4.73,16.62]],ink);
      f([[.13,5,-10],[.13,11.8,-17.3],[.13,11.76,-19.25],[.13,4.7,-18.9]],livery);
      f([[.145,7,-14],[.145,9.5,-16.6],[.145,9,-18.1],[.145,7.5,-16.9]],white);
    }
    part(0,1.16,13,.26,1.7,.26,zinc);part(0,.54,13,.92,.95,.95,ink);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(panes,3));
  geometry.computeVertexNormals();
  const skin=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:glass}));
  skin.name='OBO · Apron glass';skin.position.set(1024,ground(1024,20860),20860);
  skin.rotation.y=-a;g.curtainWall=skin;
  aircraft(-48,-87,0x227491);aircraft(22.5,-87,0xb34438);
}
