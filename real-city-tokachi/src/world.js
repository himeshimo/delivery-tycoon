const unpack=f=>{let q=[];for(let j=0;j<f.length;j+=2)q.push([f[j]/10,f[j+1]/10]);return q};
const cells=new Map(),degree=new Map(),signals=new Set(),TILE=210,active=new Map(),centres=[];
const key=(x,z)=>floor(x/TILE)*2000+floor(z/TILE),pk=(x,z)=>round(x*10)*1e6+round(z*10);
function add(x,z,code,info){
 let i=key(x,z);if(!cells.has(i))cells.set(i,{x:(floor(x/TILE)+.5)*TILE,z:(floor(z/TILE)+.5)*TILE,b:[],r:[],t:[],l:[],p:[],bank:[]});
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
function cellMesh(cell,lod,partial=false){
 let g=new Batch(true),{x,z}=cell;seed=(x*39+z*157)|0;
 if(lod<2)traffic14.fill(g,cell);
 for(let bank of cell.bank)riverDetail(g,...bank,lod);
 for(let l of cell.l)landscape(g,...l,lod);
 for(let r of cell.r)if(!bridge011(g,...r,lod))road(g,...r,lod);
 for(let t of cell.t)rail011(g,...t,lod);
 if(partial)return g;
 for(let b of cell.b){seed=(b[0]*5017+b[1]*14969)|0;building(g,...b,lod)}
 return g.finish(lod===0)
}
function dispose(a){scene.remove(a);a.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&!m.geometry.userData.shared13)m.geometry.dispose()})}
let lastPos=null,staticAreas=[],queue=[];
// Bounded reuse of fully built chunks only. Keys include the exact detail level.
// Count unique geometry buffers and each instance transform, excluding shared assets.
const recent16=new Map(),cache16={bytes:0,hits:0,evictions:0,limit:96*1024*1024};
function park16(k,{mesh,lod}){
 if(lod===2){dispose(mesh);return}
 scene.remove(mesh);
 let bytes=0;
 mesh.traverse(o=>{
  if(o.geometry&&!o.geometry.userData.shared13){
   for(const a of Object.values(o.geometry.attributes))bytes+=a.array.byteLength;
   bytes+=o.geometry.index?.array.byteLength||0
  }
  if(o.isInstancedMesh)bytes+=o.instanceMatrix.array.byteLength+(o.instanceColor?.array.byteLength||0)
 });
 const id=k*3+lod;
 recent16.set(id,{mesh,bytes});cache16.bytes+=bytes;
 while(cache16.bytes>cache16.limit||recent16.size>48){
  const [key,old]=recent16.entries().next().value;
  recent16.delete(key);cache16.bytes-=old.bytes;dispose(old.mesh);cache16.evictions++
 }
}
function buildArea16(area){
 const group=new Batch();seed=17;area.fn(group);
 area.mesh=group.finish();area.mesh.visible=false;scene.add(area.mesh)
}
function stream(x,z,force=false,progressive=false){
 if(!force&&lastPos&&hypot(lastPos[0]-x,lastPos[1]-z)<43){drain(10);return}
 parkingDirty13=true;lastPos=[x,z];let desired=new Set(),jobs=[];
 let range=low?810:1390;
 for(let i=floor((x-range)/TILE);i<=floor((x+range)/TILE);i++)
 for(let j=floor((z-range)/TILE);j<=floor((z+range)/TILE);j++){
  let k=i*2000+j,c=cells.get(k);if(!c)continue;
  let dist=hypot(c.x-x,c.z-z);if(dist>range)continue;
  desired.add(k);let lod=dist<(low?250:395)?0:dist<(low?660:955)?1:2;
  // Avoid swapping a freshly built near tile back out when the view
  // oscillates at a boundary. Force loads still produce the exact requested LOD.
  const prior=active.get(k)?.lod;
  if(!force&&prior<lod&&dist<(prior===0?(low?250:395):(low?660:955))+29)lod=prior;
  if(prior!==lod){
   let pending=queue.find(t=>t.k===k&&t.lod===lod);
   if(pending){pending.dist=dist;jobs.push(pending)}
   else jobs.push({k,c,lod,dist})
  }
 }
 for(let [k,a] of active)if(!desired.has(k)){park16(k,a);active.delete(k)}
 for(let l of staticAreas){
  let show=hypot(x-l.x,z-l.z)<l.r;
  if(show&&!l.mesh)buildArea16(l);
  if(l.mesh)l.mesh.visible=show
 }
 for(const q of queue)if(q.group&&!jobs.includes(q))dispose(q.group);
 queue=jobs.sort((a,b)=>a.dist-b.dist);
 // Guarantee a fully modelled landing area, then refine outwards. Full snapshots
 // and initial boot remain synchronous. Fast tours keep nearby replacements first.
 if(force){
  const ring=S.air?clamp(S.h*1.9,305,720):232;
  drain(999,progressive?ring:Infinity)
 }else drain(10)
}
// Near buildings can have many small parts. During real-time movement build
// the replacement group in slices, retaining the entire old tile until ready.
function drain(n,ring=null){
 const sync=ring!==null,fast=S.drive&&S.run&&S.rate>=4;
 const deadline=performance.now()+(fast?5:2.45);
 while(n--&&queue.length){
  let job=queue[0],{k,c,lod}=job,mesh;
  if(sync&&job.dist>ring)break;
  const id=k*3+lod,cached=recent16.get(id),immediate=sync||fast&&job.dist<285;
  if(cached){
   recent16.delete(id);cache16.bytes-=cached.bytes;cache16.hits++;mesh=cached.mesh
  }else if(job.group||!immediate&&lod<2&&c.b.length>12){
   if(!job.group){job.group=new T.Group();job.i=0;job.batch=cellMesh(c,lod,true)}
   while(job.i<c.b.length){
    let b=c.b[job.i++];seed=(b[0]*5017+b[1]*14969)|0;building(job.batch,...b,lod);
    if(job.batch.p.length>100000&&job.i<c.b.length){
     job.group.add(job.batch.finish(lod===0));job.batch=new Batch(true)
    }
    if(!immediate&&performance.now()>deadline)return
   }
   job.group.add(job.batch.finish(lod===0));mesh=job.group
  }else mesh=cellMesh(c,lod);
  queue.shift();if(active.has(k))park16(k,active.get(k));
  active.set(k,{mesh,lod});scene.add(mesh);dirty=true;
  if(!lod){fullRender=true;parkingDirty13=true}
  if(!sync&&performance.now()>=deadline)break
 }
}
let route,links=[],pathLength=0;
function indexWorld(){
 for(let p of unpack(OSM.signals))signals.add(pk(...p));
 for(let r of OSM.roads){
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
 for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
  let cell=cells.get(i*2000+j);if(!cell)continue;
  for(let k=0;k<cell.r.length;k++){
   const piece=cell.r[k],r=piece[2];if(r[1]<rank)continue;
   const a=piece[0],b=piece[1],reach=margin+r[2]*.5;
   if(x<min(a[0],b[0])-reach||x>max(a[0],b[0])+reach||
      z<min(a[1],b[1])-reach||z>max(a[1],b[1])+reach)continue;
   let dx=b[0]-a[0],dz=b[1]-a[1],s=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
   if((x-a[0]-dx*s)**2+(z-a[1]-dz*s)**2<(margin+r[2]/2)**2)return true
  }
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
 if(blocksTrack(x,z,h,min(3,h*.29))||overRoad(x,z,conifer?2.5:.21))return;let green=pick(greens),r=h*(conifer?.144:.31),N=lod?4:8;
 if(!conifer){canopy12(g,x,z,h,green,lod);return}
 if(!lod||conifer)g.pole(x,z,0,h*.54,h*.021,0x735746,5);
 let rings=lod?(conifer?[.77,1,.62,.04]:[1,.01]):[.46,.94,1,.72,.19],p;
 for(let j=0;j<rings.length;j++){
  let q=[];for(let k=0;k<N;k++){
   let a=k*tau/N+j*.23,R=r*rings[j]*(.72+.48*rnd());
   q.push([x+R*cos(a),h*((conifer?.09:.32)+(conifer?.91:.68)*j/(rings.length-1)+.05*rnd()),z+R*sin(a)])
  }
  if(p)for(let k=0;k<N;k++){let v=(k+1)%N;g.face([p[k],p[v],q[v],q[k]],green)}
  else if(!lod)for(let k=0;k<N;k++)g.face([[x,h*.28,z],q[k],q[(k+1)%N]],green)
  p=q
 }
}
function road(g,a,b,r,lod){
 if(r[1]===1&&typeof clipStoreRoad12==='function'&&clipStoreRoad12(g,a,b,r,lod))return;
 if(r[0]===327016567||r[0]===327364008)return; // covered by the descending deck at the north entrance
 let [id,k,w,n,one,bridge,ref]=r,[x,z]=a,[X,Z]=b,d=dst(a,b);if(d<.05)return;
 let A=atan2(Z-z,X-x),u=cos(A),v=sin(A),L=local(g,x,z,A),half=w/2,suburb=z>5650,walk=k>=3&&!suburb,main=k>=3;
 const junc=p=>(degree.get(pk(...p))||0)>2,light=p=>signals.has(pk(...p));
 let t=junc(a)?(main?6:3.2):0,U=d-(junc(b)?(main?6:3.2):0);
 if(!k){if(lod<2)L.line(0,0,d,0,w,.055,id?0xbbbbaf:0xb09e7a);return}
 let c=k===1?0x86898e:main?0x626972:0x777b80;
 const central14=abs(x-192)<489&&z> -565&&z<464;
 if(lod<2&&!bridge&&k>=2)g.line(...L.point(-.12,0),...L.point(d+.12,0),w+(walk?4.8:1.05),.062,walk?0xb0aea8:0xbcb9a9,!lod&&walk?(central14?12:26):-1);
 g.line(x-u*.12,z-v*.12,X+u*.12,Z+v*.12,w,.078+k*.001,c,lod===0&&k>1&&w>3.1&&d>3?16+clamp(n||1,1,6):lod===0?0:-1);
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
   if(!lod&&!suburb&&U-t>2&&walk){
    L.box((t+U)/2,.13,s*(half+.13),U-t,.145,.25,0xbbb8b0,11);
    if(!bridge&&central14){
     const o=s*(half+.293);
     L.line(t,o,U,o,.071,.074,0x555858);
     for(let j=t+5.2;j<U-.85;j+=14.5){
      L.box(j,.092,o+s*.155,.68,.052,.332,0x444747);
      for(let k=-4;k<=4;k++)L.box(j+k*.071,.123,o+s*.151,.031,.017,.304,0x868783)
     }
    }
   }
   if(bridge){
    L.box((t+U)/2,.72,s*(half+.19),U-t,.16,.21,metal);
    for(let i=t;i<U;i+=4)L.box(i,.43,s*(half+.19),.12,.83,.14,metal)
   }
  }
  if(main)for(let j=1;j<n;j++){
   let o=w*(j/n-.5);
   if(!one&&abs(o)<.1)street16.mark(g,L,t,o,U,o,.165,.104,suburb?0xf3ae40:0xf3eee1);
   else for(let k=t+1;k<U-.1;k+=10)street16.mark(g,L,k,o,min(U,k+4.6),o,.155,.104,0xfdfcf4)
  }
 }
 if(lod)return;
 if(main&&!bridge&&!suburb&&(ref==='38'||ref==='38;242'))avenue15(g,L,A,t,U,d,half,one,x,z,light(b),light(a));
 if(main&&d>13&&!bridge)for(let h of [0,1]){
  if(!light(h?b:a)||d<21&&light(a)&&light(b))continue;
  let p=h?d-8.2:8.2,s=h?-1:1;
  street16.crossing(g,L,p,s,half,one,walk);
  let o=(half+1.35)*s;
  if((!one||h)&&!overRoad(...L.point(p,o),.2))junction13.place(g,...L.point(p,o),A+s*pi/2,abs(u)>abs(v))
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
  if(k>=3||hok||d>60)for(let j=max(11,t+3);j<d-7;j+=space){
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
