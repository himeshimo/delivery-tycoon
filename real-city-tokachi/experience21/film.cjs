// Frame-stepped gameplay capture; no external footage, HUD-free 24 fps.
const qa=require('../vehicle20/test.cjs'),{run,visit,wait,ev,open}=qa;
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
run(async()=>{
 await open();
 const out=qa.dir,frames=path.join(out,'frames');fs.mkdirSync(frames,{recursive:true});
 await qa.page.setViewportSize({width:1280,height:720});
 await wait(450);
 await ev(()=>{
   renderer.setAnimationLoop(null);
   window.paper=document.createElement('canvas');paper.width=1280;paper.height=720
 });
 const scenes=[
  ['airJal','03','搭乗橋と駐機機','JAL   /   737-800',0.5],
  ['airAna','03','スポット 3','ANA   /   737-800',.55],
  ['airPush','02','プッシュバック','PUSHBACK',3.1],
  ['airTaxi','17','平行誘導路','TAXI',1],
  ['airRise','17','離陸滑走','TAKEOFF',2.5],
  ['airDeck','3F','展望ホール','OBSERVATION',2.4],
  ['airLand','17','最終進入','LANDING',2.4],
  ['airReturn','02','スポットへ帰着','RETURN',2],
  ['rail','K31','帯広駅','KIHA 261',1],
  ['railBoard','K31','扉閉・発車','DEPARTURE',1.6],
  ['railSeat','K31','札内方面　車窓','NEMURO LINE',1]
 ];
 let i=0;
 for(const [id,no,title,en,rate] of scenes){
   await ev(id=>{
     V20.visit(id);
     if(id==='railSeat')for(let i=0;i<1160;i++)advanceTokachi17(.05);
     if(id==='railBoard')for(let i=0;i<351;i++)advanceTokachi17(.05);
     for(let i=0;i<5;i++)engine17.draw()
   },id);
   await wait(420);
   for(let j=0;j<72;j+=6){
     const batch=await ev(({id,no,title,en,rate,j})=>{
       const batch=[],ctx=paper.getContext('2d');
       for(let k=0;k<6;k++){
         const t=(j+k)/72;
         if(['airJal','airAna','rail'].includes(id))S.yaw+=.002;
         if(id==='railSeat'&&j+k===0)S.yaw-=.72;
         if(id==='railSeat')S.yaw-=.003;
         advanceTokachi17(rate/24);
         engine17.draw();
         ctx.drawImage(dom,0,0,1280,720);
         const g=ctx.createLinearGradient(0,552,0,720);
         g.addColorStop(0,'#06172100');g.addColorStop(1,'#061721ed');
         ctx.fillStyle=g;ctx.fillRect(0,552,1280,168);
         ctx.fillStyle='#70f5c6';ctx.fillRect(48,602,4,66);
         ctx.font='bold 32px "Yu Gothic UI"';ctx.fillStyle='#fff';ctx.fillText(title,72,630);
         ctx.font='600 19px "Segoe UI"';ctx.fillStyle='#98f4da';ctx.fillText(no+'     /     '+en,74,665);
         ctx.fillStyle='#fff';ctx.fillText('REAL CITY     /     TOKACHI    0.2.1',927,641);
         ctx.fillStyle='#d9e8eb';ctx.font='14px "Segoe UI"';ctx.fillText('© OpenStreetMap contributors   ·   GSI Japan',927,667);
         batch.push(paper.toDataURL('image/jpeg',.925).split(',')[1]);
       }
       return batch
     },{id,no,title,en,rate,j});
     for(const raw of batch)fs.writeFileSync(path.join(frames,String(i++).padStart(4,'0')+'.jpg'),Buffer.from(raw,'base64'))
   }
   console.log(id,i)
 }
 const result=spawnSync('ffmpeg',['-v','error','-y','-framerate','24','-i',path.join(frames,'%04d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',path.join(out,'TOKACHI-0.2.1.mp4')],{windowsHide:true,stdio:'inherit'});
 if(result.status!==0)throw Error('ffmpeg '+result.status)
})
