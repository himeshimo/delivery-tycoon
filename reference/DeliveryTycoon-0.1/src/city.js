// Aonagi city. Stable, cached cartography uses its own random stream; camera and
// art must never consume a roll from the running simulation.
(() => {
  const D = globalThis.DT ||= {};
  const TAU = Math.PI*2, {sin,cos,PI,hypot,min,max,round} = Math;
  const clamp = (v,a,b) => min(b,max(a,v));
  const LIME = '#bcfc56', FIRE = '#ff7953', AMBER = '#ffc259', CYAN = '#60d9ee', GREEN = '#86ea99';
  const bounds = {x:-380,y:-200,w:1860,h:1190};
  const cssFont = '"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
  function brush(c) {
    const box = (x,y,w,h,color) => {c.fillStyle=color;c.fillRect(x,y,w,h)};
    function circle(x,y,r,color) {
      c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=color; c.fill();
    }
    function ring(x,y,r,w,color) {
      c.beginPath(); c.arc(x,y,r,0,TAU); c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    function path(points) {
      c.beginPath();c.moveTo(...points[0]);
      for(let j=1;j<points.length;j++) c.lineTo(...points[j]);
    }
    function line(points,w,color,dash) {
      path(points); c.strokeStyle=color;c.lineWidth=w;
      if(dash)c.setLineDash(dash);
      c.stroke();
      if(dash)c.setLineDash([]);
    }
    function polygon(points,color) {
      path(points); c.closePath();c.fillStyle=color; c.fill();
    }
    function glow(x,y,r,base,alpha='77') {
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,base+alpha);g.addColorStop(1,base+'00');
      box(x-r,y-r,2*r,2*r,g);
    }
    function local(x,y,a,fn) {c.save();c.translate(x,y);if(a)c.rotate(a);fn();c.restore()}
    return {box,circle,ring,path,line,polygon,glow,local};
  }

  function atlas() {
    const surface=document.createElement('canvas'), scale=1.8;
    surface.width=round(bounds.w*scale);surface.height=round(bounds.h*scale);
    const c=surface.getContext('2d',{alpha:false}), {box,circle,ring,path,line,polygon,glow,local}=brush(c);
    c.scale(scale,scale); c.translate(-bounds.x,-bounds.y);
    let rnd=152324;
    const R=() => ((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296);
    const pick = v => v[Math.floor(R()*v.length)];
    const along = (a,b,f) => [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
    const treeColors=['#1d4845','#215551','#244b4e','#193e46','#266050','#244953'];
    const light=['#ffe394','#8cdeff','#ffb574','#b6d8e9','#f7d598'];
    const wall=['#192a3e','#142339','#263850','#183046'];
    const roof=['#344b60','#2d3d54','#3e4e60','#304862','#39475b','#263d50','#45576b','#32405b','#2d4254'];
    const canopy=(x,y,r) => {
      circle(x-1,y+1,r+0.4,'#0b222a');
      circle(x,y,r,pick(treeColors));
      circle(x+r*.22,y-r*.33,r*.55,'#6caa7c24');
    };
    const grove=(x,y,w,h,n) => {for(let i=0;i<n;i++) canopy(x+R()*w,y+R()*h,1.3+R()*3.2)};
    function highrise(x,y,w,h,tall) {
      let rise=tall?6+R()*10:1+R()*4;
      let shade=pick(roof), accent=pick(light);
      box(x-2,y-h*.08,w+3,h+rise+2,'#0a1828aa');
      box(x,y,w,h+rise,pick(wall));
      box(x+w-2,y,2,h+rise,'#60778b40');
      for(let f=1;f<rise-0.8;f+=2.4){
        box(x+.4,y+h+f,w-.8,1.1,'#0c1c29');
        for(let i=1;i<w-1;i+=2.3) if(R()<(tall?.47:.32)) box(x+i,y+h+f,1.35,1.05,accent+'bb');
      }
      box(x,y,w,h,shade);box(x,y,w,.75,'#91a8b448');box(x+w-.6,y,.6,h,'#c1e0ed36');
      if(tall) {
        box(x+1.4,y+1.4,w-3,h-3,'#14253966');
        box(x+3,y+2,w*.57,h*.35,'#415569');
        for(let i=0;i<3;i++) box(x+2+i*3,y+h-4,2,2,'#6a7f8f');
        if(R()<.44) {box(x+1,y+1,w-2,.9,accent);circle(x+w-1,y,1,'#ec775d')}
      } else if(R()<.38) {
        box(x+w*.12,y+h*.18,w*.48,h*.4,'#91adbb32');
        box(x+w*.12,y+h*.58,w*.48,.65,'#12213699');
      } else box(x,y+h*.49,w,h*.51,'#1723384f');
    }
    function block(x,y,w,h,density,business) {
      box(x,y,w,h,pick(['#172a3a','#1a293d','#1c3040','#202f41']));
      if(R()>density) {
        box(x+.5,y+.5,w-1,h-1,'#163735');
        if(R()<.38) line([[x,y+h*.82],[x+w*.28,y+h*.82],[x+w*.7,y+h*.26],[x+w,y+h*.26]],1,'#365750');
        grove(x+2,y+2,w-4,h-4,w*h/42);
        return;
      }
      if(R()<.07) { // car park
        box(x+2,y+2,w-4,h-4,'#273748');
        for(let z=3;z<w-5;z+=4) {
          box(x+z,y+3,.6,6,'#607588');box(x+z,y+h-9,.6,6,'#607588');
          if(R()<.52)box(x+z+.8,y+4,2.3,4,pick(roof));
          if(R()<.24)box(x+z+.8,y+h-8,2.3,4,pick(light)+'88');
        }
        return;
      }
      const big=R()<business;
      const cols=max(1,round(w/(big?23:12))), rows=max(1,round(h/(big?24:12)));
      const dx=(w-1.5)/cols, dy=(h-1.5)/rows;
      for(let v=0;v<rows;v++)for(let u=0;u<cols;u++) {
        let a=x+u*dx+1.2,b=y+v*dy+.5;
        if(R()<.13) {grove(a+1,b+1,dx-3,dy-2,4);continue}
        let tower=big && dy>16 && dx>15 && R()<business;
        let bw=dx-1.5-R()*1.8,bh=dy-(tower?7:3.3)-R()*1.8;
        highrise(a,b,bw,max(3,bh),tower);
      }
      if(R()<.54)canopy(x+R()*w,y+h-1,1.5+R());
      if(R()<.26)box(x+1,y+h-1.5,1.1,1,pick(light));
    }
    // Different street grids meet along regional boundaries. Clip the grid
    // by nearer town centres before placing local blocks and courtyards.
    const regions=[
      [-160,-40, .28,.48,.16],[194,166,-.23,.73,.45],[422,113,.22,.8,.12],
      [651,161,-.13,.95,.64],[953,142,.35,.97,.91],[1270,35,-.2,.81,.72],
      [-95,284,-.1,.14,.04],[153,444,-.48,.52,.15],[398,360,.10,.88,.23],
      [661,403,.26,.95,.8],[874,401,-.15,.93,.71],[1300,375,.45,.82,.85],
      [-195,695,.36,.63,.21],[155,739,.02,.32,.06],[372,634,-.28,.67,.1],
      [615,667,.44,.70,.29],[896,644,.05,.86,.42],[1260,806,-.3,.76,.51],
      [306,972,.46,.64,.22],[825,986,-.19,.89,.21]
    ];
    function cell(p) {
      let poly=[[-390,-210],[1500,-210],[1500,1010],[-390,1010]];
      for(const q of regions) if(p!==q) {
        const dx=q[0]-p[0],dy=q[1]-p[1],m=along(p,q,.5);
        const dist=a=>(a[0]-m[0])*dx+(a[1]-m[1])*dy;
        let pts=[];
        for(let i=0;i<poly.length;i++) {
          const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
          if(da<=0)pts.push(a);
          if((da<=0)!==(db<=0))pts.push(along(a,b,da/(da-db)));
        }
        poly=pts;
      }
      return poly;
    }
    box(bounds.x,bounds.y,bounds.w,bounds.h,'#223445');
    const cells=regions.map(cell);
    regions.forEach(([x,y,a,d,b],i)=>{
      const pts=cells[i], extent=max(...pts.map(([u,v])=>hypot(u-x,v-y)));
      c.save();path(pts);c.clip();
      c.translate(x,y);c.rotate(a);
      box(-extent,-extent,2*extent,2*extent,'#3a4a5b');
      for(let yy=-extent;yy<extent;) {
        let h=24+Math.floor(R()*22);
        for(let xx=-extent;xx<extent;) {
          let w=27+Math.floor(R()*33);
          // Skip the outside of this polygon. Clip is still needed at the perimeter.
          let u=x+(xx+w/2)*cos(a)-(yy+h/2)*sin(a),v=y+(xx+w/2)*sin(a)+(yy+h/2)*cos(a);
          let dst=(u-x)**2+(v-y)**2;
          if(!regions.some(([tx,ty])=>(u-tx)**2+(v-ty)**2+84*hypot(tx-x,ty-y)<dst))
            block(xx,yy,w,h,d,b);
          xx+=w+2.5+R()*2;
        }
        yy+=h+2.7+R()*2.4;
      }
      c.restore();
    });
    c.lineJoin='round';c.lineCap='round';
    for(let pts of cells) {
      pts=[...pts,pts[0]];
      line(pts,6,'#192737');line(pts,4.8,'#495b69');line(pts,.65,'#8fa2a377',[5,6]);
    }
    // Wooded western ridges. Irregular tree line around a contour field.
    function hill(cx,cy,rx,ry,a) {local(cx,cy,a,()=>{
      const outer=[];
      for(let i=0;i<=80;i++){
        const t=TAU*i/80,r=1+sin(5*t)*.1+cos(t*3)*.15;
        outer.push([rx*cos(t)*r,ry*sin(t)*r]);
      }
      polygon(outer,'#103737');
      for(let k=0;k<rx*ry*.07;k++){
        let t=R()*TAU,r=Math.sqrt(R())*(1+sin(5*t)*.1+cos(t*3)*.15);
        canopy(rx*r*cos(t),ry*r*sin(t),2.8+R()*5);
      }
      for(let f=.24;f<1;f+=.19)
        line(outer.map(([x,y])=>[x*f,y*f]),.8,'#70ab893d');
    })}
    hill(30,505,161,72,-.66);hill(248,60,135,59,-.47);hill(50,718,182,76,-.28);hill(473,809,93,74,-.71);hill(695,-35,150,61,-.24);
    // Riverside ballpark
    local(553,126,-.20,()=>{
      for(let [r,color] of [[39,'#0c212e'],[37,'#395266'],[33,'#293e5a'],[31,'#638196'],[29,'#31536b'],[26,'#132e35'],[23,'#296753']]){
        c.beginPath();c.ellipse(0,0,r*1.29,r,0,0,TAU);c.fillStyle=color;c.fill();
      }
      for(let i=0;i<56;i++) {
        let t=i*TAU/56;
        circle(40*cos(t),31*sin(t),.76,i%7===0?'#ffeead':'#81a5ae');
      }
      box(-21,-13,42,26,'#377c59');
      for(let i=0;i<4;i++)box(-21+i*10.5,-13,5.25,26,'#387259');
      c.strokeStyle='#88c5a8';c.lineWidth=.75;c.strokeRect(-21,-13,42,26);
      line([[0,-13],[0,13]],.75,'#88c5a8');ring(0,0,4,.75,'#88c5a8');
      for(let sign of [-1,1]){c.strokeRect(sign*21,-7,sign*-6,14);for(let k of [-1,1])glow(sign*32,k*21,13,'#bfeaff')}
    });

    // The main river splits near the estuary. Layered banks, service paths
    // and thin shoals keep bridges legible under the market overlay.
    function spline(pts) {
      const out=[];
      for(let i=0;i<pts.length-1;i++){
        let a=pts[max(0,i-1)],b=pts[i],d=pts[i+1],e=pts[min(pts.length-1,i+2)];
        for(let k=0;k<16;k++){
          const t=k/16;
          out.push([0,1].map(j=>b[j]+.5*t*((d[j]-a[j])+t*((2*a[j]-5*b[j]+4*d[j]-e[j])+t*(3*(b[j]-d[j])+e[j]-a[j])))));
        }
      }
      return [...out,pts.at(-1)];
    }
    const river=spline([[-510,185],[-240,326],[-30,298],[126,298],[296,314],[409,290],[497,260],[637,286],[845,299],[971,364],[1121,422],[1590,560]]);
    const canal=spline([[896,-310],[834,-10],[802,138],[831,283],[819,301]]);
    const branch=spline([[635,280],[606,372],[625,482],[604,564],[618,636],[669,692],[716,759],[754,830],[967,932],[1380,984]]);
    const streams=[[river,41],[branch,19],[canal,16]];
    for(let [pts,r] of streams) {
      for(let [w,k] of [[22,'#122231'],[19,'#435763'],[15,'#256053'],[4,'#4f7978'],[1,'#142d46']])line(pts,r+w,k);
      for(let i=1;i<pts.length;i++){
        const [u,v]=pts[i-1],[x,y]=pts[i],a=Math.atan2(y-v,x-u);
        for(let sign of [-1,1])if(R()<.74)
          canopy(x-(r/2+4.4)*sin(a)*sign,y+(r/2+4.4)*cos(a)*sign,2+R()*2);
      }
    }
    for(let [k,color] of [[0,'#276087'],[1.4,'#22527b'],[5,'#18476f'],[10,'#133c65']])
      for(let [pts,r] of streams)line(pts,r-k,color);
    for(let [pts,r] of streams) for(let i=0;i<pts.length-1;i++) for(let j=0;j<2;j++){
      let [u,v]=along(pts[i],pts[i+1],R());
      box(u+(R()-.5)*r*.62,v+(R()-.5)*r*.62,1+R()*5,.88,pick(['#56acce61','#5494c344','#84e1ee40']));
    }
    const coast=[[1540,315],[1336,386],[1178,410],[1132,404],[1067,453],[1026,452],[1026,519],[944,519],
      [944,555],[1010,555],[1010,576],[951,576],[951,630],[1123,630],[1123,654],[942,654],[942,677],[907,677],
      [907,754],[879,754],[879,699],[798,699],[798,754],[848,754],[848,789],[780,789],[780,860],[913,937],[1540,1010]];
    line(coast,9,'#112332');line(coast,6,'#416274');line(coast,2,'#66899a');
    polygon(coast,'#143e63');
    c.save();path(coast);c.clip();
    for(let i=0;i<2200;i++)box(780+800*R(),380+660*R(),1+R()*7,.92,pick(['#50a4ca47','#8ab1d225','#3184ab33']));
    c.restore();
    for(let j=0;j<5;j++)for(let i=0;i<14;i++){
      const x=950+i*11,y=585+j*8;
      box(x-1,y+2,10,5,'#0e2032');
      box(x,y,9,5,pick(['#a65941','#357587','#74767d','#4d82aa','#638572','#653831']));
      box(x,y,9,.65,'#bcbdbe66');
    }
    function ship(x,y,a,size) {
      local(x,y,a,()=>{
        c.scale(size,size);polygon([[-17,-6],[9,-6],[16,-3],[18,0],[16,3],[9,6],[-17,6]],'#0c2c46');
        polygon([[-17,-6],[9,-6],[15,-4],[18,-1],[15,2],[9,4],[-17,4]],'#64869c');
        box(-16,-5,6,8,'#c0c9be');box(-15,-3,3,5,'#476280');
        for(let i=0;i<4;i++)box(-9+5*i,-4,4,7,pick(['#b96e48','#5589a1','#895c50']));
        circle(14,-1,1.2,'#ffe49b');glow(14,-1,8,'#ffd962');
      });
    }
    ship(1019,564,PI,1.7);ship(891,816,.44,1.6);ship(927,707,PI/2,1.2);
    ship(690,294,.025,.53);ship(109,299,-.11,.43);ship(1036,390,.72,.58);
    // Rail viaduct, platforms, trains.
    const mainRail=spline([[-460,704],[-90,518],[104,507],[251,438],[401,409],[525,352],[696,197],[833,143],[962,153],[1114,93],[1590,-70]]);
    const southRail=spline([[1237,-262],[1101,-27],[1042,123],[905,289],[776,397],[747,528],[773,640],[750,722],[697,814],[393,1100]]);
    const localRail=spline([[-460,24],[49,152],[184,184],[302,121],[417,100],[555,75],[712,194]]);
    const westRail=spline([[-240,1070],[13,847],[158,736],[269,510],[272,437],[292,381],[357,313],[470,202],[530,50],[524,-240]]);
    c.lineCap='butt';
    for(let pts of [mainRail,southRail,localRail,westRail]){
      line(pts,11,'#132336');line(pts,8,'#586774');line(pts,6,'#182333');line(pts,4,'#a2b1b0',[1.5,3.5]);
    }
    c.lineCap='round';
    for(let [x,y,a] of [[308,426,-.20],[668,216,-.65],[916,148,.10],[746,497,-1.49],[177,184,-.08],[408,100,-.03],[261,529,-1.22]]){
      local(x,y,a,()=>{
        box(-26,-8,56,16,'#0a1925');box(-26,-7,56,14,'#516078');
        box(-26,-6,56,12,'#203348');box(-25,-5,52,4,'#445972');
        box(-25,-6,52,.8,'#f7d494');
        for(let i=0;i<4;i++){
          box(-24+i*13,.5,12,4,'#a8bfcc');box(-22+i*13,1,8,2,'#677887');
          box(-24+i*13,4,11,.9,'#ebad44');
        }
        for(let k of [-1,1])glow(21*k,-5,11,'#ffe688','59');
      });
    }

    const routes=D.edges.map(e=>({
      points:[D.nodes[e.a],D.nodes[e.b]].map(n=>[n.x,n.y]),
      kind:e.kind, cross:e.cross
    }));
    // Lesser through streets at the city's outer edges.
    const bypass=[
      [[-415,310],[-12,244],[110,206]],[[161,144],[138,60],[136,-201]],
      [[411,100],[430,12],[415,-65],[418,-200]],[[663,130],[639,26],[673,-206]],
      [[938,149],[944,31],[1080,-206]],[[1002,205],[1190,236],[1232,215],[1598,209]],
      [[185,400],[109,428],[-139,423],[-411,509]],[[304,599],[248,571],[96,679],[-389,780]],
      [[361,662],[343,781],[366,829],[375,1005]],[[421,673],[583,710],[644,771],[675,1000]],
      [[816,418],[905,438],[967,482],[995,481]],[[899,623],[922,621],[940,583],[940,520],[953,474]],
      [[301,651],[144,814],[57,1010]],[[781,685],[724,767],[680,846],[480,1020]],
      [[307,547],[164,524],[120,490],[128,434],[176,451]],
      [[364,610],[328,560],[370,495],[439,439]],
      [[804,469],[899,497],[914,526],[895,571]],[[552,424],[557,490],[522,511],[469,518],[427,569]]
    ];
    for(let points of bypass)routes.push({points,kind:'side'});
    const style={
      fast:[14,'#687887','#537083','#e5bb7d'],
      main:[10,'#788f9d','#4e667c','#d5d0ac'],
      local:[6,'#66798f','#42546a','#adc0c7'],
      side:[6,'#647881','#495d6e','#c1c5ad']
    };
    for(let group of [['side','local','main'],['fast']]){
      let roads=routes.filter(r=>group.includes(r.kind)).sort((a,b)=>style[a.kind][0]-style[b.kind][0]);
      for(let layer=0;layer<4;layer++)for(let {points,kind,cross} of roads){
        let [w,curb,lane,center]=style[kind],fast=kind==='fast',large=fast||kind==='main';
        if(fast)c.lineCap='butt';
        if(layer===0) line(points,w+3,'#0f1a2be0');
        if(layer===1) line(points,w,curb);
        if(layer===2) line(points,w-1.8,lane);
        if(fast)c.lineCap='round';
        if(layer===3){
          line(points,fast?1.5:.8,center+(large?'90':'4d'),fast?null:[4,5]);
          const [[x,y],[u,v]]=points,len=hypot(u-x,v-y);
          local(x,y,Math.atan2(v-y,u-x),()=>{
            if(large)for(let t=14;t<len-10;t+=22){
              const k=pick([-1,1])*(w*.5+.25);
              box(t,k,1.45,1.4,'#ffda88');
              glow(t+.8,k+.3,7,'#ffbf53','59');
            }
            if(kind==='main')for(let j=0;j<5;j++)box(7,-3+j*1.35,2.2,.8,'#b6c3c6cc');
            if(cross)for(let j=-5;j<5;j++)box(len*.44,j,3,1,j%2?'#14171a':'#ffbc49');
            for(let t=12+R()*10;t<len-10;t+=10+R()*18)if(R()<(large?.58:.19)){
              let k=pick([-1,1]),y0=k*w*.23;
              box(t-3,y0-1.15,5.6,2.7,'#233343');
              box(t-2,y0-1.2,4.5,2.1,pick(['#a1becb','#b69e8c','#586674','#2c3742']));
              box(t+(k<0?2:-2.5),y0-.95,.68,1.6,'#efefcc');
              box(t+(k>0?2:-2.5),y0-.95,.68,1.6,'#ff7760');
            }
          });
        }
      }
    }
    // Reduce high-frequency noise in the blocks and retain cool areas at the edges.
    box(bounds.x,bounds.y,bounds.w,bounds.h,'#09122035');
    return surface;
  }

  let cache;
  function mount(canvas,onZoneClick) {
    const base=cache ||= atlas();
    const c=canvas.getContext('2d',{alpha:false});
    const {box,circle,ring,path,line,polygon,glow,local}=brush(c);
    let view, zoomFactor=1, panX=550, panY=395, w=0,h=0,unit=1;
    let hover=null,pointer=null,labels=[],points=[],follow=false;
    const screen=n=>[w/2+(n.x-panX)*unit,h/2+(n.y-panY)*unit];
    const demand=v=>v<.6?1:v<1?2:v<1.65?3:4;
    const color=i=>['#8d9ea7',CYAN,GREEN,AMBER,FIRE][i];
    const traffic=v=>v<.4?2:v<.7?3:4;
    const zoomAt=(delta,p=[w/2,h/2])=>{
      if(!view)return;
      const next=clamp(zoomFactor*Math.pow(1.28,delta),1,3.75);
      panX+=(p[0]-w/2)/unit*(1-zoomFactor/next);
      panY+=(p[1]-h/2)/unit*(1-zoomFactor/next);
      zoomFactor=next;
      if(next<=1) {panX=550;panY=395;follow=false}
      render();
    };
    function resize() {
      const rect=canvas.getBoundingClientRect();
      w=rect.width; h=rect.height;
      if(!(w>0&&h>0))return false;
      const dpr=clamp(window.devicePixelRatio||1,1,2);
      if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)) {
        canvas.width=round(w*dpr);canvas.height=round(h*dpr);
      }
      c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      unit=max(w/(bounds.w-2),h/(bounds.h-2),min(w/1088,h/775))*zoomFactor;
      if(follow) {panX=view.pos.x;panY=view.pos.y}
      panX=clamp(panX,bounds.x+w/(2*unit)+.2,bounds.x+bounds.w-w/(2*unit)-.2);
      panY=clamp(panY,bounds.y+h/(2*unit)+.2,bounds.y+bounds.h-h/(2*unit)-.2);
      return true;
    }
    function pill(x,y,width,height,bg,stroke,r=6) {
      c.beginPath();c.roundRect(x,y,width,height,r);
      c.fillStyle=bg;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
    }
    function heatmap() {
      const {markets,mode,minute,rain}=view;
      const night=clamp((absHour(minute)-5)/2,0,1);
      function absHour(t){return Math.abs(t/60-12)}
      if(night>0)box(0,0,w,h,'rgba(0,7,31,'+(.33*night)+')');
      if(mode==='traffic'){
        box(0,0,w,h,'#07132142');
        for(const e of D.edges) {
          const a=D.nodes[e.a],b=D.nodes[e.b],jam=(markets[a.z].traffic+markets[b.z].traffic)*.5;
          const col=color(traffic(jam)), p=[screen(a),screen(b)],thick=e.kind==='local'?1.8:3.3;
          line(p,thick*2.6*unit,col+'32');line(p,thick*unit,col+'e6');
        }
      }
      for(const [i,m] of markets.entries()) {
        let [x,y]=screen(D.zones[i]);
        let level=mode==='traffic'?traffic(m.traffic):demand(m.demand);
        let col=color(level),r=unit*(97+level*11);
        if(mode==='demand'&&m.demand>0) {
          c.globalCompositeOperation='screen';
          glow(x,y,r,col,['00','19','2d','48','65'][level]);
          if(level>2)glow(x+r*.25,y+r*.1,r*.65,col,'44');
          c.globalCompositeOperation='source-over';
        }
        for(let shop of m.openStores||[]){
          const [u,v]=screen(D.nodes[shop.node]);
          if(mode==='demand'){
            glow(u,v,unit*(20+level*5),col,level>2?'58':'39');
            circle(u,v,max(2.65,2.7*unit),'#102136');circle(u,v,max(1.65,1.85*unit),col);
          }
          if(mode!=='traffic'&&unit>1.04&&shop.node%9!==4){
            const zoomed=unit>1.85;
            const names=zoomed?shop.name:'';
            c.font='600 12px '+cssFont;
            let wid=names?c.measureText(names).width+29:20;
            local(u,v,0,()=>{
              pill(-wid/2,-11,wid,21,'#0a1726ec','#415367');
              cutlery(-wid/2+10,-1,mode==='demand'?col:'#b7cada');
              if(names){c.fillStyle='#d2e1e9';c.textAlign='left';c.textBaseline='middle';c.fillText(names,-wid/2+21,.25)}
            });
          }
          if(night>0)glow(u+4,v+5,15,'#ffba52','5e');
        }
      }
      if(rain>0){
        box(0,0,w,h,'rgba(44,75,114,'+(rain*.055)+')');
        c.beginPath();
        for(let i=0;i<w*h*rain/2500;i++){
          const x=(i*2461.521+minute*13)%w,y=(i*i*17.137+minute*31)%h;
          c.moveTo(x,y); c.lineTo(x-1-rain,y+4+rain*2);
        }
        c.strokeStyle='#91c5f345';c.lineWidth=.8;c.stroke();
      }
      const v=c.createRadialGradient(w/2,h/2,min(w,h)*.3,w/2,h/2,hypot(w,h)*.52);
      v.addColorStop(0,'#07122100');v.addColorStop(.68,'#05122028');v.addColorStop(1,'#03102093');box(0,0,w,h,v);
    }
    function cutlery(x,y,col) {
      local(x,y,0,()=>{
        for(let i=-5;i<0;i+=2)line([[i,-5],[i,-1],[-3,0],[-3,5]],1.15,col);
        line([[4,-5],[4,5]],1.5,col);polygon([[4,-6],[1,-3],[1,1],[4,1]],col);
      });
    }
    function courier(x,y) {
      // A small side-profile player sprite with reflective bag and helmet.
      local(round(x),round(y),0,()=>{
        const size=w<670?.86:1;
        c.scale(size,size);
        glow(0,1,60,LIME,'55');
        ring(0,0,31,1.2,LIME+'70');
        circle(0,2,23,'#071321cf'); circle(0,0,22,LIME);
        ring(0,0,22.8,1.5,'#152b26');ring(0,0,19.5,1.2,'#eeffaf');
        c.lineJoin='round';
        let dark='#0c1c29',metal='#49616b',pale='#fafff3';
        const bike=view.vehicle<2;
        if(view.vehicle===5){
          pill(-14,-3,28,13,dark,null,2);
          polygon([[-14,-2],[-13,-10],[4,-10],[10,-2]],dark);
          polygon([[1,-8],[4,-8],[8,-3],[1,-3]],'#dcfaf7');
          box(-11,-7,9,3,LIME);box(-12,-3,9,1,LIME);box(11,0,3,2,pale);
        }else{
          for(let sign of [-1,1]){
            circle(sign*9,8,5,dark);circle(sign*9,8,2.4,pale);circle(sign*9,8,1,dark);
          }
          if(bike) {
            line([[-9,8],[-4,1],[0,8],[-9,8]],1.8,dark);line([[0,8],[6,1],[9,8]],1.8,dark);
          }else {
            polygon([[-16,5],[-13,0],[-3,0],[0,6],[6,6],[6,-1],[10,-2],[13,2],[5,10],[-1,10],[-4,5]],dark);
            line([[9,1],[6,6],[3,6]],1.4,pale);
            box(-12,1,7,2,'#94afa5');
          }
          line([[10,7],[7,-3],[4,-3]],2,dark);
          polygon([[-6,1],[-4,-6],[1,-7],[2,0],[5,2],[2,8],[-1,8],[0,4]],dark);
          line([[-1,-5],[3,-2],[7,-3]],2.5,dark);line([[0,-4],[3,0],[6,-1]],1,pale);
          pill(-15,-9,10,9,dark,null,1.4);box(-13,-7,6,4,LIME);box(-13,-6,6,1,dark);
          circle(0,-11,5.6,dark);box(1,-12,5,4,dark);box(0,-12,5,2,pale);
          line([[-3.8,-12],[-2,-14],[.4,-14.5]],1,'#9fb2af');
          box(8,-3,2,1.8,pale);
        }
        if(view.vehicle===5)for(let sign of [-1,1]){
          circle(sign*8,9,4,dark);circle(sign*8,9,2,pale);
        }
      });
    }
    function renderRoute() {
      let stops=view.stops||[], route=view.route||[];
      const pts=[screen(view.pos),...route.map(screen)];
      const accent=view.preview?'#ffe082':LIME;
      if(pts.length>1){
        line(pts,15,accent+'30');line(pts,8.5,'#071a2c');line(pts,5,accent);
        if(view.preview)line(pts,2,'#674514',[2,9]);
        else line(pts,1.6,'#fefff7a5',[2,10]);
      }
      points=[];
      for(let [i,stop] of stops.entries()) {
        const [u,v]=screen(stop);
        const col=stop.type==='pickup'?CYAN:stop.type==='drop'?AMBER:'#e4edf4';
        const here=hypot(u-pts[0][0],v-pts[0][1])<34;
        let x=u,y=v;
        if(here) { x+=u>pts[0][0]?29:-29; y+=v>pts[0][1]?20:-20 }
        while(points.some(q=>hypot(x-q.x,y-q.y)<24))y+=25;
        points.push({x,y});
        if(x!==u||y!==v)line([[u,v],[x,y]],2,col);
        circle(x,y,13.5,'#071628');circle(x,y,11.4,col);
        c.font='900 13px '+cssFont;c.fillStyle='#091727';c.textAlign='center';c.textBaseline='middle';
        c.fillText(String(i+1),x,y+.5);
      }
    }
    function district(z) {
      const id=z.id,m=view.markets[id], mode=view.mode;
      const [u,v]=screen(z), [px,py]=screen(view.pos);
      if(u<-130||u>w+130||v<-110||v>h+110)return;
      const active=id===view.selected||id===hover, surge=mode==='demand'&&m.surge;
      const level=mode==='plain'?0:mode==='traffic'?traffic(m.traffic):demand(m.demand);
      const col=color(level), isHome=z.id===5, hero=hypot(u-px,v-py)<30;
      const size=w<680?13:14;
      c.font='700 '+size+'px '+cssFont;
      const width=round(c.measureText(z.name).width)+18+(level?22:0)+(surge||isHome?19:0);
      const height=28;
      let x=round(clamp(u,8+width/2,w-8-width/2)),y=round(v-(hero?48:32));
      const overlap=(x,y,a,b,gap)=>Math.abs(x-a)<width/2+gap&&Math.abs(y-b)<height/2+gap;
      for(const next of [y,v+41,v-62,v+66]) {
        if(next<15||next>h-16||(next<77&&x-width/2<345)||(next>h-65&&x-width/2<250)||overlap(x,next,px,py,24)||points.some(p=>overlap(x,next,p.x,p.y,15)))continue;
        y=round(next);break;
      }
      labels.push({x,y,width,height,id});
      if(!hero&&!points.some(p=>hypot(p.x-u,p.y-v)<19)){
        line([[u,v],[x,y]],2,'#071723');
        line([[u,v],[x,y]],1,active?LIME:'#d5e4f1b0');
        circle(u,v,6,'#091523');ring(u,v,5.5,1.4,active?LIME:'#c5d2de');circle(u,v,3,active?LIME:col);
      }
      local(x,y,0,()=>{
        const left=-width/2;
        pill(left,-height/2+2,width,height,'#02061287',null,6);
        pill(left,-height/2,width,height,active?'#192a27':'#081421ed',active?LIME:surge?AMBER:'#71859a99');
        let tx=left+9;
        if(surge) {
          polygon([[tx+8,-8],[tx,-.2],[tx+5,-.2],[tx+2,8],[tx+13,-2],[tx+8,-2]],AMBER);tx+=19;
        }else if(isHome) {
          polygon([[tx,-.8],[tx+6,-6.8],[tx+12,-.8],[tx+11,-.8],[tx+11,6],[tx+7,6],[tx+7,2],[tx+5,2],[tx+5,6],[tx+1,6],[tx+1,-.8]],LIME);tx+=19;
        }
        c.fillStyle=active?LIME:'#f6fcff';c.textAlign='left';c.textBaseline='middle';c.fillText(z.name,tx,.75);
        if(level)for(let i=0;i<4;i++){
          let height=4+i*3;
          pill(width/2-24+4.4*i,6-height,3.1,height,i<level?col:'#374858',null,1);
        }
      });
    }
    function closures(){
      for(let [i,m] of view.markets.entries())if(m.closed){
        const [x,y]=screen(D.nodes[i*9+4]), [u,v]=screen(D.nodes[i*9+5]);
        const pos=screen(view.pos),mx=(x+u)/2,my=(y+v)/2;
        line([[x,y],[u,v]],5,'#151f2d');
        line([[x,y],[u,v]],3,'#ff6846',[4,3]);
        let dy=hypot(mx-pos[0],my-pos[1])<32?22:0;
        if(dy)line([[mx,my],[mx,my+dy]],2,FIRE);
        circle(mx,my+dy,10,'#091423');circle(mx,my+dy,8,'#f2573f');
        box(mx-5,my+dy-1.7,10,3.4,'#fff');
      }
    }
    function render(){
      if(!view||!resize())return;
      c.lineJoin='round';c.lineCap='round';
      c.drawImage(base,w/2+(bounds.x-panX)*unit,h/2+(bounds.y-panY)*unit,bounds.w*unit,bounds.h*unit);
      heatmap();closures();renderRoute();labels=[];
      for(let z of D.zones)district(z);
      courier(...screen(view.pos));
    }
    const pointerAt=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
    function hit(x,y) {
      const result=labels.find(q=>Math.abs(q.x-x)<q.width/2+3&&Math.abs(q.y-y)<q.height/2+2);
      if(result)return result.id;
      let near=null,distance=max(36,unit*115);
      for(let z of D.zones) {
        const [u,v]=screen(z),d=hypot(u-x,v-y);
        if(d<distance){distance=d;near=z.id}
      }
      return near;
    }
    canvas.style.touchAction='none';
    canvas.addEventListener('pointerdown',e=>{
      if(!view||e.button!==0||pointer)return;
      canvas.setPointerCapture(e.pointerId);
      pointer={x:e.clientX,y:e.clientY,id:e.pointerId,panX,panY,drag:false};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!view)return;
      if(pointer) {
        if(e.pointerId!==pointer.id)return;
        let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
        if(hypot(dx,dy)>4)pointer.drag=true;
        if(pointer.drag){
          canvas.style.cursor='grabbing';hover=null;follow=false;
          panX=pointer.panX-dx/unit;panY=pointer.panY-dy/unit;render();
        }
      }else {
        const id=hit(...pointerAt(e));
        canvas.style.cursor=id===null?'grab':'pointer';
        if(id!==hover){hover=id;render()}
      }
    });
    canvas.addEventListener('pointerleave',()=>{if(hover!==null){hover=null;render()}});
    canvas.addEventListener('pointerup',e=>{
      if(e.pointerId!==pointer?.id)return;
      const id=hit(...pointerAt(e)),drag=pointer.drag;
      pointer=null;canvas.style.cursor=id===null?'grab':'pointer';
      if(!drag&&id!==null)onZoneClick(id);
    });
    canvas.addEventListener('lostpointercapture',()=>{pointer=null});
    canvas.addEventListener('wheel',e=>{
      if(!view||e.ctrlKey)return;
      e.preventDefault();follow=false;zoomAt(-clamp(e.deltaY*.012,-1,1),pointerAt(e));
    },{passive:false});
    const observer=new ResizeObserver(render);observer.observe(canvas);
    return {
      draw(v){
        const newRoute=v.focusId&&v.focusId!==view?.focusId;
        const done=view?.focusId&&!v.focusId;
        view=v;
        if(newRoute&&resize()&&v.route.length){
          const xs=v.route.map(n=>n.x),ys=v.route.map(n=>n.y);
          const left=min(...xs),top=min(...ys),right=max(...xs),bottom=max(...ys);
          const baseUnit=unit/zoomFactor;
          zoomFactor=clamp(min((w-180)/(right-left+85),(h-166)/(bottom-top+72))/baseUnit,1,2.35);
          panX=zoomFactor===1?550:(left+right)/2;panY=zoomFactor===1?395:(top+bottom)/2;
          follow=false;
        }else if(done&&!follow){
          zoomFactor=1;panX=550;panY=395;
        }
        render();
      },
      zoom(delta){zoomAt(delta)},
      reset(){zoomFactor=1;panX=550;panY=395;follow=false;render()},
      locate(){zoomFactor=max(1.65,zoomFactor);follow=true;render()}
    };
  }
  D.city={mount};
})();
