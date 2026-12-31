// TOKACHI 0.1.2 • civil structures. Measured plan geometry; modelled deck grades.
const structure011=(()=>{
  const tourIDs=new Set(OSM.tour.ways),nishiBridge=new Set([177181743,177181748,177181750,177181758,177181839,177181858]);
  const ways=new Map(),nearby=new Map(),supports=new Map(),yards=new Set(INFRA.yards);
  const satsRoad=new Set([177735249,463809942]),satsPath=new Set([557687879,557687880]);
  const bin=(x,z)=>Math.floor(x/64)*10000+Math.floor(z/64);
  function add(map,key,row){if(!map.has(key)) map.set(key,[]);map.get(key).push(row)}
  for(const [index,[id,x,z,X,Z,k,w,original]] of INFRA.rows.entries()){
    if(typeof Cuts18!=='undefined'&&Cuts18.falseDeck(id,x,z,X,Z))continue;
    const s=relief17r.profile(index,original);
    register(id,x,z,X,Z,k,w,s)
  }
  // INFRA only stores spans that were raised before the new junction tables.
  // Extend the same piecewise surface to every intervening approach segment.
  // No changes to OSM positions or the old table / pier indices.
  if(typeof Joints18!=='undefined')for(const [id,k,w,,,,,f] of OSM.roads){
    if(k<2||!ways.has(id))continue;
    const pts=unpack(f);
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[X,Z]=pts[i];
      if(!Joints18.hub(x,z,52)&&!Joints18.hub(X,Z,52))continue;
      if(ways.get(id).some(t=>dist(t,x,z)<.0002&&dist(t,X,Z)<.0002))continue;
      register(id,x,z,X,Z,k,w,[0,0,0,0,Math.round(100*Math.hypot(X-x,Z-z)),0,0,0])
    }
  }
  function register(id,x,z,X,Z,k,w,s){
    const len=Math.hypot(X-x,Z-z);
    if(!len)return;
    const dx=(X-x)/len,dz=(Z-z)/len;
    const r={id,x,z,dx,dz,len,k,w,s};
    add(ways,id,r);
    if(k>0){
      const n=Math.ceil(len/32);
      for(let j=0;j<=n;j++){
        let cell=bin(x+dx*len*j/n,z+dz*len*j/n),a=nearby.get(cell);
        if(!a||a[a.length-1]!==r)add(nearby,cell,r);
      }
    }
  }
  for(const [i,...p] of INFRA.piers)add(supports,i,p);
  function projection(r,x,z){return (x-r.x)*r.dx+(z-r.z)*r.dz}
  function dist(r,x,z){
    const t=clamp(projection(r,x,z),0,r.len);
    return (x-r.x-t*r.dx)**2+(z-r.z-t*r.dz)**2
  }
  function where(r,t){
    const s=r.s;let u=0,v=s.length/4-1;
    while(u+1<v){let j=(u+v)>>1;if(s[j*4]<=t*100)u=j;else v=j}
    return u*4
  }
  function surface(r,x,z){
    // Keep the longitudinal profile independent of ground across the road.
    // Surface clips in Cuts18 are handled before this ordinary span path.
    if(r.k>=2&&typeof Joints18!=='undefined'&&Joints18.hub(x,z,120)){
      const s=clamp(projection(r,x,z),0,r.len);
      x=r.x+s*r.dx;z=r.z+s*r.dz
    }
    const y=designHeight(r,x,z);
    return typeof Joints18==='undefined'?y:Joints18.fit(x,z,y,r.k,r.id)
  }
  function designHeight(r,x,z){
    let t=clamp(projection(r,x,z),0,r.len),i=where(r,t),s=r.s;
    let f=clamp((100*t-s[i])/(s[i+4]-s[i]||1),0,1);
    const dy=mix(s[i+1],s[i+5],f)*.01;
    if(dy<=.003)return ground(x,z);
    const y=mix(s[i+2],s[i+6],f)*.01;
    return Math.max(ground(x,z)+Math.min(.03,dy),mix(ground(x,z)+dy,y,clamp(dy/1.1,0,1)));
  }
  function roadH(x,z,id){
    let best=Infinity,res=null;
    const target=bin(x,z),tour=id==null&&typeof S!=='undefined'&&S.drive&&!(typeof Routes18!=='undefined'&&Routes18.active);
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
      let rows=nearby.get(target+di*10000+dj);if(!rows)continue;
      for(let r of rows){
        if(id!==undefined&&id!==null&&r.id!==id||tour&&!tourIDs.has(r.id))continue;
        let d=dist(r,x,z);if(d<(r.w*.5+.85)**2&&d<best){best=d;res=r}
      }
    }
    if(id==null&&!tour&&typeof Joints18!=='undefined'){
      const plane=Joints18.plaza(x,z,2);
      if(plane!==undefined)return plane
    }
    if(!res)return ground(x,z);
    if(!tour&&id==null&&best>.05&&typeof cells!=='undefined'){
      // Resolve an underpass from the nearest centerline, before choosing a deck.
      const u=floor(x/TILE),v=floor(z/TILE);
      for(let a=u-1;a<=u+1;a++)for(let b=v-1;b<=v+1;b++){
        let cell=cells.get(a*2000+b);if(!cell)continue;
        for(let [p,q,r] of cell.r){
          if(!r[1]||r[0]===res.id)continue;
          const X=q[0]-p[0],Z=q[1]-p[1],t=clamp(((x-p[0])*X+(z-p[1])*Z)/(X*X+Z*Z||1),0,1);
          if((p[0]+t*X-x)**2+(p[1]+t*Z-z)**2<best-.03)return ground(x,z)
        }
      }
    }
    return surface(res,x,z)
  }
  function elevatedRoad(g,a,b,r,lod){
    const [id,k,w,n,one]=r,rows=ways.get(id);if(!rows)return false;
    const [x,z]=a,[X,Z]=b,d=hypot(X-x,Z-z);
    if(d<.01)return true;
    let R=rows.find(t=>dist(t,x,z)<.0002&&dist(t,X,Z)<.0002);
    if(!R)return false;
    if(nishiBridge.has(id)||!k&&x< -6000&&x> -6130&&z< -365&&z> -490)return true;
    if(!k&&x>4450&&x<4560&&z>705&&z<792){
      if(id===558327796&&abs(x-4501.6)<.2)pedestrianStation(g,lod);
      return true
    }
    let start=projection(R,x,z),end=projection(R,X,Z);
    if(end<start)return elevatedRoad(g,b,a,r,lod);
    const A=atan2(Z-z,X-x),L=local(g,x,z,A),save=g.offset,s=R.s;
    // Batch leaves custom offsets untouched, so subdivide the top skin and
    // lane boundaries in exactly the same local frame as girders and kerbs.
    const stroke=L.line;
    L.line=(u,v,U,V,w,h,c,tex=-1)=>{
      const count=max(1,Math.ceil(hypot(U-u,V-v)/(lod>1?6:2.3))),across=abs(v-V)<.001?Math.ceil(w/4):1;
      for(let j=0;j<count;j++)for(let k=0;k<across;k++){
        const t=j/count,f=(j+1)/count,offset=w*((k+.5)/across-.5);
        stroke(mix(u,U,t),mix(v,V,t)+offset,mix(u,U,f),mix(v,V,f)+offset,w/across,h,c,tex)
      }
    };
    const sRoad=satsRoad.has(id),sPath=satsPath.has(id),ped=k===0;
    const half=w/2,outer=sRoad?5.28:sPath?1.52:half+(k>=3?.65:.27);
    const deck=sPath||ped?0x969e9f:0xbcbeb9,post=0x8f989d,bar=sRoad||sPath?0xc2ced0:0xadb9ba;
    g.offset=(xx,zz)=>surface(R,xx,zz);
    try{
      // Direct span treatment prevents generic light poles or trees on a viaduct.
      let raised=false,lo=where(R,start+.0001),hi=where(R,end-.0001);
      for(let i=lo;i<=hi;i+=4)if(s[i+1]||s[i+5]||s[i+3])raised=true;
      if(!raised&&(typeof Joints18==='undefined'||k<2||!(Joints18.hub(x,z,52)||Joints18.hub(X,Z,52))))return false;
      const asphalt=k>=3?0x676e76:ped?0xbbbcb6:k===1?0x86898e:0x777b80;
      const step=lod>1?12:5;
      const deckSpan=(u,v,t)=>{
        if(v-u<.002)return;
        const viaduct=t>0;
        for(let j=u;j<v-.001;j+=step){
          let m=Math.min(v,j+step),len=m-j,c=(j+m)*.5;
          const [a,b]=L.point(c,0),height=g.offset(a,b)-ground(a,b);
          if(viaduct){
            const thick=ped?.24:sRoad?.55:t>1?.54:.35;
            L.box(c,.012-thick*.5,0,len+.06,thick,2*outer,deck);
            if(lod<2){
              for(let f of [-1,1]){
                let off=outer-.19;
                L.box(c,.157,f*off,len+.04,.24,.38,0xd9d8cc);
                L.box(c,.97,f*off,len+.08,.115,.125,bar);
                L.box(c,.55,f*off,len+.08,.13,.085,post);
                if(!lod) L.box(c,.78,f*off,len+.07,.068,.063,bar);
                if(!ped&&height>thick+.2){
                  let dep=sRoad?1.55:t>=2?1.11:Math.min(.69,Math.max(.17,height*.37));
                  L.box(c,-thick-dep*.5,f*outer*.69,len+.08,dep,.46,0x939b9a);
                  L.box(c,-thick-dep+.06,f*outer*.69,len+.08,.21,.92,0x747e80);
                  if(sRoad)L.box(c,-thick-dep*.5,f*outer*.23,len+.06,dep,.54,0x9ea7a7);
                }
              }
            }
          }else if(height>.025){
            // Retaining faces bed into the natural terrain on the approaches.
            let tall=height+1.38;
            L.box(c,-.025-tall*.5,0,len+.05,tall,w+.45,0xb6b5a9);
            if(r[6]==='E60;236'&&height>.32)
              relief17r.shoulder(g,L,j,m,half,false,lod);
          }
        }
        if(viaduct&&lod<2) for(let j=u+.38;j<v;j+=lod?5:2.35){
          for(let f of [-1,1])L.box(j,.59,f*(outer-.19),.105,.83,.105,post)
        }
      };
      for(let i=lo;i<=hi;){
        let j=i,t=s[i+3];
        while(j<hi&&s[j+7]===t)j+=4;
        deckSpan(max(0,s[i]*.01-start),min(d,s[j+4]*.01-start),t);
        i=j+4;
      }
      if(!ped&&k>=3){
        const count=max(1,Math.ceil(d/(lod>1?6:2.3)));
        for(let i=0;i<count;i++)g.line(...L.point(d*i/count,0),...L.point(d*(i+1)/count,0),w,.082,asphalt,16+clamp(n||1,1,6))
      }else L.line(0,0,d,0,w,ped?.073:.082,asphalt,lod||ped?-1:0);
      if(lod<2&&!ped){
        if((k>=3||s[lo+3])&&!(typeof Joints18!=="undefined"&&Joints18.hub((x+X)*.5,(z+Z)*.5))) for(let side of [-1,1])L.line(0,side*(half-.23),d,side*(half-.23),.14,.105,ivory);
        if(k>=3)for(let j=1;j<n;j++){
          if(typeof Joints18!=='undefined'&&Joints18.hub((x+X)/2,(z+Z)/2)){
            const o=w*(j/n-.5),solid=!one&&abs(o)<.01;
            for(let p=0;p<d;p+=1){
              const [px,pz]=L.point(p+.5,o);
              if(Joints18.plaza(px,pz,1.6)!==undefined||!solid&&(p+start)%10>5)continue;
              L.line(p,o,min(p+1,d),o,.15,.11,ivory)
            }
            continue
          }
          const o=w*(j/n-.5);
          if(!one&&abs(o)<.01)L.line(0,o,d,o,.16,.11,z>5650?0xf0b448:ivory);
          else for(let p=-((start%10)+10)%10;p<d;p+=10)if(p+5>0)L.line(max(0,p),o,min(d,p+5),o,.15,.11,ivory)
        }
      }
      if(sRoad&&lod<2){
        for(let p=18;p<R.len;p+=39)if(p>=start&&p<end){
          let u=p-start,v=-4.78;
          L.box(u,4.82,v,.16,9.55,.16,0x899498);
          L.box(u,9.52,v+1.19,.13,.14,2.55,metal);
          L.box(u,9.44,v+2.59,.42,.145,.84,ivory);
          if(p===18){
            L.box(u+3,1.78,v,.11,3.43,.11,metal);
            let J=local(g,...L.point(u+3,v),A+pi/2);
            J.sign(0,2.94,.078,3.25,1.18,'札 内 橋\nSatsunai Bridge',0x236391);
          }
        }
      }
      if(lod<2){
        for(const [cx,cz,abut,span] of supports.get(id)||[]){
          const u=projection(R,cx,cz);
          if(dist(R,cx,cz)>.01||u<start-.013||u>end+.013||u>=end-.005&&end<R.len-.015)continue;
          const h=surface(R,cx,cz)-ground(cx,cz),j=clamp(u-start,.1,d-.1);
          if(h<.29)continue;
          const cap=sRoad?1.89:ped?.31:h>3?1.18:.53;
          const base=h+1.32;
          if(abut){
            L.box(j,-base*.5-.05,0,1.03,base,2*outer-.07,0x989d96);
          }else if(h>cap){
            const y=(base+cap)*-.5;
            L.box(j,y,0,sRoad?2.25:1.45,base-cap+.17,outer*1.14,0xb1b3ac);
            L.box(j,-cap,0,sRoad?3.1:2.38,.85,outer*1.85,0xc1c4be);
            L.box(j,-h+.12,0,sRoad?3.49:2.63,.94,outer*1.38,0x878e88);
            if(sRoad){
              L.line(j,-4,j,4,.12,.117,0x535b60);
              for(let q of [-3.6,-1.2,1.2,3.6])L.box(j,-1.54,q,1.63,.62,.89,0x777e7b)
            }
          }
        }
      }
      return true
    }finally{g.offset=save}
  }
  // Public footbridge at Satsunai. Align its spine to OSM 558327796.
  // Roof, framing and staircase inclinations are estimated from the station view.
  function pedestrianStation(g,lod){
    const save=g.offset,H=ground(4507,757),F=local(g,4507,757,.652);
    g.offset=()=>H;
    try{
      const wood=0x8c6148,wall=0xddd6c7,ridge=0x50636a;
      function node(u,y,v){const [x,z]=F.point(u,v);return [x,y,z]}
      F.box(-3.55,6.38,-11.3,3.16,.51,31.1,wood);
      for(const side of [-1,1]){
        const u=-3.55+side*1.49;
        F.box(u,7.1,-11.3,.18,.98,31.05,wall);
        F.box(u,8.31,-11.3,.15,1.53,31.03,0x93aeb2);
        F.box(u,9.17,-11.3,.22,.26,31.05,wood);
        g.face([node(u+.31*side,9.32,-27.22),node(-3.55,10.39,-27.22),node(-3.55,10.39,4.55),node(u+.31*side,9.32,4.55)],ridge);
        for(let v=-26.6;v<4.6;v+=2.52) F.box(u,7.94,v,.24,2.83,.153,wood);
        for(const v of [-26.3,3.9]){
          F.box(u,3.16,v,.61,6.32,.71,0x878785);
          F.box(u,.44,v,.94,.87,1.07,0xa8aca6)
        }
      }
      for(const [v,end] of [[-26.3,-17.1],[3.9,-26.8]]){
        F.box(-3.55,6.04,v,3.87,.45,1.6,wood);
        const st=38,len=-3.55-end;
        for(let j=0;j<st;j++){
          const h=6.63*(1-j/st),x=-3.55-len*(j+.5)/st;
          F.box(x,h-.18,v,len/st+.025,.36,2.83,0xaba9a2);
          if(!lod&&j%4===0)for(const s of [-1,1])F.box(x,h+1.35,v+s*1.39,.14,2.87,.2,wood);
        }
        for(const s of [-1,1]){
          let a=v+s*1.39;
          g.face([node(-3.55,5.89,a),node(-3.55,7.81,a),node(end,1.19,a),node(end,-.44,a)],wall);
          g.face([node(-3.55,7.81,a),node(-3.55,9.31,a),node(end,2.69,a),node(end,1.19,a)],0x9ab1b2);
          g.face([node(-3.55,9.3,a+.27*s),node(-3.55,10.39,v),node(end-.6,3.74,v),node(end-.6,2.68,a+.27*s)],ridge);
          F.box(-3.55-len*.5,1.61,a,.38,3.22,.45,wood);
        }
        const lift=v<0?-1:-4,lz=v<0?-26:7.63;
        F.box(lift,4.72,lz,3.38,9.42,3.55,wall);
        F.box(lift,9.58,lz,3.63,.33,3.88,ridge);
        const dir=v<0?-1:1,front=lz+dir*1.78;
        F.box(lift,4.9,front,1.79,8.37,.08,0x6e8a8d);
        F.box(lift,1.2,front+dir*.089,1.58,2.32,.15,0x425965);
        F.box(lift,1.17,front+dir*.17,.055,2.31,.04,metal);
        F.box(lift,2.98,front+dir*.68,2.94,.21,1.55,wood);
        F.box(lift,2.59,front+dir*.1,2.53,.47,.09,0x304963);
        const B=local(g,...F.point(lift,front+dir*.16),.652+(dir<0?pi:0));
        B.sign(0,2.59,0,2.47,.42,'自由通路   ↑',0x304963,ivory);
        F.box(lift,.1,lz+dir*2.8,3.6,.19,2.3,0xb9b7a9);
        for(const s of [-1,1])F.box(lift+1.68*s,5.96,lz,.12,4.64,1.93,0x75939a);
        F.box(lift,6.47,(lz+v)/2,2.92,.4,abs(lz-v)+.1,wood);
      }
    }finally{g.offset=save}
  }
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  const taper=(x,a,b)=>smooth((x-a)/(b-a));
  function railH(x,z,id){
    const h=ground(x,z),base=h+.47;
    let y=base;
    if(x>=-6120&&x<=-5250){
      // Two valley crossings, still paired with adjacent freight sidings.
      y=mix(base,65.28,taper(x,-5990,-5750)*taper(x,-5350,-5680));
    }else if(x>=-5050&&x< -4616){
      y=mix(base,54.55+.002*(-4760-x),taper(x,-5000,-4830)*taper(x,-4628,-4730));
    }else if(x>=-3930&&x<=-3246.9){
      let gain=taper(x,-3930,-3246.9);
      y=mix(base,h+8.4,gain);
    }else if(x>-3246.9&&x<=1630)y=h+8.4;
    else if(x>1630&&x<2462.5){
      // One continuous profile from RC viaduct onto the river girder bridge.
      const h1=ground(1630,859.7)+8.4,h2=ground(2462.5,1080.6)+.47;
      y=mix(h1,h2,(x-1630)/832.5);
      y=mix(h+8.4,y,taper(x,1630,1740));
    }else if(x>4620&&x<5300)y=mix(base,37.96,taper(x,4638,4816)*taper(x,5260,4870));
    else if(x>5600&&x<6140)y=base+2.25*taper(x,5620,5700)*taper(x,6040,5802);
    y=max(base,y);
    for(const [u,v,a,w] of INFRA.cross){
      const r=(x-u)**2+(z-v)**2;
      if(r<900)y=mix(h+.117,y,smooth((sqrt(r)-w*.65-1.2)/14))
    }
    return y
  }
  function crossing(g,u,v,A,w,ext){
    const L=local(g,u,v,A),B=(...p)=>L.box(...p);
    // Flangeway panels are flush with the adjoining roadway. The barriers
    // remain raised because this is a scenery prototype without train operation.
    L.line(-ext+.8,0,ext-.8,0,w+.47,.094,0x565d61);
    for(let j=-ext+1;j<ext-.75;j+=.61)L.line(j,-w*.5,j,w*.5,.027,.105,0x454745);
    for(const s of [-1,1]){
      let p=s*ext,q=s*(w/2+.57);
      L.line(p+s*.8,-w*.47,p+s*.8,w*.47,.32,.113,ivory);
      B(p,1.94,q,.17,3.89,.17,0x343a42);
      B(p,.6,q,.69,1.13,.71,0xb79037);
      for(let i=0;i<7;i++)B(p,1.19+i*.37,q,.18,.19,.18,0xf8c73e);
      for(let side of [-1,1]){
        B(p,2.34,q+side*.24,.33,.42,.42,0x242c31);
        B(p+s*.186,2.35,q+side*.24,.075,.24,.24,0x933424);
        for(let k=0;k<7;k++){
          const a=(k-3)*.175,h=3.38+side*a,b=h+.174;
          const create=(i,y)=>{let [x,z]=L.point(p+s*.145,q+i);return [x,y,z]};
          g.face([create(a,h),create(a+.177,h+side*.177),create(a+.177,b+side*.177),create(a,b)],k%2===0?0xf1b62c:0x31353b);
        }
      }
      for(let k=0;k<14;k++)B(p+s*.49,.85+k*.32,q-.29*s,.085,.33,.085,k%2===0?0xf7c32a:0x2f3439);
      B(p+s*.49,.65,q-.29*s,.36,.72,.38,0xd8b05a)
    }
  }
  function rail(g,a,b,e,id,lod){
    const [x,z]=a,[X,Z]=b,d=hypot(X-x,Z-z);
    if(d<.01)return;
    const A=atan2(Z-z,X-x),L=local(g,x,z,A),saved=g.offset;
    const mainBridge=id===545661686,yard=yards.has(id);
    const head=(u,v)=>railH(u,v,id);
    const control=(u,v)=>head(u,v)-ground(u,v);
    // West of Hakurindai the untagged lead-in is on fill until the elevated
    // way starts. Keep the original track profile, apparatus and bridge spans.
    const fill=id===174716899&&(x+X)/2>=-3930;
    const centre=(x+X)/2,elev=!fill&&(e||control(centre,(z+Z)/2)>1.3);
    const beam=mainBridge?0x477077:0xb0b3ac;
    const throughStation=(u,v)=>(u>20&&u<305&&v>65&&v<360)||(u>-2970&&u< -2822);
    g.offset=head;
    try{
      const shared=viaduct12.railDeck(g,a,b,id,lod);
      for(let j=0;j<d;j+=lod===2?10:5){
        const n=min(d,j+(lod===2?10:5)),m=(j+n)*.5,len=n-j;
        const [u,v]=L.point(m,0),h=control(u,v);
        const on=elev&&h>1.2;
        // Deck and subgrade. The mainline is not electrified, so there is
        // no overhead wire or traction mast generation on any track here.
        if(shared){
          // A single shared deck has already been drawn for these tracks.
        }else if(on){
          const half=mainBridge?2.19:2.37;
          L.box(m,-.75,0,len+.07,.66,half*2,mainBridge?0x969e9d:0xb0b1ad);
          if(lod<2){
            for(const s of [-1,1]){
              L.box(m,-1.265,s*1.34,len+.09,mainBridge?1.01:.58,mainBridge?.25:.59,beam);
              if(mainBridge)L.box(m,-1.76,s*1.34,len+.07,.11,.53,0x365461);
              if(throughStation(u,v)||u> -328&&u<560||yard||h<2.1)continue;
              if(mainBridge){
                L.box(m,.55,s*2.02,len+.12,.07,.07,0x9aa6a7);
                L.box(m,.17,s*2.02,len+.12,.055,.065,0x93a3a7);
                for(let p=j+.23;p<n;p+=2.38)L.box(p,.054,s*2.02,.064,1.05,.074,0x859da1);
              }else{
                L.box(m,.065,s*2.26,len+.054,1.04,.17,0xb5b5ae);
                L.box(m,.645,s*2.26,len+.056,.12,.25,0xd5d3c8);
              }
            }
          }
        }else if(h>.5){
          L.box(m,-.34-h*.5,0,len+.05,h+.23,3.52,0x938f7e);
          if(fill)relief17r.shoulder(g,L,j,n,1.80,true,lod)
        }
        // The rail bed, sleepers, rail heads, switch blades and check rails are
        // emitted once by railwater17.Rails on this same elevation profile.
      }
      if(lod<2){
        if(elev&&!shared){
          const spacing=mainBridge?26.665:18.5;
          for(let j=0;j<d;j+=spacing){
            let p=j+spacing*.47;
            if(mainBridge){
              const along=(x-1997.4)*.9639+(z-952.8)*.2667;
              p=j+(spacing-(along%spacing))%spacing
            }
            if(p>=d)continue;
            const [u,v]=L.point(p,0),h=control(u,v);
            if(h<1.34||throughStation(u,v)||overRoad(u,v,2.05))continue;
            const cap=mainBridge?1.87:1.46;
            const foot=h+(railwater17.at(u,v)?railwater17.depth:0);
            L.box(p,-(foot+cap+1.12)*.5,0,mainBridge?2.18:1.34,foot+1.27-cap,mainBridge?3.2:2.55,0xb1b0a7);
            L.box(p,-cap-.18,0,mainBridge?2.78:2.48,.63,4.42,0xc9c8bc);
            L.box(p,-foot+.06,0,mainBridge?3.45:2.27,.68,3.49,0x929484);
            if(mainBridge)for(let s of [-1,1])L.box(p,-1.76,s*1.34,.74,.39,.7,0x3b5155)
          }
        }
      }
      if(!lod&&!yard&&d>52&&!mainBridge){
        const [u,v]=L.point(21,0);
        if(!throughStation(u,v)&&!overRoad(u,v,.81)&&!INFRA.cross.some(([a,b])=>hypot(u-a,v-b)<14)){
          const side=x<X?1:-1,off=side*(elev?2.13:2.55);
          if(Math.abs(Math.floor(u/120))%3===0){
            L.box(21,1.74,off,.132,4.25,.132,0x7d8382);
            L.box(21,3.78,off,.28,1.42,.57,0x2b3439);
            for(let j=0;j<3;j++) L.box(20.828,4.2-.43*j,off,.1,.26,.265,j===2?0xdb3e27:0x455459)
          }else{
            L.box(21,.19,off,.42,1.12,.65,0xc5cbca);
            L.box(21,.76,off,.48,.06,.76,metal);
          }
        }
      }
      if(!lod){
        for(const [u,v,ang,w,l,target] of INFRA.cross){
          if(id!==target)continue;
          let p=(u-x)*cos(A)+(v-z)*sin(A),q=(v-z)*cos(A)-(u-x)*sin(A);
          if(p<-.05||p>=d-.05||abs(q)>3.9)continue;
          g.offset=ground;crossing(g,u,v,ang,w,l);g.offset=head;
        }
      }
    }finally{g.offset=saved}
  }
  return {rail,railH,roadH,elevatedRoad}
})();
function rail011(g,a,b,e,id,lod){return structure011.rail(g,a,b,e,id,lod)}
function bridge011(g,a,b,r,lod){
  if(typeof pave17!=='undefined'&&pave17.replaced(r,a,b))return true;
  if(typeof Cuts18!=='undefined'&&Cuts18.replace(a,b,r))return true;
  if(typeof Seiryu18!=='undefined'&&Seiryu18.ids.has(r[0]))return true;
  // The two full-span models share a single cross-section between carriageways.
  if(typeof bridges15!=='undefined'&&bridges15.ids.has(r[0]))return true;
  if(r[0]===1371948639||r[0]===1371948640){
    if(r[0]===1371948640&&abs(a[0]-77)<.001&&abs(a[1]-117.3)<.001)nishi3Street12(g,lod);
    return true;
  }
  return structure011.elevatedRoad(g,a,b,r,lod)
}
function roadElevation(x,z,id){
  if(typeof Cuts18!=='undefined'){const y=Cuts18.elevation(x,z,id);if(y!==undefined)return y}
  if(typeof Routes18!=='undefined'){const h=Routes18.height(x,z,id);if(h!==undefined)return h}
  if(typeof Seiryu18!=='undefined'){const h=Seiryu18.elevation(x,z,id);if(h!==undefined)return h}
  if(z< -290&&typeof bridges15!=='undefined'){
    const h=bridges15.elevation(x,z,id);
    if(h!==undefined)return h
  }
  if(typeof Pavement18R!=='undefined'){
    const y=Pavement18R.height(x,z,id);if(y!==undefined)return y
  }
  return structure011.roadH(x,z,id)
}
function railElevation(x,z,id){return structure011.railH(x,z,id)}

