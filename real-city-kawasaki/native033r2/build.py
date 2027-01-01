"""Assemble R2 in an independent directory from a verified R build."""
from base import HERE,ROOT,BASE,D,W,config,subprocess,read,write,once,shutil,json,Path
def spacing(f):
    # R's forward and rear-distance controls already run at Seki. Enable them
    # on the regional corridors, retaining the helper’s elevation check.
    s=once(read(f),'walker.rcFrontLimit=followTraffic(streetcars,walker.rcFrontLimit,rcZone);','''const rcCorridors=[rcZone,[-9745,-7303,118],[-9658,-7376,90],[-9316.9,-7662.3,112]]
for(const area of rcCorridors)walker.rcFrontLimit=followTraffic(streetcars,walker.rcFrontLimit,area);''')
    write(f,once(s,"streetcars.rcRear=view==='walk'?rearRoom(streetcars,walker,rcZone):null","""streetcars.rcRear=null
  if(view==='walk' && walker.riding) for(const area of rcCorridors){
    streetcars.rcRear=rearRoom(streetcars,walker,area)
    if(streetcars.rcRear)break
  }"""))
def assemble():
    config()
    import tama,nobo,seki,corridor,paint
    d=D
    assert '0.3.3-R' in read(BASE/'index.html') and not d.resolve().is_relative_to(BASE.resolve())
    def cp(p,q):
        p,q=Path(p),Path(q)
        if not q.is_file() or p.stat().st_size!=q.stat().st_size or p.stat().st_mtime_ns!=q.stat().st_mtime_ns or p.suffix in ('.mjs','.js','.html','.json','.bin'):shutil.copy2(p,q)
    shutil.copytree(BASE,d,dirs_exist_ok=True,copy_function=cp)
    tama.apply(d)
    nobo.apply(d)
    seki.apply(d)
    paint.bake(d,[*corridor.apply(d),*seki.markings(d)])
    subprocess.run(['node','native033r/pack.mjs',str(d)],cwd=ROOT,check=True)
    f=d/'index.html'
    write(f,read(f).replace('0.3.3-R','0.3.3-R2'))
    f=d/'app/main.js'
    write(f,once(read(f),'const rcSpots={','''const rcSpots={
 "nobSignal":["登戸交差点・南西へ","登戸","road",-9736.29,-7301.62,-.845,.115,-.42],
 "nobSide":["登戸陸橋・側方道路","登戸","road",-9663.09,-7286.84,-2.001,.115,-.42],
 "tamaJunction":["多摩水道橋交差点・堤防","登戸","road",-9368.345,-7729.731,.626,.115,-.42],'''))
    spacing(f)
    changed=[]
    for f in d.rglob('*'):
        if not f.is_file():continue
        name=f.relative_to(d)
        p=BASE/name
        if p.is_file() and (f.stat().st_size==p.stat().st_size and f.read_bytes()==p.read_bytes()):continue
        changed.append(name.as_posix())
        if f.suffix in ['.js','.mjs']:
            subprocess.run(['node','--input-type=module','--check'],input=f.read_bytes(),check=True)
    print('Changed',changed,flush=True)
    write(W/(d.name+'.json'),json.dumps(changed,indent=1)+'\n')
if __name__=='__main__':assemble()
