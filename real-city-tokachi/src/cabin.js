// A compact right-hand-drive cabin for sightline checks. Render the trim in a
// short second frustum so the depth precision of the 24 km world is unaffected.
function driverRig12(){
 const room=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.02,6);
 let w=Math.tan(32*pi/180);
 room.add(new T.HemisphereLight(0xf2f9ff,0x40485a,2.1));
 const light=new T.DirectionalLight(0xfff7ed,2.9);light.position.set(-3,8,1);room.add(light);
 function coat(color,hard=false){return new T.MeshStandardMaterial({color,metalness:hard?.47:.05,roughness:hard?.36:.68})}
 const black=coat(0x11161d),base=coat(0x262d35),chrome=coat(0x788591,true),lid=coat(0x323840),insert=coat(0x10151b);
 function mesh(geo,mat,x,y,z,where=room){
  let b=new T.Mesh(geo,mat);where.add(b);b.position.set(x,y,z);return b
 }
 function pad(x,y,z,dx,dy,dz,c,parent=room){return mesh(new T.BoxGeometry(dx,dy,dz),c,x,y,z,parent)}
 function leather(x,y,z,sx,sy,sz,c){
  let b=mesh(new T.SphereGeometry(1,48,24),c,x,y,z);b.scale.set(sx,sy,sz);return b
 }
 let pillars=[];
 for(let s of [-1,1]){
  let p=new T.Group();room.add(p);pillars.push(p);
  pad(0,0,0,.077,2.07,.1,black,p);pad(s*.027,0,.04,.063,2.07,.081,lid,p);
  pad(s*.056,0,.082,.008,2.07,.014,chrome,p)
 }
 // Windshield cowl, seam, vents and binnacle
 leather(-.26,-.626,-1.05,1.95,.182,.39,base);
 leather(-.26,-.596,-.908,1.56,.179,.34,black);
 leather(-.26,-.59,-.916,1.55,.178,.34,lid);
 pad(-.375,-.396,-.849,.317,.059,.08,black);
 for(let j=0;j<5;j++)pad(-.375,-.414+j*.01,-.806,.301,.003,.01,chrome);
 pad(-.375,-.398,-.797,.025,.033,.011,base);
 leather(0,-.443,-.763,.29,.131,.217,black);
 leather(0,-.443,-.751,.287,.131,.214,base);
 leather(0,-.411,-.684,.272,.123,.192,insert);
 const c=canvas(1024,300),p=c.getContext('2d'),map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const screen=mesh(new T.PlaneGeometry(.289,.08466),new T.MeshBasicMaterial({map}),0,-.262,-.51);
 screen.rotation.x=-.44;
 const wheel=new T.Group();room.add(wheel);
 wheel.position.set(0,-.347,-.454);wheel.rotation.x=-.366;
 const steering=new T.Group();wheel.add(steering);
 mesh(new T.TorusGeometry(.183,.018,16,84),black,0,0,0,steering);
 mesh(new T.TorusGeometry(.165,.0018,8,84),chrome,0,0,.004,steering);
 for(let k=0;k<3;k++){
  let a=pi*(k===0?.5:k===1?.94:.06),t=new T.Group();steering.add(t);t.rotation.z=-a;
  pad(.106,0,.001,.124,.051,.027,black,t);
  pad(.122,.023,.015,.088,.003,.004,chrome,t)
 }
 let boss=mesh(new T.SphereGeometry(.081,36,18),base,0,0,.016,steering);boss.scale.set(1.17,.85,.45);
 let old='';
 function cluster(){
  let speed=S.drive?(S.run?speedAt(S.s):0):round(S.v*3.6),gear=speed<0?'R':speed>0||S.drive?'D':'P';
  let stamp=speed+gear;if(stamp===old)return;old=stamp;
  p.fillStyle='#080e15';p.fillRect(0,0,1024,300);
  p.textAlign='center';p.textBaseline='middle';p.lineCap='round';
  for(let j of [-1,1]){
   let x=512+j*295,Y=238,r=185;
   p.lineWidth=3;p.strokeStyle='#677684';
   p.beginPath();p.arc(x,Y,r+5,pi*1.02,pi*1.98);p.stroke();
   for(let k=0;k<=40;k++){
    let a=pi*(1.04+k*.023);
    function pt(radius){return [x+cos(a)*radius,Y+sin(a)*radius]}
    p.beginPath();p.moveTo(...pt(r));p.lineTo(...pt(r-(k%5?11:24)));p.lineWidth=k%5?2:5;
    p.strokeStyle=k>32&&j<0?'#ee6955':'#e7f8ff';p.stroke();
    if(!(k%5)){p.font='600 23px Segoe UI';p.fillStyle='#cddae7';p.fillText(k/(j>0?.25:5),...pt(r-44))}
   }
   let a=pi*(1.04+.92*(j<0?(.85+abs(speed)*.037)/8:abs(speed)/160));
   p.lineWidth=6;p.strokeStyle='#ff6948';p.beginPath();p.moveTo(x,Y);p.lineTo(x+cos(a)*177,Y+sin(a)*177);p.stroke()
  }
  p.fillStyle='#91edcd';p.font='600 40px Segoe UI';p.fillText(gear,512,50);
  p.fillStyle='#f4feff';p.font='600 100px Segoe UI';p.fillText(abs(speed),512,133);
  p.font='500 27px Segoe UI';p.fillText('km/h',512,206);
  map.needsUpdate=true
 }
 return ()=>{
  const a=camera.aspect;lens.aspect=a;lens.fov=64;lens.updateProjectionMatrix();
  for(let i=0;i<2;i++){
   let s=2*i-1;let o=pillars[i];o.position.set(s*(i?.986:1.058)*w*.88*a,0,-.88);
   o.rotation.z=s*(i?.276:.128)
  }
  let input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let auto=0;if(S.drive&&S.run){let [x,z]=sampleRoute(S.s+8);let d=atan2(z-S.z,x-S.x)-S.yaw;auto=clamp(sin(d)-.18,-.72,.72)}
  steering.rotation.z=S.drive?-auto:-input*.51;cluster();
  renderer.autoClear=false;renderer.clearDepth();renderer.render(room,lens);renderer.autoClear=true
 }
}
let drawCab12;
function mode12(cab){
 if(typeof V20!=='undefined')V20.leave();
 Seats19R2.reset();
 if(cab&&Air18.inside()){notify('ターミナル内では徒歩移動です');return}
 if(typeof Road20!=='undefined'&&!Road20.switchCab(cab))return;
 const air=S.air;S.cab=cab;
 if(air)changeMode(false);
 else {sync();dirty=true}
}
function cycle12(){
 let i=stops.findIndex((s,j)=>j>24&&j<overviewCount12&&j>S.area);
 selectSpot(i<0?25:i,false)
}
