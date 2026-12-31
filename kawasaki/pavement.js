'use strict';
const Pavement=(()=>{
 function create(a,w){
  const tiles={};
  for(const k of ['sides','pave','curb','edge'])tiles[k]=a[k].map(([x,y,s])=>[x+64,y+64,new Path2D(s)]);
  return function draw(ctx,path,roads,near,focus,local){
   const inside=(x,y,m=86)=>!near||Math.abs(x-focus.x)<m&&Math.abs(y-focus.y)<m;
   function layer(name,color,size=0,dash=[]){
    if(size){ctx.strokeStyle=color;ctx.lineWidth=size;ctx.setLineDash(dash)}else ctx.fillStyle=color;
    for(let [x,y,p] of tiles[name])if(inside(x,y,139)){
     if(size)ctx.stroke(p);else ctx.fill(p,'evenodd')
    }
   }
   ctx.save();
   layer('sides','#bcb7ad');
   for(let r of roads){
    if(r.bridge||r.tunnel||Geo.drivable(r))continue;
    let b=w(r);
    if(r.kind==='cycleway'){path(r.p,'#b4bbaf',b+.18);path(r.p,'#729ca1',b);path(r.p,'#e6e7d7',.13,[1.1,1.8])}
    else if(r.kind==='steps'){path(r.p,'#7e7c76',b+.18);path(r.p,'#d7d4c9',b,[.25,.11])}
    else if(r.kind==='service'||r.kind==='track'){path(r.p,'#93918b',b+.33);path(r.p,'#858789',b)}
    else {path(r.p,'#b0ada6',b+.21);path(r.p,'#ccc5ba',b)}
   }
   // Layer perimeters around the complete union, never around individual ways.
   layer('curb','#92928a',.74);
   layer('curb','#d4cfc4',.58);
   layer('pave','#63666a');
   if(near){
    layer('curb','#434745',.27);
    layer('curb','#888986',.19);
    layer('curb','#444747',.21,[.041,.57]);
    layer('curb','#313638',.22,[.53,13.3]);
    layer('curb','#787c7f',.21,[.042,.072,.042,.072,.042,.072,.042,.072,.042,13.33])
   }
   layer('edge','#e5e3d9',near?.134:.22);
   ctx.lineCap='butt';
   for(let [solid,p] of a.stripes)if(!near||local(p))path(p,solid?'#edab4c':'#f7f3df',near?.17:.34,solid?[]:[3.8,5]);
   for(let [x,y,yaw,offset] of a.arrows)if(inside(x,y)){
    ctx.save();ctx.translate(x,y);ctx.rotate(-yaw);ctx.translate(offset,0);
    path([-.13,-1.25,.13,-1.25,.13,.36,.51,.13,0,1.38,-.51,.13,-.13,.36],'#f2f1e6');ctx.restore()
   }
   for(let [x,y,yaw,b,sign,one,tactile] of a.zebra)if(inside(x,y)){
    ctx.save();ctx.translate(x,y);ctx.rotate(-yaw);
    let count=Math.max(3,Math.round((b-.5)/.87)),pitch=(b-.43)/count;
    ctx.fillStyle='#f0efe6';
    for(let i=0;i<count;i++)ctx.fillRect((i-count/2+.225)*pitch,-1.52,pitch*.55,3.04);
    if(sign)ctx.fillRect(one||sign===1?-b/2+.26:.04,-3.12*sign-.18,one?b-.52:b/2-.30,.36);
    if(tactile&&near)for(let i of [-1,1]){
     ctx.fillStyle='#e2b650';ctx.fillRect((b/2+.45)*i-.225,-1.36,.45,2.72);
     ctx.fillStyle='#bb9243';for(let j=-1.34;j<1.3;j+=.31)ctx.fillRect((b/2+.45)*i-.225,j,.45,.025)
    }
    ctx.restore()
   }
   ctx.restore()
  }
 }
 return {create}
})();
