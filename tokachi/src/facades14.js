// Adapted from Himeyama/nambu-simulator, app/facades.js, f55cace443171e3b6fa390d719c99397c9f08187.
// Creator-authorized prototype use. See buildings14.md for scope and modifications.
const Facade14 = (() => {
// 建物の壁の絵。1枚が「1階分 × 1部屋分」で、座標は 128 × 128、上が 0。
// 色のほかに、壁の面からの奥行き・ガラスの所・建物の色で塗る所を持ち、surface.js がベランダや窓枠を立体に見せる。


const DEEP = 1.2; // 表せる奥行き (m)
const WALL = 0.05; // 壁の面。いちばん手前 (0) は、窓台や雨どいのために空けておく
const SIZE = 256;

/** 奥行き depth (m) の四角。glass はガラス、paint は建物ごとの色を掛ける所。 */
function put(g, color, depth, x, y, w, h, { glass = false, paint = false } = {}) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
  g.aux.fillStyle = `rgb(${Math.round(255 * (1 - depth / DEEP))}, ${glass ? 0 : 255}, ${paint ? 255 : 0})`;
  g.aux.fillRect(x, y, w, h);
}
/** 手すりの格子など、手前に浮いた細い物。奥まで伸びて見えないように、別の層（色の絵の透明度）に描く。色は建物ごとに決まる。 */
const bar = (g, x, y, w, h) => { g.front.fillStyle = "#fff"; g.front.fillRect(x, y, w, h); };
const paint = { paint: true }, glass = { glass: true };
const ALLOY = "#a3a8a9", DARK = "#4a4f51", GLASS = "#47555d";

/** 引き違いのサッシ。壁に depth だけ埋まり、左右の障子は前後にずれる。 */
function sash(g, x, y, w, h, { depth = 0.1, panes = 2, frame = ALLOY, bar = 2, sill = true, across = 0 } = {}) {
  put(g, frame, depth, x, y, w, h);
  const wide = (w - bar) / panes;
  for (let i = 0; i < panes; i++) {
    const at = x + bar + i * wide, back = depth + 0.03 + (i % 2) * 0.03;
    put(g, frame, back - 0.02, at - bar * 0.5, y + bar, wide, h - bar * 2);
    put(g, GLASS, back, at + bar * 0.4, y + bar * 1.7, wide - bar * 1.7, h - bar * 3.6, glass);
    if (across) put(g, frame, back - 0.02, at, y + h * across, wide, bar * 0.8);
  }
  if (sill) put(g, "#c9ccca", Math.max(0, depth - 0.1), x - 2, y + h, w + 4, 2.4);
}
/** 換気口のふた。 */
function vent(g, x, y) {
  for (const [r, depth, color] of [[4.4, 0.0, "#d3d5d2"], [3, 0.05, "#7d8280"]]) for (const [c, tint] of [[g, color], [g.aux, `rgb(${Math.round(255 * (1 - depth / DEEP))}, 255, 0)`]]) {
    c.fillStyle = tint;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
}
const wallFace = (g, color = "#ffffff") => put(g, color, WALL, 0, 0, 128, 128, paint);
const pipe = (g, x) => { put(g, "#cfd0cb", 0, x, 0, 2.6, 128); put(g, "#8f9390", 0, x - 0.8, 40, 4.2, 2); };
/** 横の目地。 */
const joint = (g, y) => put(g, "#a9a8a3", WALL + 0.012, 0, y, 128, 0.7, paint);
/** 室外機。 */
function cooler(g, x, y, depth = 0) {
  put(g, "#d9dad5", depth, x, y, 32, 24);
  for (let k = 0; k < 9; k++) put(g, k % 2 ? "#8d9290" : "#b9bdb9", depth + 0.03, x + 3, y + 3 + k * 2, 18, 1.2);
  put(g, "#c3c6c2", depth + 0.01, x + 24, y + 3, 6, 18);
}

/** 奥まったベランダや廊下。奥の壁は inner(g, 奥行き) が描く。 */
function loggia(g, back, inner) {
  put(g, "#d9d7d0", back, 0, 0, 128, 128, paint);
  inner(back);
  put(g, "#f4f3ef", 0.02, 0, 0, 128, 9, paint); // 上の階の床の端
  put(g, "#b4b2ac", 0.06, 0, 9, 128, 1.4, paint); // 水切り
  put(g, "#f4f3ef", 0.02, 0, 124, 128, 4, paint);
}
/** ベランダの奥の、床までの窓。 */
const terrace = (g) => (back) => {
  sash(g, 16, 24, 62, 104, { depth: back, bar: 2, sill: false });
  sash(g, 88, 46, 26, 40, { depth: back, bar: 1.8 });
  put(g, "#e1e2de", back - 0.25, 84, 16, 30, 9); // 換気の箱
  cooler(g, 86, 98, back - 0.35);
};
const divider = (g, y = 9) => { put(g, "#d5d8d4", 0.06, 0, y, 4.3, 124 - y); };

const WALLS = {
  /** 腰壁のあるベランダ。 */
  apartment: (g) => {
    loggia(g, 1.05, terrace(g));
    divider(g);
    put(g, "#ffffff", 0.03, 0, 80, 128, 44, paint);
    put(g, "#8f8d88", 0.05, 63.5, 80, 0.8, 44, paint);
    bar(g, 0, 73, 128, 2);
    for (const x of [16, 48, 80, 112]) bar(g, x, 75, 1.6, 5);
    put(g, "#dddcd6", 0, 0, 79, 128, 2.2, paint);
  },
  /** 縦格子の手すりのベランダ。 */
  rail: (g) => {
    loggia(g, 1.05, terrace(g));
    divider(g);
    for (let x = 1; x < 128; x += 4.27) bar(g, x, 78, 1.1, 42);
    bar(g, 0, 75, 128, 2.6);
    bar(g, 0, 118, 128, 2);
  },
  /** 半透明のパネルの手すりのベランダ。 */
  screen: (g) => {
    loggia(g, 1.05, terrace(g));
    divider(g);
    for (let x = 0; x < 128; x += 32) {
      put(g, "#9fb0b2", 0.05, x + 1, 77, 31, 47);
      put(g, "#7c8385", 0.02, x, 76, 1.6, 48);
    }
    put(g, "#8d9395", 0, 0, 75, 128, 3);
  },
  /** 玄関の並ぶ外廊下。 */
  gallery: (g) => {
    loggia(g, 1.15, (back) => {
      put(g, "#5d5650", back - 0.04, 15, 28, 34, 100); // 玄関の枠と扉
      put(g, "#8a7868", back, 17.5, 30.5, 29, 98);
      put(g, "#c9ccca", back - 0.06, 42, 78, 2, 13);
      put(g, "#b9bcb8", back - 0.03, 53, 52, 9, 76); // メーターの扉
      sash(g, 72, 42, 40, 38, { depth: back, bar: 1.8 });
      for (let x = 74; x < 112; x += 4) put(g, "#b7bbba", back - 0.06, x, 42, 0.9, 38); // 面格子
      put(g, "#fff6dd", back - 0.1, 26, 15, 13, 4); // 天井の明かり
    });
    put(g, "#ffffff", 0.03, 0, 82, 128, 42, paint);
    put(g, "#c9c8c2", 0, 0, 80, 128, 2.4, paint);
    put(g, "#cfd0cb", 0, 121, 82, 2.6, 46);
  },
  /** 建物の端の壁。小さな窓が1つ。 */
  gable: (g) => {
    wallFace(g);
    joint(g, 0);
    sash(g, 50, 40, 26, 42, { depth: 0.14, panes: 1 });
    vent(g, 98, 30);
  },
  /** 事務所の横に連なる窓。 */
  office: (g) => {
    wallFace(g);
    put(g, "#8d9293", 0.2, 0, 32, 128, 62);
    for (const x of [0, 64]) {
      put(g, GLASS, 0.24, x + 2.4, 46, 59, 46, glass);
      put(g, GLASS, 0.24, x + 2.4, 34.4, 59, 9.5, glass);
    }
    put(g, "#c6c9c7", 0, 0, 94, 128, 3);
    put(g, "#dddcd8", 0.02, 0, 28, 128, 4, paint);
    joint(g, 8);
    joint(g, 112);
    put(g, "#a9a8a3", WALL + 0.012, 0, 97, 0.7, 31, paint);
    put(g, "#a9a8a3", WALL + 0.012, 64, 97, 0.7, 31, paint);
  },
  /** 柱と梁の間に、奥まった窓が並ぶ事務所。 */
  frame: (g) => {
    put(g, "#ffffff", 0.02, 0, 0, 128, 128, paint);
    put(g, "#c9c7c1", 0.34, 12, 20, 104, 92, paint);
    sash(g, 14, 22, 100, 70, { depth: 0.34, panes: 3, frame: DARK, bar: 2.2, across: 0.24, sill: false });
    put(g, "#e9e7e1", 0.3, 12, 92, 104, 20, paint);
  },
  /** 縦長の窓が2つずつ並ぶ壁。 */
  slit: (g) => {
    wallFace(g);
    joint(g, 0);
    joint(g, 64);
    for (const x of [16, 74]) sash(g, x, 24, 38, 74, { depth: 0.17, panes: 1, frame: DARK, across: 0.68 });
  },
  /** 住宅の、日当たりのよい側の窓。 */
  house: (g) => {
    wallFace(g);
    put(g, "#e9e9e4", 0, 30, 30, 68, 60); // 窓の枠
    sash(g, 33, 33, 62, 53, { depth: 0.06, frame: "#e4e5e1", bar: 2.2 });
    put(g, "#dfe0dc", 0, 28, 24, 72, 7); // 巻き上げ雨戸の箱
    pipe(g, 122);
  },
  /** 住宅の、横や裏の小さな窓。 */
  houseSide: (g) => {
    wallFace(g);
    put(g, "#e4e5e1", 0, 46, 38, 32, 30);
    sash(g, 48.5, 40.5, 27, 24, { depth: 0.06, frame: "#dfe0dc", bar: 1.8 });
    vent(g, 96, 34);
  },
  glass: (g) => {
    put(g, "#4c5a61", 0.1, 0, 0, 128, 128, glass);
    put(g, "#33434c", 0.08, 0, 100, 128, 28, glass); // 床のある所
    put(g, "#a9b1b3", 0.03, 0, 97, 128, 2.6);
    put(g, "#a9b1b3", 0.03, 0, 28, 128, 1.8);
    put(g, "#b9c0c1", 0, 0, 0, 3, 128);
    put(g, "#a1a9ab", 0.02, 63, 0, 2, 128);
  },
  ribbon: (g) => {
    wallFace(g);
    put(g, "#6d7577", 0.16, 0, 32, 128, 62);
    for (const x of [0, 32, 64, 96]) put(g, GLASS, 0.2, x + 1.2, 34, 29.8, 57.5, glass);
    put(g, "#d3d6d5", 0, 0, 93, 128, 2.6);
    joint(g, 0);
    joint(g, 112);
  },
  band: (g) => {
    wallFace(g);
    put(g, "#7f8a90", 0.14, 0, 38, 128, 54);
    for (const x of [0, 64]) put(g, GLASS, 0.18, x + 3, 41, 58, 48, glass);
    put(g, "#e1e4e6", 0, 0, 91, 128, 3);
    joint(g, 0);
  },
  /** 倉庫や工場。上の方に、横長の窓。 */
  shed: (g) => {
    wallFace(g);
    put(g, "#8f9492", 0.01, 0, 0, 128, 2.4);
    put(g, "#d3d5d2", 0.01, 32, 20, 64, 24);
    sash(g, 34, 22, 60, 20, { depth: 0.08, panes: 4, bar: 1.4 });
    pipe(g, 124);
  },
};

// 十勝向けの追加。客室は二重サッシ、店先は無彩色の框と欄間で室内を囲う。
WALLS.guest = g => {
  wallFace(g);
  joint(g,4);
  put(g,"#dddcd6",.024,0,118,128,2,paint);
  put(g,"#867e71",.09,32,27,64,72);
  sash(g,34,29,60,67,{depth:.195,frame:"#5f6262",bar:2,across:.72});
  put(g,"#aca798",0,31,96,66,2);
  put(g,"#e5e4de",.02,31,98,66,1);
};
WALLS.lobby = g => {
  wallFace(g);
  put(g,"#343c40",.05,0,0,128,128);
  sash(g,1,4,126,118,{depth:.24,panes:3,frame:"#676968",bar:1.75,across:.245,sill:false});
  put(g,"#b8b5ab",.02,0,122,128,3);
  put(g,"#918f85",.02,0,125,128,3);
  put(g,"#aeb0a7",.02,0,30,128,2);
};

// Keep the original three independent channels. Pack the front layer into a raw
// data texture's alpha, so the colour/depth behind railings survives filtering.
const first=frontArt16({bar,cooler,pipe,put,sash,vent,wallFace});
const art={...WALLS,...first}, names=Object.keys(art), cells={};
const rows=names.length/4;
function bake(){
  const width=SIZE*4,height=rows*SIZE, rgb=canvas(width,height), info=canvas(width,height), front=canvas(width,height);
  const g=rgb.getContext('2d');
  g.aux=info.getContext('2d');g.front=front.getContext('2d');
  names.forEach((key,i)=>{
    (i<16?cells:Front16)[key]=32+i;
    for(const p of [g,g.aux,g.front]){
      p.save();p.translate((i%4)*SIZE,Math.floor(i/4)*SIZE);
      p.scale(SIZE/128,SIZE/128);p.beginPath();p.rect(0,0,128,128);p.clip();
    }
    art[key](g);
    for(const p of [g,g.aux,g.front])p.restore();
  });
  const albedo=new T.CanvasTexture(rgb);
  albedo.colorSpace=T.SRGBColorSpace;
  const data=g.aux.getImageData(0,0,width,height).data;
  const bars=g.front.getImageData(0,0,width,height).data;
  for(let i=3;i<data.length;i+=4)data[i]=bars[i];
  const aux=new T.DataTexture(new Uint8Array(data.buffer),width,height);
  aux.flipY=true;
  for(const map of [albedo,aux]){
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  }
  return {albedo,aux};
}
const maps=bake();
// Nambu CARVE に基づく短距離向けの視差探索。小窓と1m級のバルコニーで探索幅を分ける。
const header=`
const vec2 tile16=vec2(.25,1./${rows}.);
uniform sampler2D facadeColour14;
uniform sampler2D facadeMaterial14;
vec2 place14(vec2 at, vec2 origin){
  return (origin + clamp(at, vec2(.004), vec2(.996))) * tile16;
}
float depth14(vec2 at, vec2 origin,vec2 dx,vec2 dy){
  return (1.-textureGrad(facadeMaterial14,place14(at,origin),dx,dy).r)*1.2;
}
vec2 carve14(vec2 at, vec2 slope, float reach,vec2 origin,vec2 dx,vec2 dy) {
  float prev14=0.;
  for (int i=1; i<=9; i++){
    float d=reach*float(i)/9.;
    if(depth14(at+slope*d,origin,dx,dy)<=d){
      for(int k=0;k<3;k++){
        float m=(prev14+d)*.5;
        if(depth14(at+slope*m,origin,dx,dy)<=m)d=m;else prev14=m;
      }
      return at+slope*d;
    }
    prev14=d;
  }
  return at+slope*reach;
}
`;
const application=`
  if(cell>=32. && cell<68.){
    float kind=cell-32.;
    vec2 origin=vec2(mod(kind,4.),${rows-1}.-floor(kind*.25));
    vec2 dx=dFdx(vMapUv)*tile16,dy=dFdy(vMapUv)*tile16;
    vec2 room=fract(uvRep),at=room;
    float detail=1.-smoothstep(36.,84.,dist12);
    vec3 view14=normalize(cameraPosition-geo12);
    vec3 tangent14=vec3(geomNormal.z,0.,-geomNormal.x);
    vec2 slope=-vec2(dot(view14,tangent14),view14.y)/max(.32,abs(dot(view14,geomNormal)))/vec2(3.35,3.14);
    float bars=0.;
    if(kind>=32.){
      // Seated eye level. Move the back wall independently of the frames
      // and glass, with the side returns darkening at oblique angles.
      vec2 back=room+slope*vec2(.73,.92)*detail;
      vec2 fade=smoothstep(vec2(.0),vec2(.11),min(room,1.-room));
      float edge=.53+.47*fade.x*fade.y;
      vec3 roomCol=textureGrad(facadeColour14,place14(vec2(fract(back.x),back.y),origin),dx,dy).rgb;
      float lamp=smoothstep(.72,.96,roomCol.r)*step(.68,back.y)*(1.-step(.975,back.y));
      float warm=kind==33.||kind==34.?1.:0.;
      diffuseColor.rgb=roomCol*mix(.27,.47,warm)*edge+vec3(.019,.025,.03);
      totalEmissiveRadiance+=vec3(1.02,.78,.47)*lamp*edge+roomCol*mix(.068,.19,warm);
      polish=.16;alloy=.11;refl12=.33;bump12=.001;
    }else{
    if(detail>0.){
      if(kind<4.||kind==20.)bars=textureGrad(facadeMaterial14,place14(room,origin),dx,dy).a;
      at=carve14(room,slope*detail,kind<4.||kind==19.||kind==20.||kind==26.?1.2:kind>=16.?.57:.42,origin,dx,dy);
    }
    vec2 sampleUV=place14(at,origin);
    vec4 parts=textureGrad(facadeMaterial14,sampleUV,dx,dy);
    vec3 swatch=textureGrad(facadeColour14,sampleUV,dx,dy).rgb;
    float pane=1.-parts.g;
    float shade=hash12(floor(uvRep)+floor(dot(geomNormal,geo12)*2.));
    float reveal=1.-parts.r;
    // Occlusion under horizontal reveals, dirt streaks and joints on painted walls.
    swatch*=mix(vec3(1.),diffuseColor.rgb,parts.b);
    vec2 jointScale=kind==14.?vec2(.235,.087):kind==13.?vec2(.275,4.):kind==8.||kind==9.?vec2(3.48,.169):vec2(1.48,.82);
    vec2 seam=uv12/jointScale;
    if(kind==14.)seam.x+=.5*mod(floor(seam.y),2.);
    float lines=max(joint12(seam.x,.012),joint12(seam.y,.019));
    swatch*=1.-detail*parts.b*lines*.285;
    // The blind drop and the tone behind a window vary by floor and room.
    if(pane>.01){
      vec2 inner=at+slope*.19*detail;
      float curtain=kind==15.?0.:smoothstep(.32+.61*shade,.35+.61*shade,inner.y);
      float pleat=.72+.23*sin(inner.x*103.);
      float slat=.84+.13*sin(inner.y*263.);
      vec3 behind=mix(vec3(.015,.025,.034),vec3(.095,.113,.132),shade);
      behind+=vec3(.22,.203,.165)*curtain*(kind==14.?pleat:slat);
      if(kind==15.||(kind>=22.&&kind<=24.)){
        vec2 inset=at+slope*.94*detail;
        float light=smoothstep(.84,.93,cos(inset.y*19.8))*step(.41,at.y)*step(.36,cos(inset.x*8.));
        float slats=smoothstep(.79,.91,sin(inset.x*72.));
        vec2 shelf=inset*vec2(13.,6.);
        float product=hash12(floor(shelf)+shade);
        float row=step(.12,fract(shelf.x))*step(.2,fract(shelf.y))*step(.09,at.y)*(1.-step(.451,at.y));
        vec3 book=mix(vec3(.194,.087,.042),vec3(.036,.106,.159),step(.57,product));
        behind=vec3(.075,.062,.042)*(.49+.75*shade)+vec3(.108,.086,.048)*slats;
        behind+=vec3(1.36,1.21,.77)*light*detail+book*(.34+product)*row*detail*smoothstep(.26,.51,shade);
      }
      swatch=mix(swatch,mix(swatch,behind,.78),pane);
      polish=mix(.77,.175,pane);alloy=.12*pane;refl12=pane*(.205+.14*shade);
      bump12*=1.-pane*.93;
    }
    swatch*=1.-reveal*.46;
    swatch*=1.-.22*smoothstep(.71,.995,room.y)*reveal;
    diffuseColor.rgb=mix(swatch,vec3(.155,.168,.169),bars);
    patina=1.+mask*.13+(.5-rough12.a)*.19;
    }
  }else if(paintRoad){`;
const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
mat.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.facadeColour14={value:maps.albedo};
  shader.uniforms.facadeMaterial14={value:maps.aux};
  shader.fragmentShader=header+shader.fragmentShader.replace('if(paintRoad){',application);
};
mat.customProgramCacheKey=()=>key+'-facades16';
return cells;
})();

