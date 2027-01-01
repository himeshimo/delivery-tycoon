// Himeyama/nambu-simulator @ f55cace443171e3b6fa390d719c99397c9f08187 / app/main.js
// Camera railway datum replaced by a fixed metric world and a city cartridge.
// The Nambu entry point owns the renderer, world, life cycle and frame clock.
function startNambu17(cartridge) {
const { stage, gradually } = loading16;
const { SUN, SIGHT, setupLight } = Light16, Post = Post16;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: true, preserveDrawingBuffer: true });
Kawasaki17R.visibility(THREE,renderer);
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.2, SIGHT); // これより遠くは、かすみに溶け込んで見えない
const light = setupLight(renderer, scene, camera);
const post = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? new Post(renderer, scene, camera) : null, sunward = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0);
if (post) post.sun = () => sunward.copy(SUN).applyAxisAngle(UPWARD, world.rotation.y); // 描く向きに合わせた、日の向き

// Register shadow-receiving materials on admission, including initially hidden
// layers, instead of flattening every visible material on every frame.
const world = new THREE.Group();
scene.add(world);
// Kawasaki native033r/opt.mjs: only the rendered city's hidden branches.
if(renderer.rcOpt&&!new URLSearchParams(location.search).has('noHidden')){
  renderer.rcScope={world,stats:renderer.rcOpt};
}
world.add=function(...children) {
  for(const child of children){
    THREE.Group.prototype.add.call(this,child);
    registerParking17(child);
    if(!busy)child.traverse(adopt);
  }
  return this;
};
world.remove=function(...children){
  for(const child of children){
    if(parkingGroups17.delete(child))parkingDirty13=true;
    THREE.Group.prototype.remove.call(this,child);
  }
  return this;
};

