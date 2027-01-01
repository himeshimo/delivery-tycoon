/* Passenger information equipment for the Tokachi demonstrator. All glyph masks and hardware are original. */
window.TransitBusSigns = function createBusSigns({T,root,group,box,trim,face,mat,low,operatorId}) {
  const PI = Math.PI;
  const housing = mat('PIS_Charcoal_case',0x272c2c,.17,.51);
  const carrier = mat('PIS_Aluminium_frame',0x787c79,.51,.39);
  const backing = mat('PIS_Smoked_mask',0x0e1313,.04,.40);
  const requestCase = mat('Request_Yellow_case',0xe7aa20,.09,.45);
  const requestKey = mat('Request_Red_key',0xba3023,.04,.44,{emissive:0xff3517});
  const wheelchairCase = mat('Request_Blue_case',0x176bad,.06,.43);
  const windowStops = [], buttons = [];
  const defaults = [
    {routeNumber:'60',via:['中札内','大樹'],destination:'広尾',destinationEn:'HIROO',nextStop:'中札内'},
    {routeNumber:'60',via:['幸福','愛国'],destination:'帯広駅',destinationEn:'OBIHIRO ST.',nextStop:'帯広駅'}
  ];
  const clean = value => String(value ?? '').trim();
  function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function inkTexture(name,canvas){
    const tex = new T.CanvasTexture(canvas);tex.name=name;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function text(c,value,x,y,maxWidth,size,color,align='center'){
    c.fillStyle=color;c.font=`bold ${size}px "Yu Gothic","Hiragino Sans",sans-serif`;
    c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y,maxWidth);
  }
  // All signs own a persistent texture. Mutating service fields redraws just the affected board.
  function panel(name,mount,w,h,canvas){
    const tex=inkTexture(name+'_pixels',canvas);
    const m=mat(name+'_Face',0xe4e5df,0,1,{map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.58});
    m.envMapIntensity=.08;face(mount,m,0,0,.006,w,h,0);
    return {node:mount,canvas,tex,material:m,key:null};
  }
  function assembly(name,position,yaw,w,h,depth,metal=false){
    const mount=group(name,root,...position);mount.rotation.y=yaw;
    trim(mount,metal?carrier:housing,0,0,-depth/2,w+.057,h+.047,depth,.014);
    box(mount,backing,0,0,.001,w+.021,h+.015,.006);
    if(!low){
      for(const s of [-1,1])for(const t of [-1,1])box(mount,carrier,s*(w/2+.016),t*(h/2+.012),.001,.006,.006,.003);
    }
    return mount;
  }
  function dotBoard(name,position,yaw,w,h,nx,ny,depth){
    const mask=makeCanvas(nx,ny),pitch=4,board=panel(name,assembly(name,position,yaw,w,h,depth),w,h,makeCanvas(nx*pitch,ny*pitch));
    board.node.userData.role='destinationDisplay';board.node.userData.matrix=[nx,ny];
    board.mask=mask.getContext('2d',{willReadFrequently:true});
    const output=board.canvas.getContext('2d'),image=output.createImageData(nx*pitch,ny*pitch);
    // Diffused pixels have dim shoulders and an unlit gap at their corners. Keep the raster for the next page.
    const alpha=[.04,.52,.52,.04,.52,1,1,.52,.52,1,1,.52,.04,.52,.52,.04];
    board.commit=()=>{
      const src=board.mask.getImageData(0,0,nx,ny).data;
      for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
        const i=4*(nx*y+x),gain=src[i+3]/255;
        for(let dy=0;dy<pitch;dy++)for(let dx=0;dx<pitch;dx++){
          const f=alpha[dy*4+dx],j=4*(nx*pitch*(pitch*y+dy)+pitch*x+dx);
          image.data[j]=11+f*(12+gain*(src[i]-18));
          image.data[j+1]=14+f*(6+gain*(src[i+1]-18));
          image.data[j+2]=14+f*(2+gain*(src[i+2]-16));image.data[j+3]=255;
        }
      }
      output.putImageData(image,0,0);board.tex.needsUpdate=true;
    };
    return board;
  }
  const front=dotBoard('Front_Destination',[0,2.673,-5.615],PI,1.386,.224,145,25,.046);
  const side=dotBoard('Side_Destination',[-1.210,2.220,2.26],-PI/2,.778,.391,86,44,.058);
  const rear=dotBoard('Rear_Destination',[0,2.357,5.559],0,.889,.176,104,24,.053);
  const screenMount=assembly('Cabin_Information',[.02,2.341,-4.12],0,.753,.326,.132,true);
  for(const sign of [side,rear]){
    const upper=sign===side?.207:.108;
    for(const x of [-.278,.278])box(sign.node,carrier,x,upper+.034,-.049,.025,.068,.044);
  }
  const monitor=panel('Cabin_Information',screenMount,.753,.326,makeCanvas(704,312));
  monitor.node.userData.role='passengerInformation';
  for(const x of [-.257,.257])box(screenMount,carrier,x,.234,-.047,.029,.124,.069);
  const stopMount=assembly('Cabin_Stop_Indicator',[-.558,2.334,-4.132],0,.262,.107,.070);
  const stop=panel('Cabin_Stop_Indicator',stopMount,.262,.107,makeCanvas(256,96));
  stop.node.userData.role='stopRequestedLamp';
  const white=operatorId==='kawasaki'||operatorId==='odakyu';
  const amber=white?'#ebf1ee':'#ffad4a',pale=white?'#f2f6ff':'#ffca74';
  function routeNumber(c,value,w,h){
    if(operatorId==='odakyu'){c.fillStyle='#3486c3';c.fillRect(1,1,w-2,h-2)}
    c.strokeStyle=amber;c.lineWidth=1;c.strokeRect(1.5,1.5,w-2,h-3);
    text(c,value,w/2,h/2+.5,w-5,h*.69,pale);
  }
  function exterior(board,kind,route,via,dest,en,phase){
    const sideView=kind==='side',rearView=kind==='rear';
    const page=sideView&&via.length>3?phase%Math.ceil(via.length/3):0;
    const pageVia=sideView?via.slice(page*3,page*3+3):via;
    const key=JSON.stringify([route,pageVia,dest,en]);if(key===board.key)return;
    board.key=key;board.node.userData.content={routeNumber:route,via:pageVia,destination:dest,destinationEn:en};
    const c=board.mask,w=c.canvas.width,h=c.canvas.height;c.clearRect(0,0,w,h);
    if(sideView){
      routeNumber(c,route,22,17);text(c,dest,53,9,59,16,amber);
      c.fillStyle='#598b64';c.fillRect(2,20,82,1);
      if(pageVia.length){
        const span=82/pageVia.length;
        pageVia.forEach((v,i)=>{
          const cx=2+(i+.5)*span;
          c.fillStyle='#8dab70';c.fillRect(cx-1,19,3,3);
          text(c,v,cx,32,span-2,Math.min(14,Math.max(10,span/3)),pale);
        });
      }else text(c,en,43,32,81,11,pale);
    }else{
      const badge=rearView?22:23;routeNumber(c,route,badge,h);
      const viaW=rearView||!via.length?0:39;
      if(viaW){
        const cut=Math.ceil(via.length/2),halves=[via.slice(0,cut),via.slice(cut)];
        halves.forEach((part,i)=>text(c,part.join('・'),badge+viaW/2+1,i?17:7,viaW-2,10,amber));
      }
      const begin=badge+viaW+2,space=w-begin-2;
      text(c,dest,begin+space/2,en&&!rearView?10:h/2,space,en&&!rearView?18:20,amber);
      if(en&&!rearView)text(c,en,begin+space/2,21,space,7,pale);
    }
    board.commit();
  }
  function interiorScreen(service,route,destination,next,requested){
    const rows=Array.isArray(service.fares)?service.fares.slice(0,8):[];
    const current=clean(service.currentStop),en=clean(service.nextStopEn),fare=clean(service.fare);
    const profile=service.monitorProfile||'';
    const key=JSON.stringify([route,destination,current,next,en,fare,rows,requested,profile,service.clock,service.departureMinutes,service.via]);if(key===monitor.key)return;
    monitor.key=key;monitor.node.userData.content={routeNumber:route,destination,currentStop:current,nextStop:next,stopRequested:requested,fares:rows,fare};
    if(profile&&window.FleetMonitor?.draw(monitor.canvas,profile,service,requested)){
      monitor.node.userData.content.profile=profile;monitor.tex.needsUpdate=true;return;
    }
    const c=monitor.canvas.getContext('2d'),w=c.canvas.width;
    c.fillStyle='#101817';c.fillRect(0,0,w,312);c.fillStyle='#253a39';c.fillRect(0,0,w,50);
    text(c,route+'　'+destination+' 行',20,25,requested?w-225:w-52,31,'#faf3df','left');
    if(requested){c.fillStyle='#763122';c.fillRect(w-175,5,164,40);text(c,'つぎ とまります',w-94,26,151,20,'#ffccb5');}
    text(c,'次は',18,105,95,34,'#ffc573','left');text(c,next||'―',123,103,w-145,64,'#ffbd55','left');
    text(c,en||current&&('現在　'+current)||'NEXT STOP',124,157,w-150,23,'#d5dbd4','left');
    c.fillStyle='#77774d';c.fillRect(12,186,w-24,2);
    if(rows.length){
      text(c,'整理券番号　／　運賃（円）',16,202,w-32,19,'#c5d5ca','left');
      const width=(w-26)/rows.length;
      rows.forEach((entry,i)=>{
        const x=13+i*width;c.strokeStyle='#778776';c.strokeRect(x,218,width-1,81);
        text(c,clean(entry.ticket??i+1),x+width/2,239,width-3,20,'#d1e7d1');
        text(c,clean(entry.amount??entry.fare??entry),x+width/2,276,width-3,30,'#ffce72');
      });
    }else{
      text(c,fare?('運賃　'+fare+(typeof service.fare==='number'?' 円':'')):'整理券番号をご確認ください',20,218,w-42,29,'#e4e3b0','left');
      text(c,requested?'つぎ　とまります':'運賃表示',20,272,w-42,32,requested?'#ff7251':'#a8bbb5','left');
    }
    monitor.tex.needsUpdate=true;
  }
  const keyLegend=makeCanvas(128,80),k=keyLegend.getContext('2d');
  text(k,'おす',64,31,101,44,'#fff4dd');k.fillStyle='#f7d9ce';
  for(let i=0;i<3;i++)k.fillRect(40+i*17,62,8,4);
  const lettering=mat('Stop_key_legend',0xfff7ea,0,.65,{map:inkTexture('Original_push_key_legend',keyLegend),transparent:true,alphaTest:.4});
  function stopButton(parent,x,y,z,yaw,accessible=false){
    const name='Stop_Request_'+String(buttons.length+1).padStart(2,'0'),mount=group(name,parent,x,y,z);
    mount.rotation.y=yaw;mount.userData={role:'stopRequest',accessible};
    const shell=accessible?wheelchairCase:requestCase;
    trim(mount,housing,0,0,.002,.081,.134,.051,.017);
    trim(mount,shell,0,0,.031,.076,.127,.039,.017);
    const key=group(name+'_Key',mount,0,0,.052);
    trim(key,requestKey,0,-.014,0,.053,.059,.017,.014);
    face(key,lettering,0,-.014,.010,.041,.030,0);
    box(mount,backing,0,.036,.051,.054,.020,.009);
    box(mount,requestKey,0,.036,.057,.041,.009,.006);
    buttons.push(key);windowStops.push([x+.063*Math.sin(yaw),y-.014,z+.063*Math.cos(yaw)]);
  }
  let lastRequest=null,lastPressed='';
  function update(state){
    const service=state.busService||defaults[state.destination?1:0];
    const route=clean(service.routeNumber),dest=clean(service.destination),en=clean(service.destinationEn),next=clean(service.nextStop);
    const via=(Array.isArray(service.via)?service.via:clean(service.via).split(/[・、→]/u)).map(clean).filter(Boolean);
    const requested=!!state.stopRequested,night=!!state.lights,phase=Math.max(0,Math.floor((Number(state.time)||0)/5));
    exterior(front,'front',route,via,dest,en,phase);exterior(side,'side',route,via,dest,en,phase);exterior(rear,'rear',route,via,dest,'',phase);
    interiorScreen(service,route,dest,next,requested);
    for(const board of [front,side,rear,monitor])board.material.emissiveIntensity=night?.80:.52;
    if(requested!==lastRequest){
      const c=stop.canvas.getContext('2d');c.fillStyle=requested?'#681d14':'#281c18';c.fillRect(0,0,256,96);
      text(c,'つぎ とまります',128,49,241,36,requested?'#ff9270':'#6d4a3d');stop.tex.needsUpdate=true;
      stop.node.userData.active=requested;stop.material.emissiveIntensity=requested?1.2:.19;
      requestKey.emissiveIntensity=requested?1.0:.015;
      lastRequest=requested;
    }
    const pressed=clean(state.pressedStopButton);
    if(pressed!==lastPressed){
      for(const key of buttons)key.position.z=pressed===key.parent.name ? .048 : .052;
      lastPressed=pressed;
    }
  }
  return {stopButton,positions:windowStops,update};
};
