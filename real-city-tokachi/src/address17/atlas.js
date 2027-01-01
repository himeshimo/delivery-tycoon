// North-up atlas. Coordinates are metres in the same east/south plane as focus().
// Geometry is indexed only on first open, never in the driving frame loop.
const Atlas17R=(()=>{
 const points=new Map(),limits={min:.006,max:3.2};
 let view,model,pin,road,frame=0,held=false,gesture,rendered;
 function makeIndex(){
  const {cell,x,z,nx,rows,polygons}=AddressAreas17;
  const n=rows.reduce((total,k,i)=>i%2?total+k:total,0);
  const extent=[x,z,cell*nx,cell*n/nx],edges=new Map(),cities=new Path2D(),towns=new Path2D();
  const records=[],areas=new Map(),parks=new Path2D(),water=new Path2D(),rail=new Path2D(),drive=new Path2D();
  // Keep the source centimetres for exact matching of shared municipal edges.
  // Edges cut by the dataset limits are not administrative borders.
  for(const [name,rings] of polygons){
   const city=name.split(' ')[0],shape=new Path2D();
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   for(const ring of rings){
    for(let i=0;i<ring.length;i+=2){
     const a=ring[i],b=ring[i+1],u=a/100,v=b/100;
     left=min(left,u);right=max(right,u);top=min(top,v);bottom=max(bottom,v);
     if(!i){shape.moveTo(u,v);continue}
     shape.lineTo(u,v);
     const c=ring[i-2],d=ring[i-1],id=(a<c||a===c&&b<d?[a,b,c,d]:[c,d,a,b]).join(',');
     if(edges.has(id)){
      const line=edges.get(id)===city?towns:cities;
      line.moveTo(c/100,d/100);line.lineTo(u,v)
     }else edges.set(id,city)
    }
    shape.closePath()
   }
   const row={name,shape,left,top,right,bottom};
   records.push(row);if(!areas.has(name))areas.set(name,[]);
   areas.get(name).push(row)
  }
  function flat(path,f){
   path.moveTo(f[0]/10,f[1]/10);
   for(let j=2;j<f.length;j+=2)path.lineTo(f[j]/10,f[j+1]/10)
  }
  for(const [kind,f] of OSM.areas)if(kind===1||kind===2)flat(parks,f);
  for(const f of GSI.water)flat(water,f);
  for(const r of OSM.rails)flat(rail,r[2]);
  flat(parks,OSM.airport);
  route.forEach(([u,v],i)=>i?drive.lineTo(u,v):drive.moveTo(u,v));
  // Only the simplified road label anchors and path commands persist.
  // Use the 3D scene's clipped road links; the OSM name is keyed by way ID.
  const roads=new Map(),names=[];
  for(const [a,b,r] of links){
   const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2,ix=floor(u/1000),iz=floor(v/1000),k=ix*1000+iz;
   let tile=roads.get(k);
   if(!tile)roads.set(k,tile={x:ix*1000+500,z:iz*1000+500,paths:[]});
   const cls=r[1],line=tile.paths[cls]??=new Path2D();
   line.moveTo(a[0],a[1]);line.lineTo(b[0],b[1]);
   const title=OSM.names[r[0]];
   if(cls>=3&&title)names.push({x:u,z:v,cls,title:title.split(';')[0]})
  }
  return {extent,records,areas,parks,water,drive,rail,roads,names,towns,cities}
 }

 function point(x,z){
  const {w,h,cx,cz,k}=view;
  return [cx+(x-w/2)/k,cz+(z-h/2)/k]
 }
 function position(x,z){
  const {w,h,cx,cz,k}=view;
  return [w/2+(x-cx)*k,h/2+(z-cz)*k]
 }
 function project(){
  const el=$('big'),w=el.clientWidth,h=el.clientHeight;
  const d=min(2,max(1,devicePixelRatio)),width=round(w*d),height=round(h*d);
  if(el.width!==width||el.height!==height){el.width=width;el.height=height}
  const {mode}=view;
  if(mode==='city')Object.assign(view,{cx:-690,cz:610,k:min(w/13700,h/9000)});
  if(mode==='corridor')Object.assign(view,{cx:-480,cz:9540,k:min(w/14100,h/27900)});
  if(mode==='mapHere'){
   const [cx,cz]=focus();Object.assign(view,{cx,cz,k:.81})
  }
  Object.assign(view,{w,h,d});
  for(const id of ['city','corridor','mapHere']){
   $(id).classList.toggle('on',mode===id);$(id).setAttribute('aria-pressed',String(mode===id))
  }
  $('mapPlus').disabled=view.k>=limits.max;$('mapMinus').disabled=view.k<=limits.min
 }

 function paint(){
  frame=0;if(!$('atlas').open)return;
  const {w,h,k,cx,cz,d}=view,p=$('big').getContext('2d');
  const {extent,areas,records,parks,water,drive,rail,roads,names,cities,towns}=model;
  const borders=$('mapBorders').checked,labels=$('mapNames').checked,detail=k>=.17;
  const visible=(x,z,r)=>abs(x-cx)<=w/(2*k)+r&&abs(z-cz)<=h/(2*k)+r;
  p.setTransform(d,0,0,d,0,0);
  p.fillStyle='#e6eddf';p.fillRect(0,0,w,h);
  p.save();p.translate(w/2,h/2);p.scale(k,k);p.translate(-cx,-cz);
  const area=(shape,color)=>{p.fillStyle=color;p.fill(shape,'evenodd')};
  const line=(path,color,width)=>{p.lineWidth=width/k;p.strokeStyle=color;p.stroke(path)};
  p.lineJoin='round';p.lineCap='round';
  area(parks,'#c1ddb5');area(water,'#95cdda');
  // Same frame and plan dimensions as airport.js. The generic footprint
  // generator excludes the field so its runway and main block need symbols.
  p.save();p.translate(1024,20860);p.rotate(atan2(2448,922.5));
  p.fillStyle='#a7b5b9';p.fillRect(-1252.8,-450,2500,45);
  p.fillStyle='#8a9ea4';p.fillRect(-34.45,-33.60,90.3,34.94);p.restore();
  if(k>=.37){
   const blocks=new Path2D();
   for(const c of cells.values())if(visible(c.x,c.z,270)){
    for(const [x,z,bw,bh,,f] of c.b)if(visible(x,z,max(bw,bh))){
     blocks.moveTo(f[0]/10,f[1]/10);
     for(let j=2;j<f.length;j+=2)blocks.lineTo(f[j]/10,f[j+1]/10)
    }
   }
   area(blocks,'#cbd3cc')
  }
  const local=[];
  for(const tile of roads.values())if(visible(tile.x,tile.z,600))local.push(tile.paths);
  for(let cls=k<.044?3:k<.12?2:1;cls<=5;cls++){
   const width=max([0,.7,.95,1.5,2.1,2.8][cls],k*[0,3,5,6,8,10][cls]);
   if(cls>=4||detail)for(const row of local)if(row[cls])line(row[cls],cls>=4?'#d8ba82':'#c7d1c5',width+1);
   for(const row of local)if(row[cls])line(row[cls],cls>=4?'#ffe4a9':'#fffefa',width)
  }
  line(rail,'#586776',max(1.6,2*k));
  p.setLineDash([4/k,6/k]);line(rail,'#f4f5f6',max(.7,k));p.setLineDash([]);
  const guide18=Routes18.path();line(guide18,'#fffff7',6);line(guide18,'#df6d29',3);
  p.save();p.beginPath();p.rect(...extent);p.clip();
  if(borders){
   if(detail){p.setLineDash([3/k,4/k]);line(towns,'#59679cb0',1)}
   p.setLineDash([8/k,4/k]);line(cities,'#726299',1.8);p.setLineDash([]);
   if(pin)for(const row of areas.get(pin.name)||[]){
    area(row.shape,'#e4853028');line(row.shape,'#ba5619',1.4)
   }
  }
  p.restore();p.restore();

  const [hereX,hereZ]=position(...focus()),[px,pz]=pin?position(pin.x,pin.z):[NaN,NaN];
  const taken=[[0,0,44,55],[w-58,0,w,98],[0,h-44,146,h],[hereX-16,hereZ-16,hereX+16,hereZ+16]];
  const drawn=[],seen=new Set();
  if(pin)taken.push([px-15,pz-34,px+15,pz+4]);
  p.textAlign='center';p.textBaseline='middle';p.lineJoin='round';
  function place(kind,name,x,z,size,ink,anchor=false){
   const [u,v]=position(x,z);
   if(u<0||v<0||u>w||v>h||seen.has(name))return;
   p.font='bold '+size+'px "Yu Gothic UI",Meiryo,sans-serif';
   const half=Math.ceil(p.measureText(name).width/2)+5,hh=size/2+4;
   const near=hypot(hereX-u,hereZ-v)<=17||(pin&&hypot(px-u,pz-v)<31);
   const gap=near?19:7;
   const offsets=anchor?[[half+gap,0],[-half-gap,0],[0,-hh-gap],[0,hh+gap]]:[[0,0]];
   if(anchor&&!near&&taken.some(([l,t,r,s])=>u>=l-5&&v>=t-5&&u<=r+5&&v<=s+5))return;
   for(const [ox,oy] of offsets){
    const mx=u+ox,my=v+oy,a=mx-half,b=my-hh,c=mx+half,e=my+hh;
    if(a<5||b<4||c>w-5||e>h-4||taken.some(([l,t,r,s])=>l<c&&t<e&&r>a&&s>b))continue;
    const rect=[a,b,c,e];taken.push(rect);seen.add(name);
    drawn.push({kind,name,x,z,rect});
    if(anchor&&!near){
     taken.push([u-5,v-5,u+5,v+5]);
     p.beginPath();p.arc(u,v,3.6,0,tau);p.fillStyle=ink;p.fill();
     p.strokeStyle='#fff';p.lineWidth=2;p.stroke()
    }
    p.lineWidth=4;p.strokeStyle='#fffffff2';p.strokeText(name,mx,my);
    p.fillStyle=ink;p.fillText(name,mx,my);return true
   }
  }
  if(labels){
   const municipality=(x,z)=>{
    const city=Address17.lookup(x,z).split(' ')[0];
    if(/[市町村]$/.test(city))place('city',city,x,z,w<600?15:18,'#206258')
   };
   if(!detail){
    for(const [x,z] of [[-1440,1160],[4070,-960],[1550,-2710],[-1680,6600],[3680,4100],[3910,15800]])municipality(x,z)
   }
   const spots=k<.025?[0,4,1,2,3]:[0,1,2,4,3,7,8,14,9,10];
   for(const i of spots){
    const [title,,a]=stops[i];
    place('spot',title,a[3],a[5],i===0||i===4?14:13,i===9?'#246884':'#163e47',true)
   }
   const town=(name,x,z)=>{
    const townName=name.split(' ')[1];
    if(!townName||townName.includes('未確認')||seen.has(townName))return;
    if(Address17.lookup(x,z)===name)place('town',townName,x,z,13,'#47526c')
   };
   if(detail){
    for(const row of records){
     const x=(row.left+row.right)/2,z=(row.top+row.bottom)/2;
     if(visible(x,z,0)&&(row.right-row.left)*k>53)town(row.name,x,z)
    }
   }
   // Large or concave districts often have their centre off screen or in a hole.
   // Choose a visible interior point using exactly the HUD lookup, even at borders.
   for(let i=0;i<w/83;i++)for(let j=0;j<h/55;j++){
    const [x,z]=point(w/2+(i%2?1:-1)*Math.ceil(i/2)*83,h/2+(j%2?1:-1)*Math.ceil(j/2)*55);
    if(detail)town(Address17.lookup(x,z),x,z);else municipality(x,z)
   }
   const major=/^(国道[0-9]+号|帯広北バイパス|新帯広空港線|帯広広尾自動車道)$/;
   const roadNames=names.filter(n=>visible(n.x,n.z,0)&&(major.test(n.title)||detail));
   roadNames.sort((a,b)=>b.cls-a.cls||hypot(a.x-cx,a.z-cz)-hypot(b.x-cx,b.z-cz));
   for(const r of roadNames)if(!seen.has(r.title))place('road',r.title,r.x,r.z,11,'#8e5425',true)
  }
  // Scale and current marker are independent of the optional geographic layers.
  const metres=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(v=>k*v<=110).pop();
  p.fillStyle='#ffffffec';p.fillRect(9,h-37,metres*k+16,28);
  p.font='bold 11px "Segoe UI",sans-serif';p.fillStyle='#254851';
  p.fillText(metres>=1000?(metres/1000)+' km':metres+' m',17+metres*k/2,h-27);
  p.fillRect(17,h-17,k*metres,2);p.fillText('N',23,17);
  p.beginPath();p.moveTo(23,24);p.lineTo(30,43);p.lineTo(23,39);p.lineTo(16,43);p.closePath();p.fill();
  p.save();p.translate(hereX,hereZ);p.rotate(S.yaw+S.look);
  p.beginPath();p.moveTo(13,0);p.lineTo(-10,9);p.lineTo(-6,0);p.lineTo(-10,-9);p.closePath();
  p.strokeStyle='#fff';p.lineWidth=4;p.stroke();p.fillStyle='#007766';p.fill();p.restore();
  if(pin){
   if(road){
    const [rx,rz]=position(...road);
    p.beginPath();p.moveTo(px,pz);p.lineTo(rx,rz);p.lineWidth=1.7;p.strokeStyle='#9c410b';p.setLineDash([3,3]);p.stroke();p.setLineDash([]);
    p.beginPath();p.arc(rx,rz,3,0,tau);p.fillStyle='#9c410b';p.fill()
   }
   p.beginPath();p.moveTo(px,pz);p.bezierCurveTo(px-31,pz-37,px+31,pz-37,px,pz);
   p.lineWidth=3;p.strokeStyle='#fff';p.stroke();p.fillStyle='#c45619';p.fill();
   p.beginPath();p.arc(px,pz-17,4,0,tau);p.fillStyle='#fff';p.fill()
  }
  rendered={...view,drawn,borders,detail,pin,road}
 }

 function info(x,z,picked){
  const name=Address17.lookup(x,z),{origin,scale}=Geography17.frame;
  const lat=(origin[1]+z/scale[1]).toFixed(5),lon=(origin[0]+x/scale[0]).toFixed(5);
  pin=picked?{x,z,name}:null;road=picked?closest(x,z):null;
  if(road&&dst([x,z],road)>1200)road=null;
  $('pinType').textContent=picked?'選択地点':S.air?'注視点':'現在地';
  $('pinType').classList.toggle('picked',picked);
  $('pinName').textContent=name;
  let detail=lat+'° N　'+lon+'° E';
  if(picked){
   if(road){
    const to=Address17.lookup(road[0],road[1]);
    detail+='　付近の道路まで約'+round(dst([x,z],road))+' m';
    if(to!==name)detail+='（移動先 '+to+'）'
   }else detail+='　走行範囲外'
  }
  $('pinInfo').textContent=detail;
  $('pinGo').disabled=!road
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 function preset(mode){
  view={mode};project();info(...focus(),false);
  if(frame)cancelAnimationFrame(frame);
  paint()
 }
 function navigate(x,z,k){
  const [u,v,w,h]=model.extent;
  Object.assign(view,{cx:clamp(x,u,u+w),cz:clamp(z,v,v+h),k,mode:''});
  project();schedule()
 }
 function zoom(factor,px=view.w/2,py=view.h/2){
  const [x,z]=point(px,py),k=clamp(view.k*factor,limits.min,limits.max);
  navigate(x-(px-view.w/2)/k,z-(py-view.h/2)/k,k)
 }
 function select(x,z){info(...point(x,z),true);schedule()}
 function touch(){
  const [a,b]=points.values();
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,max(1,dst(a,b))]:[...a,1]
 }
 function install(){
  const map=$('big'),dialog=$('atlas');
  const relative=e=>{const b=map.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  $on('openMap',()=>{
   $('places').hidden=true;dialog.showModal();
   if(!model)model=makeIndex();
   $('mapHere').textContent=S.air?'注視点':'現在地';
   preset(focus()[1]<5800?'city':'corridor')
  });
  for(const id of ['city','corridor','mapHere'])$on(id,()=>preset(id));
  for(const id of ['mapNames','mapBorders'])$(id).onchange=schedule;
  for(const [id,n] of [['mapPlus',2],['mapMinus',.5]])$on(id,()=>{
   if(pin){
    const [x,y]=position(pin.x,pin.z);
    if(x>=0&&x<view.w&&y>=0&&y<view.h){navigate(pin.x,pin.z,clamp(view.k*n,limits.min,limits.max));return}
   }
   zoom(n)
  });
  $on('pinGo',()=>{if(road)moveToRoad17(road)});
  dialog.addEventListener('close',()=>{
   points.clear();map.classList.remove('dragging');
   if(frame)cancelAnimationFrame(frame);frame=0
  });
  new ResizeObserver(()=>{
   if(view&&dialog.open){project();schedule()}
  }).observe(map);
  map.addEventListener('wheel',e=>{
   e.preventDefault();zoom(2**clamp(-e.deltaY*(e.deltaMode===1?16:1)/240,-1,1),...relative(e))
  },{passive:false});
  map.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const step=68/view.k,{cx,cz,k}=view;
   switch(e.key){
    case 'ArrowUp': navigate(cx,cz-step,k);break;
    case 'ArrowDown': navigate(cx,cz+step,k);break;
    case 'ArrowLeft': navigate(cx-step,cz,k);break;
    case 'ArrowRight': navigate(cx+step,cz,k);break;
    case '+':case '=':zoom(2);break;
    case '-':zoom(.5);break;
    case 'Enter':select(view.w/2,view.h/2);break;
    default:return
   }
   e.preventDefault()
  };
  map.onpointerdown=e=>{
   if(e.button!==0||points.size>=2)return;
   map.setPointerCapture(e.pointerId);points.set(e.pointerId,relative(e));
   gesture=touch();held=points.size>1
  };
  map.onpointermove=e=>{
   if(!points.has(e.pointerId))return;
   points.set(e.pointerId,relative(e));
   const [x,y,span]=touch();
   if(!held&&hypot(x-gesture[0],y-gesture[1])<4)return;
   held=true;map.classList.add('dragging');
   const [u,v]=point(gesture[0],gesture[1]),k=clamp(view.k*span/gesture[2],limits.min,limits.max);
   navigate(u-(x-view.w/2)/k,v-(y-view.h/2)/k,k);
   gesture=[x,y,span]
  };
  map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>{
   if(!points.delete(e.pointerId))return;
   if(points.size){gesture=touch();return}
   map.classList.remove('dragging');
   if(!held&&e.type==='pointerup')select(...relative(e))
  }
 }
 return Object.freeze({install,snapshot:()=>rendered})
})();
