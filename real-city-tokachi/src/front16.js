// Himeyama/nambu-simulator f55cace443171e3b6fa390d719c99397c9f08187.
// Authorized prototype reuse. Sources, changes and limits in front16/README.md.
const Front16={};
function frontArt16({bar,cooler,pipe,put,sash,vent,wallFace}){
  // app/fronts.js • CELLS and its drawing functions.
const paint = { paint: true }, glass = { glass: true };
const FRAME = "#dfe0dc", SHOP = "#5a666c";
const base = (g) => put(g, "#a7a59e", 0.01, 0, 119, 128, 9); // 建物の足元のコンクリート
const slats = (g, x, y, w, h, depth) => {
  put(g, "#b9bdba", depth, x, y, w, h);
  for (let k = y; k < y + h; k += 3.6) { put(g, "#c9ccc8", depth - 0.02, x, k, w, 1.6); put(g, "#8b908e", depth + 0.02, x, k + 2.8, w, 0.8); }
};
const door = (g, color, x, y, w, h, depth) => {
  put(g, "#4d4a46", depth - 0.05, x - 2, y - 2, w + 4, h + 2);
  put(g, color, depth, x, y, w, h);
  for (let k = 0; k < 4; k++) put(g, color, depth + 0.02, x + w * 0.16, y + h * (0.08 + k * 0.22), w * 0.5, h * 0.16);
  put(g, "#c9ccca", depth - 0.06, x + w * 0.82, y + h * 0.42, 1.8, h * 0.24);
};
/** 店の構え。board が描く看板か日よけの下に、奥まったガラスと扉、奥に棚と明かり。 */
const shop = (sign, board) => (g) => {
  put(g, "#8f918d", 0.03, 0, 0, 128, 128);
  put(g, sign, 0, 0, 5, 128, 27);
  g.fillStyle = "rgba(0, 0, 0, .18)";
  g.fillRect(0, 30, 128, 2);
  board(g);
  put(g, "#6d7170", 0.3, 0, 35, 128, 84);
  put(g, "#b9b4a6", 0.55, 2, 37, 124, 82);
  for (const [x, w] of [[2.5, 40], [44.5, 38], [85, 40]]) {
    put(g, SHOP, 0.36, x, 48, w, 69, glass);
    put(g, SHOP, 0.36, x, 38, w, 8, glass);
  }
  put(g, "#ece6d6", 0.35, 6, 78, 32, 26); // 窓に貼った紙
  put(g, sign, 0.345, 8, 80, 28, 7);
  for (let k = 0; k < 4; k++) put(g, "#8a8478", 0.345, 9, 90 + k * 3, 20 + (k * 7) % 6, 1);
  put(g, "#d9dcda", 0.3, 79, 70, 1.6, 22); // 取っ手
  put(g, "#d9dcda", 0.3, 87, 70, 1.6, 22);
  put(g, "#8d857a", 0.05, 4, 106, 30, 13); // 店先の鉢
  for (let k = 0; k < 16; k++) put(g, ["#4c6a35", "#3d572b", "#64803f"][k % 3], 0.03, 3 + (k * 11) % 30, 94 + (k * 5) % 12, 5, 4);
  base(g);
};

// 1枚の絵に 4 × 4 で並べる
const CELLS = {
  houseDoor: (g) => {
    wallFace(g);
    put(g, "#b7b0a4", 0.5, 14, 28, 56, 92, paint); // 奥まった玄関
    door(g, "#6b4a33", 22, 36, 28, 84, 0.55);
    put(g, "#8a979b", 0.55, 54, 40, 9, 76, glass);
    put(g, "#fff1cf", 0.42, 64, 52, 4, 7);
    put(g, "#a39f97", 0.1, 10, 115, 64, 13);
    put(g, FRAME, 0, 86, 46, 30, 30);
    sash(g, 88, 48, 26, 25, { depth: 0.07, frame: FRAME, bar: 1.6 });
    put(g, "#8d9396", 0.0, 76, 74, 8, 12); // 郵便受け
  },
  houseYard: (g) => {
    wallFace(g);
    put(g, FRAME, 0, 16, 26, 96, 93);
    put(g, "#d3d4d0", 0, 14, 21, 100, 8);
    sash(g, 19, 30, 90, 87, { depth: 0.07, frame: FRAME, bar: 2.4, sill: false });
    base(g);
    put(g, "#9d9a92", 0, 22, 118, 84, 6);
  },
  houseBack: (g) => {
    wallFace(g);
    put(g, FRAME, 0, 16, 38, 38, 32);
    sash(g, 18, 40, 34, 27, { depth: 0.07, frame: FRAME, bar: 1.6 });
    for (let x = 18; x < 53; x += 3.4) put(g, "#b9bdba", 0, x, 40, 0.8, 27);
    vent(g, 78, 32);
    put(g, "#d5d3cc", 0, 112, 26, 3.4, 78);
    cooler(g, 78, 95);
    base(g);
  },
  apartmentDoor: (g) => {
    wallFace(g);
    put(g, "#6f685f", 0.9, 8, 14, 112, 105);
    put(g, "#8b8276", 1.05, 14, 18, 100, 101);
    put(g, "#3d4446", 0.95, 48, 30, 64, 89);
    for (const x of [50, 81]) put(g, SHOP, 1.0, x, 32, 29, 86, glass);
    put(g, "#fff3d2", 0.88, 30, 16, 60, 3);
    for (let k = 0; k < 12; k++) { put(g, "#7d8382", 0.96, 17 + (k % 3) * 9, 46 + Math.floor(k / 3) * 8, 8.4, 7.4); put(g, "#3c4041", 0.98, 18 + (k % 3) * 9, 48 + Math.floor(k / 3) * 8, 6, 1); } // 集合ポスト
    put(g, "#bdb9b0", 0.3, 8, 116, 112, 4);
    base(g);
  },
  apartmentYard: (g) => {
    put(g, "#d9d7d0", 1.0, 0, 0, 128, 128, paint);
    sash(g, 16, 24, 62, 96, { depth: 1.0, sill: false });
    sash(g, 88, 42, 26, 42, { depth: 1.0, bar: 1.8 });
    put(g, "#f4f3ef", 0.02, 0, 0, 128, 9, paint);
    put(g, "#d5d8d4", 0.12, 0, 9, 3.4, 119);
    for (let x = 1; x < 128; x += 4.27) bar(g, x, 70, 1.1, 24);
    bar(g, 0, 68, 128, 2.4);
    put(g, "#ffffff", 0.2, 0, 108, 128, 20, paint);
    put(g, "#2c3f20", 0.13, 0, 93, 128, 26);
    for (let k = 0; k < 260; k++) { // 植え込み
      const x = (k * 47.3) % 128, y = 92 + ((k * 29.7) % 28), shade = ["#3c5429", "#4d6a34", "#5f7c3f", "#334a24"][k % 4];
      put(g, shade, 0.02 + ((k * 13) % 7) * 0.02, x, y, 3.4, 2.6);
    }
    base(g);
  },
  apartmentBack: (g) => {
    wallFace(g);
    door(g, "#7c7468", 14, 38, 32, 82, 0.14);
    put(g, "#c1c4c0", 0, 54, 60, 15, 34);
    put(g, "#8c918f", 0.02, 61, 62, 0.8, 30);
    sash(g, 80, 42, 34, 32, { depth: 0.12, bar: 1.8 });
    for (let x = 82; x < 114; x += 3.6) put(g, "#a9adab", 0, x, 42, 0.9, 32);
    pipe(g, 74);
    base(g);
  },
  shopRed: shop("#6e4a35", (g) => { for (let x = 1; x < 128; x += 5.3) put(g, "#80583f", -0.02, x, 6, 2.8, 25); }), // 木の格子
  shopYellow: shop("#e9e2d0", (g) => { for (let x = 0; x < 128; x += 16) put(g, "#3f7a5c", 0, x, 5, 8, 27); }), // しまの日よけ
  shopWhite: shop("#dcdcd6", (g) => { put(g, "#2f5673", 0, 0, 27, 128, 3); for (const x of [30, 94]) put(g, "#44494b", -0.05, x, 5, 4, 6); }), // 白い板と、照らす明かり
  shutter: (g) => {
    put(g, "#a5a69f", 0.02, 0, 0, 128, 128);
    put(g, "#bdbbb0", 0, 0, 5, 128, 27);
    put(g, "#8d918f", 0.06, 4, 36, 120, 84);
    slats(g, 7, 38, 114, 81, 0.12);
    base(g);
  },
  officeDoor: (g) => {
    wallFace(g);
    put(g, "#83827c", 0.7, 6, 18, 116, 102);
    put(g, "#454b4d", 0.75, 12, 26, 104, 94);
    for (const x of [14, 40, 65, 91]) { put(g, SHOP, 0.8, x, 44, 23.5, 74, glass); put(g, SHOP, 0.8, x, 28, 23.5, 14, glass); }
    put(g, "#d9dcda", 0.72, 61, 74, 1.5, 20);
    put(g, "#d9dcda", 0.72, 66, 74, 1.5, 20);
    put(g, "#fff6e0", 0.68, 44, 20, 40, 3);
    base(g);
  },
  officeHall: (g) => {
    wallFace(g);
    put(g, "#6f7576", 0.22, 4, 22, 120, 84);
    for (const x of [6, 65]) { put(g, SHOP, 0.27, x, 38, 57, 66, glass); put(g, SHOP, 0.27, x, 24, 57, 12, glass); }
    put(g, "#c3c6c4", 0, 2, 105, 124, 3);
    base(g);
  },
  officeBack: (g) => {
    wallFace(g);
    door(g, "#8a8e8b", 16, 38, 30, 82, 0.12);
    slats(g, 68, 28, 44, 28, 0.06);
    cooler(g, 72, 95);
    pipe(g, 58);
    base(g);
  },
  shedShutter: (g) => {
    wallFace(g);
    put(g, "#7f8583", 0.0, 12, 18, 104, 102);
    slats(g, 16, 24, 96, 95, 0.16);
    base(g);
  },
  shedDoor: (g) => {
    wallFace(g);
    door(g, "#7e8784", 20, 54, 22, 66, 0.1);
    put(g, FRAME, 0, 64, 48, 46, 30);
    sash(g, 66, 50, 42, 26, { depth: 0.08, bar: 1.6 });
    base(g);
  },
  shedBack: (g) => { wallFace(g); pipe(g, 6); base(g); },
};

  // app/shops.js • picture(). Keep procedural interiors separate from
  // the supplied brand artwork. Repeat at a physical bay scale.
  const hash = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

  for(const key of ['store','diner','coffee','goods']){
    CELLS[key+'Room']=g=>{
      put(g,'#3c4551',0,0,0,128,128,glass);
      g.save();g.scale(128/680,128/400);
      const ox=0,oy=0;
      const fill=(tint,x,y,w,h)=>{g.fillStyle=tint;g.fillRect(x,y,w,h)};
      const cell=(name,draw)=>{if(key===name)draw(680,400)};
      const pick = (list, i) => list[Math.floor(hash(i) * list.length)];

      const PACKS = ["#d8433a", "#f0c23a", "#3f8f4d", "#ece7d8", "#e58a2c", "#2f6fb0", "#8b4a2f", "#f4f4f0", "#d9668a", "#69b7c9"];
      /** 棚に並ぶ品物。 */
      const shelf = (x, y, w, h, rows, seed, wide = 13) => {
        fill("#dfe3e2", x, y, w, h);
        for (let r = 0; r < rows; r++) {
          const base = y + (h * (r + 1)) / rows - 5, tall = h / rows - 10;
          fill("rgba(40,44,46,.28)", x, base - tall - 5, w, 7);
          for (let i = 0; i * wide < w - wide; i++) { const t = tall * (0.62 + 0.3 * hash(seed + r * 31 + (i >> 1))); fill(pick(PACKS, seed + r * 57 + (i >> 1)), x + i * wide + 1, base - t, wide - 2, t); fill("rgba(255,255,255,.5)", x + i * wide + 3, base - t * 0.72, wide - 6, t * 0.2); fill("rgba(0,0,0,.16)", x + i * wide + wide - 3, base - t, 2, t); }
          fill("#f7f6ef", x, base, w, 5); for (let i = 0; i < w; i += 27) fill("#e4d24a", x + i, base + 1, 14, 3);
        }
      };
      cell("store", (w, h) => { // 店の奥。天井の灯り、奥の冷蔵棚、手前の棚の列
        fill("#eef0ec", 0, 0, w, h); fill("#fbfbf6", 0, 0, w, 74);
        for (let i = 0; i < 4; i++) { g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(ox + 60 + i * 160, oy + 6); g.lineTo(ox + 150 + i * 160, oy + 6); g.lineTo(ox + 170 + i * 128, oy + 60); g.lineTo(ox + 130 + i * 128, oy + 60); g.fill(); }
        fill("#cfd6d6", 0, 74, w, 20); shelf(20, 96, 640, 130, 4, 3, 10);
        for (let i = 0; i < 9; i++) fill("#aeb7b8", 20 + i * 80, 96, 3, 130);
        fill("#d9d5ca", 0, 226, w, h - 226); for (let i = 0; i < 4; i++) { const x = 14 + i * 170; shelf(x, 186, 142, 186, 5, 40 + i * 9, 12); fill("#f2f2ee", x, 180, 142, 8); fill("rgba(0,0,0,.2)", x, 372, 142, 10); }
      });
      cell("diner", (w, h) => { // 飲食店の中。木目の壁、下げた灯り、椅子とテーブル
        fill("#d9b98c", 0, 0, w, h); fill("#6e4a32", 0, 0, w, 46); for (let i = 0; i < 9; i++) fill("rgba(90,55,30,.12)", i * 78, 46, 3, h);
        for (let i = 0; i < 7; i++) { fill("#3a2a20", 48 + i * 96, 0, 2, 74); g.fillStyle = "#fff3cf"; g.beginPath(); g.ellipse(ox + 49 + i * 96, oy + 84, 19, 13, 0, 0, 7); g.fill(); }
        for (let i = 0; i < 5; i++) { fill("#f6efdf", 22 + i * 134, 120, 106, 66); fill(pick(["#b8612c", "#8d3d22", "#c98b34"], i), 32 + i * 134, 128, 60, 48); g.fillStyle = "#f3e2b8"; g.beginPath(); g.ellipse(ox + 62 + i * 134, oy + 152, 20, 14, 0, 0, 7); g.fill(); }
        for (let i = 0; i < 6; i++) { const x = 10 + i * 114; fill("#7c2f26", x, 236, 88, 92); fill("#94402f", x, 232, 88, 9); fill("#5b3a28", x - 6, 300, 100, 12); fill("#3f2b20", x + 38, 312, 10, 60); }
        fill("#8f6b4a", 0, 372, w, 28);
      });

      // A second dining variation for Inada and a deep side display case.
      cell('coffee',(w,h)=>{
        fill('#70462c',0,0,w,h);fill('#372c25',0,0,w,115);
        for(let x=4;x<w;x+=11)fill('#53351e',x,115,2,227);
        for(let i=0;i<4;i++){
          const x=85+i*170;
          fill('#211f1a',x-2,0,4,68+i%2*18);
          const y=74+i%2*18;
          g.fillStyle='#ffedba';g.beginPath();g.ellipse(x,y,25,15,0,0,7);g.fill();
          fill('#231a15',x-44,143,88,65);fill('#bbc1ae',x-39,148,78,55);
          fill('#788673',x-27,154,55,43);fill('#4b3624',x-62,266,124,14);
          fill('#251f18',x-4,280,8,104);fill('#e3d4b6',x-15,248,19,18);
          for(let s of [-1,1])fill('#312824',x+s*58-13,235,26,133);
        }
        fill('#3e2f27',0,368,w,32);
      });
      cell('goods',(w,h)=>{
        fill('#4a4740',0,0,w,h);
        for(let i=0;i<5;i++)shelf(6+i*136,60,124,295,6,71+i,14);
      });
      g.restore();
    }
  }
  return CELLS;
}

// Place the interior behind the existing physical mullions and threshold.
// Equivalent to app/shops.js front() in the local +Z store frame.
function glassBay16(g,F,w,h,depth,key,x=0,y=.65,count=max(1,round(w/4.9))){
  const [a,b]=F.point(x-w/2,depth),[c,d]=F.point(x+w/2,depth);
  g.face([[a,y,b],[c,y,d],[c,y+h,d],[a,y+h,b]],0xffffff,Front16[key],count,1);
}
