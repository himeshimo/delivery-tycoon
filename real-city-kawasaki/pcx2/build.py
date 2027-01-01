"""Assemble the personal trial from a hash-verified PCX.1. No Studio inputs are edited."""
from pathlib import Path
import argparse,hashlib,zipfile,shutil
src=Path(__file__).resolve().parent
B=src.parent/'work/native04pcx/REAL-CITY-0.4-PCX.1'
P=src.parent/'work/pcx2/REAL-CITY-0.4-PCX.2'
A=P/'city/app'
args=argparse.ArgumentParser()
args.add_argument('--zip',type=Path)
args.add_argument('--quick',action='store_true')
args=args.parse_args()
def get(p):return p.read_text(encoding='utf-8-sig')
def put(p,s):
    b=s.encode('utf8')
    if not p.exists() or p.read_bytes()!=b:p.write_bytes(b)
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(s,a,b):
    if s.count(a)!=1:raise ValueError(a)
    return s.replace(a,b)
names=set()
for line in get(B/'SHA256SUMS.txt').splitlines():
    h,n=line.split('  ',1)
    if not (B/n).resolve().is_relative_to(B) or not (P/n).resolve().is_relative_to(P):raise ValueError(n)
    names.add(n)
    dest=P/n
    if args.quick and dest.exists() and not args.zip:continue
    b=(B/n).read_bytes()
    if sha(b)!=h:raise ValueError(n)
    if n in ['README.txt','CREDITS.txt','city/index.html','city/app/main.js','city/app/walker.js','city/app/vehicle/pcx.js']:continue
    if not dest.is_file() or sha(dest.read_bytes())!=h:
        dest.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(B/n,dest)
for n in ['pcx.js','dynamics.mjs','rear.js','ride-audio.js','ride.js','course.js']:
    dest=A/'vehicle'/n
    names.add(dest.relative_to(P).as_posix())
    put(dest,get(src/n))
put(P/'city/course.html',get(src/'course.html'))
names.add('city/course.html')
w=get(B/'city/app/walker.js')
w=sub(w,'const vehicle=await loadPCX(), BASE=vehicle.base;','export const vehicle=await loadPCX();')
w=sub(w,'this.riding = on;','this.riding = on;\n    vehicle.drive.reset();vehicle.contact.grade=0;')
w=w[:w.index('    const top = (slow ?')] + '''    vehicle.control(this,dt,ahead,right,slow,brake);
    const v=Math.abs(this.pace);
''' + w[w.index('    // 見回していなければ'):]
w=sub(w,'const ROLL = 0.24;', 'const ROLL = 0.095;')
w=sub(w,'      this.#collide();','''      this.#collide();
      if(this.riding){
        const dir=this.pace<0?-1:1;
        const dx=dir*.63*Math.sin(this.face),dz=dir*.63*Math.cos(this.face)
        const probe=this.body.set(at.x+dx,at.y+.5,at.z+dz);
        const curb=Math.max(this.ground(probe.x,probe.z),solid.floor(probe.x,probe.z,at.y+.32));
        if(curb>at.y+ROLL&&curb<at.y+.33||solid.push(probe,.33)>.001){
          at.x=x;at.z=z;this.pace=velocity.x=velocity.z=0;this.braking=true;
        }
      }''')
put(A/'walker.js',w)
main=get(B/'city/app/main.js')
main=sub(main,'import { Walker }','import {setupRide} from "./vehicle/ride.js";\nimport { Walker,vehicle }')
main=sub(main,'let rcViews = null;','let rcViews = null,rideKit=null;')
main=sub(main,'    walker.update(dt, now);','    vehicle.time=START+clock;\n    walker.update(dt, now);')
main=sub(main,'  if(!rcWarmup)post.render();','  if(!rcWarmup){rideKit?.update(view==="walk"?rcViews.api.state().mode:"other",now);post.render()}')
main=sub(main,'window.RCViews = rcViews.api','''window.RCViews = rcViews.api
 rideKit=setupRide({walker,bike:vehicle,world,camera,renderer,scene,sound,streetcars,terrain})
 if(new URLSearchParams(location.search).has('playtest'))window.RideKit=Object.assign(rideKit,{places,sound,setSound})''')
main=main.replace('Math.abs(walker.pace)*3.6','Math.abs(vehicle.drive.speed)*3.6')
main=sub(main,'#sound, #change-sound','#sound, #change-sound, #noise')
put(A/'main.js',main)
for n in ['city/index.html','Start-Windows.bat','Start-Mac.command']:
    (P/n).write_bytes((B/n).read_bytes().replace(b'0.4-PCX.1',b'0.4-PCX.2'))
put(P/'README.txt',get(src/'README.md'))
put(P/'CREDITS.txt',get(B/'CREDITS.txt')+'\n'+get(src/'SOUND.md'))
if not args.quick or args.zip:
    checks={n:sha((P/n).read_bytes()) for n in sorted(names)}
    put(P/'SHA256SUMS.txt',''.join(h+'  '+n+'\n' for n,h in checks.items()))
    if args.zip:
        with zipfile.ZipFile(args.zip,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
            for n in sorted(names|{'SHA256SUMS.txt'}):
                info=zipfile.ZipInfo.from_file(P/n,P.name+'/'+n)
                info.create_system=3
                info.external_attr=(0o100755 if n.endswith('.command') else 0o100644)<<16
                info.compress_type=zipfile.ZIP_DEFLATED
                z.writestr(info,(P/n).read_bytes())
        with zipfile.ZipFile(args.zip) as z:
            for n,h in checks.items():
                if sha(z.read(P.name+'/'+n))!=h:raise ValueError(n)
        print(args.zip.stat().st_size,len(names)+1)
        put(args.zip.with_suffix('.sha256'),sha(args.zip.read_bytes())+'  '+args.zip.name+'\n')
print(P)
