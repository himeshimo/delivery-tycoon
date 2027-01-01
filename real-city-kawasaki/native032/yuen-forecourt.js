// Legacy (along facade, depth, height) -> native station builder (x, y, z).
  const brown=0x483932,light=0xffeed6,wood=0x503428,steel=0x635e58,
    blue=0x345f88,silver=0xbfc0bc,nightglass=0x293640;
  const box=(g,u,v,h,w,d,l,c,k)=>b.box(...g(u,v,h),d,l,w,c,k===2?"glow":"smooth");
  const beam=(a,c,w,color)=>b.tube(a,c,w*.5,color,6);
  const roundColumn=(g,u,v,h,l,r,c)=>b.tube(g(u,v,h),g(u,v,h+l),r,c,10);
  const face=(tint,[p,q,r,s])=>{
    const up=(q[2]-p[2])*(r[0]-p[0])>(q[0]-p[0])*(r[2]-p[2]);
    b.face("smooth",up?[p,q,r,p,r,s]:[p,s,r,p,r,q],[0,1,0],null,tint);
  };