renderer.domElement.id = "world";
renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const city = new City17(world, cartridge);
let clock = 0, busy = true, fov = 0;
const metrics = { frames: 0, rendered: 0, shifts: 0, assets: 0 };
const shadowEye = new THREE.Vector3(), shadowTurn = new THREE.Quaternion();
const adopt = object => {
  const m=object.material;
  if (Array.isArray(m)) light.adopt(...m);
  else if(m) light.adopt(m);
};
// 重いときに順に下げる画質。解像度は、文字や線路がギザギザに見えない細かさより下げない
const TABLET = navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone/.test(navigator.userAgent); // iPad の Safari は GPU のメモリが少なく、足りないと描画が失われる
const FULL = () => Math.min(devicePixelRatio, TABLET ? 1.25 : 1.5);
const LEAST = () => Math.min(devicePixelRatio, 1.25) * (TABLET ? 0.7 : 0.9);
const GRADES = [
  { shading: true, ratio: FULL },
  { shading: false, ratio: FULL },
  { shading: false, ratio: LEAST },
];
let grade = 0;
function setGrade(value) {
  grade = value;
  metrics.shifts++;
  if (post) post.shading = GRADES[grade].shading;
  resize();
}
function resize() {
  const w = innerWidth, h = Math.max(1, innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(low ? Math.min(devicePixelRatio, 0.8) : GRADES[grade].ratio());
  renderer.setSize(w, h);
  if (post) post.setSize();
  light.resize();
  fov = 0;
  dirty = true;
}
/** 重い環境では画質を1段ずつ下げ、余裕が続けば戻す。下げても速くならないとき（ブラウザ側の上限など）は元に戻す。 */
const pace = { from: 0, frames: 0, before: 0, good: 0, raises: 0, fixed: false };
function watchPace(now) {
  if (document.hidden || now - pace.from > 4000) Object.assign(pace, { from: now, frames: 0, before: 0 });
  pace.frames++;
  if (now - pace.from < 2500) return;
  const fps = (pace.frames * 1000) / (now - pace.from);
  Object.assign(pace, { from: now, frames: 0 });
  if (pace.fixed || clock < 5 || fps < 8) return; // 8 未満は、裏のタブで間引かれているだけ
  const before = pace.before;
  pace.before = 0;
  if (before && fps < before * 1.1) {
    pace.fixed = true;
    setGrade(grade - 1);
    return;
  }
  pace.good = fps > 55 ? pace.good + 1 : 0;
  if (fps < 38 && grade < GRADES.length - 1) {
    pace.before = fps;
    setGrade(grade + 1);
  } else if (pace.good >= 6 && grade > 0 && pace.raises < 2) { // 行ったり来たりしないよう、戻すのは2回まで
    pace.good = 0;
    pace.raises++;
    setGrade(grade - 1);
  }
}

function quality() {
  Object.assign(pace, { from: 0, frames: 0, before: 0, fixed: false, good: 0 });
  setGrade(0);
}
function showAround({ here }, reach, force = false, progressive = false) {
  const jumped = shown && Math.hypot(shown.x - here.x, shown.z - here.z) > 300;
  shown = here;
  // At altitude point the loading cone at the ground, not the lens.
  const eye = here;
  const started=metrics.probe?performance.now():0;
  city.update(eye, here, reach, !low, force, progressive, jumped);
  if(started)metrics.blocks=performance.now()-started;
  cartridge.land(here);
}
let shown = null;
function stream(x, z, force, progressive) {
  showAround({ here: {x,z} }, cartridge.sight(), force, progressive);
}
function draw() {
  const { height, field, force } = cartridge.place(camera);
  const oldNear = camera.near;
  light.range(Math.min(8500, (low ? 1230 : 1980) + height * 3.9), Math.max(.17, height * .038));
  if (fov !== field) {
    camera.fov = field;
    camera.updateProjectionMatrix();
    light.resize();
  }
  const reset = force || field !== fov || oldNear !== camera.near;
  const update = reset ||
    shadowEye.distanceToSquared(camera.position) > 9 || shadowTurn.angleTo(camera.quaternion) > .085;
  if (update) {
    shadowEye.copy(camera.position);
    shadowTurn.copy(camera.quaternion);
    renderer.shadowMap.needsUpdate = true;
    fov = field;
  }
  const setup=metrics.probe?performance.now():0;
  cartridge.around();
  if(setup)metrics.facilities=performance.now()-setup;
  light.update(clock, world.rotation.y, update, reset);
  renderer.info.reset();
  const submit=metrics.probe?performance.now():0;
  if (post && !low) post.render();
  else renderer.render(scene, camera);
  if(submit)metrics.submit=performance.now()-submit;
  cartridge.overlay();
  metrics.rendered++;
}

let last = 0;
function frame(now) {
  if (busy) return void (last = now);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  clock += dt;
  metrics.frames++;
  const probe=metrics.probe, t0=probe?performance.now():0;
  cartridge.step(dt);
  if (!cartridge.visible()) return;
  const [x,z] = cartridge.center();
  const at = { here: {x,z} }, reach = cartridge.sight();
  const t1=probe?performance.now():0;
  showAround(at, reach);
  const t2=probe?performance.now():0;
  draw();
  cartridge.hud();
  if(probe)probe(t1-t0,t2-t1,performance.now()-t2);
  if (!low && cartridge.moving()) watchPace(now);
  else { pace.from = now; pace.frames = 0; }
}

async function boot() {
  resize();
  addEventListener("resize", resize);
  await cartridge.load(stage, gradually, !TABLET && !!post);
  await stage(0.94, "空と街の色を整えています");
  world.traverse(adopt);
  // Kawasaki native032r/performance.py. Overlap parallel link and texture upload.
  const variants=!TABLET&&post&&cartridge.programs?.();
  if(variants)scene.add(variants);
  const rcPrograms=!TABLET&&post?preparePrograms(renderer, scene, camera, post.color, THREE.REVISION):null;
  const pictures = new Set(); // 絵を GPU へ送っておく
  scene.traverse(({ material }) => { for (const m of [material ?? []].flat()) for (const map of Object.values(m)) if (map?.isTexture && !map.isRenderTargetTexture && !map.isDepthTexture && map.image && map.image.complete !== false) pictures.add(map); });
  const queue = TABLET ? [] : [...pictures]; // iPad は、先に全部を GPU へ送らず、見える物だけを描くときに送る
  await gradually(0.94, 0.95, "光と影を整えています", queue.length, () => { if (queue.length) renderer.initTexture(queue.pop()); return queue.length > 0; });
  await stage(0.95, "光と影を整えています");
  metrics.assets = pictures.size;
  if (!TABLET && post) { // iPad は、描き方を一斉に作ると GPU が持たないので、描くときに1つずつ作る
    metrics.programs = await rcPrograms;
    if(variants){
      scene.remove(variants);
      for(const o of variants.children)if(o.isInstancedMesh)o.dispose();
      variants.children[0].geometry.dispose()
    }
  }
  cartridge.controls();
  busy = false;
  dirty = true;
  await stage(0.98, "最初の街区を描画しています", () => { last = performance.now(); frame(last); });
  await stage(1, "準備ができました");
  last = performance.now();
  renderer.setAnimationLoop(frame);
  cartridge.finish();
}
return { scene, world, camera, renderer, post, light, sky: light.sky, city, metrics, boot, stream, draw, resize, quality,
  get grade() { return grade; }, snap() { post?.snap(); } };
}
