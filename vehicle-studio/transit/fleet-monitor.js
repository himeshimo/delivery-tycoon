/* Original passenger display graphics. All fonts are provided by the host OS. */
'use strict';
window.FleetMonitor=(()=>{
 const operators={kawasaki:'川崎市バス',tokyu:'東急バス',odakyu:'小田急バス',takushoku:'北海道拓殖バス'};
 function draw(canvas,operator,service={},requested=false){
  if(!Object.hasOwn(operators,operator))return false;
  const c=canvas.getContext('2d');
  c.save();c.scale(canvas.width/800,canvas.height/420);
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function line(value,x,y,width,size,color='#fff',align='left'){
   c.font='bold '+size+'px "Yu Gothic UI",Meiryo,sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(value??''),x,y,width);
  }
  const next=service.nextStop||'―',dest=service.destination||'―',route=service.routeNumber||'',clock=service.clock||'';
  const via=Array.isArray(service.via)?service.via.join('・'):(service.via||'');
  const fare=service.fare==null?'':String(service.fare)+' 円';
  const waiting=service.departureMinutes!=null;
  rect(0,0,800,420,'#131a1e');
  if(operator==='kawasaki'){
   rect(0,0,800,339,'#0b407a');rect(20,73,760,3,'#73bad7');line('次は　NEXT STOP',28,43,550,34);
   line(next,400,166,740,89,'white','center');line(service.nextStopEn,400,263,740,41,'#cfeaff','center');
   line(route+'　'+dest+' 行',26,377,470,36);line(clock,778,377,155,34,'white','right');
  }else if(operator==='tokyu'){
   rect(0,0,800,24,'#dc272b');rect(16,42,120,67,'#178049');line(route,76,76,110,39,'white','center');
   line(via?via+' 経由':dest+' 行',155,76,625,38);
   line(waiting?'このバスの行先':'次に停まります',400,160,680,32,'#c5d4dd','center');
   line(waiting?dest:next,400,230,746,83,'white','center');rect(0,325,800,3,'#d33632');
   const departure=Number(service.departureMinutes)>0?'あと'+service.departureMinutes+'分で発車します':'発車待ち';
   line(waiting?departure:dest+' 行',24,374,570,34,'#ffab47');line(clock,775,374,150,35,'white','right');
  }else if(operator==='takushoku'){
   rect(0,0,800,420,'#162e54');line(next,22,39,720,47);rect(16,79,760,3,'#7897c0');
   const fares=Array.isArray(service.fares)?service.fares.slice(0,12):[];
   for(let i=0;i<12;i++){const x=18+(i%4)*124,y=98+Math.floor(i/4)*85,v=fares[i];
    rect(x,y,120,80,'#233c60');if(v){line(v.ticket??i+1,x+8,y+16,105,23,'#ffd55a');line(v.amount??v.fare,x+106,y+51,98,38,'#fff','right')}}
   line('行先',546,132,226,23,'#ffdb75');line(dest,546,177,235,35);
   line(via,546,236,238,25);line('整理券番号をご確認ください',20,382,555,27);
  }else{
   rect(0,56,800,259,'#171810');line('つぎは',38,122,232,41,'#f39432');line(next,395,219,735,77,'#f9a338','center');
   for(let x=0;x<800;x+=5)rect(x,56,1,259,'#22201c');
   for(let y=56;y<315;y+=5)rect(0,y,800,1,'#22201c');
   line(route+'　'+dest+' 行',26,373,530,32,'#edb156');
  }
  if(fare&&operator!=='takushoku'){line(fare,773,30,150,23,'#ffe298','right')}
  if(requested){rect(492,341,297,65,'#aa3227');line('次 とまります',641,375,268,35,'white','center')}
  c.restore();return true;
 }
 return {operators,draw};
})();
