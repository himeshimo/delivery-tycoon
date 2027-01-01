"""Compose 0.3.3 only from the local pinned U installation and owned differences."""
from pathlib import Path
import shutil,subprocess,json,hashlib
HERE=Path(__file__).resolve().parent
WORK=HERE.parent/'work/native033'
U=HERE.parent/'work/native032u/fused'
D=WORK/'fused'
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Changed integration point '+a[:65])
    return s.replace(a,b)
def edit(f,s):f.write_text(s,encoding='utf8',newline='\n')
def roads(d):
    app=d/'app'
    from tieins import adjust
    adjust(app)
    for k in ['grades.bin','network.bin']:shutil.copy2(WORK/k,app/'data'/k)
    shutil.copy2(HERE/'road-field.mjs',app/'road-field.mjs')
    f=app/'route.js'
    s='import {installGrade} from "./road-field.mjs";\n'+f.read_text('utf8')
    s=once(s,'roofs, places, shops] = await Promise.all','roofs, places, shops, rcGrade, rcNet] = await Promise.all')
    s=once(s,'shopData()]);','shopData(),open("grades.bin").then(r=>r.arrayBuffer()),unzip("network.bin")]);')
    s=once(s,'const terrain = new Terrain(head, heights);','const terrain = new Terrain(head, heights);\n  installGrade(terrain,rcGrade,rcNet);')
    edit(f,s)
    f=app/'ground.js'
    s='import {loadField} from "./road-field.mjs";\n'+f.read_text('utf8')
    s=once(s,'const walks = new Ribbons(terrain), lanes = new Ribbons(terrain), marks = new Ribbons(terrain);','const marks = new Ribbons(terrain);')
    start=s.index('    const marked = pieces.')
    end=s.index('    for (const [kind, w, count, oneway, a, b, points] of pieces)',start)
    s=s[:start]+s[end:]
    start=s.index('      if (kind === 0) {')
    end=s.index('      points.forEach',start)
    s=s[:start]+'      if (!kind) continue;\n'+s[end:]
    s=once(s,'for (const [ribbons, look, height] of [[walks, "walk", -0.6], [lanes, "road", -0.5], [marks, "zebra", -0.4]])','yield* loadField(terrain,this.looks,THREE,layers);\n    for (const [ribbons, look, height] of [[marks, "zebra", -0.4]])')
    edit(f,s)
    f=app/'main.js'
    s=once(f.read_text('utf8'),'ramps.at(x, z) ?? terrain.at(x, z) - 0.6','ramps.at(x, z) ?? terrain.roadAt(x,z) ?? terrain.at(x, z) - 0.6')
    s=once(s,'-9095,-7228,0.86,0.11,-0.42','-9095+3.1*Math.cos(.86),-7228-3.1*Math.sin(.86),.851,.11,-.42')
    edit(f,s)
    f=app/'cars.js'
    s=once(f.read_text('utf8'),'this.terrain.at(...p) + GROUND + (lane.rcApron?.(p) ?? 0)','(this.terrain.roadAt(...p) ?? this.terrain.at(...p) + GROUND) + (lane.rcApron?.(p) ?? 0)')
    a=s.index('      dummy.rotation.set(-Math.atan2(nose - tail')
    b=s.index('      dummy.scale.setScalar(1);',a)
    s=s[:a]+"""      const yaw = Math.hypot(f[0]-r[0],f[1]-r[1])>.3 ? Math.atan2(f[0]-r[0],f[1]-r[1]) : lane.start
      const x=dummy.position.x,z=dummy.position.z,dx=Math.cos(yaw)*.76,dz=-Math.sin(yaw)*.76
      const bank = lane.deck===null && !lane.rcApron ? Math.atan2(level([x+dx,z+dz])-level([x-dx,z-dz]),1.52) : 0
      dummy.rotation.set(-Math.atan2(nose-tail,car.half*1.2),yaw,Math.max(-.085,Math.min(.085,bank)),"YXZ");
"""+s[b:]
    edit(f,s)
def main():
    import bridge,perf
    assert '0.3.2-U' in (U/'index.html').read_text('utf8')
    def copy(a,b):
        f,p=Path(a),Path(b)
        if f.suffix in ('.js','.mjs','.html','.css') or not p.is_file() or p.stat().st_size!=f.stat().st_size or p.stat().st_mtime_ns!=f.stat().st_mtime_ns:shutil.copy2(a,b)
    shutil.copytree(U,D,dirs_exist_ok=True,copy_function=copy)
    roads(D)
    bridge.apply(D)
    perf.apply(D)
    for f in (D/'app/main.js',D/'index.html'):
        edit(f,f.read_text('utf8').replace('0.3.2-U','0.3.3'))
    for n in ['main.js','cars.js','overpasses.js','ground.js','route.js','road-field.mjs','shops.js','rooms.js','scenery.js','forest.js']:
        subprocess.run(['node','--input-type=module','--check'],input=(D/'app'/n).read_bytes(),check=True)
    print('Ready',D)
if __name__=='__main__':main()
