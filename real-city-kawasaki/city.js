'use strict';
function createCity(bundle, demo, startTime, buildings, network) {
 const T=THREE, $=id=>document.getElementById(id), C=bundle.core,{osm,dem,views,stats,route}=C, L=1024;
 const integrity=Integrity.prepare(bundle,buildings), w=r=>integrity.width(r);
 const land=Landscape.prepare(osm,dem,w,Geo),{H,n,ny,heights,step}=land;
 const real=!demo&&integrity.stats.active,custom=new Set(real?[...Stations.ids,3228].map(i=>buildings[i]):[]);
 const {sin,cos,min,max,hypot,PI}=Math, clamp=(a,l,h)=>max(l,min(h,a)), V=T.Vector3;
 const W=(n-1)*step,cols=bundle.cols||4,edge=at=>{
  let p=osm.meta?.rightEdge;if(!p)return L;
  for(let j=1;j<p.length;j++)if(at<=p[j][1]){
   const [a,b]=p[j-1],[c,d]=p[j];return a+(c-a)*clamp((at-b)/(d-b),0,1)
  }
  return L
 };
 const scene=new T.Scene, cam=new T.PerspectiveCamera(48,1,.25,6500);
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 const surface=renderer.domElement;
 $('map').replaceChildren(surface);
 renderer.outputColorSpace=T.SRGBColorSpace;
 const hemi=new T.HemisphereLight(0xe7f0ff,0xe3cdc0,1.44), sun=new T.DirectionalLight(0xfff1dc,2.62);
 sun.position.set(-1540,1820,-770);scene.add(hemi,sun);
 scene.fog=new T.FogExp2(0xd9efff,.00020);scene.background=new T.Color(0xd1e3e9);
 const sky=UrbanSky(T,scene,renderer,sun,hemi);
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 function resize(){renderer.setPixelRatio(min(devicePixelRatio,$('enhance').checked?1.45:1));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
 resize();addEventListener('resize',resize);
 // Re-use one draped texture for the ground, water and streets. The minimap samples the same raster.
 const atlas=document.createElement('canvas'), dim=atlas.height=min(4096,Math.floor(renderer.capabilities.maxTextureSize*2048/W/2)*2);
 atlas.width=dim*W/2048;
 const baseCtx=atlas.getContext('2d',{alpha:false});
 let ctx=baseCtx;
 const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
 const pos=[],uv=[],faces=[];
 for(let j=0;j<ny;j++)for(let i=0;i<n;i++){
  let k=j*n+i;pos.push(i*step-L,real?window.NoboritoPassage.bed(i*step-L,j*step-L,heights[k]):heights[k],L-j*step);uv.push(i/(n-1),j/(ny-1));
  if(i<n-1&&j<ny-1&&i*step-L<edge((j+.5)*step-L))faces.push(k,k+1,k+n,k+1,k+n+1,k+n)
 }
 let terrain=new T.BufferGeometry;terrain.setAttribute('position',new T.Float32BufferAttribute(pos,3));terrain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));terrain.setIndex(faces);terrain.computeVertexNormals();
 const ground=new T.Mesh(terrain,new T.MeshLambertMaterial({map:texture}));scene.add(ground);ground.receiveShadow=true;
 // A small, high-density road texture around the camera avoids an 8K city-wide atlas.
 const detail=document.createElement('canvas'),focus=new T.Vector2(9999,9999);
 detail.width=detail.height=min(dim,1536);
 const detailTex=new T.CanvasTexture(detail);
 detailTex.generateMipmaps=true;detailTex.minFilter=T.LinearMipmapLinearFilter;
 detailTex.colorSpace=T.SRGBColorSpace;detailTex.anisotropy=texture.anisotropy;
 const detailCtx=detail.getContext('2d',{alpha:false});
 const useLocal={value:0},lampLevel={value:0};
 ground.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{lampMap:{value:lampTexture},lampLevel,focusXY:{value:focus},localMap:{value:detailTex},useLocal});
  shader.fragmentShader='uniform sampler2D lampMap;uniform float lampLevel;uniform sampler2D localMap;uniform vec2 focusXY;uniform float useLocal;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec4 street=texture2D(map,vMapUv);
    if(useLocal>0.){
     vec2 delta=(vMapUv*vec2(${W}.,2048.)-1024.-focusXY)/144.;
     float blend=1.-smoothstep(.36,.49,max(abs(delta.x),abs(delta.y)));
     street=mix(street,texture2D(localMap,delta+.5),blend);
    }
    diffuseColor*=street;
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(lampLevel>.0)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.49)*texture2D(lampMap,vMapUv).r*lampLevel;
  `)
 };
 function path(p,color,width=0,dash=[]){
  ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
  if(!width){ctx.fillStyle=color;ctx.fill();return}
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.stroke()
 }
 const paving=real?Pavement.create(RoadAtlas,w):null;
 const streets=Streets.setup({scene,osm,land,w,bundle});
 const lampTexture=streets.illumination();
 const rail=real?Railway.create({T,scene,osm,H,w,buildings}):null;
 const railDetail=rail&&Rail03.attach(T,rail,undefined,renderer);
 const stores=real?Storefronts.create({T,scene,osm,H,w,buildings,land}):null;
 const plaza=real?PlazaRoad.create({T,scene,osm,H,w,buildings}):null;
 const plazaShops=real?PlazaShops.create({T,scene,osm,H,w,buildings,land}):null;
 const garden=real?PlazaGarden.create({T,scene,road:plaza,H}):null;
 const passage=real?window.NoboritoPassage:null;
 const station=real?Stations.create({T,scene,osm,H,w,rail,buildings}):null;
 const platforms=station&&window.NambuRail&&PlatformDirect03({T,rail,station,H});
 const equipment=station&&window.StationSystems03?.({T,scene,rail,station,passage});
 // Precompute 2D extents once. The close-up canvas is only 144 m across.
 const bounds=new WeakMap;
 function envelope(p){
  if(!bounds.has(p)){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(let i=0;i<p.length;i+=2){l=min(l,p[i]);r=max(r,p[i]);b=min(b,p[i+1]);t=max(t,p[i+1])}
   bounds.set(p,[l,r,b,t])
  }
  return bounds.get(p)
 }
 function local(p){
  const [l,r,b,t]=envelope(p);
  return l<=focus.x+96&&r>=focus.x-96&&b<=focus.y+96&&t>=focus.y-96
 }
 const navigation=document.createElement('canvas');navigation.width=360*W/2048;navigation.height=360;
 const navctx=navigation.getContext('2d');navctx.imageSmoothingQuality='high';
 // Store rows in the original paint order. A query covers the entire 144 m
 // canvas plus its 24 m fringe, even when a building straddles a tile edge.
 const paintBins=new Map(),bucket=v=>Math.floor(v/128);
 for(const chunk of bundle.chunks)for(const row of chunk){
  if(custom.has(row))continue;
  const [l,r,b,t]=envelope(row[1]);
  for(let i=bucket(l-96);i<=bucket(r+96);i++)for(let j=bucket(b-96);j<=bucket(t+96);j++){
   const k=i+','+j;
   if(!paintBins.has(k))paintBins.set(k,[]);
   paintBins.get(k).push(row)
  }
 }
 function paint(near=false){
  const d=near?detail.width/144:dim/2048,plus=$('enhance').checked;
  const roads=near?osm.roads.filter(r=>local(r.p)):osm.roads;
  ctx=near?detailCtx:baseCtx;
  if(near)ctx.setTransform(d,0,0,-d,detail.width/2-focus.x*d,detail.height/2+focus.y*d);
  else ctx.setTransform(d,0,0,-d,dim/2,dim/2);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.fillStyle='#d0d5cd';ctx.fillRect(-L,-L,W,2048);
  if($('relief').checked)for(let j=0;j<256;j++)for(let i=0;i<dem.n-1;i++){
    let v=(dem.heights[j*dem.n+i]-stats.zmin)/max(1,stats.zmax-stats.zmin);
    ctx.fillStyle='hsl('+(163-v*132)+',36%,70%)';ctx.fillRect(i*8-L,j*8-L,8,8)
  }
  for(let type of ['green','water'])for(let a of osm.areas)if(a.kind===type&&(!near||local(a.p))){
   ctx.beginPath();
   for(const p of [a.p,...(a.holes||[])]){
    ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath()
   }
   ctx.fillStyle=type==='green'?'#8ab97a':'#43afc4';ctx.fill('evenodd')
  }
  for(let a of osm.waterlines)if(!a.tunnel&&(!near||local(a.p)))path(a.p,'#43afc4',a.width||(a.kind==='river'?8:2.5));

  if($('rails').checked)for(let r of osm.rails)if(!r.tunnel&&!r.bridge&&(!near||local(r.p)))path(r.p,'#665f58',3.35);
  if($('roads').checked)(paving||streets.stripe)(ctx,path,roads,near,focus,local);
  if($('grid').checked)for(let k=-L;k<=W-L;k+=512){path([k,-L,k,L],'#d35a3c',2,[8,5]);path([-L,k,W-L,k],'#d35a3c',2,[8,5])}
  if($('buildings').checked){
   ctx.setLineDash([]);ctx.beginPath();
   const chunks=near?[paintBins.get(bucket(focus.x)+','+bucket(focus.y))||[]]:bundle.chunks;
   for(const chunk of chunks)for(const row of chunk){
    if(custom.has(row))continue;const p=row[1];
    if(near&&!local(p))continue;
    ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath()
   }
   ctx.strokeStyle='rgba(20,46,69,.10)';ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle='rgba(17,44,70,.14)';ctx.lineWidth=1.3;ctx.stroke()
  }
  if(near)detailTex.needsUpdate=true;
  else {texture.needsUpdate=true;focus.set(9999,9999);navctx.fillStyle='#cadce1';navctx.fillRect(0,0,navigation.width,360);navctx.save();
   navctx.beginPath();navctx.moveTo(0,360);
   for(const [x,y] of osm.meta?.rightEdge||[[1024,-1024],[1024,1024]])navctx.lineTo((L+x)*180/L,(L-y)*180/L);
   navctx.lineTo(0,0);navctx.closePath();navctx.clip();navctx.drawImage(atlas,0,0,navigation.width,360);
   if(real)for(const p of osm.points.filter(q=>q.kind==='station'&&q.ref!=='OH18')){
    navctx.fillStyle='#086758';navctx.strokeStyle='white';navctx.lineWidth=3;
    navctx.beginPath();navctx.arc((L+p.x)*180/L,(L-p.y)*180/L,8,0,PI*2);navctx.fill();navctx.stroke()
   }
   navctx.restore()}
  ctx=baseCtx;
 }
 paint();
 let forest=$('enhance').checked?Scenery.forest(ctx,dim,H,scene,edge):null;
 const built=new Map, times=[], {material:wallMat,uniforms}=Scenery.buildings();
 const groundDetail=UrbanSurface.install(T,ground,scene);
 const blocks=real?window.UrbanBlocks?.create({T,scene,land,wallMat,uniforms,custom,buildings}):null;
 const lifeContext={T,scene,osm,H,w,rail,streets,land,plaza,bundle,buildings};
 const traffic=real?window.UrbanTraffic.create(lifeContext):null;
 const people=real?window.UrbanPeople.create(lifeContext):null;
 function* construct(id){
  const extras=Streets.batch();
  const {g,items,cpuMs}=yield* Architecture.compose(bundle.chunks[id],land,custom,extras,{osm,w,blocks});
  let mesh=new T.Mesh(g,wallMat);mesh.userData.extras=extras.finish(mesh,false);mesh.userData.items=items;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);built.set(id,mesh);times.push(cpuMs);return mesh
 }
 const core03=UrbanStream.core({bundle,cols,built,construct,scene,renderer});
 const district=real?District03({T,scene,R:Region03,land,edge,renderer,groundDetail}):null;
 const surface03=(x,y)=>district?.level(x,y)??H(x,y);
 const zone03=district&&{T,R:Region03,scene,level:surface03,within:district.within};
 const panels=zone03&&Shops03(zone03),track03=zone03&&Track03(zone03);
 let prepareDrive=false;
 const outside=()=>district&&!district.within(x,y);
 let lastX=0,lastY=0,tripLabel='',speedKmh=0;
 // Keep per-feature index ranges even though the buildings share a GPU mesh.
 let outline=null;
 function dismiss(){
  if(outline){scene.remove(outline);outline.geometry.dispose();outline.material.dispose();outline=null}
  $('inspection').hidden=true
 }
 $('dismiss').onclick=dismiss;
 function inspect(e){
  if(mode!==0||!C.plateau||bench)return;
  const ray=new T.Raycaster;
  ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam);
  const hit=ray.intersectObjects([...built.values()],false)[0];dismiss();if(!hit)return;
  const item=hit.object.userData.items.find(a=>a.end>hit.faceIndex*3);if(!item)return;
  const {p,roof,h,use,lo,hi}=item,points=[];
  for(let i=0;i<p.length;i+=2)points.push(new V(p[i],roof+.2,-p[i+1]));
  outline=new T.LineLoop(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xff470b,depthTest:false}));
  outline.renderOrder=20;scene.add(outline);
  const known=use&&String(use)!=='461';
  $('usage').textContent=(known?(C.plateau.usageCodes?.[use]||'用途 '+use):'用途不明')+'　'+(h?h.toFixed(1)+' m':'高さ不明');
  $('facts').textContent='地盤高 '+lo.toFixed(1)+' – '+hi.toFixed(1)+' m';
  $('inspection').hidden=false;
 }
 // Match the surface of the mapped short canal span on the eastern drive.
 const canal=land.spans.find(s=>s.r.id==='w46251369');
 function driveH(x,y){
  if(!canal)return H(x,y);
  let closest=1,top=H(x,y);
  for(let i=1;i<canal.pts.length;i++){
   let a=canal.pts[i-1],b=canal.pts[i],u=b.x-a.x,v=b.y-a.y;
   let t=clamp(((x-a.x)*u+(y-a.y)*v)/(u*u+v*v||1),0,1),d=hypot(x-a.x-u*t,y-a.y-v*t);
   if(d<closest){closest=d;top=a.z+t*(b.z-a.z)}
  }
  return top
 }
 const eastPaths=real&&osm.tours?{...osm.tours}:{},eastGuides={};
 if(plaza){eastPaths.R=plaza.route.flatMap(p=>p.slice(0,2));eastPaths.T=plaza.busRoute.flatMap(p=>p.slice(0,2))}
 for(let [id,p] of Object.entries(eastPaths)){
  const g=Scenery.routeMesh(p,id==='T'||id==='R'?PlazaRoad.grade:driveH);eastGuides[id]=g;g.visible=false;scene.add(g)
 }
 const marker=Scenery.van(),originalGuide=Scenery.routeMesh(route.p,H),second=rail?.crossingRoute,secondGuide=second?Scenery.routeMesh(second.p,H):null;
 let guide=originalGuide; if(secondGuide){scene.add(secondGuide);secondGuide.visible=false}
 marker.traverse(m=>m.castShadow=false);
 scene.add(marker,guide);
 let x=0,y=0,yaw=-.32,angle=.9,range=1750,pitch=.04,mode=0,dist=0,paused=false,night=false,last=performance.now(),first=null,ready=null;
 let road=route.p,steps=[0],cross=false,choice='',eye=null;
 let eastTrip='';
 // 0.2.3. All viewpoints use the same east/north and absolute elevations as the map.
 const cars=real?PlazaVehicles.create({T,scene,plaza}):null;
 const walkPoints=passage?.walk||[],walkDist=[0];
 for(let i=1;i<walkPoints.length;i++)walkDist.push(walkDist[i-1]+hypot(walkPoints[i][0]-walkPoints[i-1][0],walkPoints[i][1]-walkPoints[i-1][1]));
 let walking=false,walkPos=0,walkPause=false,walkClock=0,nob=-1;
 const atWalk=s=>{
  let i=1;while(i<walkPoints.length-1&&s>walkDist[i])i++;
  const f=clamp((s-walkDist[i-1])/max(.0001,walkDist[i]-walkDist[i-1]),0,1);
  return walkPoints[i].map((v,j)=>v*f+walkPoints[i-1][j]*(1-f))
 };
 const nobViews=plaza?[
  {name:'登戸駅前広場',short:'広場全景',camera:[145,445,-.293,-.946,87.1]},
  {name:'一般車の乗降場',short:'車で進入',trip:'R'},
  {name:'デッキからの眺め',short:'デッキ',camera:[95.55,494.85,1.888,-.129,29.21]},
  ...passage.views.map((v,i)=>({...v,short:['② 踏切側','③から出る','夜の日高屋'][i]})),
  {name:'高架下を歩く',short:'通り抜け',walk:true},
  {name:'バス・タクシー専用部',short:'専用車路',trip:'T'},...passage.extraViews
 ]:[];
 const touring=()=>eastTrip==='R'||eastTrip==='T';
 const roadSurface=(a,b)=>PlazaRoad.grade(a,b);
 function alignWalk(s,snap){
  const a=atWalk(max(0,s-.52)),b=atWalk(min(s+1.76,walkDist.at(-1)));
  [x,y,eye]=atWalk(s);
  let d=Math.atan2(b[0]-a[0],b[1]-a[1]);
  // A short glance toward the restaurant, both tunnel doors and the rotary side.
  // Blend the view only, keeping the pedestrian waypoints unchanged.
  for(const [i,j,end,k,door] of [[10,13,15,15,'hidakaya'],[29,32,32,34,'yoshinoya'],[34,35,35,38,'starbucks'],[40,43,47,50,'starbucksPlaza']]){
   if(s<walkDist[i]||s>walkDist[k])continue;
   const r=s<walkDist[j]?(s-walkDist[i])/(walkDist[j]-walkDist[i]):s<=walkDist[end]?1:(walkDist[k]-s)/(walkDist[k]-walkDist[end]);
   const [e,n]=passage.from(...passage.doors[door]),t=Math.atan2(e-x,n-y)-d;
   d+=Math.atan2(sin(t),cos(t))*r*r*(3-2*r)
  }
  yaw=snap?d:yaw+Math.atan2(sin(d-yaw),cos(d-yaw))*.106;
  pitch=snap?.048:pitch*.974+.026*(.022+Math.atan2(b[2]-a[2],hypot(b[0]-a[0],b[1]-a[1]))*.77)
 }
 function nobEnd(){
  if(nob<0)return;
  if(mode!==2){cam.fov=48;cam.updateProjectionMatrix()}
  $('nobBar').hidden=true;document.body.classList.remove('nob-tour','nob-photo');
  $('hint').textContent=hints[mode];walking=walkPause=false;nob=-1
 }
 function nobHint(){
  if(walking)$('hint').textContent=(walkPause?'スペースで再開':'スペースで一時停止')+'　・　WASD で自由に歩く';
  else $('hint').textContent='N  次の地点　・　P  表示切替　・　Esc  終了'
 }
 function goNob(i){
  if(!plaza||!nobViews[i]||bench||$('panel').open)return;
  const hidden=document.body.classList.contains('nob-photo');
  clearTour();const v=nobViews[i];setRoad(false,v.trip||'');
  $('buildings').checked=$('rails').checked=$('roads').checked=true;quality();
  if(!!v.night!==night)$('day').click();
  if(v.trip){
   change(2);cab(true);follow=12;[x,y]=sample(0);const p=sample(1.8);yaw=Math.atan2(p[0]-x,p[1]-y)
  }else{
   change(1,false);
   if(v.walk){walking=true;walkPos=0;walkPause=false;walkClock=0;alignWalk(0,true)}
   else [x,y,yaw,pitch,eye]=v.camera
  }
  if(!v.trip){cam.fov=v.fov??(i===2?64:i===0?57:i===3?56:i>=4?66:50);cam.updateProjectionMatrix()}
  nob=i;closeLayers();document.body.classList.add('nob-tour');document.body.classList.toggle('nob-photo',hidden);
  $('location').value='free';free.textContent=v.name;$('nobBar').hidden=false;
  for(const [k,btn] of [...$('nobPlaces').children].entries()){
   btn.setAttribute('aria-pressed',String(k===i));if(k===i)btn.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  nobHint();document.activeElement?.blur()
 }
 for(const [i,v] of nobViews.entries()){
  const btn=document.createElement('button');btn.textContent=v.short;btn.title=v.name;btn.onclick=()=>goNob(i);$('nobPlaces').append(btn)
 }
 $('nobTour').onclick=()=>goNob(0);$('nobClose').onclick=nobEnd;
 addEventListener('keydown',e=>{
  if(bench||e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('panel').open||e.target.tagName==='SELECT')return;
  if(e.code==='KeyN')goNob(nob<0?(e.shiftKey?nobViews.length-1:0):(nob+(e.shiftKey?-1:1)+nobViews.length)%nobViews.length);
  else if(e.code==='KeyM')goNob(6);
  else if(nob>=0){
   if(e.code==='Escape'){nobEnd();if(mode===2)paused=true}
   if(e.code==='KeyP')document.body.classList.toggle('nob-photo');
   if(e.code==='Space'&&walking){e.preventDefault();walkPause=!walkPause;nobHint()}
  }
 });
 function surfaceAt(x,y){
  if(eastTrip==='W')return surface03(x,y);
  if(touring())return roadSurface(x,y);
  return eastTrip?driveH(x,y):H(x,y)
 }
 function nobSpeed(){
  const a=sample(dist-2.4),b=sample(dist+.8),c=sample(dist+4.8);
  const d=Math.atan2(b[0]-a[0],b[1]-a[1])-Math.atan2(c[0]-b[0],c[1]-b[1]);
  const k=Math.abs(Math.atan2(sin(d),cos(d)));
  return min(4.42,2.05+2.33*Math.exp(-k*4),.58+Math.sqrt(max(0,steps.at(-1)-dist)*2.7),1.18+Math.sqrt(dist*2.15))
 }

 function setRoad(useCross=false,next=''){
  prepareDrive=next==='W';
  eastTrip=eastPaths[next]?next:'';
  cross=!!(useCross&&second);guide.visible=false;guide=eastTrip?eastGuides[eastTrip]:cross?secondGuide:originalGuide;
  road=eastTrip?eastPaths[eastTrip]:cross?second.p:route.p;steps=[0];dist=0;
 for(let i=2;i<road.length;i+=2)steps.push(steps.at(-1)+hypot(road[i]-road[i-2],road[i+1]-road[i-1]));
  $('progress').max=steps.at(-1);
 }
 setRoad();
 function sample(s){
  let i=1;while(i<steps.length-1&&steps[i]<s)i++;
  let t=clamp((s-steps[i-1])/(steps[i]-steps[i-1]||1),0,1);
  return [road[2*i-2]*(1-t)+road[2*i]*t,road[2*i-1]*(1-t)+road[2*i+1]*t]
 }
 const slider=$('progress');
 slider.max=steps.at(-1);
 slider.oninput=()=>{paused=true;dist=cross&&dist<second.distance?min(+slider.value,rail.driveLimit(dist)):+slider.value;slider.value=dist};
 $('pause').onclick=()=>paused=!paused;
 let driver=false;
 function cab(value){
  driver=value;$('cab').textContent=value?'追従に戻る':'運転席';
  $('cab').setAttribute('aria-pressed',String(driver));
  cam.fov=value?59:48;cam.updateProjectionMatrix()
 }
 $('cab').onclick=()=>{cab(!driver);$('cab').blur()};
 const hints=['ドラッグで移動　・　右ドラッグで回転　・　ホイールでズーム','WASD で移動　・　ドラッグで見回す','道路上の自動移動　・　スペースで停止'];
 function change(m,snap=true){nobEnd();
  if(driver&&m!==2)cab(false);
  dismiss();mode=m;document.body.classList.remove('plate-focus','plate-photo');
  if(m===1&&snap){
   let q=outside()?wide.near(x,y):Geo.nearest(osm.roads,x,y,Geo.drivable),v=views[+$('location').value];
   if(Number.isFinite(q.d)){
    x=q.x;y=q.y;yaw=q.angle;
    if(v&&hypot(v.x-x,v.y-y)<1&&v.id!=null){
     yaw=v.angle;
     if(v.name==='登戸駅')yaw+=PI;
    }
   }
   pitch=(v?.grade&&hypot(v.x-x,v.y-y)<2)?Math.atan(v.grade):.038
  }
  $('hint').hidden=m===2;$('drive').hidden=m!==2;
  if(m===2){paused=false;if(snap)dist=0;freeView()}
  else if($('location').value==='free')freeView()
  $('hint').textContent=hints[m];document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',+b.dataset.mode===mode));
 }
 function goto(v){
  dismiss();
  if(v.board){
   $('buildings').checked=$('rails').checked=true;quality();
   $('plateCount').textContent=v.board+' / '+station.views.length;closeLayers()
  }
  if(v.nob!=null){goNob(v.nob);return}if(v.scenic){scenic(v.scenic);return}
  if(v.camera){if(v.cue)rail.cue(v.cue);if(v.name.startsWith('小田急線'))rail.cue('odakyu');const still=document.body.classList.contains('plate-photo');change(1,false);[x,y,yaw,pitch,eye=null]=v.camera;if(v.board){document.body.classList.add('plate-focus');document.body.classList.toggle('plate-photo',still);toggleTour(true);$('hint').textContent='L  次へ　・　Shift + L  前へ　・　P  表示切替　・　Esc  戻る'}return}
  x=v.x;y=v.y;yaw=v.angle||0;range=v.range;angle=.91;
  if(v===views[0]){x=218;y=179;range=1170;angle=.87;yaw=-.13}
  if(v.name==='登戸駅'){range=433;angle=.77}
  if(v.name==='向ヶ丘遊園駅'){range=435;angle=.73}
  if(v.overhead)change(0);else if(mode===2)change(0);else if(mode===1)change(1)
 }
 views[0].name=demo?'テスト区画':'登戸・遊園・宿河原';
 for(let [name,camera] of Object.entries({'小田急線・電車':[117,657,-2.99,-.06,38],'小田急登戸・デッキ':[101,505,-1.54,.025,29],'向ヶ丘遊園・南口':[-351,82,-.422,.17],'登戸野川線':[32.45,423.29,.71,.045],'多摩水道橋':[-86,924,.86,-.036,'bridge'],'区画整理道路':[-182.32,366.07,.984,.045],'船島踏切・地上':[419.5,262.9,1.04,.035]}))if(real)views.push({name,camera});
 if(real&&eastPaths.J)views.push({name:'宿河原駅',scenic:'I'},{name:'宿河原・駅前を走行',scenic:'K'},{name:'宿河原・ホーム全景',camera:[963,-192,.39,-.62,115]},{name:'宿河原・列車停車',camera:[984.31,-50.62,2.345,-.016,21.9],cue:'shuku'},{name:'宿河原・東側の街',x:1350,y:-180,range:805,angle:.18,overhead:true},{name:'登戸 → 宿河原',scenic:'J'});
 if(plaza)views.push(...nobViews.map((v,nob)=>({name:v.name,nob})));
 if(station?.views)views.push(...station.views);
 if(stores)views.push({name:'登戸・交差点',camera:[104,465,-.943,.032]},...stores.views);
 views.push({x:W/2-L,y:0,name:'街全体',range:W>2048?2770:2430,angle:0,overhead:true});
 for(let [i,v] of views.entries())$('location').add(new Option(v.name,i));
 const free=new Option('自由移動','free');free.disabled=true;free.hidden=true;$('location').add(free);
 function freeView(){if(document.body.classList.contains('plate-focus'))leavePlate();
  $('location').value='free';free.textContent=mode===2?(eastTrip==='W'?tripLabel:eastTrip==='K'?'宿河原駅前商店会':eastTrip==='J'?'登戸 → 宿河原':cross?'船島踏切':'駅間ルート'):'自由移動'
 }
 function leavePlate(){
  document.body.classList.remove('plate-focus','plate-photo');$('hint').textContent=hints[mode]
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||$('panel').open||!document.body.classList.contains('plate-focus'))return;
  if(e.code==='Escape')leavePlate();
  if(e.code==='KeyP'){document.activeElement?.blur();document.body.classList.toggle('plate-photo')}
 });
 function nextPlate(reverse=false){
  if(bench||!station?.views||$('panel').open)return;
  const k=views[+$('location').value]?.board||0,n=station.views.length,v=station.views[reverse?(k?k+n-2:n-1)%n:k%n];
  clearTour();setRoad();$('location').value=String(views.indexOf(v));goto(v);
  $('plateTour').blur()
 }
 $('plateTour').onclick=e=>nextPlate(e.shiftKey);
 $('visit').onclick=()=>{
  if(!stores)return;
  clearTour();setRoad();const i=views.indexOf(stores.views[0]),k=+$('location').value;
  const j=k>=i&&k<i+stores.views.length-1?k+1:i;
  $('location').value=String(j);goto(views[j]);$('visit').blur()
 };
 $('visit').hidden=!stores;
 $('location').onchange=e=>{clearTour();setRoad();goto(views[+e.target.value]);e.target.blur()};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(outside()&&+b.dataset.mode===2)return wide.go(wide.closest(x,y).name,2);
  const carry=+b.dataset.mode===2&&eastTrip;clearTour();setRoad(false,carry||'');change(+b.dataset.mode)});
 goto(views[0]);change(0);
 const down=new Set;
 addEventListener('keydown',e=>{if(bench||$('panel').open||e.target.tagName==='SELECT')return;
  if(e.target.type==='range'&&e.target.id==='volume'&&e.code!=='Space')return;
  if(e.code==='KeyV'&&mode===2&&!e.repeat)cab(!driver);
  if(e.code==='Space'&&mode===2){e.preventDefault();if(!e.repeat)paused=!paused}
  down.add(e.code)
 });
 addEventListener('keyup',e=>down.delete(e.code));addEventListener('blur',()=>down.clear());
 function shift(right,forward){x+=cos(yaw)*right+sin(yaw)*forward;y+=-sin(yaw)*right+cos(yaw)*forward}
 let drag=null,origin=null;
 $('reset').onclick=()=>{clearTour();setRoad();$('location').value='0';change(0);goto(views[0])};
 addEventListener('keydown',e=>{if(e.key==='Escape'){dismiss();$('layerPanel').hidden=true;$('layers').classList.remove('active')}});
 function closeLayers(){$('layerPanel').hidden=true;$('layers').classList.remove('active')}
 surface.oncontextmenu=e=>e.preventDefault();
 surface.onpointerdown=e=>{closeLayers();surface.setPointerCapture(e.pointerId);origin=[e.clientX,e.clientY];drag=[e.clientX,e.clientY,e.button||e.shiftKey]};
 surface.onlostpointercapture=surface.onpointercancel=()=>drag=null;
 surface.onpointerup=e=>{if(drag&&!drag[2]&&hypot(e.clientX-origin[0],e.clientY-origin[1])<4)inspect(e);drag=null};
 surface.onpointermove=e=>{
  if(!drag||mode===2||bench)return;
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag[0]=e.clientX;drag[1]=e.clientY;
  if(dx||dy)freeView();
  if(mode===1||drag[2]){yaw+=dx*.006;if(mode===0)angle=clamp(angle+dy*.005,.14,1.55);else pitch=clamp(pitch-dy*.005,-1.15,1.32)}
  else shift(-dx*range/innerHeight,dy*range/innerHeight/sin(angle))
 };
 function zoom(t){if(mode===1){if(choice==='E'||typeof eye==='number')clearTour();shift(0,equipment?.slow()?clamp(-t*10,-.18,.18):-t*10)}else if(mode===2)follow=clamp(follow*Math.exp(t),15,170);else range=clamp(range*Math.exp(t),25,3400)}
 let follow=32;
 surface.onwheel=e=>{e.preventDefault();if(bench)return;zoom(clamp(e.deltaY*.0016,-.35,.35))};
 $('plus').onclick=()=>zoom(-.27);$('minus').onclick=()=>zoom(.27);$('north').onclick=()=>{if(mode===2)change(0);yaw=0};
 $('layers').onclick=()=>{dismiss();$('layers').classList.toggle('active');$('layerPanel').hidden=!$('layerPanel').hidden};
 let prevStyle='';
 function quality(){
  let full=$('enhance').checked;
  let oldStyle=prevStyle,style=['enhance','buildings','roads','rails','relief','grid'].map(id=>+$(id).checked).join('');
  if(style===prevStyle)return;
  if(!$('buildings').checked)dismiss();
  $('legend').hidden=!$('relief').checked;
  $('legendRange').textContent=stats.zmin.toFixed(1)+' m        '+stats.zmax.toFixed(1)+' m';
  const initial=prevStyle==='';prevStyle=style;if(!initial){resize();if(oldStyle.slice(1)!==style.slice(1))paint()}
  $('qualityLabel').textContent=full?'詳細':'軽量'
  if(!forest&&full)forest=Scenery.forest(ctx,dim,H,scene,edge);
  if(forest)forest.visible=full&&!$('relief').checked;
  uniforms.detailLevel.value=full?1:0;
  groundDetail.value=full&&!$('relief').checked&&!$('grid').checked?1:0;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.enabled=full;sun.castShadow=full;

  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(min(4096,dim),min(4096,dim));
 }
 quality();
 $('layerPanel').onchange=quality;
 const hours=['morning','day','evening','night'];
 function light(phase){
  if(!hours.includes(phase))return;
  sky.select(phase);night=phase==='night';
  uniforms.nightLight.value=night?1:phase==='evening'?.52:0;
  document.body.classList.toggle('night',night);
  $('day').querySelector('span').textContent=night?'昼景':'夜景';
  document.querySelectorAll('[data-sky]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sky===phase)))
 }
 $('day').onclick=()=>light(night?'day':'night');
 document.querySelectorAll('[data-sky]').forEach(b=>b.onclick=()=>light(b.dataset.sky));
 addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!$('panel').open)light(hours[(hours.indexOf(sky.current())+1)%4])});
 const mini=$('mini'),mc=mini.getContext('2d');
 mini.width=navigation.width;
 mini.onclick=e=>{if(outside())return wide.open();clearTour();setRoad();let b=mini.getBoundingClientRect();x=(e.clientX-b.left)/b.width*W-L;y=L-(e.clientY-b.top)/b.height*2048;change(0);freeView();range=470};
 const labels=Array.from({length:29},()=>{let el=document.createElement('div');$('tags').append(el);return el});
 const places=osm.points.filter(p=>['station','place','food'].includes(p.kind)&&(p.name||p.kind==='food')).map(p=>p.name?p:{...p,name:'飲食店（名称不明）'}).sort((a,b)=>['station','place','food'].indexOf(a.kind)-['station','place','food'].indexOf(b.kind));
 function updateUI(){
  if(rail&&choice){
   const s=rail.status();
   $('live').hidden=!['E','F','H'].includes(choice);
   $('live').classList.toggle('closed',choice==='F'&&s.closed);
   $('live').lastElementChild.textContent=choice==='F'?'船島踏切　'+s.state+(s.waiting?'　車両停止中':''):choice==='E'?'JR 南武線　'+(s.trains[0].station?s.trains[0].station+' 停車中':Math.round(s.trains[0].kmh)+' km/h'):'描画設定　'+$('qualityLabel').textContent+'　再選択で比較';
  }
  const away=outside();
  if(wide)$('region').textContent=away?wide.closest(x,y).name+' 周辺':'川崎市 多摩区';
  const occupied=[],seen=new Set;let idx=0;
  for(let p of (away?[]:places)){
   if(idx>=labels.length)break;
   if(p.kind==='food'?!$('food').checked:!$('stations').checked)continue;
   if(mode!==0&&p.kind!=='food')continue;
   if(p.kind==='station'&&seen.has(p.name)&&range>450)continue;
   if(p.kind==='place'&&mode!==0&&hypot(x-p.x,y-p.y)>300)continue;
   const v=new V(p.x,H(p.x,p.y)+(mode===1?5:19),-p.y).project(cam);
   if(v.z< -1||v.z>1||Math.abs(v.x)>.94||Math.abs(v.y)>.93)continue;
   let X=(v.x+1)*innerWidth*.5,Y=(1-v.y)*innerHeight*.5-10;
   const half=p.kind==='food'?min(p.name.length,16)*6.5+14:p.kind==='station'?90:50;
   if(X<240+half&&Y<545&&!$('scenes').hidden||Y<125||Y>innerHeight-90||X<half||X>innerWidth-half||(X<235+half&&(Y<206||Y>innerHeight-260))||
      (X>innerWidth-78-half&&Math.abs(Y-innerHeight/2)<130)||
      occupied.some(([a,b,w])=>Math.abs(a-X)<w+half&&Math.abs(b-Y)<58))continue;
   occupied.push([X,Y,half]);if(p.kind==='station')seen.add(p.name);
   let el=labels[idx++];el.hidden=false;
   if(el.dataset.point!==String(p.id||p.name)){
    el.dataset.point=p.id||p.name;el.className='tag '+p.kind;
    if(p.kind==='station'){
     el.innerHTML='<svg class="icon"><use href="#i-train"/></svg><b></b><em></em>';
     el.querySelector('b').textContent=p.name.replace(/駅$/,'')+'駅';
     el.querySelector('em').textContent=p.ref||'';el.title=p.operator||'';
     el.onclick=()=>{let i=views.findIndex(v=>v.name===p.name+'駅');if(i>=0){$('location').value=i;goto(views[i])}else{change(0);goto({x:p.x,y:p.y,range:320})}}
    }else{
     el.textContent=p.name.length>16?p.name.slice(0,15)+'…':p.name;el.title=p.name;el.onclick=null;
    }
   }
   el.style.left=X+'px';el.style.top=Y+'px'
  }
  while(idx<labels.length)labels[idx++].hidden=true;
  $('needle').style.transform='rotate('+(-yaw)+'rad)';
  $('coords').textContent='標高 '+surface03(x,y).toFixed(1)+' m　'+(away?district.stats().visible+' 区画':built.size+' / '+bundle.chunks.length)+'\n'+(demo?'TEST AREA':(35.616+y/110950).toFixed(5)+'  '+(139.5685+x/90596).toFixed(5));
  if(away)return wide.inset(mc,x,y,yaw,mode===2?road:null);
  mc.drawImage(navigation,0,0);
  mc.save();mc.translate(180,180);mc.scale(180/L,-180/L);
  if(mode===2){mc.strokeStyle='#f96a29';mc.lineWidth=32;mc.beginPath();for(let i=0;i<road.length;i+=2)mc.lineTo(road[i],road[i+1]);mc.stroke()}
  mc.restore();mc.save();mc.translate(180+x*180/L,180-y*180/L);mc.rotate(yaw);
  mc.beginPath();mc.moveTo(0,0);mc.arc(0,0,mode===0?min(175,range*.14):50,-2.25,-.89);mc.closePath();mc.fillStyle='#146cc65e';mc.fill();
  mc.beginPath();mc.moveTo(0,-14);mc.lineTo(10,11);mc.lineTo(0,6);mc.lineTo(-10,11);mc.closePath();mc.fillStyle='#f46129';mc.strokeStyle='white';mc.lineWidth=3;mc.fill();mc.stroke();mc.restore();
 }
 let lastUI=0,ft=0,fpsTime=performance.now(),fps=0,bench=null,results=[],largestGap=0;
 let streaming=false,streamFrames=[],startupGap=0,afterFirstGap=0;
 let frameStart=0,firstCallbackGap=0;
 const localPaintTimes=[];
 const gl=renderer.getContext(),device=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=device?gl.getParameter(device.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 const bytes=new Blob([JSON.stringify(bundle)]).size;
 function frame(t){
  const now=performance.now(),elapsed=t-last,dt=clamp(elapsed/1000,0,.09);last=t;
  const sinceStart=frameStart?now-frameStart:0;
  if(frameStart&&!firstCallbackGap)firstCallbackGap=sinceStart;
  frameStart=now;
  if(bench){
   if(document.hidden){cancelTest('タブが非表示のため計測を中止しました。')}
   else measure(t,elapsed);
  }
  if(mode!==2){
   const keymove=['KeyA','KeyD','KeyW','KeyS'].some(code=>down.has(code));
   if(walking&&keymove){walking=false;nobHint()}
   if(walking&&!walkPause){
    walkClock+=dt;walkPos=min(walkPos+dt*1.53,walkDist.at(-1));alignWalk(walkPos,false);
    if(walkPos>=walkDist.at(-1)){walking=false;nobHint()}
   }
   if(mode===1&&keymove&&typeof eye==='number')eye=null;
   let s=dt*(mode===1?(equipment?.slow()?2.33:passage?.eye(x,y)!=null?3.1:8):range*.46);
   if(down.has('KeyA')||down.has('KeyD')||down.has('KeyW')||down.has('KeyS')){if(choice==='E')clearTour();freeView()}
   shift((down.has('KeyD')-down.has('KeyA'))*s,(down.has('KeyW')-down.has('KeyS'))*s)
  }
  if(!district){y=clamp(y,-L,L);x=clamp(x,-L,edge(y))}
  else if(!district.valid(x,y)){x=lastX;y=lastY}
  lastX=x;lastY=y;speedKmh=0;
  marker.visible=mode===2&&!driver;guide.visible=mode===2&&!driver&&$('roads').checked;
  if(mode===2){
   if(!paused&&!prepareDrive){
    const prevDist=dist;
    dist=cross?min(dist+dt*9,rail.driveLimit(dist)):dist+dt*(touring()?nobSpeed():9);
    if(dt>0)speedKmh=(dist-prevDist)*3.6/dt;
    if(dist>=steps.at(-1)){dist=0;if(cross)rail.cue('crossing');if(touring()){const a=sample(0),b=sample(2);yaw=Math.atan2(b[0]-a[0],b[1]-a[1])}}
   }
   [x,y]=sample(dist);let a=sample(max(0,dist-(touring()?1.1:5))),b=sample(dist+(touring()?2.1:9));
   let dir=Math.atan2(b[0]-a[0],b[1]-a[1]);yaw+=Math.atan2(sin(dir-yaw),cos(dir-yaw))*min(1,dt*(touring()?8:5));
   // Rise onto the inset rubber panels and return to the shared grade.
   const ramp=cross&&$('rails').checked?clamp((second.half+1.47-Math.abs(dist-second.center))/1.47,0,1)*.177:0;
   const roadH=surfaceAt;
   marker.position.set(x,roadH(x,y)+.05+ramp,-y);
   a=sample(max(0,dist-1.5));b=sample(dist+1.5);
   marker.rotation.order='YXZ';marker.rotation.y=-Math.atan2(b[0]-a[0],b[1]-a[1]);
   marker.rotation.x=Math.atan2(roadH(...b)-roadH(...a),hypot(b[0]-a[0],b[1]-a[1]));
   guide.material.uniforms.passed.value=dist;
   if(t-lastUI>85){
    slider.value=dist;$('pause').textContent=paused?'▶':'Ⅱ';
    $('trip').textContent=(demo?'テスト':eastTrip==='R'?'一般車乗降場':eastTrip==='T'?'専用ロータリー':eastTrip==='J'?'登戸 → 宿河原':eastTrip==='W'?tripLabel:eastTrip==='K'?'宿河原駅前商店会':cross?'船島踏切':C.stations.map(s=>s.name).join(' → '))+'　'+Math.round(dist)+' / '+Math.round(steps.at(-1))+' m'
   }
  }
  let h=mode===2&&touring()?roadSurface(x,y):surface03(x,y);
  const floor=equipment?.step(dt,x,y,cam.position.y,mode===1&&eye===null&&!walking&&!bench,$('buildings').checked,muted?0:$('volume').value/100);
  if(floor){x=floor.x;y=floor.y}
  if(mode===1&&eye===null&&passage){
   const foot=floor?.eye??passage.eye(x,y,cam.position.y);
   if(foot!=null)h=foot-2.3
  }
  if(mode===1&&eye!==null){
   if(eye==='bridge'){
    let best=5;
    for(let sp of land.spans)if(sp.width>=4)for(let a of sp.pts){
     let d=hypot(x-a.x,y-a.y);if(d<best&&d<sp.width/2+.4){best=d;h=a.z}
    }
    if(best===5)eye=null
   }else h=eye-2.3
  }
  if(mode===1){
   cam.position.set(x,h+2.3,-y);cam.lookAt(x+sin(yaw)*cos(pitch),h+2.3+sin(pitch),-y-cos(yaw)*cos(pitch));
  }else{
   let r=mode===2?follow:range,a=mode===2 ? (cross?.364:.65):angle,X=x-r*cos(a)*sin(yaw),Y=y-r*cos(a)*cos(yaw);
   cam.position.set(X,max(surface03(X,Y)+2.8,h+r*sin(a)),-Y);if(mode===2&&cross)cam.lookAt(x+sin(yaw)*4.6,h+2.25,-y-cos(yaw)*4.6);else cam.lookAt(x,h+1,-y)
  }
  if(mode===2&&driver){
   const grade=eastTrip==='W'?slope03():touring()?(roadSurface(x+2.3*sin(yaw),y+2.3*cos(yaw))-roadSurface(x-2.3*sin(yaw),y-2.3*cos(yaw)))/4.6:land.grade(x,y,yaw,5.2),z=marker.position.y+1.63;
   cam.position.set(x,z,-y);
   cam.lookAt(x+sin(yaw)*9,z+9*grade-.59,-y-cos(yaw)*9)
  }
  if(cars){
   cars.update(cam,$('roads').checked);
   const hire=cars.hire;
   hire.visible=marker.visible&&eastTrip==='T';
   if(hire.visible){hire.position.copy(marker.position);hire.quaternion.copy(marker.quaternion);marker.visible=false}
  }
  uniforms.cutDistance.value=mode===2&&!driver?follow+1.4:0;
  const full=$('enhance').checked;
  lampLevel.value=night&&$('roads').checked&&full?.86:0;
  streets.update(cam,$('roads').checked,full);
  stores?.update(cam,{enabled:$('buildings').checked,full,night});
  plaza?.update($('roads').checked);plazaShops?.update(night,$('buildings').checked,cam);
  garden?.update(night,$('roads').checked,cam);
  station?.update(cam,{enabled:$('buildings').checked,full,night});
  rail?.update(dt,cam,{enabled:$('rails').checked,full,night,volume:muted?0:$('volume').value/100});
  equipment?.update(dt,{cam,phase:sky.current(),night,enabled:$('buildings').checked,rails:$('rails').checked,full});
  refreshEquipment();
  platforms?.update(cam,dt,equipment);
  railDetail?.update(cam,{enabled:$('rails').checked,full,night,clock:equipment?.clock?.()});
  sky.update(cam,x,y,full,dt);
  const life={night,full,enabled:$('life').checked&&$('roads').checked,railEnabled:$('rails').checked,driverPosition:mode===2?[x,y]:null};
  people?.update(dt,cam,life);traffic?.update(dt,cam,life);
  forest?.userData.update?.(cam);

  useLocal.value=(!district||district.gap(x,y)<80)&&uniforms.detailLevel.value&&(mode!==0||range<135)?1:0;
  if(useLocal.value&&hypot(x-focus.x,y-focus.y)>30){focus.set(x,y);const before=performance.now();paint(true);localPaintTimes.push(performance.now()-before);if(localPaintTimes.length>180)localPaintTimes.shift()}
  // Keep building arrays resident. Stream only the merged GPU meshes.
  const visible=$('buildings').checked,view={x,y,mode,range,full,height:cam.position.y,enabled:visible,dt,night};
  const need=core03.update(view);
  district?.update(view);
  panels?.update(view);
  track03?.update({...view,enabled:$('rails').checked});
  if(prepareDrive&&!district.stats().pending&&!need.length)prepareDrive=false;
  blocks?.update(cam,{full,night,enabled:visible});
  renderer.render(scene,cam);
  if(first===null)first=performance.now()-startTime;
  if(streaming&&elapsed>0){
   largestGap=max(largestGap,elapsed);
   if(ready===null)startupGap=max(startupGap,elapsed);
   else afterFirstGap=max(afterFirstGap,sinceStart);
   if(bench)streamFrames.push(elapsed)
  }
  streaming=!!need.length;
  if(ready===null&&!need.length){ready=performance.now()-startTime;$('map').dataset.ready='true'}
  if(t-lastUI>85){updateUI();lastUI=t}
  ft++;if(t-fpsTime>=600){fps=1000*ft/(t-fpsTime);fpsTime=t;ft=0;$('fps').textContent=bench?(bench.id+1)+' / 5　'+phases[bench.id]+'　'+fps.toFixed(0)+' FPS':fps.toFixed(0)+' FPS　'+renderer.info.render.calls+' calls'}
  requestAnimationFrame(frame)
 }
 let muted=false;
 function unlock(){rail?.unlockAudio();equipment?.unlock()}
 addEventListener('pointerdown',unlock,{once:true});addEventListener('keydown',unlock,{once:true});
 function mute(m){muted=m;$('mute').setAttribute('aria-pressed',String(m))}
 $('mute').onclick=()=>{unlock();mute(!muted);if(!muted&&+$('volume').value===0)$('volume').value=32};
 $('volume').oninput=()=>{unlock();mute(+$('volume').value===0)};
 const buttons=[...document.querySelectorAll('[data-scene]')];
 let selected='',lastPanel='';
 function leaveEquipment(){
  if(!equipment)return;
  if(selected){cam.fov=48;cam.updateProjectionMatrix()}
  equipment.leave();selected='';lastPanel='';
  $('stationBar').hidden=true;document.body.classList.remove('station-focus','station-photo')
 }
 function visitEquipment(id,spot='gate'){
  if(!equipment||bench||$('panel').open)return false;
  const pose=equipment.visit(id,spot);
  if(!pose)return false;
  if(!selected){
   nobEnd();choice='';eye=null;$('live').hidden=true;buttons.forEach(b=>b.classList.remove('on'));
   setRoad();change(1,false);freeView();closeLayers();toggleTour(false);
   $('buildings').checked=$('rails').checked=$('roads').checked=true;quality()
  }
  down.clear();selected=id;[x,y,yaw,pitch]=pose;
  eye=null;cam.position.set(x,pose[4],-y);
  cam.fov=spot==='machine'?61:id.startsWith('track-')?48:57;cam.updateProjectionMatrix();
  document.body.classList.add('station-focus');
  $('stationBar').hidden=false;$('stationSelect').value=id;
  document.activeElement?.blur();refreshEquipment();
  return true
 }
 function refreshEquipment(){
  if(!selected)return;
  const s=equipment.ui(),key=JSON.stringify(s);
  if(!s||key===lastPanel)return;lastPanel=key;
  $('stationTip').textContent=s.message;
  $('stationActions').hidden=!s.bank;
  $('stationPass').textContent=s.pass;
  $('stationMachine').textContent=s.paid?'精算機へ':'券売機へ';
  $('stationUse').disabled=!s.device;
  $('stationUse').textContent=s.paid?'E　精算':'E　発券'
 }
 if(equipment){
  const ids=equipment.order;
  ids.forEach(id=>$('stationSelect').add(new Option(equipment.label(id),id)));
  const cycle=back=>visitEquipment(ids[selected?(ids.indexOf(selected)+ids.length+(back?-1:1))%ids.length:back?ids.length-1:0]);
  $('stationTour').onclick=e=>cycle(e.shiftKey);
  $('stationSelect').onchange=e=>visitEquipment(e.target.value);
  $('stationNext').onclick=()=>cycle(false);$('stationPrev').onclick=()=>cycle(true);
  $('stationClose').onclick=leaveEquipment;
  $('stationGate').onclick=()=>visitEquipment(selected);
  $('stationMachine').onclick=()=>visitEquipment(selected,'machine');
  $('stationPass').onclick=()=>{equipment.toggle();refreshEquipment()};
  $('stationUse').onclick=()=>{equipment.interact();refreshEquipment()};
  addEventListener('keydown',e=>{
   if(bench||e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('panel').open||e.target.tagName==='SELECT')return;
   if(e.code==='KeyG')cycle(e.shiftKey);
   if(e.code==='KeyE'&&mode===1)equipment.interact();
   if(!selected)return;
   if(e.code==='Escape')leaveEquipment();
   if(e.code==='KeyP')document.body.classList.toggle('station-photo')
  })
 }
 function clearTour(){leaveEquipment();nobEnd();choice='';eye=null;$('live').hidden=true;buttons.forEach(b=>b.classList.remove('on'))}
 function scenic(id){
  if(bench||!rail)return;
  if(id!=='H'){clearTour();setRoad(id==='F',id);change(1,false);freeView();$('rails').checked=$('buildings').checked=$('roads').checked=true;quality()}
  choice=id;buttons.forEach(b=>b.classList.toggle('on',id===b.dataset.scene));
  if(id==='A'){x=154;y=489;yaw=-.13;pitch=.216;rail.cue('odakyu')}
  if(id==='B'){x=-347.5;y=191;yaw=2.694;pitch=.157;rail.cue('yuen')}
  if(id==='C'){x=516.22;y=-671.08;yaw=2.633073;pitch=.119}
  if(id==='D'){x=148.678;y=564.476;yaw=-1.18;pitch=.04;rail.cue('odakyu')}
  if(id==='E'){x=75;y=566;yaw=2.53;pitch=-.093;eye=24;rail.cue('station')}
  if(id==='I'){x=987.7;y=-96.4;yaw=.015;pitch=.117;rail.cue('shuku')}
  if(id==='F'||id==='G'||eastTrip){change(2);follow=cross?17:32;let p=sample(6);yaw=Math.atan2(p[0]-road[0],p[1]-road[1]);if(cross)rail.cue('crossing');if(eastTrip)cab(true)}
  if(id==='H'){$('enhance').checked=!$('enhance').checked;quality()}
  closeLayers();if(innerHeight<700||innerWidth<880)toggleTour(false)
 }
 function toggleTour(show){$('scenes').hidden=!show;$('tourToggle').setAttribute('aria-expanded',String(show))}
 if(!real){$('tour').hidden=$('sound').hidden=true}
 $('tourToggle').onclick=()=>{if(document.body.classList.contains('plate-focus'))return leavePlate();toggleTour($('scenes').hidden)};toggleTour(innerHeight>=745&&innerWidth>=950);
 buttons.forEach(b=>b.onclick=()=>{scenic(b.dataset.scene);b.blur()});
 addEventListener('keydown',e=>{if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!$('panel').open&&!bench){if(e.code==='KeyL')nextPlate(e.shiftKey);if(e.code==='KeyK')scenic('K');if(/^Digit[0-9]$/.test(e.code))scenic('JABCDEFGHI'[Number(e.code.slice(-1))])}});
 function slope03(){
  const dx=sin(yaw)*4,dy=cos(yaw)*4;
  return (surface03(x+dx,y+dy)-surface03(x-dx,y-dy))/8
 }
 function enterArea(p,m){
  if(bench)return;
  down.clear();clearTour();setRoad();closeLayers();toggleTour(false);
  $('buildings').checked=$('rails').checked=$('roads').checked=true;quality();
  if(m===2){
   const prev=eastGuides.W;
   if(prev){scene.remove(prev);prev.geometry.dispose();prev.material.dispose()}
   tripLabel=p.name+' → '+p.to+'方面';
   eastPaths.W=p.p;
   const line=eastGuides.W=Scenery.routeMesh(p.p,surface03);
   line.visible=false;scene.add(line);setRoad(false,'W');change(2);cab(true);follow=25
  }else{change(m,false);freeView()}
  [x,y]=m===0?[p.x,p.y]:p.p;
  const a=p.p;
  yaw=m===0?-.25:Math.atan2(a[2]-a[0],a[3]-a[1]);
  angle=.85;range=545;pitch=.035;
  if(m!==2)free.textContent=p.name+' 周辺'
 }
 const wide=district?Atlas03({R:Region03,edge,district,move:enterArea,position:()=>{down.clear();return {x,y}}}):null;
 window.CityDemo={wide,light,equipment:equipment&&{visit:visitEquipment,stats:equipment.stats,leave:leaveEquipment},fusion:()=>({platforms:platforms?.stats(),tracks:track03?.stats(),boards:panels?.stats(),district:district?.stats(),core:core03.stats(),trains:railDetail?.stats(),time:sky.current(),traffic:traffic?.stats(),people:people?.stats(),blocks:blocks?.stats(),resident:[...built.keys()],textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,paint:localPaintTimes.slice(-3)}),scene:scenic,noborito:goNob,
  noboritoInfo:()=>({nob,fov:cam.fov,sight:cam.getWorldDirection(new V()).toArray(),walkPos,walkLength:walkDist.at(-1),walking,walkPause,night,views:nobViews,route:plaza?.route,busRoute:plaza?.busRoute,posts:garden?.posts,trees:garden?.trees,edges:garden?.edges,bays:garden?.bays,walk:walkPoints,eye:[cam.position.x,-cam.position.z,cam.position.y],yaw,pitch,steps:steps.at(-1),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls}),grade:land.grade,status:()=>({speedKmh,headingRad:yaw,eastTrip,driver,lamps:streets.lights.length,rail:rail?.status(),x,y,mode,choice,dist,paused,cross,grade:outside()?slope03():land.grade(x,y,yaw),integrity:integrity.stats})};
 if(real)window.RealCity=Object.freeze({...CityLink03.create({osm,network,region:Region03,status:()=>CityDemo.status(),time:()=>sky.current(),rail,surface:surface03,w}),stationAssets:window.StationKit03?.list,stationStatus:equipment?.stats});
 const phases=['軽量・静止','詳細・全景','旋回・移動','地上','追従'];
 let saved=null;
 function cancelTest(msg){
  bench=null;
  if(saved){
   $('enhance').checked=saved[0];$('buildings').checked=saved[1];quality();
   $('location').value='0';goto(views[0]);change(0);
   $('controls').classList.remove('measuring')
  }
  $('report').textContent=msg;$('bench').disabled=false;$('meter').style.color='';$('hint').textContent=hints[mode];if(!$('panel').open)$('panel').showModal()
 }
 function stage(i,t){
  $('enhance').checked=(i===1);$('buildings').checked=true;
  $('location').value='0';quality();change(0);goto(views[0]);if(i===0)range=470;if(i===1)goto(views.at(-1));
  if(i===3){$('location').value='1';goto(views[1]);change(1)}if(i===4)change(2);
  bench={id:i,t,frames:[],calls:[],settling:[],start:times.length,stream:streamFrames.length};$('meter').style.color='#ffad77'
 }
 function measure(t,elapsed){
  let p=bench,i=p.id,ms=t-p.t;
  if(i===2){yaw=ms/1300;range=420;x=760*sin(yaw);y=710*cos(yaw)}
  if(ms>1400){p.frames.push(elapsed);p.calls.push(renderer.info.render.calls)}else p.settling.push(elapsed);
  if(ms<5500)return;
  let total=p.frames.reduce((a,b)=>a+b,0),sorted=p.frames.slice().sort((a,b)=>a-b);
  results.push({low1FPS:1000/(sorted.slice(-Math.ceil(sorted.length/100)).reduce((a,b)=>a+b,0)/Math.ceil(sorted.length/100)),frameStdMs:Math.sqrt(sorted.reduce((a,b)=>a+(b-total/sorted.length)**2,0)/sorted.length),phase:phases[i],warmupMaxMs:max(0,...p.settling),enhanced:$('enhance').checked,streamCount:times.length-p.start,streamFrameMaxMs:max(0,...streamFrames.slice(p.stream)),samples:sorted.length,meanFPS:+(1000*sorted.length/total).toFixed(2),frameP95ms:sorted[Math.floor(.95*sorted.length)],maxFrameMs:sorted.at(-1),drawCallsMax:max(...p.calls),meshes:countMeshes(),triangles:renderer.info.render.triangles,heapJS:performance.memory?.usedJSHeapSize??null,chunkBuildMaxMs:max(0,...times.slice(p.start))});
  if(i+1<phases.length)stage(i+1,t);else{
   let report={gpu,webgl:gl.getParameter(gl.VERSION),dpr:devicePixelRatio,processedJsonBytes:bytes,localJsonBytes:performance.getEntriesByType('resource').filter(r=>r.name.match(/\/data\/(dem|osm|plateau)\.json$/)).reduce((a,r)=>a+r.decodedBodySize,0),startupStreamFrameMaxMs:startupGap,firstCallbackIntervalMs:firstCallbackGap,subsequentStreamingCallbackMaxMs:afterFirstGap,detailPaintMaxMs:max(0,...localPaintTimes),routeMeters:route.distance,minimumClearanceMeters:route.minimumClearance,osBrowser:navigator.userAgent,screen:[innerWidth,innerHeight],testData:demo,source:C.plateau?'PLATEAU':demo?'test':'OSM',date:new Date().toISOString(),acquisitionMs:fetchedMs,firstRenderMs:first,fromNavigationMs:first+startTime,geometryAndFirstDrawMs:first+startTime-processingStart,initialAreaReadyMs:ready,largestFrameWhileStreamingMs:largestGap,chunkCpuMaxMs:max(0,...times),stats,results};
   cancelTest(results.map(a=>a.phase+'　'+a.meanFPS+' FPS').join('\n')+'\nJS ヒープのみ。PC全体のメモリやGPU使用量は含みません。');
   downloadFile('real-city-measurements.json',new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  }
 }
 function countMeshes(){let count=0;scene.traverseVisible(o=>{if(o.isMesh)count++});return count}
 $('bench').onclick=()=>{if(bench)return;clearTour();setRoad();closeLayers();dismiss();down.clear();$('controls').classList.add('measuring');streamFrames=[];$('panel').close();$('bench').disabled=true;results=[];saved=[$('enhance').checked,$('buildings').checked];stage(0,performance.now())};
 $('capture').onclick=()=>{
  renderer.render(scene,cam);
  const image=document.createElement('canvas');image.width=surface.width;image.height=surface.height;let b=image.getContext('2d');b.drawImage(surface,0,0);
  b.fillStyle='rgba(12,33,40,.9)';b.fillRect(0,image.height-42,image.width,42);b.fillStyle='white';b.font='15px sans-serif';
  b.fillText(demo?'REAL CITY　描画確認専用 • 架空データ':'REAL CITY　© OpenStreetMap contributors (ODbL)　国土地理院 標高タイル 加工 '+(C.plateau?'国土交通省 PLATEAU 川崎市 CC BY 4.0 加工':''),12,image.height-15,image.width-24);
  image.toBlob(blob=>downloadFile('real-city-view.png',blob))
 };
 $('info').onclick=$('meter').onclick=()=>{
  $('summary').textContent=(demo?'描画テスト専用・地理的意味のない架空データ':C.plateau?'川崎市　PLATEAU '+[...new Set(C.plateau.files.map(f=>f.year||'年度不明'))].join(' / ')+'　取得失敗 '+C.plateau.failed+' ファイル':'OSM 建物を代用。PLATEAU 未取得。')+'\n建物 '+stats.buildings+' 棟　描画 '+integrity.stats.rendered+' 棟相当　高さあり '+stats.knownH+' 棟\n道路 '+stats.roads+' 本　幅タグあり '+stats.taggedWidth+' 本\n標高 '+stats.zmin+' – '+stats.zmax+' m　飲食店 '+stats.points.food+' 件\n鉄道 '+stats.rails+' 区間　踏切等 '+stats.points.crossing+' 点（'+(rail?.crossings.length||0)+' 施設）　走行 '+Math.round(route.distance)+' m\n地上の交差点 '+(paving?RoadAtlas.stats.junctions:0)+' か所　横断歩道 '+(paving?RoadAtlas.stats.zebras:0)+' か所\n描画用JSON '+(bytes/1e6).toFixed(2)+' MB　初期表示 '+Math.round(first||0)+' ms　区画生成最大 '+max(0,...times).toFixed(1)+' ms\n表示対象メッシュ '+countMeshes()+'　描画コール '+renderer.info.render.calls+'\n計測は約28秒です。表示を切り替えて測定し、結果をJSONで保存します。';
  $('panel').showModal()
 };
 $('close').onclick=()=>$('panel').close();$('back').onclick=()=>{location.hash='setup';location.reload()};
 if(plaza)goNob(location.hash==='#exit'?4:2);
 requestAnimationFrame(frame)
}
