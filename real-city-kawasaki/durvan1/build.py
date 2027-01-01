"""Versioned overlays. No copying personal city or PCX resources into Pages."""
from pathlib import Path
import hashlib, shutil, argparse, re, json, subprocess
import brand, sound

here=Path(__file__).resolve().parent
root=here.parent
private=root/'work/pcx2r/REAL-CITY-0.4-PCX.2-R-camera'
destination=root/'work/durvan1/REAL-CITY-0.4-DURVAN.1'
webbase='a9147f09db2f5ab6c17dd1c8f518bfa895e28ddc'
version='0.4-DURVAN.1'
glbhash='864f12f71f9b76da6c1eb4c9c99830e8fc92e6e70172487736f0f33a3359d933'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def read(f):
    return f.read_text('utf-8-sig')
def save(f,s):
    with f.open('w',encoding='utf-8',newline='\n') as h:
        h.write(s.rstrip()+'\n')
def patch(f,*pairs):
    data=read(f)
    for old,new in pairs:
        if old not in data: raise ValueError((f,old))
        data=data.replace(old,new)
    save(f,data)

def rear_guard(app):
    # Keep the existing city signals/gates and PCX corridors. Apply their
    # same-level rear braking check around a DURVAN outside those zones too.
    patch(app/'main.js',
          ('const rcCorridors=', 'const vanReach=[0,0,Infinity]\nconst rcCorridors='),
          ("if(view==='walk' && walker.riding) for(const area of rcCorridors){",
           """if(view==='walk' && walker.riding && vehicle.van){
    streetcars.rcRear=rearRoom(streetcars,walker,vanReach)
  }else if(view==='walk' && walker.riding) for(const area of rcCorridors){"""))

def adapt(city,van,public):
    app=city/'app'
    v=app/'vehicle'
    if sha(van)!=glbhash:raise ValueError('Expected the reviewed full Studio DURVAN')
    shutil.copyfile(van,v/'DURVAN.glb')
    for name in ['van.js','fleet.js','selector.js','cockpit.js','van-drive.mjs','rear.js']:
        shutil.copyfile(here/name,v/name)
    for name in ['camera-bank.js','ride.js','course.js','ride-audio.js']:
        shutil.copyfile(root/'pcx2r'/name,v/name)
    sound.apply(v)
    patch(v/'course.js',("import {loadPCX} from './pcx.js'","import {getVehicle} from './fleet.js'"),
          ('await loadPCX()','await getVehicle()'),
          ('document.body.append(renderer.domElement)',"""bankPanel.hidden=!!bike.van
document.querySelector('aside small').textContent='REAL CITY　/　'+bike.label+'　専用試験路'
document.body.append(renderer.domElement)"""))
    patch(v/'ride.js',("import * as T", "import {selector} from './selector.js'\nimport * as T"),
          ('const mirrors=new','let mirrors=new'),
          ('const d=bike.drive',"""let d=bike.drive
  w.rcTraffic=streetcars
  const mirrorSets=new Map([[bike,mirrors]])
  const vanKey=selector(panel,btn,w,()=>bike,next=>{
    const newSet=mirrorSets.get(next)||new RearViews(next.bike,next.drive.spec.mirrors)
    mirrorSets.set(next,newSet)
    mirrors.update(renderer,scene,performance.now(),'off',d,camera)
    newSet.town=mirrors.town
    bike.pause=false
    w.selectVehicle(next)
    bike=next;bike.pause=true
    d=api.drive=bike.drive;mirrors=api.mirrors=newSet
    lastY=null;scan=surfaceAt=-1
  })"""),
          ("if(!w.riding||e.altKey", """if(w.riding&&bike.van&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['KeyJ','KeyK','KeyY','KeyO','KeyI'].includes(e.code)){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.type==='keydown'&&!e.repeat)vanKey(d,e.code)
      return
    }
    if(!w.riding||e.altKey"""),
          ("?settings.quality:'off',d)","?settings.quality:'off',d,camera)"))
    patch(app/'walker.js',
          ('import { loadPCX } from "./vehicle/pcx.js";\nexport const vehicle=await loadPCX();',
           '''import {getVehicle} from "./vehicle/fleet.js";
import {vanBlocked} from "./vehicle/van-drive.mjs";
export let vehicle=await getVehicle();'''),
          ('  mount(on) {','''  selectVehicle(next) {
    const riding=this.riding;
    if(riding)this.mount(false);
    if(this.scooter)this.world.remove(this.scooter.root);
    this.scooter=null;
    vehicle=next;
    if(riding){this.mount(true);this.pitch=next.pitch}
  }
  mount(on) {'''),
          ('this.helmet = helmet();\n      this.avatar.wear(this.helmet.root);','if(!this.helmet){this.helmet=helmet();this.avatar.wear(this.helmet.root)}'),
          ('this.scooter.root.visible = this.helmet.root.visible = on;',
           'this.scooter.root.visible=on;this.helmet.root.visible=on&&!vehicle.van;'),
          ('if(this.riding){\n        const dir=', '''if(this.riding&&vehicle.van){
        if(vanBlocked(this,x,z)){
          at.x=x;at.z=z;this.pace=velocity.x=velocity.z=0;this.braking=vehicle.drive.braking=true;
        }
      }else if(this.riding){
        const dir='''),
          ('this.solid.floor(x,z,at.y+.24)','this.solid.floor(x,z,at.y+(scooter.van?.35:.24))'))
    main=app/'main.js'
    patch(main,('vehicle.riderHidden=rcViews','vehicle.riderHidden=!!vehicle.van||rcViews'),
          ('map.update(p, walker.yaw);','map.update(p, walker.yaw);walker.rcCockpitMap=map;'),
          ('rcViews?.film(dt, now);','rcViews?.film(dt, now);\n    if(walker.riding&&vehicle.van)walker.avatar.root.visible=false;'),
          ("'降りる':'PCX 125'","'降りる':vehicle.label"),
          ("+' km/h':'徒歩'","+' km/h'+(vehicle.van?'　'+vehicle.drive.gear:''):'徒歩'"))
    save(main,re.sub(r'"([^"\n]*)PCX 125([^"\n]*)"',r'"\1"+vehicle.label+"\2"',read(main)))
    patch(main,('walker.update(dt, now);','''walker.update(dt, now);
    if(walker.riding&&vehicle.van){
      const label='走行　'+Math.round(Math.abs(vehicle.drive.speed)*3.6)+' km/h　'+vehicle.drive.gear;
      const status=rcEl('travel');
      if(status.textContent!==label)status.textContent=label;
    }'''),('camera.rcRiding=view===', '''const inVan=view==="walk"&&walker.riding&&vehicle.van&&rcViews?.mode()==="driver";
  if(!!inVan!==document.body.classList.contains("van-driver"))document.body.classList.toggle("van-driver",!!inVan);
  camera.rcRiding=view==='''))
    views=app/'views.js'
    if public:
        save(views,"import {cameraRoll} from './vehicle/camera-bank.js'\n"+read(views).replace("camera.rotateZ(w.lean*.17)","camera.rotateZ(cameraRoll(w.lean,.17))"))
        patch(v/'ride.js',('real-city:kawasaki:ride:2','delivery-tycoon:kawasaki:ride:pcx2r'))
    patch(views,('w.riding?5.8:4.2','w.riding?(w.scooter.van?6.6:5.8):4.2'),
          ('    if(transition>0){','''    const cabin=w.riding&&w.scooter.van&&mode==='driver'
    const clip=cabin?.04:.2
    if(camera.near!==clip){camera.near=clip;camera.updateProjectionMatrix()}
    if(cabin)transition=0
    if(transition>0){'''))
    for page in ['index.html','course.html']:
        html=city/page
        data=read(html).replace('0.4-PCX.2-R',version).replace('PCX 125','車両')
        if public:
            data=data.replace('?v=pcx2r','?v=durvan1')
            extra={p:p+'?v=durvan1' for p in ['./app/vehicle/'+n for n in ['ride.js','pcx.js','ride-audio.js','rear.js','course.js']]+['./app/rc-shops.js']}
            data=data.replace('"three":',json.dumps(extra)[1:-1]+',\n  "three":',1)
            data=data.replace('src="app/plaza-vehicles.js"','src="app/plaza-vehicles.js?v=durvan1"')
        save(html,data)
    rear_guard(app)
    brand.apply(city,public)
    if public:
        for p in list(v.glob('*.js'))+[app/'walker.js']:
            if '.mjs' in read(p):save(p,read(p).replace('.mjs','.module.js'))
        src=v/'van-drive.mjs'
        save(v/'van-drive.module.js',read(src).replace('.mjs','.module.js'))
        src.unlink()

