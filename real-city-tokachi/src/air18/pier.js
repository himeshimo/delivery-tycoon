// Gate 3. Reuse the authored endpoints of the OBO connector and aircraft.
// Heights and articulation are approximations. See air18/README.md.
const Pier18R=(()=>{
 const H=4.68, sill=2.825, span=Math.hypot(16,21);
 const dx=-16/span,dz=-21/span;
 const split=16/(span+21),last=21/(span+16);
 const along=(x,z)=>(x-42)*dx+(z+53)*dz;
 // 737-700 Boarding_L1, 2.72 m above the 0.105 m apron. Articulate
 // only the last section. The same function drives render and movement.
 const height=d=>H+(3.2-H)*Math.max(0,Math.min(1,(d-1)/(span-2)))+
   (sill-3.2)*Math.max(0,Math.min(1,(d-span+6.4)/5.4));
 // Mitered edges at each bend give the same intersection on adjacent panels.
 // d is measured on the centreline, u positive on the right facing the plane.
 function at(d,u){
   const l=(-split*Math.max(0,1-d/1.7)+last*Math.max(0,1-(span-d)/1.7))*u;
   return [42+dx*(d+l)-dz*u,-53+dz*(d+l)+dx*u];
 }
 function floor(x,z){
   if(z> -33||x<24.55||x>44.7||z< -75.6)return null;
   if(z< -33.75&&z> -34.41&&Math.abs(x-42)<.97)return null;
   if(z>=-53&&Math.abs(x-42)<(z> -34?1.84:z< -51.65?.82:1.87))return H;
   const d=along(x,z),q=(z+53)*dx-(x-42)*dz;
   if(x<=26.35&&Math.abs(z+74)<(x<25.38?.52:.79))return sill;
   if(d<-.45||d>span+.5||Math.abs(q)>.78||x<25.38)return null;
   return height(d)
 }
 function onDoor(x,z){return x<24.91&&Math.abs(z+74)<.52&&floor(x,z)!==null}
 // All transitions are registered at the movement substep, never on redraw.
 let stage=0,issued=false;
 function reset(){stage=0;issued=false}
 function step(px,pz,x,z,h,scanned){
   if(z> -32.6||Math.abs(h-H)>.32&&z> -53){reset();return}
   if(!stage&&scanned&&pz> -33.28&&z<=-33.28&&Math.abs(x-42)<1.84)stage=1;
   if(stage===1&&z< -53&&Math.abs(x-42)<1.05)stage=2;
   if(stage===2&&onDoor(x,z)&&Math.abs(h-sill)<.05)stage=3;
   // Leave the sill (at least 49 cm from the entry line) before a new
   // approach may prompt again. Closing the dialog or moving within the
   // door never rearms it. Preserve passage through gate 3 on retreat.
   if(stage===3&&x>25.4){stage=2;issued=false}
 }
 function take(){
   if(stage!==3||issued)return false;
   issued=true;
   return true
 }
 // Three articulated tunnel sections on the existing axis. The end vestibule
 // turns to face the door, with a short level sill against the existing hull.
 function draw(face,inside){
   const white=0xe5e3dc,steel=0xabb5b9,trim=0x656467,seal=0x313235;
   const band=(d,r,y,t,u,v,col,m=0)=>{
     for(const knot of [1,1.7,span-6.4,span-1.7,span-1])if(d<knot&&r>knot){
       band(d,knot,y,t,u,v,col,m);band(knot,r,y,t,u,v,col,m);return
     }
     function p(i,w,h){
       let [x,z]=at(i,w);
       return [x,height(i)+h,z]
     }
     face([p(d,u,y),p(r,u,y),p(r,v,t),p(d,v,t)],col,m)
   };
   if(!inside){
     // Bottom and top are hollow where the original right-hand cabin was.
     for(const y of [-.23,2.72])band(0,span,y,y,-1.39,1.39,steel);
     for(const s of [-1,1]){
       for(let j=0;j<3;j++){
         const d=span*j/3,end=span*(j+1)/3,w=(1.38-.07*j)*s;
         band(d,end,-.25,2.74,w,w,white);
         band(d,d+.18,-.27,2.75,w+.012*s,w+.012*s,trim);
         band(d+3.8,d+4.42,.92,1.75,w+.018*s,w+.018*s,0x42555b)
       }
     }
     return
   }
   band(0,span,2.42,2.42,-1.06,1.06,white,3);
   for(const s of [-1,1])band(0,span,0,0,s*.73,s*1.06,steel,4);
   band(0,span,.009,.009,-.745,.745,0x9b3034,2);
   for(const s of [-1,1]){
     const w=s*1.058;
     band(0,span,.01,2.43,w,w,white,5);
     for(const y of [.11,.23,2.34])band(0,span,y,y+.033,s*1.012,s*1.012,steel,4);
     band(0,span,.013,.013,s*.864,s*.964,seal);
     for(let j=0;j<span-1.1;j+=.29)band(j+.02,j+.17,.018,.018,s*.864,s*.964,0xcea14d);
     for(let i=0;i<18;i++){
       const p=i*span/18;
       if(!i)continue;
       const dark=i%6===0;
       band(p-.027,p+.027,.16,2.39,.997*s,.997*s,dark?seal:trim);
       if(dark){
         band(p-.061,p+.061,.004,2.415,s*.98,s*.98,seal);
         band(p-.061,p+.061,2.399,2.399,-1,1,seal);
         band(p-.06,p+.06,.024,.024,-1,1,steel,4);
       }else if(i%2){
         // Folded stainless port frames and recessed smoked window.
         for(const [off,x0,x1,c,m] of [[.01,.31,.315,steel,4],[.022,.25,.26,0x475760,6]]){
           const q=s*(1.031-off);
           band(p+.72-x0,p+.72+x0,1.49-x1,1.49+x1,q,q,c,m);
           for(const v of [-1,1]){
             const a=1.49+x1*v;
             for(let u=-5;u<5;u++){
               const arc=i=>a+v*.131*Math.sqrt(1-(i/5)**2);
               band(p+.72+u*x0/5,p+.72+(u+1)*x0/5,a,(arc(u)+arc(u+1))/2,q,q,c,m)
             }
           }
         }
       }
     }
   }
   for(let j=.8;j<span-1;j+=1.84){
     band(j,j+1.34,2.388,2.388,-.14,.14,steel,4);
     band(j+.05,j+1.3,2.376,2.376,-.076,.076,0xfffee2)
   }
 }
 return {sill,floor,height,along,onDoor,draw,step,reset,take,ready:()=>stage===3,armed:()=>stage>0,waiting:()=>stage===3&&issued};
})();
