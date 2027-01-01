const Light16=(()=>{
const {CSM}=addons16;
const SUN_AT = [-0.74, 0.56, 0.44].map((v) => v / Math.hypot(-0.74, 0.56, 0.44));
// Himeyama/nambu-simulator f55cace, app/light.js (creator permission, see engine16/README.md)
// 空・太陽・環境光。空と同じ光を車体やガラスへ映り込ませる。

const SUN = new THREE.Vector3(...SUN_AT);
const HAZE = new THREE.Color("#b9cfe0");
const SIGHT = 2300; // 細かく作った街が見える距離 (m)。空高くへ上がると、これより遠くも簡単な形で見える

// 空気の霞み。距離とともになだらかに濃くなり、描画範囲の端で完全に溶け込む
THREE.ShaderChunk.fog_fragment = `
  #ifdef USE_FOG
    float haze_ = max(1.0 - exp(-vFogDepth / (fogFar * mix(1.5, 3.0, smoothstep(2000.0, 9000.0, fogFar)))), smoothstep(fogNear, fogFar, vFogDepth));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze_);
  #endif`;

const skyMaterial = (forEnvironment) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  depthTest: false,
  fog: false,
  uniforms: {
    sun: { value: SUN },
    haze: { value: HAZE },
    zenith: { value: new THREE.Color("#2a62a6") },
    ground: { value: new THREE.Color("#5b5b5a") },
    environment: { value: forEnvironment ? 1 : 0 },
    drift: { value: 0 },
  },
  vertexShader: `
    varying vec3 ray;
    void main() {
      ray = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 sun, haze, zenith, ground;
    uniform float environment, drift;
    varying vec3 ray;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 17.0; a *= 0.5; }
      return v;
    }
    void main() {
      vec3 d = normalize(ray);
      float up = max(d.y, 0.0);
      float facing = max(dot(d, sun), 0.0);
      vec3 sky = mix(haze, zenith, pow(up, 0.5));
      sky += vec3(1.0, 0.93, 0.84) * (0.2 * pow(facing, 6.0) + 0.5 * pow(facing, 80.0));
      vec2 p = d.xz / (up + 0.14) * 1.1 + vec2(0.0, drift);
      if (up > 0.02) {
        float cloud = fbm(p);
        if (cloud > 0.5) {
          float cover = smoothstep(0.5, 0.8, cloud) * smoothstep(0.02, 0.22, up);
          float lit = clamp(cloud - fbm(p + sun.xz * 0.12) + 0.5, 0.0, 1.0);
          sky = mix(sky, mix(vec3(0.62, 0.67, 0.74), vec3(1.25, 1.22, 1.18), lit), cover * 0.8);
        }
      }
      sky += vec3(1.0, 0.96, 0.9) * smoothstep(0.9994, 0.9998, facing) * 12.0 * (1.0 - environment);
      if (environment > 0.5) {
        sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.24); // 日陰が青くなりすぎないようにする
        sky = mix(ground * 0.7, sky, smoothstep(-0.05, 0.04, d.y));
      }
      // 日高山脈側の起伏を強調した遠景。地表 DEM の外側のみ。
      if (environment < .5 && d.y <= -.026) {
        sky = haze;
      } else if (environment < .5 && d.y < .14) {
        float west = smoothstep(-.3,.94,-d.x);
        float crest = (.055+.078*west)*fbm(d.xz*8.)+.013*noise(d.xz*74.);
        float ridge = .024*fbm(d.xz*21.)+.017*west+.006*noise(d.xz*116.);
        sky = mix(vec3(.32,.43,.57)+.06*noise(d.xz*62.),sky,smoothstep(crest-.001,crest+.001,d.y));
        sky = mix(vec3(.18,.294,.374)+.08*noise(d.xz*112.),sky,smoothstep(ridge-.001,ridge+.001,d.y));
        sky = mix(haze,sky,smoothstep(-.026,.014,d.y));
      }
      gl_FragColor = vec4(sky, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** baked は、街の焼いた明るさ (bake.js) の uniforms。 */
function setupLight(renderer, scene, camera, baked) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), skyMaterial(false));
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.Fog(HAZE, SIGHT * 0.72, SIGHT * 0.98);

  const surroundings = new THREE.Scene();
  surroundings.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial(true)));
  const shine = new THREE.PMREMGenerator(renderer);
  if (renderer.extensions.has("EXT_color_buffer_float")) {
    scene.environment = shine.fromScene(surroundings, 0, 1, 100).texture;
    shine.dispose();
  }
  // Terrain uses Lambert lighting and needs diffuse sky independently of PMREM.
  scene.add(new THREE.HemisphereLight(0xd9eaff,0xcabeb4,scene.environment ? .79 : 1.55));
  // 晴れた日の屋外は、日なたが日陰の何倍も明るい。空の光を抑えて太陽を強くする
  scene.environmentIntensity = 0.55;

  // 近くは細かく、遠くは粗く、3段に分けて影を計算する
  const csm = new CSM({
    camera, parent: scene, cascades: 3, maxFar: 455, mode: "custom", shadowMapSize: navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone/.test(navigator.userAgent) ? 1024 : 1536, shadowBias: -0.00012,
    lightDirection: SUN.clone().negate(), lightIntensity: 5.2, lightMargin: 260, lightFar: 1800,
    customSplitsCallback: (count, near, far, breaks) => breaks.push(36 / far, 132 / far, 1),
  });
  csm.lights.forEach((light, i) => {
    light.color.set("#fff0df");
    light.shadow.normalBias = [0.03, 0.08, 0.2, 0.5][i];
    light.shadow.bias = [-0.00009, -0.00029, -0.00068][i]; // 光の届く範囲 1800 m に対する割合。近くでは、影が足元から離れないようにする
  });
  csm.fade = true;
  const refreshShadows=Kawasaki17R.shadowSchedule(THREE,csm,camera);
  let reach = SIGHT, near = camera.near;

  const adopted = new Set();  const up = new THREE.Vector3(0, 1, 0);
  return {
    sky, csm,
    /** 影を受ける材質は、使う前に必ずここへ渡す（渡さないと太陽3つ分の明るさになる）。 */
    adopt(...materials) {
      for (const material of materials) {
        if (adopted.has(material) || !(material.isMeshStandardMaterial || material.isMeshLambertMaterial || material.isMeshPhongMaterial)) continue;
        adopted.add(material);
        const own = Object.hasOwn(material, "onBeforeCompile") ? material.onBeforeCompile : null;
        const key = material.customProgramCacheKey();
        if (material.isMeshStandardMaterial && !material.envMap) material.envMapIntensity *= scene.environmentIntensity;
        csm.setupMaterial(material);
        material.customProgramCacheKey = () => key + "-fusion16";
        const shadows = material.onBeforeCompile;
        material.onBeforeCompile = (shader, r) => { shadows(shader, r); own?.call(material, shader, r); if (baked) Object.assign(shader.uniforms, baked); };
        material.needsUpdate = true;
      }
    },
    /** 見える距離 far と、いちばん手前 close (m) を変える。遠くまで見るときは手前を切り、奥行きの細かさを保つ。 */
    range(far, close) {
      if (Math.abs(far / reach - 1) < 0.01 && Math.abs(close / near - 1) < 0.05 || (far === reach && close === near)) return;
      reach = far;
      near = close;
      Object.assign(scene.fog, { near: far * 0.72, far: far * 0.98 });
      Object.assign(camera, { near: close, far });
      camera.updateProjectionMatrix();
      csm.updateFrustums();
    },
    /** 視野が変わったときに呼ぶ。 */
    resize() { csm.updateFrustums(); },
    /** turn は、画面に対する街の向き。空と太陽も一緒に回す。 */
    update(seconds, turn, refresh, invalidate) {
      camera.updateMatrixWorld();
      csm.lightDirection.copy(SUN).negate().applyAxisAngle(up, turn);
      // 同じ地図を再使用する間は光源行列も凍結し、車窓での影の滑りを防ぐ。
      if (refresh) {
        csm.update();
        refreshShadows(seconds, turn, invalidate);
      }
      sky.position.copy(camera.position);
      sky.rotation.y = turn;
      if (scene.environmentRotation) scene.environmentRotation.y = turn;
      sky.material.uniforms.drift.value = seconds * 0.0015;
    },
  };
}


return {SUN,SIGHT,setupLight};
})();
