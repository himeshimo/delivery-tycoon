'use strict';
(()=>{
const T=THREE,$=s=>document.getElementById(s),$$=s=>Array.from(document.querySelectorAll(s)),B=document.body;
const {PI,abs,max,min,sin,cos,sqrt,atan}=Math,D=PI/180,clamp=(x,a,b)=>min(b,max(a,x)),V=T.Vector3;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').hidden=true,1850)}
function fail(err){$('loading').hidden=false;$('loading').lastElementChild.textContent='起動エラー　'+err.message;console.error(err)}
try{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.018,550);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 const canvas=renderer.domElement,area=$('render');area.append(canvas);
 const stage=makeStage(T,renderer,scene),rearViews=makeRearViews(T,scene,renderer,stage);
 const library=VehicleLibrary,cache={},pal={pcx:0,van:0,gyro:0},frames=[];
 let id='gyro',v,bike=true,gyro=true,low=false,mode='studio',cam='hero',track=false,course=null,angle=0,pitch=0,pan=0,distance=4,lensFov=32;
 let rotate=false,time=0,down=null,prev=0,lastUI=0,elapsed=0,frameCount=0,running=false,bench=null;
 const initial=()=>({clock:'10:00',odometer:128,fuel:.82,highBeam:false,lampTest:false});
 const readings={pcx:initial(),van:initial(),gyro:initial()};let inspect='driver';
 const s={speed:0,steer:0,lean:0,signal:'off',brake:false,bag:false,wiper:false,head:false,night:false};
 const drive={speed:0,target:36,stop:0,passed:false,auto:true,s:0,paused:false,braking:false};
 let demo=false,demoStart=0;let two=true,spinDelay=0;
 const set=(o,b)=>{o.classList.toggle('active',!!b);o.setAttribute('aria-pressed',!!b?'true':'false')};
 const mark=(name,key)=>$$('[data-'+name+']').forEach(o=>set(o,o.dataset[name]===key));
 const model=(key,light)=>cache[key+(+light)]??=library.build(key,light,true);
 function resize(){
  const w=max(1,area.clientWidth),h=max(1,area.clientHeight);camera.aspect=w/h;
  renderer.setPixelRatio(min(devicePixelRatio,low?1:1.65));renderer.setSize(w,h,false);
  if(v&&!track&&cam!=='driver'&&cam!=='free')fit();camera.updateProjectionMatrix()
 }
 function fit(){
  const spec=v.def,side=(cam==='side'),u=spec.dimensions;
  const size=gyro?1.79:bike?1.282:1.88,H=size+.22*abs(sin(pitch))*(cam==='top'?0:1),W=side?u[0]:max(u[1],u[0]*abs(sin(angle))+u[1]*abs(cos(angle)));
  let vertical=max(H/(bike?.646:.603),W/(camera.aspect*.764));
  if(cam==='top')vertical=u[0]/.66;
  if(cam==='hero'||cam==='free')vertical=max(gyro?2.78:bike?2.19:3.395,u[0]/camera.aspect/.69);
  if(rotate)vertical=max(gyro?2.95:bike?2.26:3.9,u[0]/camera.aspect/.68);
  distance=(vertical/2)/Math.tan(lensFov*D/2)+((cam==='front'||cam==='rear')?u[0]*.4:0);
 }
 function exposeInterior(m,which='driver'){
  if(!m)return;
  for(let n of ['SlideDoorL','FrontSeats']){
   const part=m.model.getObjectByName(n);
   if(!part)continue;
   if(n==='SlideDoorL')part.position.set(...(which==='cargo'?[-.145,0,.808]:[0,0,0]));else part.visible=which!=='interior'
  }
 }
 function preset(key,inside='driver'){
  inspect=!track&&v.model.userData[inside]&&key==='driver'?inside:'driver';
  exposeInterior(v,inspect);mark('inspect',inspect);
  $$('[data-inspect]').forEach(o=>o.hidden=o.dataset.inspect!=='driver'&&!v.model.userData[o.dataset.inspect]);
  if(track&&key!=='driver'&&key!=='chase')key='chase';
  if(!track&&key==='chase')key='hero';
  rotate=false;pan=0;cam=key;angle=0;pitch=0;lensFov=32;
  if(key==='hero'){angle=gyro?-.794:bike?-.976:.544;pitch=gyro?.122:bike?.164:.085;lensFov=gyro?23:bike?32:14}
  if(key==='side'){angle=bike?-PI/2:PI/2;pitch=bike?.026:.006;lensFov=bike?18:8}
  if(key==='rear'){angle=PI;pitch=bike?.066:.025;lensFov=bike?25:12}
  if(key==='front'){pitch=bike?.062:.02;lensFov=bike?25:12}
  if(key==='top'){pitch=PI*.5-.00001;lensFov=17}
  if(key==='driver')lensFov=(v.model.userData[inspect]||v.model.userData).fov||69;
  if(key==='chase'){lensFov=46;distance=1}
  if(!track&&key!=='driver')fit();
  mark('cam',key);set($('rotate'),false);B.classList.toggle('driver',key==='driver');
  $('rotate').hidden=key==='driver';
 }
 function rot(){
  if(track){drive.paused=!drive.paused;sync();return}
  if(cam==='driver'||cam==='top'||cam==='side'||cam==='front'||cam==='rear')preset('hero');
  rotate=!rotate;if(rotate)fit();set($('rotate'),rotate);cam='free';mark('cam',cam)
 }
 const temp=new V,aim=new V,pos=new V,offset=new V,up=new V(0,1,0);
 function cameraAt(){
  camera.up.copy(up);camera.near=cam==='driver'?.014:track?.14:clamp(distance*.045,.023,.54);
  let fov=lensFov;const root=v.root;
  if(cam==='driver'){
   let d=v.model.userData[inspect]||v.model.userData;
   pos.fromArray(d.eye);pos.y+=pan;
   aim.fromArray(d.look).sub(temp.fromArray(d.eye)).normalize().applyEuler(new T.Euler(pitch,angle,0,'YXZ'));
   const q=root.quaternion;
   if(bike&&inspect!=='swing')v.rider(pos,aim,camera.up);
   pos.applyQuaternion(q).add(root.position);camera.up.applyQuaternion(q);
   aim.applyQuaternion(q).add(pos);camera.position.copy(pos);camera.lookAt(aim)
  }else if(track){
   const chase=v.def.ride;
   const theta=angle+root.rotation.y;
   offset.set(sin(theta)*chase[2]*distance,chase[1]*distance+pitch*distance*3+pan,cos(theta)*chase[2]*distance);
   camera.position.copy(root.position).add(offset);
   aim.set(0,v.def.target[1]+.1,-1.35).applyQuaternion(root.quaternion).add(root.position);
   camera.lookAt(aim)
  }else{
   aim.set(0,(gyro?.831:bike?.611:(cam==='hero'||cam==='free'?.853:.915))+pan,0);
   pos.set(-sin(angle)*cos(pitch),sin(pitch),-cos(angle)*cos(pitch)).multiplyScalar(distance).add(aim);
   camera.position.copy(pos);camera.lookAt(aim)
  }
  camera.fov=fov;camera.updateProjectionMatrix()
 }
 function paint(){
  const [nm,hex]=v.def.paint[pal[id]];v.paint(hex,two);
  $('shade').textContent=nm;$$('#colors button').forEach((o,i)=>set(o,i===pal[id]));
 }
 function choose(next){
  if(v){exposeInterior(v);scene.remove(v.root)}
  let old=id;id=next;gyro=id==='gyro';bike=id!=='van';B.dataset.id=id;v=model(id,low);scene.add(v.root);
  if(old!==id){demo=false;s.lean=s.steer=0;s.bag=s.wiper=false;if(gyro)s.speed=min(s.speed,60)}
  $('lean').min=gyro?-24:-30;$('lean').max=gyro?24:30;
  document.querySelector('label[for=lean]').textContent=gyro?'前部スイング':'車体の傾き';
  document.querySelector('[data-inspect=cockpit]').textContent=gyro?'操作部':'前席';
  if(!track)v.root.rotation.set(0,0,0);const d=v.def;
  $('make').textContent=d.make;$('type').textContent=d.type;$('vehicle').textContent=d.name;
  document.querySelector('[data-car=van] span').textContent=library.catalog.van.name;
  $('size').textContent=d.dimensions.map(n=>(n*1000).toLocaleString('en-US')).join(' × ');
  mark('car',id);
  $('colors').replaceChildren(...d.paint.map(([n,hex],i)=>{let o=document.createElement('button');o.style.setProperty('--tint',hex);o.title=n;o.setAttribute('aria-label',n);o.onclick=()=>{pal[id]=i;paint()};return o}));
  $('extraIcon').setAttribute('href',id==='pcx'?'#svg-bag':'#svg-wiper');$('extraLabel').textContent=id==='pcx'?'配達バッグ':'ワイパー';
  $('extra').setAttribute('aria-label',$('extraLabel').textContent);
  stage.car(v);paint();lighting(mode,false);sync();resize();preset(track?cam:(cam==='free'?'hero':cam),old===id?inspect:'driver')
 }
 function lighting(next,auto=true){
  mode=track&&next==='studio'?'day':next;s.night=mode==='night';
  if(auto){s.head=s.night;readings[id].highBeam=false}
  mark('mode',mode);B.classList.toggle('night',s.night);stage.lights(mode,track,v,!low);sync()
 }
 function slider(key,val,suffix){
  let o=$(key);o.value=val;
  o.style.setProperty('--pct',100*(+o.value- +o.min)/(+o.max- +o.min)+'%');
  $(key+'Val').innerHTML=val+'<small>'+suffix+'</small>'
 }
 function sync(){
  set($('fine'),!low);set($('lite'),low);set($('two'),two);set($('auto'),drive.auto);
  const meter=readings[id];set($('highBeam'),meter.highBeam);set($('lampTest'),meter.lampTest);
  $('clock').parentElement.hidden=id!=='pcx';
  $('clock').value=meter.clock; $('odometer').value=+meter.odometer.toFixed(1);slider('fuel',Math.round(100*meter.fuel),'%');
  set($('head'),s.head);set($('brake'),s.brake);set($('extra'),id==='pcx'?s.bag:s.wiper);
  set($('test'),track);set($('studio'),!track);
  mark('signal',s.signal);$('pause').textContent=drive.paused?'▶':'Ⅱ';
  $('lab').textContent=track?'走行テスト':'動作テスト';$('speedLabel').textContent=track?'設定速度':'速度';
  $('speed').max=track||gyro?60:100;
  $('swingRow').hidden=!gyro||track;set($('swingDemo'),demo);
  $('autoRow').hidden=!track;$('steering').hidden=track;$('leaning').hidden=!bike||track;$('twoRow').hidden=bike;
  slider('speed',track?drive.target:s.speed,'km/h');slider('steer',s.steer,'°');slider('lean',s.lean,'°');
  $('moving').textContent=track?'自動走行':s.speed>0?'動作中':'';
 }
 function returnStart(){
  Object.assign(drive,{speed:0,s:0,stop:0,passed:false,paused:false});s.brake=false;sync()
 }
 function changeMode(next){
  if(track===next)return;
  if(!course&&next)course=makeCourse(T,scene);
  demo=false;track=next;course.group.visible=track;B.classList.toggle('track',track);
  lighting(mode==='night'?'night':track?'day':'studio');returnStart();preset(track?'chase':'hero');
  if(!track){v.root.position.set(0,0,0);v.root.rotation.set(0,0,0)}
 }
 let current=s;
 function step(dt){
  let control=s;
  if(demo&&gyro&&!track){
   const pulse=sin((time-demoStart)*1.01);
   control={...s,lean:21*pulse,steer:11*pulse};
   if(time-lastUI>.04){slider('lean',Math.round(control.lean),'°');slider('steer',Math.round(control.steer),'°');lastUI=time}
  }
  if(track){
   let p=course.sample(drive.s),g=library.gameplay[id],d=course.stops[0]-drive.s;
   const canStop=drive.auto&&!drive.passed&&d>=-.001;
   let target=s.brake?0:drive.target/3.6;
   if(canStop)target=min(target,sqrt(max(0,2*g.deceleration*d)));
   if(!drive.paused){
    drive.braking=target<drive.speed-.03||drive.stop>0||s.brake;
    let accel=max(.7,g.acceleration-9.81*g.gradeLoss*sin(p.pitch));
    drive.speed+=clamp(target-drive.speed,-dt*g.deceleration,dt*accel);
    if(canStop&&(d<=max(.014,drive.speed*dt))){
     drive.speed=0;drive.s=course.stops[0];
     if(!drive.stop)drive.stop=2.65;
     drive.stop-=dt;if(drive.stop<=0){drive.stop=0;drive.passed=true}
    }else drive.s+=drive.speed*dt;
    if(drive.s>=course.length){drive.s%=course.length;drive.passed=false}
   }
   p=course.sample(drive.s);course.update(time,s.night,drive.s,drive.stop);
   const lean=gyro?clamp(.83*atan(drive.speed**2*p.curvature/9.81)/D,-24,24):bike?clamp(atan(drive.speed**2*p.curvature/9.81)/D,-29,29):0;
   const steer=atan(v.def.base*p.curvature)/D;
   v.root.position.set(p.x,p.y,p.z);v.root.rotation.set(p.pitch,p.yaw,0,'YXZ');
   control={...s,speed:drive.speed*3.6,steer,lean,brake:drive.braking||s.brake||drive.stop>0};
   if(time-lastUI>.065){
    if($('instruments').open&&document.activeElement!==$('odometer'))$('odometer').value=+readings[id].odometer.toFixed(1);
    $('actual').textContent=Math.round(control.speed);$('zone').textContent=drive.paused?'一時停止':drive.stop>0?'信号待ち '+drive.stop.toFixed(1)+' 秒':p.zone;
    $('travel').textContent=Math.round(drive.s)+' / '+course.length+' m　'+(Math.tan(p.pitch)*100).toFixed(1)+' %';
    $('progress').value=drive.s;$('progress').style.setProperty('--pct',drive.s/course.length*100+'%');lastUI=time
   }
  }
  const meter=readings[id];
  if(track&&!drive.paused)meter.odometer=Math.min(999999,meter.odometer+drive.speed*dt/1000);
  control={...control,...meter,gear:track||control.speed?'D':'P',idle:track&&drive.stop>0};
  current=control;
  v.apply(control,track&&drive.paused?0:dt);

  if(rotate)angle-=dt*.37;
  stage.follow(v,track,s.head||control.highBeam,control.highBeam);cameraAt();
 }
 function frame(t){
  const ms=prev?t-prev:16.7;prev=t;let dt=min(.067,ms/1000);time+=dt;
  if(!track)v.root.position.set(0,0,0);
  step(dt);rearViews.update(v,track&&!low&&cam==='driver',time);renderer.render(scene,camera);
  if(bench)bench.push(ms);
  frameCount++;elapsed+=ms;
  if(elapsed>510){$('fps').textContent=Math.round(1000*frameCount/elapsed)+' FPS';
   $('draws').textContent='·　'+(renderer.info.render.triangles/1000).toFixed(1)+'k tris　·　'+renderer.info.render.calls+' calls'+(rearViews.count?' + 後方':'');elapsed=frameCount=0}
  requestAnimationFrame(frame)
 }
 function startUI(){
  $$('[data-inspect]').forEach(o=>o.onclick=()=>preset('driver',o.dataset.inspect));
  $('inspectDial').onclick=()=>{preset('driver','detail');B.classList.remove('drawer')};
  $('clock').onchange=e=>{if(e.target.value)readings[id].clock=e.target.value;sync()};
  $('odometer').onchange=e=>{readings[id].odometer=clamp(+e.target.value||0,0,999999);sync()};
  $('fuel').oninput=e=>{readings[id].fuel=+e.target.value/100;sync()};
  for(let k of ['highBeam','lampTest'])$(k).onclick=()=>{
   readings[id][k]=!readings[id][k];if(readings[id].highBeam)s.head=true;sync()
  };
  $$('[data-cam]').forEach(o=>o.onclick=()=>preset(o.dataset.cam));
  $$('[data-mode]').forEach(o=>o.onclick=()=>lighting(o.dataset.mode));
  $$('[data-car]').forEach(o=>o.onclick=()=>choose(o.dataset.car));
  $$('[data-signal]').forEach(o=>o.onclick=()=>{s.signal=o.dataset.signal;sync()});
  $('swingDemo').onclick=()=>{demo=!demo;demoStart=time;if(demo){s.steer=s.lean=0;preset('rear')}sync()};
  for(let k of ['speed','steer','lean'])$(k).oninput=e=>{if(k!=='speed')demo=false;let n=+e.target.value;if(track&&k==='speed')drive.target=n;else s[k]=n;sync()};
  for(let k of ['head','brake','extra','auto','two'])$(k).onclick=()=>{
   if(k==='extra'){let b=id==='pcx'?'bag':'wiper';s[b]=!s[b]}
   else if(k==='two'){two=!two;paint()}
   else if(k==='auto'){drive.auto=!drive.auto;drive.stop=0}
   else {s[k]=!s[k];if(k==='head'&&!s.head)readings[id].highBeam=false}sync()
  };
  $('again').onclick=returnStart;$('pause').onclick=rot;
  $('progress').oninput=e=>{drive.s=+e.target.value;drive.stop=0;drive.passed=drive.s>course.stops[0];drive.paused=true;drive.speed=0;sync()};
  $('studio').onclick=()=>changeMode(false);$('test').onclick=()=>changeMode(true);
  $('reset').onclick=()=>{
   Object.assign(s,{speed:0,steer:0,lean:0,signal:'off',brake:false,bag:false,wiper:false,head:false});
   demo=false;readings[id]=initial();low=false;two=true;pal[id]=0;drive.target=36;drive.auto=true;returnStart();choose(id);lighting(track?'day':'studio');preset(track?'chase':'hero')
  };
  $('rotate').onclick=rot;$('focus').onclick=()=>preset(track?'chase':'hero');
  for(let key of ['fine','lite'])$(key).onclick=()=>{if(low===(key==='lite'))return;low=!low;choose(id)};
  function zoom(dir){
   if(cam==='driver')lensFov=clamp(lensFov+dir*22,10,99);
   else if(track)distance=clamp(distance*Math.exp(dir),.7,2.5);
   else{distance=clamp(distance*Math.exp(dir),.32,48);cam='free';mark('cam',cam)}
  }
  const height=delta=>pan=clamp(pan+delta,cam==='driver'?-.22:-1.55,cam==='driver'?.23:1.55);
  $('zin').onclick=()=>zoom(-.14);$('zout').onclick=()=>zoom(.14);
  $('raise').onclick=()=>height(cam==='driver'?.04:.105);$('lower').onclick=()=>height(cam==='driver'?-.04:-.105);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{B.classList.remove('drawer');canvas.setPointerCapture(e.pointerId);down=[e.clientX,e.clientY,e.button===2||e.shiftKey];rotate=false;set($('rotate'),false)};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>down=null;
  canvas.onpointermove=e=>{
   if(!down)return;let dx=e.clientX-down[0],dy=e.clientY-down[1];down[0]=e.clientX;down[1]=e.clientY;
   if(down[2]){height(dy*(cam==='driver'?.001:.003));return}
   if(cam==='driver'){angle=clamp(angle+dx*.005,-1.63,1.63);pitch=clamp(pitch-dy*.004,-.85,.98)}
   else if(track){angle-=dx*.007;pitch=clamp(pitch+dy*.004,-.28,.85)}
   else{cam='free';mark('cam',cam);angle-=dx*.008;pitch=clamp(pitch+dy*.006,.008,PI/2-.001)}
  };
  canvas.onwheel=e=>{e.preventDefault();zoom(clamp(e.deltaY*.0012,-.24,.24))};
  const clean=()=>{B.classList.toggle('clean');B.classList.remove('drawer');resize()};
  $('clean').onclick=$('restore').onclick=clean;
  $('drawer').onclick=()=>B.classList.toggle('drawer');
  $('save').onclick=()=>{
   renderer.render(scene,camera);canvas.toBlob(blob=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='VS-'+id+'-'+mode+'-'+cam+'.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('PNGに保存しました')
   })
  };
  const popup=(head,rows,note)=>{
   $('detail').innerHTML='<h2>'+head+'</h2>'+rows.map(([a,b])=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>').join('')+'<p>'+note+'</p>';$('dialog').showModal()
  };
  $('helpButton').onclick=()=>popup('操作ガイド',[['車両を選択','1 ・ 2 ・ 3'],['回転 / 見回し','ドラッグ'],['高さ / ズーム','右ドラッグ / ホイール'],['運転席・外観','V'],['計器の拡大','M'],['視点リセット','R'],['自動回転・走行一時停止','Space'],['UIを隠す・戻す','H ・ Esc'],['撮影','P']],'テストコースでは設定速度に従い自動で走行します。位置バーで任意の場所から再開できます。操舵と傾斜は左が正。実車の運動を保証するシミュレーターではありません。');
  $('specs').onclick=()=>popup(v.def.make+'　'+v.def.name,[['形式',v.def.type],['全長・全幅・全高',$('size').textContent+' mm'],['軸距',Math.round(v.def.base*1000)+' mm'],['車重',gyro?'139 kg（標準車）':bike?'133 kg':'未設定'],['車種',v.def.info],['仕様',v.def.power]],(gyro?'標準車の公表値。後輪輪距520 mmと大型ボックスは試作仕様です。':bike?'Honda国内公表諸元を参照。ミラー・バッグは寸法の対象外。':'DURVAN（ダーバン）は出前館・Uber Eats・Rocket Nowの頭文字、VAN、URBANから命名。')+' 外観・内装と運動は試作用の近似値です。');
  document.addEventListener('keydown',e=>{
   if(['number','time'].includes(e.target.type)||$('dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
   let k=e.key.toLowerCase();if(k===' '){e.preventDefault();rot()}
   if(['1','2','3'].includes(k))choose(['pcx','van','gyro'][+k-1]);
   if(k==='r')$('focus').click();if(k==='h'||k==='escape'&&B.classList.contains('clean'))clean();
   if(k==='escape')B.classList.remove('drawer');
   if(k==='m'&&!track)preset('driver',inspect==='detail'?'driver':'detail');
   if(k==='v')preset(cam==='driver'?(track?'chase':'hero'):'driver');
   if(k==='?')$('helpButton').click();if(k==='p')$('save').click()
  });window.addEventListener('resize',resize)
 }
 function thumbnails(){
  const old=scene.background;stage.lights('studio',false,model('pcx',false),true);scene.background=null;stage.room.visible=false;stage.contact.visible=false;
  renderer.setSize(420,206,false);camera.aspect=420/206;camera.fov=21;camera.updateProjectionMatrix();
  for(let k of ['pcx','van','gyro']){
   const m=model(k,false);scene.add(m.root);
   const scale=k==='pcx'?1:k==='gyro'?1.31:1.56;stage.lights('studio',false,m,true);scene.background=null;stage.room.visible=false;
   camera.position.set(-3.53*scale,1.35*scale,-2.09*scale);camera.lookAt(0,.62*scale,0);renderer.render(scene,camera);
   document.querySelector('[data-car='+k+'] canvas').getContext('2d').drawImage(canvas,0,0,300,146);
   scene.remove(m.root)
  }
  scene.background=old;stage.room.visible=stage.contact.visible=true
 }
 window.Studio={
  cache,scene,camera,renderer,stage,rearViews,choose,preset,lighting,changeMode,resize,
  get active(){return v},get course(){return course},
  get state(){return {demo,id,cam,inspect,angle,pitch,distance,mode,low,time,track,rotate,mirrorCount:rearViews.count,mirrorFrames:rearViews.frames,mirrorCalls:rearViews.calls,control:{...current},drive:{...drive},triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,heap:performance.memory?.usedJSHeapSize}},
  record(val){if(val)bench=[];else{const r=bench;bench=null;return r}}
 };
 startUI();thumbnails();choose(id);frame(performance.now());$('loading').hidden=true;document.body.dataset.ready='true'
}catch(err){fail(err)}
})();
