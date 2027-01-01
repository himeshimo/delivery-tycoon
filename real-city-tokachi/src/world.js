const unpack=f=>{let q=[];for(let j=0;j<f.length;j+=2)q.push([f[j]/10,f[j+1]/10]);return q};
const cells=new Map(),degree=new Map(),signals=new Set(),TILE=Geography17.frame.tile,centres=[];
const key=(x,z)=>floor(x/TILE)*2000+floor(z/TILE),pk=(x,z)=>round(x*10)*1e6+round(z*10);
function add(x,z,code,info){
 let i=key(x,z);if(!cells.has(i))cells.set(i,{x:(floor(x/TILE)+.5)*TILE,z:(floor(z/TILE)+.5)*TILE,b:[],r:[],t:[],l:[],p:[],bank:[]});
 if(code==='r'&&typeof roadBins19!=='undefined'&&roadBins19.size)roadBins19.clear();
 cells.get(i)[code].push(info)
}
function bounds(f){
 let a=1e8,b=1e8,c=-1e8,d=-1e8;
 for(let j=0;j<f.length;j+=2){a=min(a,f[j]);b=min(b,f[j+1]);c=max(c,f[j]);d=max(d,f[j+1])}
 return [(a+c)/20,(b+d)/20,(c-a)/10,(d-b)/10]
}
function inside(x,z,q){
 let yes=false;
 for(let j=0,k=q.length-1;j<q.length;k=j++){
  let [a,b]=q[j],[c,d]=q[k];
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
 }return yes
}
function split(q,cb){
 for(let j=1;j<q.length;j++){
  let a=q[j-1],b=q[j],n=Math.ceil(dst(a,b)/160);
  for(let k=0;k<n;k++){
   let p=t=>[mix(a[0],b[0],t/n),mix(a[1],b[1],t/n)];
   cb(p(k),p(k+1),j,k===0,k===n-1)
  }
 }
}
const roofs=[0x586571,0x655552,0x744d47,0x59676c,0x8e9ca8,0x6f8585,0x484e58,0x96574a,0x495963,0x384958],walls=[0xe6e2d8,0xf3eee2,0xdac6ac,0xe4d5c5,0xe7e4da,0xb0b3b3,0xf7f3df,0xd5dbd3,0xb9b5ae,0x88949a,0xaf9181];
const hotels=[[216,314,11,'HOTEL NIKKO'],[169,88,13,'Richmond'],[110,83,10,'HOTEL ROUTE INN'],[373,129,10,'APA HOTEL'],[251,75,9,'十勝ガーデンズホテル'],[374,245,10,'Comfort Hotel'],[290,233,5,'P'],[-17,53,12,'東横INN'],[257,229,3,'北洋銀行'],[314,69,9,'ふく井ホテル'],[418,112,10,'ホテルパコ'],[358,-7,11,'グランテラス帯広']];
// Same feature order and pseudo-random sequence in both synchronous builds
// and cooperative jobs. Restore the road generator state after a frame yield.
function* cellBase17(g,cell,lod){
 const {x,z}=cell;seed=(x*39+z*157)|0;
 if(lod<2){traffic14.fill(g,cell);yield}
 let count=0;
 for(let bank of cell.bank){riverDetail(g,...bank,lod);if(++count%3===0)yield}
 for(let l of cell.l){landscape(g,...l,lod);if(++count%3===0)yield}
 for(let r of cell.r){
  const routed=typeof Routes18!=='undefined'&&Routes18.road(g,...r,lod);
  if(!routed&&!bridge011(g,...r,lod))road(g,...r,lod);
  // The old continue skipped every route-owned segment's deadline check.
  if(++count%2===0)yield
 }
 for(let t of cell.t){rail011(g,...t,lod);if(++count%3===0)yield}
}
function cellMesh(cell,lod,partial=false){
 const g=new Batch(true,true);
 for(const step of cellBase17(g,cell,lod)){/* synchronous build */}
 if(partial)return g;
 for(let b of cell.b){seed=(b[0]*5017+b[1]*14969)|0;building(g,...b,lod)}
 return g.finish(lod===0)
}
function dispose(a){
 if(a.parent===world)world.remove(a);
 a.traverse(m=>{
  if(m.isInstancedMesh)m.dispose();
  if(m.geometry&&!m.geometry.userData.shared13)m.geometry.dispose()
 })
}
const staticAreas=[];
// Bounded reuse of fully built chunks only. Keys include the exact detail level.
// Count unique geometry buffers and each instance transform, excluding shared assets.
const recent16=new Map(),cache16={bytes:0,hits:0,evictions:0,limit:96*1024*1024,
 retiring:0,peakRetiring:0,retired:0,maxReleaseMs:0,deferred:0,pressure:0};
