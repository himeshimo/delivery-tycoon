// The two sides of Route 38 are independent OSM ways. Work in their own
// direction of travel. Never mirror a post into the opposite carriageway.
function avenueStops15(){
 return [
  ['札内モール・北側駐車場','SATSUNAI MALL',[3499,118,32,3432,1,150],[3428,1.72,87,3405,4,149]],
  ['国道38号・西17条へ','ROUTE 38 · WESTBOUND',[-2847,65,-951,-2964,2,-1013],[-2920,1.65,-1015,-2965,4.1,-1012]]
 ]
}
// Nambu app/roadsigns.js board and post construction. The small back stays,
// contrasting edge and white walking figure are drawn as separate layers.
function avenueInk15(p,t){
 if(t!=='@cross15'&&t!=='@reflect15'&&t!=='@noPark15')return false;
 p.clearRect(0,0,512,128);p.save();p.scale(4,1);p.translate(64,64);
 function disk(r,c,x=0,y=0){
  p.beginPath();p.arc(x,y,r,0,tau);p.fillStyle=c;p.fill()
 }
 if(t==='@cross15'){
  for(const [r,c] of [[1,'#ccd0cb'],[.97,'#124184'],[.91,'#f3f3ec'],[.86,'#124184']]){
   p.beginPath();
   for(const [x,y] of [[0,-62],[61,4],[61,60],[-61,60],[-61,4]])p.lineTo(x*r,y*r);
   p.closePath();p.fillStyle=c;p.fill()
  }
  disk(7.1,'#fff',5,-12);p.strokeStyle='#fff';p.lineWidth=7;p.lineCap='round';p.lineJoin='round';
  for(const a of [[-15,12,-10,-2,1,-1,10,14,19,12],[3,0,-4,16,9,23,13,34],[-4,16,-19,33]]){
   p.beginPath();for(let i=0;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);p.stroke()
  }
  for(let j=-3;j<4;j++)p.fillRect(j*12-4,40,8,5)
 }else{
  disk(63,'#dddcd8');
  if(t==='@reflect15'){
   disk(54,'#ff9811');disk(49,'#ffd452');
   for(let u=-42;u<44;u+=9)for(let v=-42;v<44;v+=9)if(u*u+v*v<2050)disk(3,'#f19112',u,v)
  }else{
   disk(61,'#c72332');disk(50,'#154795');
   p.fillStyle='#c72332';p.rotate(-pi/4);p.fillRect(-6,-53,12,106)
  }
 }
 p.restore();return true
}
function roadside15(g,x,z,a,cross){
 const F=local(g,x,z,a),top=cross?3.15:2.8,tag=cross?'@cross15':'@noPark15';
 g.pole(x,z,.06,top+.18,.034,0xbac4ca,9);
 g.pole(x,z,.06,.21,.075,0x808782);
 for(let y of [top-.16,top+.13]){
  F.box(0,y,.047,cross&&y>top?.31:.49,.042,.018,metal);
  for(let u of [-.045,.045])F.box(u,y,.014,.03,.034,.05,0x777d80)
 }
 const panel=cross?[[0,-.345],[.345,-.014],[.345,.34],[-.345,.34],[-.345,-.014]]:
  Array.from({length:24},(_,i)=>[cos(i*pi/12)*.333,sin(i*pi/12)*.333]);
 const point=([u,v])=>{const [X,Z]=F.point(u,.06);return [X,top-v,Z]};
 for(let i=0;i<panel.length;i++)g.face([point([0,0]),point(panel[i]),point(panel[(i+1)%panel.length])],0x929b9f);
 F.sign(0,top,.07,.714,.714,tag,metal)
}
let guides15;
function avenue15(g,L,A,t,U,d,half,one,x,z,stop,from){
 const room=U-t;
 if(room<5)return;
 // Align the seat-side appearance with video samples without changing any
 // surveyed lane widths. Fine equipment and plant intervals are inferred.
 const clear=(u,o,r)=>!overRoad(...L.point(u,o),r)&&!blocksTrack(...L.point(u,o),6,r+.26);
 const shade=seed;
 for(const s of one?[-1]:[-1,1]){
  const side=s*(half+1.04),end=s<0?stop:from;
  const first=t+(from?8:3.1),last=U-(stop?8:3.1);
  for(let j=first+3;j<last-1.2;j+=17.6){
   const p=L.point(j,side);
   if(!clear(j,side,.72)||!clear(j-1.68,side,.53)||!clear(j+1.68,side,.53))continue;
   // Leave the guide gantries and their approach sight lines open.
   if((guides15??=traffic14.locate()).some(q=>hypot(p[0]-q.x,p[1]-q.z)<8))continue;
   if(abs(j-(max(11,t+3)+35*round((j-max(11,t+3))/35)))<2.84)continue;
   L.box(j,.125,side,4.24,.121,1.25,0x87847b,11);
   L.box(j,.18,side,4.04,.042,1.09,0x586033);
   let h=4.72+1.65*abs(sin(.38*p[0]));
   if(abs(x)>940&&abs(x+2986)>37&&hypot(p[0]+2830,p[1]+1035)>13)canopy12(g,...p,h);
   else hedge12(g,L,j,side,3.64,.66);
   for(const off of [-1,1]){
    const r=L.point(j+off*1.39,side);
    treeSpray12(g,r[0],.27,r[1],1.09,.52,A,-.17,0xdeedaa,1)
   }
  }
  const v=s*(half+.83),u=s<0?d-16:16;
  if(end&&room>16&&clear(u,v,.32))roadside15(g,...L.point(u,v),A-s*pi/2,true);
  else if(room>74&&abs(x)>550&&clear(t+23,v,.35))roadside15(g,...L.point(t+23,v),A-s*pi/2,false);
  for(let i=t+2.3;i<U-.54;i+=13.3){
   const o=s*(half-.09);
   L.box(i,.09,o,.626,.031,.224,0x373838);
   for(let k=-3;k<4;k++)L.box(i+k*.078,.109,o,.03,.013,.216,0x757573)
  }
 }
 if(one&&cos(A)>.35&&abs(x)>600){
  // Only the eastbound way owns the median. Width varies where ways diverge.
  const off=half+.62;
  for(let j=t+2;j<U-1;j+=6){
   if(!clear(j,off,.32)||!clear(j-1,off,.29)||!clear(j+1,off,.29))continue;
   let n=min(4.65,(U-j)*1.33,(j-t)*1.65);
   L.box(j,.116,off,n,.109,.66,0x828450);
   hedge12(g,L,j,off,n-.06,.41+abs(sin(j))*.17)
  }
  if(room>9&&clear(t+1.05,off,.19)){
   let p=L.point(t+1.05,off);g.pole(...p,.085,.76,.051,ivory);
   g.pole(...p,.54,.105,.053,0xb96021);
   let M=local(g,...p,A+pi/2);
   M.box(0,.847,0,.136,.14,.079,coal);
   for(let s of [-1,1])M.sign(0,.847,.046*s,.13,.13,'@reflect15',ivory,ivory,s<0)
  }
 }
 if(one&&stop&&room>21){
  for(const v of [-half*.5,half*.5]){
   const u=d-18.54;
   street16.mark(g,L,u-2.6,v,u+1.87,v,.199,.125,ivory);
   for(let s of [-1,1])street16.mark(g,L,u+1.9,v,u+.31,v+.398*s,.201,.127,ivory)
  }
 }
 seed=shade
}
// Parking between OSM aisles. Derive each row from its actual pair of
// neighbouring endpoints. Snap the painted bays to the middle, leave the
// tapered mouths open and let parkingRow reject driveways and footprints.
function satMall15(g){
 const seedIn=seed;seed=586;
 const F=local(g,3407,177,-.092);
 commercialYard12(g,F,0,-69,95,65);
 commercialYard12(g,F,86,14,91,83);
 for(const [x,z,X,Z] of [
  [3370,77,3375.9,135],[3387,76,3393.5,131],[3405.6,82,3410.5,128],[3424,94,3427.2,126],
  [3468.2,132,3478.7,233],[3489.1,157,3496,230],[3509.8,165,3514.6,228],[3529,181,3533,226]
 ]){
  const a=atan2(Z-z,X-x),n=floor(hypot(X-x,Z-z)/2.61),row=local(g,x,z,a);
  for(const s of [-1,1]){
   const [u,v]=row.point(s<0?n*2.61:0,s*.089);
   parkingRow(g,u,v,a+(s<0?pi:0),n,.34)
  }
 }
 for(let [x,z] of [[3387,74.3],[3423.8,91.8],[3478.7,233.7],[3509.6,164.7],[3532.8,227.3]])lotLamp12(g,local(g,x,z,-.091),0,0);
 yardCross12(local(g,3402,135,-.093),0,0,true,8);
 for(let x of [-24,-20,21,25]){
  F.box(x,.49,-30,.116,.93,.117,0xe0b032);
  F.box(x,.914,-30,.143,.061,.146,ivory)
 }
 for(let i=-4;i<=4;i++){
  let u=i*6.9;
  F.box(u,9.79,-14,2.64,.88,9.71,0x989a98,14);
  F.box(u,10.231,-14,2.75,.099,9.8,0xe3e5e5);
  F.box(u,9.92,-18.89,2.61,.37,.062,0x60727f,15)
 }
 seed=seedIn
}
