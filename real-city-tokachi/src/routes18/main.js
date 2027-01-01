// OSM-driven supplements to the 0.1.7 geography. Do not mutate its roads or tour.
// The two itineraries share the same links that free motion and the map use.
const Routes18=(()=>{
 const D=ROUTES_18,roads=OSM.roads.concat(D.extra),rows=new Map(roads.map(r=>[r[0],r]));
 const courses=D.paths.map(parts=>{
  const pts=[],sections=[];let last,length=0;
  for(const [id,from,to,title] of parts){
   const r=rows.get(id),xy=r[7],step=from<to?1:-1;
   sections.push([length,id,title]);
   for(let i=from;;i+=step){
    const p=[xy[i*2]*.1,xy[i*2+1]*.1];
    if(last&&i===from&&Math.hypot(last[0]-p[0],last[1]-p[1])>.001)throw Error('airport link '+id);
    if(!last||i!==from){
     if(last)length+=Math.hypot(last[0]-p[0],last[1]-p[1]);
     last=p;pts.push([...p,length,id]);
    }
    if(i===to)break;
   }
  }
  return {pts,length,sections}
 });
 let active=0,original,guide,select;
 const section=s=>{
  const list=courses[active-1].sections;
  let a=0,b=list.length;
  while(a+1<b){let m=a+b>>1;if(list[m][0]<=s)a=m;else b=m}
  return list[a]
 };
 function speed(s){
  const [,id]=section(s),k=rows.get(id);
  if(s<155||s>pathLength-198)return 16;
  if(s<420||s>pathLength-650)return 31;
  if(ramps.has(id))return 32;
  if(freeway.has(id))return 70;
  return k[1]<3?32:s<5700?44:53
 }
 function label(s){return s>pathLength-.01?'空港 到着':section(s)[2]}
 function offset(s){
  const k=rows.get(section(s)[1]);
  // The centreline for one-way slip lanes is already the running line.
  const t=Math.min(1,Math.max(0,(s-151)/9),Math.max(0,(pathLength-192-s)/10));
  const lane=u=>{const r=rows.get(section(u)[1]);return r[3]<2?0:Math.min(1.55,r[2]*.212)};
  if(s<200||s>pathLength-250)return Math.min(1.54,k[2]*.212)*t;
  return (lane(s-14)+lane(s-7)+lane(s)+lane(s+7)+lane(s+14))*.2*t
 }
 function choose(id){
  if(!original)original={pts:route,length:pathLength};
  const next=id?courses[id-1]:original;
  if(!next)throw RangeError('route '+id);
  if(S.drive)leaveTour();
  route=next.pts;pathLength=next.length;active=id;guide=null;
  if(select){
   select.value=String(id);$('seek').max=Math.round(pathLength);
   $('hint').querySelector('span').textContent=(pathLength/1000).toFixed(2)+' KM　/　'+['R236・道道109号','帯広川西IC・幸福IC','道道151号・旧広尾道路'][id];
   hud(true)
  }
 }
 function path(){
  if(!guide){
   guide=new Path2D();
   route.forEach(([x,z],i)=>i?guide.lineTo(x,z):guide.moveTo(x,z))
  }
  return guide
 }
 function controls(){
  if(select)return;
  select=document.createElement('select');select.id='route18';
  select.setAttribute('aria-label','空港方面の経路');select.title='地図・空港自動走行の経路を選ぶ';
  for(const [i,title] of ['国道236号','E60 広尾道','札内清柳大橋'].entries()){
   const op=document.createElement('option');op.textContent=title;op.value=i;select.append(op)
  }
  const style=document.createElement('style');
  style.textContent='#route18{border:1px solid #ffffff38;border-radius:8px;background:#183941;color:#eafcf8;height:39px;padding:0 9px;cursor:pointer;font:600 12px system-ui;max-width:33vw}#tourCard.running #route18{display:none}@media(max-width:1040px){#tourCard #hint{display:none}}';
  document.head.append(style);$('go').before(select);
  select.onchange=()=>{choose(+select.value);select.blur();notify('空港まで '+(pathLength/1000).toFixed(2)+' km　地図・自動走行を更新')}
 }
 const ramps=new Set(D.ramps),freeway=new Set(D.freeway);
 function stops(){return D.poses}

 // Civil profiles are baked once per launch, outside the per-frame mesh jobs.
 // A 5 m chainage grid for the E60 and slip roads spans OSM way boundaries;
 // endpoint hashes propagate deck levels through merge and diverge noses.
 const extra=new Set(D.extra.map(r=>r[0])),profiles=new Map(),bins=new Map();
 const token=(x,z)=>Math.round(x*10)*1000000+Math.round(z*10);
 const grid=(x,z)=>Math.floor(x/80)*10000+Math.floor(z/80);
 const highway=id=>freeway.has(id)||ramps.has(id);
 function crossing(id,x,z,pad=0){
  return D.cross.some(([upper,lower,u,v])=>upper===id&&Math.hypot(u-x,v-z)<(lower===208939893?32:13)+pad)
 }
 const sq=(u)=>u*u;
 function makeProfiles(){
  if(profiles.size)return;
  const nodes=new Map(),edges=[];
  // Measure the lateral envelope of the natural surface so that the high
  // shoulder does not poke through the deck on a side slope.
  for(const r of roads){
   const [id,k,w,n,one,bridge,ref,f]=r;
   if(!highway(id)&&!extra.has(id))continue;
   const map=new Map();profiles.set(id,map);
   split(unpack(f),(a,b)=>{
    const [x,z]=a,[X,Z]=b,l=Math.hypot(X-x,Z-z);if(l<.005)return;
    const dx=(X-x)/l,dz=(Z-z)/l,N=Math.ceil(l/5),samples=[];
    for(let j=0;j<=N;j++){
     const u=x+(X-x)*j/N,v=z+(Z-z)*j/N,near=ground(u,v);
     const base=Math.max(near,ground(u+dz*w*.53,v-dx*w*.53),ground(u-dz*w*.53,v+dx*w*.53));
     const key=token(u,v);
     let p=nodes.get(key);
     if(!p)nodes.set(key,p={u,v,h:near,near,links:[]});
     // Preserve known approach levels; carry a minimum clearance across
     // grade separations for the added motorway spans.
     const span=crossing(id,u,v,4)?7.1:bridge?(highway(id)?6.85:1.15):0;
     p.h=Math.max(p.h,base,near+span,structure011.roadH(u,v,id));
     if(j){
      const prev=samples[j-1],drop=l/N*(freeway.has(id)?.035:.052);
      prev.links.push([p,drop]);p.links.push([prev,drop])
     }
     samples.push(p);
    }
    const e={x,z,dx,dz,l,id,w,N,samples};
    map.set(token(x,z),e);
    for(let i=0;i<=Math.ceil(l/40);i++){
     const s=Math.min(i*40,l),key=grid(x+dx*s,z+dz*s);
     let q=bins.get(key);if(!q)bins.set(key,q=[]);
     if(q.at(-1)!==e)q.push(e)
    }
    edges.push(e)
   })
  }
  // Relax the lower envelope forwards and backwards; a grade break at
  // the end of an OSM way cannot introduce a step at a shared vertex.
  const all=Array.from(nodes.values());
  for(let pass=0;pass<24;pass++){
   let moved=false;
   for(const p of all)for(const [q,drop] of p.links)if(q.h<p.h-drop){
    q.h=p.h-drop;moved=true
   }
   all.reverse();if(!moved)break
  }
  for(let pass=0;pass<3;pass++){
   for(const p of all)p.avg=Math.max(p.h,p.links.reduce((n,[q])=>n+q.h,2*p.h)/(2+p.links.length));
   for(const p of all)p.h=p.avg
  }
  for(const e of edges)e.values=e.samples.map(p=>p.h);
  for(const e of edges)delete e.samples
 }
 function along(e,t){
  const u=Math.max(0,Math.min(e.N,t/e.l*e.N)),i=Math.min(e.N-1,Math.floor(u));
  return e.values[i]+(e.values[i+1]-e.values[i])*(u-i)
 }
 function height(x,z,id){
  if(z<3300)return;
  if(id!=null&&!highway(id)&&!extra.has(id))return;
  // Runs started by the user can change routes without rebuilding the engine.
  // Keep every sample on the selected way, including grade separations.
  const guided=id==null&&S.drive;
  if(guided){
   if(!active)return;
   id=section(S.s)[1];
   if(!highway(id)&&!extra.has(id))return structure011.roadH(x,z,id)
  }
  makeProfiles();
  let closest=Infinity,answer;
  const cell=grid(x,z);
  for(let m=-1;m<2;m++)for(let n=-1;n<2;n++){
   const bucket=bins.get(cell+m*10000+n);if(!bucket)continue;
   for(const e of bucket){
    if(id!=null&&e.id!==id)continue;
    const t=Math.min(e.l,Math.max(0,(x-e.x)*e.dx+(z-e.z)*e.dz));
    const d=sq(e.x+e.dx*t-x)+sq(e.z+e.dz*t-z);
    if(d>sq(e.w*.5+.72))continue;
    const cost=d+(id==null&&S&&!S.air?14*sq(Math.sin(S.yaw)*e.dx-Math.cos(S.yaw)*e.dz):0);
    if(cost<closest){closest=cost;answer=along(e,t)}
   }
  }
  if(answer===undefined)return;
  // The lower crossing still belongs to the ordinary road layer.
  if(id==null&&answer-ground(x,z)>.75&&typeof cells!=='undefined'){
   const a=Math.floor(x/TILE),b=Math.floor(z/TILE);
   for(let m=a-1;m<=a+1;m++)for(let n=b-1;n<=b+1;n++){
    const block=cells.get(m*2000+n);if(!block)continue;
    for(const [A,B,r] of block.r){
     if(!r[1]||profiles.has(r[0]))continue;
     const dx=B[0]-A[0],dz=B[1]-A[1],l=dx*dx+dz*dz||1;
     const t=Math.min(1,Math.max(0,((x-A[0])*dx+(z-A[1])*dz)/l));
     const d=sq(A[0]+dx*t-x)+sq(A[1]+dz*t-z);
     const cost=d+(!S.air?14*sq(Math.sin(S.yaw)*dx-Math.cos(S.yaw)*dz)/l:0);
     if(cost+.03<closest)return structure011.roadH(x,z,r[0])
    }
   }
  }
  return answer
 }

 function board(g,L,u,A,w,text,express){
  const F=local(g,...L.point(u,0),A+Math.PI/2),side=-w*.5-.96;
  const left=Math.max(side*.5,-2.53),width=express?5.9:5.35;
  for(const t of [side,side-.43]){
   F.box(t,3.78,0,.142,7.54,.142,0xa5aca6);
   F.box(t,.27,0,.39,.52,.39,0x8d8f85)
  }
  for(let y of [5.57,6.88]){
   const end=left+width/2;
   F.box((side+end)*.5,y,0,end-side+.72,.109,.12,0xbabdb8)
  }
  F.box(left,6.2,.15,width+.09,1.88,.155,0xc7cfcb);
  F.sign(left,6.2,.24,width,1.8,(express?'@bridge16:exp:':'@bridge16:road:')+text,express?0x196446:0x205087)
 }
 const signs=new Map();
 for(const [id,x,z,d,text,exp] of D.signs){
  if(!signs.has(id))signs.set(id,[]);
  signs.get(id).push({x,z,d,text,exp})
 }
 function fence(g,L,side,from,to,v,lod,snow){
  const len=to-from,c=(from+to)*.5;
  v*=side;
  L.box(c,.72,v,len+.05,.27,.09,0xa4aea8);
  if(lod)return;
  L.box(c,.83,v-side*.03,len+.04,.045,.13,0xd5dad8);
  for(let u=from+.35;u<to;u+=3.8){
   L.box(u,.44,v+side*.09,.13,.89,.11,0x838e8b);
   if(u<from+1)L.box(u,.932,v+side*.05,.21,.127,.083,side===1?0xfda44a:0xf2f5de)
  }
  if(!snow)return;
  const s=v+side*1.5;
  for(let u=from;u<to;u+=4)L.box(u,1.18,s,.098,3.7,.107,0x737e80);
  for(let h=.48;h<3;h+=.28)L.box(c,h,s,len,.205,.07,0xb6bcbd)
 }
 // Keep the gore open until the carriageways have physically separated.
 // Testing a fixed distance after the junction leaves fences across ramps
 // on long tangential splits, notably the southbound exit at Kōfuku.
 function clearRail(e,u,v){
  const x=e.x+u*e.dx-v*e.dz,z=e.z+u*e.dz+v*e.dx,cell=grid(x,z),y=along(e,u);
  for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
   const group=bins.get(cell+m*10000+n);if(!group)continue;
   for(const q of group){
    if(q.id===e.id)continue;
    const t=Math.min(q.l,Math.max(0,(x-q.x)*q.dx+(z-q.z)*q.dz));
    if(sq(x-q.x-q.dx*t)+sq(z-q.z-q.dz*t)<sq(q.w*.5+.7)&&Math.abs(y-along(q,t))<1.8)return false
   }
  }
  return true
 }
 // Drive the flat pavement, edge strips, V-sections, deck beams and safety
 // equipment from the same sampled longitudinal surface used by the camera.
 function road(g,a,b,r,lod){
  const [id,k,w,n,one,bridge,ref]=r;
  if(!highway(id)&&!extra.has(id)&&!signs.has(id)&&!D.old.includes(id)&&ref!=='109')return false;
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(l<.01)return false;
  makeProfiles();
  const e=profiles.get(id)?.get(token(...a)),angle=Math.atan2(b[1]-a[1],b[0]-a[0]),L=local(g,...a,angle);
  const old=g.offset,fw=freeway.has(id),ramp=ramps.has(id);
  try{
   if(e)g.offset=(x,z)=>along(e,(x-e.x)*e.dx+(z-e.z)*e.dz);
   if(!lod&&signs.has(id)){
    for(const row of signs.get(id)){
     const x=row.x-a[0],z=row.z-a[1],u=(x*(b[0]-a[0])+z*(b[1]-a[1]))/l;
     if(u<0||u>=l||Math.hypot(x-Math.cos(angle)*u,z-Math.sin(angle)*u)>.3)continue;
     const A=angle+(row.d<0?Math.PI:0);
     const save=g.offset,pt=L.point(u,0),level=save?save(...pt):structure011.roadH(...pt,id);
     g.offset=()=>level;board(g,L,u,A,w,row.text,row.exp);g.offset=save
    }
   }
   if(!e)return false;
   const half=w/2,edge=half+.25,N=e.N,h=l/N;
   const junction=p=>(degree.get(pk(...p))||0)>2;
   const protectStart=junction(a)?Math.min(l,fw||ramp?13:6):0;
   const protectEnd=junction(b)?l-Math.min(l,fw||ramp?13:6):l;
   for(let i=0;i<N;i++){
    const start=i*h,end=(i+1)*h,c=start+h*.5;
    const [x,z]=L.point(c,0),delta=along(e,c)-ground(x,z);
    g.line(...L.point(start-.03,0),...L.point(end+.03,0),w+.65,.063,0xa6a9a1);
    g.line(...L.point(start-.05,0),...L.point(end+.05,0),w,.084,fw?0x535a5f:0x62696b,lod? -1:0);
    if(!lod||lod===1){
     for(let t of [-1,1])L.line(start,t*(half-.25),end,t*(half-.25),.138,.099,0xf1efe0);
     if(!one&&n>1){
      L.line(start,0,end,0,.155,.105,0xe6ab45);
      if(fw){
       for(const t of [-1,1])L.line(start,t*.32,end,t*.32,.106,.103,0xf7edce);
       if(!lod&&c>protectStart&&c<protectEnd&&clearRail(e,c,0)){
        L.box(c,.452,0,.111,.76,.111,0x9b9d91);
        L.box(c,.82,0,.101,.13,.113,0xe8ad46);
        for(let y of [.37,.595,.715])L.box(c,y,0,h+.018,.032,.036,0x6b7374)
       }
      }
     }
    }
    const over=crossing(id,x,z);
    if(bridge||over){
     L.box(c,-.25,0,h+.085,.59,w+.71,0xb6baba);
     for(const side of [-1,1]){
      L.box(c,-.85,side*half*.67,h+.08,.84,.43,0x75898b);
      L.box(c,.22,side*edge,h+.07,.31,.3,0xc0c7c4)
     }
     if(!over&&delta>1.7&&i===Math.floor(N*.5)&&l>29&&!overRoad(x+e.dz*6,z-e.dx*6,2)){
      L.box(c,-delta*.5-.8,0,1.85,delta+.5,w*.55,0xb1b7b1);
      L.box(c,-1.26,0,2.22,.58,w*.91,0x9ea7a6)
     }
    }else if(delta>.074){
     const available=c>protectStart&&c<protectEnd&&!crossing(id,x,z,16);
     L.box(c,-delta*.5-.48,0,h+.05,delta+.92,w+.45,0x949a8b);
     for(let side of [-1,1]){
      const toe=Math.min(10,Math.max(.49,delta*1.65)),q=L.point(c,side*(edge+toe*.58));
      const reach=available&&!overRoad(...q,toe*.38)?toe:0;
      const cut=u=>{
       const [U,V]=L.point(u,side*edge),[X,Z]=L.point(u,side*(edge+reach));
       return [[U,.062,V],[X,ground(X,Z)-along(e,u)-.37,Z]]
      };
      const p=cut(start),q2=cut(end);
      g.face(side===1?[p[0],p[1],q2[1],q2[0]]:[q2[0],q2[1],p[1],p[0]],reach?0x718048:0x9fa69c)
     }
    }
    if(lod<2&&c>protectStart&&c<protectEnd&&(fw||ramp||bridge||delta>.8)){
     for(const side of [-1,1])if(clearRail(e,start,side*edge)&&clearRail(e,c,side*edge)&&clearRail(e,end,side*edge))
      fence(g,L,side,start,end,edge,lod,fw&&side===1&&!bridge&&z>10800&&z<10970)
    }
    if(!lod&&one&&n===2&&i%2===0)L.line(start,0,end,0,.15,.112,0xf9f5e6);
    if(!lod&&over&&i%2===0)L.box(c,-.604,0,.62,.14,1.4,0xffe7aa)
   }
   // Rural snow delineators only on open, non-divided approaches.
   // Keep shoulders of interchanges, retaining cuts and the three authored
   // below-grade passages untouched. Height follows the longitudinal profile.
   if(!lod&&!bridge&&!one&&!fw&&!ramp&&a[1]>6400&&l>49&&
      (ref==='109'||ref==='236')&&typeof Edge19!=='undefined'){
    const count=Math.max(1,Math.round(l/72));
    for(let i=0;i<count;i++)for(const side of [-1,1]){
     const u=(i+.5)*l/count,v=side*(half+1.5);
     if(u>protectStart+12&&u<protectEnd-12&&clearRail(e,u,v)&&!crossing(id,...L.point(u,0))&&
        !signs.get(id)?.some(row=>Math.hypot(row.x-L.point(u,v)[0],row.z-L.point(u,v)[1])<16))
      Edge19.marker(g,L,u,side,half)
    }
   }
   if(id===208939893){
    // Two glazed-marker retaining walls and a soffit below the E60. A
    // daylight opening at each end leaves the transition to daylight visible.
    for(let side of [-1,1]){
     L.box(l*.5,2.42,side*5.46,l+.05,5.96,.46,0xaab2ad);
     L.box(l*.5,.15,side*4.58,l+.05,.38,1.32,0x9a9c97);
     L.box(l*.5,4.66,side*5.08,l+.05,.24,.42,0x7e8685);
     L.box(l*.5,1.03,side*5.21,l+.05,.19,.09,0xa97737);
     if(!lod)for(let t=1;t<l;t+=5.05){
      L.box(t,2.59,side*5.223,.034,4.3,.04,0x717673);
      L.box(t,4.5,side*4.98,1.47,.12,.18,0xffeaba);
      L.box(t,.7,side*5.1,.145,.31,.19,0xffba57)
     }
     for(let u of [0,l]){
      L.box(u,2.55,side*6.74,.55,6.02,3.45,0xacb3ae);
      if(!lod)for(let j=0;j<6;j++)L.box(u,.54+j*.4,side*5.12,.68,.28,.29,j%2?0xeabc53:0x313330)
     }
    }
    L.box(l*.5,5.28,0,l+.12,.51,10.83,0x90968e);
    L.box(l*.5,5.57,0,l+.23,.16,11.62,0xc6c8c1);
    for(let i=0;i<=l;i+=6.6)L.box(i,4.98,0,.34,.145,10.4,0x767d7a)
   }
   if(lod<2){
    g.disc(...a,.052,half,0x51585f,12);g.disc(...b,.052,half,0x51585f,12)
   }
   return true
  }finally{
   g.offset=old;
   if(lod<2&&!bridge&&l>35&&a[1]>4700&&a[1]<19720){
    // Windbreaks run in discontinuous strips. Do not plant over side roads.
    const side=a[1]>14200?-1:1;
    for(const t of [-1,1]){
     if((id+Math.floor(a[1]/140)+(t>0?1:0))%4!==0&&(!D.old.includes(id)||a[1]<9000||t!==side))continue;
     for(let u=11;u<l-7;u+=lod?14:7.8){
      const point=L.point(u,t*(w/2+(fw?17:10)+Math.sin(u)*.54));
      if(!overRoad(...point,5)){
       tree(g,...point,7.5+Math.sin(u)*2.22,lod,true);
       if(!lod&&u%3>1)tree(g,...L.point(u+2,t*(w/2+(fw?20:14))),4.7+Math.cos(u)*1.32,lod,false)
      }
     }
    }
   }
  }
 }
 return {get active(){return active},courses,choose,roads,height,road,controls,path,speed,label,offset,stops}
})();
