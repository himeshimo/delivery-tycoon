// Obihiro's station forecourts, 0.1.3. x/z in metres, north = -z.
// Historical GSI outlines are immutable. Exclude the old Nagasakiya volume
// and its attached roofs from the live city, including the far LOD.
function stationRetired13(i){
  return i===75195||i===75196||i===75201||i===75204;
}
// OSM ways 327016567 & 327364008. Centre of the paired ramps, dimensioned
// from both road centrelines. The approaches fan apart at the south end.
function stationRampAxis12(z){
  return 200 + .044*(z-138.4) - .54*Math.max(0,z-160.2);
}
function stationRamp12(x,z){
  if(z<137.8||z>175.8||Math.abs(x-stationRampAxis12(z))>=5.14)return 0;
  return Math.min(0,(z-175.8)*.115);
}
function stationStops12(){
  return [
    ['帯広駅 西通り北口','OBIHIRO WEST · NORTH',[182,39,119,149,4,188],[162,1.97,161,149,7.6,187]],
    ['帯広駅 東通り南口','OBIHIRO EAST · SOUTH',[124,49,343,194,4,257],[152.6,1.97,293.4,194.3,7.6,257]],
    ['帯広駅 西通り南口','OBIHIRO WEST · SOUTH',[61,42,293,131,4,218],[125.64,1.97,244,129,6.4,218]],
    ['帯広駅北 地下駐車場','NORTH ROTARY',[202,35,94,190,1,164],[188.6,1.96,183.9,200.1,1.9,158]]
  ]
}

