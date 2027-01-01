// OBO terminal finishes. See air18/README.md for source and adaptation.
const Finish18R=(()=>{
// Himeyama/nambu-simulator f55cace, app/rooms.js and app/azalea.js.
// Original painting functions are executed once, on the first close-up.
let cached;
// Compilation can run before the passenger arrives. Keep the uniform handles
// stable, but allocate the nine canvas maps only on approach.
const samplers=Object.fromEntries('marble floor planks carpet ceiling steel wall grille contact'
 .split(' ').map(k=>[k,{value:null}]));
function textures(){
 if(cached)return cached;
 const MATERIALS={};
const canvas = (w, h, draw, repeat = true) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  draw(c.getContext("2d"), w, h);
  const map = new THREE.CanvasTexture(c);
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
};
const rough = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
/** 磨いた大理石。横長の板が、半分ずつずれて並ぶ。1枚が 2.4 m 角。 */
MATERIALS.marble = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0, map: canvas(512, 512, (g) => {
  for (let i = 0; i < 4; i++) for (let k = -1; k < 3; k++) {
    const x = k * 256 + (i % 2) * 128, y = i * 128, n = i * 7 + ((k + 4) % 2) * 3;
    g.save(); g.beginPath(); g.rect(x, y, 256, 128); g.clip();
    const v = 238 + Math.round(rough(n) * 10); g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(x, y, 256, 128);
    for (let q = 0; q < 6; q++) { g.strokeStyle = `rgba(150,130,100,${0.05 + rough(n + q) * 0.07})`; g.lineWidth = 1 + rough(n * 3 + q) * 5; g.beginPath(); g.moveTo(x + rough(n + q * 9) * 256, y); g.bezierCurveTo(x + rough(q + n) * 256, y + 40, x + rough(q * 5 + n) * 256, y + 90, x + rough(q * 11 + n) * 256, y + 128); g.stroke(); }
    g.strokeStyle = "rgba(120,110,95,.5)"; g.lineWidth = 1.5; g.strokeRect(x, y, 256, 128); g.restore();
  }
}) });
const noise = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
class Pen {
  constructor(g) { this.g = g; }
  rect(tint, x, y, w, h) { this.g.fillStyle = tint; this.g.fillRect(x, y, w, h); }
  oval(tint, x, y, rx, ry, turn = 0) { const { g } = this; g.fillStyle = tint; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, 7); g.fill(); }
  line(tint, wide, points) { const { g } = this; Object.assign(g, { strokeStyle: tint, lineWidth: wide }); g.beginPath(); points.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p)); g.stroke(); }
}
 // Adapt room-cell packing to repeatable maps in a single terminal batch.
 const maps={marble:MATERIALS.marble.map};
 const add=(name,w,h,draw)=>{
   if(name==='walnut'||name==='pale')return;
   maps[name]=canvas(w,h,g=>draw(new Pen(g),w,h));
 };
  const grain = (p, w, h, n, a, seed = 0) => { for (let i = 0; i < n; i++) { const v = noise(seed + i) > 0.5 ? 255 : 0; p.rect(`rgba(${v},${v},${v},${a * noise(seed + i + 7)})`, noise(seed + i * 3) * w, noise(seed + i * 5 + 1) * h, 1 + noise(i) * 3, 1 + noise(i + 5) * 2); } };
  add("floor", 256, 256, (p, w, h) => { p.rect("#dedcd4", 0, 0, w, h); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.rect(`rgba(${x ^ y ? "255,255,255,.12" : "120,116,104,.08"})`, x * 128, y * 128, 128, 128); grain(p, w, h, 1700, 0.13); for (const k of [0, 127]) { p.rect("rgba(90,86,78,.55)", k, 0, 1.6, h); p.rect("rgba(90,86,78,.55)", 0, k, w, 1.6); } });
  const planks = (p, w, h, base, rows) => { p.rect(base, 0, 0, w, h); for (let r = 0; r < rows; r++) { const y = (r * h) / rows, l = h / rows; p.rect(`rgba(${noise(r) > 0.5 ? "255,236,200" : "40,18,6"},${0.05 + noise(r + 3) * 0.12})`, 0, y, w, l); for (let i = 0; i < 34; i++) { const v = y + noise(r * 40 + i) * l; p.line(`rgba(50,24,8,${0.06 + noise(i + r) * 0.16})`, 0.6 + noise(i) * 1.5, [[0, v], [w * 0.33, v + noise(i + r * 7) * 4 - 2], [w * 0.66, v + noise(i + r * 9) * 4 - 2], [w, v]]); } p.rect("rgba(24,10,2,.6)", 0, y, w, 1.6); p.rect("rgba(24,10,2,.6)", noise(r + 11) * w, y, 1.6, l); } };
  add("planks", 256, 256, (p, w, h) => planks(p, w, h, "#a8743f", 4)); add("walnut", 256, 256, (p, w, h) => planks(p, w, h, "#5e3a22", 3)); add("pale", 256, 256, (p, w, h) => planks(p, w, h, "#d8b888", 3));
  add("carpet", 256, 256, (p, w, h) => { p.rect("#6a4a40", 0, 0, w, h); grain(p, w, h, 6000, 0.3, 50); for (let i = 0; i < 4; i++) p.rect("rgba(210,150,90,.18)", i * 64 + 20, 0, 12, h); });
  add("ceiling", 256, 256, (p, w, h) => { p.rect("#f1f0ea", 0, 0, w, h); for (let i = 0; i < 700; i++) p.rect("rgba(90,88,80,.3)", noise(i) * w, noise(i + 900) * h, 2, 1 + noise(i + 5) * 5); for (const k of [0, 127]) p.rect("rgba(110,108,100,.5)", 0, k, w, 1.4); p.rect("rgba(110,108,100,.5)", 0, 0, 1.4, h); });
  add("steel", 256, 256, (p, w, h) => { const s = p.g.createLinearGradient(0, 0, 0, h); for (const [t, c] of [[0, "#c9cdce"], [0.3, "#e4e6e6"], [0.55, "#a9afb1"], [1, "#d2d5d5"]]) s.addColorStop(t, c); p.rect(s, 0, 0, w, h); for (let i = 0; i < 220; i++) p.rect(`rgba(${i % 2 ? "255,255,255" : "40,44,46"},.08)`, 0, noise(i) * h, w, 1); });
  add("wall", 256, 256, (p, w, h) => { p.rect("#ffffff", 0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = 224 + Math.floor(noise(r * 9 + i) * 26); p.rect(`rgb(${v},${v},${v})`, i * 64 + (r % 2) * 32 + 1, r * 32 + 1, 62, 30); p.rect("rgba(255,255,255,.7)", i * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 3); } });
  add("grille", 128, 128, (p, w, h) => { p.rect("#e9eae6", 0, 0, w, h); p.rect("#f7f7f3", 26, 26, 76, 76); for (let i = 0; i < 9; i++) p.rect("rgba(60,64,64,.5)", 30, 30 + i * 8, 68, 3); for (const [x, y, a, c] of [[14, 6, 100, 9], [14, 113, 100, 9], [6, 14, 9, 100], [113, 14, 9, 100]]) p.rect("#565b5c", x, y, a, c); });
 // One floor-separated contact field rather than a transparent shadow
 // draw for each foot. Canvas Y is terminal Z here, never flipped on upload.
 const field=document.createElement('canvas');
 field.width=1152;field.height=1440;
 const pen=field.getContext('2d');
 pen.fillStyle='#fff';pen.fillRect(0,0,1152,1440);
 function shade(f,x,z,w,d,a=.77){
   pen.save();pen.translate((x+36)*12,(z+36)*12+f*480);pen.scale(w*12,d*12);
   const gr=pen.createRadialGradient(0,0,0,0,0,1);
   gr.addColorStop(0,'rgba(0,0,0,'+a+')');gr.addColorStop(.49,'rgba(0,0,0,'+a*.64+')');gr.addColorStop(1,'transparent');
   pen.fillStyle=gr;pen.fillRect(-1,-1,2,2);pen.restore()
 }
 for(const x of [-30,-20,-10,0,10,19,29,48])shade(0,x,-10.9,.97,.86);
 for(const [x,z] of [[23.8,-15.4],[-12.85,-16],[-28.8,-24],[22.6,-23.9],[38.5,-23.9],[54.4,-17.15]])shade(1,x,z,1.13,.92);
 for(const [x,n] of [[-30.9,2],[-22.3,5],[-3,10],[14,3]]){
   for(let j=0;j<n;j++)shade(0,x+(j-(n-1)*.5)*2.4,-12.38,1.98,1.216);
   for(const s of [-1,1])for(const z of [-7.82,-10.38])shade(0,x+s*(1.2*n-.24),z,.51,.41)
 }
 for(const [x,n] of [[-22.3,5],[-3,10]])for(let i=1;i<n;i+=2)for(const z of [-10.41,-8.07])shade(0,x+(i-n*.5)*2.4,z,.485,.4);
 for(const x of [-23.5,48.4])shade(0,x,-3.53,3.2,1.18);
 for(const x of [37,39.8])shade(0,x,-12.66,.86,.85);
 for(const x of [-25])for(const s of [-1,1])for(const dx of [.79,1.76,2.54])shade(1,x+s*dx,-32.54,dx<1?.54:1.3,1.);
 for(const x of [39.94,41.44,42,42.56,44.06])shade(1,x,-32.44,.66,1.24,.86);
 for(const x of [-26,-19,-12,5,12,19,26,33])for(let j=-2.5;j<3;j++)for(const z of [-27.32,-25.7])shade(1,x+j*.64,z,.69,.56,.65);
 for(const x of [1.3,13.74,23.89])shade(2,x,-32.54,.99,.79);
 for(const [x,z,w] of [[-18,-17.7,13],[-31,-11.75,3],[-18.7,-3.17,7],[6.12,-30.57,6],[50,-25.9,5],[26,-14,12],[31,-16.73,9]])shade(1,x,z,w,1.28);
 maps.contact=new T.CanvasTexture(field);maps.contact.flipY=false;
 for(const [key,tex] of Object.entries(maps))samplers[key].value=tex;
 return cached=maps
}
function shader(program){
 Object.assign(program.uniforms,BakeR3.uniforms);
 const inputs=Object.entries(samplers);
 for(const [name,value] of inputs)program.uniforms['obo_'+name]=value;
 const decl='varying float oboKind; varying vec3 eye18;\n';
 program.vertexShader=decl+program.vertexShader.replace('hallN18=vec3(R*normal.xz,normal.y).xzy;',`
       hallN18=vec3(R*normal.xz,normal.y).xzy;
       oboKind=uv.x;
       eye18=vec3(R*(cameraPosition.xz-position.xz),cameraPosition.y-position.y).xzy;
 `);
 program.fragmentShader=decl+inputs.map(([n])=>'uniform sampler2D obo_'+n+';').join('\n')+'\n'+program.fragmentShader.replace('diffuseColor.rgb*=light;',`
       vec3 base18=diffuseColor.rgb;
       vec3 eye=normalize(eye18);
       float facing=abs(dot(eye,hn));
       vec2 panelCoord=vec2(hp.x*hn.z-hp.z*hn.x,hp.y);
       vec2 planeCoord=abs(hn.y)>.6?hp.xz:panelCoord;
       float high=hp.y<4.52?4.34:hp.y<10.3?9.97:15.22;
       if(oboKind>0.5&&oboKind<1.5){
         // Mirror the overhead linear luminaires and bright entrance in
         // polished tile. Blur the footprint at grazing angles.
         vec2 tile=hp.xz/1.24;
         vec3 t=hp.y<1.?texture2D(obo_floor,tile).rgb:texture2D(obo_marble,hp.xz/1.76).rgb;
         base18*=t*1.19;
         bool woven=hp.y>4.65&&hp.y<4.73&&hp.x>36.&&hp.x<48.&&hp.z< -25.5;
         if(woven){
           // Square striped carpet tiles, quarter-turn installation.
           vec2 p=(hp.xz+vec2(.25,.0))*2.;
           vec2 q=fract(p);
           float pattern=mod(floor(p.x)+floor(p.y),2.);
           vec2 dirt=mix(q,q.yx,pattern);
           float fibre=dot(texture2D(obo_carpet,dirt).rgb,vec3(.35,.50,.15));
           float yarn=.033*sin(dirt.x*133.)+.038*cos(dirt.x*57.);
           float tileShade=fract(sin(dot(floor(p),vec2(8.37,17.4)))*139.77);
           base18=vec3(.478,.444,.407)*(.69+.83*fibre+yarn+.195*tileShade-.072*pattern);
           base18*=.90+.10*smoothstep(.0,.009,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
         }
         vec2 uv19=fract(tile*2.);
         vec2 seam=min(uv19,1.-uv19);
         vec2 micro=(vec2(t.g-t.r,t.r-t.b)*.25+.0055*sin(hp.xz*123.8));
         micro+=.021*sign(uv19-.5)*(1.-smoothstep(vec2(.002),vec2(.011),seam));
         vec2 proj=hp.xz-(eye.xz+micro)*(high-hp.y)/max(eye.y,.06);
         vec2 q=abs(mod(proj+vec2(2.5,2.),vec2(5.,4.))-vec2(2.5,2.));
         float blur=.045+(1.-facing)*.19;
         float lightLine=(1.-smoothstep(.05,.11+blur*2.,q.y))*(1.-smoothstep(1.94,2.43,q.x));
         float fres=pow(1.-facing,3.);
         float daylight=max(0.,1.-abs(hp.z-1.0)/11.)*smoothstep(-8.,-2.,hp.x)*(1.-smoothstep(22.,30.,hp.x));
         float joint=smoothstep(.14,.68,t.g);
         if(!woven)base18+=vec3(.83,.91,1.)*joint*(.054*fres+(.19+.38*fres)*lightLine*b3Lamp+.22*daylight*b3Day);
       }else if(oboKind>1.5&&oboKind<2.5){
         float weave=dot(texture2D(obo_carpet,planeCoord/.68).rgb,vec3(.35,.50,.15));
         base18*=.62+3.2*weave;
       }else if(oboKind>2.5&&oboKind<3.5){
         base18*=texture2D(obo_ceiling,planeCoord/1.31).rgb*1.054;
         light+=.18+.26*exp(-grid.y*grid.y*2.4);
       }else if(oboKind>3.5&&oboKind<4.5){
         vec3 steel=texture2D(obo_steel,planeCoord*vec2(.5,1.53)).rgb;
         base18*=steel*1.35;
         base18+=.17*pow(1.-facing,2.)+.12*lit;
       }else if(oboKind>4.5&&oboKind<5.5){
         base18*=mix(vec3(1.),texture2D(obo_wall,planeCoord/2.3).rgb,.28);
         base18*=.92+.08*smoothstep(.0,.02,abs(fract(planeCoord.x/1.23+.5)-.5));
       }else if(oboKind>5.5&&oboKind<6.5){
         vec3 refl=reflect(-eye,hn);
         float sky=smoothstep(-.09,.55,refl.y);
         float glint=pow(abs(refl.y),9.)+.31*pow(1.-facing,3.);
         float view18=dot(refl,vec3(.61,.21,-.76));
         float streak=abs(fract(view18*1.26+hp.y*.33)-.5);
         float haze=.68+.32*smoothstep(-.23,.45,refl.y);
         base18=mix(base18,vec3(.34,.55,.65),.13+.56*sky)*haze+glint;
         base18+=.052*exp(-12.*streak)+.09*pow(abs(view18),26.);
       }else if(oboKind>6.5&&oboKind<7.5){
         vec3 t=texture2D(obo_planks,planeCoord.yx/1.9).rgb;
         base18*=.58+1.31*t.r;
         base18+=.066*pow(1.-facing,2.);
       }else if(oboKind>7.5&&oboKind<8.5){
         base18*=texture2D(obo_grille,planeCoord/.64).rgb;

       }
       float slabY=hp.y<4.5?.2:hp.y<10.4?4.68:11.55;
       if(abs(hn.y)>.93&&abs(hp.y-slabY)<.032&&hp.z> -34.){
         vec2 c=(hp.xz+vec2(36.,36.))/vec2(96.,40.);
         c.y=(clamp(c.y,.002,.998)+(slabY<1.?0.:slabY<5.?1.:2.))/3.;
         light*=.23+.77*texture2D(obo_contact,c).r;
       }
       if(abs(hn.y)<.1 && hp.z> -34.){
         float sky19=.15*exp(-abs(hp.z+32.)*.28)+.112*exp(-abs(hp.z-1.)*.25);
         light*=.79+sky19+.11*lit+.052*exp(-abs(grid.y)*.7);
       }
       if(hp.y>4.63&&hp.y<8.9&&hp.x>36.&&hp.x<48.&&hp.z< -25.5){
         // Local soffit cuts off skylight, leaving the central luminaires.
         float pool=exp(-.14*pow(abs(hp.x-42.),2.)-.085*pow(abs(hp.z+31.9),2.));
         float rim=1.-smoothstep(4.3,6.,abs(hp.x-42.));
         light*=mix(1.,.71+.38*pool,rim);
         if(oboKind>2.5&&oboKind<3.5&&hn.y<-.7)light*=.77+.055*sin(planeCoord.y*331.);
         if(oboKind>6.5&&oboKind<7.5)light*=.8+.16*smoothstep(4.7,6.4,hp.y);
       }
       if(b3Ready>.5 && oboKind>.5 && oboKind<7.5){
         bool jet=hp.z< -34.&&hp.y>2.7;
         bool carpet=oboKind<1.5&&hp.y>4.65&&hp.y<4.73&&hp.x>36.&&hp.x<48.&&hp.z< -25.5;
         float id=oboKind<1.5?(carpet?4.:6.):oboKind<2.5?4.:oboKind<3.5?7.:
             oboKind<4.5?1.:oboKind<5.5?5.:oboKind<6.5?0.:2.;
         float raised=jet?mix(4.68,3.2,clamp((-hp.z-53.8)/19.45,0.,1.))-.375*clamp((-hp.z-68.91)/4.295,0.,1.):slabY;
         float up=hp.y-raised;
         vec3 detail=normalize(hn);
         float rough=id==1.?.31:id==6.?.37:.68;
         float metal=id==1.?.85:0.;
         float occ=1.;
         if(oboKind<5.5||oboKind>6.5){
           vec2 coord=planeCoord;
           if(carpet&&mod(floor((hp.x+.25)*2.)+floor(hp.z*2.),2.)>.5)coord=coord.yx;
           finish3(id,coord,hp,detail,base18,rough,metal,occ);
         }
         vec3 area=roomLight3(hp);
         float side=jet?.67:exp(-.14*abs(hp.z+33.))+exp(-.17*abs(hp.z-1.));
         float deck=abs(hn.y)>.9&&abs(up)<.075?1.:0.;
         // The floor irradiance already includes large diffuse shadows.
         if(deck>.5&&hp.y<10.)light=mix(light,vec3(1.),.87);
         // Broad penumbra and fine contact live on independent scales.
         // Preserve the indirect falloff at chairs and along the sill.
         if(deck>.5)area.r*=.61+.39*area.g;
         vec3 spill=bounce3(area,up,side,deck);
         light*=spill*occ*mix(.50,1.,rim3(hp,hn));
         float slope=dot(detail-hn,normalize(vec3(.44,1.,.73)));
         light*=clamp(1.+slope*1.25,.68,1.29);
         if(id==1.||id==2.||id==6.){
           vec3 reflected=reflect(-eye,detail);
           float fresnel=pow(1.-min(1.,abs(dot(eye,detail))),4.);
           float glint=abs(fract((hp.x+reflected.x*4.6)*.52)-.5);
           float frame=smoothstep(.02,.045+rough*.2,glint);
           float gleam=mix(.028,.35,metal)*(.35+.65*frame);
           base18+=vec3(.79,.88,1.)*gleam*(.28+.72*side)*(.14+fresnel+smoothstep(.21,1.,reflected.y))*(1.-rough);
         }
       }
       diffuseColor.rgb=base18*light;
 `);
 program.fragmentShader=RadianceR3+program.fragmentShader;
}
// The terminal uses luminous bilingual strips. Original icon silhouettes,
// with independent letter sizes, arrows and gate number fields.
function atlas(group,point,angle,base,glowing){
 const places=[],names=new Map(),black='#1b2026',mint='#54ddbc';
 function add(x,y,z,w,h,name,bg,fg,rot=0){
   const key=[name,bg,fg,Math.round(w/h*10)].join(':');
   if(!names.has(key))names.set(key,{w:Math.max(208,Math.min(1200,Math.round(w/h*125))),name,bg,fg});
   places.push({x,y,z,w,h,rot,cell:names.get(key)})
 }
 function icon(g,type,x,y,col){
   g.save();g.translate(x,y);g.fillStyle=col;g.strokeStyle=col;g.lineWidth=6;g.lineJoin='round';
   const path=(q,solid)=>{
     g.beginPath();q.forEach(([x,y],j)=>g[j?'lineTo':'moveTo'](x,y));
     if(solid)g.fill();else g.stroke()
   };
   const box=(a,b,w,h,r=0)=>{g.beginPath();g.roundRect(a,b,w,h,r);g.fill()};
   if(type==='plane'||type==='land'){
     g.fillRect(-33,25,67,4);
     g.rotate(type==='land'?.28:-.33);
     path([[-34,-18],[-28,-18],[-19,-8],[-5,-8],[-18,-31],[-11,-31],[9,-8],[28,-8],[34,-4],[34,-1],[28,2],[-28,2]],true);
   }else if(type==='bag'){
     box(-29,-17,58,43,6);
     path([[-12,-12],[-12,-27],[12,-27],[12,-12]]);
     box(-20,23,8,8);box(12,23,8,8);
     g.fillStyle=black;box(-17,-17,4,43);box(13,-17,4,43)
   }else if(type==='deck'){
     box(-27,-15,23,33,7);box(4,-15,23,33,7);box(-12,-5,24,9);box(-22,-21,12,13,2);box(10,-21,12,13,2);
     g.fillStyle=black;for(const d of [-1,1])box(16*d-7,3,14,13,6)
   }else if(type==='shop'){
     path([[-29,-8],[-16,22],[16,22],[29,-8],[-29,-8]]);path([[-19,-7],[-4,-26]]);path([[19,-7],[4,-26]]);
     for(const x of [-9,0,9])box(x-2,-1,4,16,1)
   }else if(type==='exit'){
     box(-29,-29,38,58);g.fillStyle=black;box(-23,-24,26,51);box(-6,-11,22,23);g.fillStyle=col;
     box(-12,-4,41,8);path([[15,-17],[32,0],[15,17]]);
   }else if(type==='counter'){
     box(-28,-16,16,16,8);box(-30,4,20,25,5);box(-4,-3,35,8);box(18,0,6,29);box(4,-23,24,16,3)
   }else{
     const dir=type==='right'?1:type==='left'?-1:0;
     g.rotate(dir*Math.PI/2+(type==='back'?Math.PI:0));box(-4,-24,8,54);
     path([[-26,-3],[0,-29],[26,-3]])
   }
   g.restore()
 }
 function draw(g,{name,w,bg,fg}){
   const str=(text,x,y,size,color,cap,align='left')=>{
     g.fillStyle=color;g.font='bold '+size+'px "Yu Gothic","Meiryo",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y,cap)
   };
   const css=c=>typeof c==='number'?'#'+c.toString(16).padStart(6,'0'):c;
   const pad=(c,x,y,W,H)=>{g.fillStyle=c;g.fillRect(x,y,W,H)};
   const map={
     '出口   Exit':['出口','Exit','exit'],
     '← ２階 出発ロビー　 Departures':['出発ロビー（2階）','Departures   2F','plane','left'],
     '手荷物受取　Arrivals  →':['到着口・手荷物受取所','Arrivals  /  Baggage Claim','bag','right'],
     '↑ 2F  出発　Gates':['出発ロビー 2F','Departures','plane','up'],
     '← 3F　展望ホール':['展望ホール 3F','Observation Hall','deck','left'],
     '↓  2F　出発ロビー':['出発ロビー 2F','Departures','plane','back'],
     '← 展望ホール   Observation':['展望ホール','Observation Hall','deck','left'],
     '到着口  2　Arrivals':['到着口','Arrivals','land',null,'2'],
     '搭乗口   3   JAL':['搭乗口　JAL','Boarding Gate','plane',null,'3'],
     '搭乗口   2   AIRDO':['搭乗口　AIRDO','Boarding Gate','plane',null,'2'],
     '出発口  A\nSecurity Check':['搭乗待合室入口','Boarding Lounge Entrance','plane',null,'A'],
     '出発口  B\nSecurity Check':['搭乗待合室入口','Boarding Lounge Entrance','plane',null,'B'],
     'BRIDGE':['搭乗口 3　機体乗降口へ','Boarding Bridge 3','plane','left'],
     '搭乗待合室':['搭乗待合室','Boarding Lounge','plane','up'],
     '3F':['展望ホール','Observation Hall  3F','deck','right'],
     'ショップ':['売店','Shops','shop','left'],
     'GATES':['搭乗口','Boarding Gates','plane','up'],
     '二番':['2  搭乗口','Gate  2','plane','left'],
     '三番':['3  搭乗口','Gate  3','plane','right'],
     '搭乗口2':['2  搭乗口','Gate  2','plane','right'],
     '搭乗口3':['3  搭乗口','Gate  3','plane','left']
   };
   function way([jp,en,type,arrow,num],W){
     const left=arrow==='left'||arrow==='up'||arrow==='back',x=left?200:112;
     const space=W-x-(arrow==='right'?112:num?143:23);
     const c=type==='plane'||type==='exit'||type==='land'?mint:'#ffffff';
     pad(black,0,0,W,128);
     if(arrow)icon(g,arrow,left?54:W-56,63,'#fff');
     pad(c,x-97,22,82,82);icon(g,type,x-56,63,black);
     str(jp,x,43,52,c,space);str(en,x+2,93,28,c,space);
     if(num){pad('#c9d4d6',W-131,16,2,96);str(num,W-67,65,93,'#fff',113,'center')}
   }
   const pairs={'← ２　 搭乗口　 ３ →':['二番','三番'],'↑ 搭乗口　　展望ホール →':['搭乗待合室','3F'],'← 売店　　出発口 ↑':['ショップ','GATES'],'← ３　 搭乗口　 ２ →':['搭乗口3','搭乗口2']};
   if(map[name])way(map[name],w);
   else if(pairs[name]){
     const [one,two]=pairs[name];way(map[one],w/2);g.save();g.translate(w/2,0);way(map[two],w/2);g.restore();pad('#73777c',w/2-2,16,2,96)
   }else if(name.startsWith('desk:')){
     const [,id,line]=name.split(':');
     pad(black,0,0,w,128);pad(css(bg),0,0,w,9);
     str(id,66,65,75,'white',103,'center');
     str('搭乗手続き・手荷物お預け',138,46,42,'white',w-152);
     str(line+'    Check-in & Baggage Drop',138,92,27,'#dbe1e5',w-152)
   }else{
     const [jp,en]=name.split('\n');
     const check=jp==='JAL'||jp==='AIRDO',width=w-76,main=check&&!en;
     pad(main?'#f8faf9':css(bg),0,0,w,128);
     if(main){
       str(jp,w*.32,69,90,css(bg),w*.30,'center');
       icon(g,'counter',w*.55,64,'#373e44');
       str('搭乗手続き',w*.64,44,43,black,w*.31);str('Check-in',w*.64,93,30,black,w*.3)
     }else{
       if(check)icon(g,'plane',45,62,'#fff');
       str(jp,(w+(check?63:0))/2,en?40:66,en?52:76,css(fg),width,'center');
       if(en)str(en,(w+(check?63:0))/2,93,34,'white',width,'center')
     }
   }
   const shine=g.createLinearGradient(0,0,0,128);
   for(const [k,c] of [[0,'#ffffff18'],[.5,'#ffffff07'],[1,'#00000015']])shine.addColorStop(k,c);
   pad(shine,0,0,w,128);pad('#ffffff46',0,1,w,2);pad('#00000066',0,124,w,4);
   for(const x of [10,w-10])for(const y of [11,117]){pad('#04060c66',x,y,4,4);pad('#d8ddddee',x,y,3,2)}
 }
 function finish(){
   const w=2048;let x=4,y=4;
   for(const cell of names.values()){
     if(x+cell.w+4>w){x=4;y+=136}
     cell.x=x;cell.y=y;x+=cell.w+8
   }
   const h=y+132, sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
   const g=sheet.getContext('2d');
   for(const cell of names.values()){
     g.save();g.translate(cell.x,cell.y);g.beginPath();g.rect(0,0,cell.w,128);g.clip();draw(g,cell);g.restore()
   }
   const map=new THREE.CanvasTexture(sheet);
   map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
   const pos=[],uv=[];
   for(const spec of places){
     const [X,Z]=point(spec.x,spec.z),r=angle+spec.rot,q=spec.cell;
     for(const k of [0,1,2,0,2,3]){
       const right=k===1||k===2,top=k>1,dx=(right?.5:-.5)*spec.w;
       pos.push(X+dx*Math.cos(r),base+spec.y+(top?.5:-.5)*spec.h,Z+dx*Math.sin(r));
       uv.push((q.x+(right?q.w-1:1))/w,1-(q.y+(top?1:127))/h)
     }
   }
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   const mesh=new THREE.Mesh(geo,glowing(map,1.17));
   mesh.name='OBO bilingual signs';
   group.add(mesh)
 }
 return {add,finish}
}
return {shader,atlas,textures};
})();
