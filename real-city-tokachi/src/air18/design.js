// OBO, local axes in metres. Moving escalator parts and walking surfaces
// remain independent. Nambu af340cc3 excerpts are listed in air19r/README.md.
function TerminalDesign(kit,k,H,top,b,board,g,point){
 const {put,rod}=kit, steel=0xbfc5c9,graphite=0x394249,oak=0xb48253,ink=0x172127,white=0xeeeae0;
 const STEEL=steel,FRAME=0x73797c,STONE=0xb6b3ac;
 const lerp=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t),gap=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
 // The original station flight builder supplies balustrades. Existing local
 // step count and open slot take precedence over the standard 170 mm pitch.
 function slope(_,p,q,w,lo,hi,tint,kind,side){
   const s=Math.sign(q[0]-p[0]),z=p[1]-s*side;
   if(kind==='pane'){
     const rise=hi[0]-lo[0],cx=(p[0]+q[0])/2,l=Math.abs(q[0]-p[0]);
     const steps=Math.round(l/1.4);
     for(let i=0;i<steps;i++){
       const t=(i+.5)/steps;
       put('pane',cx+(t-.5)*l*s,lo[0]+.37+rise*t,z,0x91b9bf,l/steps-.012,.71,1,0,0,Math.atan(rise/l)*s)
     }
   }else{
     const h=(lo[0]+lo[1])*.5,j=(hi[0]+hi[1])*.5;
     rod([p[0],h,z],[q[0],j,z],w,tint,w>.05);
     if(w>.05){
       rod([p[0],h-.055,z],[q[0],j-.055,z],.025,steel);
       for(const [x,y,r] of [[p[0],h,-s],[q[0],j,s]]){
         rod([x,y,z],[x+.21*r,y,z],w,tint,true);
         rod([x+.21*r,y,z],[x+.21*r,y-.091,z],w,steel)
       }
     }
   }
 }
 function flight(b, p, q, w, y0, y1, tint = STONE, rails = [-1, 1],steps=27) {
  const n = steps;
  const l = gap(p, q) || 1, u = (q[1] - p[1]) / l, v = -(q[0] - p[0]) / l, rise = (y1 - y0) / n, posts = Math.max(2, Math.round(l / 1.5));
  const nose = (t) => y0 + rise + (y1 - y0 - rise) * t; // 段の先を結ぶ線
  for (const s of rails) {
    const side = s * (w / 2 - 0.03), beam = (h0, h1, wide, tint, kind) => slope(b, p, q, wide, [nose(0) + h0, nose(0) + h1], [nose(1) + h0, nose(1) + h1], tint, kind, side);
    beam(0.87, 0.93, 0.06, STEEL);
    beam(0.09, 0.13, 0.04, FRAME);
    beam(0.13, 0.87, 0.02, "#ffffff", "pane");
    for (let i = 0; i <= posts; i++) { const t = Math.min(0.995, Math.max(0.005, i / posts)), c = lerp(p, q, t); b.box(c[0] + u * side, nose(t) - rise, c[1] + v * side, 0.05, 0.87 + rise, 0.05, FRAME); }
  }
}
 const noise=i=>{const a=Math.sin(i*127.1+311.7)*43758.5453;return a-Math.floor(a)};
 const pick=(list,i)=>list[Math.floor(noise(i)*list.length)];
 function plant(k, x, z, h = 1.3) { k.turn(x, 0, z, [[0.14, 0], [0.19, 0.34], [0.17, 0.34], [0.01, 0.31]], "#e6e2d8", { sides: 14 }); k.rod([x, 0.3, z], [x, h * 0.7, z], 0.015, "#5a4028"); for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 0.45 + (i / 34) * (h - 0.4), r = 0.34 * Math.sin(0.5 + (i / 34) * 2.3), t = 0.05 + noise(i) * 0.03; k.sheet((u, v) => { const d = v * r, w = Math.sin(v * Math.PI) * t * (u - 0.5) * 2.4; return [x + Math.cos(a) * d - Math.sin(a) * w, y + Math.sin(v * 2.2) * 0.12, z + Math.sin(a) * d + Math.cos(a) * w]; }, 1, 4, pick(["#3f6a34", "#4f7e3c", "#2f5528", "#6a9448"], i)); } }
 function meal(k, x, y, z, i) { k.box(x - 0.19, x + 0.19, y, y + 0.012, z - 0.13, z + 0.13, "#2a1a14"); k.turn(x - 0.05, y + 0.012, z, [[0.035, 0], [0.04, 0.015], [0.078, 0.07]], i % 2 ? "#22406a" : "#7a1c18", { sides: 12 }); k.turn(x - 0.05, y + 0.07, z, [[0.074, 0], [0.04, 0.02], [0.002, 0.028]], "#8a5430", { sides: 12 }); k.turn(x + 0.11, y + 0.012, z - 0.03, [[0.03, 0], [0.034, 0.07]], "#e9e2d0", { sides: 10 }); }
 const furnish={
   rod,box(l,r,y,t,u,v,col){b((l+r)/2,(y+t)/2,(u+v)/2,r-l,t-y,v-u,Number(col.replace('#','0x')))},
   turn(x,y,z,profile,tint,{sides}){
     const rgb=parseInt(tint.slice(1),16);
     for(let i=1;i<profile.length;i++){
       const end=([r,h],j)=>{const a=2*Math.PI*j/sides,[X,Z]=point(x+r*Math.cos(a),z+r*Math.sin(a));return [X,H+y+h,Z]};
       for(let j=0;j<sides;j++)g.face([end(profile[i-1],j),end(profile[i-1],j+1),end(profile[i],j+1),end(profile[i],j)],rgb)
     }
   },
   sheet(fn,w,h,col){
     const pt=(i,j)=>{const [x,y,z]=fn(i/w,j/h),[X,Z]=point(x,z);return [X,H+y,Z]};
     for(let i=0;i<w;i++)for(let j=0;j<h;j++)g.face([pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],parseInt(col.slice(1),16))
   }
 };
 function stair(t,z,width,rise){
   flight({box(x,y,z,w,h,d,col){rod([x,y,z],[x,y+h,z],.057,col)}},[t.x,z],[t.end,z],width,0,rise,STONE,[-1,1],t.n);
   const dx=(t.end-t.x)/t.n,dy=rise/t.n;
   for(let i=0;i<t.n;i++){
     const x=t.x+dx*i,y=(i+1)*dy;
     put('powder',x+dx*.5,y-.024,z,0xd3c6b3,Math.abs(dx)*1.015,.052,width);
     for(let p of [.045,.085,.121])b(x+dx*p,y+.004,z,Math.abs(dx)*.021,.006,width-.05,0x665e56);
     rod([x,y-.016,z-width*.5],[x,y-.016,z+width*.5],.036,steel)
   }
   for(const side of [-1,1])for(let j=0;j<6;j++){
     const x=(side<0?t.x:t.end)+side*Math.sign(dx)*.43,z0=z+width*(j-2.5)/6;
     b(x,side<0?.012:rise+.012,z0,.48,.02,width/6-.004,0xe1ad35)
   }
 }
 function cabinet(x,y,z,w,h){
   put('glassBack',x,y,z-.084,graphite,w+.111,h+.101,.132);
   put('bezel',x,y,z+.002,ink,w+.089,h+.081,.025);
   put('pane',x,y,z+.039,0x657683,w,h);
   put('spot',x+.466*w,y-h/2-.017,z+.027,0x5bf4b8,.017,.009,.017,0,1.571)
 }
 function stall(x,z,w,name,col){
   const front=z+2.86;
   put('oak',x,.493,front-.434,0x9f764e,w-.38,.915,.868);
   put('powder',x,.078,front-.402,graphite,w-.49,.156,.855);
   put('powder',x,.967,front-.434,0xc5ad95,w-.29,.099,.94);
   for(let d=.29;d<w-.2;d+=.132)b(x-w/2+d,.543,front+.016,.035,.732,.027,0xe7c099);
   for(const end of [-1,1]){
     const X=x+end*(w/2-.158);
     put('oak',X,1.49,z+.928,oak,.21,2.98,2.12);
     put('tube',X,.113,z+1.71,steel,.24,.217,.24)
   }
   for(let u=.49;u<w-.4;u+=.97){
     put('tube',x-w/2+u,2.903,z+1.71,ink,.197,.095,.197);
     put('spot',x-w/2+u,2.851,z+1.71,white,.139,.017,.139)
   }
   // Bent glass showcase and folded shelf-edge labels, in front of the goods.
   const left=x-w*.5+.33,l=w*.54;
   put('pane',left+l*.5,1.251,front-.03,0xbccfca,l,.469,1,0,-.19);
   put('pane',left+l*.5,1.477,front-.329,0xadbfc2,l,.521,1,0,Math.PI/2);
   for(let i=0;i<3;i++){
     const X=left+l*i*.5;
     rod([X,1.01,front],[X,1.48,front-.072],.023);
     rod([X,1.48,front-.072],[X,1.48,front-.59],.021)
   }
   for(let i=0;i<5;i++){
     const X=left+l*(i+.5)/5;
     put('powder',X,1.104,front-.302,i%2?0xf0dac3:col,l*.18,.157,.347);
     put('powder',X,1.060,front-.115,white,.168,.066,.013,0,-.2)
   }
   put('glassBack',x+w*.26,1.204,front-.36,ink,.39,.271,.085,0,-.21);
   put('tube',x+w*.26,1.104,front-.36,steel,.081,.19,.081)
 }
 function cafe(){
   for(const [x,z,w,sign] of [[26,-13.64,16,-1],[31,-17.098,11.8,1]]){
     const angle=sign>0?0:Math.PI;
     put('oak',x,.478,z+.18*sign,0x855839,w,.962,.46);
     put('powder',x,.982,z+.24*sign,0xd3b696,w,.083,.635);
     for(let d=-w*.5+.3;d<w*.5;d+=.44){
       put('oak',x+d,.48,z+.424*sign,oak,.053,.86,.052);
       if(d+w*.5<4.6)meal(furnish,x+d,1.028,z+.293*sign,Math.floor(d))
     }
     for(let i=-4;i<=4;i++){
       put('pane',x+i*w/9,1.866,z+.034*sign,0x849c9e,w/9-.02,1.58,1,angle);
       put('tube',x+i*w/9,2.449,z+.21*sign,0x765237,.252,.216,.252);
       put('spot',x+i*w/9,2.333,z+.21*sign,0xffe6ab,.195,.02,.195);
       rod([x+i*w/9,2.55,z+.21*sign],[x+i*w/9,3.16,z+.21*sign],.014)
     }
   }
 }
 function gallery(){
   // Observation window head, opening light hinges, telescope pedestal & eyepieces.
   for(let x=-5.8;x<26;x+=2.12){
     put('pane',x,1.93,-33.59,0x92afbf,2.11,2.06);
     put('powder',x+1.05,1.92,-33.53,0x9da6aa,.051,2.19,.076);
     b(x,2.83,-33.49,2.12,.08,.112,ink)
   }
   for(const x of [1.3,13.74,23.89]){
     const z=-32.54;
     for(const [y,r,h,c] of [[.032,.523,.064,ink],[.092,.351,.072,steel],[.671,.102,1.14,steel],[1.193,.212,.107,ink],[1.267,.31,.073,steel]])
       put('tube',x,y,z,c,r,h,r);
     put('glassBack',x,1.34,z,0x566b73,.46,.251,.356);
     for(const d of [-1,1]){
       for(const [delta,w,l,c] of [[0,.137,.493,ink],[-.201,.18,.145,graphite],[.243,.108,.13,steel],[.32,.093,.075,ink],[.363,.063,.02,0x496779]])
         put('tube',x+.122*d,1.40+delta*.11,z+delta,c,w,l,w,0,1.46)
     }
   }
   for(let i=0;i<4;i++){
     const x=2.4+i*3.26;
     board(x,1.58,-27.532,2.85,.45,['十勝平野   TOKACHI','日高山脈   HIDAKA','滑走路   RUNWAY','帯広空港   OBO'][i],0x294653,white,Math.PI)
   }
 }
 function bridge(){
   for(const d of [-1,1]){
     const x=42+d*2.23;
     for(const y of [.68,.91])rod([x,y,-33.62],[x,y,-52.83],.064,oak,true);
     for(let z=-34.38;z>-52.9;z-=1.53){
       put('bezel',x+d*.151,1.87,z-.75,steel,1.542,1.33,.11,Math.PI/2);
       put('pane',x+d*.202,1.87,z-.75,0xa1b7c8,1.514,1.244,1,Math.PI/2);
       for(const y of [.68,.91])rod([x,y,z],[x+d*.198,y-.097,z],.036)
     }
   }
   const len=Math.hypot(16,21),s=-16/len,c=21/len,angle=Math.atan2(s,c);
   const pt=(t,w,y)=>[42+s*t+c*w,Pier18R.height(t)-H+y,-53-c*t+s*w];
   for(let i=1;i<18;i++){
     const t=len*i/18;
     for(const d of [-1,1]){
       const a=angle+d*Math.PI/2;
       if(i%2)put('lip',...pt(t+.72,.988*d,1.505),0x8f999c,.733,.97,.052,a);
       if(i%6===0)for(let j=-2;j<=2;j++){
         const v=t+j*.041;
         rod(pt(v,.969*d,.07),pt(v,.969*d,2.29),.037,j%2?0x31343a:0x676768);
         rod(pt(v,.969*d,2.29),pt(v,.851*d,2.392),.037,graphite);
         rod(pt(v,.851*d,2.392),pt(v,0,2.392),.037,graphite)
       }
     }
   }
   for(let t=1.8;t<len-1.15;t+=1.84)put('bezel',...pt(t-.34,0,2.353),steel,.336,1.39,.039,angle,Math.PI/2);
   put('lip',24.699,Pier18R.sill+1.005-H,-74,0x9c9b97,1.23,2.23,.091,-Math.PI/2)
 }
 function details(){
   if(k===0){
     for(const x of [14.5,32.5]){
       put('oak',x,.565,-1.37,0xc99665,4.32,1.05,.126);
       put('powder',x,1.105,-.77,0xd8cbb5,4.67,.137,1.23);
       put('tube',x, .092,-1.47,steel,.134,.179,.134);
       for(const d of [-1,1])cabinet(x+d,1.475,-.897,.64,.61)
     }
     for(const x of [37,39.8]){
       put('pane',x,1.395,-12.63,0x849cad,.417,2.717);
       put('bezel',x,1.395,-12.65,steel,.444,2.769,.123)
     }
     for(const x of [-29.53,18.59,46.83])plant(furnish,x,-12.019,1.53);
     for(const x of [20.3,24.37,28.44,32.51,36.58,40.65,44.72,48.79,52.86]){
       put('powder',x,2.763,-12.916,0xc6b399,.063,1.015,.077);
       put('oak',x,.534,-12.941,oak,4.06,.794,.049)
     }
     for(let i=0;i<5;i++)put('case',23+i*4.3,.799,-28.51,[ink,0x546075,0x735f42,0x753637,0x477261][i],1,1,1,.13*i)
   }else if(k===1){
     cafe();bridge();
     for(const x of [-.92,13]){
       put('bezel',x,1.335,-20.65,steel,2.64,2.702,.175);
       for(const d of [-1,1]){
         const X=x+1.98*d;
         put('lip',X,1.813,-20.602,0xd2d7da,1.296,1.144,.168);
         put('glassBack',X,1.798,-20.568,ink,1.094,.851,.083);
         for(let a=-.428;a<.51;a+=.107)put('powder',X+a,1.866,-20.505,0x2e333a,.104,.623,.019,0,-.081);
         for(let i=0;i<9;i++)put('tube',X,1.304,-20.48+i*.139,steel,.092,1.183,.092,0,0,Math.PI/2)
       }
     }
     for(const x of [-25]){
       put('bezel',x,3.35,-32.304,graphite,5.66,1.372,.046);
       for(const d of [-1,1]){
         put('oak',x+d*2.54,.557,-31.961,oak,1.374,.982,.108);
         put('counter',x+d*2.54,0,-32.33,0x486776,.977,.992,1);
         put('pane',x+d*1.211,.692,-32.541,0x708392,.538,.864)
       }
     }
   }else gallery()
 }
 return {details,stair,stall,cabinet}
}