// Obihiro station. Metres in the common city grid. The local u axis follows
// the north wall from 西通り to 東通り. Footprints, platforms and stops are
// OSM-derived. Canopy alignments also follow the GSI building outlines.
// Exterior finishes, heights, furniture and vehicles are approximations.
function obihiro(g){
  const S=local(g,149.01,188.42,.553889);
  const iron=0x445461, gun=0x2c3b44, white=0xf6f6ef, concrete=0xb6b8b4,
        alloy=0xb4c2c6, pearl=0xd7dede, pane=0x4b7080, jade=0x048351, gold=0xf3c14d;
  const pos=(u,y,v)=>{const [x,z]=S.point(u,v);return [x,y,z]};
  const {PI,sin,cos,atan2,hypot}=Math;
  const path=(pts,w,y,c)=>{for(let i=1;i<pts.length;i++)g.line(...pts[i-1],...pts[i],w,y,c)};
  const plinth=(q,c,y=.14)=>{
    g.poly(q,y,c,c===paver?12:-1);
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i],[X,Z]=q[(i+1)%q.length];
      g.face([[x,0,z],[X,0,Z],[X,y,Z],[x,y,z]],concrete);
    }
  };
  const paver=0xb6b4ad, darkPaver=0x928e85;
  const axis=.553889;

  // Former south-side department store. Only the development site is
  // represented; the hotel project is not modelled as a completed building.
  const site=[[-85,129],[-138,191],[-150,204],[-146,249],[-60,323],[19,231],[-49,153]];
  g.poly(site,.052,0xa79c87,1);
  for(let i=0;i<site.length;i++){
    const [x,z]=site[i],[X,Z]=site[(i+1)%site.length];
    const L=hypot(X-x,Z-z),a=atan2(Z-z,X-x),F=local(g,x,z,a);
    const n=Math.ceil(L/3.6),w=L/n;
    for(let j=0;j<n;j++){
      if(i===4&&j>=7&&j<10)continue;
      F.box((j+.5)*w,1.04,0,w-.028,2.12,.117,j%5?0xd3dadb:0xc9d2d4,14);
      F.box((j+.5)*w,.41,0,w,.19,.124,0x436883);
    }
  }

  // Brick end walls and deep vertical fins facing the north square. Keep
  // the GSI corner, office datum and number of storeys of outline 74516.
  const bankShell=GSI.b[74516][1],bankShape=unpack(bankShell);
  const [bankX,bankZ]=bounds(bankShell);
  const [bankH]=window.plinth(bankX,bankZ,bankShape);
  const previousOffset=g.offset;
  g.offset=()=>bankH;
  const B=local(g,230.6,230.6,atan2(-38.2,23.5)),len=hypot(38.2,23.5);
  const brick=0x865f50;
  B.box(len/2,8.67,-.326,len,10.37,.341,brick,13);
  for(let u of [1.7,len-1.7])B.box(u,6.93,-.634,3.47,13.92,.673,brick,13);
  for(let i=0;i<17;i++){
    const span=(len-7)/17,u=3.5+(i+.5)*span;
    B.box(u,8.72,-.508,span-.28,9.55,.165,0x58747d,15);
    for(let y of [6.91,10.18])B.box(u,y,-.65,span-.25,.63,.14,0x473b36,14);
    B.box(u-span*.5,8.67,-.759,.37,9.69,.853,0x8e7664,13);
    if(i%2===0)B.box(u-span*.5,1.8,-.96,.471,3.68,.48,0x715a4d,13);
  }
  B.box(len/2,3.68,-1.09,len-6,.32,1.56,0xb1b0a3,14);
  B.box(len/2,13.87,-.29,len+.56,.22,1.97,0xc4c8bf,14);
  B.box(len-4.66,3.8,-1.68,.37,4.29,1.26,0x105386);
  for(let side of [-1,1]){
    const point=B.point(len-4.66+side*.199,-1.68);
    g.sign(point[0],3.77,point[1],.93,4.13,atan2(-38.2,23.5)+side*PI/2,'北\n洋\n銀\n行',0x105386,white);
  }
  g.offset=previousOffset;

  // Two island platforms, mapped edges, tactile strips and shallow continuous
  // barrel canopies. Kept clear of all four independently drawn track centres.
  const platforms=[
    [[73.47,171.38],[97.06,188.39],[122.5,205.4],[210.8,260.05],[234.76,273.54],[265.73,289.63],[267.79,285.7],[110.69,189.27],[76.22,167.61]],
    [[81.22,160.52],[115.18,183.51],[249.75,266.1],[270.89,277.68],[273.7,273.48],[84.16,155.86]]
  ];
  for(let k=0;k<2;k++){
    const p=platforms[k],v=k?10.1:24.3;
    stationDeck15(g,S,p,v);
    for(let j=0;j<p.length;j++){
      const [x,z]=p[j],[X,Z]=p[(j+1)%p.length];
      g.face([[x,7.7,z],[X,7.7,Z],[X,9.4,Z],[x,9.4,z]],0x8e9498);
    }
    for(let j=-49;j<135;j+=9){
      if(j>=13&&j<=61)continue;
      S.box(j,11.53,v,.23,4.26,.23,iron);
      S.box(j,13.49,v,.19,.24,7.9,iron);
      S.box(j,9.63,v,.48,.48,.48,concrete);
      S.box(j,9.895,v,.43,.05,.43,iron);
      S.box(j,9.43,v,.64,.054,.64,0x74736e);
      for(const side of [-1,1]){
        S.box(j,10.14,v+side*.122,.18,.32,.018,0xe6b64d);
        S.box(j,13.36,v+side*.6,.17,.09,1.22,iron);
        S.box(j,13.19,v+side*.31,.15,.27,.52,iron);
      }
    }
    for(let j of [-33,0,67,124]){
      // Use the suspended K31 board at u=73.55 near the escalators.
      // The legacy plate at u=67 cut through the double-sided clock.
      if(j!==67){
        S.box(j,11.68,v,3.4,1.05,.12,gun);
        S.sign(j,11.68,v+.071,3.35,.98,'お び ひ ろ',white,gun);
        S.sign(j,11.68,v-.071,3.35,.98,'お び ひ ろ',white,gun,true);
        S.box(j,11.32,v,3.35,.15,.16,jade);
      }
      // Two independent faces of the same bench. The two central
      // modules receive a timber topper in station16/platform.js.
      if(typeof Seats19R2!=='undefined')Seats19R2.register({
        id:'k31:'+v+':'+j, title:'ホーム', origin:S.point(j+4.55,v), yaw:axis,
        count:5, pitch:.596, floor:9.4, height:j===0||j===67?.5725:.5305,
        offset:.31, clearance:1.14, both:true
      });
      for(let k=-2;k<=2;k++){
        const x=j+4.55+k*.596;
        S.box(x,9.863,v,.562,.135,1.08,0x547e91);
        S.box(x,10.15,v,.548,.59,.132,0x638896);
        S.box(x,9.609,v,.092,.438,.92,iron);
      }
    }
    // GSI ortho at 25 m grid spacing. Roof ends differ slightly between islands.
    const west=k?-62:-65,east=k?139:131;
    for(let j=-5;j<5;j++){
      const a=j*.975,b=a+.975,ha=14.81-.045*a*a,hb=14.81-.045*b*b;
      g.face([pos(west,ha,v+a),pos(west,hb,v+b),pos(east,hb,v+b),pos(east,ha,v+a)],j%2?0x81a69d:0x8aac9e);
      for(let u of [west,east])g.face([pos(u,13.49,v+a),pos(u,13.49,v+b),pos(u,hb,v+b),pos(u,ha,v+a)],white);
      for(let u=west+1.3;u<east;u+=2.52)g.face([pos(u,ha+.033,v+a),pos(u,hb+.033,v+b),pos(u+.067,hb+.033,v+b),pos(u+.067,ha+.033,v+a)],0x4c7872);
    }
    for(let d of [-4.85,4.85])S.box((east+west)/2,13.64,v+d,east-west,.27,.14,pearl);
    for(let u of [-13,103]){
      S.box(u,10.55,v,10,2.32,3.5,0xffffff,6);
      S.box(u,11.78,v,10.38,.24,3.8,alloy);
    }
  }

  // Separate the two station-crossing passageways from the retail blocks.
  // The v=0 wall is on the north. In local elevation coordinates +x is to a
  // pedestrian's right on either forecourt and +d projects toward the viewer.
  const titanium=0xa1acb7, joint=0x55616c, mirror=0x324855, frame=0x8e9ca5,
        slab=0x666365, rail=0xa0a8ac, blade=0xd0d5d5;
  for(const [a,b] of [[-51,-8.15],[82.55,165.1]]){
    S.box((a+b)*.5,3.82,17.25,b-a,7.64,34.5,0xd4dbd9,8);
  }
  concourse15(g,S);
  platformOpen16(g,S,platforms);
  const facade=(side,center)=>{
    const v=side<0?0:34.5;
    const U=x=>center+side*x,D=d=>v+side*d;
    const P=(x,y,d)=>pos(U(x),y,D(d));
    const B=(x,y,d,w,h,depth,col,tex=-1)=>S.box(U(x),y,D(d),w,h,depth,col,tex);
    const F=(seq,col,t=-1,du=1,dv=1)=>g.face(seq.map(a=>P(...a)),col,t,du,dv);
    const sheet=(x1,y1,x2,y2,d,c,t=-1,du=1,dv=1)=>F([[x1,y1,d],[x2,y1,d],[x2,y2,d],[x1,y2,d]],c,t,du,dv);
    const bar=(x,y,X,Y,d,w,col)=>{
      let l=hypot(X-x,Y-y),dx=(Y-y)/l*w/2,dy=(x-X)/l*w/2;
      F([[x+dx,y+dy,d],[X+dx,Y+dy,d],[X-dx,Y-dy,d],[x-dx,y-dy,d]],col);
    };
    const sig=(x,y,d,w,h,t,bg,fg)=>S.sign(U(x),y,D(d),w,h,t,bg,fg,side<0);
    const mast=(x,d,y,h,r,c,n=10)=>g.pole(...S.point(U(x),D(d)),y,h,r,c,n);
    const main=center===74.4,pass=center===0||center===74.4, span=11.94,
      front=pass?2.24:1.13,peak=pass&&main?17.92:pass?17.61:16.55,
      sky=13.53,low=9.34;
    // Deep silver fins and a glazed slot between paired sloping parapets.
    B(0,8.83,front-.83,span*2,1.97,1.37,frame);
    B(0,11.8,front-.69,span*2,3.95,.91,mirror);
    B(0,13.1,front-.212,1.04,7.19,.1,0x85a7b9);
    B(0,12.25,front-.144,1.02,2.03,.044,0x7894a2);
    for(let half of [-1,1]){
      const q=.52,step=(span-q)/10,yAt=x=>peak-(x-q)*(pass?.156:.114);
      for(let j=0;j<10;j++){
        const a=q+step*j,b=a+step,x=half*a,X=half*b;
        const shade=[0x9da9b6,0xa1acb8,0xa6b2bd,0x9eacb8][(j+(half===1?2:0))%4];
        F([[x,sky,front],[X,sky,front],[X,yAt(b),front],[x,yAt(a),front]],shade,10);
        if(yAt(b)>16.38) sheet(x,15.99,X,16.01,front+.006,0x859096);
        F([[x,yAt(a),front],[X,yAt(b),front],[X,yAt(b),front-1.17],[x,yAt(a),front-1.17]],alloy);
        bar(x,yAt(a),X,yAt(b),front+.025,.067,blade);
        sheet(x-.019,sky,x+.019,yAt(a),front+.014,joint);
        // Two rows of smoked-glass transoms plus the reflected sky band.
        const tint=[0x436878,0x4a7285,0x50768a,0x47738a][j%4];
        sheet(x,low,X,sky,front-.154,tint,15);
        sheet(x,low+.27,X,low+1.11,front-.131,mirror,15);
        sheet(x,sky-.77,X,sky,front-.124,0x99b6c3,15);
        if(j===0||j===9)bar(x,sky-.7,X,low+1.22,front-.102,.055,0x668999);
        sheet(x,sky-1.07,X,sky-1.02,front-.11,0x98b1be);
        sheet(x,low+.29,X,low+.38,front-.116,0x77898d);
        if(j%2===0)bar(x,sky-.23,X,sky-.73,front-.091,.075,0x355369);
        B(x,11.44,front-.02,.084,4.22,.23,0x7b8c91);
        sheet(x-.03,low,x+.012,sky,front+.099,pearl);
        if(!pass)sheet(x-.015,4.36,x+.015,low,front+.021,joint);
      }
      for(let x of [half*span,half*q]){
        const y=yAt(Math.abs(x));
        F([[x,sky,front],[x,sky,front-1.17],[x,y,front-1.17],[x,y,front]],joint);
        B(x,11.44,front-.018,.094,4.22,.24,frame);
        B(x,(sky+y)*.5,front,.052,y-sky,.095,joint);
      }
      for(let y of [low,low+.96,sky-.82,sky])B(half*(span+q)*.5,y,front,span-q,.078,.135,rail);
      B(half*(span+q)*.5,low-.086,front,span-q,.087,.19,0x424b51);
    }
    for(let y of [10,11.1,13.55,14.46,16.31])B(0,y,front-.031,1.18,.074,.31,iron);
    B(0,8.88,front-.42,span*2,.85,.8,titanium,10);
    for(let j of [-1,1])B(j*(span-.23),8.22,front-.76,.51,2.86,1.42,joint);
if(!pass){
      // Recessed stair glazing and buff aggregate courses below the tracks.
      B(0,8.37,front-.44,span*2,1.81,.89,titanium,10);
      B(0,7.55,front-.42,span*2,.14,.9,iron);
      B(0,6.59,.13,span*2,1.89,.26,0x80939b,15);
      B(0,4.21,.17,span*2,2.98,.34,0x8a7770,11);
      for(let y of [2.81,4.18,5.62])B(0,y,.365,span*2,.045,.08,0x574b49);
      for(let i=-10;i<10;i++){
        let x=i*span/10;
        B(x,6.59,.32,.06,1.91,.14,alloy);
        sheet(x,5.7,x+.038,7.46,.4,pearl);
        sheet(x,7.58,x+.025,9.32,front+.03,joint);
        if(i%5===0){
          B(x,3.79,.392,.437,7.58,.43,0xc2b8ac,11);
          B(x,3.85,.636,.097,7.17,.085,0x9e6255,13);
          B(x,1.31,.552,.49,2.62,.24,slab);
        }
      }
      for(let i=-2;i<2;i++){
        let x=span*(i+.5)/2;
        if(side<0||center===-24.8||center===99.2){
          B(x,1.43,.19,5.46,2.71,.3,0x355265,15);
          B(x,.43,.372,5.51,.71,.18,0x797371,11);
          B(x,2.48,.39,5.57,.051,.12,alloy);
          for(let j=-2;j<=2;j++)B(x+j,1.71,.41,.068,2.05,.1,alloy);
        }else{
          B(x,1.49,.12,5.57,2.71,.43,0x887568,13);
          B(x,2.38,.37,5.51,.69,.1,0x829599,15);
          for(let j=-3;j<3;j++)B(x+j*.91,2.39,.44,.055,.66,.08,alloy);
          for(let j of [-1,1])B(x+j*2.48,1.1,.383,.52,1.87,.13,0xacc1bb,6);
          if(i===1){
            B(x,1.49,.516,4.14,2.74,.2,0x526b6e,15);
            for(let j=-2;j<=2;j++)B(x+j,1.39,.673,.076,2.67,.16,pearl);
            for(let j=-2;j<2;j++){
              const a=x+j,b=a+.5;
              F([[a,2.31,1],[b,2.94,1],[a+1,2.31,1]],0xe1d3c2);
              F([[a,2.31,1],[b,2.94,1],[b,2.94,.43],[a,2.31,.43]],alloy);
              F([[a+1,2.31,1],[b,2.94,1],[b,2.94,.43],[a+1,2.31,.43]],0x9c8e71);
            }
          }
        }
      }
      if(side<0&&(center===-24.8||center===99.2)){
        B(0,3.84,.73,9.2,1.04,.24,iron);
        sig(0,3.84,.861,9.08,.94,'ESTA   エスタ帯広',jade,white);
      }
      return;
    }
    const bay=main?8.15:4.42;
    for(let s of [-1,1]){
      let x=s*(bay+span)/2,w=span-bay;
      B(x,4.59,front*.5,w,9.18,front,titanium,10);
      B(x,.535,front*.52,w,1.07,front*1.04,slab,11);
      for(let y of [1.1,3.51,6.15,8.72])sheet(x-w*.5,y-.014,x+w*.5,y+.014,front+.028,joint);
      const count=main?3:6;
      for(let n=1;n<count;n++){
        let p=x-w*.5+w*n/count;
        sheet(p-.018,1.08,p+.018,9.25,front+.031,joint);
        sheet(p+.019,1.09,p+.039,9.25,front+.039,0xcad0d2);
      }
      B(s*(bay+.05),3.62,.22,.19,7.24,4.06,slab,11);
      B(s*(bay-.082),2.42,-1.52,.16,4.84,.81,iron);
      B(s*(bay-.334),2.55,.315,.58,5.1,3.73,0x786c62,11);
      if(!main){
        for(let y of [.96,2.13,3.3,4.47]) B(s*(bay-.334),y,.314,.596,.028,3.764,0x4c4c50);
      }
      mast(s*(bay+.83),front+.94,.16,.79,.076,iron);
      mast(s*(bay+.83),front+.94,.77,.069,.079,blade);
    }
    B(0,8.85,front-.46,bay*2,.87,.94,titanium,10);
    for(let j=-6;j<=6;j++){
      const u=bay*j/7;
      sheet(u-.016,8.43,u+.016,9.29,front+.034,joint);
    }
    B(0,8.33,front-.4,bay*2,.14,.97,iron);
    B(0,7.09,front-.641,bay*2,2.47,.16,0x385566,15);
    for(let j of [-2,-1,0,1,2])B(j*(bay/2.5),7.15,front-.467,.063,2.32,.18,iron);
    B(0,5.66,front-.45,2*bay,1.37,.92,0x877971,11);
    B(0,5.03,front-.382,bay*2,.093,.84,0x484040);
    if(main){
      const h=x=>5.04-.91*(x/bay)**2;
      for(let i=0;i<20;i++){
        let x=-bay+i*bay*.1,X=x+bay*.1,H=h(x),K=h(X);
        F([[x,H,front-.38],[X,K,front-.38],[X,5.09,front-.38],[x,5.09,front-.38]],0x676667,10);
        F([[x,H,front-.38],[X,K,front-.38],[X,K,-1.77],[x,H,-1.77]],0x49443f);
        bar(x,H,X,K,front-.34,.072,0xb1afb0);
      }
      for(let x of [-6,-3,0,3,6])g.disc(...S.point(U(x),D(.41)),h(x)-.055,.118,0xffe8c8,10);
    }else{
      B(0,4.91,.26,bay*2,.29,3.82,0x514d4b);
      B(0,4.71,.21,bay*2,.104,3.61,0x37302a);
    }
    // Two layers of glazing and contrasting metal reveals at the wind lobby.
    // Leave a clear centre slit through both leaves of each wind lobby.
    const opening=2*(bay-.46)/(main?12:8);
    for(let s of [-1,1])B((bay+opening)*.5*s,2.59,-2.18,bay-opening,5.1,.19,0x22333a);
    B(0,3.926,-2.18,2*opening,2.428,.19,0x22333a);
    // Inward face of the vestibule, including the passage-name lightbox.
    const inner=(x,y,w,h,c)=>B(x,y,-2.313,w,h,.058,c);
    for(const s of [-1,1]){
      const x=(bay+opening)*.5*s;
      inner(x,1.484,bay-opening,2.57,0x597079);
      inner(x,1.234,bay-opening,.116,pearl);
      inner(x,3.606,bay-opening,1.52,0x41545d);
      for(let p=opening;p<bay;p+=opening)B(p*s,2.34,-2.37,.105,4.26,.085,rail);
    }
    inner(0,2.76,bay*2,.132,iron);
    B(0,3.48,-2.48,2.95,.777,.24,gun);
    S.sign(center,3.48,D(-2.609),2.872,.684,main?'東通り出口':'西通り出口',gold,gun,side>0);
    const count=main?12:8, width=2*(bay-.46)/count;
    for(let i=0;i<count;i++){
      const x=(i-count/2)*width,X=x+width,d=i%3===1?-1.78:-1.85;
      if(i===count/2-1||i===count/2){
        sheet(x,2.74,X,4.74,d,0x394e58,15);
        B(i<count/2?x:X,2.49,d+.082,.069,4.79,.15,rail);
        if(i===count/2)B(0,3.69,d+.082,.069,2.01,.15,rail);
        continue
      }
      sheet(x,.17,X,2.59,d,i%3?0x263747:0x0f1d25,i%4===1?-1:15);
      sheet(x,.35,X,1.01,d+.03,0x627176,15);
      sheet(x,.26,X,.36,d+.04,alloy);
      sheet(x,2.74,X,4.74,d,i%2?0x25384a:0x394e58,i%3?15:-1);
      if(i%2)bar(x,2.72,X,4.67,-1.61,.091,blade);
      else bar(x,4.67,X,2.72,-1.61,.091,blade);
      sheet(x+.066,1.04,X-.045,1.1,d+.05,0x92a6a5);
      if(i%2)sheet(x+.09,1.78,X-.25,1.86,d+.064,0x6f8489);
      if(i%3===1)sheet(x+.2,1.46,x+.28,2.07,d+.071,0x5b737d);
      B(x,2.49,d+.082,.069,4.79,.15,rail);
      if(i%3){
        B(x+.091,1.32,-1.582,.041,.81,.076,alloy);
        sheet(x+.05,1.22,X-.04,1.31,-1.58,0xe6eded);
        sheet(x+.19,1.9,x+.39,2.04,-1.58,jade);
      }
    }
    for(let x of [-1,1])for(let j of [-1.48,-.52,.51,1.49]){
      const xx=j*(bay-.41)*.48;
      B(xx,4.61,x*.69,.378,.037,.123,0xffebc2);
      B(xx,2.9,-1.558,.47,.048,.065,0xf5eab6);
    }
    B(0,2.64,-1.519,bay*2,.19,.33,rail);
    B(0,2.78,-1.52,bay*2,.076,.26,blade);
    B(0,.185,-1.47,bay*2,.044,.65,rail);
    if(main){
      const m=side<0?2.81:-2.81;
      mast(m,.36,.12,4.93,.698,0x61534a,24);
      for(let y of [.24,1.21,2.21,3.21,4.21,4.85])mast(m,.36,y,.036,.706,0x392f2b,24);
    }

    if(main){
      let clear=typeof signmat!=='undefined'&&signmat.alphaTest>0?'rgba(0,0,0,0)':titanium;
      // Raised bilingual station name and suspended clock on the split ridge.
      for(let [x,w,t,c] of [[side<0?-5.87:1.92,1.54,'JR',0x50ba46],[side<0?-2.86:4.76,3.97,'帯 広 駅',0x1a2834],[-side*4.44,6.91,'OBIHIRO STATION',0x1c2937]]){
        if(clear!==titanium)sig(x+.03,14.128,front+.044,w,1.12,t,clear,0x586270);
        sig(x,14.18,front+.145,w,1.12,t,clear,c);
      }
      const Y=16.21,ring=(r,d,col)=>{
        for(let i=0;i<40;i++){
          let a=i*PI/20,b=a+PI/20;
          F([[0,Y,d],[cos(a)*r,Y+sin(a)*r,d],[cos(b)*r,Y+sin(b)*r,d]],col);
        }
      };
      for(let i=0;i<40;i++){
        const p=(n,d)=>[1.254*cos(n*PI/20),Y+1.254*sin(n*PI/20),d];
        F([p(i,front-.09),p(i+1,front-.09),p(i+1,front+.39),p(i,front+.39)],alloy);
      }
      ring(1.257,front+.398,iron);ring(1.223,front+.42,white);
      for(let i=0;i<12;i++){
        const a=PI*i/6;
        bar(.84*sin(a),Y+.84*cos(a),1.135*sin(a),Y+1.135*cos(a),front+.453,i%3?.094:.126,0x121d28);
      }
      bar(-.75,Y+.094,.16,Y-.012,front+.485,.132,gun);
      bar(-.09,Y-.019,.946,Y+.124,front+.508,.095,0x18242e);
      ring(.102,front+.527,gun);
      if(side>0)return;
      // Locally drawn tourism and ticket banners in the real sign recess.
      B(0,7.03,front+.038,bay*2,1.13,.15,0xe1e3de);
      sig(-5.82,7.03,front+.125,4.48,1.01,'JR北海道',0xf2de67,gun);
      sig(-.84,7.03,front+.125,5.58,1.01,'お先にトクだ値',white,0x12755e);
      sig(4.97,7.03,front+.125,6.02,1.01,'札幌  ↔  帯広',0xe7f0ee,0xb92432);
      B(-.36,5.98,front+.063,12.74,1.02,.148,white);
      sig(-.36,5.98,front+.153,12.64,.96,'ようこそ    十 勝 へ',0xd6edf0,0x264569);
      for(let k of [-1,1])for(let n=0;n<5;n++){
        let x=-.36+k*(4.18+n*.42);
        sheet(x-.22,5.51,x+.22,5.69+.116*sin(n*1.61),front+.183,n%2?0x67a058:0x8cb357);
      }
}else{
      const clear='rgba(0,0,0,0)';
      sig(-1.44,5.65,front+.17,1.13,.704,'JR',clear,0x58c047);
      sig(.89,5.65,front+.165,3.03,.659,'帯  広  駅',clear,0x262d34);
      const dir=side<0?1:-1;
      B(dir*6.43,5.53,front+.161,2.95,1.39,.31,0x45454a);
      sig(dir*6.43,5.53,front+.33,2.86,1.31,'帯広駅\n西 通 り',0xf4f0e9,0x433d3a);
      sig(dir*3.02,4.92,front+.09,2.12,.58,'JR 北海道',0xf1ece4,0x41404c);
      B(dir*5.71,1.24,front+.61,.84,.86,.57,0xc72c21);
      mast(dir*5.71,front+.61,.15,.77,.101,0x9d3124);
      B(dir*5.71,1.67,front+.61,.876,.056,.617,0xff6842);
      for(let s of [-1,1]){
        B(dir*5.71+s*.188,1.42,front+.92,.324,.151,.064,alloy);
        B(dir*5.71+s*.188,1.42,front+.96,.293,.071,.04,gun);
      }
      sig(dir*5.71,1.128,front+.922,.62,.312,'〒',0xc6291f,white);
      B(-dir*5.8,1.33,front+.56,.54,1.78,.64,0x4c5960);
      B(-dir*5.8,2.21,front+.56,.565,.26,.647,0x76939b);
    }
  };
  // West elevation at the Nishi 3-jo underpass. The station block stops
  // short of the roadway. A separate open span carries trains farther west.
  S.box(-44.1,14.78,17.28,13.8,.18,34.56,0xc1c6ca,10);
  S.box(-51.04,3.85,17.31,.13,7.7,34.76,0xbac2c9,10);
  S.box(-51.04,14.12,17.31,.13,1.56,34.76,0xbac2c9,10);
  for(let k of [-1,1]){
    const v=k<0?-.055:34.555;
    S.box(-44.08,7.54,v,13.84,14.78,.21,0xb5bec3,10);
    for(let i=0;i<=9;i++) S.box(-50.9+i*1.49,7.62,v+k*.12,.024,14.41,.03,0x838e95);
    S.box(-46.27,10.41,v+k*.19,9.39,1.36,.09,0x849aa8,15);
    for(let i=0;i<=8;i++)S.box(-50.96+i*1.17,10.41,v+k*.26,.061,1.44,.082,frame);
    for(let h of [9.71,10.27,11.1])S.box(-46.27,h,v+k*.31,9.46,.069,.064,alloy);
    S.box(-44.08,.51,v+k*.21,13.81,.98,.47,slab,11);
  }
  for(let side of [-1,1]){
    for(let u=-37.2;u<=160;u+=24.8){
      let v=side<0?0:34.5;
      S.box(u,11.34,v+side*.49,1.05,8.93,.34,0x698592,15);
      for(let y of [7.4,8.55,9.34,12.62,13.53,15.06])S.box(u,y,v+side*.7,1.15,.071,.19,iron);
    }

  };
  for(let side of [-1,1]){
    for(let u=-24.8;u<=148.81;u+=24.8){
      // Standardise centre keys after decimal stepping.
      facade(side,Math.round(u*10)/10);
    }
    const v=side<0?2.63:31.87;
    for(let x=-50;x<157;x+=9.1){
      S.box(x,11.66,v,.22,7.22,.24,iron);
      S.box(x,14.57,v+side*.45,.16,.29,4.92,joint);
    }
    S.box(54.5,14.64,v,211,.156,5.22,frame);
    S.box(54.5,14.74,v,211,.08,2.13,alloy);
  }

  // Individual pavers, darker granite bands and yellow guidance tiles by
  // each foyer. Keep the nearby roadway and crossing approaches clear.
  for(let side of [-1,1])for(let c of [0,74.4]){
    const v=side===1?34.5:0;
    const tile=(x,d,w,h,y,col)=>S.line(c+x-w/2,v+side*d,c+x+w/2,v+side*d,h,y,col);
    for(let j=0;j<7;j++)for(let i=-10;i<10;i++){
      const tint=[0xb7b2a8,0xbcb9af,0xb5b4ad,0xbcb7ad,0xbfbcb5][(i*3+j*5+j*j+40)%5];
      g.line(...S.point(c+i+.007,v+side*(2.83+j)),...S.point(c+i+.993,v+side*(2.83+j)),.982,.158,tint,12);
    }
    for(let j of [-8,-4,4,8])tile(j,5.85,.116,6.96,.167,darkPaver);
    tile(0,6.72,20,.121,.166,darkPaver);
    for(let x of [-.118,-.038,.038,.118])tile(x,4.81,.029,5.03,.188,0xffdc6b);
    for(let n=0;n<10;n++)tile(-.75+n/6,2.53,.146,.37,.192,0xe4ac35);
    if(c===0){
      for(let i=0;i<3;i++){
        const x=c+8.52+i*1.06,d=v+3.69;
        for(let k of [-1,1])g.pole(...S.point(x+k*.372,d),.166,.68,.036,iron,7);
        S.box(x,.857,d,.814,.069,.069,iron);
      }

    }
  }

  // Plaza paving stops just below the city's road surface.
  g.poly([[140,114],[145,170],[212,199],[226,174],[216,107],[331,96],[341,219],[328,241],[306,255],[270,283],[88,170],[140,171]],.041,0xbcb9af,12);
  g.poly([[100,182],[235,268],[167,336],[63,237]],.042,paver,12);
  plinth([[140.1,116.4],[194.5,113],[195.5,123.7],[161,126.4],[155,133.9],[157.9,167.8],[171,182.8],[196,196.2],[208,196.3],[218.8,191],[225.1,177.8],[217.5,113.9],[234.8,110.3],[245.6,191],[225.3,233.7],[144.1,187.8]],paver);
  plinth([[98,199],[211,265],[183,294],[179,283],[181,271],[177.3,262.3],[148,241.47],[138,243.9],[131.8,252.6],[129.8,263],[117.6,259.3],[93,251],[119.1,216.1]],0xc4bfb3);
  // Setts, guide tiles and a short pair of restored rails on the north side.
  // Bands normal to the north wall line up with its structural bays.
  for(let u=6;u<73;u+=12.2){
    for(let off of [-.55,.55])S.line(u+off,-1.12,u+off,-15.15,.56,.164,0x55595b);
    if(u<16||u>68)continue;
    const [x,z]=S.point(u-5.5,-5.2);
    const grate=local(g,x,z,axis);
    grate.box(0,.162,0,1.89,.048,1.89,0x6a6a65,14);
    for(let j=-4;j<=4;j++)grate.line(j*.19,-.86,j*.19,.86,.068,.194,0x313b39);
    canopy12(g,x,z,5.67+.6*sin(u),0x71864e);
    for(let k of [-1,1])grate.box(k*1.15,.381,.38,.132,.44,.46,iron);
    for(let j=0;j<4;j++)grate.box(0,.614,.19+j*.13,3,.078,.105,0x8e694e);
  }
  for(let i=0;i<9;i++){
    S.line(-2,-3-i*1.52,79,-3-i*1.52,.065,.154,darkPaver);
    S.line(-12,36+i*1.3,75,36+i*1.3,.055,.155,darkPaver);
  }
  for(let u=0;u<=78;u+=3){
    S.line(u,-2,u,-15,.051,.154,darkPaver);
    S.line(u,35,u,46,.051,.154,darkPaver);
  }
  for(let i of [0,1.07])S.line(17,-6.67-i,55,-6.67-i,.13,.172,iron);
  for(let v of [-10,42.2]){
    S.line(-3,v,81,v,.41,.181,gold);
    for(let u of [0,74.4])S.line(u,v,u,v<0?-1:35,.43,.182,gold);
  }
  path([[154,180],[148,124],[196,120]],.42,.176,gold);
  path([[217.5,219.1],[232,191],[256,166]],.42,.176,gold);
  path([[232,191],[238,173],[234,122],[218.8,113.6]],.43,.176,gold);
  path([[151,152],[154.2,152],[155.2,164.6],[163,176.86],[176.2,185],[175.1,186.4]],.46,.178,gold);
  for(let [x,z] of [[154.2,152],[155.2,164.6],[163,176.86],[176.2,185],[232,191],[238,173],[234,122]]){
    g.box(x,.175,z,.72,.03,.72,0,gold);
    for(let j=-2;j<=2;j++)g.line(x-.32,z+j*.147,x+.32,z+j*.147,.039,.199,0xe4a436);
  }
  path([[125,219],[90.6,262.1]],.42,.176,gold);

  // Granite bands run past all four lobbies. Stop at the taxi curbs.
  for(let side of [-1,1]){
    let v=side<0?-1:35.5;
    for(let j=0;j<(side<0?16:11);j++){
      let z=v+side*(j+.5);
      for(let i=-5;i<20;i++){
        let tint=[0xbcb9b1,0xc8c7c1,0xcac8bf,0xbeafa3,0xbdbdb6][(j*i+13*j+11*i+90)%5];
        if(side<0&&i>14&&j>10)continue;
        g.line(...S.point(i*4.8,z),...S.point(i*4.8+4.79,z),.992,.146,tint,12);
      }
    }
  }
  // Turnarounds, taxi ranks, circular planters and the gathering space.
