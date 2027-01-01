// Station and neighbourhood atlas. Coordinates are metres east / north.
'use strict';
window.Atlas03=({R,edge,district,move,position})=>{
 const $=id=>document.getElementById(id),dialog=$('regionMap'),map=$('areaMap'),ctx=map.getContext('2d');
 const points=window.Trips03,colors=['#142c3d','#496177','#34847f','#f4a354'],labels=['未実装','簡易描画','基本地理データ実装済み','詳細制作済み'];
 const scale=931/20750,X=x=>107+(x+6656)*scale,Y=y=>37+(2048-y)*scale;
 const level=([b,r])=>b&&r?2:1;
 const rank=p=>district.within(p.x,p.y)?3:level(R.tiles[Math.floor(p.x/R.size)+','+Math.floor(p.y/R.size)]||[0,0]);
 let active=points[0],base,mini;
 const stations=points.filter(p=>p.name!=='向ヶ丘遊園'&&!['長沢','菅生','菅生ケ丘'].includes(p.name));
 const path=(c,p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(X(p[i]),Y(p[i+1]));c.stroke()};
 function background(){
  const a=document.createElement('canvas');a.width=map.width;a.height=map.height;const c=a.getContext('2d');
  c.scale(2,2);c.fillStyle=colors[0];c.fillRect(0,0,1100,750);
  for(const {id,i,j} of district.places){
   c.fillStyle=colors[level(R.tiles[id])];c.fillRect(X(i*512),Y((j+1)*512),512*scale+.42,512*scale+.42)
  }
  c.fillStyle=colors[3];c.beginPath();c.moveTo(X(-1024),Y(-1024));
  for(let y=-1024;y<=1024;y+=8)c.lineTo(X(edge(y)),Y(y));
  c.lineTo(X(-1024),Y(1024));c.fill();
  c.lineWidth=.65;c.strokeStyle='#e7f6ff33';
  for(const [w,p,k] of R.roads)if(k===2||w>=8)path(c,p);
  c.lineWidth=.95;c.strokeStyle='#c6f0e8aa';
  for(const line of R.rails)path(c,line);
  c.font='600 15px sans-serif';c.fillStyle='#aed0de';c.fillText('N',52,615);
  c.fillText('2 km',105,673);c.fillRect(40,646,2000*scale,3);
  c.beginPath();c.moveTo(58,620);c.lineTo(53,635);c.lineTo(63,635);c.fill();
  c.font='600 18px sans-serif';
  const offsets={登戸:[9,-15],宿河原:[-35,31],和泉多摩川:[18,-9],向ヶ丘遊園:[-110,27],生田:[-17,-21],読売ランド前:[-85,-22],百合ヶ丘:[-110,-9],新百合ヶ丘:[-112,19],長沢:[-55,-6],菅生:[10,17],菅生ケ丘:[-97,21],武蔵小杉:[-100,12],武蔵中原:[-104,1],武蔵新城:[13,-14],矢向:[-63,0],尻手:[-58,10],川崎:[11,14]};
  for(const p of points){
   let [dx,dy]=offsets[p.name]||[15,1],x=X(p.x),y=Y(p.y);
   c.strokeStyle='#112939';c.lineWidth=4;c.fillStyle='#effaff';c.lineJoin='round';c.strokeText(p.name,x+dx,y+dy);c.fillText(p.name,x+dx,y+dy)
  }
  return a
 }
 function draw(){
  if(!base)base=background();ctx.drawImage(base,0,0);
  ctx.save();ctx.scale(2,2);ctx.strokeStyle='#ffcc7e';ctx.lineWidth=3;path(ctx,active.p);
  for(const p of points){
   ctx.beginPath();ctx.arc(X(p.x),Y(p.y),p===active?10:5,0,7);
   ctx.strokeStyle=p===active?'#fff6da':'#193444';ctx.lineWidth=p===active?3:2;
   ctx.fillStyle=p===active?'#fa762e':rank(p)===3?'#ffc774':'white';ctx.fill();ctx.stroke()
  }
  ctx.restore()
 }
 const byName=n=>points.find(p=>p.name===n);
 function closest(x,y,list=points){
  let p,best=Infinity;
  for(const q of list){const d=Math.hypot(x-q.x,y-q.y);if(d<best){p=q;best=d}}
  return p
 }
 function select(p){
  active=p;$('areaName').textContent=p.name;$('areaState').textContent=labels[rank(p)];
  $('areaTrip').textContent=p.to+'方面　'+(p.meters/1000).toFixed(2)+' km';
  for(const b of $('areaList').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===p.name));
  draw()
 }
 for(const [title,indices] of [['駅前の詳細エリア',[0,17,1]],['小田急線',[19,14,16,15,18]],['南武線',[2,3,4,5,6,7,8,9,10,11,12,13]],['南側の住宅地',[20,21,22]]]){
  const h=document.createElement('h4');h.textContent=title;$('areaList').append(h);
  for(const i of indices){
   const b=document.createElement('button');b.textContent=points[i].name;b.onclick=()=>select(points[i]);$('areaList').append(b)
  }
 }
 function go(name,mode=0){
  const p=byName(name);if(!p||![0,1,2].includes(mode))return false;
  if(dialog.open)dialog.close();
  move(p,mode);return true
 }
 map.onclick=e=>{
  const b=map.getBoundingClientRect();
  select(closest(((e.clientX-b.left)/b.width*map.width/2-107)/scale-6656,2048-((e.clientY-b.top)/b.height*map.height/2-37)/scale))
 };
 const open=()=>{
  if(dialog.open||$('panel').open)return;
  const {x,y}=position();dialog.showModal();select(closest(x,y))
 };
 $('regionButton').hidden=false;$('regionButton').onclick=open;
 $('closeArea').onclick=()=>dialog.close();
 $('regionMap').querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>go(active.name,+b.dataset.visit));
 addEventListener('keydown',e=>{
  if(dialog.open){e.stopImmediatePropagation();if(e.code==='KeyU')dialog.close();return}
  if(e.code==='KeyU'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat){e.stopImmediatePropagation();open()}
 },true);
 function near(x,y){
  const i=Math.floor(x/512),j=Math.floor(y/512),roads=[];
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const [,p,k] of R.lines(a,b).roads)if(k)roads.push({p});
  return Geo.nearest(roads,x,y)
 }
 function inset(c,x,y,yaw,route){
  // Cache the neighbourhood mosaic while moving along the same streets.
  if(!mini||Math.hypot(x-mini.x,y-mini.y)>256){
   const a=document.createElement('canvas');a.width=a.height=560;
   const m=a.getContext('2d');m.fillStyle='#294458';m.fillRect(0,0,560,560);
   m.translate(280,280);m.scale(.25,-.25);m.translate(-x,-y);
   const i=Math.floor(x/512),j=Math.floor(y/512);
   for(let u=i-3;u<=i+3;u++)for(let v=j-3;v<=j+3;v++){
    const g=R.lines(u,v);
    for(const [w,p,k] of g.roads)if(k){
     m.strokeStyle=k===1?'#7e969d':'#c7dadb';m.lineWidth=Math.max(4,w);m.beginPath();
     for(let i=0;i<p.length;i+=2)m.lineTo(p[i],p[i+1]);m.stroke()
    }
   }
   mini={x,y,a}
  }
  c.save();c.fillStyle='#294458';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.translate(c.canvas.width/2,180);c.drawImage(mini.a,-280+(mini.x-x)*.25,-280+(y-mini.y)*.25);
  if(route){c.strokeStyle='#ffac6e';c.lineWidth=4;c.beginPath();for(let i=0;i<route.length;i+=2)c.lineTo((route[i]-x)*.25,(y-route[i+1])*.25);c.stroke()}
  c.rotate(yaw);c.fillStyle='#ff8647';c.strokeStyle='white';c.lineWidth=3;c.beginPath();c.moveTo(0,-19);c.lineTo(12,13);c.lineTo(0,8);c.lineTo(-12,13);c.closePath();c.fill();c.stroke();c.restore()
 }
 return {go,near,closest,open,inset,stations,areas:()=>points.map(({p,...q})=>({...q,status:labels[rank(q)]}))}
};
