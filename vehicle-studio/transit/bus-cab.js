'use strict';
// Rigid controls use local hinges. X right, Y up, and the road ahead is -Z.
window.buildTransitCab=function({T,cab,low,id,mat,trim,box,rod,bend,group,add,V,quat,textured,ink,metal,chrome,bolster}){
 const board=mat('Cab_moulded_graphite',0x343b40,.05,.66);
 const rim=mat('Cab_wheel_skin',0x26292b,.015,.74),shell=mat('Cab_seat_shell',0x434a4e,.04,.68);
 const accent=mat('Cab_key_pale',0xcdd2c8,.08,.48),rubber=mat('Cab_boot',0x232627,0,.88);
 const lod=low?'lite':'high';
 // The display caches all fleet variants, so each LOD owns just one set of GPU maps.
 const cache=window.TransitCabMaterials||(window.TransitCabMaterials=new Map());
 if(!cache.has(lod)){
   function texture(role){
     const tex=new T.Texture(TransitCabImages[lod+'-'+role]);tex.name='Cab_'+lod+'_'+role;
     tex.colorSpace=role==='base'?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=4;tex.needsUpdate=true;return tex;
   }
   const orm=texture('orm');
   cache.set(lod,mat('Cab_trim_atlas',0xffffff,0,1,{map:texture('base'),normalMap:texture('normal'),aoMap:orm,roughnessMap:orm,metalnessMap:orm}));
 }
 const baked=cache.get(lod);
 function cabLabel(name,width,height,draw){
   const key=lod+'-'+name;
   if(!cache.has(key))cache.set(key,textured(name,width,height,draw));
   return cache.get(key);
 }
 function insert(parent,tile,w,h,thickness,x,y,z,rx,ry=0){
   const seg=low?8:14,g=new T.PlaneGeometry(w,h,seg,seg),p=g.attributes.position,uv=g.attributes.uv;
   const n=low?128:256,side=n/2,pad=side/16;
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i),ux=2*u-1,vy=2*v-1;
     p.setX(i,p.getX(i)*(1-.09*vy**6));p.setY(i,p.getY(i)*(1-.07*ux**6));
     p.setZ(i,thickness*(1-ux**4)*(1-vy**4));
     uv.setXY(i,((tile%2)*side+pad+.5+u*(side-2*pad-1))/n,1-(Math.floor(tile/2)*side+pad+.5+(1-v)*(side-2*pad-1))/n);
   }
   g.computeVertexNormals();add(parent,baked,g,V(x,y,z),quat(rx,ry),V(1,1,1));
 }
 // Upper dash is stepped down at the driver to expose both gauges through the wheel.
 trim(cab,board,.668,.907,-5.14,1.018,.28,.50,.089);
 trim(cab,board,.670,1.052,-5.155,1.035,.106,.49,.042);
 insert(cab,3,.93,.413,.004,.666,1.108,-5.156,-Math.PI/2);
 const cluster=group('Cab_cluster',cab,.680,1.246,-5.093);cluster.rotation.x=-.34;
 trim(cluster,ink,0,0,0,.575,.234,.140,.060);
 trim(cluster,board,0,.130,.009,.605,.044,.188,.020);
 const gauges=cabLabel('Cab_combination_meter',low?384:640,low?144:224,(ctx,w,h)=>{
   ctx.scale(w/720,h/256);ctx.fillStyle='#172022';ctx.fillRect(0,0,720,256);
   const gauge=(cx,limit,unit)=>{
     const cy=137,r=99,start=2.43,sweep=4.57;
     ctx.fillStyle='#10181c';ctx.beginPath();ctx.arc(cx,cy,r+7,0,7);ctx.fill();ctx.strokeStyle='#808984';ctx.lineWidth=3;ctx.stroke();
     for(let i=0;i<=30;i++){
       const a=start+sweep*i/30,major=i%5===0;
       ctx.strokeStyle=limit===30&&i>25?'#d68d70':'#e0e4d4';ctx.lineWidth=major?3:1.5;
       ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*(r-(major?12:6)),cy+Math.sin(a)*(r-(major?12:6)));ctx.stroke();
       if(major){ctx.fillStyle='#e7e7dc';ctx.textAlign='center';ctx.font='17px sans-serif';ctx.fillText(String(limit*i/30),cx+Math.cos(a)*(r-26),cy+Math.sin(a)*(r-26)+5)}
     }
     ctx.fillStyle='#c8cec5';ctx.textAlign='center';ctx.font='14px sans-serif';ctx.fillText(unit,cx,cy+33);
     ctx.strokeStyle='#ee7b47';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(start)*80,cy+Math.sin(start)*80);ctx.stroke();
     ctx.beginPath();ctx.fillStyle='#b8bdb4';ctx.arc(cx,cy,5,0,7);ctx.fill();
   };
   gauge(135,30,'×100 r/min');gauge(585,120,'km/h');
   ctx.fillStyle='#273d42';ctx.fillRect(266,61,188,129);ctx.fillStyle='#cfe4d9';ctx.textAlign='left';ctx.font='bold 31px sans-serif';ctx.fillText('N',279,103);ctx.font='24px monospace';ctx.fillText('0 km/h',320,108);
   ctx.font='15px sans-serif';ctx.fillText('E   ▰ ▰ ▰ ▱   F',280,158);ctx.fillStyle='#98b69e';ctx.fillRect(315,38,15,5);
 });
 gauges.emissive.setHex(0xffffff);gauges.emissiveMap=gauges.map;gauges.emissiveIntensity=.19;
 add(cluster,gauges,new T.PlaneGeometry(.534,.190),V(0,0,.072),quat(),V(1,1,1));
 const column=group('Cab_steering_column',cab,.68,1.121,-4.731);
 column.rotation.x=-.94;
 rod(column,board,[0,0,-.22],[0,0,-.035],.051);
 const wheel=group('Cab_steering',column);
 add(wheel,rim,new T.TorusGeometry(.207,.021,low?6:12,low?32:56),V(0,0,0),quat(),V(1,1,1));
 for(const side of [-1,1]){
   bend(wheel,rim,[[side*.047,-.023,-.006],[side*.103,.001,-.002],[side*.157,.050,0],[side*.19,.078,0]],.020);
   rod(column,ink,[side*.036,.009,-.081],[side*.206,.047,-.066],.009);
   trim(column,rim,side*.196,.047,-.067,.065,.029,.034,.011,0,0,side*.1);
 }
 rod(wheel,rim,[0,-.042,0],[0,-.205,0],.018);
 trim(wheel,rim,0,-.007,.002,.150,.097,.049,.033);
 const console=group('Cab_door_panel',cab,1.068,1.025,-4.949);console.rotation.x=-.16;
 trim(console,board,0,0,0,.205,.109,.435,.028);
 for(const [i,label] of ['front','middle'].entries()){
   const key=group('Cab_door_'+label,console,-.040+i*.081,.066,.024);
   trim(key,ink,0,0,0,.061,.017,.091,.006);trim(key,accent,0,.012,.003,.038,.015,.052,.005,-.14);
 }
 for(let i=0;i<3;i++)trim(console,rubber,-.065+.062*i,.061,-.085,.038,.017,.052,.006);
 const legend=cabLabel('Cab_door_legend',256,80,(c,w,h)=>{
   c.fillStyle='#293237';c.fillRect(0,0,w,h);c.fillStyle='#e0e1cb';c.font='bold 30px sans-serif';c.textAlign='center';
   c.fillText('前 扉',65,44);c.fillText('中 扉',189,44);
 });
 add(console,legend,new T.PlaneGeometry(.162,.045),V(0,.060,.10),quat(-Math.PI/2),V(1,1,1));
 const select=group('Cab_shift_selector',cab,.317,.984,-4.876);
 trim(select,board,0,0,0,.157,.12,.244,.027);
 trim(select,rubber,0,.066,0,.085,.019,.117,.012);
 rod(select,metal,[0,.077,0],[.006,.150,.028],.011);
 trim(select,rim,.006,.16,.03,.061,.044,.060,.014);
 const shiftLegend=cabLabel('Cab_shift_legend',64,160,(c,w,h)=>{
   c.fillStyle='#20282a';c.fillRect(0,0,w,h);c.font='bold 32px sans-serif';c.textAlign='center';
   ['R','N','D'].forEach((ch,i)=>{c.fillStyle=i===1?'#a3d5ab':'#edeade';c.fillText(ch,32,43+i*47)});
 });
 add(select,shiftLegend,new T.PlaneGeometry(.026,.083),V(-.056,.062,0),quat(-Math.PI/2),V(1,1,1));
 const foot=group('Cab_footwell',cab,.712,.463,-4.918);
 insert(foot,2,.49,.391,.002,0,.001,0,-Math.PI/2);
 for(const [name,x,w,len] of [['brake',-.027,.083,.100],['accelerator',.120,.054,.137]]){
   const pedal=group('Cab_pedal_'+name,foot,x,.042,-.103);
   rod(pedal,metal,[0,-.026,0],[0,.085,.026],.009);
   trim(pedal,rubber,0,.088,.021,w,.022,len,.007,-.60);
   for(let j=-1;j<=1;j++)box(pedal,board,0,.103+j*.012,.021+j*.018,w*.8,.006,.009,-.60);
 }
 const seat=group('Cab_driver_seat',cab,.682,.46,-4.306);
 for(const x of [-.138,.138])trim(seat,metal,x,.018,.014,.041,.035,.393,.007);
 for(let i=0;i<4;i++)trim(seat,rubber,0,.075+i*.043,0,.309+i%2*.014,.042,.310,.013);
 trim(seat,shell,0,.292,0,.462,.104,.459,.040);
 trim(seat,rim,0,.368,0,.477,.098,.452,.039);
 insert(seat,0,.463,.437,.027,0,.420,-.003,-Math.PI/2);
 trim(seat,shell,0,.723,.186,.470,.698,.099,.043,.125);
 const back=group('Cab_driver_backrest',seat,0,.735,.131);back.rotation.x=.125;
 insert(back,1,.436,.641,.033,0,0,0,0,Math.PI);
 for(const x of [-.167,.167])rod(seat,metal,[x,.29,.035],[x,.43,.177],.012);
 trim(seat,rim,-.257,.569,.020,.051,.044,.21,.017);
 // The divider and interior mirror share the original sightline and aisle clearance.
 rod(cab,metal,[.248,2.42,-4.99],[.257,2.285,-4.87],.012);
 trim(cab,ink,.257,2.268,-4.864,.316,.149,.042,.024,0,-.28);
 trim(cab,chrome,.250,2.268,-4.839,.291,.126,.012,.014,0,-.28);
};
