// REAL CITY KAWASAKI — local departure boards. Himeyama/nambu-simulator
// app/led.js (f55cace443171e3b6fa390d719c99397c9f08187), adapted by
// permission. See docs/led03.md. No bundled font, glyph sheet or timetable.
(function(root){
'use strict';
const FONT = '"BIZ UDPGothic", "Yu Gothic", "Meiryo", sans-serif';
const COLUMNS = 128, ROWS = 32, HALF = 11, COLON = 4;

// Own 5x7 digit strokes, doubled into 11x16 cells with a dark gutter.
const GLYPHS = Object.create(null);
[
  [14,17,17,17,17,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
  [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30],
  [14,16,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14],
  [14,17,17,15,1,1,14]
].forEach((rows, n) => {
  GLYPHS[n] = Array.from({length:16}, (_,i) => {
    let bits = 0;
    for(let x=0; x<5; x++) if(rows[(i-1)>>1] & (16>>x)) bits |= 3 << (14-2*x);
    return bits;
  });
});
GLYPHS[':'] = Array.from({length:16}, (_,i) => i===4 || i===5 || i===10 || i===11 ? 3<<13 : 0);

// Adaptation of Himeyama's glyph rasterizer, lit-dot compositor and LED face.
const GREEN = "#00ff00", ORANGE = "#ff8800";

/** 字形の無い字は、フォントで小さく描いた絵から作る。 */
function glyph(key) {
  if (GLYPHS[key]) return GLYPHS[key];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const dense = '武蔵溝崎'.includes(key);
  const style = dense ? '400 60px' : '600 58px';
  Object.assign(g, { font: style+' "BIZ UDGothic", "Yu Gothic", "Meiryo", sans-serif', textAlign: "center", textBaseline: "middle", fillStyle: "#fff" });
  g.fillText(key, 32, 33);
  const { data } = g.getImageData(0, 0, 64, 64), rows = [];
  for (let y = 0; y < 16; y++) {
    let bits = 0;
    for (let x = 0; x < 16; x++) {
      let ink = 0;
      for (let k = 0; k < 16; k++) ink += data[((y * 4 + (k >> 2)) * 64 + x * 4 + (k & 3)) * 4 + 3];
      bits = bits * 2 + (ink > 16 * 255 * (dense ? .29 : .37) ? 1 : 0);
    }
    rows.push(bits);
  }
  return (GLYPHS[key] = rows);
}

/** 点灯する LED を [列, 行, 色] で返す。 */
function lit(first, guide) {
  const out = [];
  const write = (text, column, line, color) => {
    for (let i = 0; i < text.length;) {
      const key = text[i], rows = glyph(key);
      const wide = 16, step = key === ":" ? COLON : /[0-9 ]/.test(key) ? HALF : wide;
      rows?.forEach((bits, y) => { for (let x = 0; x < step; x++) if (Math.floor(bits / 2 ** (wide - 1 - x)) % 2) out.push([column + x, line * 16 + y, color]); });
      column += step;
      i += key.length;
    }
    return column;
  };
  if (guide) {
    guide.forEach((line, i) => write(line, (8 - line.length) * 8, i, i ? ORANGE : GREEN));
    return out;
  }
  first.forEach(([kind, time, to], line) => {
    const type = kind,
      place = to.length === 2 ? `${to[0]}　${to[1]}` : to;
    write(place, write(type + time.padStart(5), 0, line, GREEN), line, ORANGE);
  });
  return out;
}

const BOARD = { width: 1.86, height: 0.64 }; // 板の大きさ (m)
const PIXELS = [1320, 454];
/** first は [種別, 時刻, 行き先] を2件まで。label は板の上の緑の札に書く字。 */
function drawBoard(g, label, first, font, guide) {
  g.fillStyle = "#333333"; g.fillRect(0, 0, 880, 303);
  g.fillStyle = "#111111"; g.fillRect(5, 5, 870, 293);
  g.font = `bold 30px ${font}`;
  g.fillStyle = "#2e7d32"; g.fillRect(16, 14, g.measureText(label).width + 28, 46);
  g.fillStyle = "#ffffff"; g.fillText(label, 30, 48);
  g.fillStyle = "#1a1a1a"; g.fillRect(16, 72, 848, 216);
  const pitch = 848 / COLUMNS, dots = (list) => {
    g.beginPath();
    for (const [x, y] of list) { const cx = 16 + (x + 0.5) * pitch, cy = 74 + (y + 0.5) * pitch; g.moveTo(cx + 2.85, cy); g.arc(cx, cy, 2.85, 0, 7); }
    g.fill();
  };
  g.fillStyle = "#3a3a3a"; dots(Array.from({ length: COLUMNS * ROWS }, (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)]));
  const on = lit(first, guide);
  for (const color of [GREEN, ORANGE]) { g.fillStyle = color; dots(on.filter((d) => d[2] === color)); }
}

const STATIONS = {
  'JR登戸': {line:'南武線',track:'1',dest:'立川',way:'立川',back:'2・3'},
  '宿河原': {line:'南武線',track:'1',dest:'立川',way:'登戸・立川',back:'2'},
  '小田急登戸': {line:'小田急線',track:'3・4',dest:'新宿',way:'新宿・千代田線',back:'1・2',lcd:true},
  '向ヶ丘遊園': {line:'小田急線',track:'3・4',dest:'新宿',way:'新宿・千代田線',back:'1・2',lcd:true}
};
const START = {morning:8*3600, day:12*3600, evening:17*3600+1800, night:20*3600};
function clock(sec){
  const minutes = Math.floor(sec / 60) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map(n=>String(n).padStart(2,'0')).join(':');
}

// Continuous analogue of railway.js runTrain. Full braking at a stop, free
// acceleration on the last section. No simulation steps and no writes to rail.
function travel(distance, v, limit, braking){
  const a=.94, b=1.12;
  if(distance<=0) return 0;
  const peak = braking ? Math.min(limit, Math.sqrt((2*distance+v*v/a)/(1/a+1/b)))
                       : Math.min(limit, Math.sqrt(2*a*distance+v*v));
  const rise = Math.max(0, (peak-v)/a);
  const fall = braking ? peak/b : 0;
  const cruise = Math.max(0, distance-(v+peak)*rise/2-peak*fall/2);
  return rise + cruise/peak + fall;
}
function forecast(train, station, now){
  if(!train) return {state:'案内'};
  const {stops, spec, wait} = train;
  const target = stops.findIndex(s=>s.name===station);
  if(target<0) return {state:'案内'};
  const dwelling = train.station===station && wait>0;
  // The direct build reads both departures from the same Journey as the train.
  // The independent 0.3 preview still exposes just distance and speed.
  const out = train.journey ? train.journey.departures(target) : dwelling ? [wait] : [];
  let d=train.d, v=train.v, index=train.next, seconds=wait;
  for(let pass=0; pass<3 && out.length<2; pass++){
    for(; index<stops.length; index++){
      const stop = stops[index];
      seconds += travel(stop.d-d,v,spec.speed,true) + spec.dwell;
      d=stop.d; v=0;
      if(index===target) out.push(seconds);
      if(out.length===2) break;
    }
    if(out.length===2) break;
    seconds += travel(train.path.distance+train.len+12-d,v,spec.speed,false);
    d=-12-spec.interval*spec.speed; v=spec.speed; index=0;
  }
  const departing = train.next===target+1 && train.d-stops[target].d<4;
  const state = dwelling ? (wait<=3?'発車間近':'停車中') :
    departing?'発車':out[0]-spec.dwell<=15?'接近':'次発';
  return {state, departure:clock(now+out[0]), next:clock(now+out[1]),
    etaSeconds:out[0], nextSeconds:out[1], cars:spec.cars};
}

// Odakyu-style paired LCD rows. Use the in-world car count and destination.
function lcd(g, label, s, reverse){
  g.fillStyle='#071829'; g.fillRect(0,0,880,303);
  g.fillStyle='#096fb0'; g.fillRect(6,6,868,58);
  g.fillStyle='#f7fcff'; g.font='bold 32px '+FONT; g.fillText(label,22,46,525);
  if(reverse || !s.departure){
    g.textAlign='center'; g.font='bold 58px '+FONT;
    g.fillText(reverse?'相模大野・小田原':'代々木上原・新宿',440,157);
    g.fillStyle='#9edcfa'; g.font='bold 42px '+FONT;
    g.fillText(reverse?'片瀬江ノ島方面':'千代田線直通方面',440,239);
    return;
  }
  [s.departure,s.next].forEach((when,i)=>{
    const y=72+112*i;
    g.fillStyle=i?'#102b46':'#183857'; g.fillRect(8,y,864,107);
    g.fillStyle='#b9ddfb'; g.font='bold 29px '+FONT; g.fillText(i?'次発':'先発',23,y+63);
    g.fillStyle='#fff'; g.font='bold 69px Arial,sans-serif'; g.fillText(when,100,y+77,179);
    g.fillStyle='#196fc5'; g.fillRect(303,y+18,187,71);
    g.fillStyle='#fff'; g.font='bold 38px '+FONT; g.fillText('各駅停車',319,y+67,156);
    g.font='bold 58px '+FONT; g.fillText(s.destination,536,y+61);
    g.fillStyle='#b9ddfb'; g.font='23px Arial,sans-serif'; g.fillText('Shinjuku',545,y+92);
    g.fillStyle='#fce3a0'; g.font='bold 40px '+FONT; g.fillText(s.cars+'両',727,y+70);
  });
}

function paint(g, info, s, reverse, time){
  g.save();
  const track=reverse?info.back:info.track;
  const way=reverse?(info.lcd?'小田原・片瀬江ノ島':'川崎'):info.way;
  const label=track+'番線　'+info.line+'　'+way+'方面';
  if(root.NambuRail){
    const service=reverse||!s.departure?[]:[s.departure,s.next].map(t=>['各停',t,s.destination]);
    root.NambuRail.drawBoard(g,label,service,FONT);
  }else if(info.lcd){g.scale(1.5,1.5);lcd(g,label,s,reverse)}
  else {
    g.scale(1.5,1.5);
    const guide=reverse?['武蔵溝ノ口','武蔵小杉・川崎']:!s.departure?['府中本町','立川方面']:null;
    const first=guide?[]:[s.departure,s.next].map(t=>['各停',t,s.destination]);
    drawBoard(g,label,first,FONT,guide);
  }
  g.textAlign='right';
  g.font='bold 30px '+FONT;
  g.fillStyle=info.lcd?'#fff6b8':'#ffcb5f';
  g.fillText(reverse?'方面案内':s.state,701,47,132);
  g.font='bold 36px Arial,sans-serif';
  g.fillStyle='#f1f5f7'; g.fillText(time,849,49);
  g.restore();
}

function Led03(T, rail){
  const screens=new Map(), units=[], owned=new Set();
  const own=o=>{owned.add(o);return o;};
  const frame=own(new T.MeshStandardMaterial({color:0x252d34,roughness:.53,metalness:.39}));
  const metal=own(new T.MeshStandardMaterial({color:0x717a7e,roughness:.42,metalness:.53}));
  const box=own(new T.BoxGeometry(1,1,1));
  const face=own(new T.PlaneGeometry(BOARD.width,BOARD.height));
  let phase='day',now=START.day,visible=true,redraws=0;

  function service(station){
    const info=STATIONS[station];
    const train=rail?.trains?.find(t=>t.stops.some(s=>s.name===station));
    return {track:info.track,destination:info.dest,...forecast(train,station,now)};
  }
  function refresh(screen){
    const s=service(screen.station), time=clock(now);
    const key=screen.reverse?time:[time,s.state,s.departure,s.next,s.cars].join('/');
    if(screen.key===key || !screen.g) return;
    paint(screen.g,STATIONS[screen.station],s,screen.reverse,time);
    screen.mat.map.needsUpdate=true;
    screen.key=key; redraws++;
  }
  function create({station,hang=.35,double=false,reverse=false}){
    if(!Object.hasOwn(STATIONS,station)) throw new RangeError('Unsupported station '+station);
    const key=station+(reverse?'/guide':'/train');
    if(!screens.has(key)){
      const canvas=typeof document==='undefined'?null:document.createElement('canvas');
      const mat=own(new T.MeshBasicMaterial({toneMapped:false}));
      if(canvas){
        [canvas.width,canvas.height]=PIXELS;
        mat.map=own(new T.CanvasTexture(canvas));
        mat.map.colorSpace=T.SRGBColorSpace; mat.map.anisotropy=4;
      }
      screens.set(key,{station,reverse,mat,g:canvas?.getContext('2d')});
    }
    const screen=screens.get(key);
    refresh(screen);
    const group=new T.Group();
    group.name='LED '+key;
    group.visible=visible;
    function piece(material,x,y,w,h,d){
      const m=new T.Mesh(box,material);
      m.position.set(x,y,0); m.scale.set(w,h,d); group.add(m);
    }
    piece(frame,0,0,1.90,.68,.156);
    for(const dir of double?[1,-1]:[1]){
      const m=new T.Mesh(face,screen.mat);
      m.rotation.y=dir===1?0:Math.PI;
      m.position.z=dir*.08; group.add(m);
    }
    if(hang>0) for(const x of [-.7,.7]) piece(metal,x,.34+hang/2,.037,hang,.043);
    units.push({group,screen});
    return group;
  }
  const at=new T.Vector3();
  function update(dt, options={}){
    const next=options.phase??(options.night===undefined?phase:options.night?'night':'day');
    if(next!==phase && Object.hasOwn(START,next)){phase=next;now=START[next];}
    if(Number.isFinite(dt) && dt>0) now=(now+dt)%86400;
    visible=options.enabled!==false;
    const camera=options.camera?.position;
    for(const screen of screens.values()) screen.active=false;
    for(const {group,screen} of units){
      group.visible=visible && (!camera || group.getWorldPosition(at).distanceToSquared(camera)<210*210);
      if(group.visible) screen.active=true;
    }
    for(const screen of screens.values()) if(screen.active) refresh(screen);
  }
  function stats(){
    return {clock:clock(now),phase,boards:units.length,screens:screens.size,redraws,
      visible:units.filter(x=>x.group.visible).length,
      stations:Object.fromEntries(Object.keys(STATIONS).map(n=>[n,service(n)]))};
  }
  function dispose(){
    for(const {group} of units) group.removeFromParent();
    for(const x of owned) x.dispose();
    units.length=0; owned.clear(); screens.clear();
  }
  return {create,update,stats,dispose,service,clock:()=>clock(now)};
}
root.Led03=Led03;
if(typeof module!=='undefined') module.exports=Led03;
})(globalThis);
