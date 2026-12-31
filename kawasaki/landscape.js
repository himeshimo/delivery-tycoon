'use strict';
// Same XY and metre datum as Geo. The original GSI samples are never modified.
const Landscape=(()=>{
 const {min,max,floor,hypot,round,abs}=Math, clamp=(x,l,h)=>max(l,min(h,x));
 const major=r=>/^(primary|secondary|tertiary|trunk|motorway)$/.test(r.kind);
 function prepare(osm,dem,w,geo){
  const original=geo.heightFn(dem),n=dem.n*2-1,ny=(dem.ny||dem.n)*2-1,step=4,heights=new Float32Array(n*ny),weights=new Float32Array(n*ny),target=new Float32Array(n*ny);
  // Half-step cardinal interpolation, clamped to the bracketing samples.
  function mid(a,b,c,d){return clamp((9*(b+c)-a-d)/16,min(b,c),max(b,c))}
  for(let y=0;y<ny;y+=2)for(let x=0;x<n;x++){
   let k=y/2*dem.n+(x>>1),h=dem.heights;
   heights[y*n+x]=x%2?mid(h[k-(x>1)],h[k],h[k+1],h[k+1+(x<n-2)]):h[k]
  }
  for(let y=1;y<ny;y+=2)for(let x=0;x<n;x++){
   let k=y*n+x;
   heights[k]=mid(heights[k-(y>1?3:1)*n],heights[k-n],heights[k+n],heights[k+(y<ny-2?3:1)*n])
  }
  // Fit short overlapping longitudinal grade profiles. Intersections blend by distance, not by OSM order.
  for(const r of osm.roads){
   if(!geo.drivable(r))continue;
   let p=r.p,hw=w(r)*.5,R=hw+6,stepAlong=major(r)?5:3.4;
   for(let i=2;i<p.length;i+=2){
    let x=p[i-2],y=p[i-1],a=p[i]-x,b=p[i+1]-y,len=hypot(a,b);if(len<.01)continue;
    a/=len;b/=len;
    for(let j=max(0,Math.ceil((min(y,p[i+1])+1024-R)/4));j<=min(512,(max(y,p[i+1])+1024+R)/4);j++)
    for(let l=max(0,Math.ceil((min(x,p[i])+1024-R)/4));l<=min(n-1,(max(x,p[i])+1024+R)/4);l++){
     let dx=l*4-1024-x,dy=j*4-1024-y,t=clamp(dx*a+dy*b,0,len),dist=hypot(dx-a*t,dy-b*t);
     if(dist>=R)continue;
     let cx=x+t*a,cy=y+t*b,k=j*n+l,mult=(1-clamp((dist-hw+.6)/6.6,0,1))**2;
     let h=0;for(let q=-3;q<=3;q++)h+=(4-abs(q))*original(cx+q*stepAlong*a,cy+q*stepAlong*b);
     target[k]+=mult*h/16;weights[k]+=mult
    }
   }
  }
  for(let i=0;i<n*ny;i++)if(weights[i])heights[i]+=clamp(target[i]/weights[i]-heights[i],-1.6,1.6)*min(.93,weights[i]);
  // One pinned relaxation in the road corridor, taper to zero outside.
  let src=heights.slice();
  for(let j=1;j<ny-1;j++)for(let i=1;i<n-1;i++){
   let k=j*n+i;heights[k]+=(.085+.51*min(1,weights[k]))*((src[k-1]+src[k+1]+src[k-n]+src[k+n])/4-src[k])
  }
  for(let pass=0;pass<3;pass++){
   src.set(heights);
   for(let j=1;j<ny-1;j++)for(let i=1;i<n-1;i++){
    let k=j*n+i;if(!weights[k])continue;
    const delta=(src[k-1]+src[k+1]+src[k-n]+src[k+n])/4-src[k];
    heights[k]+=.76*min(1,weights[k]*1.6)*delta
   }
  }
  // Bound grade and curvature along the actual driven line. A constraint
  // only touches the barycentric support of its two or three sample points.
  const anchor=heights.slice(),constraints=[];
  function weightsAt(x,y){
   const u=clamp((x+1024)/4,0,n-1),v=clamp((y+1024)/4,0,512);
   const i=min(n-2,floor(u)),j=min(511,floor(v)),k=i+n*j,a=u-i,b=v-j;
   return a+b<=1?[[k,1-a-b],[k+1,a],[k+n,b]]:[[k+n+1,a+b-1],[k+n,1-a],[k+1,1-b]]
  }
  function constraint(points,factors,limit){
   let acc=new Map;
   points.forEach((pt,i)=>{for(let [k,c] of pt)acc.set(k,(acc.get(k)||0)+c*factors[i])});
   let pair=[...acc],d=0,scale=0;
   for(let [k,c] of pair){d+=c*heights[k];scale+=c*c}
   if(abs(d)>.26*limit&&scale>.0001)constraints.push([pair,scale,limit])
  }
  for(const r of osm.roads.filter(geo.drivable)){
   let p=r.p,a,b,at=0;
   for(let j=2;j<p.length;j+=2){
    const x=p[j-2],y=p[j-1],dx=p[j]-x,dy=p[j+1]-y,len=hypot(dx,dy);if(!len)continue;
    for(;at<=len;at+=4){
     const c=weightsAt(x+dx*at/len,y+dy*at/len);
     if(b)constraint([b,c],[-1,1],major(r)?.43:.67);
     if(a)constraint([a,b,c],[1,-2,1],.238);
     a=b;b=c
    }
    at-=len
   }
  }
  for(let pass=0;pass<26;pass++)for(let [pair,scale,limit] of constraints){
    let d=0;for(let [k,c] of pair)d+=heights[k]*c;
    if(abs(d)<=limit)continue;
    const change=(d-clamp(d,-limit,limit))*.87/scale;
    for(let [k,c] of pair)heights[k]=anchor[k]+clamp(heights[k]-change*c-anchor[k],-1.65,1.65)
  }
  // Recover the ground beneath w47360906 using both sides of the elevated road.
  // Blend over the outer verges, keeping the bridge deck on its own profile.
  if((n-1)*step>=3072&&osm.roads.some(r=>r.id==='w47360906'&&r.bridge)){
   const at=geo.heightFn({n,ny,step,heights:heights.slice()}),width=28;
   for(let x=1856;x<=2048;x+=step){
    const centre=-460.07+(x-1866.21)*.3333;
    const lo=at(x,centre-width),hi=at(x,centre+width);
    for(let y=Math.ceil((centre-width)/step)*step;y<centre+width;y+=step){
     let f=clamp((width-abs(y-centre))/(width*.55),0,1)*clamp((x-1856)/36,0,1);
     const k=(y+1024)/step*n+(x+1024)/step;
     heights[k]+=f*f*(3-2*f)*(lo+(hi-lo)*(.5+(y-centre)/(2*width))-heights[k])
    }
   }
  }
  const H=geo.heightFn({n,ny,step,heights});
  // At each triangle-edge intersection H is piecewise affine. Include all 3 grid families.
  function foundation(p,get=H,s=step){
   let lo=Infinity,hi=-Infinity;
   function check(x,y){let z=get(x,y);lo=min(lo,z);hi=max(hi,z)}
   for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,x=p[i],y=p[i+1],dx=p[j]-x,dy=p[j+1]-y;
    check(x,y);
    function cuts(a,b){for(let v=(floor(min(a,a+b)/s)+1)*s;v<max(a,a+b);v+=s){let t=(v-a)/b;check(x+t*dx,y+t*dy)}}
    cuts(x,dx);cuts(y,dy);cuts(x+y,dx+dy)
   }
   return {lo,hi,datum:(hi+lo)*.5}
  }
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  function deck(r,x,y,t){
   let p=r.p,h0=H(...p),h1=H(...p.slice(-2));
   if(r.id==='w47360906'){
    // Estimated deck over both JR tracks. Ease the approach gradients
    // at both abutments and the crown while retaining the ground tie-ins.
    const crown=1930,west=x<crown,end=west?p.at(-2):p[0],base=west?h1:h0;
    const u=clamp((x-end)/(crown-end),0,1);
    const ramp=u<.1?5*u*u/.9:u>.9?1-5*(1-u)**2/.9:(u-.05)/.9;
    return base+(25.4-base)*ramp
   }
   if(r.name==='多摩水道橋'){
    let bank=r.id==='w37764619'?h0:r.id==='w1356307170'?h1:H(-101.06,894.77);
    return bank+(27.6-bank)*smooth((y-(r.id==='w37764619'?904.85:894.77))/129)
   }
   if(r.name==='登戸陸橋'){
    let east=r.id==='w41387691'||r.id==='w1070723739'?H(-121.77,877.59):H(-129.49,887.29);
    return 28.6+(H(-462.51,602.6)-28.6)*(1-smooth((y-602.6)/88))+(east-28.6)*smooth((y-795)/((r.id==='w41387691'||r.id==='w1070723739'?877.59:887.29)-795))
   }
   if(r.id==='w37375741')return 30.7+(h0-30.7)*(1-smooth((-x-351.17)/161))+(h1-30.7)*smooth((-x-615)/168);
   return h0*(1-t)+h1*t+min(.55,hypot(p[0]-p.at(-2),p[1]-p.at(-1))*.012)*4*t*(1-t)
  }
  const spans=[];
  for(let r of osm.roads){
   if(!r.bridge||r.tunnel)continue;
   let p=r.p,d=[0];for(let i=2;i<p.length;i+=2)d.push(d.at(-1)+hypot(p[i]-p[i-2],p[i+1]-p[i-1]));
   if(d.at(-1)<.1)continue;
   const pts=[];for(let j=1;j<d.length;j++){
    let seg=d[j]-d[j-1],count=Math.ceil(seg/2);
    for(let i=j===1?0:1;i<=count;i++){
     let u=i/count,x=p[2*j-2]*(1-u)+p[2*j]*u,y=p[2*j-1]*(1-u)+p[2*j+1]*u,s=d[j-1]+seg*u,t=s/d.at(-1);
     pts.push({x,y,s,z:max(H(x,y),deck(r,x,y,t))+.055})
    }
   }
   spans.push({r,pts,width:w(r),length:d.at(-1)})
  }
  function grade(x,y,yaw,reach=4){
   let a=Math.sin(yaw)*reach,b=Math.cos(yaw)*reach;return (H(x+a,y+b)-H(x-a,y-b))/(2*reach)
  }
  return {H,n,ny,heights,step,original,grade,foundation,spans}
 }
 return {prepare,major}
})();
if(typeof module!=='undefined')module.exports=Landscape;