// The north forecourt surrounds a pair of distinct ramps. Cut-out follows
  // the ground shader; never draw a second at-grade road over this surface.
  const northAsphalt=0x818387;
  const apron=(x,z,X,Z,w,W,y=.101,c=northAsphalt)=>{
    let n=Math.ceil((w+W)*.5/6);
    for(let i=0;i<n;i++){
      let u=i/n,v=(i+1)/n;
      g.face([[x+w*u,y,z],[X+W*u,y,Z],[X+W*v,y,Z],[x+w*v,y,z]],c,0,w/4/n,(Z-z)/4);
    }
  };
  const axisX=stationRampAxis12;
  const above=z=>.1+stationRamp12(axisX(z),z);
  const proj=(x,z,h=0)=>[axisX(z)+x,above(z)+h,z];
  const flat=(x,z,h=0)=>[axisX(z)+x,.101+h,z];
  const rampQuad=(a,b,c,d,color,tex=-1,u=1,v=1)=>g.face([a,b,c,d],color,tex,u,v);
  const sequence=[137.8,140,143,146,149,152,155,158,160.2,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175.8];
  apron(150,119,150,137.8,73,73);
  apron(151,175.8,152,187,74,73);
  apron(152,187,168,194,73,53);
  for(let i=1;i<sequence.length;i++){
    const z=sequence[i-1],Z=sequence[i],w=5.14,a=axisX(z),A=axisX(Z);
    apron(150,z,150,Z,a-w-150,A-w-150);
    apron(a+w,z,A+w,Z,224-a-w,224-A-w);
    const shade=i<5?0x464952:i<8?0x636568:0x747679;
    rampQuad(proj(-w,z),proj(-w,Z),proj(w,Z),proj(w,z),shade,0,1.6,(Z-z)/4);
    for(let s of [-1,1]){
      for(let j of [1.04,4.51]){
        let x=j*s;
        rampQuad(proj(x,z,.019),proj(x,Z,.019),proj(x+.1,Z,.019),proj(x+.1,z,.019),i<4?0xb2b7b6:ivory);
      }
      const rise=(z)=>Math.min(.79,.15+Math.max(0,(171-z)*.026));
      {
        const x=4.9*s,W=s*.48;
        const top=s=>flat(x,s,rise(s)),outer=s=>flat(x+W,s,rise(s));
        rampQuad(proj(x,z,-.08),proj(x,Z,-.08),top(Z),top(z),i<5?0x989ba0:0xd7d6cd,11,(Z-z)/2,1.12);
        rampQuad(top(z),top(Z),outer(Z),outer(z),i<7?0x9ea29f:0xc0c2bc);
        if(Math.abs(x)>1)rampQuad(flat(x+W,z,-.102),flat(x+W,Z,-.102),outer(Z),outer(z),0xabaea8,11);
        if(Z===175.8)rampQuad(flat(x,Z,-.05),flat(x+W,Z,-.05),outer(Z),top(Z),concrete);
      }
      if(z<169){
        const x=a+s*5.12,X=A+s*5.12,h=rise(z),H=rise(Z);
        if(i%2)g.pole(x,z,h+.088,.728,.042,iron);
        for(let k of [.52,.76]){
          rampQuad([x,h+k,z],[X,H+k,Z],[X,H+k+.052,Z],[x,h+k+.052,z],iron);
          rampQuad([x-.042,h+k+.052,z],[X-.042,H+k+.052,Z],[X+.037,H+k+.052,Z],[x+.037,h+k+.052,z],frame);
        }
      }
      // Drainage channels run at grade along both retaining walls.
      rampQuad(proj(s*4.65,z,.013),proj(s*4.65,Z,.013),proj(s*4.85,Z,.013),proj(s*4.85,z,.013),0x494e51);
      rampQuad(proj(s*.39,z),proj(s*.39,Z),proj(s*.39,Z,.21),proj(s*.39,z,.21),0x919795,11);
      if(i%3===1&&z>=146&&z<163){
        const B=local(g,a+4.83*s,z,-.044);
        B.box(0,above(z)+1.16,0,.128,.26,.51,gun);
        B.box(-s*.074,above(z)+1.16,0,.03,.155,.36,0xffdf95);
      }
    }
    // The divider follows the sloping pavement. The original full-height
    // median would have hidden the opposite carriageway from a driver's eye.
    rampQuad(proj(-.39,z,.211),proj(-.39,Z,.211),proj(.39,Z,.211),proj(.39,z,.211),0xadaeab,11);
    rampQuad(proj(-.03,z,.853),proj(-.03,Z,.853),proj(.03,Z,.853),proj(.03,z,.853),alloy);
    rampQuad(proj(0,z,.797),proj(0,Z,.797),proj(0,Z,.858),proj(0,z,.858),iron);
    if(z<161||i%2)g.pole(a,z,above(z)+.18,.68,.048,iron);
  }
  g.pole(axisX(175.8),175.8,.11,.2,.38,concrete,12);
  g.disc(axisX(175.8),175.8,.313,.38,concrete,12);
  for(let side of [-1,1]){
    const lane=side*2.79,tip=side>0?151:159,paint=0xe1dfd4;
    const M=(x,z)=>proj(lane+x,tip+z*side,.034);
    g.face([M(0,0),M(-.71,1.64),M(.71,1.64)],paint);
    rampQuad(M(-.19,1.48),M(.19,1.48),M(.19,3.72),M(-.19,3.72),paint);
    // Painted 入口 and 出口 follow the slope instead of floating sign plates.
    const stroke=(x,z,u,v)=>{
      const w=.102/hypot(u-x,v-z),dx=(v-z)*w,dz=(x-u)*w;
      const F=(a,b)=>M(a*side,b+4.6);
      rampQuad(F(x-dx,z-dz),F(u-dx,v-dz),F(u+dx,v+dz),F(x+dx,z+dz),paint);
    };
    if(side>0){
      stroke(-.3,.12,0,.12);stroke(0,.12,.68,1.83);stroke(.1,.68,-.67,1.83);
    }else{
      stroke(0,.1,0,1.82);
      for(const y of [.77,1.79]){
        stroke(-.63,y,.63,y);
        for(let x of [-.63,.63])stroke(x,y,x,y-.62);
      }
    }
    for(let x of [-.59,.59])stroke(x,2.63,x,4.2);
    for(let z of [2.66,4.16])stroke(-.68,z,.68,z);
  }
  // Underground portal, textured retaining walls, wall caps and approach.
  g.box(200,-2.02,137.74,10.43,4.56,.23,0,0x22272b);
  g.box(200,-.125,140.53,10.57,.577,5.77,0,concrete,11);
  g.box(200.12,.338,142.91,10.66,.65,.94,0,0xbfb9ad,11);
  g.box(200.12,.646,142.91,10.75,.083,1.05,0,0xd2d5d4);
  for(let j=-5;j<=5;j++)g.pole(200.12+j,142.9,.68,.89,.042,iron);
  for(let j=0;j<4;j++)g.box(200.12,.9+j*.22,142.9,10.1,.038,.035,0,iron);
  g.box(200,.247,140.09,10.35,.16,4.43,0,0x718556,2);
  for(let s of [-1,1]){
    g.box(200.06+s*2.57,-1.19,138,2.31,.21,.08,0,0xcdd4c9);
    for(let i=0;i<12;i++){
      let x=200.13+s*(i*.354+.82);
      g.box(x,-.46,143.46,.355,.211,.126,0,i%2?0xebbf45:gun);
    }
    const B=local(g,200.51+s*7.69,153.34,-.043);
    B.box(0,.29,0,4.1,.51,10.94,concrete,11);
    B.box(0,1.18,0,3.63,1.33,10.53,0x374e57,15);
    B.box(0,1.89,0,3.91,.155,10.73,iron);
    B.box(0,1.986,0,3.72,.052,10.49,0x40525f,14);
    for(let k of [-1,1]){
      B.box(1.85*k,2.023,0,.11,.158,10.55,alloy);
      B.box(0,2.02,k*5.25,3.78,.15,.12,alloy);
      for(let j=-5;j<=5;j++)B.box(1.865*k,1.18,j,.087,1.34,.056,iron);
      for(let j=-1;j<=1;j++)B.box(.86*j,1.21,k*5.31,.084,1.29,.091,alloy);
      for(let j=0;j<7;j++){
        B.box(1.88*k,.67+j*.174,0,.146,.076,10.61,0x9b9f96);
        for(let r of [-1,1])B.box(1.58*r,.67+j*.174,k*5.33,.67,.077,.158,0xb4b5aa);
      }
    }
  }
  // Outgoing lane west, incoming east. 2.3 m is the posted height limit.
  const gate=local(g,196.37,175.4,.46);
  for(let x of [-2.211,2.211]){
    g.pole(...gate.point(x,0),.101,3.18,.084,0x566169,12);
    g.pole(...gate.point(x,0),.101,.28,.144,0x414749,12);
    gate.box(x,2.94,0,.258,.621,.253,iron);
    gate.box(.68*x,2.63,0,.031,.359,.04,gun);
  }
  gate.box(0,3.01,0,4.73,.578,.201,0x394754);
  gate.sign(0,3.01,.117,4.62,.539,'高さ 2.3 m まで　 駅北地下駐車場',0x344953,white);
  gate.box(0,2.501,0,3.96,.178,.122,gun);
  for(let i=0;i<11;i++){
    let x=-1.943+i*.357;
    const pt=(t,y)=>{let [x,z]=gate.point(t,.068);return [x,y,z]};
    g.face([pt(x,2.414),pt(x+.171,2.414),pt(x+.272,2.59),pt(x+.101,2.59)],0xe6b233);
  }
  for(let [x,y,r,c] of [[-2.29,.1,.38,0xdcb138],[-2.29,.31,.383,0xf4edde],[-2.29,.52,.38,0xe1ad24],[-2.29,.73,.383,0xf5f4ed]]){
    g.pole(...gate.point(x,1),y,.21,r,c,12);g.disc(...gate.point(x,1),y+.213,r,c);
  }
  const out=local(g,186.76,174.52,.439);
  out.box(0,1.01,0,.944,1.72,.36,0x416275);
  out.box(0,1.61,.188,.848,.779,.063,0xecece9);
  out.sign(0,1.819,.228,.71,.44,'⛔',0xecece9,0xc52a22);
  out.sign(0,1.394,.228,.714,.307,'出　口',0xecece9,gun);
  out.box(.327,1.041,.214,.138,.153,.056,0xd6762e);
  const island=(q,c=0x71834f)=>{
    plinth(q,c,.228);
    for(let i=0;i<q.length;i++){
      const [x,z]=q[i],[X,Z]=q[(i+1)%q.length],L=hypot(X-x,Z-z),A=atan2(Z-z,X-x);
      g.box((x+X)/2,.181,(z+Z)/2,L+.056,.181,.214,A,0xc2c1b8,11);
      if(L>1.3){
        const B=local(g,x,z,A);
        for(let k=1;k<L-.11;k++)B.box(k,.273,0,.02,.009,.212,0x848483);
      }
    }
  };
  island([[163.7,138.3],[164,137.6],[164.76,137.3],[165.41,137.8],[165.84,139.1],[167.16,165],[166.67,166.16],[165.68,166.37],[164.82,165.64]]);
  island([[187.36,136.64],[188.39,134.56],[190.69,133.86],[207.68,132.58],[211.7,133.23],[212.94,135.71],[215.31,159],[215.51,170.22],[214.66,177.73],[212.44,181.21],[209.08,183.42],[204.75,184.19],[201.64,183.71],[198.2,182.24],[197.29,180.78],[206.91,160.38],[205.79,137.2],[194.41,137.2],[195.18,160.04],[187.25,174.21],[184.71,174.02],[182.56,172.42],[186.98,166.79],[188.61,162.53]],0x81915b);
  island([[191.36,179.62],[192.32,177.14],[193.01,176.41],[194.23,176.71],[194.36,177.46],[193.12,180.02],[192.47,180.36],[191.77,180.18]]);
  // Kerbed green, gravel paths, and the crown in front of the ramp entrance.
  g.poly([[198.3,180.5],[201.3,174.1],[204,177.5],[208.3,179.4],[205.5,183.1],[201.7,182.8]],.239,0xc1b49b,1);
  g.poly([[204.5,168.3],[207.78,160.98],[214.8,159.61],[215,164.06]],.239,0xb7ad99,1);
  g.poly([[187.5,169.4],[190.16,160.41],[194.1,160.1],[191.24,165.4]],.24,0xc6baa4,1);
  g.poly([[188.4,140.2],[191.1,134.5],[194.5,134.5],[198.5,137],[193.8,144.5],[193.8,147],[188.4,147]],.24,0xb8aa92,1);
  g.disc(206.8,174.5,.249,1.41,0x685a45,20);
  canopy12(g,206.8,174.5,12.86,0x625536);
  for(let i=0;i<9;i++){
    let t=i*2*PI/9,k=(i+1)*2*PI/9;
    g.pole(206.8+3*cos(t),174.5+3*sin(t),.23,.43,.035,iron);
    g.box(206.8+2.82*cos((k+t)/2),.62,174.5+2.82*sin((k+t)/2),2.07,.028,.023,(k+t+PI)/2,alloy);
  }
  const parkingBlue=0x256397;
  g.pole(211.6,145,.21,3.32,.082,iron);
  const entryMarker=local(g,211.6,145,-.22);
  entryMarker.box(0,3.4,0,1.25,1.27,.111,pearl);
  for(let s of [-1,1])entryMarker.sign(0,3.4,.061*s,1.14,1.16,'P',parkingBlue,white,s<0);
  const northMarker=local(g,206.15,136.32,PI-.07);
  for(let s of [-1,1])northMarker.box(1.71*s,.81,0,.082,1.38,.088,iron);
  northMarker.box(0,1.21,0,3.86,1.14,.115,alloy);
  northMarker.sign(0,1.21,.061,3.79,1.06,'帯広駅北地下駐車場\n最初の30分無料',parkingBlue,white);
  function shrubs(x,z,X,Z,h=.46){
    const L=hypot(X-x,Z-z),n=Math.ceil(L/.44);
    for(let i=0;i<n;i++){
      let t=(i+.5)/n,u=x+(X-x)*t,v=z+(Z-z)*t,w=h*(.89+.19*sin(v*39));
      const colour=[0xdad9a9,0xffedcc,0xd7eab9,0xcadbad][i%4];
      for(let k=0;k<3;k++){
        const a=1.1*k+i*.12;
        treeSpray12(g,u+.111*sin(i),.19+w*.43,v+.128*cos(i),.84,w,a,.11*k,colour,(i+k)%4);
      }
      treeSpray12(g,u,.22+w*.49,v,.868,.85,i*1.666,1.46,colour,i%4);
    }
  }
  shrubs(165.2,139.71,166.41,164.01,.53);shrubs(188.62,166.2,185.59,171.9);
  shrubs(207.1,161.32,199.56,178.61);shrubs(211.64,171.8,208.04,180.72,.58);
  shrubs(192.61,178,192.14,179.37,.39);
  for(let i=0;i<3;i++){
    const cone=local(g,213.69,169.16+i*2.48,.137);
    cone.box(0,.265,0,.37,.073,.37,0x853525);
    for(let j=0;j<5;j++)g.pole(...cone.point(0,0),.301+.109*j,.111,.147-.023*j,j===3?ivory:0xe65326,8);
  }
  for(let [x,z] of [[166.1,161.4],[164.96,138.84],[191.14,136.08],[209.99,135.04],[202.94,178.88]]){
    g.pole(x,z,.204,7.66,.101,iron,10);
    g.box(x,7.79,z,4.47,.133,.127,-.084,iron);
    for(let s of [-1,1]){
      g.box(x+s*1.87,7.735,z-s*.157,.74,.189,.296,-.084,iron);
      g.box(x+s*1.87,7.623,z-s*.157,.654,.066,.251,-.084,white);
    }
  }
  function taxi(x,z,a,body){
    registerCar13(g,x,z,a,body,true);
  }
  // A separate feeder aisle adjoins six numbered taxi queues. Number stencils
  // are drawn on the pavement and remain visible in the balcony view.
  const rank=local(g,167.16,139.64,-.0615),step=2.72;
  const digits=['1101111','1101011','0111010','1011011','1011101','0010010'];
  const bars=[[-.2,-.49,.2,-.49],[-.2,-.49,-.2,0],[.2,-.49,.2,0],[-.2,0,.2,0],[-.2,0,-.2,.49],[.2,0,.2,.49],[-.2,.49,.2,.49]];
  for(let i=0;i<=7;i++){
    const x=i*step;
    rank.line(x,0,x,25.2,.102,.127,0xd9d9cd);
    if(i===7)continue;
    const mid=x+step*.5;
    for(let q of [-1,1])rank.line(mid+.614*q,1.84,mid+.614*q,24.84,.236,.12,0x787b7e);
    if(i>0)bars.forEach(([u,v,U,V],j)=>{
      if(digits[i-1][j]==='1')rank.line(mid-u,1.61-v,mid-U,1.61-V,.097,.133,0xece7dd);
    });
    for(let k=0;k<[0,0,1,3,4,2,2][i];k++){
      const [u,v]=rank.point(mid,22.26-k*5.43);
      taxi(u,v,-.0615,(i+k)%6?white:0x25333c);
    }
  }
  // Ready taxis queue beside the narrow island. Keep the continuous
  // airport path through x=159..161 free of static vehicles.
  for(let k=0;k<4;k++)taxi(162.03+.33*k,141.02+5.68*k,PI-.057,k===1?0x303638:white);
  for(const [x,z] of [[160.8,167.74],[163.7,169.91]])g.disc(x,z,.127,.274,gun,14);
  for(let i=0;i<7;i++)g.line(213.1+i*.82,130.2-i*.92,215.7+i*.51,130-i*.92,.33,.127,ivory);
  path([[155.86,142.27],[157.17,164.01],[159.14,168.94],[168.29,177.28],[179.22,183.91],[196.39,193.55],[206.31,193.7],[216.77,188.4],[223.26,177.18],[217.09,126.48]],.124,.127,ivory);
  path([[163.74,131.12],[198.65,127.82],[201.64,125.42],[200.9,117.83]],.117,.129,ivory);
  for(let s of [-1,1]){
    gate.line(2.13*s,.16,2.13*s,4.38,.132,.126,white);
  }
  g.line(188.68,175.8,186.59,179.49,.109,.122,ivory);
  // Weathered threshold repair and a narrow drain across the outbound apron.
  const repair=local(g,186.74,176.87,.464);
  g.line(...repair.point(.28,0),...repair.point(4.15,0),.941,.116,0x969697,0);
  g.line(...repair.point(.41,.296),...repair.point(4.04,.296),.152,.12,0x565c5e,11);
  for(let i=0;i<28;i++){
    repair.line(.49+i*.128,.231,.49+i*.128,.36,.029,.124,0x3b4346);
  }
  shrubs(193.22,177.36,192.64,179.43,.389);
  for(let [x,z] of [[213.6,165.1],[162.4,147.9],[192.1,132.48],[182.18,177.96]]){
    g.disc(x,z,.117,.373,0x363f43,16);g.disc(x,z,.121,.323,0x4a5458,16);
    for(let j=-2;j<3;j++)g.line(x-.214,z+j*.09,x+.214,z+j*.09,.024,.125,0x323a43);
  }