// Inferred street furniture, without invented tenants. Floor numbers follow the
// model's own levels. Limit the number of atlas entries even after long drives.
function shopFront14(g,U,a,l,h,floors,id,H,margin){
 const dark=0x333c40,tones=[0x742f32,0x325967,0x746244,0x335247,0x46475a];
 const color=tones[id%5],w=min(1.23,l*.145);
 // Ground-floor directory and canopy lettering.
 const x=-1.82-w/2,n=min(5,floors),y=1.668-.17*n;
 U.box(x,1.708,.211,w+.111,n*.34+.414,.163,dark);
 U.sign(x,1.706+.17*n,.298,w,.293,'館 内 案 内',dark);
 for(let k=0;k<n;k++){
  const tone=tones[(id+k)%5];
  U.sign(x,y+k*.34,.301,w,.309,(k+1)+'F   '+(k?'▸  ▸':'入口'),tone)
 }
 if(id%3){
  U.box(0,2.798,1.037,2.09,.303,.079,dark);
  U.sign(0,2.803,1.087,2,.269,id%2?'ENTRANCE':'中央入口',dark)
 }
 // A blade at right angles to the wall; independent colours per tenant floor.
 const side=id%2?1:-1,edge=side*(l*.421-.154),m=min(n,4,floor((h-3.92)/.55));
 if(m>0&&id%5!==3){
  const [X,Z]=U.point(edge,.928),blade=local(g,X,Z,a+pi/2);
  for(const t of [3.871,3.71+m*.55])U.box(edge,t,.569,.089,.072,1.11,dark);
  U.box(edge,3.811+m*.275,.928,.227,m*.55+.089,1.116,dark);
  for(let k=0;k<m;k++)for(let dir of [-1,1]){
   blade.sign(0,4.086+.55*k,.119*dir,1.027,.481,(k+1)+'F',tones[(id+k)%5],ivory,dir<0)
  }
 }
 if(margin<2.21)return;
 const foot=(x,z)=>ground(...U.point(x,z))-H+.062;
 // Pavement sign. Two leaning backs and one panel facing the approach.
 const f=id%2?1.65:-2.03,z=1.899,base=foot(f,z);
 if(id%5<=2&&!overRoad(...U.point(f,z),.612)&&abs(base)<.41){
  const [X,Z]=U.point(f,z),angle=a+(id%2?.57:-.62),Tb=local(g,X,Z,angle);
  const point=(x,y,d)=>{let [px,pz]=Tb.point(x,d);return [px,base+y,pz]};
  for(let t of [-1,1])g.face([point(-.326,0,t*.271),point(.326,0,t*.271),point(.326,1.093,t*.044),point(-.326,1.093,t*.044)],0x715240);
  Tb.box(0,base+.63,.214,.586,.781,.115,id%2?dark:color);
  Tb.sign(0,base+.876,.279,.527,.164,id%2?'OPEN':'営業中',id%2?dark:color);
  for(let j=0;j<4;j++)Tb.box(-.016,base+.419+j*.089,.276,j%2?.369:.44,.017,.02,j===2?0xd3a66a:ivory)
 }
 // Shared vending machine panels. Draw directly into three small rows in the
 // existing label atlas; the packages are generic coloured cylinders.
 const q=l*.427-.59,b=foot(q,.601);
 if(id%5!==0||abs(b)>.35||overRoad(...U.point(q,.65),.649))return;
 const body=id%2?0xa32623:0xe8e7de;
 U.box(q,b+.92,.569,1.113,1.835,.778,body);
 U.box(q,b+.082,.6,1.09,.15,.776,dark);
 U.box(q,b+.321,.97,.819,.203,.036,dark);
 U.box(q,b+.347,.992,.733,.069,.016,metal);
 U.box(q+.31,b+.657,.969,.281,.342,.069,dark);
 U.box(q+.32,b+.753,1.009,.186,.072,.018,0x6d9f7a);
 U.sign(q-.19,b+.676,.982,.544,.188,'DRINK',body,id%2?ivory:coal);
 for(let k=0;k<3;k++)U.sign(q,b+1.033+.247*k,.971,.988,.247,'@drinks14-'+k,ivory,coal)
}

function drinkInk14(ink,txt){
   if(!/^@drinks14-[0-2]$/.test(txt))return false;
   const k=Number(txt.slice(-1));
   ink.save();ink.scale(512/408,128/85);
   ink.fillStyle='#d6dbd8';ink.fillRect(0,0,408,85);
   ink.fillStyle='#2e373d';ink.fillRect(0,62,408,23);
   for(let i=0;i<12;i++){
    const x=6+33*i,y=(k+i)%3?13:6;
    ink.fillStyle=['#5284aa','#71382c','#bf4130','#7c9a3c','#d59139','#197072'][(i+3*k)%6];
    ink.fillRect(x,y,25,60-y);
    ink.fillStyle='#e5eddf';ink.fillRect(x+5,y-4,15,5);ink.fillRect(x,28,25,12);
    ink.fillStyle='#ffffff70';ink.fillRect(x+3,y,5,58-y);
    ink.fillStyle='#80c9e3';ink.fillRect(x+3,66,19,4);
    ink.fillStyle='#d7e4e2';ink.fillRect(x+6,73,13,7)
   }
   ink.restore();return true
}