// 0.1.2. One continuous deck under the actual adjacent track centrelines.
// All civil coordinates are metres, relative to the 0.1.1 rail-head profile.
const viaduct12=(()=>{
 const origin=[149.01,188.42],axis=.553889,ca=cos(axis),sa=sin(axis);
 const along=(x,z)=>(x-origin[0])*ca+(z-origin[1])*sa;
 const uv=([x,z])=>[along(x,z),(origin[0]-x)*sa+(z-origin[1])*ca];
 const point=(u,v)=>[origin[0]+ca*u-sa*v,origin[1]+sa*u+ca*v];
 const P=(u,y,v)=>{const [x,z]=point(u,v);return [x,y,z]};
 const tracks=[],deck=new Map(),railIds=new Set();
 const W=-176,E=-51,Tower=W+65,East=165;
 for(const [id,e,f] of OSM.rails){
  if(!e)continue;
  const p=unpack(f);
  if(!p.every(([x,z])=>x>=-3246.91&&x<=1807.11))continue;
  railIds.add(id);
  const q=p.map(uv);
  for(let j=1;j<q.length;j++){
   let [[a,b],[c,d]]=[q[j-1],q[j]].sort((l,r)=>l[0]-r[0]);
   if(c-a>.001)tracks.push({id,a,b,c,d,k:(d-b)/(c-a)});
  }
 }
 const start=min(...tracks.map(r=>r.a)),end=max(...tracks.map(r=>r.c));
 function slice(u){
  let lo=Infinity,hi=-Infinity,owner=null;
  for(let r of tracks){
   if(u<r.a-.0001||u>r.c+.0001)continue;
   const v=r.b+r.k*(u-r.a),ext=2.74*hypot(1,r.k);
   if(v-ext<lo){lo=v-ext;owner=r.id}
   hi=max(hi,v+ext);
  }
  // Continue the deck beyond the end of a diverging siding. Without the
  // allowance a 5 m section could clip the track bed near its buffer stop.
  if(u>East&&u<310)for(let r of tracks){
   const t=clamp(u,r.a,r.c),distance=abs(t-u);
   if(distance>0&&distance<9){
    const v=r.b+r.k*(t-r.a),extra=max(0,2.8-.24*distance);
    lo=min(lo,v-extra);hi=max(hi,v+extra);
   }
  }
  const width=mix(25.044,32.656,clamp((u-W)/125,0,1));
  if(u<W){const t=clamp(1+(u-W)/25,0,1);lo=mix(lo,-4,t);hi=mix(hi,21.044,t)}
  else if(u<=E){
   lo=mix(-4,0,(u-W)/125);
   hi=lo+width;
  }else if(u<East){
   lo=0;hi=mix(32.656,34.5,clamp((u-E)/6,0,1));
  }else{
   const t=clamp((u-East)/22,0,1);lo=mix(0,lo,t);hi=mix(34.5,hi,t)
  }
  return {u,lo,hi,owner}
 }
 for(const [a,b] of [[start,W],[W,E],[East,end]]){
  const pc=a===W,n=Math.ceil((b-a)/5);
  let A=slice(a);
  for(let j=1;j<=n;j++){
   const B=slice(mix(a,b,j/n)),m=(A.u+B.u)*.5,owner=slice(m).owner;
   if(!deck.has(owner))deck.set(owner,[]);
   deck.get(owner).push({A,B,m,pc,serial:j});
   A=B;
  }
 }
 const rc=0xc4c2b8,grey=0xa9aaa4,dark=0x767e80,soot=0x4d5457;
 // A tapered prism beneath the tracks. Build its soffit explicitly because
 // boxes defined below the local origin conventionally omit their bottom.
 function shell(g,A,B,inset,top,base,colour,under,tex=11){
  const ring=({u,lo,hi},y)=>[P(u,y,lo+inset),P(u,y,hi-inset)];
  const [a,b]=ring(A,top),[c,d]=ring(B,top);
  const [e,f]=ring(A,base),[h,i]=ring(B,base);
  g.face([a,b,d,c],colour);
  g.face([e,h,i,f],under,tex,1,max(1,round((A.hi-A.lo)/3)));
  for(const wall of [[e,a,c,h],[f,i,d,b],[e,f,b,a],[h,c,d,i]])g.face(wall,colour,tex)
 }
 function wall(g,A,B,side,off,w,y,h,col,tex=-1){
  let a=(side===1?A.hi:A.lo)+off*side,b=(side===1?B.hi:B.lo)+off*side;
  const f=(u,t)=>({u,lo:t-w*.5,hi:t+w*.5});
  shell(g,f(A.u,a),f(B.u,b),0,y+h*.5,y-h*.5,col,dark,tex)
 }
 function strip(g,L,lod,{A,B,m,pc,serial}){
  const slab=pc?-1.21:-1.04,base=pc?-3.38:-2.11;
  const [x,z]=point(m,(A.hi+A.lo)/2),hak=x>-2960&&x< -2838;
  shell(g,A,B,0,-.45,slab,rc,dark);
  shell(g,A,B,pc?1.47:.52,slab+.06,base,pc?0xb0b0a8:0xaaaead,0x696e70);
  for(const s of [-1,1]){
   const v=s>0?B.hi:B.lo;
   if(!hak&&!(pc&&A.u>=-71&&s>0)){
    wall(g,A,B,s,-.16,.31,.097,1.16,0xcac8bf,11);
    if(!lod){
     wall(g,A,B,s,-.16,.39,.705,.094,0xd8d6ce);
     L.box(B.u-.012,.016,v+.007*s,.024,1.24,.03,grey);
    }
   }
   if(lod>=2)continue;
   wall(g,A,B,s,-.037,.142,slab+.135,.24,0xd7d5cf);
   wall(g,A,B,s,pc?-1.45:-.46,.125,base+.151,.22,dark);
   if(!lod){
    // Slab joints, exposed drainage channels and drip edges.
    wall(g,A,B,s,-.71,.12,slab-.046,.083,0x8c8e87);
    if(serial%4===0){
     L.box(B.u,slab*.61,v+.03*s,.063,1.06,.093,0x606369);
     L.box(B.u,slab-.08,v-.39*s,.23,.43,1.19,0x9fa5a0,11);
     L.box(B.u,slab-.56,v-.87*s,.14,1.12,.15,0x818889);
    }
    if(pc&&A.u<-71){
     // Raised reliefs on the parapet. The south-eastern mountains were
     // identified in the street reference, the other profiles are indicative.
     const u=A.u,V=k=>mix(s>0?A.hi:A.lo,v,k)+s*.054,N=(k,y,thick=0)=>P(mix(u,B.u,k),y,V(k)+s*thick);
     let t=.49+.095*cos(serial*2.8);
     if(s>0||u<-111){
      g.face([N(0,-.29),N(.41,t-.11),N(1,-.29)],0x817e70,11);
      g.face([N(.11,-.29,.015),N(.68,t,.015),N(1,-.29,.015)],0x929081,11);
      g.face([N(.31,-.29,.021),N(.68,t,.021),N(.76,-.29,.021)],0xa9a494,11);
      g.face([N(.68,t,.03),N(.52,t-.225,.03),N(.75,t-.181,.03)],0xe2e1d9);
     } else {
      for(let i=0;i<5;i++)g.face([N(.2*i,-.26),N(.2*i+.085,t+.1*sin(i)),N(.2*i+.18,-.26)],0x999d92);
     }
    }
   }
  }
  if(lod>=2||pc)return;
  if(serial%3!==2)return;
  const r=slice(m),w=r.hi-r.lo,centre=(r.lo+r.hi)/2;
  const [U,V]=point(m,centre),head=railElevation(U,V)-ground(U,V);
  if(head<2.6)return;
  if(hak&&abs(x+2909)<10)return;
  // Select only supports whose entire shaft and foot are clear of vehicle
  // centreline buffers. Adjacent elevated tracks share a transverse cap.
  const n=max(1,round(w/6.7)),pillars=[];
  for(let j=0;j<n;j++){
   let z=r.lo+w*(j+.5)/n;
   if(!overRoad(...point(m,z),2.19))pillars.push(z);
  }
  if(!pillars.length)return;
  L.box(m,-2.48,centre,1.94,.87,w-.34,rc,11);
  for(const z of pillars){
   L.box(m,-(head+2.46)*.5,z,1.37,head-2.18,1.6,rc,11);
   if(lod)continue;
   L.box(m,.13-head,z,1.94,.42,2.1,grey,11);
   L.box(m,-2.89,z,1.64,.52,1.98,0xb1b4b0,11);
   L.box(m,-2.09,z,1.7,.28,2.36,dark);
   if(overRoad(...point(m,z),5.2)){
    for(let j=0;j<4;j++)L.box(m,-head+.52+.17*j,z,1.388,.174,1.621,j%2===0?0xd5ad45:0x363c3e)
   }
  }
 }
 function stay(g,u,v,V,top){
  const foot=-.44,du=u-Tower,dv=V-v;
  const pointAt=(i,j,k)=>P(Tower+du*i,mix(top,foot,i)+j,v+dv*i+k);
  const h=.62,w=.47;
  for(let side of [-1,1]){
   const c=side<0?0xa1a39e:0xdddcd5;
   g.face([pointAt(0,-h,w*side),pointAt(1,-h,w*side),pointAt(1,h,w*side),pointAt(0,h,w*side)],0xd8d8d0,11,7);
   g.face([pointAt(0,h*side,-w),pointAt(0,h*side,w),pointAt(1,h*side,w),pointAt(1,h*side,-w)],c,11,7);
  }
 }
 function nishi3(g,L,lod){
  // PC inclined members in two planes, on separate pylons within the two
  // track gaps. Their locations follow the diverging tracks, not an overhead
  // contact system. No traction wires are present.
  for(const [v,vs] of [[6.61,[3.96,5.03,7.85,8.68]],[18.784,[14.69,16.31,21.25,22.4]]]){
   L.box(Tower,9.05,v,2.91,19,2.2,0xdddcd6,11);
   L.box(Tower,18.58,v,2.99,.18,2.26,rc);
   L.box(Tower,.9,v,3.49,2.69,2.33,rc,11);
   for(let j=0;j<4;j++){
    const off=[-42,-25,25,42][j],h=abs(off)===42?16.86:11.15;
    stay(g,Tower+off,v,vs[j],h);
    L.box(Tower+off,.08,vs[j],3.81,1.08,1.51,0xc7c8be,11);
   }
   for(const s of [-1,1])L.box(Tower,9.74,v+s*1.11,.079,16.45,.044,0xacb0ae);
  }
  // Bridge piers. Maintain a clear span over both intersecting streets.
  for(const u of [W+.7,Tower,E-.7]){
   let {lo,hi}=slice(u),n=u===Tower?2:3,w=hi-lo,centre=(lo+hi)*.5;
   L.box(u,-3.76,centre,u===Tower?4.6:2.41,.68,w-2.18,rc,11);
   for(let j=0;j<n;j++){
    const v=n===2?[6.61,18.784][j]:mix(lo,hi,(j+.5)/n),a=n===2?3.68:1.61,d=n===2?5.26:2.67;
    L.box(u,-6.23,v,a,4.91,d,rc,11);
    L.box(u,-8.13,v,a+.37,.75,d+.42,grey,11);
    // The central pier is cast integrally with the box girder and pylons.
    if(u!==Tower)L.box(u,-3.46,v,a+.16,.28,d+.21,0x505858);
    L.box(u,-4.02,v,a+.42,.52,d+.81,0xb3b4ae,11);
   }
  }
  // South platform extension at the station abutment.
  L.box(-61.7,6.16,24.5,21.42,.32,14.22,0x969ea1,10);
  L.box(-61.7,2.7,31.52,21.4,6.26,.189,0xcad0d2,10);
  L.box(-61.7,-.41,31.09,21.4,.37,1.11,0xb7b8ad,11);
  L.box(-61.7,2.68,31.64,21.34,1.94,.14,0x77a0ac,15);
  for(let i=0;i<13;i++)L.box(-51-i*1.77,2.7,31.73,.076,1.98,.055,0x87979f);
  L.box(-61.7,2.72,31.72,21.4,.076,.063,0xb4c2c7);
  if(lod)return;
  for(let u=-174;u<-52;u+=7.7){
   const {lo,hi}=slice(u);
   L.box(u,-3.395,(lo+hi)/2,.082,.068,hi-lo-3,soot);
   for(let j=0;j<3;j++)L.box(u,-3.47,mix(lo,hi,.25+j*.25),.27,.104,1.04,0xcfd2c4)
  }
  for(let v of [-1,1])for(let j=0;j<2;j++){
   let x=u=>mix(8.522,16.328,(u-W)/125)+v*(5.27+.35*j);
   for(let u=W;u<E;u+=5)wall(g,{u,lo:x(u)},{u:u+5,lo:x(u+5)},-1,0,.12,-3.47,.13,0x838887)
  }
 }
 function railDeck(g,a,b,id,lod){
  if(!railIds.has(id))return false;
  const L=local(g,...origin,axis);
  const u=along(...a),v=along(...b),p=min(u,v),q=max(u,v);
  for(const span of deck.get(id)||[]){
   if(span.m<p||span.m>=q)continue;
   strip(g,L,lod,span);
   if(span.pc&&span.A.u<=Tower&&span.B.u>Tower)nishi3(g,L,lod)
  }
  return true
 }
 function shadeMap(){
  const width=4096,row=new Uint8Array(4*width);
  for(let i=0;i<width;i++){
   const u=-4096+1.5*(i+.5);
   if(u<start||u>end)continue;
   const {lo,hi}=slice(u),v=(lo+hi)*.5,q=round((2048+v)*16);
   row.set([q>>>8,q&255,round((hi-lo)*4),round(railElevation(...point(u,v))*3)],i*4);
  }
  const map=new T.DataTexture(row,width,1);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map
 }
 return {railDeck,shadeMap}
})();

