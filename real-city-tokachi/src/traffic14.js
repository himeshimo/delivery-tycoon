// Adapted guide(), gantry() and junction plate layout from Himeyama/nambu-simulator,
// app/roadsigns.js + plates.js @ f55cace443171e3b6fa390d719c99397c9f08187.
// Local roads, destination choices, graphics and hardware are authored for Tokachi.
// These are inferred wayfinding aids, not a surveyed inventory of traffic signs.
const traffic14=(()=>{
 const east=['帯広市街','Central Obihiro',38],west=['芽 室','Memuro',38],
       north=['音 更','Otofuke',241],south=['白樺通','Shirakaba-dori',715],
       sat=['札内駅','Satsunai Sta.',238];
 // Source road id, index of directed segment, fraction, direction, ahead / left / right.
 const placement=[
  [1371949866,0,.52,1,west,south,north],
  [1371952741,1,.51,1,east,north,south],
  [546209569,-4,.37,1,south,east,west],
  [1371951219,4,.48,1,north,west,east],
  [177735250,24,.16,1,['釧 路','Kushiro',38],null,sat],
  [463809468,40,.2,1,['帯 広','Obihiro',38],sat],
  [1564089624,1,.55,-1,['稲 田','Inada'],['国道236号','Route 236',1084],['帯広の森','Obihiro no Mori',1084]],
  [1445380363,4,.44,1,['帯広駅 北口','Obihiro Sta. North Exit']]
 ];
 const W=768,H=512,blue='#164487',white='#fafbfa';
 let material,positions;
 function guide(g,index){
  const [,,,,ahead,left,right]=placement[index];
  const paint=g.createLinearGradient(0,0,0,H);paint.addColorStop(0,'#23569d');paint.addColorStop(.92,blue);paint.addColorStop(1,'#163d75');
  g.fillStyle=paint;g.fillRect(0,0,W,H);
  Object.assign(g,{strokeStyle:white,lineWidth:9,textAlign:'center',textBaseline:'middle'});
  g.beginPath();g.roundRect(14,14,740,484,26);g.stroke();
  const text=(name,x,y,size,w)=>{g.fillStyle=white;g.font='bold '+size+'px Arial,"Yu Gothic",Meiryo,sans-serif';g.fillText(name,x,y,w)};
  function shield(x,y,n){
   if(!n)return;
   g.save();g.translate(x,y);g.lineWidth=5;g.beginPath();
   if(n===38||n===241){
    g.moveTo(-42,-35);g.bezierCurveTo(-85,-35,-26,44,0,44);g.bezierCurveTo(26,44,85,-35,42,-35);g.closePath()
   }else{
    for(let i=0;i<6;i++)g.lineTo(58*Math.cos(i*Math.PI/3),46*Math.sin(i*Math.PI/3));g.closePath()
   }
   g.stroke();text(n,0,n===38||n===241?-6:1,n===1084?33:40,n===38||n===241?72:86);g.restore()
  }
  const head=(x,y,dx,dy)=>{
   g.beginPath();g.moveTo(x+dx*46,y+dy*46);g.lineTo(x-dy*40,y+dx*40);g.lineTo(x+dy*40,y-dx*40);g.fillStyle=white;g.fill()
  };
  const line=(x,y,X,Y)=>{g.lineWidth=34;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
  if(index===7){
   // Station approach marker with a rail pictogram, not a through-road arrow.
   text(ahead[0],384,114,95,610);text(ahead[1],384,199,51,640);
   g.save();g.translate(384,347);g.lineWidth=15;g.beginPath();g.roundRect(-85,-82,170,137,24);g.stroke();
   g.fillRect(-67,-63,134,65);
   for(let s of [-1,1]){
    g.beginPath();g.arc(s*51,28,12,0,Math.PI*2);g.fill();
    g.beginPath();g.moveTo(s*39,60);g.lineTo(s*71,98);g.stroke()
   }
   g.fillRect(-56,72,112,11);g.restore();return
  }
  line(384,469,384,200);head(384,200,0,-1);
  for(let s of [-1,1]){
   let d=s===1?right:left;if(!d)continue;
   line(384,300,384+s*86,300);head(384+s*86,300,s,0);
   let x=384+s*246;shield(x,192,d[2]);text(d[0],x,286,66,207);text(d[1],x,343,34,211)
  }
  let x=ahead[2]?445:384;
  if(ahead[2])shield(224,90,ahead[2]);
  text(ahead[0],x,71,66,310);text(ahead[1],x,125,34,321)
 }
 function atlas(){
  const c=canvas(W*4,H*2),ctx=c.getContext('2d');
  placement.forEach((_,i)=>{ctx.save();ctx.translate(W*(i%4),H*(i>>2));guide(ctx,i);
   for(let y=128;y<H;y+=128){
    ctx.fillStyle='#05193655';ctx.fillRect(0,y-1,W,1);
    ctx.fillStyle='#f5ffff39';ctx.fillRect(0,y,W,1)
   }
   ctx.restore()});
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  // Retroreflective film. A low emissive floor preserves readability in shadow.
  return new THREE.MeshStandardMaterial({map,roughness:.51,color:0xbcbcbc,
   emissive:0xb4b4b4,emissiveMap:map})
 }
 function locate(){
  const ways=new Map(OSM.roads.filter(r=>placement.some(s=>s[0]===r[0])).map(r=>[r[0],r]));
  return placement.map(([id,i,t,dir],index)=>{
   const road=ways.get(id),q=unpack(road[7]);
   if(i<0)i+=q.length;
   const [x,z]=q[i],[X,Z]=q[i+1],a=atan2((Z-z)*dir,(X-x)*dir)+pi/2;
   return {index,x:mix(x,X,t),z:mix(z,Z,t),a,offset:road[2]/2+1.21}
  })
 }
 function fill(g,cell){
  plaza(g,cell);
  for(const {index,x,z,a,offset} of positions??=locate()){
   if(key(x,z)!==key(cell.x,cell.z))continue;
   const F=local(g,x,z,a),w=index===7?3.24:4.68,h=w*2/3,y=5.12+h/2;
   // A galvanized cantilever anchored beyond the left curb. Sample terrain at the
   // footing once so that the frame, shadow caster and face stay coplanar on grades.
   let u=-offset,p=F.point(u,0);
   if(overRoad(...p,.14)||blocksTrack(...p,9,.45))continue;
   const base=ground(...p),previous=g.offset;g.offset=()=>base;
   const zinc=0x9ba4a8,edge=0xc6ced0,hub=u+1.14+w/2;
   g.pole(...p,-.17,y+h/2+.26,.114,zinc,12);
   F.box(u,.155,0,.49,.18,.49,0x8e908a);
   F.box(u,.269,0,.38,.05,.38,zinc);
   for(let s of [-1,1])for(let t of [-1,1])F.box(u+s*.149,.314,t*.149,.038,.054,.038,coal);
   for(let k of [-.31,.31]){
    let level=y+h*k;
    F.box((u+hub+w*.47)/2,level,0,hub-u+w*.47,.106,.106,zinc);
    g.pole(...p,level-.115,.23,.14,edge,12);
    F.box(u+.32,level,0,.44,.137,.14,zinc)
   }
   for(let k=-2;k<=2;k++){
    let v=hub+k*w*.211;F.box(v,y,.106,.075,h*.94,.07,edge);
    for(let s of [-1,1])F.box(v,y+h*.31*s,-.06,.125,.165,.024,coal)
   }
   F.box(hub,y,.17,w+.04,h+.04,.064,edge);
   for(let i=-2;i<=2;i++)F.box(hub,y+i*h*.19,.135,w-.12,.025,.035,zinc);
   g.offset=previous;
   const [X,Z]=F.point(hub,.209);
   const m=g.signals13??=new Map();(m.guides14??=[]).push({X,Z,a,w,h,index,y:base+y})
  }
 }
 function attach(group,records){
  material??=atlas();
  const xyz=[],uv=[];
  for(let {X,Z,a,w,h,index,y} of records){
   for(let j of [0,1,2,0,2,3]){
    let right=j===1||j===2,top=j>1,k=w*(right?.5:-.5);
    xyz.push(X+k*cos(a),y+h*(top?.5:-.5),Z+k*sin(a));
    uv.push((index%4+(right?.998:.002))/4,1-((index>>2)+(top?.003:.997))/2)
   }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const panel=new THREE.Mesh(geometry,material);panel.receiveShadow=true;group.add(panel)
 }
 // Signal fixtures at selected OSM nodes in local decimetres. Inscriptions
 // are transcribed from photographs, never generated from Address17 or POIs.
 // South gate approach uses two independent nodes on a divided road.
 const sites=new Map([
  ['1806,-1520',{style:'plaza',name:'西 2 南 9',en:'West 2 South 9',sign:'turn'}],
  ['1935,-236',{style:'plaza'}],
  ['2060,1051',{style:'blue',name:'西2南11',en:'West 2 South 11'}],
  ['3341,925',{style:'plaza'}],
  ['770,1173',{style:'north'}],['661,1181',{style:'north'}],
  ['1388,3102',{style:'garden',name:'西 2 南 14',en:'West 2 South 14'}],
  ['1486,3170',{style:'garden',name:'西 2 南 14',en:'West 2 South 14',sign:'40'}]
 ]);
 const site=(x,z)=>x===undefined?undefined:sites.get(round(10*x)+','+round(10*z));
 // The short, split cross streets here are below the minimum size of the
 // arterial generator. Derive incoming bearings directly from mapped lanes.
 let gateSouth;
 function plaza(g,cell){
  if(key(cell.x,cell.z)!==key(138.8,310.2))return;
  gateSouth??=[174717045,24275258,1371948636].map(id=>{
   const r=OSM.roads.find(r=>r[0]===id),q=unpack(r[7]);
   if(id===1371948636)q.reverse();
   const [x,z]=q.at(-1),[u,v]=q.at(-2),a=atan2(z-v,x-u);
   const L=local(null,x,z,a),half=r[2]/2;
   const p=L.point(-9,-half-1.28);
   return {p,x,z,a,half,one:r[4]}
  });
  for(const {p,x,z,a,half,one} of gateSouth){
   if(overRoad(...p,.12))continue;
   const L=local(g,x,z,a);
   street16.crossing(g,L,-9,-1,half,one,true);
   junction13.place(g,...p,a-pi/2,abs(cos(a))>abs(sin(a)),x,z)
  }
 }
 function plate(F,site,angle){
  const garden=site.style==='garden';
  const u=garden?-2.47:-1.58,y=garden?6.09:5.39;
  // Back shell, pressed channels, standoffs, cradle and mast bands.
  const w=1.66,h=.596;
  const {name,en}=site;
  F.box(u,y,-.18,w,h,.037,0xbfc6c9);
  for(const s of [-1,1]){
   F.box(u,y+s*.171,-.141,1.57,.034,.044,metal);
   F.box(u+s*.51,y-.035,-.083,.041,.487,.085,metal)
  }
  const color=garden?0x185c5d:site.style==='blue'?0x375f71:0x334f5a;
  for(const v of garden?[6.08]:[5.19,5.68]){
   F.box(-1.17,v,0,2.39,.061,.076,color);
   F.box(-.067,v,0,.284,.135,.19,color)
  }
  if(garden)F.box(u,5.748,0,.056,.797,.061,color);
  F.sign(u,y,-.204,w-.027,h-.022,'@junction19|'+name+'|'+en,ivory,coal,true);
  // Regulatory discs are approach-specific. A missing directional reference
  // leaves the post unmarked. Height and diameter estimated from lamp scale.
  const southbound=cos(angle)>.8;
  const towardStation=sin(angle)>.5;
  if(!(site.sign==='40'&&towardStation||site.sign==='turn'&&southbound))return;
  for(const [i,icon] of [site.sign,'park'].entries()){
   const H=4.48-.689*i;
   F.box(0,H,-.105,.078,.346,.121,metal);
   F.sign(0,H,-.179,.654,.654,'@disc19'+icon,ivory,coal,true);
   F.sign(0,H,-.164,.654,.654,'@disc19back',ivory,coal,false)
  }
 }
 function plateInk(g,txt){
  if(typeof txt!=='string')return false;
  if(txt.startsWith('@disc19')){
   g.clearRect(0,0,512,128);g.translate(256,64);g.scale(4,1);
   const disk=(r,c)=>{g.beginPath();g.arc(0,0,r,0,pi*2);g.fillStyle=c;g.fill()};
   const id=txt.slice(7),blue='#125ba6',red='#bf272a',white='#f9f9ed';
   disk(63,'#adb3b6');
   if(id==='back'){g.fillStyle='#838c93';for(const s of [-1,1])g.fillRect(-48,s*25,96,4);return true}
   disk(60,red);disk(50,id==='park'?blue:white);
   if(id==='40'){
    g.fillStyle=blue;g.textBaseline='middle';g.textAlign='center';
    g.font='bold 64px Arial,sans-serif';g.fillText('40',0,3,89);return true
   }
   if(id==='turn'){
    g.strokeStyle=blue;g.lineWidth=10;g.beginPath();g.moveTo(-21,28);g.lineTo(-21,-12);
    g.arc(0,-12,21,pi,2*pi);g.lineTo(21,15);g.stroke();
    g.fillStyle=blue;g.beginPath();g.moveTo(5,10);g.lineTo(37,10);g.lineTo(21,35);g.fill()
   }
   g.strokeStyle=red;g.lineWidth=10;g.beginPath();g.moveTo(-38,-38);g.lineTo(38,38);g.stroke();return true
  }
  if(!txt.startsWith('@junction19|'))return false;
  const [,name,en]=txt.split('|');
  const film=g.createLinearGradient(0,0,0,128);
  film.addColorStop(0,'#e4e9e7');film.addColorStop(.42,'#fafbf6');film.addColorStop(1,'#d9dfdc');
  g.fillStyle=film;g.fillRect(0,0,512,128);
  g.lineWidth=4;g.fillStyle=g.strokeStyle='#144892';g.beginPath();g.roundRect(9,6,494,116,6);g.stroke();
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 70px "Yu Gothic",Meiryo,sans-serif';
  g.save();g.translate(256,44);g.scale(1.65,1);g.fillText(name,0,0,263);g.restore();
  g.font='bold 37px Arial,sans-serif';
  g.save();g.translate(256,98);g.scale(1.36,1);g.fillText(en,0,0,309);g.restore();
  for(const x of [19,493])for(const y of [17,111]){
   g.fillStyle='#808994';g.beginPath();g.arc(x,y,3,0,pi*2);g.fill()
  }
  return true
 }
 // Forked brackets with a short return over the sidewalk. All sizes in metres.
 function street(g,L,j,o,h,s){
  let [x,z]=L.point(j,o),previous=g.offset,base=ground(x,z);
  g.offset=()=>base;
  const arm=(side,d,y,D,Y)=>{
   let at=(off,u,v)=>{let [X,Z]=L.point(j+off,o+side*u);return [X,v,Z]};
   let ring=(i,u,v)=>at(.06*cos(i*pi/3),u,v+.061*sin(i*pi/3));
   for(let k=0;k<6;k++)g.face([ring(k,d,y),ring(k,D,Y),ring(k+1,D,Y),ring(k+1,d,y)],0x839299)
  };
  for(let side of [s,-s]){
   let l=side===s?1.02:1.89,t=o+side*(l+.23);
   arm(side,0,h-1.48,l*.56,h-.63);arm(side,l*.56,h-.63,l,h-.42);
   L.box(j,h-.42,o+side*(l+.085),.114,.118,.29,0x89939b);
   L.box(j,h-.45,t,.36,.126,.76,0x737f84);
   L.box(j,h-.52,t,.382,.051,.82,0x596369);
   L.box(j,h-.56,t+side*.13,.318,.057,.49,0xf4f4e4);
   for(let u of [-.21,-.14,-.07])L.box(j,h-.381,t+u*side,.32,.032,.018,metal)
  }
  for(let y of [h-1.47,h-.19])g.pole(x,z,y-.06,.12,.122,metal,9);
  g.offset=previous
 }
 function cables(g,L,u,U,o,h,arterial){
  let c=0x353538,n=6,[x,z]=L.point(u,o),[X,Z]=L.point(U,o);
  const y0=ground(x,z)+h,y1=ground(X,Z)+h,previous=g.offset;
  g.offset=()=>0;
  for(let [v,y,depth,thick] of [[-.86,-.73,.31,.031],[0,-.73,.35,.029],[.86,-.73,.31,.031],[.105,-2.17,.48,.051],[-.105,-2.43,.63,.042]]){
   if(arterial&&v===0)continue;
   const at=(i,d)=>{
    const t=i/n,[a,b]=L.point(mix(u,U,t),o+v);
    return [a,mix(y0,y1,t)+y-depth*4*t*(1-t)+d,b]
   };
   for(let i=0;i<n;i++)g.face([at(i,0),at(i+1,0),at(i+1,thick),at(i,thick)],c)
  }
  g.offset=previous
 }
 return {fill,attach,site,plate,plateInk,locate,street,cables}
})();
function trafficInk14(g,txt){return traffic14.plateInk(g,txt)}
