'use strict';
// Live LCD textures. Both skins use the same input state. All coordinates are local to the display.
window.makeCluster=function(kind,low,canvasMaterial){
 const bike=kind==='pcx',c=document.createElement('canvas'),W=bike?910:780,H=bike?210:276;
 c.width=W*(low?1:2);c.height=H*(low?1:2);
 const g=c.getContext('2d'),dial=canvasMaterial(c,'DigitalCluster');
 g.scale(c.width/W,c.height/H);dial.map.anisotropy=8;
 const rev=[0x3f,6,91,79,102,109,125,7,127,111];
 function shape(points,col){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()
 }
 function bar(x,y,w,h,col,r=0){
  g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(t,x,y,size,col,align='center',style='bold'){
  g.font=style+' '+size+'px Arial,sans-serif';g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)
 }
 function stroke(points,col,t=2){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=t;g.lineJoin='round';g.lineCap='round';g.stroke()
 }
 function ring(x,y,r,col,t=2,a=0,b=2*Math.PI){g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=col;g.lineWidth=t;g.stroke()}
 function lcd(text,x,y,height,col,wide=.74,align='left',angle=.07){
  let list=String(text).split(''),width=height*wide;
  const advance=d=>width*(d===':'||d==='.'?.43:1.15);
  let start=x-list.reduce((sum,d)=>sum+advance(d),0)*(align==='right'?1:align==='center'?.5:0);
  function seg(x1,y1,x2,y2,on){
   g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1));let m=Math.hypot(x2-x1,y2-y1);
   shape([[.75,0],[6,-6.6],[m-6,-6.6],[m-.75,0],[m-6,6.6],[6,6.6]],on?col:'#a4c1fe0d');g.restore()
  }
  for(let d of list){
   g.save();g.translate(start,y);g.transform(width/78,0,-height*angle/100,height/100,0,0);
   if(d===':'||d==='.'){bar(6,82,13,14,col,2);if(d===':')bar(6,31,13,14,col,2)}
   else{
    const k=rev[d]||0;
    seg(8,7,70,7,k&1);seg(70,7,70,50,k&2);seg(70,50,70,93,k&4);seg(8,93,70,93,k&8);seg(8,50,8,93,k&16);seg(8,7,8,50,k&32);seg(8,50,70,50,k&64)
   }
   g.restore();start+=advance(d)
  }
 }
 function pump(x,y,k,col){
  g.save();g.translate(x,y);g.scale(k,k);
  bar(0,0,12,18,col,1);bar(2,2,8,6,'#172238');bar(-1,17,14,2,col);
  stroke([[12,10],[14,10],[14,15],[18,15],[18,6],[15,3]],col,1.75);g.restore()
 }
 function beam(x,y,col){
  g.beginPath();g.moveTo(x,y-8);g.bezierCurveTo(x+20,y-10,x+20,y+10,x,y+8);g.closePath();g.fillStyle=col;g.fill();
  for(let j=-6;j<8;j+=4)bar(x-13,y+j-1,11,2.3,col)
 }
 const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
 let last='';
 function setSpeed(kmh,night=false,signal='off',pulse=false,state={}){
  const speed=clamp(Math.round(Math.abs(kmh)),0,199),test=!!state.lampTest,blue=!!state.highBeam||test;
  const fuel=clamp(state.fuel??.82,0,1),clock=state.clock||'10:00',odo=clamp(state.odometer??128,0,999999);
  const gear=['P','R','N','D','L'].includes(state.gear)?state.gear:(speed?'D':'P');
  const lit=d=>test||(pulse&&(signal===d||signal==='hazard'));
  const left=lit('left'),right=lit('right'),bars=Math.ceil(fuel*(bike?9:8));
  const distance=bike?odo.toFixed(1):('000000'+Math.floor(odo)).slice(-6);
  const status=[speed,night,clock,bars,distance,blue,test,left,right,gear,!!state.idle,!!state.warning];
  const key=status.join('|');if(key===last)return;last=key;
  const white=night?'#c7e0ff':bike?'#fff4d9':'#f8fbff',black=night?'#030711':'#101520',green='#27ff96',amber='#ffb727',off=night?'#101722':'#252b37';
  g.save();g.clearRect(0,0,W,H);
  if(bike){
   let bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,night?'#060911':'#222939');bg.addColorStop(1,black);
   bar(0,0,W,H,bg);
   const field=g.createLinearGradient(0,0,0,210);field.addColorStop(0,night?'#06132c':'#122457');field.addColorStop(.57,night?'#102759':'#1b3571');field.addColorStop(1,'#0a1632');
   shape([[272,9],[637,9],[639,102],[618,167],[587,194],[324,194],[296,171],[269,102]],field);
   // Silver return along the cluster outline, then two chevron-shaped indicator windows.
   for(let d of [-1,1]){
    g.save();if(d>0){g.translate(910,0);g.scale(-1,1)}
    const on=d<0?left:right;
    stroke([[15,105],[157,105],[189,117],[322,199],[455,199]],'#555e6c',4);
    shape([[37,102],[115,68],[62,101]],on?'#1a7e5a':'#1b3634');
    if(on){g.shadowColor='#00ec76';g.shadowBlur=13}
    shape([[42,96],[162,94],[183,99],[217,125],[222,137],[173,111],[156,107],[40,106]],on?green:night?'#12302e':'#1f4d44');
    stroke([[196,114],[210,124],[201,122],[202,127],[188,116],[196,119],[196,114]],on?'#072f24':'#102b26',2);
    g.restore()
   }
   lcd(clock,287,19,20,white,.63);lcd(speed,531,25,84,white,.731,'right',.016);
   label('km/h',560,104,16,white,'center','bold italic');
   let v=test?amber:off;
   if(test){bar(286,54,78,15,white,3);label('OIL CHANGE',325,62,10,'#183255','center','bold italic')}
   label('E',292,125,14,'#ff5545','left');label('F',612,125,14,white,'left');
   pump(316,99,.85,bars<2?amber:white);
   for(let i=0;i<9;i++){
    let x=306+33.6*i,high=i<bars?(i===0&&bars<2?'#ff5d36':white):'#344363';
    const curve=xx=>128-10*Math.pow((xx-457)/154,2);
    shape([[x,curve(x)],[x+31,curve(x+31)],[x+30,curve(x+30)+14],[x+1,curve(x)+14]],high)
   }
   stroke(Array.from({length:24},(_,j)=>[306+j*13,147-10*Math.pow((306+j*13-457)/154,2)]),white,1.4);
   label('AVG',342,156,11,white,'left','italic bold');lcd('48.0',342,164,17.7,white,.67);label('km/L',396,177,10.5,white,'left');
   label('TOTAL',460,156,11,white,'left','italic bold');lcd(distance,561,164,17,white,.61,'right');label('km',564,177,11,white,'left');
   beam(169,72,blue?'#26beff':off);
   ring(736,65,5,v,3);stroke([[741,65],[755,65],[755,72],[751,72]],v,3);
   ring(725,147,9,v,2,0,5);label('T',725,148,12,v);label('ABS',770,172,9,v);
   ring(770,172,12,v);ring(710,184,9,test||state.idle?green:off);label('A',710,185,13,test||state.idle?green:off);
   stroke([[192,187],[192,180],[197,180],[197,177],[207,177],[211,181],[215,181],[215,190],[201,190],[201,187],[192,187]],test||state.warning?amber:off,2.8)
  }else{
   const background=g.createLinearGradient(0,0,0,H);background.addColorStop(0,'#050609');background.addColorStop(.52,night?'#080e17':'#101318');background.addColorStop(1,'#030409');
   bar(0,0,W,H,background,28);
   label(gear,168,51,46,white);
   if(blue)beam(298,48,'#2aaaff');
   if(test||state.warning){ring(495,49,16,amber,3);label('!',495,50,22,amber)}
   for(let d of [-1,1]){
    g.save();if(d>0){g.translate(W,0);g.scale(-1,1)}
    if(d<0?left:right)shape([[217,48],[243,30],[243,41],[261,41],[261,55],[243,55],[243,66]],green);g.restore()
   }
   label(speed,414,126,117,white,'center','italic 800');label('km/h',425+g.measureText(String(speed)).width/2,155,21,white,'left','italic bold');
   label('F',43,99,23,white);label('E',43,218,23,white);label('H',715,99,23,white);label('C',715,218,23,white);
   stroke([[44,117],[31,117],[31,198],[44,198]],white,4);stroke([[729,96],[744,96],[744,218],[730,218]],white,4);
   for(let j=0;j<8;j++){bar(53,199-j*13.3,11,11,j<bars?(j===0&&bars===1?amber:white):off,2);bar(726,193-j*13.2,9,11,j<4?white:j===7?'#ff5131':off,1)}
   pump(82,148,1.58,bars<2?amber:white);stroke([[693,141],[693,163],[687,168],[690,175],[697,175],[700,168],[695,163]],white,4);
   stroke([[671,185],[677,182],[685,185],[693,182],[701,185],[709,182]],white,3);
   let l=g.createLinearGradient(206,0,574,0);l.addColorStop(0,'#14161c');l.addColorStop(.5,'#adb6c6');l.addColorStop(1,'#14161c');bar(206,206,368,2.2,l);
   label('ODO',303,234,16,white);label(distance,397,234,24,white);label('km',459,235,17,white,'left')
  }
  g.restore();dial.map.needsUpdate=true;dial.userData.readout={speed,night,clock,bars,distance,blue,test,left,right,gear}
 }
 setSpeed(0);
 return {dial,setSpeed}
};
