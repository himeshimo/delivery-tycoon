"""Build only a personal trial from verified local deliverables."""
from pathlib import Path
import argparse,hashlib,shutil,zipfile
here=Path(__file__).resolve().parent
work=here.parent/'work'
ap=argparse.ArgumentParser()
ap.add_argument('studio',type=Path,help='unpacked VEHICLE-STUDIO-0.4-R3')
ap.add_argument('--archive',type=Path,help='output ZIP path outside the source tree')
args=ap.parse_args()
S=args.studio
B=work/'native033r2/REAL-CITY-0.3.3-R2'
P=work/'native04pcx/REAL-CITY-0.4-PCX.1'
A=P/'city/app'
V=A/'vehicle'
V.mkdir(parents=True,exist_ok=True)
def put(p,s):
    p.write_bytes(s.encode("utf8"))
def get(p):return p.read_text(encoding='utf-8-sig')
def digest(b):return hashlib.sha256(b).hexdigest()
def checked(p,h):
    b=p.read_bytes()
    if digest(b)!=h.lower(): raise ValueError(str(p))
    return b
def replace(s,old,new):
    if s.count(old)!=1: raise ValueError(old)
    return s.replace(old,new)
def cut(s,start,end,new):
    return replace(s,s[s.index(start):s.index(end,s.index(start))],new)
allowed={'city/app/vehicle/'+n for n in ('PCX-125.glb','pcx.js','studio.js')}
for line in get(B/'SHA256SUMS.txt').splitlines():
    h,n=line.split('  ',1)
    allowed.add(n)
    src=B/n
    dest=P/n
    if not src.resolve().is_relative_to(B.resolve()) or not dest.resolve().is_relative_to(P.resolve()): raise ValueError(n)
    b=checked(src,h)
    if n in {'city/app/walker.js','city/app/views.js','city/app/main.js','city/index.html','CREDITS.txt','README.txt'}:continue
    if not dest.is_file() or digest(dest.read_bytes())!=h:
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(src,dest)
(V/'PCX-125.glb').write_bytes(checked(S/'assets/PCX-125.glb','e53cb9d2234520931c0b706f1267ce7b205a3971ca36398032e0e9d2ef73f93a'))
# Scope Studio's classic scripts to this module. Share Kawasaki's Three instance.
bundle=['import * as THREE from "three";','const window={};']
for script,h,symbol in [
    ('instruments','068e85336d1a6ef05b13cab4c9706faecdb4375204be9b1db82b26bd628279f7','makeCluster'),
    ('kit','51a9b762308e52e7e5e7618b59113f0bdf391dadef7d00676dc16fbdd983d210','makeKit'),
    ('vehicles','abeef3abd5ab5c3013303b180071802a481951a7f14562ed54efe7fb730069a3','VehicleLibrary')]:
    bundle.append(checked(S/(script+'.js'),h).decode('utf-8-sig'))
    bundle.append(f'const {symbol}=window.{symbol};')
put(V/'studio.js','\n'.join(bundle+['export {VehicleLibrary};']))
shutil.copyfile(here/'pcx.js',V/'pcx.js')
w=get(B/'city/app/walker.js')
w=replace(w,'import { BASE, GRIPS, SADDLE, Scooter } from "./scooter.js?v=90";','import { loadPCX } from "./vehicle/pcx.js";\nconst vehicle=await loadPCX(), BASE=vehicle.base;')
w=replace(w,'new Scooter()','vehicle')
w=cut(w,'    const height = (d) =>','    this.#film(dt);','''    const floor=(x,z)=>Math.max(this.ground(x,z),this.solid.floor(x,z,at.y+.24));
    scooter.step(this,dt,went,floor);
    this.avatar.update(dt,0,true,0,scooter.seat,null,false,scooter.grips);
''')
w=replace(w,'const { at, scooter, face } = this, { root } = this.avatar, sin = Math.sin(face), cos = Math.cos(face);','const {at,scooter} = this;')
put(A/'walker.js',w)
v=get(B/'city/app/views.js')
v=replace(v,'position.set(w.at.x-Math.sin(w.face)*.055,w.shown+1.34,w.at.z-Math.cos(w.face)*.055)','w.scooter.eye(position)')
v=replace(v,"mode==='driver'?68","mode==='driver'?w.scooter.fov")
v=replace(v,'w.yaw=w.face;w.pitch=.32','w.yaw=w.face;w.pitch=w.scooter.pitch')
put(A/'views.js',v)
for f in [A/'main.js',P/'city/index.html']:
    put(f,get(B/f.relative_to(P)).replace('スクーター','PCX 125').replace('0.3.3-R2','0.4-PCX.1'))
for f in [P/'Start-Windows.bat',P/'Start-Mac.command']:
    f.write_bytes(f.read_bytes().replace(b'0.3.3-R2',b'0.4-PCX.1'))
put(P/'README.txt','REAL CITY 0.4-PCX.1 / Personal trial\n5 = PCX 125, 4 = chase, 3 = walk. W / A / D / Space.\n'+get(here/'README.md'))
put(P/'CREDITS.txt',get(B/'CREDITS.txt')+'\nVEHICLE STUDIO 0.4-R3 / PCX 125 + kit, instruments, vehicles. Personal use only. Do not redistribute.\n')
put(P/'SHA256SUMS.txt',''.join(digest((P/n).read_bytes())+'  '+n+'\n' for n in sorted(allowed)))
print(P)
if args.archive:
    dest=args.archive
    dest.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for f in (P/n for n in sorted(allowed|{'SHA256SUMS.txt'})):
            if f.is_file():
                info=zipfile.ZipInfo.from_file(f,f.relative_to(P.parent).as_posix())
                info.create_system=3
                info.external_attr=(0o100755 if f.suffix=='.command' else 0o100644)<<16
                info.compress_type=zipfile.ZIP_DEFLATED
                z.writestr(info,f.read_bytes())
    with zipfile.ZipFile(dest) as z:
        for line in get(P/'SHA256SUMS.txt').splitlines():
            h,n=line.split('  ',1)
            if digest(z.read(P.name+'/'+n))!=h:raise ValueError(n)
        print(len(z.namelist()),dest.stat().st_size)
    with dest.open('rb') as stream:
        check=hashlib.sha256()
        for chunk in iter(lambda:stream.read(1048576),b''):check.update(chunk)
    put(dest.with_suffix('.sha256'),check.hexdigest()+'  '+dest.name+'\n')
