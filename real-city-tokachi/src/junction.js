// Adapted with creator permission from Himeyama/nambu-simulator,
// app/lamps.js f55cace443171e3b6fa390d719c99397c9f08187.
// Reassembled for vertical mounting and per-tile instances in Tokachi.
const junction13=(()=>{
const WALK = { y: 3.05, z: -0.3, size: [0.34, 0.67], pane: 0.25, gap: 0.163 }; // 歩行者用。gap は、中心から窓の中心まで
const METAL = "#b4b9b8", DARK = "#17191a", ZINC = "#a5abab";

const paint = (geometry, value) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new THREE.Color(value);
  g.deleteAttribute("uv");
  g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
};
const box = (w, h, d, x, y, z, tint) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), tint);
/** a から b への丸い棒。 */
const tube = (a, b, r, tint, sides = 10, r2 = r) => {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), way = q.clone().sub(p).normalize();
  return paint(new THREE.CylinderGeometry(r2, r, l, sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way)).translate(...p.add(q).multiplyScalar(0.5).toArray()), tint);
};
const outline = (w, h, r) => {
  const s = new THREE.Shape(), [x, y] = [w / 2, h / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};
/** 角の丸い箱。z は、奥行き d の中心。 */
const slab = (w, h, d, r, bevel, x, y, z, tint, fine, holes = []) => {
  const shape = outline(w - bevel * 2, h - bevel * 2, r);
  shape.holes = holes;
  return paint(new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: fine ? 3 : 1, curveSegments: fine ? 6 : 2 }).translate(x, y, z - d / 2 + bevel), tint);
};
/** レンズの周りの、短い庇。上が長く、横へ回るほど短い。 */
const hood = (r, long, x, y, z, fine) => {
  const n = fine ? 22 : 8, position = [], at = (i) => { const t = (i / n - 0.5) * 2 * 2.35, k = Math.min(1, Math.max(0, (Math.abs(t) - 1.05) / 1.1)); return [t, 0.035 + (long - 0.035) * (1 - k * k * (3 - 2 * k))]; };
  for (let i = 0; i < n; i++) {
    const [[a, p], [b, q]] = [at(i), at(i + 1)], v = (t, l, s) => [x + Math.sin(t) * (r + s), y + Math.cos(t) * (r + s), z - l];
    for (const s of [0, 0.004]) position.push(...v(a, 0, s), ...v(b, 0, s), ...v(b, q, s), ...v(a, 0, s), ...v(b, q, s), ...v(a, p, s));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return paint(g, "#2b2f31");
};
const ring = (r0, r1, x, y, z, tint, fine) => paint(new THREE.RingGeometry(r0, r1, fine ? 28 : 12).rotateY(Math.PI).translate(x, y, z), tint);

/** 歩行者用。二つの窓が奥まり、上の縁が短い庇になる。 */
function walkHead(fine) {
  const { y, z, size: [w, h], pane, gap } = WALK, parts = [], tint = "#9aa3a6", face = z - 0.055;
  const holes = fine ? [gap, -gap].map((c) => { const p = new THREE.Path(), r = 0.025, a = pane / 2 + 0.008; p.moveTo(-a + r, c - a).lineTo(-a, c - a + r).lineTo(-a, c + a - r).lineTo(-a + r, c + a).lineTo(a - r, c + a).lineTo(a, c + a - r).lineTo(a, c - a + r).lineTo(a - r, c - a).closePath(); return p; }) : [];
  if (!fine) return [box(w, h, 0.11, 0, y, z, tint), ...[gap, -gap].map((c) => box(pane, pane, 0.01, 0, y + c, face - 0.004, DARK))];
  parts.push(slab(w, h, 0.05, 0.03, 0.008, 0, y, z - 0.03, tint, fine, holes), slab(w - 0.01, h - 0.01, 0.06, 0.04, 0.02, 0, y, z + 0.025, tint, fine));
  for (const c of [gap, -gap]) {
    const top = y + c + pane / 2 + 0.012;
    parts.push(box(pane + 0.05, 0.008, 0.065, 0, top, face - 0.03, tint)); // 庇
    for (const s of [1, -1]) {
      const g = new THREE.BufferGeometry(), x = s * (pane / 2 + 0.021);
      g.setAttribute("position", new THREE.Float32BufferAttribute([x, top, face, x, top, face - 0.062, x, top - 0.17, face], 3));
      g.computeVertexNormals();
      parts.push(paint(g, tint));
    }
  }
  for (const s of [1, -1]) for (const c of [0.13, -0.17]) parts.push(box(0.03, 0.035, 0.05, s * (w / 2 + 0.01), y + c, z - 0.005, ZINC));
  for (const s of [1, -1]) { // 上下の軸と、柱へつなぐ腕
    const end = y + s * (h / 2);
    parts.push(tube([0, end - s * 0.01, z], [0, end + s * 0.05, z], 0.035, ZINC, 12), tube([0, end + s * 0.05, z - 0.02], [0, end + s * 0.05, 0], 0.024, ZINC, 8), tube([0, end + s * 0.05 - 0.035, 0], [0, end + s * 0.05 + 0.035, 0], 0.098, ZINC, 14));
  }
  return parts;
}

/** LED の粒が並ぶ丸いレンズ。光らせる色は、描くときに掛ける。 */
function lensMap() {
  const S = 256, canvas = Object.assign(document.createElement("canvas"), { width: S, height: S }), g = canvas.getContext("2d");
  g.fillStyle = "#565656";
  g.fillRect(0, 0, S, S);
  const glow = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  glow.addColorStop(0, "rgba(255,255,255,.22)");
  glow.addColorStop(1, "rgba(0,0,0,.25)");
  g.fillStyle = glow;
  g.fillRect(0, 0, S, S);
  g.fillStyle = "#fff";
  for (let k = 0; k < 8; k++) for (let i = 0; i < Math.max(1, k * 6); i++) { const a = (i / Math.max(1, k * 6)) * Math.PI * 2 + k * 0.3; g.beginPath(); g.arc(S / 2 + Math.cos(a) * k * 16.4, S / 2 + Math.sin(a) * k * 16.4, 4.7, 0, Math.PI * 2); g.fill(); }
  return canvas;
}
/** 歩行者用の、立つ人（walking = false）と歩く人の絵。形を LED の粒で埋める。 */
function manMap(walking) {
  const S = 256, make = () => Object.assign(document.createElement("canvas"), { width: S, height: S }).getContext("2d"), form = make(), g = make(), u = S / 100;
  const limb = (wide, ...points) => { form.lineWidth = wide * u; form.beginPath(); points.forEach(([x, y], i) => (i ? form.lineTo(x * u, y * u) : form.moveTo(x * u, y * u))); form.stroke(); };
  Object.assign(form, { strokeStyle: "#fff", fillStyle: "#fff", lineCap: "round", lineJoin: "round" });
  const disc = (x, y, r) => { form.beginPath(); form.arc(x * u, y * u, r * u, 0, Math.PI * 2); form.fill(); };
  if (walking) { // 左へ歩く
    disc(47, 15, 8);
    limb(5, [38, 12], [56, 11]); // 帽子のつば
    limb(21, [53, 36], [54, 53]);
    limb(8, [47, 32], [37, 46], [22, 50]);
    limb(8, [62, 32], [70, 45], [69, 56]);
    limb(10, [50, 58], [45, 74], [36, 91]);
    limb(10, [58, 58], [64, 74], [74, 90]);
  } else {
    disc(50, 14, 8);
    limb(5, [40, 11], [60, 11]);
    limb(24, [50, 38], [50, 51]);
    limb(8, [35, 31], [31, 46], [30, 58]);
    limb(8, [65, 31], [69, 46], [70, 58]);
    limb(11, [43.5, 58], [43, 91]);
    limb(11, [56.5, 58], [57, 91]);
  }
  const { data } = form.getImageData(0, 0, S, S);
  g.fillStyle = "#0a0a0a";
  g.fillRect(0, 0, S, S);
  g.globalAlpha = 0.45;
  g.drawImage(form.canvas, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = "#fff";
  for (let r = 0, y = 6; y < S; y += 8.4, r++) for (let x = 5 + (r % 2) * 4.8; x < S; x += 9.6) if (data[(Math.round(y) * S + Math.round(x)) * 4 + 3] > 128) { g.beginPath(); g.arc(x, y, 3.1, 0, Math.PI * 2); g.fill(); }
  return g.canvas;
}


// In local space x points to the sidewalk, -z toward the approaching car.
const steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.13,side:THREE.DoubleSide});
const models=new Map();
function signal(){
 const X=-2.8,Y=5.38;
 const parts=[tube([0,-.18,0],[0,6.5,0],.095,METAL,10,.075),
  tube([0,6.36,0],[X,6.36,0],.054,METAL),
  tube([0,6.36,0],[X+.94,6.36,0],.065,ZINC),
  tube([X,6.36,0],[X,4.76,0],.044,ZINC),
  tube([0,5.6,0],[-1.25,6.36,0],.023,ZINC),
  box(.2,.32,.13,0,1.55,.16,"#aeb4b3"),box(.17,.29,.01,0,1.55,.229,"#b9bfbe"),
  tube([.05,1.7,.13],[.05,6.33,.1],.014,"#8b9191",6)];
 // Curbside anchor plate, bolt heads, handhole and cable gland.
 parts.push(box(.39,.124,.39,0,.084,0,"#87877e"),box(.302,.018,.302,0,.155,0,ZINC),
  box(.106,.258,.027,0,.665,-.087,"#868985"),box(.086,.225,.013,0,.665,-.104,METAL),
  tube([0,1.32,.16],[0,1.41,.16],.033,"#545959",8));
 for(const x of [-.116,.116])for(const z of [-.116,.116])parts.push(tube([x,.16,z],[x,.204,z],.022,"#616a6f",6));
 for(const h of [1.45,1.66,5.6,6.36])parts.push(tube([0,h-.025,0],[0,h+.025,0],.109,ZINC,10));
 // Back plate, side clips, weather seal and service access box.
 parts.push(slab(.541,1.328,.027,.065,.004,X,Y,-.006,'#40464a',false),
  slab(.505,1.285,.021,.057,.004,X,Y,-.032,'#22282c',false),
  box(.16,.49,.09,X,Y,.064,'#7d8789'),
  tube([X,6.16,0],[X,6.43,0],.069,ZINC,10),
  tube([0,6.48,0],[0,6.552,0],.087,'#818687',12),
  tube([0,.1,0],[0,.45,0],.125,'#858c8d',10));
 for(const s of [-1,1])parts.push(box(.426,.037,.055,X,Y+s*.485,.033,ZINC));
 parts.push(
   tube([-.01,6.31,.07],[X*.54,6.215,.07],.012,'#454846',6),
   tube([X*.54,6.215,.07],[X,6.31,.07],.012,'#454846',6));
 // Retaining bands, rear hinges and a service loop at the vertical socket.
 for(let s of [-1,1]){
  parts.push(tube([X+s*.17,5.05,.08],[X+s*.17,5.69,.08],.017,ZINC,6));
  for(let y of [4.98,5.38,5.78])parts.push(box(.067,.111,.089,X+s*.207,y,.038,"#838885"))
 }
 for(let [a,b] of [[[X,6.23,.036],[X-.11,6.15,.144]],[[X-.11,6.15,.144],[X-.13,5.86,.17]],[[X-.13,5.86,.17],[X,5.52,.096]]]){
  parts.push(tube(a,b,.016,"#3d4549",6))
 }
 parts.push(box(.32,.51,.184,0,2.05,.186,"#8d979c"),box(.293,.483,.023,0,2.05,.287,"#b1b8b9"),
  box(.025,.074,.017,.104,2.03,.309,"#4b535c"));
 for(let i=0;i<4;i++)parts.push(box(.129,.013,.018,-.027,2.163+.022*i,.302,"#535b61"));
 const body="#aeb8be";
 // Separate curved visors stay horizontal on all three modules.
 for(let k=0;k<3;k++){
  const y=.4*(1-k);
  for(let s of [-1,1])parts.push(box(.029,.079,.063,X+s*.22,Y+y,-.11,ZINC));
  parts.push(slab(.43,.394,.1,k===1?.035:.075,.022,X,Y+y,-.11,body,false),
    slab(.30,.33,.06,.05,.023,X,Y+y,-.04,body,false),
    ring(.148,.172,X,Y+y,-.163,"#24282a",true),hood(.17,.17,X,Y+y,-.16,true));
 }
 // Pedestrian signal faces across the carriageway.
 const turn=g=>g.rotateY(Math.PI/2);
 parts.push(...walkHead(true).map(turn));
 return parts
}
function merge(list){
 const g=new THREE.BufferGeometry();
 for(let name of ['position','normal','color']){
  let a=[];for(let f of list)a.push(...f.attributes[name].array);
  g.setAttribute(name,new THREE.Float32BufferAttribute(a,3))
 }
 g.userData.shared13=true;return g
}
function attach(group,instances){
 if(instances.utility16)street16.attach(group,instances.utility16);
 if(instances.guides14)traffic14.attach(group,instances.guides14);
 const heads=instances.heads17;
 if(!heads?.length)return;
 if(!models.has('vertical'))models.set('vertical',merge(signal()));
 const m=new THREE.InstancedMesh(models.get('vertical'),steel,heads.length);
 heads.forEach(({pose},i)=>m.setMatrixAt(i,pose));
 m.castShadow=m.receiveShadow=true;
 group.add(m);group.userData.heads17=heads
}
function place(g,x,z,angle,green){
 const types=g.signals13??=new Map();
 const F=local(g,x,z,angle),base=(g.offset||ground)(x,z),previous=g.offset;
 const pose=new THREE.Matrix4().makeRotationY(-angle).setPosition(x,base,z);
 // world.road places the pole 8.2 m before the stop node, just beyond the curb.
 const [a,b]=F.point(-6.1,8.2);
 (types.heads17??=[]).push({pose,a,b,axis:green?0:1});
 g.offset=()=>base;
 traffic14.plate(F,x,z);
 g.offset=previous
}

