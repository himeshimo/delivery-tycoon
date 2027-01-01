// Full-image lettering, never a font or an external URL. See docs/signage.md.
'use strict';
window.Signage=(()=>{
 const specs={
  seven:['7-ELEVEN','#fffcf4','#00836a','#f28c25','#107452'],
  family:['FamilyMart','#fafdfb','#0869b1','#009b59','#0064ad'],
  lawson:['LAWSON','#0966ac','#ffffff','#f5f9f8','#ee3a57'],
  kfc:['KFC','#b31c32','#fffaf3'],
  mcd:['McDonald’s','#292624','#fffdfa'],
  yoshi:['吉野家','#f88714','#221d17'],
  matsu:['松 屋','#ffda24','#143053'],
  gusto:['ガスト','#bc262c','#fffbea'],
  life:['ライフ','#c32835','#fffdf2'],
  bamiyan:['バーミヤン','#fff3dc','#bc203e'],
  coffee:['珈琲館','#34231e','#fff4df']
 };
 const source=/* COMPILED SIGNS */{};
 const images=Object.create(null);
 const ready=Promise.all(Object.entries(source).map(([key,str])=>{
  const im=new Image;im.src='data:image/png;base64,'+str;images[key]=im;return im.decode()
 }));
 function paint(c,key,w,h){
  const im=images[key];if(!im?.naturalWidth)return false;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(im,0,0,w,h);c.restore();return true
 }
 function stationKey(name,prefix,bg){
  if(/宿河原/.test(name))return 'jrShuku';
  if(/向[ヶケ]丘遊園/.test(name))return 'odYuen';
  if(/登戸/.test(name)){
   if(name.includes('↑'))return 'jrGuide';
   if(prefix==='小田急')return 'odNoborito';
   return bg?'jrGate':'jrNoborito'
  }
 }
 return {specs,paint,stationKey,ready,keys:Object.keys(source)}
})();
