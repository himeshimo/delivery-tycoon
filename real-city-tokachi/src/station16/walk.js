// Obihiro circulation in metres in the same frame as the authored concourse.
// Supply the imported Nambu Solid with structural faces only. Signs, riser
// stripes, tactile dots, lighting and the moving handrails are not floors.
const StationWalk18R=(()=>{
 const angle=.553889,c=Math.cos(angle),s=Math.sin(angle);
 const uv=(x,z)=>[(x-149.01)*c+(z-188.42)*s,(z-188.42)*c-(x-149.01)*s];
 const point=(u,v)=>[149.01+c*u-s*v,188.42+s*u+c*v];
 const platforms=new Map(),islands=[10.1,24.3],machines=[];
 const y0=.193,y1=9.4,steps=[];
 let u=34.48;
 for(let i=0;i<54;i++){
   const d=i===26?1.991:.313;
   steps.push([u,u-d,y0+(y1-y0)*i/54,y0+(y1-y0)*(i+1)/54]);
   u-=d;
 }
 function deck(v,border,parts){platforms.set(v,{border,parts})}
 function install(owner){
   for(const v of islands)for(const side of [-1,1]){
     const z=v+side*.765,at=d=>point(40.1+d,z);
     const lane=Lift18R.add(owner,{at,long:19.9,y0:ground(...at(0))+y0,
       y1:ground(...at(19.9))+y1,up:side<0,wide:1.004,body:1.5});
     machines.push({z,lane});
   }
 }
 function walls(p,x,z){
   if(Math.hypot(x-171,z-223)>229)return;
   const vertex=([x,z],h)=>[x,ground(x,z)+h,z];
   const at=(u,v,h)=>vertex(point(u,v),h);
   const quad=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);
   const wall=(a,b,c,d,h=0,t=3.5)=>quad(at(a,b,h),at(c,d,h),at(c,d,t),at(a,b,t));
   const floor=(a,b,c,d,h)=>quad(at(a,c,h),at(a,d,h),at(b,d,h),at(b,c,h));
   const post=(a,b,r,h,t)=>{
     wall(a-r,b-r,a+r,b-r,h,t);wall(a+r,b-r,a+r,b+r,h,t);
     wall(a+r,b+r,a-r,b+r,h,t);wall(a-r,b+r,a-r,b-r,h,t);
   };
   for(const u of [0,74.4]){
     floor(u-8.155,u+8.155,-1.48,35.98,.183);
     // Two paired doors and the rows of columns inside the wind lobbies.
     const opening=u===0?.99:1.2817;
     for(const j of [-1,1]){
       for(const v of [1.8,2.2,32.3,32.7])wall(u+j*opening,v,u+j*8.15,v);
       for(let v=3;v<32;v+=4.6)post(u+j*6.23,v,.36,0,4);
       const edge=u+j*8.15;
       if(edge<0||edge>80)wall(edge,0,edge,34.5);
       else{wall(edge,0,edge,13.05);wall(edge,21.45,edge,34.5)}
     }
   }
   floor(8.09,66.31,5.78,28.72,.183);
   for(const side of [-1,1]){
     const v=side<0?10.1:24.3,end=17.25+side*11.17,gate=17.25+side*4.25;
     wall(13.55,end,61.1,end);
     for(const a of [13.55,61.1])wall(a,end,a,gate);
     // Keep the automatic shutters in charge of the four live aisles.
     const lo=side<0?35.56:34.66,hi=side<0?39.74:38.84;
     for(const [a,b] of [[8.15,lo],[hi,66.25]])wall(a,gate,b,gate);
     wall(39.93,gate,39.93,gate-side*1.35);
     wall(39.93,gate-side*1.35,44.5,gate-side*1.35);
     wall(44.5,gate-side*1.35,44.5,gate);
     for(const [a,b,,top] of steps)floor(a,b,v-1.34,v+1.34,top);
     // Hand-height walls run above the treads, not through the landing.
     for(const j of [-1,1]){
       wall(15.93,v+j*1.348,34.43,v+j*1.348,0,5.31);
       wall(15.93,v+j*1.348,29.98,v+j*1.348,5.3,10.36);
       wall(44.34,v+j*1.605,59.94,v+j*1.605,5.3,10.36);
     }
     wall(29.96,v-1.39,29.96,v+1.39,9.38,10.36);
     wall(44.34,v-1.61,44.34,v+1.61,9.38,10.36);
     for(let j=-49;j<135;j+=9)if(j<13||j>61)post(j,v,.24,y1,13.5);
     for(const a of [31.09,42.91])post(a,v,.117,y1,13.5);
     for(const a of [4.55,71.55,-28.45,128.55])postRect(a,1.49,.53);
     for(const a of [-13,103])postRect(a,5,1.75);
     function postRect(a,w,d){
       for(const j of [-1,1]){
         wall(a+j*w,v-d,a+j*w,v+d,y1,11);
         wall(a-w,v+j*d,a+w,v+j*d,y1,11);
       }
     }
   }
   for(const {z,lane} of machines){
     const at=(d,offset,h=0)=>{
       const [x,t]=point(40.1+d,z+offset);
       return [x,lane.level(d)+h,t];
     };
     // The moving step mesh drives the transport speed and the visible
     // foot height. A smooth invisible bed keeps toes off vertical risers.
     for(let j=0;j<52;j++){
       const a=j*lane.long/52,b=(j+1)*lane.long/52;
       quad(at(a,-.74),at(a,.74),at(b,.74),at(b,-.74));
       for(const d of [-.607,.607])quad(at(a,d,-.3),at(a,d,.97),at(b,d,.97),at(b,d,-.3));
     }
   }
   for(const {border,parts} of platforms.values()){
     // Reuse the exact platform clipping, including the two stair openings.
     for(const q of parts){
       const ring=q.map(([x,z])=>new T.Vector2(x,z));
       for(const tri of T.ShapeUtils.triangulateShape(ring,[])){
         for(const j of tri)p.push(...vertex(q[j],y1));
       }
     }
     for(let j=0;j<border.length;j++){
       const a=border[j],b=border[(j+1)%border.length];
       quad(vertex(a,8.9),vertex(b,8.9),vertex(b,10.8),vertex(a,10.8));
     }
   }
 }
 function inside(x,z){
   const [u,v]=uv(x,z);
   return u>-8.1&&u<82.5&&v>-1.42&&v<35.92;
 }
 return {steps,deck,install,walls,inside,uv,point,machines};
})();
