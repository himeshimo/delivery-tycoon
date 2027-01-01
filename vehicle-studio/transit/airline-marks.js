'use strict';
// Independent editable outlines on a 100-unit cap-height grid, separate from airframe paint.
window.TransitAirMarks=(()=>{
 const glyph={
  J:[77,'M53 0H77V61Q77 100 39 100H0L5 78H31Q52 78 53 57Z'],
  A:[106,'M0 100L43 0H69L106 100H78L71 79H38L47 59H65L54 25L25 100Z'],
  P:[87,'M0 100V0H54Q88 0 87 34Q86 65 51 65H25V100ZM25 21V44H49Q61 44 61 32Q61 21 49 21Z'],
  N:[99,'M0 100V0H28L73 66V0H99V100H70L26 35V100Z'],
  I:[26,'M0 0H26V100H0Z'],
  R:[93,'M0 100V0H54Q87 0 87 32Q87 52 66 61L93 100H61L37 65H26V100ZM26 21V44H48Q60 44 60 32Q60 21 48 21Z'],
  L:[76,'M0 0H26V79H76V100H0Z'],
  E:[80,'M0 0H80V21H26V39H71V60H26V79H80V100H0Z'],
  S:[88,'M83 7L77 28Q61 19 45 20Q30 20 30 28Q30 34 51 40Q85 50 85 68Q85 101 42 101Q17 101 0 91L9 71Q27 81 43 81Q58 81 58 72Q58 66 36 59Q3 51 3 30Q3 -1 47 -1Q66 -1 83 7Z']
 };
 function word(c,text,x,y,w,h,color,slant=.27){
  const advances=[...text].map(ch=>ch===' '?43:glyph[ch][0]+6),width=advances.reduce((a,b)=>a+b,0)+slant*100;
  c.save();c.translate(x,y);c.scale(w/width,h/100);c.transform(1,0,-slant,1,slant*100,0);c.fillStyle=color;
  [...text].forEach((ch,i)=>{if(ch!==' ')c.fill(new Path2D(glyph[ch][1]),'evenodd');c.translate(advances[i],0)});c.restore()
 }
 function ana(c,x,y,w,h,white,tabs){
  c.save();c.translate(x,y);c.scale(w/(tabs?480:363),h/100);c.fillStyle=white?'#fff':'#173b82';
  const a='M0 100L67 0H97L114 100H84L74 20L38 77H73L76 92H28L23 100Z';
  c.fill(new Path2D(a));c.fill(new Path2D('M121 100L144 0H173L201 71L218 0H245L222 100H192L164 30L147 100Z'));
  c.save();c.translate(244,0);c.fill(new Path2D(a));c.restore();
  if(tabs){c.fill(new Path2D('M367 100L417 0H469L419 100Z'));c.fillStyle='#00addc';c.fill(new Path2D('M422 100L472 0H480L430 100Z'))}c.restore()
 }
 function draw(g,w,h,id,key){
  if(key==='detail'){g.fillStyle='#293642';g.textAlign='center';g.font='600 '+Math.round(h*.55)+'px sans-serif';g.fillText('BOEING 737-800',w/2,h*.72,w*.89);return}
  if(key==='flag'){g.fillStyle='#b71132';g.beginPath();g.ellipse(w/2,h/2,w*.28,h*.40,0,0,Math.PI*2);g.fill();return}
  if(key==='slogan'){g.fillStyle='#1a3557';g.textAlign='center';g.font='italic 500 '+Math.round(h*.68)+'px sans-serif';g.fillText('Inspiration of JAPAN',w/2,h*.74,w*.90);return}
  const local=window.VehicleLocalMarks?.[id+'Word'];
  if(local && !['tail','winglet'].includes(key)){g.drawImage(local,w*.035,h*.11,w*.93,h*.78);return}
  if(id==='jal'){
   if(key==='tail'){
    if(window.VehicleLocalMarks?.crane){g.drawImage(VehicleLocalMarks.crane,w*.06,h*.06,w*.88,h*.88);return}
    g.fillStyle='#b91b35';g.beginPath();g.ellipse(w/2,h/2,w*.44,h*.44,0,0,Math.PI*2);g.fill();
    word(g,'JAL',w*.19,h*.36,w*.62,h*.29,'#fff');return
   }
   word(g,key==='winglet'?'JAL':'JAPAN AIRLINES',w*.035,h*.11,w*.93,h*.78,key==='winglet'?'#ad2031':'#20242a');return
  }
  const white=key==='tail'||key==='winglet';
  if(key==='tail'){g.save();g.translate(w/2,h/2);g.rotate(-.28);ana(g,-w*.40,-h*.16,w*.80,h*.32,true,false);g.restore()}
  else ana(g,w*.045,h*.14,w*.91,h*.72,white,!white)
 }
 return {draw}
})();