def manifest(path):
    rows=[sha(f)+'  '+f.relative_to(path).as_posix() for f in sorted(path.rglob('*'),key=lambda x:x.as_posix())
          if f.is_file() and f.name not in ['.gitattributes','SHA256SUMS.txt']]
    save(path/('docs/SHA256SUMS.txt' if (path/'docs').is_dir() else 'SHA256SUMS.txt'),'\n'.join(rows))
    print(len(rows),'files',sum(f.stat().st_size for f in path.rglob('*') if f.is_file()),'bytes')

def build():
    p=argparse.ArgumentParser()
    p.add_argument('studio_glb',type=Path)
    p.add_argument('--public',type=Path,help='clean publish/kawasaki root with kawasaki-web')
    p.add_argument('--quick',action='store_true',help='reapply overlay to existing personal staging')
    args=p.parse_args()
    if args.public:
        repo=args.public.resolve()
        def git(*args):return subprocess.check_output(['git','-C',str(repo),*args]).decode().strip()
        if git('rev-parse','HEAD')!=webbase or git('branch','--show-current')!='publish/kawasaki' or git('status','--porcelain'):
            raise ValueError('Use a clean publish/kawasaki checkout at '+webbase)
        site=repo/'kawasaki-web'
        adapt(site,args.studio_glb,True)
        manifest(site)
        return
    index=private/'SHA256SUMS.txt'
    if sha(index)!='376185c6a05603d35e92020f0c5008c5c45297cd969923251e812a0e011b1f97':raise ValueError('Unexpected personal source')
    if not args.quick:
        for line in read(index).splitlines():
            h,name=line.split('  ',1)
            if sha(private/name)!=h:raise ValueError(name)
            target=destination/name
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(private/name,target)
    else:
        for name in ['app/walker.js','app/main.js','app/views.js','app/plaza-vehicles.js','index.html','course.html']:
            shutil.copyfile(private/'city'/name,destination/'city'/name)
    for name in ['serve.py','Start-Mac.command','Start-Windows.bat']:
        f=destination/name
        s=read(private/name).replace('9104','9105').replace('0.4-PCX.2-R',version)
        f.write_bytes((s.replace('\n','\r\n') if name.endswith('bat') else s).encode())
    adapt(destination/'city',args.studio_glb,False)
    if (here/'PLAY.md').exists():save(destination/'README.txt',read(here/'PLAY.md'))
    save(destination/'CREDITS.txt',read(private/'CREDITS.txt')+'\n\n'+read(here/'BRAND.md'))
    if not args.quick:manifest(destination)
if __name__=='__main__':build()
