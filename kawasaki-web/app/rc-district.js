import {shopSheet,cellUV} from "./shops.js?v=90";
import {signFaces} from "./rc-shop-faces.js";
const signs = signFaces({"1605/5/0":"family","1605/5/4":"gusto","851/8/0":"lawson","3549/0/0":"lawson","3237/3/0":"family","9766/3/0":"seven","5631/7/0":"mcd","6975/6/0":"family"});
import "./rc-shops.js";
const buildings={"1605":[8.4,[-9586.34,6791.13,-9587.04,6786.53,-9604.24,6789.13,-9603.44,6793.73,-9599.34,6798.43,-9599.94,6799.63,-9587.04,6806.63,-9587.74,6797.23,-9591.64,6791.93]],"1966":[27.1,[-9597.54,6812.23,-9596.64,6810.43,-9595.54,6810.93,-9592.64,6805.53,-9601.44,6800.83,-9605.34,6808.13]],"1194":[25.7,[-9606.0695,6828.5976,-9606.64,6826.53,-9604.54,6827.73,-9597.04,6813.73,-9605.44,6809.23,-9615.34,6827.53,-9613.84,6828.33,-9609.94,6827.03,-9609.2721,6829.3976,-9609.0719,6829.5976,-9608.74,6830.23,-9608.14,6830.43,-9607.54,6830.43,-9606.84,6830.23,-9606.44,6829.73,-9606.0695,6828.9976]],"2149":[7.6,[-9607.14,6832.13,-9614.44,6828.33,-9616.24,6831.73,-9614.94,6832.43,-9615.64,6833.63,-9609.64,6836.83]],"3549":[10.4,[-8236.78,6672.71,-8222.68,6670.61,-8222.68,6671.11,-8213.28,6669.81,-8215.08,6658.21,-8224.58,6659.51,-8224.38,6660.41,-8239.38,6662.81,-8238.18,6672.11]],"3237":[9.7,[-8189.49,6661.18,-8191.29,6643.68,-8206.69,6645.28,-8204.79,6662.88]],"9766":[3.8,[-8069.42,6835.12,-8072.12,6822.82,-8086.52,6825.92,-8083.82,6838.22]],"6975":[25.3,[-8961.97,7138.03,-8956.67,7133.73,-8955.17,7135.63,-8950.77,7132.13,-8952.07,7130.53,-8945.97,7125.63,-8953.07,7116.83,-8968.47,7130.83,-8963.763,7135.7997]],"5631":[19.8,[-9147.7081,7416.4017,-9140.8026,7413.4017,-9140.21,7413.17,-9141.61,7409.87,-9142.31,7409.97,-9149.91,7392.47,-9148.71,7391.97,-9152.61,7383.47,-9168.21,7389.87,-9170.01,7394.07,-9167.31,7400.47,-9168.61,7401.07,-9166.21,7406.47,-9161.21,7404.27,-9163.71,7398.67,-9158.21,7396.27,-9149.21,7417.07]],"942":[31.9,[-9554.629,6748.497,-9558.3319,6750.897,-9561.6,6752.9,-9565.3,6747.2,-9567.7,6750.5,-9573.4,6754.1,-9574.8,6751.9,-9589.7,6761.3,-9586.6,6766.2,-9588.7,6767.6,-9588.1,6771.5,-9583.4,6778.9,-9586.3,6780.5,-9584.7,6790.3,-9577.6,6788.8,-9563.7,6810.7,-9526.5,6787.2,-9552.1,6746.9]],"851":[27.6,[-9495.5,6755.7,-9505.6,6745.5,-9506.5,6746.2,-9516.3,6733.3,-9526.6,6741.0,-9505.8,6768.4,-9501.4,6765.0,-9504.2,6761.4,-9501.6,6758.3]]};
'use strict';
// Ground-facing adaptations on the unchanged PLATEAU shells. See docs/stores.md.
// Geographic selection © OpenStreetMap contributors (ODbL 1.0), PLATEAU.
// Full-sign PNGs and palette are in signage.js. Replace them with tools/sign-build.cjs.
const Storefronts=(()=>{
 const skip=new Set();
 const brands=window.Signage.specs;
 const views=[
  {name:'向ヶ丘遊園・南口の店舗街',camera:[-389,62,-2.8,.1]},
  {name:'向ヶ丘遊園・松屋とガスト',camera:[-382,46,-2.59,.17]},
  {name:'向ヶ丘遊園・吉野家とマクドナルド',camera:[-385,54,-1.81,.21]},
  {name:'向ヶ丘遊園・ライフ',camera:[-355,54,2.85,.13]},
  {name:'登戸・多摩沿線道路',camera:[36,608,.6,.07]},
  {name:'登戸・駅前のコンビニ',camera:[146,471,2.41,.07]},
  {name:'向ヶ丘遊園・ローソン',camera:[-292,3,-2.47,.21]},
  {name:'登戸・駅東のコンビニ',camera:[236,346,.55,.08]},
  {name:'宿河原・駅前のローソン',camera:[979,-90,-2.34,.095]},
  {name:'宿河原・駅前のファミリーマート',camera:[995,-95.9,2.365,.05]},
  {name:'宿河原・多摩沿線道路のセブン',camera:[1118,85.8,2.69,.037]}
 ];
 // Shared atlas. Lower half contains original shop window reflections, light
 // strips, product rows and small counter cards. Nothing loaded at runtime.
 function atlas(T){
  const canvas=document.createElement('canvas'),C=canvas.getContext('2d',{alpha:false});
  const size=canvas.width=canvas.height=2048;const cells={};
  function tile(name,x,y,w,h,draw){
   const pad=5;cells[name]=[(x+pad)/size,1-(y+h-pad)/size,(x+w-pad)/size,1-(y+pad)/size];
   C.save();C.translate(x,y);C.beginPath();C.rect(0,0,w,h);C.clip();draw(w,h);C.restore()
  }
  function rect(x,y,w,h,col){C.fillStyle=col;C.fillRect(x,y,w,h)}
  function type(str,x,y,h,width,col,serif=false){
   C.fillStyle=col;C.font='bold '+h+'px '+(serif?'"Yu Mincho",serif':'"Segoe UI","Yu Gothic UI","Hiragino Sans",sans-serif');
   C.textBaseline='middle';C.textAlign='center';C.fillText(str,x,y,width)
  }
  // 12 slots in the top 864 pixels. Both sides of an illuminated box use the
  // same PNG entry, with mirrored mesh orientation (not mirrored lettering).
  function stamp(key,w,h){
   if(!Signage.paint(C,key,w,h))throw Error('Undecoded sign image: '+key)
  }
  Object.keys(brands).forEach((key,i)=>tile(key,i%2*1024,Math.floor(i/2)*144,1024,144,(w,h)=>stamp(key,w,h)));
  ['life','family','lawson','seven','matsu','mcd'].forEach((k,i)=>{
   const id=k+'Mark';tile(id,1024+i*170,720,170,144,(w,h)=>stamp(id,w,h))
  });
  const sw=['#e8d59c','#feeeab','#d22b2c','#cfeced','#ffffff','#88bc7d','#d39545','#cb725b','#d6b44a'];
  for(let i=0;i<8;i++) tile('glass'+i,i%4*512,864+Math.floor(i/4)*490,512,490,(w,h)=>{
   const shop=i<=2,warm=i===3||i===4,door=i===7;
   let bg=C.createLinearGradient(0,0,0,h);
   bg.addColorStop(0,warm?'#1f2424':'#172431');bg.addColorStop(.4,warm?'#805846':shop?'#4f6465':'#4b6273');bg.addColorStop(1,warm?'#301e1c':'#1b2a31');
   rect(0,0,w,h,bg);
   if(shop||warm||door){
    // Perspective suggestion, not a traversable interior.
    for(let j=0;j<3;j++){
     rect(31+i*9,62+j*43,335-j*70,10-j*2,warm?'#ffe4b199':'#fffbddc5');
     rect(17,82+j*43,480,6,'#14212644')
    }
    rect(39,171,19,239,'#14242799');rect(380,167,14,242,'#14242790');
    if(shop){
     for(let j=0;j<4;j++){
      const baseY=264+j*52;
      for(let k=0;k<20;k++){
       let a=(i*11+k**2*17+7*j*k+13*j)%sw.length,h=15+a*3;
       rect(k*24+14,baseY-h,19,h,sw[a]+'b0');rect(k*24+18,baseY-h-4,10,4,'#ffffdfa7')
      }
      rect(0,baseY,w,6,'#f7e0c2c0');rect(0,baseY+6,w,6,'#0f182480')
     }
    }else if(warm){
     // Pendant lights, silhouettes of tables and variable chair backs.
     let x=i===3?135:358;
     rect(x-2,0,4,125,'#191c1e');rect(x-45,123,90,20,'#ffc675');
     rect(x-39,139,78,13,'#fff2ba');
     rect(0,330,w,17,'#412d24');rect(0,327,w,5,'#bd8c58');
     for(let k=0;k<3;k++){
      const x=k*157+36+i*2;rect(x,303,87,12,'#3e2521');rect(x,310,7,113,'#312324');rect(x+80,310,7,113,'#312324')
     }
     rect(0,393,w,119,'#321e1d');for(let k=0;k<16;k++)rect(32*k,399,26,112,'#644237')
    }
   }
   for(let k=0;k<6;k++)rect(k*92,120+((k*17+i*93)%130),78,350,'#2f45604c');
   C.fillStyle='#f0ffff1a';C.beginPath();C.moveTo(220-i*24,0);C.lineTo(452-i*24,0);C.lineTo(151-i*24,h);C.lineTo(-81-i*24,h);C.closePath();C.fill();
   let g=C.createLinearGradient(0,0,0,h);g.addColorStop(0,'#080f1aa0');g.addColorStop(.28,'#aaceee33');g.addColorStop(.7,'#254a6108');g.addColorStop(1,'#17232ab0');rect(0,0,w,h,g);
   if(door){rect(0,222,w,23,'#f4ecd9ba');rect(0,234,w,6,'#a9b7b890')}
  });
  ['お弁当','おにぎり','お持ち帰り','定 食','本日のおすすめ','珈 琲','ATM','B1F  ↓'].forEach((word,i)=>{
   tile('card'+i,i*256,1844,256,204,(w,h)=>{
    C.scale(1,.91);h=224;
    const bg=['#196b98','#248866','#b02036','#a14320','#d13c41','#65432a','#cb2751','#e5851d'][i];
    rect(0,0,w,h,'#fffaeb');rect(9,9,w-18,h-18,bg);
    if(i<6){
     type(word,128,46,32,216,'#ffffea');
     if(i===2){
      C.fillStyle='#f7b559';C.beginPath();C.ellipse(127,129,72,44,0,0,7);C.fill();
      rect(51,129,152,8,'#64a73e');rect(55,137,146,8,'#ffba1c');rect(55,145,146,17,'#744129');rect(61,162,133,15,'#f7b559')
     }else{
      C.fillStyle='#ffffec';C.beginPath();C.ellipse(127,140,84,48,0,0,7);C.fill();
      for(let j=0;j<8;j++){
       C.fillStyle=sw[(i*3+j*7)%sw.length];C.beginPath();C.ellipse(125+43*Math.cos(j*2.2),139+19*Math.sin(j*2.2),24,12,j,0,7);C.fill()
      }
     }
    }else type(word,128,106,69,202,'#fffdf3')
   })
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  signs.fill(map,cells,shopSheet(),cellUV);
  return {map,cells}
 }
 function create({T,scene,H,buildings,land}){
  const {map,cells}=atlas(T),{min,max,round,hypot}=Math;
  const solid=new T.MeshStandardMaterial({roughness:.72,metalness:.07}),lights=new T.MeshBasicMaterial({map});
  // Signs have their own luminance response. Sharper text at oblique angles
  // remains mipmapped. A very short halo is restricted to the illuminated band.
  const exposure={value:0};
  lights.onBeforeCompile=shader=>{
   shader.uniforms.signNight=exposure;
   shader.fragmentShader='uniform float signNight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    if(signNight>0.){
     if (vMapUv.y>.578125) {
      vec2 dx=vec2(.0015,0.),dy=dx.yx;
      vec3 glow=texture2D(map,vMapUv-dx).rgb + texture2D(map,vMapUv+dx).rgb
               +texture2D(map,vMapUv-dy).rgb + texture2D(map,vMapUv+dy).rgb;
      diffuseColor.rgb=diffuseColor.rgb*1.15+glow*.026;
     }else{
      diffuseColor.rgb*=vec3(1.02,.87,.71);
     }
    }`)
  };
  const cube=new T.BoxGeometry(),zones=[],M=new T.Matrix4,V=T.Vector3,clr=new T.Color;
  let bucket;
  skip.clear();
  function zone(x,y){
   x=(x-9195.494)/.9992113793544003; y=(y+6767.95)/.9999930320398419;bucket={x,y,boxes:[],pos:[],uv:[],ix:[],meshes:[]};zones.push(bucket)}
  // A clockwise footprint, viewed FROM the public side. Local +x runs from the
  // end vertex to the start, +z projects out from the facade, +y is height.
  function face(id,i,offset=0,width=Infinity){
   const row=buildings[id],p=row[1],k=i*2,j=(k+2)%p.length;
   const dx=p[k]-p[j],dy=p[k+1]-p[j+1],L=hypot(dx,dy),u=dx/L,v=dy/L;
   const W=min(L-offset,width),X=p[j]+(offset+W*.5)*u,Y=p[j+1]+(offset+W*.5)*v;
   const ground=H(X+v*.28,Y-u*.28),top=land.foundation(p).datum+row[0]-ground;
   skip.add(p);
   const opening=({1605:5,3549:11,3237:11,9766:11,6975:11,5631:11})[id] || (id===851&&i===8?5:0);
   const faceOffset=.037;
   function point(x,y,z){z+=faceOffset;return [X+x*u+z*v,ground+y,-Y-x*v+z*u]}
   function box(x,y,z,w,h,d,color){
    if(min(w,h,d)<=0)return;
    M.makeRotationY(Math.atan2(v,u));M.scale(new V(w,h,d));M.setPosition(...point(x,y,z));
    bucket.boxes.push([M.clone(),color])
   }
   // A single indexed sheet per region for all illuminated faces.
   function panel(key,x,y,z,w,h,trim=false){
    const [left,b,right,t]=cells[key],i=bucket.pos.length/3,a=w*.5,c=h*.5;
    const l=trim?left+(right-left)*.018:left,r=trim?left+(right-left)*.063:right;
    for(const q of [[x-a,y-c],[x+a,y-c],[x+a,y+c],[x-a,y+c]])bucket.pos.push(...point(...q,z));
    bucket.uv.push(l,b,r,b,r,t,l,t);bucket.ix.push(i,i+1,i+2,i,i+2,i+3)
   }
   function fascia(key,x,y,w,h,d=.42,printW=w){
    if(signs.front(id,i,y,key))return;
    const color=brands[key][1];
    box(x,y,d*.5,w,h,d,color);box(x,y+h*.5,d*.5,w,.045,d+.03,0xb3b7b3);
    box(x,y-h*.5,d*.5,w,.064,d+.03,0x4b4c4a);
    if(printW)panel(key,x,y,d+.014,printW,h-.035);
    if(printW<w){
     let size=(w-printW)*.5;
     for(const side of [-1,1]){
      const cx=x+side*(size+printW)*.5;
      // Extend the stripe texture itself so unlettered side panels match at night.
      if(key==='family'||key==='lawson'||key==='seven')panel(key,cx,y,d+.014,size,h-.035,true);
     }
    }
   }
   // Parallel to the road, a perpendicular blade, or a high pole cabinet.
   // Both sides face approaching traffic. All lengths are in metres.
   function cabinet(brand,x,y,size,mount='blade',reach=.18){
    const pole=mount==='pole',key=brand+'Mark',d=pole?reach:size*.5+reach;
    signs.cabinet(id,i,brand,pole,point(x,y,d));
    const [l,b,r,t]=cells[key],side=size*.472,z=d;
    if(pole){
     box(x,y*.5-.05,z,.132,y+.24,.136,0x656a71);
     box(x,.14,z,.272,.46,.27,0x7f8588);
     for(const a of [.57,.81])box(x,a,z,.145,.08,.149,0xe6cf7c)
    }else for(const a of [-1,1])box(x,y+a*size*.305,d/2,.088,.092,d,0x485056);
    box(x,y,z,.145,size,size,0x4b5157);
    for(const sideSign of [-1,1]){
     const a=x+sideSign*.083,from=z+side*sideSign,to=z-side*sideSign;
     const i=bucket.pos.length/3;
     for(const [Y,Z] of [[-side,from],[-side,to],[side,to],[side,from]])bucket.pos.push(...point(a,y+Y,Z));
     bucket.uv.push(l,b,r,b,r,t,l,t);bucket.ix.push(i,i+1,i+2,i,i+2,i+3);
     }
    for(const Y of [-1,1])box(x,y+Y*size*.478,z,.17,.035,size+.026,0x999c9c)
   }
   function bays(x,y,w,h,style,door=-1,pitch=1.55,posters=[],frame=0x434e50){
    if(opening && (y<.5||id===1605)) {
     if(w>opening+.05)for(const side of [-1,1]){
       const span=(w-opening)/2;
       box(x+side*(opening+span)/2,y+h/2,.048,span,h,.109,frame);
     }
     return;
    }
    const n=max(1,round(w/pitch)),s=w/n;
    const bottom=y<.25?-.47:y;
    box(x,(bottom+y+h)*.5,.042,w,y+h-bottom,.11,frame);
    for(let a=0;a<n;a++){
     const cx=x+(a+.5-n*.5)*s,entry=a===door;
     const low=entry?-.10:y+.18;
     panel('glass'+(entry?7:style===0?(a+id)%3:style+(a+id)%2),cx,(low+y+h)*.5,.109,s-.068,y+h-low-.08);
     if(entry){
      box(cx,y+h*.5,.155,.048,h,.07,frame);
      for(let side of [-1,1])box(cx+side*.117,y+1.17,.22,.037,.48,.072,0xc2c5bf);
      box(cx,y+h-.28,.139,s,.142,.12,frame);
      box(cx,-.025,.186,s,.19,.32,0x8e908f)
     }else{
      if(posters.length&&a%2===0&&posters[(a/2)%posters.length]!=null){
       panel('card'+posters[(a/2)%posters.length],cx,y+.93,.133,s*.53,min(.82,h*.38))
      }
      box(cx,y+.2,.12,s,.105,.09,0x898886);
     }
     box(cx+s*.5,y+h*.5,.137,.058,h,.075,frame)
    }
    box(x,y+h*.80,.144,w,.046,.053,frame);
    box(x,y+h,.147,w,.11,.09,frame)
   }
   function surround(x,y,w,h,col=0x928982){
    if(opening)return;
    const base=y>0?y-.15:y-.46;
    box(x,(h+base)*.5,.008,w,h-base,.09,col);
    for(let side of [-1,1])box(x+side*(w*.5-.127),(h+base)*.5,.103,.25,h-base,.27,col);
   }
   function awning(x,y,w,d,col=0x585956){
    box(x,y,d*.5,w,.175,d,col);box(x,y-.1,d-.04,w,.095,.086,0x363937);
    for(let i=0,n=round(w/2);i<n;i++)box(x+(i+.5-n*.5)*w/n,y-.091,d*.73,.41,.025,.112,0xfff3d1)
   }
   function card(i,x){
    box(x,.66,.418,.63,1.22,.085,0x303435);box(x,.032,.413,.69,.16,.35,0x444646);
    panel('card'+i,x,.87,.469,.585,.74)
   }
   function mini(key,door,signWidth=W,posters=[0,6,1]){
    surround(0,0,W,3.85,0x9c9891);bays(0,0,W-.52,2.69,0,door,1.62,posters,0x939b99);
    fascia(key,0,3.2,W-.04,.917,.46,signWidth);
    if(signs.owns(id,i,0,key))box(0,2.555,.042,W,.05,.11,0x323734);
    else box(0,2.693,.213,W,.099,.447,0x323734);

   }
   return {W,top,box,panel,cabinet,bays,fascia,surround,awning,card,mini}
  }
  // Mukogaoka-Yuen south exit. The alley behind the Matsuya building is
  // narrow, so only the exposed 5.3 m of b1605 receives a shopfront.
  zone(-359,31);
  {
   const f=face(1605,5,0,5.26);f.mini('family',1);
   f.surround(0,4,f.W,7.93,0x995943);f.bays(0,4.02,f.W-.5,2.38,3,-1,1.5);
   f.fascia('gusto',0,7.03,f.W,1.04);
   f.awning(0,3.84,f.W,.67,0x8a5443)
  }
  {
   const f=face(1966,2);f.surround(0,0,f.W,7.23,0x51453c);
   f.bays(0,0,f.W-.54,2.58,3,2,1.42,[4,3],0x6e604c);
   f.bays(0,4.03,f.W-.54,2.72,3,-1,1.35,[],0x675e55);
   f.awning(0,6.98,f.W,.36,0x4e4641);
   f.awning(0,2.66,f.W,.58,0x827568);f.fascia('matsu',0,3.29,f.W,1.06,.57);
   f.card(3,-2.41);f.card(4,2.51);f.cabinet('matsu',-3.34,3.91,.83);
   for(let j=0;j<7;j++)f.box(-1.73+.31*j,2.17,.156,.297,.39,.043,j%3===2?0xffdb53:0xf3edd6)
  }
  {
   const f=face(1194,2),W=f.W;
   f.surround(0,0,W,10.1,0x938e89);
   for(let j=0;j<3;j++)f.box(0,3.31*(j+1),.114,W,.24,.245,0x736d66);
   // Basement guide at street level, restaurants above. No synthetic tunnel.
   f.bays(-5.15,0,4.6,2.28,5,1,1.52,[],0x2d3131);
   f.fascia('yoshi',-5.15,2.775,4.85,.928,.49);f.card(7,-6.93);
   f.bays(.15,0,5.18,2.64,5,1,1.76);f.bays(5.22,0,4.46,2.63,3,0,1.54,[2]);
   f.fascia('mcd',5.21,2.982,4.51,.672,.438);
   f.awning(.12,2.77,5.3,.78);
   for(const j of [0,1]){
    f.bays(.09,3.7+j*3.24,W-1.27,2.45,3,-1,1.9,[],0x423d38);
    for(let x of [-3.61,0,3.63])f.box(x,4.98+j*3.24,.16,.17,2.78,.24,0x847971)
   }
   f.fascia('mcd',.05,6.573,W-.29,.958,.428,8.1);f.cabinet('mcd',6.92,4.68,1.09);
   f.awning(.02,9.72,W-.19,.444,0x665e55);
  }
  {
   const f=face(2149,5);
   f.surround(0,0,f.W,min(f.top-.18,7.26),0x7e574a);
   f.bays(0,0,f.W-.57,2.49,3,1,1.66,[4,null]);f.bays(0,3.63,f.W-.57,2.79,3,-1,1.18);
   f.fascia('kfc',0,3.028,f.W,1.03,.52);
   f.awning(0,6.68,f.W,.46,0x834d43);f.card(2,2.16)
  }
  // The supermarket fronts the street to the northeast, not the adjoining
  // block to its west. A return ends before the neighbouring wall.
  {
   const f=face(942,15),W=f.W;
   f.surround(0,0,W,8.3,0xb09b89);
   f.bays(0,4.07,W-.51,2.8,3,-1,1.8,[],0x655555);
   for(let j=0;j<6;j++){
    const x=(j-2.5)*W/6;
    f.bays(x,0,W/6-.57,2.93,0,j===4?1:-1,1.68,[[4,null],[],[0,1],[null,4],[],[4,0]][j],0x843b39);
    if(j>0)f.box(x-W/12,4,.172,.44,8.72,.393,0xb6a18f);
   }
   f.awning(0,3.19,W,.97,0x9d2d37);
   f.fascia('life',0,3.69,W,.794,.80,0);
   f.fascia('bamiyan',10.31,7.56,9.03,1.24,.48);
   f.fascia('life',10.85,3.652,8.45,1.18,.947);
   f.card(4,8.28);f.cabinet('life',W*.5-1.07,4.88,1.08);
   const r=face(942,14,0,5.04);r.surround(0,0,r.W,8.31,0xb09b89);
   r.bays(0,0,r.W-.51,2.96,0,-1,1.56,[4]);r.bays(0,4.11,r.W-.51,2.79,3);
   r.fascia('life',0,3.69,r.W,.79,.64)
  }
  {
   // Recessed northeast entrance, separated by a return. South-east edge is
   // a party wall. Orange spill from the upstairs cafe, blue band below.
   for(const i of [5,7,8]){
    const f=face(851,i);
    f.mini('lawson',i===5?1:-1,i===7?0:f.W,i===7?[]:[6,1]);
    f.surround(0,4.05,f.W,7.49,0x655343);f.bays(0,4.18,f.W-.57,2.24,3,-1,1.44);
    if(i===8)f.fascia('coffee',0,6.94,f.W,.921,.33)
   }
  }
  zone(148,471);
  {
   const f=face(6975,6,1.35,16.37);f.mini('family',5,7.94,[0,1,6]);f.card(1,-6.96);f.cabinet('family',6.25,4.13,.94,'pole',1.33);
   f.awning(0,3.81,f.W,.69,0x656865)
  }
  {
   const f=face(5631,7),W=f.W;
   f.surround(0,0,W,4.22,0x433f3a);
   f.bays(1.94,0,W-4.51,2.66,3,3,1.46,[null,2,4,null],0x2d3030);
   f.awning(1.84,2.73,W-3.72,.86,0x292726);f.fascia('mcd',1.84,3.47,W-3.72,1.27,.584,8.66);
   f.card(2,6.83);f.cabinet('mcd',7.08,4.77,1.39,'pole',1.45);
   // A drive-through bay cue. Do not extend the network through the solid shell.
   f.box(-6.41,1.19,.109,3.48,2.82,.069,0x24282c);
   f.box(-6.41,2.487,.357,3.58,.14,.51,0xe7b83e);
   for(let j=0;j<9;j++)f.box(-8+j*.397,2.488,.628,.199,.139,.051,0x202527);
   f.awning(-6.38,2.9,3.87,.81,0x373536)
  }
  zone(991,-89);
  // North-facing entrances opposite JR Shukugawara. Wall widths from PLATEAU.
  {
   const f=face(3549,0,0,13.93);
   f.cabinet('lawson',-4.849,4.21,.43,'blade',.9302);
  }
  {
   const f=face(3237,3);f.mini('family',5,7.08,[0,1,6]);
   f.awning(0,3.75,f.W,.67,0x7f858b);
   f.cabinet('family',-6.58,3.8,.94,'pole',1.37);
   f.box(6.51,1,.55,.91,1.98,.68,0xdedfd9);f.box(6.51,1.42,.903,.81,.81,.04,0x233640);
   for(let j=0;j<7;j++)for(let k=0;k<3;k++)f.box(6.19+j*.107,1.19+k*.212,.932,.077,.123,.044,[0xc64240,0x8ac298,0xd5bd53,0xcbdde4][(j+3*k)%4]);
   f.card(6,-4.58)
  }
  // Separate north-side convenience store on the riverside road.
  if(buildings[9766]){
   zone(1123,62);
   const f=face(9766,3);f.mini('seven',4,6.48,[0,1,6]);
   f.cabinet('seven',-6.17,4.64,1.23,'pole',2.32);
   f.box(0,3.75,.31,f.W,.12,.66,0x8e8583);
   for(let j=0;j<5;j++)f.box((j-2)*2.81,.23,1.38,1.22,.15,.21,0xb8b9b4);
   f.card(0,5.78)
  }
  for(const b of zones){
   const frame=new T.InstancedMesh(cube,solid,b.boxes.length);
   b.boxes.forEach(([m,col],i)=>{frame.setMatrixAt(i,m);frame.setColorAt(i,clr.set(col))});
   frame.receiveShadow=true;frame.name='店舗・外装';frame.computeBoundingSphere?.();
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.ix);g.computeBoundingSphere();
   const panels=new T.Mesh(g,lights);panels.name='店舗・窓と看板';
   scene.add(frame,panels);b.meshes.push(frame,panels);b.boxes=b.pos=b.uv=b.ix=null
  }
  function update(cam,{enabled,full,night}){
   exposure.value=+night;lights.color.setScalar(night?1:.935);
   for(const b of zones){
    const visible=enabled&&cam.position.y<235&&hypot(cam.position.x-b.x,cam.position.z+b.y)<(full?490:275);
    for(const mesh of b.meshes)mesh.visible=visible
   }
  }
  return {update,views,solid,zones}
 }
 return {create,skip,views,brands}
})();

const directions=[[-9578.2576,-6965.6585,-1.3252,0],[-9533.3422,-6822.2875,2.3327,0],[-8188.6918,-6722.5768,-1.5492,0],[-9569.0604,-6830.9276,-1.279,0],[-9606.4198,-6923.9482,1.0767,0],[-9562.7654,-6949.5484,0.4552,0],[-9518.8107,-6969.2086,-0.5422,-1.92]];
// Legacy storefronts are already in the unrotated native scene coordinates.
// Keep the ground sampled by the native road and by the avatar.
export async function district(T, world, terrain, light) {
  await window.Signage.ready;
  const H=(x,y)=>terrain.at(x,-y)-.6;
  const land={foundation(p) {
    let sum=0;
    for (let i=0; i<p.length; i+=2) sum+=H(p[i],p[i+1]);
    return {datum:sum*2/p.length};
  }};
  const shops=Storefronts.create({T,scene:world,buildings,land,H});
  light.adopt(shops.solid);

  // Use the approved road-atlas arrow, cut into triangles on the local DEM.
  const positions=[], indices=[];
  const arrow=[[-.13,-1.25],[.13,-1.25],[.13,.36],[.51,.13],[0,1.38],[-.51,.13],[-.13,.36]];
  for(const [x,z,yaw,offset] of directions){
    const c=Math.cos(yaw),s=Math.sin(yaw),i0=positions.length/3;
    for(const [x0,v] of arrow) {
      const u=x0+offset, px=x+c*u+s*v, pz=z+s*u-c*v;
      positions.push(px,terrain.at(px,pz)-.584,pz);
    }
    for(const t of [0,1,2,0,2,6,2,3,4,6,2,4,6,4,5]) indices.push(i0+t);
  }
  if(indices.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({color:0xdeddd4,roughness:.88,side:T.DoubleSide});
    const arrows=new T.Mesh(geo,material);
    arrows.name="川崎 / 遊園・宿河原 進行方向";
    arrows.receiveShadow=true;
    arrows.renderOrder=-.36;
    light.adopt(material);
    world.add(arrows);
  }
  window.rcDistrict={signs:signs.audit,zones:shops.zones,arrows:directions.length,buildings:Object.keys(buildings).length};
  const cam={position:new T.Vector3()};
  const mode={enabled:true,full:true,night:false};
  return here=>{
    cam.position.set(here.x,here.y??0,here.z);
    mode.night=!!window.rcNight;
    shops.update(cam,mode);
  };
}
