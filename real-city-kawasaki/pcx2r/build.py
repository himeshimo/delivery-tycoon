"""Assemble the personal trial from a hash-verified PCX.2. No Studio inputs are edited."""
from pathlib import Path
import argparse,hashlib,zipfile,shutil
src=Path(__file__).resolve().parent
B=src.parent/'work/pcx2/REAL-CITY-0.4-PCX.2'
P=src.parent/'work/pcx2r/REAL-CITY-0.4-PCX.2-R-camera'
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
if sha((B/'SHA256SUMS.txt').read_bytes())!='6b718539e8395183bc827979cc82a8b482280afbc73abe02cfe634b66b547a53':
    raise ValueError('Restore the PCX.2 personal release before building')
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
for n in ['pcx.js','profiles.mjs','dynamics.mjs','rear.js','ride-audio.js','ride.js','course.js','camera-bank.js']:
    dest=A/'vehicle'/n
    names.add(dest.relative_to(P).as_posix())
    put(dest,get(src/n))
put(P/'city/course.html',sub(get(B/'city/course.html'),'</title>',
    '</title><link rel="icon" href="./favicon.svg" type="image/svg+xml">'))
names.add('city/course.html')
w=get(B/'city/app/walker.js')
w=sub(w,'Math.abs(this.pace) * dt * 0.7','Math.abs(scooter.drive.distance) * 0.7')
w=sub(w,'(fast * dt) / 0.12), 1, 40)','(fast * dt) / 0.12), 1, this.riding ? 64 : 40)')
w=sub(w,'this.avatar.update(dt,0,true,0,scooter.seat,null,false,scooter.grips);',
    'if(!scooter.riderHidden)this.avatar.update(dt,0,true,0,scooter.seat,null,false,scooter.grips);')
put(A/'walker.js',w)
views=sub(get(B/'city/app/views.js'),'return {film,focus,reset,toggle,','return {mode:()=>mode,film,focus,reset,toggle,')
views=sub(views,'camera.rotateZ(w.lean*.17)','camera.rotateZ(cameraRoll(w.lean,.17))')
put(A/'views.js',"import {cameraRoll} from './vehicle/camera-bank.js'\n"+views)
# Web Storage is scoped by origin, including the port. Keep the launchers stable.
put(P/'serve.py',sub(get(B/'serve.py'),"p.add_argument('--port',type=int,default=0)",
                       "p.add_argument('--port',type=int,default=9104)"))
main=get(B/'city/app/main.js')
main=sub(main,'const dt = Math.min(0.1, (now - last) / 1000);',
    'const dt = Math.min(view==="walk"&&walker.riding ? .25 : .1, Math.max(0,(now-last)/1000));')
main=sub(main,'    vehicle.time=START+clock;', '    vehicle.time=START+clock;\n    vehicle.riderHidden=rcViews?.mode()==="driver";')
main=sub(main,'scooter: walker.riding ? walker.pace : null','scooter: null')
main=sub(main,'!walker.ride ? listen()','!walker.ride && sound.ready ? listen()')
main=sub(main,'rideKit?.update(view==="walk"?rcViews.api.state().mode:"other",now);post.render()',
    'post.render();rideKit?.update(view==="walk"?rcViews.mode():"other",now)')
main=sub(main,' if(new URLSearchParams(location.search).has(\'playtest\'))window.RideKit',
    ' rideKit.mirrors.town=town\n if(new URLSearchParams(location.search).has(\'playtest\'))window.RideKit')
main=sub(main,'  light.update(clock, world.rotation.y);',
    '  camera.rcRiding=view==="walk" && walker.riding;\n  light.update(clock, world.rotation.y);')
put(A/'main.js',main)
visibility=get(B/'city/app/visibility.js')
visibility=sub(visibility,' return (time,turn)=>{',' return (time,turn)=>{\n  let scheduled=false')
visibility=sub(visibility,'   s.shadow.needsUpdate=due','''   // Keep the nearest map live. Spread the outer updates across frames.
   if(camera.rcRiding && due && !force){
    const age=time-s.last,delta=camera.position.distanceToSquared(s.eye)
    const jump=delta>4*d*d || 1-Math.abs(camera.quaternion.dot(s.rot))>.01
    if(!jump && (age<[0,.105,.30,.65][i]&&delta<d*d || scheduled&&age<[0,.17,.40,.85][i])){
     s.shadow.needsUpdate=false
     continue
    }
    scheduled=true
   }
   s.shadow.needsUpdate=due''')
put(A/'visibility.js',visibility)
for n in ['city/index.html','Start-Windows.bat','Start-Mac.command']:
    (P/n).write_bytes((B/n).read_bytes().replace(b'0.4-PCX.2',b'0.4-PCX.2-R'))
put(P/'README.txt',get(src/'README.md'))
put(P/'CREDITS.txt',get(B/'CREDITS.txt')+'\n'+'PCX.2-R uses the same synthesized sources with adaptive control and original Studio files.')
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
            if set(z.namelist())!={P.name+'/'+n for n in names|{'SHA256SUMS.txt'}}:raise ValueError('file set')
            if z.read(P.name+'/SHA256SUMS.txt')!=(P/'SHA256SUMS.txt').read_bytes():raise ValueError('output manifest')
            if not (z.getinfo(P.name+'/Start-Mac.command').external_attr>>16)&0o111:raise ValueError('launcher')
            for n,h in checks.items():
                if sha(z.read(P.name+'/'+n))!=h:raise ValueError(n)
        print(args.zip.stat().st_size,len(names)+1)
        digest=hashlib.sha256()
        with args.zip.open('rb') as f:
            for block in iter(lambda:f.read(1<<20),b''):digest.update(block)
        put(args.zip.with_suffix('.sha256'),digest.hexdigest()+'  '+args.zip.name+'\n')
print(P)