// South loop. Kerbed central garden, stone seats and the west taxi bay.
  g.poly([[123,251],[143,240],[176,263],[183,276],[176,294],[160,306],[143,296],[149,280],[137,270],[127,266]],.088,0x818388);
  island([[145.2,251.9],[152,256.04],[167.58,267.98],[169.4,269.7],[170.1,275],[168.7,282],[161.5,291.6],[160.66,291.84],[159.25,291.41],[159.6,277.6],[157.7,273.85],[140.8,262.9],[140.1,256.4],[140.7,254]],0x798956);
  tree(g,147.77,259.11,7.51);
  shrubs(142.24,260.52,155.57,269.96,.44);
  shrubs(159.18,272.59,162.11,287.93,.42);
  shrubs(163.13,287.73,167.53,280.79,.31);
  shrubs(166.42,269.97,169.06,275.02,.38);
  shrubs(144.31,253.78,163.73,267.75,.32);
  for(let [u,v] of [[83.1,51.95],[89.11,51.74],[97,49.18],[-5.9,46.18],[21.45,45.21],[-11.71,-13.13]]){
    const [x,z]=S.point(u,v);
    g.disc(x,z,.19,1.22,0x988671);g.disc(x,z,.21,1.13,0x6c8243);
    tree(g,x,z,u<0?9.89:10.17);
  }
  for(let [u,v] of [[45.1,45.37],[61.4,44.92],[81.6,47.36],[-5.94,44.22],[8.77,45.5],[-16.67,-11.82],[15.19,-15.16]]){
    const [x,z]=S.point(u,v);
    g.pole(x,z,.173,4.437,.092,0x425b60,10);g.pole(x,z,4.61,1.077,.141,0xdcded2,10);
    g.pole(x,z,5.691,.09,.175,iron,10);g.pole(x,z,.173,.39,.143,0x475a5a,10);
  }
  for(let [u,v] of [[31,49.05],[39,49.37],[48.6,49.37],[84.7,52.88]]){
    g.car(...S.point(u,v),axis+1.57,u===39?0x384044:0xf7f7ef);
  }
  for(let [a,b,h] of [[-11,9,47.17],[29,52,46.72],[59,81,46.92]])S.box((a+b)/2,.166,h,b-a,.174,.24,0xc0beb6,11);
  for(let u of [-12.13,-8.45,14.39,25.49,41.16]){
    S.box(u,.389,45.38,1.18,.466,.774,0x8b756d,11);
    S.box(u,.66,45.38,1.04,.11,.675,0x667537);
    for(let j=0;j<7;j++)S.box(u-.46+j*.143,.77,45.3+sin(j)*.14,.119,.133,.133,j%2?0xe4b58a:0xd57673);
  }
  for(let [u,v] of [[72.4,44.76],[68.46,43.82],[66.87,40.86],[70.54,37.78],[77.79,44.64],[80.77,42.7]]){
    let a=atan2(v-41,u-74.4),[x,z]=S.point(u,v),b=local(g,x,z,axis+a+PI/2);
    if(typeof Seats19R2!=='undefined')Seats19R2.register({
      id:'south:'+u, title:'南口広場', origin:[x,z], yaw:axis+a+PI/2,
      count:3, pitch:.61, floor:.14, height:.6115, both:true
    });
    for(let j of [-1,1])b.box(j*.61,.381,0,.24,.485,.489,0x555654,11);
    b.box(0,.637,0,1.83,.229,.62,0x53585c,11);
  }
  // Parallel taxi holds clear of the west passage and the loop itself.
  g.line(...S.point(-11,53.11),...S.point(16.2,53.11),11.36,.157,0x85898b,0);
  for(let i=-4;i<=5;i++)S.line(i*2.59,48.32,i*2.59,57.34,.121,.174,white);
  for(let i of [-2,-1,0,1]){
    const [x,z]=S.point((i+.5)*2.59,53.07);
    taxi(x,z,PI+axis,i===-1?0xadb6ba:0xffffff);
  }
  const oneWay=local(g,160.8,277.15,-.51);
  g.pole(...oneWay.point(0,0),.19,3.46,.06,metal,9);
  oneWay.box(0,3.33,0,1.18,.617,.077,0xf2f3e8);
  oneWay.sign(0,3.33,.053,1.096,.548,'⬅',0x24548a,white);

  // Station-side surface lots. Preserve the mapped service aisle.
  const parkingRow=(frame,u,v,n,orientation,offset)=>{
    const bay=2.55;
    for(let i=0;i<=n;i++){
      frame.line(u+bay*i,v-2.34,u+bay*i,v+2.34,.089,.166,white);
      if(i<n&&(i*5+offset)%9<4)g.car(...frame.point(u+bay*(i+.5),v),orientation);
    }
  };
  const south=local(g,110.91,262.58,.6655);
  g.poly([[136.2,295.1],[106.4,272.1],[110.9,266.2],[107,263.2],[110.8,258.2],[115.5,261.8],[118.3,258.1],[147.5,280.6]],.065,0x7f8385);
  parkingRow(south,3.8,-5.63,13,.6655,2);parkingRow(south,3.8,6.72,12,PI+.6655,4);
  const west=local(g,90.1,191.55,.63);
  g.poly([[90.1,191.55],[117.8,212.17],[86.04,253.19],[80.66,253.43],[70.55,243.36],[69.41,235.3],[80.18,219.11]],.063,0x7f8385);
  for(let i=0;i<3;i++)parkingRow(west,9.5,7.9+i*15.2,9,.63,i+2);
  for(let i=0;i<2;i++)parkingRow(west,10.7,18+i*15.2,8,.63+PI,i+5);
  south.box(40.7,1.72,-6.61,.13,3.4,.14,iron);
  south.box(40.7,3.04,-6.61,1.43,1.24,.15,iron);
  south.sign(40.7,3.04,-6.516,1.38,1.21,'P',0x20649a,white);
  for(let [x,z] of [[141.72,170.47],[228.3,186.8],[239.1,178.1],[111.6,231.4],[118.2,238.6],[249.3,113.3],[261,112.7],[275,111.5],[287,110],[190.8,209.1],[196.4,215.2]]){
    g.disc(x,z,.186,1.71,0x9d9989);
    g.disc(x,z,.19,1.34,0x819456);
    tree(g,x,z,5.6+sin(x)*1.22);
  }
  for(let [x,z] of [[150,148],[214.9,174.3],[228.1,173.1],[225.3,135.8],[176.9,196.3],[225.1,218],[185.2,265.4],[115.7,233.1],[321.5,187.2],[247.6,163.8]]){
    g.pole(x,z,.13,5.27,.085,iron);g.pole(x,z,5.35,.16,.58,white);
    g.disc(x,z,5.52,.67,iron);g.disc(x,z,5.34,.57,white);
    g.pole(x,z,.13,.53,.19,iron);
  }
  // Covered taxi waiting areas and two glazed underground entrances.
  function shelter(x,z,X,Z,w,h=3.41){
    const l=hypot(X-x,Z-z),B=local(g,x,z,atan2(Z-z,X-x));
    B.box(l/2,h,0,l,.21,w,alloy);
    B.box(l/2,h+.12,0,l,.055,w*.59,0x7593a0);
    B.box(l/2,h-.17,0,l,.16,w-.21,iron);
    const n=Math.ceil(l/6);
    for(let j=0;j<=n;j++){
      const u=.34+j*(l-.68)/n;
      g.pole(...B.point(u,0),.13,h-.24,.097,iron);
      B.box(u,h+.164,0,.1,.042,w-.08,pearl);
    }
  }
