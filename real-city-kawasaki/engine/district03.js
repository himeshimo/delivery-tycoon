// Local metric adapter for the regional data. Do not move the authored core.
'use strict';
window.District03=({T,scene,R,land,edge,renderer,groundDetail})=>{
 const size=R.size,L=1024,{floor,abs,min,max,hypot}=Math,clamp=(v,l,h)=>max(l,min(h,v));
 const places=Object.keys(R.tiles).map(id=>{
  const [i,j]=id.split(',').map(Number);
  return {i,j,id,x:(i+.5)*size,y:(j+.5)*size}
 });
 const within=(x,y)=>x>=-L&&abs(y)<=L&&x<=edge(y);
 const gap=(x,y)=>max(-L-x,abs(y)-L,x-edge(clamp(y,-L,L)));
 const tile=(x,y)=>floor(x/size)+','+floor(y/size);
 function H(x,y){
  const g=gap(x,y);
  if(g<=0)return land.H(x,y);
  const t=min(1,g/64),h=R.H(x,y);
  if(t===1)return h;
  const v=clamp(y,-L,L);
  return land.H(clamp(x,-L,edge(v)),v)*(1-t)+h*t
 }
 // Same triangulation as the regional terrain. Protect the last 4-m core strip.
 function level(x,y){
  if(within(x,y))return land.H(x,y);
  const a=floor(x/8)*8,b=floor(y/8)*8,u=(x-a)/8,v=(y-b)/8;
  return u+v<1?H(a,b)*(1-u-v)+H(a+8,b)*u+H(a,b+8)*v:H(a+8,b+8)*(u+v-1)+H(a,b+8)*(1-u)+H(a+8,b)*(1-v)
 }
 function valid(x,y){return within(x,y)||!!R.tiles[tile(x,y)]}
 const verge=Verge03({T,scene,R,level,gap});
 const night={value:0};
 const walls=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 walls.onBeforeCompile=s=>{
  s.uniforms.clock03=night;
  s.vertexShader='attribute vec3 bay;varying vec3 cell;varying vec3 geo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cell=bay;geo=position;');
  s.fragmentShader='uniform float clock03;varying vec3 cell;varying vec3 geo;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float rcLamp=0.;
   float span=distance(geo,cameraPosition);
   if(cell.z>.0 && span<770.){
    vec2 w=fract(cell.xy);
    vec2 grid=floor(cell.xy);
    // Quantize the interpolated facade ID before hashing. Tiny interpolation
    // errors otherwise cause individual pixels of the same window to flicker.
    float seed=floor(cell.z*1000.+.5)*.001;
    float lot=fract(sin(dot(grid+seed,vec2(64.2,32.7)))*3141.592);
    float ratio=mix(.185,.05,step(4.,cell.z));
    float fade=1.-smoothstep(250.,770.,span);
    float frame=step(ratio, min(w.x,1.-w.x))*step(.235,w.y)*step(w.y,.83);
    float rim=min(min(w.x-ratio,1.-ratio-w.x),min(w.y-.235,.83-w.y));
    float glass=step(.035,rim)*step(.017,abs(w.x-.5));
    vec3 refl=mix(vec3(.038,.054,.066),vec3(.29,.38,.46),clamp(w.y*.42+lot*.29+(geo.y-28.)*.005,0.,1.));
    vec3 surf=mix(vec3(.20,.18,.16),refl,glass);
    vec3 col=diffuseColor.rgb*(.77+.23*smoothstep(0.,.13,1.-w.y))*(.45+.55*smoothstep(.0,.8,cell.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(col,surf,frame),fade);
    rcLamp=step(.68,lot)*frame*glass*clock03*fade;
   }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.78,.49,.245)*rcLamp;')
 };
 const paint=[0xc2af95,0xccc9c1,0xb8bcc1,0xbba293,0xe2d9c9,0xb5ae9d,0xd3c0a7,0x968a81].map(c=>new T.Color(c));
 const roof=[0x636561,0x57545c,0x774941,0x636d7d,0x868785].map(c=>new T.Color(c));
 function* footprints(rows){
  const pos=[],uv=[],col=[],index=[],sizes=[],ends=[];
  function v(x,h,y,c,u=0,z=0,k=0){pos.push(x,h,-y);col.push(c.r,c.g,c.b);uv.push(u,z,k)}
  let count=0;
  const sorted=[];
  for(const [height,p,kind] of rows){
   if(p.length<6)continue;
   let n=p.length/2;if(p[0]===p[p.length-2]&&p[1]===p[p.length-1])n--;
   if(n<3)continue;
   let a=0;
   for(let i=0;i<n;i++){const j=(i+1)%n;a+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1]}
   sorted.push([Math.sqrt(Math.abs(a*.5)),height,p,kind,n])
  }
  sorted.sort((a,b)=>b[0]-a[0]);
  for(const [area,height,p,k,n] of sorted){
   if(!(++count%24))yield;
   let lo=Infinity,hi=-Infinity;
   const poly=[];
   for(let j=0;j<n;j++){const x=p[2*j],y=p[2*j+1],h=H(x,y);lo=min(lo,h);hi=max(hi,h);poly.push(new T.Vector2(x,y))}
   const h=max(2.7,height),top=max(hi+1.8,(lo+hi)*.5+h),base=lo-.26;
   const seed=abs(floor(p[0]*97+p[1]*41)),f=max(1,Math.round(h/(k===2?3.74:3.12))),pitch=k===2?2.1:k===3?5.9:2.94;
   const c=paint[seed%paint.length],rc=roof[k===2||h>18?4:seed%roof.length],type=(k===2||h>18?4:1)+(seed%121)*.007;
   const start=pos.length/3;
   for(const pt of poly)v(pt.x,top,pt.y,rc);
   for(const [a,b,d] of T.ShapeUtils.triangulateShape(poly,[]))index.push(start+a,start+b,start+d);
   for(let j=0;j<n;j++){
    const a=poly[j],b=poly[(j+1)%n],idx=pos.length/3,span=a.distanceTo(b),m=max(1,Math.round(span/pitch)),t=span<1.54?0:type;
    v(a.x,base,a.y,c,0,0,t);v(b.x,base,b.y,c,m,0,t);v(b.x,top,b.y,c,m,f,t);v(a.x,top,a.y,c,0,f,t);
    index.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
   }
   sizes.push(area);ends.push(index.length)
  }
  const g=new T.BufferGeometry();
  for(let [name,a] of [['position',pos],['bay',uv],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(a,3));
  g.setIndex(index);g.computeVertexNormals();
  const mesh=new T.Mesh(g,walls);mesh.userData.drawBins={sizes,ends};mesh.receiveShadow=true;
  return mesh
 }
 function* meshFor(p,data){
  const x=p.i*size,y=p.j*size,d=8,n=size/d,pos=[],uv=[],indices=[];
  const shift=gap(p.x,p.y)<810;
  for(let j=0;j<=n;j++){
   if(j%14===13)yield;
   for(let i=0;i<=n;i++){
    const a=x+i*d,b=y+j*d,k=j*(n+1)+i;
    const dist=gap(a,b);
    pos.push(a,H(a,b)-(dist<1?.12:0),-b);uv.push(i/n,j/n);
    if(i===n||j===n)continue;
    if(shift&&dist<1&&within(a+d,b)&&within(a,b+d)&&within(a+d,b+d)&&within(a,b))continue;
    indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const map=document.createElement('canvas');map.width=map.height=768;
  const ctx=map.getContext('2d',{alpha:false}),s=map.width/size;
  ctx.setTransform(s,0,0,-s,-x*s,(y+size)*s);ctx.lineCap=ctx.lineJoin='round';
  ctx.fillStyle='#b7b4a7';ctx.fillRect(x,y,size,size);
  if(R.green){
   for(let i=0;i<size;i+=16)for(let j=0;j<size;j+=16){
    if(R.green(x+i+8,y+j+8)){ctx.fillStyle='#71835d';ctx.fillRect(x+i,y+j,16,16)}
   }
  }
  function path(a,c,w=0){
   if(a.length<4)return;
   ctx.beginPath();ctx.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);
   if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
  }
  for(const ring of data.water)path(ring,'#527a81');
  yield;
  const roads=[],rails=[];
  for(let i=p.i-1;i<=p.i+1;i++)for(let j=p.j-1;j<=p.j+1;j++){
   const lines=(i===p.i&&j===p.j)?data:R.lines(i,j);
   for(const r of lines.roads){
    const a=r[1];
    if(lines===data||a[0]>=x-22&&a[0]<=x+size+22&&a[1]>=y-22&&a[1]<=y+size+22||a.at(-2)>=x-22&&a.at(-2)<=x+size+22&&a.at(-1)>=y-22&&a.at(-1)<=y+size+22)roads.push(r)
   }
   rails.push(...lines.rails)
  }
  for(const [w,a,k] of roads)path(a,k===0?'#cfc7b7':'#cbc7bc',w+(k===2?3.6:.82));
  for(const a of rails){path(a,'#685f53',3.4);path(a,'#aa9f88',1.55)}
  for(let layer=0;layer<2;layer++){
   for(const [w,a,k] of roads)if(k&&layer===0)path(a,'#51545a',w);
   if(layer===1)for(const [w,a,k,one,,bridge] of roads){
    if(!k||(!bridge&&w<6.8))continue;
    if(bridge){path(a,'#979995',w+1.1);path(a,'#55575c',w)}
    if(w>=7.2){ctx.setLineDash([4.5,5.2]);path(a,one?'#e4e4dc':'#f6eece',.27);ctx.setLineDash([])}
   }
  }
  for(const [,a] of data.buildings)path(a,'rgba(35,32,31,.22)',1.85);
  yield;
  const m=yield* footprints(data.buildings);
  const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const ground=new T.Mesh(g,new T.MeshLambertMaterial({map:tex}));ground.receiveShadow=true;
  ground.material.onBeforeCompile=verge.install;
  groundDetail.region(ground);
  ground.material.customProgramCacheKey=()=>'district03';
  const group=new T.Group();group.name='広域 '+p.id;group.add(ground,m);
  scene.add(group);return group
 }
 let buildings=true,light=false;
 const stream=UrbanStream.create({places,size,retain:255,pace:2.7,maxBuild:2,near:460,
  read:p=>R.load(p.i,p.j),build:meshFor,
  show(group,s){
   const [ground,m]=group.children;
   m.visible=buildings;m.castShadow=s.shade;
   if(m.visible)UrbanStream.trim(m,s.edge*(s.near?1:light?8:4));
   ground.receiveShadow=!light
  },
  drop(group){
   const [g,b]=group.children;
   g.material.map.dispose();g.material.dispose();g.geometry.dispose();b.geometry.dispose();group.removeFromParent()
  }
 });
 let drew=0;
 function update(v){
  verge.update(v);
  buildings=v.enabled;night.value=v.night?1:0;light=!v.full;
  const radius=v.mode===0?min(v.full?1970:1450,max(1120,v.range*1.06+550)):v.full?1250:980;
  const pending=stream.update({...v,enabled:true,radius});
  if(!pending.length&&stream.n.built!==drew){drew=stream.n.built;renderer.shadowMap.needsUpdate=true}
  return pending
 }
 return {places,within,valid,level,gap,update,stats:()=>stream.stats()}
};
