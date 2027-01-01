"""R adapters for the pinned Kawasaki runtime. Keep portable code separate."""
from pathlib import Path
import shutil

HERE=Path(__file__).resolve().parent

def patch(s,a,b,n=1):
    if s.count(a)!=n:
        raise ValueError("Unexpected performance anchor: "+a)
    return s.replace(a,b)

def integrate(d):
    app=d/'app'
    shutil.copy2(HERE/'render-prep.mjs',app/'render-prep.mjs')
    s=(app/'main.js').read_text(encoding='utf8')
    s='import {sequence,preparePrograms} from "./render-prep.mjs";\n'+s
    # Assemble all stock before compiling the final scene once. Retain all
    # native fallback branches and the per-line promises used by boarding.
    for name in ['fetchTrain(ride)', 'fetchExpress()']:
        pos=s.index('async function '+name)
        start=s.index('    renderer.setRenderTarget(post.color);',pos)
        end=s.index('    await ready;',start)+len('    await ready;')
        assert 'compileAsync(scene, camera)' in s[start:end]
        s=s[:start]+s[end:]
    begin=s.index('if (!TABLET) city.load().then')
    end=s.index('if (gltf) fetchGreen().then(fetchExpress);',begin)+len('if (gltf) fetchGreen().then(fetchExpress);')
    s=s[:begin]+s[end:]
    s=patch(s,'const gltf = await model;', '''const surroundings=TABLET?Promise.resolve(false):city.load()
const gltf = await model;''')
    s=patch(s,'if (gltf) await dressTrains(gltf);','''if (gltf) await dressTrains(gltf);
const rcFleet=[]
if(gltf){
  for(const ride of rides)if(ride.model)rcFleet.push(ride.coming=fetchTrain(ride))
  rcFleet.push(fetchGreen().then(fetchExpress))
}
if(await surroundings){
  await sequence([()=>shops.settle(),()=>land.refresh(forest.yield()),()=>overpasses.extend()])
  rcFleet.push(suburbs.load())
}
''')
    s=patch(s,'await stage(0.94,','await Promise.all(rcFleet)\nawait stage(0.94,')
    s=patch(s,'const pictures = new Set();','''const rcPrograms=TABLET||new URLSearchParams(location.search).has("defer")?Promise.resolve(null)
  :preparePrograms(renderer,scene,camera,post.color,THREE.REVISION)
const pictures = new Set();''')
    a=s.index('  renderer.setRenderTarget(post.color);',s.index('await stage(0.95,'))
    b=s.index('  renderer.setRenderTarget(null);',a)+len('  renderer.setRenderTarget(null);')
    assert 'compileAsync(scene, camera)' in s[a:b]
    s=s[:a]+'  renderer.rcPreparation=await rcPrograms;'+s[b:]
    (app/'main.js').write_text(s,encoding='utf8',newline='\n')
    # During steady movement, admit a smaller batch of NEW far tiles. Do not
    # change the near-zone radius, layer contents, draw range or unload rule.
    path=app/'city.js'
    t=patch(path.read_text(encoding='utf8'),'const PACE = 6;', 'const PACE = 2;')
    path.write_text(t,encoding='utf8',newline='\n')
