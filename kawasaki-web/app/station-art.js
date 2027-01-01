// The coloured faces and the returns of each raised character share one coordinate system.
'use strict';
window.StationArt=(()=>{
 const assets={"odYuen": {"w": 3108, "h": 432}, "odNorth": {"w": 2968, "h": 400}, "odGlass": {"w": 2656, "h": 640}, "jrWall": {"w": 2730, "h": 600}, "odBlue": {"w": 3210, "h": 600}, "jrGableBase": {"w": 2560, "h": 448}, "jrGableType": {"w": 2560, "h": 448}, "stone": {"w": 512, "h": 256}};
 const ready=Promise.all(Object.entries(assets).map(([key,a])=>{
  if(typeof Image==='undefined')return;
  a.im=new Image;a.im.src='app/boards/'+key+'.svg';
  return a.im.decode()
 }));
 const names=['向ヶ丘遊園・南口','小田急登戸・デッキ入口','JR登戸・壁面','小田急登戸・地上入口','宿河原・改札正面','向ヶ丘遊園・北口'];
 function mount(T,world,face){
  const views=[],lamps=[],textures=new Map;
  let south;
  function view(index,f,u,v,h,x,y,z){
   const a=f(u,v,h),b=f(x,y,z),dx=b[0]-a[0],dy=b[1]-a[1];
   views[index]={name:'駅看板 '+(index+1)+'　'+names[index],camera:[a[0],a[1],Math.atan2(dx,dy),Math.atan2(b[2]-a[2],Math.hypot(dx,dy)),a[2]],board:index+1}
  }
  function panel(group,f,key,x,v,z,w,h,depth=0,side=0x34353a,shade=0){
   const a=assets[key];if(!a)throw Error('駅名板がありません '+key);
   if(!textures.has(key)){
    const t=new T.Texture(a.im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;
    if(key==='stone'){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1)}
    textures.set(key,t)
   }
   const stone=key==='stone';
   const rect=(u,y,h0,mat,tag)=>{
    const g=new T.BufferGeometry;
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([i,j])=>world(f(u+i*w/2,y,h0+j*h/2)));
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.name='駅名標 / '+key+tag;group.add(mesh);return mesh
   };
   const tex=textures.get(key);
   const m=new T.MeshBasicMaterial({map:tex,alphaTest:.26,side:T.DoubleSide});
   rect(x,v-depth,z,m,'');
   if(key==='odNorth'){m.color.setHex(0);side=0x101010}else if(key==='odYuen'){
    // Separate the logo from the lettering in the clear gap at 98/750.
    m.color.setHex(0);side=0x101010;
    if(a.im&&typeof document!=='undefined'){
     const ink=document.createElement('canvas');
     ink.width=a.w;ink.height=a.h;
     const c=ink.getContext('2d'),start=Math.round(a.w*98/750);
     c.drawImage(a.im,0,0);c.globalCompositeOperation='source-atop';
     c.fillStyle='#000';c.fillRect(0,0,a.w,a.h);
     c.fillStyle='#fff6df';c.fillRect(start,0,a.w-start,a.h);
     const lit=new T.CanvasTexture(ink);lit.colorSpace=T.SRGBColorSpace;lit.anisotropy=8;
     const halo=document.createElement('canvas');
     halo.width=a.w/2;halo.height=a.h/2;
     const glow=halo.getContext('2d');
     for(const [radius,opacity] of [[6,.65],[19,.48]]){
      glow.filter='blur('+radius+'px)';glow.globalAlpha=opacity;
      glow.drawImage(ink,start,0,a.w-start,a.h,start/2,0,(a.w-start)/2,a.h/2)
     }
     const spill=new T.CanvasTexture(halo);spill.colorSpace=T.SRGBColorSpace;
     const light=new T.MeshBasicMaterial({map:spill,side:T.DoubleSide,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
     const bloom=rect(x,v-depth-.002,z,light,' / 夜間の光');
     bloom.visible=false;
     south={m,tex,lit,bloom}
    }
   }else{
    const day=key==='odBlue'?1.03:1;
    const night=stone?.21:key==='odBlue'?1.35:key==='jrWall'?1.22:1.12;
    lamps.push([m,day,night]);
   }
   if(depth>0&&a.sides){
    const {w:sw,h:sh,loops}=a.sides;
    for(const loop of loops){
     const p=(i,y)=>f(x+(loop[i]/sw-.5)*w,y,z+(.5-loop[i+1]/sh)*h);
     for(let i=2;i<loop.length;i+=2)face(side,[p(i-2,v),p(i,v),p(i,v-depth+.001),p(i-2,v-depth+.001)],1)
    }
    if(shade){
     const s=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.72,color:0x100c0e,depthWrite:false,side:T.DoubleSide});
     rect(x+shade,v-.004,z-Math.abs(shade)*.69,s,' / 落影');lamps.push([s,key==='jrWall'?.83:key==='odNorth'?.46:.36,.27,true])
    }
   }
  }
  function update(night){
   if(south){south.m.color.setHex(night?0xffffff:0);south.m.map=night?south.lit:south.tex;south.bloom.visible=night}
   for(const [m,d,n,shadow] of lamps){if(shadow)m.opacity=night?n:d;else m.color.setScalar(night?n:d)}
  }
  return {views,view,panel,update}
 }
 return {mount,ready,logoSource:key=>assets[key].im}
})();
