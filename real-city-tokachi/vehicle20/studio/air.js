/* AIRDO Boeing 737-700 at Obihiro. Metres, nose -Z; visual geometry and paint drawn for this project. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const V = (x,y,z) => new T.Vector3(x,y,z);

  // Project both sides of the skin onto the same metre-based drawing.
  // Wing/fin colour and signage are independent of the hull/control-surface mesh.
  function skinMap(low, alternate, starboard, airline) {
    const n = low ? 1024 : 2048;
    const c = document.createElement('canvas'); c.width = n; c.height = n / 2;
    const g = c.getContext('2d'), sx = n / (airline?40:34), sy = c.height / 13;
    g.setTransform(sx,0,0,-sy,(airline?20:17)*sx,13*sy);
    const blue = alternate ? '#15666c' : '#75c5e9', gold = alternate ? '#dc7b41' : '#ffde23';
    g.fillStyle='#f9f9f6';g.fillRect(-20,0,40,13);
    function ribbon(fill,points) {
      g.fillStyle=fill;g.beginPath();g.moveTo(...points[0]);
      points.slice(1).forEach(p=>p.length===2 ? g.lineTo(...p):g.bezierCurveTo(...p));
      g.closePath();g.fill();
    }
    if(airline==='ana'){
      ribbon('#cdd3d6',[[-20,0],[-20,2.83],[-12,3.12,4,3.05,9,3.23],[14,3.46,16,4.05,19.7,4.77],[20,0]]);
      ribbon('#18478b',[[-18.1,3.83],[-12,4.02,2,4.00,6.8,4.08],[10.4,4.18,13.2,5.05,15.5,6.25],[19.8,12.9],[19.8,6.98],[14.3,4.08,11,3.67,6.8,3.52],[-11,3.48,-14.8,3.54,-18.1,3.78]]);
      ribbon('#5ec6e3',[[-18.1,3.78],[-14.8,3.54,-11,3.48,6.8,3.52],[11,3.67,14.3,4.08,19.8,6.98],[19.8,6.22],[14.7,3.80,11,3.31,6.7,3.26],[-8,3.20,-14.8,3.34,-18.1,3.78]]);
      g.fillStyle='#124987';g.fillRect(9,6.1,11,7);
    }else if(!airline){
    ribbon(blue,[[-.8,0],[.3,3,1.6,4.3,3.9,5.65],[6,6.45,10.4,6.5,12,8.8],[14,12.4],[17,13],[17,11.6],[14.5,10,12.2,8.7,9.4,7.5],[6.5,6.6,5.5,5.95,4.65,5.26],[2.8,3.8,2.1,1.5,1.6,0]]);
    ribbon(gold,[[2.1,0],[3,3.3,4.3,4.9,6.5,5.8],[9,6.8,12.7,6.9,16.7,10.45],[16.7,8.05],[13,7.2,10,6.7,7.35,6.0],[5.9,4.8,5.4,2.2,5.1,0]]);
    }
    // Fine printed access joins on the nacelle-facing side of the shell.
    g.strokeStyle='#c1c8c9';g.lineWidth=low?.021:.012;
    for(const z of [-15.60,-13.1,-10.65,-5.45,.10,5.7,9.9,13.1]){
      g.beginPath();g.moveTo(z,1.95);g.lineTo(z,6.06);g.stroke();
    }
    if(starboard){
      for(const z of [-6.8,7.26]){
        g.beginPath();g.roundRect(z-1.06,1.64,2.12,1.13,.095);g.stroke();
        g.fillStyle='#738089';g.fillRect(z-.16,2.40,.32,.045);
        for(const edge of [-1,1])g.fillRect(z+edge*.77,1.75,.12,.03);
      }
    }
    // Window cut-outs, rounded interior reveal, reflected sky and sill.
    for(let i=0;i<(airline?43:34);i++){
      const z=-10.88-(airline?3:0)+i*.645;
      if(Math.abs(z-.64)<.48||(airline&&Math.abs(z+.55)<.46))continue;
      g.fillStyle='#b3b8ba';g.beginPath();g.roundRect(z-.147,4.04,.294,.445,.119);g.fill();
      const grad=g.createLinearGradient(0,4.45,0,4.07);grad.addColorStop(0,'#52677a');grad.addColorStop(.40,'#273a49');grad.addColorStop(1,'#526a77');
      g.fillStyle=grad;g.beginPath();g.roundRect(z-.113,4.068,.226,.383,.098);g.fill();
    }
    function door(z,bottom,width,height) {
      const left=z-width/2,top=bottom+height;
      g.fillStyle='#c2c6c8';g.beginPath();g.roundRect(left-.022,bottom-.022,width+.044,height+.044,.12);g.fill();
      g.fillStyle='#e9ebea';g.beginPath();g.roundRect(left,bottom,width,height,.10);g.fill();
      g.strokeStyle='#626c71';g.lineWidth=.014;g.stroke();
      g.fillStyle='#3b4f5b';g.beginPath();g.roundRect(z-.085,top-.42,.17,.20,.07);g.fill();
      g.strokeStyle='#b9c4c6';g.lineWidth=.028;g.beginPath();g.moveTo(left+.08,bottom+.20);g.lineTo(left+width-.08,bottom+.20);g.stroke();
      g.fillStyle='#667782';g.fillRect(z-.085,bottom+.60,.17,.032);
      g.fillStyle='#8c9497';g.fillRect(z-.145,bottom+.82,.29,.06);
      g.fillStyle='#d76557';g.fillRect(z-.14,bottom+.80,.10,.028);
    }
    door(-11.85-(airline?3:0),2.72,.82,1.82);door(11.37+(airline?2.9:0),2.86,.82,1.78);door(.64,3.65,.63,.98);if(airline)door(-.55,3.65,.63,.98);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    map.name='B737_'+(alternate?'Studio':'Hokkaido')+(starboard?'_R':'_L');return map;
  }

  // Independent aircraft lettering. Design grid: 100 units per capital, optical bearings
  // and overshoot for the round letters. Both sides use these same right-reading glyphs.
  const lettering={
    A:[80,'M0 100 L31 4 Q33 0 39 0 H51 L83 100 H68 L60 76 H24 L16 100 Z M28 63 H55 L41 19 Z'],
    I:[20,'M2 0 H16 V100 H2 Z'],
    R:[79,'M3 100 V0 H42 Q75 0 75 29 Q75 50 53 55 L82 100 H64 L36 57 H17 V100 Z M17 13 V44 H40 Q60 44 60 29 Q60 13 40 13 Z'],
    D:[82,'M3 100 V0 H37 C67 0 81 16 81 49 C81 84 68 100 36 100 Z M17 13 V87 H36 C57 87 66 74 66 49 C66 26 57 13 36 13 Z'],
    O:[85,'M42 -1.5 C70 -1.5 83 15 83 49 C83 84 71 101.5 42 101.5 C14 101.5 2 84 2 50 C2 15 15 -1.5 42 -1.5 Z M42 12 C25 12 17 26 17 50 C17 75 25 88 42 88 C60 88 68 73 68 50 C68 25 60 12 42 12 Z'],
    S:[73,'M69 9 L63 24 Q52 15 38 15 Q21 15 21 27 Q21 35 39 42 L48 46 Q72 55 72 73 Q72 101 36 101 Q16 101 1 91 L7 75 Q23 85 38 85 Q55 85 55 74 Q55 65 35 57 L24 53 Q4 45 4 28 Q4 -1 38 -1 Q56 -1 69 9 Z'],
    T:[73,'M0 0 H73 V16 H45 V100 H28 V16 H0 Z'],
    U:[76,'M2 0 H19 V65 Q19 85 38 85 Q57 85 57 65 V0 H74 V65 Q74 101 38 101 Q2 101 2 65 Z'],
    '0':[71,'M35 -1 Q69 -1 69 49 Q69 101 35 101 Q2 101 2 49 Q2 -1 35 -1 Z M35 15 Q19 15 19 49 Q19 85 35 85 Q52 85 52 49 Q52 15 35 15 Z'],
    '4':[76,'M45 0 H65 V65 H76 V80 H65 V100 H48 V80 H2 V65 Z M20 65 H48 V23 Z']
  };
  function paintAtlas(low,alternate,location,airline){
    const canvas=document.createElement('canvas');
    const door=location==='door',tail=location==='tail';
    canvas.width=door?256:(low?512:1024);
    canvas.height=door?128:(low?128:256);
    if(airline&&!door){canvas.width=location==='fuselage'?(low?768:2048):(low?256:768);canvas.height=location==='tail'?canvas.width:(low?96:256)}
    const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    if(door){
      // Handle locator and service legend use a dedicated service placard, independent of UV density.
      g.fillStyle='#e8ebe9';g.fillRect(w*.04,h*.07,w*.92,h*.86);
      g.fillStyle='#3a4750';g.fillRect(w*.04,h*.07,w*.92,3);
      g.font='bold 49px sans-serif';g.textAlign='left';g.fillText('OPEN',17,67);
      g.lineWidth=5;g.strokeStyle='#984a3d';g.beginPath();g.moveTo(167,69);
      g.bezierCurveTo(198,66,212,58,212,27);g.stroke();
      g.beginPath();g.moveTo(202,36);g.lineTo(212,22);g.lineTo(223,35);g.stroke();
      g.fillStyle='#55616a';g.font='18px sans-serif';g.fillText('HANDLE',19,96);
    }else if(location==='registration'){
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='#29333b';g.font='600 '+Math.round(h*.75)+'px sans-serif';g.fillText(airline==='jal'?'JA327J':'JA75AN',w/2,h/2,w*.94);
    }else if(airline){
      TransitAirMarks.draw(g,w,h,airline,location);
    }else{
      const word=alternate?(tail?'04':'STUDIO 04'):'AIR DO';
      const glyphs=[];let pen=0;
      for(const ch of word){
        if(ch===' '){pen+=tail?19:22;continue;}
        const [advance,outline]=lettering[ch];
        const scale=alternate||glyphs.length>=3?1:.84;
        glyphs.push({pen,outline,scale});pen+=(advance+6)*scale;
      }
      const available=pen+15;
      g.translate(w*.035,h*.09);g.scale(w*.93/available,h*.79/103);
      g.fillStyle=alternate?'#295457':'#232d36';
      for(const {pen:x,outline,scale} of glyphs){
        g.save();g.translate(x+(1-scale)*3,101.5-(scale*100));
        g.transform(scale,0,tail?-.145:-.163,scale,tail?14.7:16.6,0);
        g.fill(new Path2D(outline),'evenodd');g.restore();
      }
    }
    const texture=new T.CanvasTexture(canvas);
    texture.name='Mark_'+location+'_'+(alternate?'studio':'air');
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
    texture.minFilter=T.LinearMipmapLinearFilter;return texture;
  }

  const baseStations=[ // station Z, centre height, half breadth, half depth
    [-16.80,3.48,.035,.05],[-16.65,3.48,.41,.31],[-16.28,3.50,.82,.56],
    [-15.65,3.62,1.13,.82],[-14.80,3.78,1.40,1.17],[-14.0,3.88,1.55,1.42],
    [-13.1,3.97,1.73,1.73],[-12.0,4.01,1.84,1.95],[-10.8,4.02,1.88,2.00],
    [7.9,4.02,1.88,2.0],[9.5,4.07,1.83,1.94],[11.15,4.16,1.65,1.73],
    [12.8,4.34,1.37,1.37],[14.2,4.56,.96,.99],[15.60,4.69,.55,.55],
    [16.5,4.76,.23,.24],[16.8,4.78,.12,.13]
  ].map(([z,y,w,h])=>[z,y-.52,w,h]);
  function crossSection(z,fuselage) {
    const last=fuselage.length-1;
    const i=z>=fuselage[last][0]?last:Math.max(1,fuselage.findIndex(r=>r[0]>=z));
    const a=fuselage[i-1],b=fuselage[i],step=b[0]-a[0],u=clamp((z-a[0])/step);
    function slope(j,k){
      const l=fuselage[Math.max(0,j-1)],c=fuselage[j],r=fuselage[Math.min(last,j+1)];
      if(j===0||j===last)return (r[k]-l[k])/(r[0]-l[0]);
      const d0=(c[k]-l[k])/(c[0]-l[0]),d1=(r[k]-c[k])/(r[0]-c[0]);
      return d0*d1>0?2*d0*d1/(d0+d1):0;
    }
    return [1,2,3].map(k=>(2*u**3-3*u*u+1)*a[k]+(u**3-2*u*u+u)*step*slope(i-1,k)
      +(-2*u**3+3*u*u)*b[k]+(u**3-u*u)*step*slope(i,k));
  }
  function geom(points,indices,uv) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();return g;
  }

  window.TransitModels=window.TransitModels||{};
  window.TransitModels.air=function(low=false,airline=''){
    const forward=airline?3:0,aft=airline?2.9:0;
    const fuselage=baseStations.map(([z,...a])=>[z+(z<0?-forward:aft),...a]);
    const section=z=>crossSection(z,fuselage);
    const root=new T.Group();root.name=airline?'B737_800_'+airline:'B737_700';
    function material(name,col,metal=.04,rough=.46,props={}) {
      const m=new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal,side:T.DoubleSide,...props});m.name=name;return m;
    }
    const white=material('Pearl white',0xf3f5f5,.13,.32);
    const panel=material('Alloy grey',0xbec7ca,.36,.42),edge=material('Brushed leading edge',0xd8dedf,.61,.28);
    const dark=material('Glass',0x1f3648,.29,.15), liner=material('Intake acoustic liner',0x252b2e,.14,.57);
    const metal=material('Titanium',0x858c90,.71,.37), flap=material('Control surfaces',0xa7b3b8,.27,.4);
    const rubber=material('Tyre',0x262a2d,.04,.82),fanMat=material('Fan blade',0x677178,.71,.38);
    const finTip=material('Winglet paint',0xf4d41b,.10,.32);
    const sun=material('Position light red',0x9c2726,.06,.39,{emissive:0xe31c20});
    const green=material('Position light green',0x1c9552,.06,.39,{emissive:0x32e277});
    const beacon=material('Anti-collision beacon',0xa92713,.06,.39,{emissive:0xff3020});
    const landing=material('Landing lights',0xffeedc,.03,.32,{emissive:0xfff2d6});
    const skinSeal=material('Cabin window pressure seal',0x49575b,.08,.54);
    const windowBezel=material('Window surround satin',0xc7cfd1,.28,.35);
    const windowGlass=material('Cabin window glazing',0x273b4a,.30,.16);
    const paintChrome=material('Oleo polished steel',0xdce4e6,.89,.22);
    const skins=[false,...(airline?[]:[true])].map(alt=>[false,true].map(right=>skinMap(low,alt,right,airline)));
    const skinMat=skins[0].map((map,i)=>material(i?'Airframe right':'Airframe left',0xffffff,.08,.39,{map}));
    function mesh(p,name,g,m){const o=new T.Mesh(g,m);o.name=name;p.add(o);o.castShadow=true;o.receiveShadow=true;return o;}
    function group(p,name,x,y,z){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;}
    function sphere(p,name,x,y,z,rx,ry,rz,m){
      const o=mesh(p,name,new T.SphereGeometry(1,low?8:14,low?6:9),m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;
    }
    function strut(p,name,a,b,r,m,rb=r){
      const dir=V(...b).sub(V(...a)),o=mesh(p,name,new T.CylinderGeometry(rb,r,dir.length(),low?7:12),m);
      o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o;
    }
    function sheet(p,name,vertices,m){
      return mesh(p,name,geom(vertices.flat(),Array.from({length:vertices.length-2},(_,j)=>[0,j+1,j+2]).flat()),m);
    }
    // Duplicate only the hull triangles beneath the envelope. Coincident triangulation and
    // normals give paint the same curved surface and lighting at both LODs and all angles.
    const decals=[],decalMaps=new Map();
    function signOn(surface,side,label,z,y,width,height,location){
      const key=location,hasAlternate=!airline&&key!=='door';
      if(!decalMaps.has(key)){
        const primary=paintAtlas(low,false,key,airline);
        decalMaps.set(key,[primary,hasAlternate?paintAtlas(low,true,key,airline):primary]);
      }
      const maps=decalMaps.get(key);
      const m=material('Enamel '+label,0xffffff,.065,.37,{map:maps[0],alphaTest:.35,
        polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
      const p=surface.attributes.position,n=surface.attributes.normal,indices=surface.index.array;
      const vertices=[],uv=[],norm=[],triangles=[];
      for(let i=0;i<indices.length;i+=3){
        const ids=[indices[i],indices[i+1],indices[i+2]],zs=ids.map(j=>p.getZ(j)),ys=ids.map(j=>p.getY(j));
        if(Math.min(...zs)>z+width/2||Math.max(...zs)<z-width/2||Math.min(...ys)>y+height/2||Math.max(...ys)<y-height/2)continue;
        for(const j of ids){
          triangles.push(vertices.length/3);
          const x=p.getX(j),yy=p.getY(j),zz=p.getZ(j),nx=n.getX(j),ny=n.getY(j),nz=n.getZ(j);
          vertices.push(x+.0011*nx,yy+.0011*ny,zz+.0011*nz);norm.push(nx,ny,nz);
          uv.push(.5-side*(zz-z)/width,.5+(yy-y)/height);
        }
      }
      const geometry=geom(vertices,triangles,uv);
      geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      const o=mesh(root,'Paint_'+label,geometry,m);o.castShadow=false;
      o.userData={role:'paint',side:side<0?'port':'starboard',technique:'surface-conforming decal',centreZ:z,width,height};
      decals.push({material:m,maps});
    }

    for (const side of [-1,1]) {
      const pos=[],uv=[],ind=[],normals=[],n=low?16:32,stations=[fuselage[0][0]];
      for(let i=1;i<fuselage.length;i++){
        const z0=fuselage[i-1][0],z1=fuselage[i][0];
        const divisions=Math.max(1,Math.ceil((z1-z0)/(low?1.2:.45)));
        for(let j=1;j<=divisions;j++)stations.push(z0+(z1-z0)*j/divisions);
      }
      for(const z of stations){
        const [cy,rx,ry]=section(z);
        const left=Math.max(-16.8-forward,z-.006),right=Math.min(16.8+aft,z+.006),prev=section(left),next=section(right);
        const dz=right-left;
        for(let j=0;j<=n;j++){
          const a=(j/n-.5)*Math.PI, x=side*rx*Math.cos(a), y=cy+ry*Math.sin(a);
          pos.push(x,y,z);uv.push(airline?(z+20)/40:(z+17)/34,y/13);
          const nx=side*Math.cos(a)/rx, ny=Math.sin(a)/ry;
          const nz=-(nx*side*Math.cos(a)*(next[1]-prev[1])+ny*((next[0]-prev[0])+Math.sin(a)*(next[2]-prev[2])))/dz;
          const len=Math.hypot(nx,ny,nz);normals.push(nx/len,ny/len,nz/len);
        }
      }
      for(let i=0;i<stations.length-1;i++)for(let j=0;j<n;j++){
        const a=i*(n+1)+j,b=a+1,c=b+n+1,d=a+n+1;
        ind.push(...(side>0?[a,b,c,a,c,d]:[a,c,b,a,d,c]));
      }
      const hull=geom(pos,ind,uv);hull.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      mesh(root,'PressureHull'+(side>0?'R':'L'),hull,skinMat[side>0?1:0]);
      signOn(hull,side,side>0?'Title_R':'Title_L',airline==='jal'?-7.95:airline==='ana'?-10.68:-7.52-forward,airline?4.94:4.22,airline==='jal'?9.0:airline==='ana'?3.05:7.05,airline==='jal'?.61:airline===''?1.75:.74,'fuselage');
      if(airline){
        signOn(hull,side,'Nationality_'+side,airline==='jal'?9.15:-12.8,airline==='jal'?3.71:4.91,.59,.42,'flag');
        signOn(hull,side,'Type_'+side,11.8,3.06,2.0,.18,'detail');
        if(airline==='ana')signOn(hull,side,'Motto_'+side,-7.24,4.91,3.26,.31,'slogan');
      }
      if(airline)signOn(hull,side,'Registration_'+side,10.2+aft,3.51,2.42,.39,'registration');
      for(const [suffix,z,y] of [['1',-11.85-forward,3.66],['2',11.37+aft,3.80]])
        signOn(hull,side,(side>0?'Service_R':'Entry_L')+suffix,z,y,.295,.147,'door');
      // Window reveal, rubber seal and gently convex clear outer pane. One buffered mesh per side.
      const win=[],ix=[],bands=[[],[],[]],segs=low?12:24;
      for(let i=0;i<(airline?43:34);i++){
        const z=-10.88-(airline?3:0)+i*.645;if(Math.abs(z-.64)<.48||(airline&&Math.abs(z+.55)<.46))continue;
        const base=win.length/3;
        for(const [w,h,lift] of [[.154,.227,.010],[.143,.216,.025],[.132,.201,.034],[.121,.19,.036]]){
          for(let j=0;j<segs;j++){
            const angle=j*TAU/segs,co=Math.cos(angle),si=Math.sin(angle);
            const wz=z+w*Math.sign(co)*Math.abs(co)**.72,wy=4.26+h*Math.sign(si)*Math.abs(si)**.80;
            const [cy,rx,ry]=section(wz);win.push(side*(rx*Math.sqrt(1-((wy-cy)/ry)**2)+lift),wy,wz);
          }
        }
        const [cy,rx,ry]=section(z),center=win.length/3;win.push(side*(rx*Math.sqrt(1-((4.26-cy)/ry)**2)+.039),4.26,z);
        for(let j=0;j<segs;j++){
          const next=(j+1)%segs;
          for(let k=0;k<3;k++){
            const a=base+k*segs+j,b=base+k*segs+next;bands[k===0?0:1].push(a,b,b+segs,a,b+segs,a+segs);
          }
          bands[2].push(base+3*segs+j,base+3*segs+next,center);
        }
      }
      const glassGeom=geom(win,[],null);
      for(let g=0;g<bands.length;g++){
        const faces=bands[g];if(side>0)for(let i=0;i<faces.length;i+=3)[faces[i+1],faces[i+2]]=[faces[i+2],faces[i+1]];
        glassGeom.addGroup(ix.length,faces.length,g);ix.push(...faces);
      }
      glassGeom.setIndex(ix);glassGeom.computeVertexNormals();
      mesh(root,'PassengerWindowAssemblies'+side,glassGeom,[windowBezel,skinSeal,windowGlass]);
      // Individual cockpit panes lie directly on the sloping nose cross-sections.
      const pane=(z,u)=>{z-=forward;const [cy,rx,ry]=section(z);return [side*(rx+.025)*Math.cos(u),cy+(ry+.028)*Math.sin(u),z];};
      const cockpit=[
        [[-15.43,1.45],[-15.16,.65],[-14.32,.79],[-14.62,1.45]],
        [[-15.03,.62],[-14.02,.39],[-13.49,.63],[-14.21,.77]],
        [[-13.88,.382],[-13.29,.354],[-13.03,.596],[-13.38,.617]]
      ];
      for(let i=0;i<cockpit.length;i++){
        const [a,b,c,d]=cockpit[i],pos=[],idx=[];
        const n=low?3:7;
        for(let row=0;row<=n;row++)for(let col=0;col<=n;col++){
          const v=row/n,u=col/n;
          const sample=k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v;
          pos.push(...pane(sample(0),sample(1)));
        }
        for(let row=0;row<n;row++)for(let col=0;col<n;col++){
          const j=row*(n+1)+col;idx.push(j,j+1,j+n+2,j,j+n+2,j+n+1);
        }
        mesh(root,'CockpitGlass'+side+'_'+i,geom(pos,idx),dark);
      }
      // Airfoil sections, expressed as span, elevation, leading edge Z, chord, thickness.
      function foil(name,sections,m){
        const pos=[],idx=[];
        const ring=[],sample=low?8:17;
        function profile(k,upper){
          const x=(1-Math.cos(Math.PI*k/sample))*.5;
          const t=(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1015*x**4)*10;
          return [x,(upper?.94:-.49)*t+.10*Math.sin(Math.PI*x)];
        }
        for(let j=0;j<=sample;j++)ring.push(profile(j,true));
        for(let j=sample;j>0;j--)ring.push(profile(j,false));
        const n=ring.length;
        for(let k=0;k<sections.length;k++){
          const [span,y,z,chord,thick]=sections[k],a=sections[Math.max(0,k-1)],b=sections[Math.min(k+1,sections.length-1)];
          const ds=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(ds,dy);
          for(const [c,h] of ring)pos.push(side*(span-h*thick*dy/length),y+h*thick*ds/length,z+c*chord);
        }
        for(let a=0;a<sections.length-1;a++)for(let j=0;j<n;j++){
          const v=a*n+j,w=a*n+(j+1)%n;idx.push(v,w,w+n,v,w+n,v+n);
        }
        const base=(sections.length-1)*n;
        for(let i=1;i<n-1;i++)idx.push(base,base+i,base+i+1,0,i+1,i);
        if(side<0)for(let k=0;k<idx.length;k+=3)[idx[k],idx[k+1]]=[idx[k+1],idx[k]];
        return mesh(root,name+side,geom(pos,idx),m);
      }
      const wing=[[.86,2.97,-4.52,9.55,.62],[3.52,2.93,-3.47,8.05,.50],[5.45,3.11,-2.39,5.94,.37],
        [10.9,3.55,.52,3.24,.25],[15.96,4.06,3.24,1.32,.14],[16.70,4.23,3.63,1.07,.10]];
      foil('MainWing',wing,panel);
      const winglet=foil('Winglet',[[16.55,4.18,3.58,1.12,.10],[16.97,4.49,3.85,.96,.09],[17.29,5.20,4.18,.77,.071],
        [17.8846,6.76,4.91,.33,.04]],finTip);
      if(airline==='ana')signOn(winglet.geometry,side,'Winglet_title_'+side,4.69,5.40,.59,.19,'winglet');
      foil('HorizontalStabilizer',[[.67,4.53,11.21,4.15,.32],[2.6,4.75,12.10,3.07,.23],[6.95,5.31,14.10,1.06,.11]],panel);
      // Inboard trailing edge, spoilers, aileron and three flap track fairings.
      if(!low){
        const strips=[],indices=[];
        function wingPoint(span,chord){
          const i=wing.findIndex(row=>row[0]>=span),a=wing[i-1],b=wing[i],t=(span-a[0])/(b[0]-a[0]);
          const [,y,z,c,h]=a.map((v,k)=>T.MathUtils.lerp(v,b[k],t));
          const camber=(.2969*Math.sqrt(chord)-.126*chord-.3516*chord**2+.2843*chord**3-.1015*chord**4)*9.4+.10*Math.sin(Math.PI*chord);
          return [side*span,y+camber*h+.004,z+c*chord];
        }
        function strip(x1,x2,c1,c2){
          const offset=strips.length/3;
          for(const [x,c] of [[x1,c1],[x2,c1],[x2,c2],[x1,c2]])strips.push(...wingPoint(x,c));
          indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
        }
        // Narrow hinge gaps and differentiated control-surface panels.
        const bounds=[2.0,3.52,5.45,7.2,9.2,10.9,13.45,15.96];
        for(let j=1;j<bounds.length;j++){
          strip(bounds[j-1],bounds[j],.686,.692);
          strip(bounds[j-1],bounds[j],.143,.149);
          strip(bounds[j]-0.012,bounds[j],.69,.988);
        }
        mesh(root,'WingPanelLines'+side,geom(strips,indices),flap);
        for(const [sx,y,z] of [[5.0,2.99,3.74],[8.2,3.18,3.59],[11.0,3.46,3.98]])
          sphere(root,'FlapFairing'+side+sx,side*sx,y-.13,z,.15,.20,.98,panel);
        for(let j=0;j<wing.length-1;j++){
          const a=wing[j],b=wing[j+1];strut(root,'SlatEdge'+side+j,[side*a[0],a[1]+.04,a[2]+.02],[side*b[0],b[1]+.04,b[2]+.02],.057,edge);
        }
      }
      sphere(root,'WingtipLight'+side,side*16.68,4.27,3.73,.10,.074,.18,side>0?green:sun);
    }
    // A fin with a swept leading edge, root fillet and a separate rear rudder seam.
    const fin=[[4.98,6.10,15.9,.43],[5.63,7.38,15.7,.39],[6.10,9.35,15.6,.32],
      [7.20,10.35,15.60,.32],[12.37,14.10,16.30,.11],[12.50,14.36,16.14,.035]];
    for(const side of [-1,1]){
      const vertices=[],indices=[],uv=[];
      for(const [y,a,b,h] of fin){
        for(const t of [0,.19,.64,.76,1]){
          const z=a+t*(b-a)+aft, x=side*h*Math.sin(Math.PI*t)**.55;
          vertices.push(x,y,z);uv.push(airline?(z+20)/40:(z+17)/34,y/13);
        }
      }
      for(let j=0;j<fin.length-1;j++)for(let k=0;k<4;k++){
        const i=j*5+k;indices.push(i,i+5,i+6,i,i+6,i+1);
      }
      if(side<0)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
      const finGeometry=geom(vertices,indices,uv);
      mesh(root,'VerticalFin'+side,finGeometry,skinMat[side>0?1:0]);
      signOn(finGeometry,side,side>0?'Tail_R':'Tail_L',(airline?13.53:14.13)+aft,airline?9.0:8.71,airline==='jal'?2.98:airline==='ana'?3.85:3.11,airline==='jal'?2.98:airline==='ana'?3.20:.89,'tail');
      if(!low)for(let j=0;j<fin.length-1;j++){
        const line=([y,a,b,h])=>[side*(h*.82+.005),y,a+(b-a)*.76+aft];
        strut(root,'RudderHinge'+side+j,line(fin[j]),line(fin[j+1]),.014,flap);
      }
    }
    strut(root,'APUExhaust',[0,4.26,16.50],[0,4.26,16.80],.18,liner,.11);
    const fans=[];
    for(const side of [-1,1]){
      const e=group(root,'Engine'+(side>0?'R':'L'),side*4.86,1.46,-1.88);
      const pylonY=[[-1.55,.86,.96,.07],[-.92,.81,1.49,.15],[-.26,.80,1.84,.195],[1.05,.72,2.01,.185],[2.57,.67,1.97,.05]];
      const pp=[],pi=[];
      for(const [z,bot,top,hw] of pylonY)pp.push(-hw,bot,z,hw,bot,z,hw,top,z,-hw,top,z);
      for(let i=0;i<pylonY.length-1;i++)for(let j=0;j<4;j++){const v=i*4+j,w=i*4+(j+1)%4;pi.push(v,w,w+4,v,w+4,v+4);}
      pi.push(0,2,1,0,3,2,16,17,18,16,18,19);mesh(e,'EnginePylon',geom(pp,pi),panel);
      // CFM56 nacelle has a flattened lower inlet lip. Interior tunnel runs back to the fan.
      const profile=[[-2.59,.81],[-2.65,.92],[-2.56,1.01],[-2.29,1.08],[-1.62,1.13],[-.47,1.13],[.27,1.08],
        [1.27,.96],[1.37,.93],[1.36,.77],[.87,.65],[-1.56,.75],[-2.59,.81]];
      const pos=[],idx=[];const n=low?24:48;
      for(const [z,r] of profile)for(let j=0;j<n;j++){
        const a=j*TAU/n;pos.push(Math.cos(a)*r,(Math.sin(a)+.19*Math.max(0,-Math.sin(a))**5)*r,z);
      }
      const g=geom(pos,[],null);
      for(let i=0;i<profile.length-1;i++){
        for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n);}
        g.addGroup(i*n*6,n*6,i<3?1:i<8?0:2);
      }
      g.setIndex(idx);g.computeVertexNormals();mesh(e,'FanCowling',g,[white,edge,liner]);
      const fan=group(e,'FanRotor',0,0,-1.59);fans.push(fan);
      strut(fan,'FanDisc',[0,0,.11],[0,0,.15],.77,liner);
      const blades=low?16:30,fp=[],fi=[];
      for(let j=0;j<blades;j++){
        const a=j*TAU/blades,b=a+TAU/blades*.70,base=fp.length/3;
        [[.18,a,0],[.76,a+.20,.065],[.77,b+.23,.10],[.26,b,0]].forEach(([r,t,z])=>fp.push(r*Math.cos(t),r*Math.sin(t),z));
        fi.push(base,base+1,base+2,base,base+2,base+3);
      }
      mesh(fan,'FanStage',geom(fp,fi),fanMat);
      strut(fan,'Spinner',[0,0,-.31],[0,0,.04],.055,metal,.22);
      if(!low){
        const seams=[],tris=[];
        for(const [z,r] of [[-2.25,1.087],[-.46,1.136],[.31,1.082],[1.21,.977]]){
          const start=seams.length/3;
          for(let j=0;j<=n;j++){
            const a=TAU*j/n,y=(Math.sin(a)+.19*Math.max(0,-Math.sin(a))**5)*r;
            seams.push(Math.cos(a)*r,y,z,Math.cos(a)*r,y,z+.025);
            if(j<n){const v=start+2*j;tris.push(v,v+2,v+3,v,v+3,v+1);}
          }
        }
        mesh(e,'NacelleServiceSeams',geom(seams,tris),flap);
        for(const z of [-1.72,-1.25,-.79]){
          const tab=mesh(e,'Latch',new T.BoxGeometry(.025,.07,.19),metal);
          tab.position.set(side*1.117,-.18,z);
        }
      }
      strut(e,'HotNozzle',[0,0,1.12],[0,.08,2.06],.67,metal,.43);
      strut(e,'ExhaustCone',[0,.08,1.88],[0,.12,2.50],.33,liner,.09);
      sphere(root,'LandingLight'+side,side*2.37,3.05,-3.76,.21,.095,.12,landing);
    }

    const pivots=[],wheels=[];
    function gear(name,x,z,top,r,half,nose){
      const pivot=group(root,name+'Hinge',x,top,z);pivots.push({pivot,nose,side:Math.sign(x)});
      const y=r-top;
      const doorSide=nose?.19:.29;
      const shield=mesh(pivot,name+'Door',new T.BoxGeometry(nose?.035:.05,nose?.72:.85,nose?.66:.91),white);
      shield.position.set(nose?.23:Math.sign(x)*doorSide,-.45,.10);
      strut(pivot,name+'SlidingTube',[0,y+.05,0],[0,y+.58,0],nose?.102:.137,paintChrome);
      strut(pivot,name+'TorqueLinkA',[0,y+.22,-.055],[0,y+.39,-.27],.043,metal);
      strut(pivot,name+'TorqueLinkB',[0,y+.39,-.27],[0,y+.61,-.06],.046,metal);
      strut(pivot,name+'Strut',[0,0,0],[0,y,0],nose?.088:.13,metal);
      strut(pivot,name+'Brace',[0,.06,.61],[0,y+.33,.05],.065,panel);
      strut(pivot,name+'Axle',[-half-.05,y,0],[half+.05,y,0],nose?.07:.10,metal);
      for(const side of [-1,1]){
        const g=group(pivot,name+'Wheel'+(side>0?'R':'L'),side*half,y,0);wheels.push({pivot:g,r});
        const halfWidth=nose?.098:.20;
        const profile=[[.46,-1],[.75,-.96],[.93,-.72],[.992,-.42],[1,0],[.992,.42],[.93,.72],[.75,.96],[.46,1]]
          .map(([radius,w])=>new T.Vector2(radius*r,w*halfWidth));
        const t=mesh(g,'WheelTyre',new T.LatheGeometry(profile,low?16:32),rubber);
        t.rotation.z=Math.PI/2;
        const hub=mesh(g,'WheelHub',new T.CylinderGeometry(r*.62,r*.62,nose?.199:.408,low?10:20),panel);
        hub.rotation.z=Math.PI/2;
        if(!low)for(let j=0;j<6;j++){
          const a=TAU*j/6;sphere(g,'HubOpening'+j,side*(nose?.103:.206),r*.40*Math.cos(a),r*.40*Math.sin(a),.009,.046,.043,liner);
        }
      }
    }
    gear('Nose',0,-10.20,2.45,.342,.205,true);gear('MainL',-2.86,2.40,2.78,.56,.43,false);gear('MainR',2.86,2.40,2.78,.56,.43,false);
    sphere(root,'DorsalBeacon',0,5.52,-.4,.11,.093,.14,beacon);
    sphere(root,'BellyBeacon',0,1.47,-1.3,.10,.07,.13,beacon);
    if(!low){
      sphere(root,'BellyFairing',0,1.96,1.52,2.10,.42,5.51,panel);
      for(const z of [-5.7,6.55])sheet(root,'Antenna'+z,[[0,5.46,z-.20],[0,5.85,z+.04],[0,5.84,z+.16],[0,5.46,z+.20]],white);
    }
    group(root,'Boarding_L1',-1.83,2.72,-11.85-forward);group(root,'Boarding_L2',-1.62,2.86,11.37+aft);
    group(root,'BaggageHold_Fwd',1.74,2.91,-6.70);
    group(root,'Camera_Deck',-38,10,-16);
    let paint=0;
    const meta={name:'Boeing 737-700',operator:'AIRDO',category:'AIR',length:33.6,width:35.8,height:12.5,
      identifier:'air.boeing737-700.73d',capacity:144,cameras:{passenger:[-38,10,-16],deck:[-38,10,-16],marking:[13.5,5.6,-12.4],markingLook:[1.65,4.08,-7.45]},markingFov:33,
      liveryNames:['AIRDO 参考配色','スタジオ'],boarding:['Boarding_L1','Boarding_L2'],forward:'-Z',
      anchors:{boardingLeftFront:[-1.83,2.72,-11.85],boardingLeftRear:[-1.62,2.86,11.37]},seatPositions:[]};
    if(airline){
      for(const n of root.children){
        if(/HorizontalStabilizer|APUExhaust/.test(n.name))n.position.z+=aft;
        if(/NoseHinge|BaggageHold_Fwd/.test(n.name))n.position.z-=forward;
      }
      Object.assign(meta,{name:'Boeing 737-800 · '+airline.toUpperCase(),operator:airline.toUpperCase(),identifier:'air.boeing737-800.'+airline,length:39.5,capacity:airline==='jal'?165:166,liveryNames:[airline.toUpperCase()+' 通常塗装（試作）']});
      meta.anchors.boardingLeftFront[2]-=forward;meta.anchors.boardingLeftRear[2]+=aft;
      finTip.color.setHex(airline==='ana'?0x14468a:0xf0f1ed);
    }
    root.userData={...meta,lod:low?'game':'detail',registration:airline==='jal'?'JA327J':airline==='ana'?'JA75AN':'unspecified'};
    function update(s){
      const next=!airline&&s.livery?1:0;
      if(next!==paint){paint=next;for(const {material,maps} of decals){material.map=maps[paint];material.needsUpdate=true;}skinMat.forEach((m,i)=>{m.map=skins[paint][i];m.needsUpdate=true;});finTip.color.setHex(next?0xda884c:0xf4d41b);}
      const down=clamp(s.gear??1);
      pivots.forEach(({pivot,nose,side})=>{if(nose)pivot.rotation.x=-1.52*(1-down);else pivot.rotation.z=-side*1.56*(1-down);pivot.visible=down>.025;});
      wheels.forEach(({pivot,r})=>{if(down>.93)pivot.rotation.x=-(s.distance||0)/r;});
      fans.forEach(f=>{f.rotation.z=(s.time||0)*9;});
      const glow=s.lights?2.3:.45;sun.emissiveIntensity=green.emissiveIntensity=glow;
      landing.emissiveIntensity=(s.lights&&down>.9)?3:.14;
      beacon.emissiveIntensity=((s.time||0)%1.22)<.10?3:.16;
    }
    update({});return {root,meta,update};
  };
  // Descriptive, independent demonstration circuit. Coordinates are not an airport survey.
  // Smooth speed at both ends of a phase; integrated speed supplies arc length.
  const phases=[];
  let X=-80,Z=150,H=0,elapsed=0,travel=0;
  function add(name,length,v0,v1,turn=0,opts={}){
    const duration=opts.hold||2*length/(v0+v1);
    const p={name,length,v0,v1,turn,duration,at:elapsed,from:travel,x:X,z:Z,h:H,opts};
    phases.push(p);
    if(turn){const k=turn/length;X+=(Math.cos(H)-Math.cos(H+turn))/k;Z-=(Math.sin(H+turn)-Math.sin(H))/k;}
    else{X+=length*Math.sin(H);Z-=length*Math.cos(H);}
    H+=turn;elapsed+=duration;travel+=length;
  }
  add('駐機',0,0,0,0,{hold:9});
  add('駐機場を出発',36,0,5);
  add('誘導路へ',10*Math.PI,5,5,Math.PI/2);
  add('誘導路走行',40,5,5);
  add('滑走路へ進入',10*Math.PI,5,5,-Math.PI/2);
  add('離陸滑走',940,5,69,0,{rotate:true});
  add('上昇',1334,69,76,0,{rise:true});
  add('周回旋回',700*Math.PI,76,76,Math.PI,{aloft:true,bank:true});
  add('ダウンウィンド',4500,76,76,0,{aloft:true});
  add('最終進入旋回',700*Math.PI,76,65,Math.PI,{aloft:true,bank:true,deploy:true});
  add('最終進入',1300,65,62,0,{descend:true});
  add('着陸滑走',750,62,6,0,{rollout:true});
  add('滑走路を離脱',10*Math.PI,6,5,-Math.PI/2);
  add('駐機場へ',40,5,5);
  add('スポットへ旋回',10*Math.PI,5,4,Math.PI/2);
  add('スポットへ進入',60,4,0);
  if(Math.hypot(X+80,Z-150)>1e-5)throw Error('Aircraft path does not close');
  function flight(seconds){
    const t=((seconds%elapsed)+elapsed)%elapsed;
    const p=phases.find(s=>t<s.at+s.duration)||phases[phases.length-1];
    const u=clamp((t-p.at)/p.duration), speed=p.v0+(p.v1-p.v0)*smooth(u);
    const d=p.duration*(p.v0*u+(p.v1-p.v0)*(u**3-.5*u**4));
    const f=p.length?clamp(d/p.length):0, h=p.h+p.turn*f;
    let x=p.x+d*Math.sin(p.h), z=p.z-d*Math.cos(p.h);
    if(p.turn){const k=p.turn/p.length;x=p.x+(Math.cos(p.h)-Math.cos(h))/k;z=p.z-(Math.sin(h)-Math.sin(p.h))/k;}
    let y=0,pitch=0,roll=0,gear=1;
    if(p.opts.rotate)pitch=.07*smooth((f-.85)/.15);
    if(p.opts.rollout)pitch=.068*(1-smooth(f/.30));
    if(p.opts.aloft){y=105;gear=p.opts.deploy?smooth((u-.38)/.53):0;}
    if(p.opts.rise||p.opts.descend){
      const rise=p.opts.rise;
      const v=rise?f:1-f;y=105*smooth(v);
      const slope=(rise?1:-1)*105*6*v*(1-v)/p.length;
      pitch=rise?Math.atan(slope)+.07*(1-smooth(v/.4)):.035*smooth((1-v)/.21)+.033*(1-smooth(v/.23));
      gear=rise?1-smooth((v-.10)/.28):1;
    }
    // Pitch about the main tyre contact while rotating and lowering the nose on rollout.
    if(gear>.995)y+=Math.max(0,2.40*Math.sin(pitch)+.56*(1-Math.cos(pitch)))*(1-smooth(y/2));
    if(p.opts.bank){
      // Roll in and out separately to keep passengers' horizon continuous on entry and exit.
      roll=-.36*smooth(u/.16)*smooth((1-u)/.16);
    }
    return {x,y,z,yaw:-h,pitch,roll,speed,distance:p.from+d,gear,phase:p.name,duration:elapsed};
  }
  flight.duration=elapsed;
  flight.phases=phases.map(p=>({name:p.name,time:p.at,duration:p.duration}));
  window.TransitFlight=flight;
})();
