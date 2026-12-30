// Near-field markings and roadside kit, estimated from the local road width.
// Does not alter any original core geometry or traffic rule.
'use strict';
window.Verge03=({T,scene,R,level,gap})=>{
 const {hypot,min,max,floor,abs}=Math;
 const size=192,canvas=document.createElement('canvas');canvas.width=canvas.height=1536;
 const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const focus=new T.Vector2(1e5,1e5),kit=new T.Group(),lamp=new T.MeshLambertMaterial({color:0xfffbea,emissive:0xffdda0});
 kit.name='広域・街路設備';scene.add(kit);
 const geo=new T.BoxGeometry(1,1,1),wood=new T.CylinderGeometry(.42,.58,1,6),crown=new T.IcosahedronGeometry(.5,1),matrix=new T.Matrix4();
 function batch(g,color,count=360){
  const mesh=new T.InstancedMesh(g,typeof color==='object'?color:new T.MeshLambertMaterial({color,flatShading:true}),count);
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.count=0;kit.add(mesh);
  return (x,h,y,a,b,c,angle=0,tint)=>{
   if(mesh.count>=count)return;
   matrix.makeRotationY(angle);matrix.scale(new T.Vector3(a,b,c));matrix.setPosition(x,h,-y);
   if(tint)mesh.setColorAt(mesh.count,new T.Color(tint));
   mesh.setMatrixAt(mesh.count++,matrix)
  }
 }
 const pole=batch(wood,0x484a4b),bar=batch(geo,0x646863),light=batch(geo,lamp),leaf=batch(crown,0xffffff,920);
 const colors=[0x496238,0x526936,0x5d7041,0x717846,0x688057],key=(x,y)=>Math.round(x*100)+','+Math.round(y*100);
 function line(p,w,c,offset=0){
  ctx.beginPath();
  for(let i=0;i<p.length;i+=2){
   const a=max(i-2,0),b=min(i+2,p.length-2),dx=p[b]-p[a],dy=p[b+1]-p[a+1],s=offset/(hypot(dx,dy)||1);
   ctx.lineTo(p[i]-dy*s,p[i+1]+dx*s)
  }
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 }
 function draw(x,y){
  focus.set(x,y);ctx.setTransform(8,0,0,-8,768-x*8,768+y*8);ctx.clearRect(x-97,y-97,194,194);ctx.lineJoin=ctx.lineCap='round';
  for(const m of kit.children)m.count=0;
  const roads=[],segments=[],joins=new Map(),f=i=>floor(i/512);
  for(let i=f(x-235);i<=f(x+235);i++)for(let j=f(y-235);j<=f(y+235);j++){
   for(const r of R.lines(i,j).roads){
    const [w,p,k]=r;
    let include=false;
    for(let a=2;a<p.length;a+=2){
     const u=p[a-2],v=p[a-1],b=p[a],c=p[a+1];
     if(min(u,b)>x+230||max(u,b)<x-230||min(v,c)>y+230||max(v,c)<y-230)continue;
     include=true;if(!k)continue;
     const dx=b-u,dy=c-v,len=hypot(dx,dy);if(len<.1)continue;
     segments.push({u,v,dx,dy,len,w,k});
     for(const id of [key(u,v),key(b,c)])joins.set(id,1+(joins.get(id)||0))
    }
    if(include)roads.push(r)
   }
  }
  for(const [w,p,k] of roads){
   if(k)line(p,w+(k===2?3.5:1.1),'#b9b6ac');
   else line(p,w,'#d4c9b6')
  }
  for(const [w,p,k] of roads)if(k){
   line(p,w+.45,'#686969');line(p,w,'#56585c')
  }
  // White marginal lines and lane divisions stay on the paved face.
  for(const [w,p,k,one,lanes] of roads)if(k&&w>=4.4){
   line(p,.13,'#d5d4cd',w/2-.42);line(p,.13,'#d5d4cd',.42-w/2);
   if(w>=6.4&&(!one||lanes>=2)){
    ctx.setLineDash([4.3,5.1]);line(p,.18,'#f4eedb');ctx.setLineDash([])
   }
  }
  const occupied=[];
  for(const {u,v,dx,dy,len,w,k} of segments){
   if((joins.get(key(u,v))||0)>2){
    ctx.fillStyle='#56585c';ctx.beginPath();ctx.arc(u,v,w*.64,0,Math.PI*2);ctx.fill()
   }
   if(k!==2&&w<5.1||len<8)continue;
   const seed=abs(floor(u*57+v*11)),nx=-dy/len,ny=dx/len;
   for(let step=0;step<len-4;step+=21){
    const d=(step+min(len/2,10))/len,sign=(seed+step)%2?1:-1;
    const s=(w/2+(k===2?1.04:.49))*sign,a=u+dx*d+nx*s,b=v+dy*d+ny*s;
    if(gap(a,b)<2||hypot(x-a,y-b)>190||occupied.some(([p,q])=>hypot(a-p,b-q)<12))continue;
    if(segments.some(t=>{
     const l=max(0,min(1,((a-t.u)*t.dx+(b-t.v)*t.dy)/(t.len*t.len)));
     return hypot(a-t.u-t.dx*l,b-t.v-t.dy*l)<t.w/2+.32
    }))continue;
    occupied.push([a,b]);
    const h=level(a,b),j=(seed+step)%5;
    if(k===2&&j<3){
     const height=3.8+j*.48,shade=colors[(seed+step)%5];
     pole(a,h+1.3,b,.22,3.05,.22);
     leaf(a,h+height-.16,b,2.65,height*.94,2.47,j,shade);
     leaf(a+.63,h+height-.2,b+.5,1.99,height*.73,1.81,2*j,colors[j+1]);
     leaf(a-.42,h+height+.74,b-.29,2.12,height*.7,2.03,j,shade)
    }else{
     const A=nx*sign,B=ny*sign,Y=Math.atan2(B,A),H=k===2?6.7:4.98;
     pole(a,h+H/2-.12,b,.155,H+.23,.155);
     bar(a-A*.57,h+H-.06,b-B*.57,1.23,.12,.125,Y);
     light(a-A*1.12,h+H-.152,b-B*1.12,.68,.14,.29,Y);
     bar(a,h+.29,b,.235,.77,.235)
    }
   }
  }
  for(const m of kit.children){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  tex.needsUpdate=true
 }
 const use={value:0};
 function install(shader){
  Object.assign(shader.uniforms,{near03:{value:tex},center03:{value:focus},use03:use});
  shader.fragmentShader='uniform sampler2D near03;uniform vec2 center03;uniform float use03;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(use03>0.){
    vec2 d=(vec2(rcWorld.x,-rcWorld.z)-center03)/192.;
    vec4 top=texture2D(near03,d+.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,top.rgb,top.a*(1.-smoothstep(.34,.49,max(abs(d.x),abs(d.y)))));
   }`)
 }
 function update(v){
  kit.visible=v.full&&gap(v.x,v.y)>-80&&(v.mode!==0||v.range<580);
  use.value=kit.visible?1:0;
  lamp.emissiveIntensity=v.night?1.55:0;
  if(kit.visible&&hypot(focus.x-v.x,focus.y-v.y)>39)draw(v.x,v.y)
 }
 return {install,update}
};
