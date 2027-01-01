"""Build the personal 032-R from the verified 032 runtime. No edits to previous builds."""
from pathlib import Path
import argparse
import hashlib
import shutil

HERE = Path(__file__).resolve().parent
WORK = HERE.parent / "work/native032r"
SOURCE = WORK.parent / "native032/fused"


def patch(text, old, new):
    if text.count(old) != 1:
        raise ValueError("Unexpected source version at " + old[:70])
    return text.replace(old, new)


def build(parts):
    d = WORK / ('fused' if len(parts)==5 else 'trial')
    if not (SOURCE/'app/visibility.js').is_file():
        raise FileNotFoundError("Assemble native032 first")
    if d.resolve().parent != WORK.resolve() or d.resolve() == SOURCE.resolve():
        raise ValueError("Unexpected output directory")
    def copy(a,b):
        f,p=Path(a),Path(b)
        if f.suffix in ('.js','.css','.html','.json') or not p.exists() or p.stat().st_size!=f.stat().st_size or f.stat().st_mtime_ns!=p.stat().st_mtime_ns:
            shutil.copy2(a,b)
    shutil.copytree(SOURCE,d,dirs_exist_ok=True,copy_function=copy)
    main=d/'app/main.js'
    text=main.read_text('utf8')
    # Existing diagnostic namespace is only available with test or playtest.
    text=patch(text,'const rc031 = {THREE,walker,','const rc031 = {overpasses,others,city,suburbs,forest,shops,rails,THREE,walker,')
    main.write_text(text,encoding='utf8',newline='\n')
    for name in parts:
        __import__(name).integrate(d)
    if 'crossing' in parts:
        text=patch(main.read_text('utf8'),'const rcSpots={', '''const rcBridge=overpasses.chains.find(c=>c.rcFlare)
const rcEntry=streetcars.lanes.find(l=>l.deck===rcBridge.id&&l.from===1958&&l.to===94)
const [rcX,rcZ]=streetcars.spot(rcEntry,40)
const rcSpots={
 "viaduct":["津久井道・登戸陸橋（登戸方面）","登戸","road",rcX,rcZ,rcEntry.start,.055,overpasses.height(rcBridge.id,rcX,rcZ)-terrain.at(rcX,rcZ)+.1],''')
        main.write_text(text,encoding='utf8',newline='\n')
    for path in [main,d/'index.html']:
        text=path.read_text('utf8')
        path.write_text(text.replace("0.3.2","0.3.2-R"),encoding='utf8',newline='\n')
    print("Built",d,parts,hashlib.sha256(main.read_bytes()).hexdigest())


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    parts=['railart','retail','crossing','traffic','performance']
    ap.add_argument('--only',nargs='+',choices=parts)
    requested=ap.parse_args().only
    build([p for p in parts if not requested or p in requested])