// One row of plan and height data supplies a soft sky-occlusion estimate
// through all LODs. RG packs the cross-section centre (+2048 m) at 1/16 m,
// B the deck half-width at 1/8 m, A the rail elevation at 1/3 m.
// Filtering the packed centre is linear because decoding is affine.
let railOcclusion12=null;
function railShade12(material,terrain=false){
 const prev=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>priorKey+(terrain?':rail-soil':':rail-city');
 material.onBeforeCompile=function(s,renderer){
  prev.call(this,s,renderer);
  if(!railOcclusion12)railOcclusion12=viaduct12.shadeMap();
  s.uniforms.railAO={value:railOcclusion12};
  const xz=terrain?'metres':'geo12.xz',height=terrain?'0.0':'geo12.y';
  s.fragmentShader='uniform sampler2D railAO;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 across12=$XZ-vec2(149.01,188.42);
   vec2 tangent12=vec2(.850485,.526);
   float chainage=dot(across12,tangent12);
   if(chainage>-4096.&&chainage<2048.&&abs(across12.y)<1370.){
    vec4 deck12=texture2D(railAO,vec2((chainage+4096.)/6144.,.5))*255.;
    float axis12=dot(deck12.rg,vec2(16.,.0625))-2048.;
    float outer12=deck12.b*.125;
    float edge12=outer12-abs(dot(across12,vec2(-tangent12.y,tangent12.x))-axis12);
    float below12=1.-smoothstep(-2.65,-1.40,$Y-deck12.a/3.);
    float under12=smoothstep(-1.3,min(7.,outer12+1.45),edge12)*smoothstep(1.,2.,outer12);
    float shade12=under12*below12*mix(.45,.71,smoothstep(2.5,13.,outer12));
    outgoingLight*=vec3(1.)-shade12*vec3(1.,.97,.91);
   }
   #include <opaque_fragment>
  `.replace('$XZ',xz).replace('$Y',height))
 }
}
if(typeof mat!=='undefined')railShade12(mat);


// West approach. Both carriageways use their original OSM points, even
// through the curve. The central island uses their common intermediate line.
function nishi3Street12(g,lod){
 const get=id=>unpack(OSM.roads.find(r=>r[0]===id)[7]);
 const a=get(1371948639).reverse(),b=get(1371948640);
 // The inner carriageway has one more vertex in the southern curve.
 b.splice(5,0,b[4].map((p,i)=>mix(p,b[5][i],.46)));
 const save=g.offset;g.offset=ground;
 try{
  for(let k=1;k<a.length;k++){
   const c=i=>(a[i][0]+b[i][0])/2,d=i=>(a[i][1]+b[i][1])/2;
   const N=Math.ceil(max(dst(a[k],a[k-1]),dst(b[k],b[k-1]))/3);
   function interpolate(q,j){return [mix(q[k-1][0],q[k][0],j/N),mix(q[k-1][1],q[k][1],j/N)]}
   function pos(j,f,y){
    const [x,z]=interpolate(a,j),[X,Z]=interpolate(b,j),r=hypot(X-x,Z-z);
    return [(x+X)*.5+(X-x)*f/r,y,(z+Z)*.5+(Z-z)*f/r]
   }
   for(let j=0;j<N;j++){
    const [x,_,z]=pos(j+.5,0,0),width=i=>dst(interpolate(a,i),interpolate(b,i));
    const inside=(i,s)=>s*max(.56,width(i)-9.93)*.5;
    const outside=(i,s)=>s*width(i)-inside(i,s);
    const surf=(l,r,y,col,t=-1)=>{
     let p=[pos(j,l(j),y),pos(j+1,l(j+1),y),pos(j+1,r(j+1),y),pos(j,r(j),y)];
     g.face(p,col,t,.55,abs(l(j)-r(j))/5.23);
    };
    const A=atan2(d(k)-d(k-1),c(k)-c(k-1));
    const F=local(g,x,z,A);
    const gap=dst([c(k-1),d(k-1)],[c(k),d(k)])/N;
    const island=z>129&&z<229;
    surf(i=>inside(i,-1),i=>inside(i,1),island?.151:.082,island?0x717643:0x65686c,island?2:0);
    if(island&&!lod&&z>178&&z<226&&typeof hedge12==='function'){
     const h=.65+.073*sin(2*z),half=max(0,inside(j+.5,1)-.54);
     hedge12(g,F,0,half,gap+.07,h);
     if(half>.12)hedge12(g,F,0,-half,gap+.07,h+.027);
     if(z<201&&z>175)hedge12(g,F,0,-outside(j+.5,-1)+2.38,gap+.21,1.15+.16*cos(z))
    }
    for(const s of [-1,1]){
     const I=i=>inside(i,s),O=i=>outside(i,s),t=(f,w)=>i=>mix(I(i),O(i),f)+s*w;
     surf(I,O,.086,0x777779,lod?-1:0);
     if(lod>1)continue;
     if(island)surf(t(0,-.13),t(0,.09),.21,0xd6d2c3);
     surf(O,t(1,3.21),.178,0xc4beac,lod?-1:12);
     surf(O,t(1,.19),.215,0xcecec6);
     for(const [base,y] of [[O,.215],[I,island?.21:0]]){
      if(!y)continue;
      g.face([pos(j,base(j),.055),pos(j+1,base(j+1),.055),pos(j+1,base(j+1),y),pos(j,base(j),y)],0xb5b3ab,11);
     }
     if(lod)continue;
     if(z>125&&z<226){
      surf(t(1,1.28),t(1,1.57),.19,0xd6b358);
      surf(t(1,-.26),t(1,-.13),.112,0xeceadf);
      if(floor(z/4)%2===0)for(const f of [1/3,2/3])surf(t(f,-.076),t(f,.076),.11,0xf3f1e7);
     }
     if(z>134&&z<197&&s>0){
      const o=outside(j+.5,s)+.42*s;
      F.box(0,.46,-o,.095,.78,.095,0x757c7f);
      F.box(0,.81,-o,gap+.11,.083,.083,0x7d8382);
      F.box(0,.49,-o,gap+.11,.057,.057,0x717779)
     }
    }
   }
  }
  if(!lod){
   function arrow(x,z,A,dir){
    const F=local(g,x,z,A),white=0xf1efe6;
    const line=(...p)=>F.line(...p,.17,.141,white);
    line(-2.61,0,dir?.44:2.16,0);
    if(!dir){
     for(let o of [-.45,.45])line(.76,o,2.2,0)
    }else{
     line(.32,0,1.86,dir*.65);
     line(1.86,dir*.65,1.34,dir*.074);
     line(1.86,dir*.65,.83,dir*.69)
    }
   }
   for(const [x,z,a] of [[69.75,165,-1.558],[81,165,1.655],[77.05,195.6,1.934],[66.05,195.6,-1.275]]){
    let F=local(g,x,z,a);
    for(let j of [-1,0,1])arrow(...F.point(0,j*3.08),a,j);
   }
   // Signal nodes at the north junction belong to the source network.
   const C=local(g,72.4,125.5,-.097);
   for(let i=-10.35;i<10.6;i+=.91)C.line(i,-1.68,i,1.68,.46,.134,ivory);
   C.line(-10.3,3.15,-.48,3.15,.37,.141,ivory);
   for(let s of [-1,1]){
    C.box(s*11.91,3.04,0,.21,6.02,.21,0x69777b);
    C.box(s*10.01,5.89,0,3.99,.144,.14,metal);
    C.box(s*8.24,5.12,0,.69,1.72,.37,0x33383d);
    for(let j=0;j<3;j++){
     C.box(s*8.24,5.63-j*.51,-.197*s,.338,.333,.09,j===2?0x5abca3:0x1a262c);
     C.box(s*8.24,5.85-j*.51,-.28*s,.433,.083,.28,0x525a5e)
    }
   }
   for(const [x,z,s] of [[59.53,194,-1],[52.63,214,-1],[75,214,1],[85.9,198,1]]){
    if(overRoad(x,z,1.22))continue;
    const F=local(g,x,z,-.13);
    F.box(0,4.57,0,.162,9.14,.163,0x748a87);
    F.box(0,.61,0,.24,1.1,.241,0x647b77);
    F.box(-s*1.09,9.12,0,2.36,.1,.122,0x78918b);
    F.box(-s*2.21,9,0,.83,.131,.35,0xc7ccca)
   }
   if(typeof canopy12==='function'){
    for(let [x,z,h] of [[53.1,173.1,4.5],[57.4,176.2,4.7],[54.1,182,5.1],[49.9,172.2,5.9],[41.4,130.3,6.1]]){
      if(!overRoad(x,z,1.3))canopy12(g,x,z,h,0x70954e)
    }
    for(let [x,z] of [[88.7,196.3],[91.8,198.3]]){
     g.car(x,z,-2.59,0xefefeb);
     const F=local(g,x,z,.553889);
     F.line(-1.72,-2.52,-1.72,2.52,.13,.13,ivory);
     F.box(0,.19,-1.76,1.54,.18,.29,0x989a95)
    }
   }
  }
 }finally{g.offset=save}
}
function railStops12(){return [
 ['帯広駅西・西3条通','NISHI 3 VIADUCT',[100,86,57,39,8,135],[72.4,1.9,205.85,76.8,4.7,168]],
 ['西3条通・主塔','PC RAIL BRIDGE',[-10,73,194,44,11,141],[68.1,1.9,83.3,49,10.5,132]],
 ['柏林台・高架下','HAKURINDAI VIADUCT',[-3091,65,-1017,-2985,6,-974],[-2988,1.87,-1017,-2996,5.88,-972]],
 ['帯広駅東・鉄道高架','EAST VIADUCT',[489,65,318,385,6,350],[361,1.81,378,354,4.9,324]]
]}