// Gabled taxi shelters; contrasting perimeter frames and open ends.
  function taxiRoof(x,z,X,Z){
    const len=hypot(X-x,Z-z),a=atan2(Z-z,X-x),B=local(g,x,z,a);
    const p=(u,h,v)=>{const [x,z]=B.point(u,v);return [x,h,z]};
    const pitch=v=>3.84-Math.abs(v)*.788;
    for(let s of [-1,1]){
      const v=s*1.34;
      g.face([p(-.34,3.84,0),p(len+.34,3.84,0),p(len+.34,pitch(v),v),p(-.34,pitch(v),v)],0x768784,15,len/1.75,1);
      B.box(len/2,2.744,v,len+.77,.26,.097,gun);
      for(let i=0;i<=12;i++){
        const u=i*len/12;
        g.face([p(u,3.914,0),p(u+.103,3.914,0),p(u+.103,pitch(v)+.082,v),p(u,pitch(v)+.082,v)],gun);
        if(i%4===0){
          B.box(u,1.386,v*.71,.123,2.722,.133,iron);
          B.box(u,.462,v*.71,.21,.61,.222,gun);
          B.box(u,2.514,0,.117,.14,2.32,gun);
        }
      }
      const end=s<0?-.383:len+.383;
      g.face([p(end,2.77,-1.33),p(end,3.84,0),p(end,2.77,1.33)],0xabb5ab,10);
      for(let t of [-1,1]){
        const u=end+s*.027;
        g.face([p(u,2.77,1.33*t),p(u,3.88,0),p(u,3.708,0),p(u,2.76,1.12*t)],gun);
        g.face([p(u,2.78,.046*t),p(u,3.38,.48*t),p(u,3.439,.58*t),p(u,2.78,.14*t)],iron);
      }
      B.box(end,2.61,0,.091,.379,2.72,gun);
      g.sign(...[B.point(end+s*.06,0)[0],2.62,B.point(end+s*.06,0)[1]],2.69,.368,a-s*PI/2,'タクシー   TAXI',gun,ivory);
    }
    B.box(len/2,3.886,0,len+.81,.115,.107,iron);
    B.box(len/2,.634,.473,len-.37,.182,.48,0x795c42);
    for(let j=0;j<9;j++){
      let u=(j+.5)*len/9;
      B.box(u,1.73,.921,len/9-.09,1.618,.068,0x798790,15);
      B.box(u-len/18,1.66,.92,.081,1.932,.097,iron);
    }
    B.box(len/2,.932,.684,len-.42,.389,.097,0x966f4d);
    B.box(len/2,2.72,.92,len,.11,.145,iron);
    B.box(len/2,.868,.92,len,.14,.145,iron);
  }
  taxiRoof(163.82,174.17,177.24,182.76);
  taxiRoof(...S.point(14.44,45.37),...S.point(23.69,45.37));
  shelter(153.7,148.1,154.8,163.8,2.9);
  shelter(179.77,184.31,192.96,192.5,2.71);

  // An island of grass around the forecourt's landmark tree.
  const [tx,tz]=S.point(52,-11.9);
  g.pole(tx,tz,.14,.31,2.82,concrete,20);g.disc(tx,tz,.46,2.84,0x918775,20);
  g.disc(tx,tz,.48,2.55,0x879a62,20);tree(g,tx,tz,9.7);
  // Three rows of canopies along the north plaza. Tree centres estimated
  // from local ortho. The station-side path runs clear of the last row.
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const x=229.5+8.06*i+.78*j,z=122.7+8.03*j-.65*i;
    g.disc(x,z,.186,1.77,0x87867b);g.disc(x,z,.193,1.46,0x74844d);
    tree(g,x,z,5.72+sin(i*j+.41)*1.22)
  }
  // North plaza fountain. Tile colour and cascade are based on published
  // photographs. Position and miniature bronze deer are interpretive.
  for(let i=0;i<4;i++){
    const r=6.93-i*1.59,h=.14+i*.297;
    g.pole(240.94,165.59,h,.28,r,0x478c80,24);
    g.disc(240.94,165.59,h+.282,r,0xb6ccbe,24);
    g.disc(240.94,165.59,h+.295,r-.18,0x68aebb,24);
  }
  for(let [x,z,a,s] of [[235.3,183.1,-.57,.99],[239.4,192.7,2.25,.81]]){
    let D=local(g,x,z,a),bronze=0x645b47;
    D.box(0,.9*s,0,1.09*s,.42*s,.33*s,bronze);
    D.box(.44*s,1.16*s,0,.25*s,.57*s,.24*s,bronze);
    D.box(.53*s,1.51*s,0,.41*s,.2*s,.23*s,bronze);
    for(let j of [-1,1]){
      for(let k of [-1,1])D.box(.41*s*j,.46*s,.101*s*k,.073*s,.82*s,.068*s,bronze);
      D.box(.43*s,1.67*s,.11*s*j,.075*s,.18*s,.058*s,bronze);
    }
  }

  // Slatted seats, bollards and planters stay on the pedestrian islands.
  for(let [x,z,a] of [[205.9,204,axis],[171.5,192.5,axis],[225.2,204,axis+1.57],[149,168,1.52],[177,258,axis],[290,178.6,axis],[304.1,188,axis],[311.7,174.5,-.098]]){
    let b=local(g,x,z,a);
    if(typeof Seats19R2!=='undefined')Seats19R2.register({
      id:'plaza:'+x, title:'駅前広場', origin:b.point(0,.12), yaw:a,
      count:5, pitch:.6, floor:.16, height:.4415
    });
    b.box(0,.64,-.18,3,.44,.11,0x91634b);
    for(let j=0;j<3;j++)b.box(0,.56,-.04+j*.16,3,.083,.139,0xb38762);
    for(let s of [-1,1])b.box(s*1.2,.396,.095,.1,.48,.52,iron);
  }
  for(let u of [3.2,6.8,10,13.5,17,20.5,25,28.5,32.1,35.5,39.2,42.8,46.2,49.4]){
    const p=S.point(u,-16.9);g.pole(...p,.14,.69,.086,iron);g.pole(...p,.67,.095,.09,white);g.disc(...p,.834,.09,iron);
  }
  for(let [x,z,a] of [[230.4,162,1.47],[246,131,1.47],[155.7,228.7,axis],[109.9,229,axis]]){
    const b=local(g,x,z,a);b.box(0,.33,0,3.65,.44,1.12,0x938479);b.box(0,.65,0,3.39,.35,.92,0x60934d);
    for(let i=0;i<13;i++)b.box(i*.245-1.46,.89,.21*sin(i),.17,.166,.19,i%3?0xe9654d:0xffdc76);
  }
  function cross(x,z,a,w){
    const L=local(g,x,z,a);
    for(let i=0;i<w;i++)L.line(-1.46,i-w/2+.5,1.46,i-w/2+.5,.49,.119,white);
  }
  cross(207.9,116.2,1.53,14);cross(151.5,304.8,-.91,20);
  cross(269.6,180.7,1.48,16);cross(331.3,156.7,-.084,12);cross(327.9,225.1,.61,12);
  function arrow(x,z,a){
    const L=local(g,x,z,a);
    L.line(-1.85,0,.5,0,.24,.122,white);
    g.poly([L.point(.15,-.57),L.point(1.68,0),L.point(.15,.57)],.122,white);
  }
  for(let [x,z,a] of [[220.2,175.1,1.46],[215.7,138.2,1.46],[298,156.7,-.08],[312,160.9,3.06],[304.7,212.2,3.77],[299.4,201.7,.57],[145.6,271.5,3.8],[164,296.3,2.2]])arrow(x,z,a);
  // The triangular bus loop east of the forecourt. Covered walks follow the
  // mapped outline. Numbered pillars are placed at all fourteen stop nodes.
  g.poly([[252,154],[335,145],[341,233],[324,231],[257,189]],.071,0x797c7e);
  plinth([[247.5,147.6],[330.6,140.1],[331,150.3],[265.5,156.1],[261.3,161.5],[263.3,181.3],[265.1,186.7],[319,225.9],[316.1,229.1],[256.4,189],[240.2,174.1]],0xbab8ae);
  plinth([[278.1,173.2],[289.6,166.3],[332.8,162.6],[337,220.6],[280.8,184.6],[277.7,180]],0xd1ccbd);
  for(let [x,z,X,Z] of [[320.2,148.6,262.2,153.6],[262.2,153.6,256.9,159.6],[256.9,159.6,261,185.7],[261,185.7,317.5,226.9],[326.1,164.1,290.4,167.1],[290.4,167.1,280.5,176.6],[280.5,176.6,282.6,181],[282.6,181,327.4,209.3]]){
    shelter(x,z,X,Z,2.72,3.32);
    g.line(x,z,X,Z,.38,.166,gold);
  }
  const stops=[[312.2,221.6],[299,212.2],[283.5,202.3],[267.2,191],[259.1,170.4],[278.4,153.3],[299.1,151.1],[318.8,148.9],[316.3,163.8],[296.7,164.4],[283.2,171.3],[286.1,186.3],[301,197.4],[315.5,207.7]];
  stops.forEach(([x,z],i)=>{
    let a=i<4?.583+PI:i===4?-PI/2:i<8?-.09:i<10?PI-.09:i===10?2.34:.57;
    const B=local(g,x,z,a);
    B.box(0,1.39,0,.65,2.58,.26,iron);
    B.sign(0,2.24,.144,.64,.63,String(i+1),i<8?0x126885:0x196c5d,white);
    B.box(0,1.43,.15,.55,.85,.03,white);
    B.box(0,.84,.16,.56,.17,.03,gold);
  });
  const U=local(g,265.6,138.7,-.084);
  U.box(0,2.37,0,18.3,4.57,16.94,pearl);
  U.box(0,1.88,0,18.44,3.04,17.02,0xe5f0ed,6);
  U.box(0,.36,0,18.54,.63,17.15,0x9d5944);
  U.box(0,3.21,0,18.54,.54,17.15,0xa86348);
  U.box(0,4.65,0,18.82,.24,17.4,iron);
  U.box(0,4.84,0,18.3,.21,16.87,alloy);
  U.box(-3.3,5.19,-1,4.2,.63,2.6,concrete);
  U.sign(0,4.02,8.58,14,.98,'バスターミナル   おびくる',pearl,gun);
  U.sign(0,4.02,-8.58,14,.98,'バスターミナル   おびくる',pearl,gun,true);
  g.sign(256.38,4.01,139.49,14,.98,PI/2-.084,'バスターミナル   おびくる',pearl,gun);
  U.box(0,3.01,9.97,18.4,.17,3.47,alloy);
  U.box(0,3.01,-9.24,9.31,.18,2.78,alloy);
  const R=local(g,293.1,138,-.08);
  R.box(0,1.9,0,9.1,3.7,17.8,white,8);
  R.box(-7.27,1.9,4.97,5.4,3.7,7.86,white,8);
  R.box(-2.63,3.78,7.7,14.94,.71,2.42,0xb52c27);
  R.sign(-2.63,3.78,8.933,10,.69,'ニッポンレンタカー',0xb52c27,white);
  g.box(328.5,1.88,177.1,4.9,3.55,12.55,-.093,pearl,8);
  g.box(328.5,3.72,177.1,5.44,.2,13.5,-.093,iron);

  // Low-floor buses. Left-hand doors open towards the platform.
  function bus(x,z,a,type){
    const B=local(g,x,z,a), yellow=0xf2bd2c,red=0xbd3832;
    const shade=type===0?yellow:white, band=[0x1c766a,red,0x1b837a][type];
    B.box(0,1.77,0,10.67,2.73,2.46,shade);
    B.box(0,2.1,0,10.74,1.35,2.51,0x1b3648);
    B.box(0,2.68,0,10.75,.2,2.515,gun);
    B.box(0,1.3,0,10.75,.22,2.52,band);
    B.box(0,.49,0,10.73,.21,2.5,0x666d72);
    B.box(-.66,3.24,0,3.5,.29,1.81,alloy);
    B.box(-3.9,3.19,0,1.23,.19,1.4,concrete);
    for(let s of [-1,1]){
      for(let j=0;j<8;j++)B.box(-4.46+j*1.3,2.07,1.261*s,.091,1.35,.041,0x7b8c93);
      for(let j of [-3.07,3.16]){
        for(let [r,dep,col] of [[.463,1.289,0x222932],[.236,1.304,alloy],[.095,1.311,iron]]){
          for(let i=0;i<12;i++){
            const wheel=t=>{let [X,Z]=B.point(j+cos(t)*r,s*dep);return [X,.57+sin(t)*r,Z]};
            const [X,Z]=B.point(j,s*dep);
            g.face([[X,.57,Z],wheel(i*PI/6),wheel((i+1)*PI/6)],col);
          }
        }
      }
      B.sign(0,.97,s*1.272,3,.4,type===1?'北海道拓殖バス':'十 勝 バ ス',shade,gun,s<0);
      B.box(5.371,.91,s*.89,.07,.29,.55,white);
      B.box(-5.371,.91,s*.98,.07,.44,.25,0xdd4129);
      B.box(4.99,2.47,s*1.44,.26,.42,.09,iron);
      B.box(5.02,2.71,s*1.33,.11,.08,.35,gun);
    }
    for(let j of [-1.5,4.57]){
      B.box(j,1.53,-1.276,1.09,2.26,.07,gun);
      for(let k of [-1,1])B.box(j+.252*k,1.59,-1.32,.409,1.88,.035,pane);
    }
    B.box(5.351,1.53,0,.078,1.68,2.26,0x284252);
    B.box(5.407,.751,0,.062,.22,.43,0x1a644a);
    B.box(5.395,2.657,0,.052,.34,2.26,gun);
    const [u,v]=B.point(5.437,0);
    g.sign(u,2.66,v,2.19,.316,a-PI/2,type===1?'上 士 幌':'帯 広 駅 前',gun,0xffc60f);
  }
  if(typeof Studio20==="undefined"||!Studio20.enabled){
    bus(301.8,154.37,-.084,0);
    bus(285.5,199.32,PI+.60,1);
    bus(311.6,207.1,.572,2);
  }
}
