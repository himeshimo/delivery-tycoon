'use strict';
// Paint in coach coordinates at door-closed rest. Each rigid leaf keeps its own UVs.
window.TransitExteriorPaint=function(T,root,palette,operator,low){
 const cfg={
  kawasaki:['#f6f4e9','#0066a6','#dfe0db'],
  tokyu:['#bdc1c4','#bd1c37','#2079b2'],
  odakyu:['#f9f5ed','#b72433','#2d3032'],
  takushoku:['#fffbef','#c92431','#c92431']
 }[operator];
 const [base,accent,skirt]=cfg,slots=new Map();root.updateMatrixWorld(true);
 function material(view){
  if(slots.has(view))return slots.get(view);
  const side=view==='side',w=side?(low?512:1024):512,h=side?256:512,span=side?11.4:2.54;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d');g.setTransform(w/span,0,0,-h/3.25,w/2,h);
  function stripe(y,d,color){g.fillStyle=color;g.fillRect(-span/2,y,span,d)}
  stripe(0,3.25,base);
  if(operator==='kawasaki'){
   stripe(2.66,.60,accent);
   if(side){stripe(1.215,.09,accent);stripe(1.17,.016,accent)}
   else if(view==='front'){
    g.fillStyle=accent;g.beginPath();g.moveTo(-1.27,1.31);g.lineTo(1.27,1.31);g.lineTo(1.27,1.15);g.bezierCurveTo(.83,1.04,.43,.66,0,.63);g.bezierCurveTo(-.43,.66,-.83,1.04,-1.27,1.15);g.closePath();g.fill()
   }else stripe(1.22,.10,accent);
  }else if(operator==='tokyu'){
   stripe(2.78,.058,accent);stripe(.3,.145,skirt);stripe(1.03,.235,accent);
   if(view==='front'){g.fillStyle=accent;g.beginPath();g.moveTo(-.67,1.085);g.lineTo(.67,1.085);g.lineTo(.44,.90);g.lineTo(-.42,.90);g.fill()}
   if(side){g.fillStyle=skirt;g.fillRect(2.3,2.78,2.0,.058)}
  }else if(operator==='odakyu'){
   stripe(.63,.53,accent);stripe(1.254,.072,accent);stripe(2.765,.055,accent);
   const heights=view==='front'?[.695,.758,.821,.884,.947,1.010]:[.725,.803,.881];
   heights.forEach(y=>stripe(y,.022,base));
  }else{
   stripe(0,.64,accent);stripe(.671,.018,accent);stripe(1.187,.045,accent);
   if(side){
    g.fillStyle=accent;g.beginPath();g.moveTo(-5.7,2.66);g.lineTo(-2.16,2.66);g.bezierCurveTo(-1.81,2.67,-1.72,2.92,-1.23,2.94);g.lineTo(-5.7,3.25);g.fill();
    stripe(2.65,.035,accent);
   }else if(view==='front'){
    stripe(2.54,.71,accent);g.strokeStyle=accent;g.lineWidth=.044;
    g.beginPath();g.moveTo(-1.23,1.19);g.bezierCurveTo(-.63,1.18,-.30,1.05,0,.82);g.bezierCurveTo(.30,1.05,.63,1.18,1.23,1.19);g.stroke();
   }
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;texture.name=operator+'_'+view+'_enamel';
  const m=palette.paint.clone();m.name='Coach_'+operator+'_'+view;m.map=texture;m.color.set(0xffffff);
  m.metalness=operator==='tokyu'?.46:.095;m.roughness=operator==='tokyu'?.36:.31;m.clearcoat=.62;slots.set(view,m);return m
 }
 root.traverse(o=>{
  if(!o.isMesh||o.material!==palette.paint)return;
  const parent=o.parent.name,view=parent==='Front_Mask'?'front':parent==='Rear_Mask'?'rear':'side';
  const pos=o.geometry.attributes.position,uv=o.geometry.attributes.uv,pt=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   pt.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);uv.setXY(i,.5+(view==='side'?pt.z/11.4:pt.x/2.54),pt.y/3.25)
  }
  uv.needsUpdate=true;o.material=material(view)
 });
 return inspect=>slots.forEach(m=>m.color.setHex(inspect?0xb5bdc3:0xffffff))
};