// Detached meshes are not drawn or eligible for reuse. Destruction also
// releases driver-side objects; keep the last few out of the drift frame.
// The queue is charged to the same 96 MiB cap as the reusable cache.
const retiring19=[];
function release19(){
 const {mesh,bytes}=retiring19.shift(),t=performance.now();
 cache16.retiring-=bytes;
 dispose(mesh);
 cache16.retired++;
 cache16.maxReleaseMs=max(cache16.maxReleaseMs,performance.now()-t)
}
let scheduled19=false;
function requestRelease19(){
 if(scheduled19||!retiring19.length)return;
 scheduled19=true;
 requestIdleCallback(deadline=>{
  scheduled19=false;
  const end=performance.now()+.7;
  while(retiring19.length){
   if(!deadline.didTimeout&&deadline.timeRemaining()<.5)break;
   release19();
   if(deadline.didTimeout||performance.now()>=end)break
  }
  requestRelease19()
 },{timeout:120})
}
function retire19(mesh,bytes){
 retiring19.push({mesh,bytes});cache16.retiring+=bytes;
 while(retiring19.length&&(retiring19.length>12||cache16.retiring>8*1024*1024||
       cache16.bytes+cache16.retiring>cache16.limit||typeof requestIdleCallback!=='function')){
  cache16.pressure++;
  release19()
 }
 if(retiring19.length){
  cache16.peakRetiring=max(cache16.peakRetiring,cache16.retiring);
  cache16.deferred++;
  requestRelease19()
 }
}
function park16(k,{mesh,lod}){
 world.remove(mesh);
 let bytes=0;
 mesh.traverse(o=>{
  if(o.geometry&&!o.geometry.userData.shared13){
   for(const a of Object.values(o.geometry.attributes))bytes+=a.array.byteLength;
   bytes+=o.geometry.index?.array.byteLength||0
  }
  if(o.isInstancedMesh)bytes+=o.instanceMatrix.array.byteLength+(o.instanceColor?.array.byteLength||0)
 });
 if(lod===2){retire19(mesh,bytes);return}
 const id=k*3+lod;
 recent16.set(id,{mesh,bytes});cache16.bytes+=bytes;
 while(cache16.bytes>cache16.limit||recent16.size>48){
  const [key,old]=recent16.entries().next().value;
  recent16.delete(key);cache16.bytes-=old.bytes;retire19(old.mesh,old.bytes);cache16.evictions++
 }
 while(retiring19.length&&cache16.bytes+cache16.retiring>cache16.limit){
  cache16.pressure++;release19()
 }
}
function buildArea16(area){
 const group=new Batch();seed=17;area.fn(group);
 area.mesh=group.finish();if(group.curtainWall)area.mesh.add(group.curtainWall);area.mesh.visible=false;world.add(area.mesh)
}
let route,links=[],pathLength=0;
function indexWorld(){
 for(let p of unpack(OSM.signals))signals.add(pk(...p));
 for(let r of (typeof Routes18==='undefined'?OSM.roads:Routes18.roads)){
  let q=unpack(r[7]);
  for(let j=1;j<q.length;j++)if(r[1]>0)for(let v of [q[j-1],q[j]]){
   let k=pk(...v);degree.set(k,(degree.get(k)||0)+1)
  }
  split(q,(a,b)=>{
   let x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;add(x,z,'r',[a,b,r]);
   if(r[1]>0){
    let keep=r[1]===1&&typeof cutAisle12==='function'?cutAisle12(a,b,r):null;
    if(keep)for(const [l,u] of keep)links.push([l,u,r]);
    else links.push([a,b,r])
   }
  })
 }
 for(let f of GSI.paths)split(unpack(f),(a,b)=>add(...a,'r',[a,b,[0,0,1.8,1,0,0,'']]));
 for(let [i,h,f] of OSM.rails)split(unpack(f),(a,b)=>{add(...a,'t',[a,b,h,i]);registerTrack(a,b,i)});
 for(let [t,f] of OSM.areas){let [x,z,w,h]=bounds(f);if(max(w,h)>420)bigAreas.push([t,f]);else add(x,z,'l',[t,f])}
 for(let f of GSI.water)add(...bounds(f).slice(0,2),'l',[6,f]);
 for(let b of BANKS)add(b[0],b[1],'bank',b);
 for(let [idx,[code,f]] of GSI.b.entries()){
  let [x,z,w,h]=bounds(f);if(stationRetired13(idx)||extraSkip(x,z,idx)||skip(x,z,w,h))continue;add(x,z,'b',[x,z,w,h,code,f,idx])
 }
 for(let f of OSM.farms){let [x,z,w,h]=bounds(f);if(w>1&&h>1)add(x,z,'b',[x,z,w,h,3101,f,-1])}
 route=unpack(OSM.tour.points);
 for(let j=0;j<route.length;j++){
  let v=route[j];if(j)pathLength+=dst(route[j-1],v);v[2]=pathLength
 }
 for(let p of OSM.poi)if(hypot(p[0]-205,p[1])<620)add(p[0],p[1],'p',p)
}
const bigAreas=[];
function overRoad(x,z,margin=1,rank=1){
 const u=floor(x/TILE),v=floor(z/TILE);
 // Repeated props in one street query the same nine source cells. Keep
 // only segment references, never answers: widths, rank, margin and the
 // original projection test apply to every query.
 if(margin<=8&&Number.isFinite(u+v)){
  const id=u*2000+v;
  let bins=roadBins19.get(id);
  if(!bins){
   bins=new Array(36);
   const startX=u*TILE,startZ=v*TILE,inv=6/TILE;
   for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
    const cell=cells.get(i*2000+j);if(!cell)continue;
    for(const piece of cell.r){
     const [a,b,r]=piece,delta=8.001+r[2]*.5;
     const x0=max(0,floor((min(a[0],b[0])-startX-delta)*inv));
     const x1=min(5,floor((max(a[0],b[0])-startX+delta)*inv));
     const z0=max(0,floor((min(a[1],b[1])-startZ-delta)*inv));
     const z1=min(5,floor((max(a[1],b[1])-startZ+delta)*inv));
     for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++)
       (bins[iz*6+ix]??=[]).push(piece)
    }
   }
   if(roadBins19.size>=192)roadBins19.delete(roadBins19.keys().next().value);
   roadBins19.set(id,bins)
  }
  const ix=clamp(floor((x-u*TILE)*(6/TILE)),0,5);
  const iz=clamp(floor((z-v*TILE)*(6/TILE)),0,5);
  const pieces=bins[iz*6+ix];
  return !!pieces&&roadHits19(pieces,x,z,margin,rank)
 }
 for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
  const cell=cells.get(i*2000+j);
  if(cell&&roadHits19(cell.r,x,z,margin,rank))return true
 }
 return false
}
const roadBins19=new Map();
function roadHits19(pieces,x,z,margin,rank){
 for(let k=0;k<pieces.length;k++){
  const piece=pieces[k],r=piece[2];if(r[1]<rank)continue;
  const a=piece[0],b=piece[1],reach=margin+r[2]*.5;
  if(x<min(a[0],b[0])-reach||x>max(a[0],b[0])+reach||
     z<min(a[1],b[1])-reach||z>max(a[1],b[1])+reach)continue;
  const dx=b[0]-a[0],dz=b[1]-a[1],s=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
  if((x-a[0]-dx*s)**2+(z-a[1]-dz*s)**2<reach*reach)return true
 }
 return false
}
function landscape(g,t,f,level){
 if(t>3)return;
 let q=unpack(f),[x,z,w,d]=bounds(f);
 if(t===4&&z>5500)return;
 let c=[0,0x91b36b,0x80a262,0x999c9e,0xb7b8a5,0xb7bc74,0x6aabc0][t];
 if(t===3&&level<2&&w*d<45000)g.poly(q,.031,c);
 if((t===1||t===2)&&w*d<190000&&level<2&&!(abs(x-3025)<75&&abs(z-287)<65)&&!skip(x,z,2,2)){
  for(let i=0;i<min(85,w*d/150);i++){let X=x+w*(rnd()-.5),Z=z+d*(rnd()-.5);if(inside(X,Z,q))tree(g,X,Z,4+rnd()*7,level)}
 }
}
const greens=[0x648c45,0x80a049,0x447445,0x649450,0x416f40,0x8daa52,0x58823d];
function tree(g,x,z,h=6,lod=0,conifer=false){
 if(blocksTrack(x,z,h,min(3,h*.29))||overRoad(x,z,conifer?2.5:.21))return;
 const green=pick(greens);
 if(!conifer){canopy12(g,x,z,h,green,lod);return}
 // Consume the former ring samples; subsequent ground details keep their RNG.
 for(let i=0;i<(lod?32:80);i++)rnd();
 nature16.row(g,x,z,h,lod)
}
function road(g,a,b,r,lod){
 if(!r[1]&&typeof Levees18!=='undefined'&&Levees18.crownPath?.(r[0]))return;
 if(r[1]===1&&typeof clipStoreRoad12==='function'&&clipStoreRoad12(g,a,b,r,lod))return;
 if(r[0]===327016567||r[0]===327364008)return; // covered by the descending deck at the north entrance
 let [id,k,w,n,one,bridge,ref]=r,[x,z]=a,[X,Z]=b,d=dst(a,b);if(d<.05)return;
 let A=atan2(Z-z,X-x),u=cos(A),v=sin(A),L=local(g,x,z,A),half=w/2,suburb=z>5650,walk=k>=3&&!suburb,main=k>=3;
 const junc=p=>(degree.get(pk(...p))||0)>2,light=p=>signals.has(pk(...p));
 let t=junc(a)?(main?6:3.2):0,U=d-(junc(b)?(main?6:3.2):0);
 const trim=pave17.trim?.(a);
 if(!bridge&&k>=2){
  const cut=p=>main&&d>10&&light(p)&&!(d<21&&light(a)&&light(b));
  t=max(t,trim?.[0]||0,cut(a)?11.5:0);
  U=min(U,d-max(trim?.[1]||0,cut(b)?11.5:0));
 }
 if(!k){if(lod<2)relief17r.path(g,L,x,z,d,w,id?0xbbbbaf:0xb09e7a);return}
 if(k===1&&lod<2&&(z< -1440||x>1540&&x<2950&&z<1350))
  relief17r.verge(g,L,d,w,.077,0x938b7d);
 let c=k===1?0x86898e:main?0x676e76:0x777b80;
 const central14=abs(x-192)<489&&z> -565&&z<464;
 if(lod<2&&!bridge&&k>=2)pave17(g,...L.point(-.12,0),...L.point(d+.12,0),w+(walk?4.8:1.05),.062,walk?0xb0aea8:0xbcb9a9,!lod&&walk?(central14?12:26):-1,a,true);
 pave17(g,x-u*.12,z-v*.12,X+u*.12,Z+v*.12,w,.078+k*.001,c,lod===0&&k>1&&w>3.1&&d>3?16+clamp(n||1,1,6):lod===0?0:-1,a);
 if(lod<2){
  if(!junc(a))g.disc(x,z,.076,half,c,10);
  if(!junc(b))g.disc(X,Z,.076,half,c,10)
 }
 if(lod>1||k===1)return;
 if(!lod&&main&&d>48&&!bridge&&!skip(x,z,0,0)){
  let q=L.point(d*.63,half+1.55);
  if(!overRoad(...q,.5)&&!blocksTrack(...q,6,2.6))streetNode(g,...q,A)
 }
 if(t<U){
  for(let s of [-1,1]){
   if(!lod&&!bridge&&k===2&&x>2500&&x<3360&&z>50&&z<673){
    let side=half+.189;
    g.line(...L.point(t,s*side),...L.point(U,s*side),.421,.092,0x9c9d97,11);
    L.line(t,s*(half+.041),U,s*(half+.041),.049,.101,0x51595b);
    for(let m=t+1.29;m<U;m+=1.33)L.line(m,s*(half+.027),m,s*(half+.412),.021,.1,0x5b6064);
    for(let m=t+8.21;m<U-.6;m+=17.8){
     L.box(m,.095,s*side,.64,.036,.335,0x34393e);
     for(let j=-3;j<=3;j++)L.box(m+j*.081,.121,s*side,.026,.013,.317,0x8e9797)
    }
    if(s>0&&U-t>14){
     let p=L.point(t+7.8,-.81);
     for(let [i,c] of [[.366,0x474646],[.318,0x6a6967],[.287,0x434442],[.272,0x5e605e]])g.disc(...p,.111+(1-i)*.02,i,c,24);
     for(let k=-3;k<=3;k++)L.line(t+7.664,-.81+k*.052,t+7.94,-.81+k*.052,.02,.13,0x4b4d4b)
    }
   }
   if(main||bridge)street16.mark(g,L,t,s*(half-.3),U,s*(half-.3),.145,.102,ivory);
   if(!lod&&walk&&U-t>.6){
    if(!bridge){
     Edge19.kerb(g,L,t,U,half,s,light(a)||junc(a),light(b)||junc(b),!['38','38;242'].includes(ref));
    }else L.box((t+U)/2,.13,s*(half+.13),U-t,.145,.25,0xbbb8b0,11)
   }
   if(bridge){
    L.box((t+U)/2,.72,s*(half+.19),U-t,.16,.21,metal);
    for(let i=t;i<U;i+=4)L.box(i,.43,s*(half+.19),.12,.83,.14,metal)
   }
  }
  if(!lod&&!bridge&&walk&&U-t>32&&w>5.4&&id%3!==0)
   Edge19.cover(g,L,t+14,-Math.min(1.19,half*.4));
  if(main)for(let j=1;j<n;j++){
   let o=w*(j/n-.5);
   if(!one&&abs(o)<.1)street16.mark(g,L,t,o,U,o,.165,.104,suburb?0xf3ae40:0xf3eee1);
   else for(let k=t+1;k<U-.1;k+=10)street16.mark(g,L,k,o,min(U,k+4.6),o,.155,.104,0xfdfcf4)
  }
 }
 if(lod)return;
 if(main&&!bridge&&!suburb&&(ref==='38'||ref==='38;242'))avenue15(g,L,A,t,U,d,half,one,x,z,light(b),light(a));
 if(main&&d>10&&!bridge)for(let h of [0,1]){
  if(!light(h?b:a)||d<21&&light(a)&&light(b))continue;
  let p=h?d-8.2:8.2,s=h?-1:1;
  street16.crossing(g,L,p,s,half,one,walk,d);
  let o=(half+1.35)*s;
  if((!one||h)&&!overRoad(...L.point(p,o),.2))junction13.place(g,...L.point(p,o),A+s*pi/2,abs(u)>abs(v),...(h?b:a))
 }
  if(!bridge&&d>47&&['38','38;242','241','236'].includes(ref)&&
     (light(b)||(!one&&light(a))||d>90&&id%3===0)){
  let side=one||!light(a)?-1:1;
   shield13(g,L,side<0?d-32:32,side*(half+1.32),A-side*pi/2,ref.split(';')[0])
 }
 if(!bridge&&d>16&&k>=2&&!skip((x+X)/2,(z+Z)/2,0,0)){
  let hok=x>2520&&x<3360&&z>55&&z<650;
   const focusRoad=main&&!suburb&&(ref==='38'||ref==='38;242'||ref==='241'||ref==='1084'||ref==='236'||ref==='715'||abs(x)<245&&z>2630&&z<3900);
   const space=hok?32:suburb?85:focusRoad?35:48;
  if(k>=3||hok||d>60)for(let j=max(11,t+3);j<Math.min(d-7,U-.8);j+=space){
   let s=one?-1:1,o=s*(half+(walk?1.0:.88)),h=hok?8.7:9;
   if(main&&(light(a)&&j<14||light(b)&&d-j<14))continue;
   if(hok&&!main){street16.utility(g,L,j,d-7,o,A,space,id);continue}
   const [px,pz]=L.point(j,o);
   g.pole(px,pz,0,h,.104,main?0x788288:0x8d8a82,8);
   if(!suburb){
    g.pole(px,pz,.05,.35,.153,0x8d8b84,8);
    for(let y of [1.06,1.83])g.pole(px,pz,y,.04,.118,0x63666a,8)
   }
    if(focusRoad||main&&ref==='26'&&abs(z)<420){
     traffic14.street(g,L,j,o,h,s)
    }else if(main){
    L.box(j,h-.42,o-s*1.12,.115,.125,2.3,0x8b969d);
    L.box(j,h-.51,o-s*2.28,.41,.154,.91,0x778085);
    L.box(j,h-.6,o-s*2.43,.34,.046,.55,0xf8f4e9);
    for(let t=0;t<5;t++)L.box(j,h-.42,o-s*(1.92+t*.059),.34,.036,.025,metal)
   }
   else {
    L.box(j,h-.95,o,.12,.125,2.1,coal);L.box(j,h-2.1,o-.28,.47,.84,.45,metal);
    for(let m of [-.86,0,.86])L.box(j,h-.835,o+m,.127,.21,.13,0x394043)
   }
    if(focusRoad||!main||suburb){
     let top=h+(focusRoad?1.69:0);
     if(focusRoad||suburb&&main){
      if(focusRoad)g.pole(px,pz,h-.06,1.68,.086,0x7f888c,8);
      L.box(j,top-.95,o,.12,.118,2.06,coal);
      for(let m of [-.86,.86])L.box(j,top-.835,o+m,.12,.21,.12,0x424549)
     }
     if(j+space<d-7&&!(main&&light(b)&&d-j-space<14))traffic14.cables(g,L,j,j+space,o,top,main)
   }
   if(walk&&!one&&z<5700&&d>40)tree(g,...L.point(j+4,-s*(half+1.57)),4.5+rnd()*3)
   if(main&&suburb&&z<19000&&d>28&&j+18<d&&rnd()<.72)for(let l=0;l<8;l++)tree(g,...L.point(j+l*3.45,-(half+14)),9+rnd()*5,1,true)
  }
 }
}
