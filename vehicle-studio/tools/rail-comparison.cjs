// Render the local E233 lead car and both KiHa liveries with the same camera and lighting.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const esbuild = require('esbuild');

const studio = path.resolve(__dirname, '..');
const views = ['rail-new', 'rail-old', 'nambu-e233', 'rail-saloon', 'rail-passenger', 'rail-deck', 'rail-front'];

// This function runs in the offline browser. All model and helper bytes are supplied by the CLI.
async function prepareScene({raw, width, height}) {
  const renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b6c8d5');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RailTools.RoomEnvironment(), .04).texture;
  const sun = new THREE.DirectionalLight(0xfff5e4, 2.1);
  sun.position.set(-8, 12, -7);
  scene.add(sun, new THREE.HemisphereLight(0xfff4e6, 0x8a91a0, .95));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(310, 310),
    new THREE.MeshStandardMaterial({color:0x99a2a8, roughness:.84}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.12;
  scene.add(ground);
  for (const x of [-.5335, .5335]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.068, .11, 90),
      new THREE.MeshStandardMaterial({color:0x848382, metalness:.64, roughness:.32}));
    rail.position.set(x, -.055, 0);
    scene.add(rail);
  }

  const unit = TransitModels.rail(false);
  scene.add(unit.root);
  const loader = new RailTools.GLTFLoader();
  loader.manager = new THREE.LoadingManager();
  loader.manager.setURLModifier(url => {
    if (!/^(blob:|data:)/i.test(url)) throw new Error('Use a self-contained E233 GLB with embedded resources.');
    return url;
  });
  const bytes = Uint8Array.from(atob(raw), char => char.charCodeAt(0));
  const model = await loader.parseAsync(bytes.buffer, '');
  const lead = model.scene.getObjectByName('Car1');
  if (!lead) throw new Error('The E233 model must contain the Car1 lead-car node.');
  lead.removeFromParent();
  lead.position.set(0, 0, 0);
  lead.rotation.y = Math.PI;
  scene.add(lead);
  const bounds = new THREE.Box3().setFromObject(lead);
  if (bounds.isEmpty()) throw new Error('Car1 has no renderable geometry.');
  lead.position.y = -bounds.min.y;
  lead.position.z = -(bounds.min.z + bounds.max.z) / 2;

  const camera = new THREE.PerspectiveCamera(36, width / height, .045, 200);
  const exterior = [[-10.2, 4.52, -19.6], [0, 2, -2.7]];
  const interiors = {
    'rail-saloon': [[0, 2.54, 5.7], [.08, 2.12, -3.3]],
    'rail-passenger': [unit.meta.cameras.passenger, unit.meta.passengerLook],
    'rail-deck': [[-3.4, 1.91, -7.03], [.4, 1.94, -7.06]],
    'rail-front': [[0, 2.26, -17.6], [0, 2.10, -9.4]]
  };
  window.drawRailComparison = function (view) {
    lead.visible = view === 'nambu-e233';
    unit.root.visible = !lead.visible;
    unit.update({livery:view === 'rail-old' ? 1 : 0, lights:false, doors:view === 'rail-deck' ? 1 : 0});
    const [eye, target] = interiors[view] || exterior;
    camera.position.fromArray(eye);
    camera.lookAt(...target);
    renderer.render(scene, camera);
  };
  return {camera:exterior, verticalFov:camera.fov, width, height, three:THREE.REVISION,
    comparisonNode:lead.name, leadDimensions:bounds.getSize(new THREE.Vector3()).toArray()};
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error('Usage: node rail-comparison.cjs <local-e233.glb> <output-directory>');
  const [source, output] = args.map(arg => path.resolve(arg));
  const data = fs.readFileSync(source);
  if (data.length < 20 || data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(4) !== 2) {
    throw new Error('Expected a glTF 2.0 binary file.');
  }
  const imports = ['loaders/GLTFLoader', 'environments/RoomEnvironment'].map(addon => {
    const modulePath = require.resolve(`three/examples/jsm/${addon}.js`);
    return `export * from ${JSON.stringify(modulePath)};`;
  });
  const bundle = esbuild.buildSync({stdin:{contents:imports.join('\n'), resolveDir:__dirname},
    bundle:true, globalName:'RailTools', format:'iife', write:false}).outputFiles[0].text;
  const browser = await chromium.launch({channel:process.env.VS_BROWSER_CHANNEL || 'msedge', headless:true});
  try {
    const size = {width:1152, height:704};
    const page = await browser.newPage({viewport:size, offline:true, deviceScaleFactor:1});
    await page.setContent('<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><body></body>');
    await page.addScriptTag({path:path.join(studio, 'vendor', 'three.min.js')});
    await page.addScriptTag({path:path.join(studio, 'transit', 'rail.js')});
    await page.addScriptTag({content:bundle});
    const settings = await page.evaluate(prepareScene, {raw:data.toString('base64'), ...size});
    fs.mkdirSync(output, {recursive:true});
    for (const view of views) {
      await page.evaluate(name => window.drawRailComparison(name), view);
      await page.screenshot({path:path.join(output, `${view}.png`)});
    }
    const record = {...settings, browser:browser.version(), sourceSha256:createHash('sha256').update(data).digest('hex'), views};
    fs.writeFileSync(path.join(output, 'rail-comparison.json'), JSON.stringify(record, null, 2) + '\n');
    console.log(`Wrote ${views.length} views and camera/source metadata to ${output}`);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
