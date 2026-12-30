'use strict';
// Registration assembly. Local +Z faces the reader. Artwork is synthesized, not a photograph.
window.PlateStudio=(()=>{
 const spec={
  gyro:{region:'川崎市',kana:'み',digits:'8316',size:[.170,.100],color:'#88d6f3',ink:'#152330',sticker:['11','4']},
  pcx:{region:'川崎市',kana:'す',digits:'5627',size:[.170,.100],color:'#ed9fb1',ink:'#181927',sticker:['10','7']},
  van:{region:'川崎',classification:'480',kana:'り',digits:'3726',size:[.330,.165],color:'#17151a',ink:'#ffe535'}
 };
 const strokes=[
 'M12 20Q12 6 24 6Q36 6 36 20V68Q36 82 24 82Q12 82 12 68Z',
 'M7 16L23 6H26V86',
 'M8 23V19Q8 6 23 6Q38 6 38 19Q38 28 31 39L9 77V82H41',
 'M7 24V20Q7 6 22 6Q37 6 37 20V28Q37 43 21 43Q37 43 37 57V68Q37 82 22 82Q7 82 7 68V65',
 'M31 1L5 60V63H46M34 38V87',
 'M41 6H12L10 43Q15 36 25 36Q38 36 38 51V67Q38 82 23 82Q8 82 8 68V65',
 'M37 21Q37 6 23 6Q8 6 8 22V67Q8 82 23 82Q38 82 38 67V55Q38 40 23 40Q8 40 8 55',
 'M7 24V6H40L16 85',
 'M23 43Q8 43 8 27V21Q8 6 23 6Q38 6 38 21V27Q38 43 23 43Q7 43 7 59V67Q7 82 23 82Q39 82 39 67V59Q39 43 23 43',
 'M9 68Q9 82 23 82Q38 82 38 67V22Q38 6 23 6Q8 6 8 22V33Q8 48 23 48Q38 48 38 33'
 ];
 function artwork(id,config){
  const b=id!=='van',c=document.createElement('canvas'),s=b?6:4,W=config.size[0]*1000,H=config.size[1]*1000;
  c.width=W*s;c.height=H*s;const g=c.getContext('2d');g.scale(s,s);g.fillStyle=config.color;g.fillRect(0,0,W,H);
  function txt(t,x,y,h,w,col,style='bold'){
   g.font=style+' '+h+'px "Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(t,x,y,w)
  }
  const num=(n,x,y,w,h)=>{g.save();g.translate(x,y);g.scale(w/46,h/88);g.lineWidth=10.9;g.strokeStyle=config.ink;g.lineJoin='round';g.stroke(new Path2D(strokes[n]));g.restore()};
  g.shadowColor='#0007';g.shadowOffsetY=s*.45;g.shadowBlur=s*.37;
  if(b){
   txt(config.region.split('').join(' '),85,17,16.7,60,config.ink);
   txt(config.kana,22,72,26,23,config.ink);
   [...config.digits].forEach((n,i)=>num(n,37+i*31.6,34,26.4,50));
   g.shadowColor='transparent';g.fillStyle='#fdfdf9';g.fillRect(5.6,22,26.3,32);g.fillStyle='#124884';g.fillRect(6,22.6,25.5,27);
   g.fillStyle='white';g.beginPath();g.arc(18,27.7,4.6,0,Math.PI*2);g.fill();
   txt(config.sticker[0],18,28.3,6.2,7.9,'#16385e');txt('年',25,28,4.1,4.9,'white');txt(config.sticker[1],18,41.6,19.7,17,'#fff');txt('月',27,46,4.3,4.9,'white');txt('自  賠  責',19,52,3.7,24,'#124884')
  }else{
   txt(config.region,109,32,37.8,76,config.ink);
   txt(config.classification,208,32,42,107,config.ink,'900');
   txt(config.kana,36,109,43.5,40,config.ink);
   [...config.digits].forEach((n,i)=>num(n,[64,116,203,256][i],60,45,92));
   g.fillStyle=config.ink;g.fillRect(167,99,24,12)
  }
  const t=new THREE.CanvasTexture(c);t.name='Registration_'+id;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t
 }
 function build(K,id,overrides={}){
  const conf={...spec[id],...overrides},b=id!=='van',[w,h]=conf.size;
  if(!/^\d{4}$/.test(conf.digits))throw Error('Expected four display digits');
  const child=K.group(null,'Registration_'+id);
  child.userData={replaceable:true,kind:id,display:conf};
  const plate=K.mat('Pressed_enamel_'+id,0xffffff,.09,.4,{map:artwork(id,conf),polygonOffset:true,polygonOffsetFactor:-.2,polygonOffsetUnits:-.6}),edge=K.mat('Folded_edge_'+id,id==='gyro'?0x539bb9:b?0xca7387:0x29292d,.33,.35),chrome=K.mat('Plate_screws',0xc6cacf,.85,.21),holder=K.mat('Plate_bracket',0x14151b,.16,.62);
  const W=w/2,H=h/2,R=b?.007:.010,cut=b?.017:0;
  const path=new THREE.Shape();
  path.moveTo(-W+R,-H);path.lineTo(W-R,-H);path.quadraticCurveTo(W,-H,W,-H+R);
  if(!b){
   path.lineTo(W,H-R);path.quadraticCurveTo(W,H,W-R,H);path.lineTo(-W+R,H);
   path.quadraticCurveTo(-W,H,-W,H-R)
  }else{
  path.lineTo(W,H-R-cut);path.quadraticCurveTo(W,H-cut,W-R*.5,H-cut+R*.5);
  if(b)path.lineTo(W-cut-R*.3,H-R*.5);
  path.quadraticCurveTo(W-cut-R,H,W-cut-R*1.6,H);path.lineTo(-W+cut+R*1.6,H);
  path.quadraticCurveTo(-W+cut+R,H,-W+cut+R*.5,H-R*.5);
  if(b)path.lineTo(-W+R*.5,H-cut+R*.5);
  path.quadraticCurveTo(-W,H-cut,-W,H-cut-R);
  }
  path.lineTo(-W,-H+R);path.quadraticCurveTo(-W,-H,-W+R,-H);path.closePath();
  const curveSegments=K.low?2:5,z=b?.0052:.0072;
  const back=new THREE.ExtrudeGeometry(path,{curveSegments,depth:z-.00268,bevelSegments:K.low?1:3,bevelThickness:.0009,bevelSize:.001});
  back.clearGroups();K.mesh(child,'FoldedRegistration',back,b?edge:holder,[0,0,.001]);
  const sheet=new THREE.ShapeGeometry(path,curveSegments),p=sheet.attributes.position,uv=sheet.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
  K.mesh(child,'RegistrationFace',sheet,plate,[0,0,z+.00012]);
  if(!K.low){
   const pts=path.getPoints(5);if(pts.at(-1).distanceTo(pts[0])<1e-6)pts.pop();
   const r=b?.001:.0016;
   // Use straight sections and the sampled corner arcs to preserve the folded outline.
   const shape=new THREE.Shape(pts.map(t=>new THREE.Vector2(t.x*.982,t.y*.966)));
   shape.closePath();const inset=new THREE.Path(pts.map(t=>new THREE.Vector2(t.x*.961,t.y*.929)).reverse());inset.closePath();shape.holes.push(inset);
   const lip=new THREE.ExtrudeGeometry(shape,{depth:r*.6,bevelThickness:r*.32,bevelSize:r*.26,bevelSegments:1});lip.clearGroups();
   K.mesh(child,'Stamped_edge',lip,edge,[0,0,z+.00033])
  }
  for(let side of [-1,1]){
   const x=side*(b?.05:.105),y=b?.034:.062,r=b?.005:.006;
   K.rod(child,'Washer',chrome,[x,y,z+.00035],[x,y,z+.0014],r*1.42,r*1.42,20);
   K.rod(child,'Hex',chrome,[x,y,z+.0014],[x,y,z+.0048],r,r*.96,6);
   if(!K.low)for(let a of [.42,Math.PI/2+.42])K.box(child,'Recess',holder,[r*1.3,r*.21,.00025],[x,y,z+.00487],[0,0,a])
  }
  return child
 }
 function fit(K,p,which,pos,rot=[0,0,0]){
  const id=K.kind||'van',mount=K.group(p,which==='front'?'PlateMountF':'PlateMountR',pos,rot);
  mount.userData={replaceable:true,plateFamily:id};mount.add(build(K,id));return mount
 }
 return {build,spec,fit}
})();
window.fitPlate=PlateStudio.fit;