// Nambu app/lamps.js. The 0.1.6 vertical steelwork stays in its source tile.
// A shared bank holds only the faces. Pedestrians cross the car direction here.
const LIT = ["#12e6a0", "#ffb81f", "#ff2b1e"], OFF = ["#1c2b28", "#2b2922", "#2c2020"];
class SignalLamps {
  constructor(world, most) {
    const make = (geometry, material, count) => { const m = new THREE.InstancedMesh(geometry, material, count); Object.assign(m, { count: 0, frustumCulled: false }); world.add(m); return m; };
    this.lenses = make(new THREE.CircleGeometry(1, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lensMap()) }), most * 3);
    this.men = [false, true].map((walking) => make(new THREE.PlaneGeometry(WALK.pane, WALK.pane).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(manMap(walking)) }), most));
    for (const m of [this.lenses, ...this.men]) m.setColorAt(0, new THREE.Color());
    this.spots=[-.4,0,.4].map(dy=>new THREE.Matrix4().makeTranslation(-2.8,5.38+dy,-.169).scale(new THREE.Vector3(.15,.15,1)));
    this.panes=[WALK.gap,-WALK.gap].map(c=>new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(-.364,WALK.y+c,0));
    this.matrix = new THREE.Matrix4();
    this.color = new THREE.Color();
    this.previous=[];
  }
  begin(){this.count=0}
  add(pose,state,across){
    const i=this.count++;
    const previous=this.previous[i], matrix=this.matrix;
    if(previous?.pose!==pose){
    this.spots.forEach((m, k) => this.lenses.setMatrixAt(i * 3 + k, matrix.multiplyMatrices(pose, m)));
    this.men.forEach((mesh, k) => mesh.setMatrixAt(i, matrix.multiplyMatrices(pose, this.panes[k])));
      for(const m of [this.lenses,...this.men])m.instanceMatrix.needsUpdate=true;
    }
    if(previous?.state!==state||previous?.across!==across)this.show(i,state,across);
    if(previous?.pose!==pose||previous.state!==state||previous.across!==across)this.previous[i]={pose,state,across};
  }
  end(){
    this.lenses.count=this.count*3;
    for(const m of this.men)m.count=this.count;
    this.previous.length=this.count
  }
  show(i, state, across) {
    for (let k = 0; k < 3; k++) this.lenses.setColorAt(i * 3 + k, k === state ? this.color.set(LIT[k]).multiplyScalar(2.6) : this.color.set(OFF[k]).multiplyScalar(2));
    this.men.forEach((mesh, k) => { const on = (across === 0) === (k === 1); mesh.setColorAt(i, this.color.set(k ? LIT[0] : LIT[2]).multiplyScalar(on ? 2.4 : 0.06)); mesh.instanceColor.needsUpdate = true; });
    this.lenses.instanceColor.needsUpdate = true;
  }
}
let lamps;
function display(world,state){
 lamps??=new SignalLamps(world,512);
 lamps.begin();
 world.traverseVisible(o=>{
   const list=o.userData.heads17;
   if(!list)return;
   for(const head of list){
     if(lamps.count===512)return;
     const [car,pedestrian]=state(head);
     lamps.add(head.pose,car,pedestrian);
   }
 });
 lamps.end();
 return lamps.count
}
const patterns={};
function draw(ctx,key,c){
 const img=patterns[key]??=(key==='@lens13'?lensMap():manMap(key==='@walk13'));
 ctx.clearRect(0,0,512,128);
 ctx.save();
 if(key==='@lens13'){
  ctx.beginPath();ctx.ellipse(256,64,254,63,0,0,Math.PI*2);ctx.clip()
 }
 ctx.drawImage(img,0,0,512,128);ctx.globalCompositeOperation='multiply';
 ctx.fillStyle=css(c);ctx.fillRect(0,0,512,128);
 if(key==='@lens13'){
  ctx.globalCompositeOperation='screen';ctx.scale(4,1);
  const lit=c===0x21ffbd||c===0xff351a;
  const gleam=ctx.createRadialGradient(64,62,9,64,62,64);
  gleam.addColorStop(0,lit?(c===0x21ffbd?'#0af7b4c9':'#ff2700d9'):'#d7e4ef18');
  gleam.addColorStop(.77,lit?(c===0x21ffbd?'#08d8aa9c':'#dc2304a4'):'#1e304515');
  gleam.addColorStop(1,'#00000000');ctx.fillStyle=gleam;ctx.fillRect(0,0,128,128);
  ctx.strokeStyle='#d2d7cf49';ctx.lineWidth=2.6;
  ctx.beginPath();ctx.arc(64,64,57,.18,1.61);ctx.stroke()
 }
 ctx.restore()
}
return {place,attach,draw,merge,display}
})();

