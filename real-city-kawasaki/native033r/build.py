"""Assemble a separately restorable Kawasaki release. Never patch the source installation in place."""
from pathlib import Path
from time import time
import json,shutil,subprocess,sys,hashlib
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
W=ROOT/'work/native033r'
ORIG=ROOT/'work/native033/fused'
U=ROOT/'work/native032u/fused'
D=W/'fused'
def read(p):return p.read_text('utf8')
def write(p,s):p.write_text(s,encoding='utf8',newline='\n')
def once(s,a,b):
    if s.count(a)!=1:raise ValueError(a[:95])
    return s.replace(a,b)
def options(d):
    a=d/'app'
    for fn,k,match,repl in [
        ('shops','noAhead','const rcAhead=rcPredictor','const rcAhead=(rcSkipAhead||globalThis.rcPauseAhead)?null:rcPredictor'),
        ('scenery','noHold','if (index===first-1||index===last+1)','if (!rcSkipHold&&!globalThis.rcPauseHold&&(index===first-1||index===last+1))')]:
        f=a/(fn+'.js')
        write(f,"const rcSkip"+k[2:]+"=new URLSearchParams(location.search).has('"+k+"')\n"+once(read(f),match,repl))
    # For an isolated control use the actual upstream room builder with the same bounding volumes.
    old=read(U/'app/rooms.js')
    parts=old[old.index('      const parts = make(brand), looks'):old.index('      entry.meshes = ',old.index('      const parts = make(brand), looks'))]
    f=a/'perf-cache.mjs'
    write(f,once(read(f),'rooms.ready(choice)','rooms.ready(choice,true)'))
    f=a/'rooms.js'
    s=once(read(f),'const cached = fetch','const cached = rcSkipBake?null:fetch')
    s=once(s,'const [solid,floor]=rcUnpack(buffer,THREE,all), looks=this.#looks()',"""const [solid,floor]=buffer?rcUnpack(buffer,THREE,all):(()=>{
"""+parts.replace(', looks = this.#looks()','')+"""        return [solid,floor]
      })(),looks=this.#looks()""")
    write(f,"const rcSkipBake=new URLSearchParams(location.search).has('noBake')\n"+s)
    f=a/'main.js'
    s=once(read(f),'const rcSpots={','''const rcSpots={
 "seki":["堰交差点・陸橋方面","宿河原","road",-7032.3,-6406.46,-1.246,.115,-.42],
 "sekiSouth":["堰交差点・南東側から","宿河原","road",-7065.98,-6356.32,-2.499,.115,-.42],''')
    s=once(s,'const rc031 = {overpasses,','const rc031 = {people,townLight,overpasses,')
    hook='walker.rcFrontLimit=frontLimit(streetcars,overpasses.chains.find(c=>c.rcFlare));'
    s=once(s,hook,hook+'''
const rcZone=[-7089,-6389.5,90]
walker.rcFrontLimit=followTraffic(streetcars,walker.rcFrontLimit,rcZone);''')
    shutil.copyfile(HERE/'headway.mjs',a/'headway.mjs')
    s=once(s,'  streetcars.update(at.ahead(60)',"""  streetcars.rcRear=view==='walk'?rearRoom(streetcars,walker,rcZone):null
  streetcars.update(at.ahead(60)""")
    # Warm the mapped, emissive sign variant even when no dynamic tag is near the initial station.
    # r170 compileAsync traverses synchronously before waiting for GPU completion.
    prep="preparePrograms(renderer,scene,camera,post.color,THREE.REVISION)"
    s=once(s,prep,"""(()=>{
    const start=()=>preparePrograms(renderer,scene,camera,post.color,THREE.REVISION)
    const slots=shops.tags, map=shops.material?.map
    if(new URLSearchParams(location.search).has('noSignPrep')||!map||!slots?.length||
       slots.some(o=>o.material.map && o.material.emissiveMap))return start()
    const m=slots.find(o=>!o.visible&&!o.material.map&&!o.material.emissiveMap)?.material
    if(!m)return start()
    const [color,lit]=[m.map,m.emissiveMap]
    try{
      m.map=m.emissiveMap=map
      m.needsUpdate=true
      return start()
    }finally{
      m.map=color
      m.emissiveMap=lit
      m.needsUpdate=true
    }
  })()""")
    write(f,"import {followTraffic,rearRoom} from './headway.mjs';\n"+s.replace('0.3.3','0.3.3-R'))
    f=a/'cars.js'
    write(f,once(read(f),'        const bend = next &&','''        if (this.rcRear) room = Math.min(room,this.rcRear(car,lane));
        const bend = next &&'''))
    write(d/'index.html',read(d/'index.html').replace('0.3.3','0.3.3-R'))
def pavement(d):
    a=d/'app'
    subprocess.run(['node',str(HERE/'pack.mjs'),str(d)],check=True)
    write(a/'packed.mjs',read(HERE/'packed.mjs').replace('../native033/road-field.mjs','./road-field.mjs'))
    f=a/'ground.js'
    write(f,"import {loadField as loadPacked} from './packed.mjs';\n"+once(read(f),'yield* loadField(','''const rcBefore=performance.now()
    yield* (terrain.useRaw?loadField:loadPacked)(''').replace('    for (const [ribbons, look, height]','    terrain.rcBuild={ms:performance.now()-rcBefore,tiles:layers.length}\n    for (const [ribbons, look, height]'))
    f=a/'route.js'
    s=once(read(f),'unzip("network.bin")','unzip(new URLSearchParams(location.search).has("noPack")?"network.bin":"field.bin")')
    write(f,once(s,'installGrade(terrain,rcGrade,rcNet);','terrain.useRaw=new URLSearchParams(location.search).has("noPack");installGrade(terrain,rcGrade,rcNet);'))
def assemble(pre=False):
    import opt,terrain
    assert '0.3.3' in read(ORIG/'index.html') and ORIG.resolve()!=D.resolve()
    d=W/'preview' if pre else D
    def cp(p,q):
        p,q=Path(p),Path(q)
        if not q.is_file() or p.stat().st_size!=q.stat().st_size or p.stat().st_mtime_ns!=q.stat().st_mtime_ns or p.suffix in ('.mjs','.js','.html','.json'):shutil.copy2(p,q)
    shutil.copytree(ORIG,d,dirs_exist_ok=True,copy_function=cp)
    terrain.apply(d)
    if not pre:
        import seki
        seki.apply(d)
        from joins import close_gaps
        close_gaps(d)
    pavement(d)
    options(d)
    opt.apply(d)
    changed=[]
    for f in d.rglob('*'):
        if not f.is_file():continue
        name=f.relative_to(d)
        p=ORIG/name
        if p.is_file() and (f.stat().st_size==p.stat().st_size and f.read_bytes()==p.read_bytes()):continue
        changed.append(name.as_posix())
        if f.suffix in ['.js','.mjs']:
            subprocess.run(['node','--input-type=module','--check'],input=f.read_bytes(),check=True)
    print('Changed',changed,flush=True)
    write(W/(d.name+'.json'),json.dumps(changed,indent=1)+'\n')
if __name__=='__main__':assemble('--preview' in sys.argv)
