// Himeyama/nambu-simulator f55cace app/led.js, app/stations.js.
// Adapted under creator permission. See station/LED16.md.
const Led16 = (() => {
// 駅の発車標。128×32 個の LED で2段を表示する。
// 見た目・文字の並べ方・ドットの字形は https://github.com/Himeyama/nambu による。
const COLUMNS = 128, ROWS = 32, HALF = 11, COLON = 4; // 数字とコロンは、左の 11 列・4 列だけを使う
// 1字は16行。各行の整数のビットが、左から順の点灯を表す
const GLYPHS = {
  "0": [0, 7680, 13056, 24960, 24960, 24960, 24960, 24960, 24960, 24960, 24960, 24960, 24960, 13056, 7680, 0],
  "1": [0, 1024, 3072, 7168, 11264, 3072, 3072, 3072, 3072, 3072, 3072, 3072, 3072, 3072, 16128, 0],
  "2": [0, 7936, 12672, 24768, 24768, 24768, 192, 384, 1536, 6144, 12288, 12288, 24576, 24768, 32704, 0],
  "3": [0, 7936, 12672, 24768, 24768, 192, 384, 3584, 384, 192, 192, 24768, 24768, 12672, 7936, 0],
  "4": [0, 768, 1792, 1792, 2816, 2816, 4864, 4864, 8960, 8960, 17152, 32704, 768, 768, 768, 0],
  "5": [0, 32640, 24576, 24576, 24576, 24576, 28416, 29056, 24768, 192, 192, 24768, 24768, 12672, 7936, 0],
  "6": [0, 7936, 12672, 24768, 24768, 24576, 28416, 29056, 24768, 24768, 24768, 24768, 24768, 12672, 7936, 0],
  "7": [0, 32704, 24768, 24768, 384, 768, 768, 1536, 1536, 3072, 3072, 3072, 3072, 3072, 3072, 0],
  "8": [0, 7936, 12672, 24768, 24768, 24768, 12672, 3584, 12672, 24768, 24768, 24768, 24768, 12672, 7936, 0],
  "9": [0, 7936, 12672, 24768, 24768, 24768, 24768, 24768, 12736, 7872, 192, 192, 24768, 12672, 7936, 0],
  ":": [0, 0, 0, 0, 24576, 24576, 0, 0, 0, 0, 24576, 24576, 0, 0, 0, 0],
};
const GREEN = "#00ff00", ORANGE = "#ff8800";

/** 字形の無い字は、フォントで小さく描いた絵から作る。 */
function glyph(key) {
  if (GLYPHS[key]) return GLYPHS[key];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  Object.assign(g, { font: '60px "BIZ UDGothic", "Yu Gothic", sans-serif', textAlign: "center", textBaseline: "middle", fillStyle: "#fff" });
  if (/[A-Z]/.test(key)) {
    g.font = 'bold 57px Arial, sans-serif';
    g.scale(27 / g.measureText(key).width, 1);
    g.fillText(key, g.measureText(key).width * .57, 33);
  } else g.fillText(key, 32, 33);
  const { data } = g.getImageData(0, 0, 64, 64), rows = [];
  for (let y = 0; y < 16; y++) {
    let bits = 0;
    for (let x = 0; x < 16; x++) {
      let ink = 0;
      for (let k = 0; k < 16; k++) ink += data[((y * 4 + (k >> 2)) * 64 + x * 4 + (k & 3)) * 4 + 3];
      bits = bits * 2 + (ink > 16 * 255 * 0.42 ? 1 : 0);
    }
    rows.push(bits);
  }
  return (GLYPHS[key] = rows);
}

/** 点灯する LED を [列, 行, 色] で返す。 */
function lit(first, english, paired) {
  const out = [];
  const write = (text, column, line, color) => {
    for (let i = 0; i < text.length;) {
      const key = text[i], rows = glyph(key);
      const wide = 16, step = key === ":" ? COLON : /[0-9 ]/.test(key) ? HALF : /[A-Z]/.test(key) ? 8 : wide;
      rows?.forEach((bits, y) => { for (let x = 0; x < step; x++) if (Math.floor(bits / 2 ** (wide - 1 - x)) % 2) out.push([column + x, line * 16 + y, color]); });
      column += step;
      i += key.length;
    }
    return column;
  };
  first.forEach((trip, line) => {
    const { express, time, to, en, track } = trip;
    if (english) {
      write(String(track), 0, line, ORANGE);
      write(time, 14, line, GREEN);
      write(en, 64, line, ORANGE);
    } else {
      if (paired) write(String(track), 0, line, ORANGE);
      const place = paired ? to : to[0] + "　" + to[1];
      const end = write((express ? "特急" : "普通") + time, paired ? 13 : 0, line, GREEN);
      write(place, paired ? end + 2 : end, line, ORANGE);
    }
  });
  return out;
}

const BOARD = { width: 1.86, height: 0.64 }; // 板の大きさ (m)
const PIXELS = [1320, 454];
/** first は発車順に2件まで。label は板の上の緑の札に書く字。 */
function drawBoard(g, label, first, font, english, paired) {
  g.scale(1.5, 1.5);
  g.fillStyle = "#333333"; g.fillRect(0, 0, 880, 303);
  g.fillStyle = "#111111"; g.fillRect(5, 5, 870, 293);
  g.font = `bold 30px ${font}`;
  g.fillStyle = "#2e7d32"; g.beginPath(); g.roundRect(16, 14, Math.min(686, g.measureText(label).width) + 28, 46, 5); g.fill();
  g.fillStyle = "#ffffff"; g.fillText(label, 30, 48, 686);
  g.fillStyle = "#ffc370"; g.fillText(english ? "DEMO" : "表示例", 735, 48, 123);
  g.fillStyle = "#1a1a1a"; g.fillRect(16, 72, 848, 216);
  const pitch = 848 / COLUMNS, dots = (list) => {
    g.beginPath();
    for (const [x, y] of list) { const cx = 16 + (x + 0.5) * pitch, cy = 74 + (y + 0.5) * pitch; g.moveTo(cx + 2.85, cy); g.arc(cx, cy, 2.85, 0, 7); }
    g.fill();
  };
  if (!bed) {
    bed = document.createElement('canvas');
    [bed.width, bed.height] = PIXELS;
    const face = g;
    g = bed.getContext('2d');
    g.scale(1.5, 1.5);
    g.fillStyle = "#3a3a3a"; dots(Array.from({ length: COLUMNS * ROWS }, (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)]));
    g = face;
  }
  g.drawImage(bed, 0, 0, 880, PIXELS[1] / 1.5);
  const on = lit(first, english, paired);
  for (const color of [GREEN, ORANGE]) { g.fillStyle = color; dots(on.filter((d) => d[2] === color)); }
}

function picture(width, height, draw, repeat = true) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}
const GOTHIC = '"BIZ UDPGothic", "Yu Gothic", sans-serif';

