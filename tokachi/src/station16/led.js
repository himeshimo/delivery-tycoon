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
const coming = id => trips.filter(t => t.minutes > minute &&
  (paired(id) ? east(id) === east(t.track) : id === t.track))
  .sort((a, b) => a.minutes - b.minutes).slice(0, 2);

function drawVision(g, id, first) {
  const key = east(id), accent = key ? "#206ca2" : "#078159";
  const white = "#f3fafc", amber = "#ffca55", ink = "#09131d";
  function box(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function label(text, x, y, px, w, color = white, align = "center") {
    g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle";
    g.font = "700 " + px + "px " + GOTHIC;
    g.fillText(text, x, y, w);
  }
  box(0, 0, 1280, 492, ink);
  box(0, 0, 1280, 95, accent);
  label(english ? "Departures" : "列車発車案内", 27, 49, 54, 348, white, "left");
  label(english ? (key ? "Ikeda / Kushiro" : "Shintoku / Sapporo") :
    (key ? "池田・釧路方面" : "新得・札幌方面"), 408, 53, 40, 420, white, "left");
  box(876, 16, 168, 64, "#122637");
  label(english ? "DEMO" : "表示例", 960, 49, 37, 138, amber);
  label(time(Math.floor(minute)), 1163, 50, 60, 191);
  const headings = english ? ["TIME", "SERVICE", "DESTINATION", "TRACK"] : ["発車時刻", "列車名", "行き先", "のりば"];
  headings.forEach((t, i) => label(t, [135,478,879,1178][i], 128, 36, [219,340,345,155][i], "#bdd1df"));
  first.forEach((trip, i) => {
    const y = 159 + 167 * i;
    box(0, y, 1280, 164, i ? "#111e2b" : "#192d3c");
    box(0, y, 10, 164, i ? "#627c93" : amber);
    label(trip.time, 135, y + 84, 83, 218, amber);
    box(271, y + 26, 408, 111, trip.express ? "#b7303d" : "#207451");
    const service = trip.express ? english ? "Ltd. Exp. " + trip.name : "特急 " + trip.train :
      english ? "Local" : "普　通";
    label(service, 475, y + 84, trip.express ? 63 : 67, 368);
    label(english ? trip.en : trip.to[0] + " " + trip.to[1], 878, y + 84, english ? 68 : 96, 350);
    box(1092, y + 17, 164, 130, white);
    label(String(trip.track), 1174, y + 86, 107, 132, ink);
  });
}
function paint(g, id, list) {
  g.save();
  if (vision(id)) drawVision(g, id, list);
  else {
    const platform = paired(id) ? (east(id) ? "1・2" : "3・4") : String(id);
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
    const map = picture(...(vision(id) ? [1280,492] : PIXELS), g => paint(g, id, list), false);
    const material = glowing(map, vision(id) ? 1.45 : 1.6);
    Object.assign(material.userData, { id, list, english, demo: true });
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
  if (!changed && !tick) return false;
  let redraw = false;
  for (const [id, material] of panels) {
    const list = coming(id);
    if (!changed && !vision(id) && list[0] === material.userData.list[0]) continue;
    paint(material.map.image.getContext("2d"), id, list);
    Object.assign(material.userData, { list, english });
    material.map.needsUpdate = true;
    redraw = true;
  }
  return redraw;
}
return { create, update, minutes: () => minute };
})();
