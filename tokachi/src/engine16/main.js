// Himeyama/nambu-simulator f55cace app/main.js. See engine16/README.md.
// Keep the Tokachi world in metres, with its own non-rail state and controls.
function createEngine16() {
  const { SUN, SIGHT, setupLight } = Light16, Post = Post16;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.2, SIGHT);
  const light = setupLight(renderer, scene, camera);
  const post = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? new Post(renderer, scene, camera) : null;
  const sunward = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0);
  if (post) post.sun = () => sunward.copy(SUN).applyAxisAngle(UPWARD, scene.rotation.y);
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  const GRADES = [
    { ratio: () => Math.min(devicePixelRatio, 1.55), shading: true },
    { ratio: () => Math.min(devicePixelRatio, .8), shading: false }
  ];
  let grade = 0, clock = 0, last = 0, fov = 0;
  const shadowEye = new THREE.Vector3(), shadowTurn = new THREE.Quaternion();
  const adopt = object => {
    if (!object.material) return;
    if (Array.isArray(object.material)) light.adopt(...object.material);
    else light.adopt(object.material);
  };
  function resize(w, h, lite) {
    grade = +lite;
    if (post) post.shading = GRADES[grade].shading;
    renderer.setPixelRatio(GRADES[grade].ratio());
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    light.resize();
    if (post) post.setSize();
    fov = 0;
  }
  function render(height, field, force) {
    const reach = Math.min(8500, (grade ? 1230 : 1980) + height * 3.9);
    const close = Math.max(.17, height * .038);
    const oldNear = camera.near;
    light.range(reach, close);
    if (field !== fov) {
      camera.fov = field;
      camera.updateProjectionMatrix();
      light.resize();
    }
    const update = force || field !== fov || oldNear !== camera.near ||
      shadowEye.distanceToSquared(camera.position) > 9 ||
      shadowTurn.angleTo(camera.quaternion) > .085;
    if (update) {
      shadowEye.copy(camera.position);
      shadowTurn.copy(camera.quaternion);
      renderer.shadowMap.needsUpdate = true;
      fov = field;
    }
    light.update(clock, scene.rotation.y, update);
    scene.traverseVisible(adopt);
    renderer.info.reset();
    if (post && !grade) post.render();
    else renderer.render(scene, camera);
  }
  // Warm the actual HDR path before moving. The room and cabin use separate
  // passes, so do not include their materials in the cascade setup.
  async function prepare() {
    scene.traverse(adopt);
    if (post) renderer.setRenderTarget(post.color);
    try { await renderer.compileAsync(scene, camera); }
    finally { renderer.setRenderTarget(null); }
  }
  function run(step) {
    function frame(now) {
      const dt = Math.max(0, Math.min(.09, (now - last) / 1000));
      last = now;
      clock += dt;
      step(dt);
    }
    renderer.setAnimationLoop(frame);
  }
  return { scene, camera, renderer, light, sky: light.sky, post, render, resize, prepare, run, snap() { post?.snap(); } };
}