// Adapted from the support rails and clamps of app/roadsigns.js board().
// National route shield drawn locally. Locations are inferred from route tags.
function shield13(g,L,u,v,A,ref){
 let [x,z]=L.point(u,v);
 if(overRoad(x,z,.28)||blocksTrack(x,z,4,.55))return;
 const F=local(g,x,z,A),h=.77,w=.81,y=3.02;
 g.pole(x,z,0,y+.23,.039,0xbdc2c4,8);
 for(let k of [.21,-.21]){
  F.box(0,y+h*k,.041,w*(.55+k),.04,.014,metal);
  for(let a of [-.045,.045])F.box(a,y+h*k,.012,.03,.034,.05,metal)
 }
 const rim=[[-.48,.29],[-.43,.405],[-.31,.455],[.31,.455],[.43,.405],[.48,.29],[.39,.01],[.17,-.347],[.07,-.436],[-.07,-.436],[-.17,-.347],[-.39,.01]];
 for(let [d,scale,c] of [[.052,1,0xc5c9c8],[.061,.97,0x174885],[.066,.924,ivory],[.07,.881,0x174885]]){
  const at=([i,j])=>{let [X,Z]=F.point(i*w*scale,d);return [X,y+j*h*scale,Z]};
  for(let i=0;i<rim.length;i++)g.face([at([0,0]),at(rim[(i+1)%rim.length]),at(rim[i])],c)
 }
 F.sign(0,y+.176,.073,.323,.094,'国 道',0x174885);
 F.sign(0,y+.032,.074,ref.length===2?.36:.44,.212,ref,0x174885);
 F.sign(0,y-.115,.074,.213,.064,'ROUTE',0x174885)
}
// app/smalls.js outdoor unit, on a raised snow stand with grilles and pipe.
function condenser13(U,l){
 let x=l*.5-.91;
 U.box(x,.69,.17,.78,.55,.3,0xd9dad6);
 U.box(x-.08,.69,.33,.46,.44,.02,0x34373a);
 for(let i=-4;i<=4;i++)U.box(x-.08,.69+i*.047,.345,.46,.014,.012,0xb1b2aa);
 for(let s of [-1,1]){
  U.box(x+s*.27,.205,.24,.045,.42,.047,metal);
  U.box(x+s*.27,.41,.2,.055,.05,.42,metal)
 }
 U.box(x+.42,.94,.14,.049,.58,.038,0xc7baa7);
 U.box(x+.42,1.21,.06,.051,.05,.18,0xd9ccb9)
}
