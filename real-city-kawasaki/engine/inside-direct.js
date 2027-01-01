// A station's deferred builder also emits a whole city block. Only instantiate
// the indoor sections on demand. The host street scene keeps its own shells.
window.InsideDirect03=function(T,station,rail){
 const N=window.NambuRail,models={},labels={},entries={
  'inside-jr':['jr','JR登戸　橋上改札内観',-2,-18,0,1,5.6],
  'inside-od':['od','小田急登戸　中央口内観',-9.8,56.9,0,-1,5.3],
  'inside-shuku':['shuku','宿河原　駅構内',-17.8,5.5,1,0,2.5],
  'inside-north':['yuen','向ヶ丘遊園　北口内観',-27.4,-8.1,1,0,3.3],
  'inside-south':['yuen','向ヶ丘遊園　南口内観',21.6,39.5,-1,0,4.1]
 };
 for(const [k,v] of Object.entries(entries))labels[k]=v[1];
 let view=null,sound;
 if(!N.MATERIALS.smoothNb)N.lampMaterials();
 function register(id,group,origin,route,m){models[id]={group,origin,route,m}}
 function generate(id){
  const model=models[id];
  if(model.layer)return model;
  const {group,origin}=model,source=group.userData.later;
  const layer=new T.Group();
  layer.name='Concourse / '+id;layer.visible=false;
  rail.group.add(layer);
  const inner=new T.Group();inner.position.copy(group.position);layer.add(inner);
  // The boundary numbers refer to yield points in the pinned source.
  // Keep chart packing in source order, even for geometry not rendered here.
  const end={jr:14,od:11,shuku:2,yuen:3}[id];
  for(let n=0;n<end;n++){
   const count=group.children.length,{done}=source.next();
   const made=group.children.slice(count);
   const omit=(id==='jr'&&n<3)||(id==='od'&&(n===4||n===5));
   for(const o of made){
    if(omit){group.remove(o);o.geometry?.dispose()}
    else inner.add(o)
   }
   if(done)break
  }
  source.return();delete group.userData.later;
  layer.traverse(o=>{
   o.layers.enable(9);
   const material=o.material;
   if(material?.defines?.MOVING!==undefined&&!material.userData.realCityClock){
    const old=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,renderer){old.call(this,shader,renderer);shader.uniforms.moved=N.moved};
    material.userData.realCityClock=true;
   }
   if(!material||material.defines?.CHARTED===undefined||material.userData.rcLight)return;
   // Reuse bake.js's lamp block, without replacing the city's outdoor sun.
   const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    N.shades.forEach((v,i)=>shader.uniforms['roomShade'+i]=v);
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
     '#include <aomap_fragment>\n{bool lamp_=true;vec3 face_=inverseTransformDirection(normal,viewMatrix);float seen_=1.0,tight_=1.0;\n'+N.hallPass+'\n}');
   };
   material.customProgramCacheKey=()=>key+'/rc-room';
   material.userData.rcLight=true;material.needsUpdate=true;
  });
  const motor=new N.Turnstiles(layer,pass=>{if(pass)model.taps++;sound?.(pass?'accepted':'denied')});
  layer.updateMatrixWorld(true);motor.update(0,null,null);
  // Escalators share the source's moved uniform with the plaza drives.
  const steps=new N.Escalators(layer);steps.update(0);
  Object.assign(model,{layer,motor,steps,taps:0});
  return model;
 }
 function visit(key){
  const [id,,u,v,du,dv,start]=entries[key];
  const model=generate(id),{route,m,motor}=model;
  const a=route.angle(m+v),c=Math.cos(a),s=Math.sin(a),p=route.at(m+v);
  const forward=new T.Vector3(c*du+s*dv,0,c*dv-s*du);
  const target=new T.Vector3(p.x+c*u,0,p.z-s*u);
  let score=Infinity,pick;
  for(const lane of motor.lanes.values()){
   for(let i=0;i<2;i++){
    if(!lane.pass[i])continue;
    const first=lane.ends[i],last=lane.ends[1-i],d=last.clone().sub(first).setY(0);
    const length=d.length();d.normalize();
    if(d.dot(forward)<.86)continue;
    const gap=Math.hypot(first.x-target.x,first.z-target.z);
    const choice=gap+(lane.pass[1-i]?0:1.5);
    if(choice<score){score=choice;pick={first,d,length,lane}}
   }
  }
  if(!pick||score>6)throw Error('No access to '+key+' / '+score);
  motor.update(0,null,null);
  view={...pick,key,model,start,pos:-start};
  const {first,d}=pick;
  rail.group.parent.traverse(o=>{if(o.isLight)o.layers.enable(9)});
  model.group.traverse(o=>o.layers.enable(9));
  return [first.x-start*d.x,-first.z+start*d.z,Math.atan2(d.x,-d.z)+(id==='yuen'?.16:id==='od'?-.12:0),id==='yuen'?-.07:.032,first.y+1.58];
 }
 function step(dt,x,y,beep){
  sound=beep;
  const {model,first,d,start,length,pos,lane}=view;
  const along=(x-first.x)*d.x+(-y-first.z)*d.z;
  let next=T.MathUtils.clamp(along,-start,length+1.55);
  const world=first.clone().addScaledVector(d,next);
  model.motor.update(dt,world,d.clone().multiplyScalar((next-pos)/Math.max(dt,1e-5)));
  if(!lane.open&&pos<=0&&next>0)next=0;
  if(pos>=length&&next<length&&!lane.open)next=length;
  view.pos=next;
  return {x:first.x+d.x*next,y:-first.z-d.z*next,eye:first.y+1.58};
 }
 function show(key,cam){
  if(!entries[key])view=null;
  cam.layers.set(view?9:0);
  for(const model of Object.values(models))if(model.layer)model.layer.visible=view?.model===model;
  if(!view)return false;
  const {origin}=view.model;
  for(const s of station.groups)if(Math.hypot(s.x-origin.x,s.y+origin.z)<210)s.group.visible=false;
  return true
 }
 const stats=()=>view&&({key:view.key,lanes:view.model.motor.lanes.size,runs:view.model.steps.runs.size,
  charted:view.model.layer.children[0].children.filter(m=>m.material?.userData.rcLight).length,baked:N.shades.slice(2).map(s=>s.value.image.width),meshes:view.model.layer.children[0].children.length,taps:view.model.taps,open:view.lane.open,position:view.pos,length:view.length});
 return {labels,register,visit,step,show,stats}
};
