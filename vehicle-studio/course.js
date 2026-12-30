// VEHICLE STUDIO / 01. Independent, fictional proving ground. SI, front -Z.
window.makeCourse = function makeCourse(T,scene){
 'use strict';
 const {cos,sin,PI,min,max,hypot,floor,abs}=Math, tau=2*PI, length=556, half=278, D=.25;
 const group=new T.Group();group.name='Course_01';scene.add(group);
 let seed=791;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=(t,a,b)=>min(b,max(a,t)),wrap=s=>((s%length)+length)%length;
 const starts=[54,149,332,427];
 // Ease the horizontal curvature at each tangent. The oppositely directed
 // half-laps have the same local plan, so their integrated translations cancel.
 function heading(s){
   const h=floor(s/half),t=s-h*half;
   function turn(x){
     const a=9,b=63;
     if(x<=0)return 0;
     if(x>=b)return -PI*.5;
     if(x>b-a)return -PI*.5-turn(b-x);
     const area=x<a? .5*(x-a/PI*sin(PI*x/a)):x-a/2;
     return -PI*.5*area/(b-a)
   }
   let k=-h*PI+turn(t-54)+turn(t-149);
   if(t>=214&&t<=274){const p=(t-214)/60*PI;k+=.235*sin(2*p)*sin(p)**2}
   return k
 }
 const route=[[0,0]];
 for(let i=0;i<length/D;i++){
   const [x,z]=route[i],a=heading((i+.5)*D);
   route.push([x-sin(a)*D,z-cos(a)*D]);
 }
 const rise=(s,a,b)=>.5-.5*cos(clamp((s-a)/(b-a),0,1)*PI);
 function altitude(s){return 6.2*(rise(s,49,153)-rise(s,181,295))}
 function sample(m){
   let s=wrap(m),i=floor(s/D),r=s/D-i,[x,z]=route[i],[X,Z]=route[i+1],yaw=heading(s);
   let zone=s<26||s>548?'発進直線':s<52?'交差点':s<118?'上りカーブ':s<165?'展望区間':s<214?'下りカーブ':s<294?'下りＳ字':s<332?'直線区間':s<395?'南カーブ':s<427?'計測区間':s<491?'最終カーブ':'Ｓ字';
   return {x:x+(X-x)*r,y:altitude(s),z:z+(Z-z)*r,yaw,pitch:Math.atan((altitude(s+.02)-altitude(s-.02))/.04),curvature:(heading(s+.02)-heading(s-.02))/.04,zone}
 }
 const coord=(q,u=0,h=0,v=0)=>[q.x+cos(q.yaw)*u-sin(q.yaw)*v,q.y+h,q.z-sin(q.yaw)*u-cos(q.yaw)*v];
 const at=(s,u=0,h=0)=>coord(sample(s),u,h);
 // Batch geometry by material. One procedural asphalt tile and one sign atlas.
 const cache=new Map();
 const col=c=>{if(!cache.has(c))cache.set(c,new T.Color(c));return cache.get(c)};
 const batches={};
 const earth='Land',asphalt='Road',stripes='Markings',concrete='Kerbs',brick='Buildings',metal='Street',leaf='Trees',lamp='Lamp',ink='Signs',red='Red',go='Green',sky='Ridges',wash='Cast';
 function vertex(f,p,c,uv){f.p.push(...p);f.c.push(c.r,c.g,c.b);if(uv)f.u.push(...uv)}
 function quad(type,c,a,b,d,e,uv,ta){
   const f=batches[type]??={p:[],c:[],i:[],u:[]},i=f.p.length/3;
   const color=col(c),p=[a,b,d,e];
   for(let j=0;j<(e?4:3);j++){
     let tex=uv?.[j];if(type===asphalt)tex=[p[j][0]*.23,p[j][2]*.23];
     vertex(f,p[j],ta?.[j]||color,tex)
   }
   f.i.push(i,i+1,i+2);if(e)f.i.push(i,i+2,i+3)
 }
 function box(type,c,[x,y,z],w,h,l,a=0){
   const dx=cos(a)*w/2,dz=-sin(a)*w/2,lx=sin(a)*l/2,lz=cos(a)*l/2;
   const p=[[-dx-lx,-dz-lz],[dx-lx,dz-lz],[dx+lx,dz+lz],[-dx+lx,-dz+lz]];
   let t=p.map(([u,v])=>[x+u,y+h/2,z+v]),b=p.map(([u,v])=>[x+u,y-h/2,z+v]);
   for(let i=0;i<4;i++){let j=(i+1)%4;quad(type,c,b[i],t[i],t[j],b[j])}
   quad(type,c,t[3],t[2],t[1],t[0]);quad(type,c,b[0],b[1],b[2],b[3])
 }
 function post(type,c,[x,y,z],h,r,t=r,n=7){
   let b=[],a=[];
   for(let j=0;j<n;j++){let f=tau*j/n;b.push([x+r*cos(f),y,z+r*sin(f)]);a.push([x+t*cos(f),y+h,z+t*sin(f)])}
   for(let j=0;j<n;j++){let k=(j+1)%n;quad(type,c,b[j],a[j],a[k],b[k]);quad(type,c,a[k],a[j],[x,y+h,z])}
 }
 function band(type,color,s0,s1,u0,u1,h0,h1=h0,step=1.5){
   let n=Math.ceil((s1-s0)/step);
   for(let j=0;j<n;j++){
     let a=s0+(s1-s0)*j/n,b=s0+(s1-s0)*(j+1)/n;
     const evalH=(v,s)=>typeof v==='function'?v(s):v;
     quad(type,color,at(a,u0,evalH(h0,a)),at(a,u1,evalH(h1,a)),at(b,u1,evalH(h1,b)),at(b,u0,evalH(h0,b)))
   }
 }
 function canvas(n){const c=document.createElement('canvas');c.width=c.height=n;return [c,c.getContext('2d')]}
 const [tile,ctx]=canvas(256);let img=ctx.createImageData(256,256);
 for(let i=0;i<img.data.length;i+=4){
   const n=231+29*(rand()-.5)+26*(rand()-.5);
   img.data.set([n,n,n,255],i)
 }
 ctx.putImageData(img,0,0);
 const roadTex=new T.CanvasTexture(tile);roadTex.colorSpace=T.SRGBColorSpace;roadTex.wrapS=roadTex.wrapT=T.RepeatWrapping;roadTex.anisotropy=4;
 const [atlas,g]=canvas(1024),sheet=new T.CanvasTexture(atlas);sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
 // Face labels are original canvas typography, not photographs.
 function draw(i,fn){
   g.save();g.translate(i%2*512,floor(i/2)*256);g.beginPath();g.rect(0,0,512,256);g.clip();fn(g);g.restore()
 }
 function letters(txt,x,y,px,c='white',align='center'){
   g.font='bold '+px+'px "Yu Gothic UI", "Hiragino Sans", Arial, sans-serif';g.textBaseline='middle';g.textAlign=align;g.fillStyle=c;g.fillText(txt,x,y)
 }
 draw(0,()=>{
   g.fillStyle='#12579a';g.fillRect(0,0,512,256);
   g.lineWidth=6;g.strokeStyle='white';g.strokeRect(7,7,498,242);
   letters('試験コース',321,77,57);letters('TEST CIRCUIT',322,146,27);letters('第 １ 区 間',322,205,34);
   g.lineWidth=19;g.beginPath();g.moveTo(111,203);g.lineTo(111,63);g.moveTo(71,106);g.lineTo(111,57);g.lineTo(151,106);g.stroke();
 });
 draw(1,()=>{
   g.fillStyle='#fcce41';g.fillRect(0,0,512,256);
   g.fillStyle='#293940';for(let x of [-89,159]){g.beginPath();g.moveTo(x,0);g.lineTo(x+136,0);g.lineTo(x+256,128);g.lineTo(x+136,256);g.lineTo(x,256);g.lineTo(x+120,128);g.fill()}
 });
 draw(2,()=>{
   g.fillStyle='#e8efed';g.fillRect(0,0,512,256);
   g.fillStyle='#168470';g.fillRect(0,0,22,256);letters('車両試験棟',270,91,76,'#193546');letters('VEHICLE STUDIO',266,178,44,'#236454')
 });
 draw(3,()=>{
   g.fillStyle='#27624f';g.fillRect(0,0,512,256);letters('展望区間',257,78,75);letters('RIDGE   06.2 m',255,172,41)
 });
 draw(4,()=>{
   g.beginPath();g.arc(256,128,123,0,tau);g.fillStyle='#de3948';g.fill();
   g.beginPath();g.arc(256,128,98,0,tau);g.fillStyle='#fcf9eb';g.fill();letters('40',256,134,115,'#215694')
 });
 draw(5,()=>{
   g.fillStyle='#1b514e';g.fillRect(0,0,512,256);letters('Ｓ字区間',257,77,76);letters('S   BENDS',255,175,43)
 });
 draw(6,()=>{
   g.fillStyle='#163a42';g.fillRect(0,0,512,256);
   g.fillStyle='#f8be46';g.fillRect(13,15,120,226);
   letters('01',72,126,94,'#162e3a');letters('試験車路',314,87,72);letters('TEST   LANE',316,170,40)
 });
 draw(7,()=>{g.fillStyle='#e8f0ee';g.fillRect(0,0,512,256);letters('P   駐車場',255,80,77,'#216a66');letters('PARKING',250,176,47,'#164346')});
 function panel(i,q,u,h,w,d,v=0,flip=false){
   const s=i%2*.5,t=1-floor(i/2)*.25;
   let a=flip? -1:1;
   quad(ink,0xffffff,coord(q,u-a*w/2,h-d/2,v),coord(q,u+a*w/2,h-d/2,v),coord(q,u+a*w/2,h+d/2,v),coord(q,u-a*w/2,h+d/2,v),[[s+.002,t-.248],[s+.498,t-.248],[s+.498,t-.002],[s+.002,t-.002]])
 }
 const road=0x65686b,white=0xf5f5e9,ochre=0xf8ac43,steel=0xb7c5c7,as=0x859296;
 // Left-hand traffic. Surface origin is the driven lane centre, not the divider.
 const left=-2.15,right=5.85,mid=1.85;
 band(asphalt,road,0,length,left,right,0,0,.5);
 band(earth,0x80a063,0,length,left-2.1,left-12,-.04,s=>-altitude(s)-.28,2);
 band(earth,0x7d995d,0,length,right+2.1,right+12,-.04,s=>-altitude(s)-.28,2);
 const gaps=[[0,35],[49,length]];
 function edge(a,b,f){
   let l=f<0?left:right;
   band(concrete,0x848c91,a,b,l,l,.01,.135);
   band(concrete,0xdedfd8,a,b,l,l+f*.23,.135,.135);
   band(concrete,0xb5b4ae,a,b,l+f*.23,l+f*2.21,.124,.124);
   band(concrete,0xc2c7bc,a,b,l+f*2.21,l+f*2.21,.124,-.1);
   band(concrete,0x8b8e90,a,b,l,l-f*.21,.009,.009);
   band(stripes,white,a,b,l-f*.28,l-f*.41,.014,.014,.8);
   for(let j=a;j<b-1.75;j+=1.75)band(concrete,0x838a86,j,j+.021,l,l+f*2.16,.141,.14);
   for(let j=a+5;j<b-.5;j+=14){
    band(concrete,0x374548,j,j+.48,l-f*.014,l-f*.19,.017);
    for(let k=0;k<6;k++)band(concrete,0x929898,j+.035+k*.08,j+.063+k*.08,l-f*.014,l-f*.19,.02)
   }
 }
 for(let [a,b] of gaps)for(let f of [-1,1])edge(a,b,f);
 for(let [a,b] of [[50,117],[149,214],[332,395],[427,490]])band(stripes,ochre,a,b,mid-.077,mid+.077,.017,.017,.8);
 for(let [a,b] of [[0,36.5],[117,149],[214,332],[395,427],[490,556]])for(let j=a+1;j<b-1;j+=7)band(stripes,white,j,min(j+3,b),mid-.075,mid+.075,.017,.017,.8);
 // Arrows on both sides of the intersection are aligned with each direction.
 function arrow(s,u,dir){
   function p(x,y){return at(s+y*dir,u+x*dir,.022)}
   quad(stripes,white,p(-.09,-1.7),p(.09,-1.7),p(.09,.46),p(-.09,.46));
   quad(stripes,white,p(-.57,.25),p(.57,.25),p(0,1.75))
 }
 for(let s of [19,28,120,299,322,412,546])arrow(s,0,1);
 for(let s of [60,139,304,402,530])arrow(s,3.7,-1);
 // At-grade cross street, local fillets and crossing paint. The through road is uncut.
 for(const sign of [-1,1]){
   const l=sign<0?left:right;
   const end=l+sign*64;
   function strip(x,X,z,Z,y,color=white,type=stripes){
    quad(type,color,[x,y,z],[X,y,z],[X,y,Z],[x,y,Z])
   }
   strip(l,end,-46,-38,.004,road,asphalt);
   strip(l+sign*6.73,end,-42.075,-41.925,.016,ochre);
   strip(l+sign*6.36,l+sign*6.7,-42,-42-sign*3.7,.021);
   for(let i=0;i<9;i++)strip(l+sign*3.4,l+sign*5.84,-45.8+i*.852,-45.34+i*.852,.02);
   for(let k of [-1,1]){
     let z=-42+k*4;
     strip(l+sign*3,end,z-k*.28,z-k*.43,.021);
     strip(l+sign*3,end,z,z+k*2.15,.123,0xb4b3ae,concrete);
     quad(concrete,0xafb1ab,[l+sign*3,.123,z],[end,.123,z],[end,0,z],[l+sign*3,0,z]);
     function arc(j,r,h){const p=j*PI/20;return [l+sign*(3-r*cos(p)),h,-42+k*(7-r*sin(p))]}
     for(let j=0;j<10;j++){
      quad(asphalt,road,[l,.005,z],arc(j,3,.005),arc(j+1,3,.005));
      quad(concrete,0xb4b3ae,arc(j,3,.123),arc(j+1,3,.123),arc(j+1,.02,.123),arc(j,.02,.123));
      quad(concrete,0xd4d6cd,arc(j,3,.123),arc(j+1,3,.123),arc(j+1,3,.004),arc(j,3,.004));
      quad(stripes,white,arc(j,3.28,.016),arc(j+1,3.28,.016),arc(j+1,3.41,.016),arc(j,3.41,.016))
     }
     strip(l+1.09*sign,l+3.01*sign,-42+k*5.1,-42+k*7,.122,0xb4b3ae,concrete);
     strip(l+2.2*sign,l+3.10*sign,-42+k*6.15,-42+k*7.09,-.014,0xa1ad87,concrete);
     // Truncated domes and a yellow tactile stem to each kerb return.
     strip(l+1.02*sign,l+1.39*sign,-42+k*5.9,-42+k*7.3,.143,0xd8ae41);
     strip(l+.57*sign,l+1.97*sign,-42+k*5.85,-42+k*6.23,.144,0xe5c35c);
     for(let w=0;w<7;w++)strip(l+sign*(.59+.2*w),l+sign*(.65+.2*w),-42+k*5.89,-42+k*6.19,.147,0xe7ae35);
     for(let p0 of [2.61,4.15]){
       const base=[l+sign*p0,.115,-42+k*5.21];
       post(metal,as,base,.78,.069,.061);
       post(metal,white,[base[0],.731,base[2]],.085,.073);
       post(metal,0x3c484a,[base[0],.884,base[2]],.052,.072)
     }
   }
 }
 for(const s of [38.53,45.47])for(let j=0;j<9;j++)band(stripes,white,s-.91,s+.91,left+.34+j*.864,left+.814+j*.864,.026);
 band(stripes,white,36.48,36.85,left+.27,mid-.045,.024);
 band(stripes,white,47.15,47.52,mid+.045,right-.27,.024);

 // The signal is kept on red until the controller reports the end of the hold.
 function signal(q){
   let p=(u,y,v=0)=>coord(q,u,y,v),a=q.yaw;
   post(metal,0x626e76,p(-2.8,.02),6.05,.124,.092,12);
   for(const h of [5.17,5.78])box(metal,0x566465,p(-1.04,h),3.78,.085,.10,a);
   box(metal,0x253839,p(.10,5.38,-.15),1.41,.49,.21,a);
   box(metal,0x323f41,p(.10,5.64,-.30),1.46,.052,.38,a);
   const disc=(x,y,r,v,type,color)=>{
     for(let j=0;j<18;j++){
       const d=i=>p(x+r*cos(i*tau/18),y+r*sin(i*tau/18),v);
       quad(type,color,p(x,y,v),d(j),d(j+1))
     }
   };
   for(let k of [-1,0,1]){
     let x=.1+k*.448;
     disc(x,5.38,.211,-.26,metal,0x0f1415);disc(x,5.38,.168,-.27,k===1?red:k===-1?go:metal,k===1?0xff3727:k===-1?0x29edab:0x3b352a);
     disc(x,5.38,.095,-.28,k===1?red:k===-1?go:metal,k===1?0xff9273:k===-1?0x62ffbf:0x362e23)
   }
   box(metal,0x273641,p(-2.81,3.44,-.08),.34,.79,.28,a);
   box(red,0xf6573d,p(-2.81,3.63,-.23),.21,.21,.018,a);
   box(go,0x42f6ad,p(-2.81,3.26,-.23),.21,.21,.018,a);
   box(metal,0xcacbcc,p(-2.83,1.32),.45,.71,.37,a)
 }
 signal(sample(49.5));signal({x:3.7,y:0,z:-34.5,yaw:PI});
 const arches=[[14,0],[124,3],[225,5],[305,6],[469,4],[536,6]];
 for(const [s,i] of arches){
  let q=sample(s),u=-3.16,h=i===4?3.2:3.51,w=i===4?1.58:2.36,d=i===4?.79:1.18;
  post(metal,steel,coord(q,u,0),h,.077,.069);
  if(i!==4)box(metal,0xa0b5b9,coord(q,u,h,0),w+.08,d+.08,.105,q.yaw);
  panel(i,q,u,h,w,d,-.067)
 }
 // Distant landscape and a small water edge viewed from the highest curve.
 quad(earth,0x8ea56c,[-550,-.23,450],[550,-.23,450],[550,-.23,-550],[-550,-.23,-550]);
 quad(earth,0x669eac,[-440,-.14,-111],[540,-.14,-111],[540,-.14,-470],[-440,-.14,-470]);
 for(let tier=0;tier<3;tier++){
   const count=88,r=235+97*tier;
   const peaks=Array.from({length:count},(_,i)=>{
     let a=i/count*tau;
     return 19+18*tier+7*sin(6*a+tier*2)+6*sin(11*a+tier)+13*rand()
   });
   for(let j=0;j<count;j++){
     const p=(i,k=1,h=1)=>{
      let t=i/count*tau;
      return [50+r*k*cos(t),peaks[i%count]*h-2,r*k*sin(t)]
     };
     quad(sky,[0x678976,0x769795,0x98acbf][tier],p(j,.78,0),p(j+1,.78,0),p(j+1),p(j));
   }
 }
 // White shoulder barriers and rail posts on curves, with a warm marker band.
 for(let [a,b] of [[7,33],[52,204],[214,247],[261,305],[325,398],[425,497],[509,536]])
 for(let sign of [-1,1]){
   let u=(sign>0?right:left)+sign*.43;
   for(let j=a;j<b;j+=3.1){
    post(metal,steel,at(j,u,.1),.91,.067,.055);
    if((Math.round((j-a)/3.1)%2)===0){
      post(metal,white,at(j,u,1.02),.17,.048);
      post(metal,sign===1?0xe7803a:0xffefe3,at(j,u,1.19),.097,.064)
    }
   }
   post(metal,steel,at(b,u,.1),.91,.066,.057);
   for(let h of [.47,.73]){
     band(metal,0xaebcbe,a,b,u,u,h,h+.156,2);
     band(metal,white,a,b,u,u-sign*.071,h+.15,h+.18,2);
     band(metal,0xa3afb3,a,b,u,u-sign*.064,h,h+.069,2)
   }
   if(sign===-1&&a===52)band(metal,0xea9746,a,b,u-sign*.021,u-sign*.021,.744,.779,1.8)
 }
 for(let base of starts)for(let j=0;j<5;j++){
    const s=base+12+10*j,u=-3.51,q=sample(s);
    q.yaw+=.38;
    let p=coord(sample(s),u,0);
    let f={x:p[0],y:p[1],z:p[2],yaw:q.yaw};
    post(metal,steel,coord(f,0,0,.08),1.73,.057);
    box(metal,0x33403b,coord(f,0,1.7),1,.58,.083,q.yaw);panel(1,f,0,1.7,.97,.54,-.046)
 }
 // Lamp halos are a single additive surface pass, included only at dusk.
 const [halo,hctx]=canvas(128);
 let glow=hctx.createRadialGradient(64,64,0,64,64,64);
 glow.addColorStop(0,'rgba(255,229,185,.84)');glow.addColorStop(.41,'rgba(255,222,165,.35)');glow.addColorStop(1,'rgba(255,222,165,0)');
 hctx.fillStyle=glow;hctx.fillRect(0,0,128,128);
 const glowTex=new T.CanvasTexture(halo);glowTex.colorSpace=T.SRGBColorSpace;
 for(let s=6,k=0;s<556;s+=22,k++){
   if(s>31&&s<51)continue;
   let q=sample(s),sign=k%2?1:-1,u=sign>0?right+1.45:left-1.45;
   post(metal,0x4e6063,coord(q,u,.1),7.5,.136,.07);
   box(metal,0x5f6c70,coord(q,u-sign*1.3,7.61),2.66,.09,.11,q.yaw);
   box(metal,0x66797f,coord(q,u-sign*2.58,7.55),1.02,.179,.39,q.yaw);
   box(lamp,0xffe8c3,coord(q,u-sign*2.62,7.44),.92,.063,.362,q.yaw);
   const center=u-sign*3.8;
   for(let i=0;i<8;i++){
    let a=s-7+i*1.75,b=a+1.75;
    quad(wash,0xffffff,at(a,center-4.6,.04),at(a,center+4.6,.04),at(b,center+4.6,.04),at(b,center-4.6,.04),[[0,i/8],[1,i/8],[1,(i+1)/8],[0,(i+1)/8]])
   }
 }
 // Soft station lighting over the two crossing approaches.
 for(let s of [37,47]){
   for(let f of [-1,1]){
     let center=mid+1.82*f;
     quad(wash,0xffffff,at(s-6.5,center-5,.069),at(s-6.5,center+5,.069),at(s+6.5,center+5,.069),at(s+6.5,center-5,.069),[[0,0],[1,0],[1,1],[0,1]])
   }
 }
 // Registration bands and split timing structures on the south straight.
 for(let s of [400,422]){
   let q=sample(s);
   for(let i=0;i<14;i++)band(stripes,i%2?white:0x43464a,s,s+.26,left+.3+i*.52,left+.82+i*.52,.024);
   for(let i=0;i<14;i++)band(stripes,i%2?0x43464a:white,s+.26,s+.52,left+.3+i*.52,left+.82+i*.52,.024);
   for(let f of [-1,1]){
    let u=(f>0?right:left)+f*.97;
    post(metal,0x515b64,at(s,u),5.82,.126,.124);
    box(metal,0x2b3745,coord(q,u,.75),.43,1.5,.43,q.yaw);
    for(let j=0;j<3;j++)box(metal,0xffb349,coord(q,u,.38+.24*j),.44,.115,.44,q.yaw)
   }
   box(metal,0x334452,coord(q,mid,5.67),10.36,.41,.67,q.yaw);
   panel(6,q,mid,5.95,2.74,1.37,-.38);
   for(let j=0;j<2;j++)box(lamp,0xffedd7,coord(q,j*3.7,5.44),1.26,.046,.31,q.yaw)
 }
 // Modular industrial buildings. Columns, fins, shadow reveals, signs and glass.
 const lots=[];
 function office(x,z,w,d,a,n,variant=0){
  let q={x,y:-.19,z,yaw:a},p=(u,y,v=0)=>coord(q,u,y,v);
  lots.push([x,z,hypot(w,d)*.5+1]);
  const h=n*3.64,stone=[0xe1e2d8,0xc0c7c7,0xcac7bd,0xd8d9d4][variant%4];
  box(brick,stone,p(0,h/2),w,h+.23,d,a);
  box(brick,0x475461,p(0,h+.24),w+.91,.25,d+.97,a);
  box(brick,0x828e90,p(0,h+.67),w*.51,.64,d*.5,a);
  for(let f of [-1,1]){
    for(let y=0;y<n;y++){
     const v=-f*d/2,h0=y*3.64;
     box(brick,y===0?0x344350:0x486477,p(0,h0+1.82,v-f*.025),w-.6,2.41,.21,a);
     box(brick,0x80969e,p(0,h0+2.52,v-f*.139),w-.7,.923,.038,a);
     box(brick,0x81959c,p(0,h0+.82,v-f*.15),w-.7,.085,.055,a);
     box(brick,0xb2bcbe,p(0,h0+3.25,v-f*.275),w+.6,.13,.72,a);
     for(let j=0;j<w-1;j+=2.6){
       let u=j-w/2+.75;
       if(y&&rand()<.37)box(lamp,0xf2e2be,p(u+1,h0+2.31,v-f*.162),1.85,.17,.036,a)
     }
    }
    for(let j=0;j<w;j+=2.6)box(brick,stone,p(j-w/2+.3,h/2,-f*(d/2+.29)),.145,h+.05,.22,a);
  }
  if(variant===0){
   box(brick,0xf6f6ee,p(2,h-.95,-d/2-.61),7.8,3.9,.37,a);
   panel(2,q,2,h-.95,7.66,3.81,-d/2-.81);
   box(brick,0x2f484d,p(-w*.28,h/2,-d/2-.68),w*.12,h+.4,.86,a);
   box(brick,0x138a7d,p(-w*.28-.43,h/2,-d/2-1.15),.55,h+.56,.11,a)
  }
 }
 office(-23,-15,27,20,PI/2,3);
 office(30,-18,23,20,-PI/2,2,2);
 office(-29,-68,28,21,PI/2-.14,2,1);
 office(27,-61,21,15,0,2,2);
 office(80,16,38,15,-PI/2,3,0);
 office(38,17,16,21,PI/2,2,1);
 office(20,52,22,14,PI/2,2,3);
 office(135,-22,38,14,PI/2,2,2);
 office(132,34,29,17,PI/2,3,0);
 office(50,137,42,19,PI,2,0);
 for(let i=0;i<48;i++){
  let a=tau*i/48,r=155+rand()*75,x=50+cos(a)*r,z=sin(a)*r;
  if(z< -103)continue;
  let h=7+rand()**2*28,w=11+rand()*15;
  box(brick,[0x82969e,0xc4c3bc,0xccd1ca,0xbfc0b7][i%4],[x,h/2-.31,z],w,h,w*.77);
  for(let j=4;j<h-1;j+=4)box(brick,0x74909a,[x,j,z],w+.13,1.43,w*.77+.16)
 }
 // Site entrance access apron and parked test-bay outlines.
 quad(earth,0x727b80,[8.12,-.018,1],[35,-.018,1],[35,-.018,-33],[8.12,-.018,-33]);
 for(let j=0;j<9;j++)box(concrete,white,[15,.026,-2-j*2.7],5.1,.013,.097);
 panel(7,{x:9,y:0,z:-6,yaw:-.31},0,2.08,1.32,.66);
 post(metal,as,[9,0,-6],2,.064);

 // Service bays, painted curbs and a pedestrian garden.
 for(let k=0;k<8;k++){
   let z=-3.36-2.7*k;
   box(concrete,0x8a9297,[17.04,.02,z],.24,.21,1.43);
   box(concrete,0xf3c25f,[16.91,.06,z],.027,.11,.97);
 }
 for(let z of [-3,-11,-18,-26]){
   const x=-7.55;
   box(brick,0x7a8682,[x,.078,z],1.28,.58,5.9);
   box(brick,0xd2d6cc,[x,.37,z],1.38,.11,6.02);
   for(let k=0;k<8;k++){
     post(leaf,[0x70954d,0x648840,0x577d42,0x729049][k%4],[x,.38,z+2.3-.675*k],.73+.13*sin(k),.58,.44);
     post(leaf,0x89a55c,[x,.86+.13*sin(k),z+2.3-.675*k],.32,.47,.31)
   }
 }
 // A short overhead supply line marks the urban part of the loop.
 // Place support points beyond the kerb, with parabolic spans over the cross street.
 const poles=[[-8.41,26],[-7.73,7],[-5.25,-13],[-5.29,-30],[-6.02,-56],[-7.82,-74]];
 for(let i=0;i<poles.length;i++){
   const [x,z]=poles[i];
   post(metal,0x90928b,[x,-.29,z],9.97,.178,.115);
   post(metal,0x374247,[x,1.03,z],1.18,.187);
   for(let j=0;j<3;j++)post(metal,0xe6ae46,[x,1.12+.39*j,z],.138,.192);
   box(metal,0x51595a,[x,8.78,z],1.73,.106,.121);
   box(metal,0x566569,[x+.27,6.54,z],.54,.146,.23);
   post(metal,0x919891,[x-.34,6.72,z],.91,.25);
   for(let d of [-.68,.68,0,.4]){
     const h=d===0?9.67:d===.4?6.61:8.83;
     post(metal,0x525b58,[x+d,h,z],.25,.045);
     post(metal,0xbbc9bc,[x+d,h+.12,z],.081,.083);
     if(i){
       const [px,pz]=poles[i-1];
       const pt=(k,l,n)=>{let t=(k/8);return [x+d+(px-x)*t+l,h+.21-2.35*t*(1-t)+n,z+(pz-z)*t]};
       let r=d===.4?.035:.017;
       for(let j=0;j<8;j++){
         quad(metal,0x29333c,pt(j,-r,0),pt(j,r,0),pt(j+1,r,0),pt(j+1,-r,0));
         quad(metal,0x29333c,pt(j,0,-r),pt(j,0,r),pt(j+1,0,r),pt(j+1,0,-r))
       }
     }
   }
 }
 // Protective cones outside the marked bays. Amber band and weighted base.
 for(let j=0;j<4;j++){
   const x=11.3+j*2.1,z=-28.42;
   box(metal,0x35393a,[x,.025,z],.44,.073,.44);
   post(metal,0xec542f,[x,.05,z],.635,.183,.035);
   post(metal,0xfff3df,[x,.36,z],.113,.121,.098)
 }
 // Splayed entrance apron keeps the office facade above a paved surface.
 quad(earth,0xa1a394,[-6,-.011,-1],[-20,-.011,-1],[-20,-.011,-31],[-6,-.011,-31]);
 quad(earth,0x999f9d,[12,.064,-47.5],[49,.064,-47.5],[49,.064,-70],[12,.064,-70]);
 for(let i=0;i<6;i++){
   let x=16.4+i*4.12;
   box(brick,0xa1aba3,[x,.39,-49],.31,.88,.31);
   box(lamp,0xffeed0,[x,.82,-49],.33,.061,.33)
 }
 // White slip poles and an orange mirror anchor the junction.
 for(let [x,z] of [[-4.9,-49.3],[8.63,-35.7]]){
   post(metal,0xe48734,[x,0,z],3.39,.078);
   for(let b=0;b<2;b++){
     let q={x:x+(b-.5)*.74,z,y:3.1,yaw:b?.57:-.67};
     for(let i=0;i<16;i++){
      let d=(j,r,v)=>coord(q,cos(tau*j/16)*r,sin(tau*j/16)*r,v);
      quad(metal,0xee883e,[q.x,q.y,q.z],d(i,.41,0),d(i+1,.41,0));
      quad(metal,0xb0c3c3,coord(q,0,0,-.026),d(i,.336,-.026),d(i+1,.336,-.026))
     }
   }
 }
 // Branches and several offset foliage crowns keep trunks visible at eye level.
 const leafShapes=[],wood=0x746656;
 function tree(x,z,h=6,small=false){
   const r=h*(.17+rand()*.05);
   post(leaf,wood,[x,-.30,z],h*.66,r*.14,.074,7);
   const i=floor(rand()*5);
   let hue=[0x66824a,0x527446,0x628655,0x789552,0x4e7958][i];
   let levels=small?3:5;
   for(let j=0;j<levels;j++){
    let a=j*2.4+rand()*.8,R=j===0?0:r*.55;
    let c=col(hue).clone().multiplyScalar(j===0?1.12:.82+.29*rand());
    leafShapes.push([x+R*cos(a),h*(j==0?.84:.52+.16*rand()),z+R*sin(a),r*(j? .68:.87),h*(j?.19:.216),r*.83,c,a])
   }
 }
 let occupied=[];
 function clear(x,z,gap=2){
   if((x>5&&x<42&&z<-1&&z>-35)||abs(z+42)<9&&x>-76&&x<82||z < -110)return false;
   if(lots.some(([a,b,r])=>hypot(a-x,b-z)<r+gap)||occupied.some(([a,b])=>hypot(a-x,b-z)<gap+2.7))return false;
   for(let j=0;j<route.length;j+=10){
    let [a,b]=route[j];if((x-a)**2+(z-b)**2<11**2)return false;
   }
   return true
 }
 for(let s=1;s<length;s+=8.8)for(let f of [-1,1]){
   let [x,y,z]=at(s,f>0?12.8:-11.82);
   if(clear(x,z,1.55)){
    tree(x,z,5.4+rand()*4);occupied.push([x,z])
   }
 }
 for(let i=0;i<220;i++){
  let x=-90+rand()*300,z=-110+rand()*259;
  if(clear(x,z)){
   tree(x,z,4.39+rand()*7.5,true);occupied.push([x,z])
  }
 }
 const foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}),leafShapes.length);
 foliage.name='Course / foliage';const tmp=new T.Object3D;
 for(let i=0;i<leafShapes.length;i++){
  const [x,y,z,a,b,c,color,ang]=leafShapes[i];
  tmp.position.set(x,y,z);tmp.scale.set(a,b,c);tmp.rotation.set(.11,ang,-.14);
  tmp.updateMatrix();foliage.setMatrixAt(i,tmp.matrix);foliage.setColorAt(i,color)
 }
 foliage.receiveShadow=true;foliage.castShadow=true;group.add(foliage);
 const layer={};
 for(let [name,data] of Object.entries(batches)){
   const geo=new T.BufferGeometry;
   geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
   if(data.u.length)geo.setAttribute('uv',new T.Float32BufferAttribute(data.u,2));
   geo.setIndex(data.i);geo.computeVertexNormals();geo.computeBoundingSphere();
   const params={vertexColors:true,side:T.DoubleSide};
   if(name===ink)Object.assign(params,{map:sheet,alphaTest:.32});
   if(name===asphalt)params.map=roadTex;
   if(name===wash)Object.assign(params,{map:glowTex,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
   const mat=[red,go,lamp,wash].includes(name)?new T.MeshBasicMaterial(params):new T.MeshLambertMaterial(params);
   let m=new T.Mesh(geo,mat);m.name='Course / '+name;
   m.receiveShadow=!mat.isMeshBasicMaterial;
   m.castShadow=[metal,leaf,brick].includes(name);
   group.add(m);layer[name]=m
 }
 let lastNight=null,green=false;
 function update(time,night,s,waitingSecondsLeft=0){
    let d=wrap(s);
    if(d<33.94||d>61)green=false;
    else if(d>34.02||waitingSecondsLeft>0&&waitingSecondsLeft<.43)green=true;
    layer[red].material.color.setScalar(green?.045:1.55);
    layer[go].material.color.setScalar(green?1.72:.046);
    if(lastNight!==!!night){
      lastNight=!!night;layer[lamp].material.color.setScalar(night?1.62:.83);
      layer[wash].visible=!!night;layer[wash].material.opacity=.33;
      layer[asphalt].material.emissive.setHex(night?0x141a20:0x000000);
      layer[stripes].material.emissive.setHex(night?0x34332e:0x000000);
      layer[ink].material.color.setScalar(night?1.38:1)
    }
 }
 update(0,false,0);
 return {group,length,sample,update,stops:[34]}
};

