// 登戸駅前・のぼりっとガーデン. Modified with the author's permission from
// Himeyama/nambu-simulator app/noborito.js (shelter, island walk, birch) and app/plaza.js
// (inside/lerp/gap). Municipal plan georeferenced with PlazaRoad. No external assets.
'use strict';
window.PlazaGarden=(()=>{
 const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],gap=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
 const inside=([x,z],p)=>{
  let hit=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<((p[j][0]-p[i][0])*(z-p[i][1]))/(p[j][1]-p[i][1])+p[i][0])hit=!hit;
  return hit
 };
 const plus=(p,d,t=1)=>[p[0]+d[0]*t,p[1]+d[1]*t],unit=(p,q)=>[(q[0]-p[0])/gap(p,q),(q[1]-p[1])/gap(p,q)],right=d=>[d[1],-d[0]];
 function create({T,scene,road,H}){
  const xy=p=>PlazaRoad.xy(...p),z=p=>PlazaRoad.grade(...p),S=new T.Group;
  scene.add(S);S.name='のぼりっとガーデン / 上屋・植栽・案内';
  const batches=[0,1,2,3].map(()=>({v:[],c:[],i:[]})),colors=new Map,signs=[],posts=[],trees=[],seats=[],bays=[],edges=[];
  function face(a,c,k=0){
   const b=batches[k],n=b.v.length/3;
   if(!colors.has(c))colors.set(c,new T.Color(c));const co=colors.get(c);
   for(let p of a){b.v.push(p[0],p[2],-p[1]);b.c.push(co.r,co.g,co.b)}
   for(let i=1;i<a.length-1;i++)b.i.push(n,n+i,n+i+1)
  }
  function beam(p,q,w,base,h,c,k=0,rise=0){
   const d=right(unit(p,q)),r=(a,t)=>[...plus(a,d,t*w/2),base+(a===q?rise:0)],lo=[r(p,1),r(q,1),r(q,-1),r(p,-1)],hi=lo.map(([x,y,z])=>[x,y,z+h]);
   face(hi,c,k);face(lo.slice().reverse(),c,k);
   for(let j=0;j<4;j++){let l=(j+1)%4;face([lo[j],lo[l],hi[l],hi[j]],c,k)}
  }
  function box(p,w,d,a,h,c,k=0){beam([p[0]-w/2,p[1]],[p[0]+w/2,p[1]],d,a,h,c,k)}
  const ref=(p,q,w,a,h,c,k=0)=>beam(p,q,w,z(p)+a,h,c,k,z(q)-z(p));
  const leg=(p,a,b,r,c,k=0)=>box(p,r,r,a,b-a,c,k);
  const brown=0x403533,silver=0x9b9fa1,cream=0xe7e5d9,iron=0x34363a;
  function bench(p,dir,h,size=1.75,stone=false){
   const side=right(dir),ext=size/2,at=(t,o=0)=>plus(plus(p,dir,t),side,o);
   seats.push(p);
   if(stone){beam(at(-ext),at(ext),.49,h,.41,0x9d9f9b);beam(at(-ext-.03),at(ext+.03),.55,h+.405,.07,0xd2cdc2);return}
   for(let t of [-ext+.21,ext-.21]){
    beam(at(t,-.198),at(t,.198),.093,h,.393,iron);
    beam(at(t,-.24),at(t,.22),.062,h+.588,.048,brown);
    leg(at(t,.188),h+.38,h+.61,.046,iron);
    leg(at(t,-.225),h+.15,h+.847,.048,iron)
   }
   for(let j=0;j<5;j++)beam(at(-ext,j*.108-.21),at(ext,j*.108-.21),.096,h+.384,.062,j%2?0x996349:0xb87e59);
   for(let j=0;j<3;j++)beam(at(-ext,-.248),at(ext,-.248),.055,h+.531+j*.104,.09,0x865a43);
  }
  function label(p,d,h,title,sub,no){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=224;
   const c=canvas.getContext('2d');c.fillStyle='#112c3e';c.fillRect(0,0,768,224);c.fillStyle=no?'#12aa98':'#2c8fc4';c.fillRect(0,0,168,224);
   c.fillStyle='#fff';c.textBaseline='middle';c.textAlign='center';c.font='bold '+(no?135:52)+'px Arial';c.fillText(no||'TAXI',84,111,145);
   c.textAlign='left';c.font='bold 78px "Yu Gothic UI",sans-serif';c.fillText(title,199,78,541);c.font='500 43px Arial';c.fillText(sub,201,164,545);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});signs.push(mat);
   for(let side of [-1,1]){
    const r=right(d),pt=(a,b)=>{const [x,y]=plus(plus(p,d,a*side),r,.051*side);return [x,h+b,-y]};
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...pt(-1.067,0),...pt(1.067,0),...pt(1.067,.62),...pt(-1.067,.62)],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);S.add(new T.Mesh(g,mat))
   }
   beam(plus(p,d,-1.085),plus(p,d,1.085),.09,h-.018,.663,brown)
  }
  // Rib spacing and crossbeams follow Himeyama's shelter, now on surveyed bays.
  function shelter(a,b,width,title,no,flip=false,solid=false){
   const p=xy(a),q=xy(b),l=gap(p,q),d=unit(p,q),n=Math.max(1,Math.round(l/5.04)),r=right(d),u=flip?-1:1;
   const at=(t,v=0)=>plus(lerp(p,q,t),r,v*u),half=width/2;
   const top=Math.max(z(p),z(q))+3.51;
   beam(p,q,width,top,.058,solid?0x485059:0x9fbac7,solid?0:1);
   for(let v of [-half,half])beam(at(0,v),at(1,v),.104,top-.102,.245,brown);
   beam(at(0),at(1),.17,top-.071,.171,0x585350);
   // Keep the convenience store threshold clear. Share the last post of bay 3 with bay 2.
   const spans=no==='3'?[0,.315,.524,.908,1]:Array.from({length:n+1},(_,j)=>j/n);
   for(let j=0;j<spans.length;j++){
    const t=spans[j],c=at(t,-half+.34),base=z(c);
    if(no==='3'&&j===spans.length-1)continue;
    beam(at(t,-half-.08),at(t,half+.08),.16,top-.16,.246,brown);
    posts.push(c);leg(c,base-.02,top-.026,.18,brown);
    box(c,.24,.24,base+.12,.24,0x585a58);
    for(let hh of [1.33,1.57])box(c,.198,.198,base+hh,.043,0x44b897);
    beam(at(t,-half+.27),at(t,half-.31),.102,top-.591,.111,iron,0,.426);
    if(j+1<spans.length){
     const length=spans[j+1]-t,f=t+length*.5;
     beam(at(f-.69/l),at(f+.69/l),.092,top-.108,.044,0xfff0c8,2);
     if(solid){
      for(let m=0;m<4;m++)beam(at(t+(.055+.24*m)*length,.04),at(t+(.272+.24*m)*length,.04),width-.25,top+.067,.031,0x293c50)
     }
    }
   }
   for(let x=1.42;x<l-.24;x+=1.45)beam(at(x/l,-half),at(x/l,half),.057,top+.046,.056,silver);
   if(title){
    const c=at(.255,.17);bays.push([title,c]);
    label(c,d,top-.833,title,no?(no==='降'?'Bus · Drop-off':'Bus stop  '+no):'Taxi stand',no);
    for(let j of [-.84,.84])leg(plus(c,d,j),top-.25,top,.025,brown);
    const seatT=no==='3'?.421:.665;
    bench(at(seatT,-half+.66),[d[0]*u,d[1]*u],z(at(seatT))+.151,2.31);
    let pole=at(.159,half-.31),base=z(pole)+.105;edges.push(pole);
    leg(pole,base,base+2.24,.091,iron);
    for(let j=0;j<2;j++)beam(plus(pole,d,-.275),plus(pole,d,.275),.117,base+.83+j*.93,j?.481:.938,j?0x315671:0xede5d4);
    for(let i=0;i<9;i++){
     let line=plus(pole,r,.067*u);beam(plus(line,d,-.216),plus(line,d,.216),.022,base+.96+i*.08,i===8?.06:.016,i===8?0x417b89:silver)
    }
   }
  }
  // A transfer canopy along the JR frontage and bays on the opposite pavement.
  shelter([697,568],[887,521],2.93,'',null,false,true);
  shelter([885,521],[949,505],2.93,'',null,false,true);
  shelter([948,503],[1072,471],3.13,'バス降車場','降',false,true);
  shelter([1073,471],[1155,450],3.1,'タクシー',null,false,true);
  shelter([1236,630],[1234,779],2.75,'バスのりば','3',false,true);
  shelter([1234,779],[1232,924],2.73,'バスのりば','2',false,true);
  shelter([787,840],[874,891],2.96,'バスのりば','1',true);
  function tree(p,h,seed,base){
   // Adapted birch: three bent stems, paired leaf cards and short branchlets.
   const palette=[0x638246,0x7f9e54,0x517b42,0x88a551,0x537641];
   trees.push(p);
   for(let i=0;i<3;i++){
    const a=seed*1.7+i*2.1,q=plus(p,[Math.cos(a),Math.sin(a)],.71);
    for(let k=0;k<5;k++){
     const m=lerp(p,q,k/5),end=lerp(p,q,(k+1)/5);
     beam(m,end,.086-k*.012,base+h*k*.177,.098,0x736250,0,h*.18);
     if(k>=2)beam(m,plus(end,[Math.cos(a+k),Math.sin(a+k)],.58),.037,base+h*k*.177,.052,0x897765,0,h*.135)
    }
    for(let k=0;k<88;k++){
     const u=(Math.sin(seed*91.7+i*37.3+k*12.99)*43758.5)%1,t=a+k*2.4,r=.135+Math.abs(u)*1.11,y=base+h*(.4+(k/88)*.62),s=.075+Math.abs(u)*.098;
     const c=plus(q,[Math.cos(t),Math.sin(t)],r),v=t+u*3,f=[[...plus(c,[Math.cos(v),Math.sin(v)],-s),y-s*.5],[...plus(c,[Math.cos(v),Math.sin(v)],s),y-s*.28],[...plus(c,[Math.sin(v),-Math.cos(v)],s*.48),y+s]];
     face(f,palette[(k+i)%5],3)
    }
   }
  }
  function lamp(p,low=false){
   edges.push(p);const b=z(p)+.13,t=b+(low?.87:7.55);
   leg(p,b-.07,t,low?.198:.121,brown);
   if(low){box(p,.205,.205,t-.26,.179,0xffd99c,2);box(p,.231,.231,t-.07,.078,iron)}
   else{
    box(p,.267,.267,b-.011,.486,iron);
    beam(p,plus(p,[1,0],.72),.21,t,.134,iron);
    box([p[0]+.62,p[1]],.64,.355,t-.041,.102,0xffebbe,2);
    box([p[0]+.62,p[1]],.786,.409,t+.067,.114,brown)
   }
  }
  const island=[[696,701],[715,677],[754,661],[838,631],[894,618],[909,623],[921,644],[914,666],[902,677],[855,686],[777,689],[740,695],[697,716]];
  for(let [i,t] of [[716,693],[741,684],[764,663],[790,680],[813,650],[841,666],[861,639],[880,667],[898,640],[945,739],[960,724],[933,730]].entries()){
   let p=xy(t);tree(p,i>8?3.65:3.91+(i*7%5)*.286,i,z(p)+.19)
  }
  for(let [i,t] of [[743,672],[785,666],[816,673],[852,652],[881,653]].entries()){
   if(!inside(t,island))continue;
   let p=xy(t),d=unit(p,xy([t[0]+36,t[1]-7]));
   if(i%2===0)bench(p,d,z(p)+.211,1.42,true);else lamp(p,true)
  }
  function garden(path,points){
   const arr=path.map(xy),m=arr.reduce((c,v)=>plus(c,v,1/arr.length),[0,0]);
   for(let i=0;i<arr.length;i++){
    const a=arr[i],b=arr[(i+1)%arr.length];ref(a,b,.196,.142,.217,0x998674);
    face([a,b,m].map(p=>[...p,z(p)+.277]),0x75884e);
    for(let j=1;j<10;j++){
     const p=lerp(m,lerp(a,b,j/10),.51+Math.sin(3*j+i)*.313);
     box(p,.279,.287,z(p)+.271,.158+.051*(j%4),[0x668543,0x9eaa61,0x857c45,0xb87872][(j+i)%4],3)
    }
   }
   for(let [i,t] of points.entries()){let p=xy(t);tree(p,4.4+i*.38,i+42,z(p)+.258)}
  }
  garden([[1054,367],[1182,348],[1194,434],[1148,430],[1110,402],[1057,411]],[[1076,387],[1158,381]]);
  garden([[1249,459],[1261,459],[1258,582],[1237,582],[1232,515]],[[1244,522],[1246,567]]);
  for(let p of [[646,571],[844,536],[918,476],[1192,449],[1247,617],[1221,933],[880,912],[549,814]])lamp(xy(p));
  // Short pedestrian guard at the cut-back edge of stop 1. The opening faces the bay.
  for(let [i,[a,b]] of [[[745,813],[768,826]],[[887,895],[938,922]],[[1197,943],[1155,942]]].entries()){
   const p=xy(a),q=xy(b),n=Math.ceil(gap(p,q)/1.44);
   for(let k=0;k<=n;k++){let t=lerp(p,q,k/n);leg(t,z(t)+.105,z(t)+1.125,.05,brown);edges.push(t)}
   for(let off of [.289,.548,.843,1.07])ref(p,q,.038,off,.038,iron);
  }
  const p=xy([702,702]),a=z(p)+2.47,d=unit(p,xy([708,670])),r=right(d);
  edges.push(p);leg(p,z(p)+.16,a,.064,silver);
  // Facing traffic entering the wrong branch.
  for(let [radius,offset,col] of [[.354,.001,cream],[.323,.009,0xc62923]]){
   for(let j=0;j<36;j++){
    const f=i=>[...plus(plus(p,r,radius*Math.cos(i*Math.PI/18)),d,-offset),a+radius*Math.sin(i*Math.PI/18)];
    face([[...plus(p,d,-offset),a],f(j),f(j+1)],col)
   }
  }
  beam(plus(plus(p,d,-.023),r,-.249),plus(plus(p,d,-.023),r,.249),.01,a-.049,.098,0xfffdf5);
  for(let [i,loc] of trees.entries()){
   if(i>11)break;
   for(let s of [-1,1]){
    const m=plus(loc,[.29,.1],s);
    leg(m,z(m)+.184,z(m)+1.585,.051,0x8a6946)
   }
   beam(plus(loc,[.32,.11],-1),plus(loc,[.32,.11]),.047,z(loc)+1.432,.059,0x765030)
  }

  const materials=[new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})];
  batches.forEach(({v,c,i},k)=>{if(!v.length)return;let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();const m=new T.Mesh(g,materials[k]);m.castShadow=m.receiveShadow=k===0||k===3;S.add(m)});
  return {group:S,posts,trees,seats,bays,edges,update(night,enabled,cam){S.visible=enabled&&Math.hypot(cam.position.x-125,-cam.position.z-484)<720;
    materials[2].color.setScalar(night?1.45:.82);materials[3].color.setScalar(night?.194:.94);
    for(const s of signs)s.color.setScalar(night?1.25:.96)
  }}
 }
 return {create}
})();