// 中から光る板。日陰でも読めるように、光の影響を受けない材質にする
const glowing = (map, power = 0.75) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(0.35 + power * 0.65) });

// The sample timetable belongs to the scene. It never queries a live service.
const panels = new Map(), epoch = 611;
let bed, minute = epoch, english = false;
const time = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
const lines = {
  1: ["釧路", "KUSHIRO", "おおぞら", "OZORA", [3, 86, 169]],
  2: ["池田", "IKEDA", "", "", [19, 62, 108]],
  3: ["新得", "SHINTOKU", "", "", [8, 55, 115, 171]],
  4: ["札幌", "SAPPORO", "とかち", "TOKACHI", [23, 95, 165]]
};
const trips = Object.entries(lines).flatMap(([number, [to, en, train, name, offsets]]) =>
  offsets.map(offset => ({ track: +number, to, en, train, name, express: !!train,
    minutes: epoch + offset, time: time(epoch + offset) })));
const east = id => id === "east" || id === 12 || id < 3;
const vision = id => id === "east" || id === "west";
const paired = id => vision(id) || id === 12 || id === 34;
// A real trial movement takes precedence over the illustrative timetable.
let service='',currentTrain=null;
const coming = id => {
 const rows=trips.filter(t => t.minutes > minute &&
  (paired(id) ? east(id) === east(t.track) : id === t.track))
  .sort((a, b) => a.minutes - b.minutes).slice(0, 2);
 if(currentTrain&&(paired(id)?east(id)===east(currentTrain.track):id===currentTrain.track))
   return [currentTrain,rows[0]];
 return rows
};

