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
 // Locality identifiers rather than an assertion of official junction names.
 const areas=[
  [-2986,-1015,390,'西17条北','Nishi 17 Kita'],
  [3656,220,95,'札　内','Satsunai'],
  [206,105,32,'帯広駅北口','Obihiro Sta. N.'],
  [144,315,34,'帯広駅南口','Obihiro Sta. S.'],
  [112,3142,200,'稲　田','Inada']
 ];
 function plate(F,x,z){
  let i=areas.findIndex(([X,Z,r])=>hypot(x-X,z-Z)<r);if(i<0)return;
  const u=-1.54;
  F.box(u,5.62,-.186,1.66,.485,.058,metal);
  for(let t of [-1,1])F.box(u+t*.59,5.94,-.095,.044,.879,.12,metal);
  F.sign(u,5.62,-.222,1.636,.463,'@plate14'+i,ivory,coal,true)
 }
 function plateInk(g,txt){
  if(typeof txt!=='string'||!txt.startsWith('@plate14'))return false;
  let a=areas[Number(txt.slice(8))];
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#f3f4f0';g.fillRect(0,0,512,128);
  g.fillStyle=g.strokeStyle='#164781';g.lineWidth=5;g.beginPath();g.roundRect(10,7,492,114,11);g.stroke();
  g.font='bold 61px "Yu Gothic",Meiryo,sans-serif';g.fillText(a[3],256,48,446);
  g.font='bold 33px Arial,sans-serif';g.fillText(a[4],256,99,440);return true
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
 return {fill,attach,plate,plateInk,locate,street,cables}
})();
function trafficInk14(g,txt){return traffic14.plateInk(g,txt)}