// Each half of the twin departure display suspended over the public passage.
// The fixed enamel header, status windows and three LED strips share one atlas.
const HALL_PIXELS = [1440, 400];
const boarding = list => list[0].minutes - minute <= 5;
let cell;
function drawVision(g, id, first) {
  const orange = "#ffac46", green = "#50ff92", gold = "#ffe688";
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function label(text, x, y, px, w, color, lit = true) {
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold " + px + "px Arial, " + GOTHIC;
    g.fillStyle = color;
    if (lit) {
      g.shadowColor = color; g.shadowBlur = 12;
      g.fillText(text, x, y, w);
      g.shadowBlur = 0;
    }
    g.fillText(text, x, y, w);
  }
  const plate = g.createLinearGradient(0, 0, 0, 91);
  plate.addColorStop(0, "#a8aaab"); plate.addColorStop(.18, "#d3d4d3");
  plate.addColorStop(.88, "#c7caca"); plate.addColorStop(1, "#96999b");
  box(0, 0, 1440, 400, "#27292e");
  box(0, 0, 1440, 91, plate);
  label("発　車　時　刻　案　内", 615, 48, 61, 678, "#192027", false);
  label("Departure", 1092, 54, 41, 219, "#35393b", false);
  label(english ? "Track" : "のりば", 1374, 51, 35, 113, "#202529", false);
  label(english ? "DEMO" : "表示例", 94, 49, 38, 151, "#484e52", false);
  for (let r = 0; r < 3; r++) {
    const y = 98 + r * 102;
    box(0, y - 2, 1440, 96, "#08090b");
    box(0, y + 2, 175, 88, "#251419");
    box(189, y + 2, 1251, 88, "#14171b");
    box(0, y + 94, 1440, 2, "#404147");
  }
  first.forEach((trip, i) => {
    const y = 145 + i * 102;
    if (i === 0 && boarding(first))
      label(english ? "Boarding" : "改札中", 88, y, english ? 44 : 55, 160, orange);
    if(trip.live){
      label(english?(trip.express?'Test Express':'Local trial'):(trip.express?'試験特急':'各停試験'),458,y,73,499,orange);
    }else if (trip.express) {
      const number = (trip.track === 1 ? 3 : 6) + 2 * lines[trip.track][4].indexOf(trip.minutes - epoch);
      box(194, y - 39, 559, 78, "#651a0c");
      box(197, y - 36, 553, 72, "#46140b");
      label(english ? "Reserved" : "全車指定席", 308, y, 61, 209, gold);
      label(english ? trip.name + " " + number : "特急" + trip.train + " " + number + "号", 584, y, 70, 320, orange);
    } else label(english ? "Local" : "普 通", 316, y, 78, 232, green);
    label(trip.time, 906, y, 90, 274, green);
    label(english ? trip.en : trip.to, 1191, y, 78, 264, green);
    label(String(trip.track), 1391, y, 88, 77, gold);
  });
  const note = first[0]?.live ? (english?['TEST','Time left','to departure']:['試験運行','発車まで','の残り時間']) : east(id) ?
    (english ? ["Please", "mind the gap", "when boarding"] : ["ご乗車の際は", "足もと", "にご注意ください"]) :
    (english ? ["All seats", "reserved", "on express trains"] : ["特急列車は", "全車指定席", "です"]);
  const widths = east(id) ? (english ? [260, 460, 513] : [428, 235, 570]) :
    (english ? [306, 341, 586] : [435, 467, 214]);
  let x = 198;
  note.forEach((s, i) => {
    if (i === 1) box(x, 310, widths[i], 78, "#66170b");
    label(s, x + widths[i] / 2, 349, 74, widths[i] - 16, [gold, orange, green][i]);
    x += widths[i];
  });
  // A fine mask retains the LED texture close up; mipmaps preserve strokes at a distance.
  if (!cell) {
    cell = document.createElement("canvas"); cell.width = cell.height = 5;
    const c = cell.getContext("2d");
    c.fillStyle = "rgba(0,0,0,.38)"; c.fillRect(0, 0, 5, 5);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#fff"; c.beginPath(); c.arc(2.5, 2.5, 2.31, 0, 7); c.fill();
  }
  box(0, 96, 1440, 304, g.createPattern(cell, "repeat"));
}
// One imminent departure per track flanking a shared clock, using the
// Nambu dot font and the same service selection as the two-row inside boards.
const SINGLE_PIXELS=[1320,303];
function drawPlatform(g,id,list){
  g.scale(1.5,1.5);
  g.fillStyle='#101416';g.fillRect(0,0,880,202);
  g.fillStyle='#e9e9e3';g.fillRect(9,8,862,61);
  g.fillStyle='#15212a';g.font='bold 40px '+GOTHIC;
  const name=east(id)?(english?'Ikeda / Kushiro':'池田・釧路方面'):(english?'Shintoku / Sapporo':'新得・札幌方面');
  g.fillText((english?'Track '+id:id+'番線')+'　'+name,28,54,650);
  g.font='bold 28px '+GOTHIC;g.fillText(english?'DEMO':'表示例',741,48,112);
  const points=lit(list.slice(0,1),english,true);
  for(const color of [GREEN,ORANGE]){
    g.fillStyle=color;g.beginPath();
    for(const [x,y,c] of points)if(c===color){
      const cx=16+(x+.5)*6.625,cy=82+(y+.5)*6.625;
      g.moveTo(cx+2.84,cy);g.arc(cx,cy,2.84,0,7)
    }
    g.fill()
  }
}
function paint(g, id, list) {
  g.save();
  if (vision(id)) drawVision(g, id, list);
  else if (!paired(id)) drawPlatform(g,id,list);
  else {
    const platform = east(id) ? "1・2" : "3・4";
    const label = english ? "Track " + platform + "    " + (east(id) ? "Ikeda / Kushiro" : "Shintoku / Sapporo") :
       platform + "番線　根室本線　" + (east(id) ? "池田・釧路方面" : "新得・札幌方面");
    drawBoard(g, label, list, GOTHIC, english, paired(id));
  }
  g.restore();
}
function create(id, width = BOARD.width, height = BOARD.height) {
  if (![1,2,3,4,12,34,"east","west"].includes(id)) throw Error("Unknown platform " + id);
  if (!panels.has(id)) {
    const list = coming(id);
    const map = picture(...(vision(id) ? HALL_PIXELS : paired(id) ? PIXELS : SINGLE_PIXELS), g => paint(g, id, list), false);
    const material = glowing(map, vision(id) ? 1.45 : 1.6);
    Object.assign(material.userData, { id, list, english, boarding: vision(id) && boarding(list), demo: true });
    panels.set(id, material);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), panels.get(id));
  mesh.name = "K31 " + (vision(id) ? "vision " : "LED ") + id;
  return mesh;
}
function update(seconds) {
  const next = epoch + (seconds % 600) / 10;
  const en = seconds % 8 >= 5;
  const changed = en !== english, tick = Math.floor(minute) !== Math.floor(next);
  minute = next;
  english = en;
  const train=Rail20.departure();
  const change=service!==train?.key;
  if(!change&&!changed&&!tick)return false;
  service=train?.key;
  currentTrain=train?{...train,live:true,minutes:minute+.1,time:train.remaining}:null;
  let redraw = false;
  for (const [id, material] of panels) {
    const list = coming(id);
    const open = vision(id) && boarding(list);
    if (!change && !changed && open === material.userData.boarding && list[0] === material.userData.list[0]) continue;
    paint(material.map.image.getContext("2d"), id, list);
    Object.assign(material.userData, { list, english, boarding: open });
    material.map.needsUpdate = true;
    redraw = true;
  }
  return redraw;
}
return { create, update, minutes: () => minute };
})();
