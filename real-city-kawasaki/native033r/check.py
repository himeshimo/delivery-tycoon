"""Reuse the original 033 controls, matched-view and physical walking tests with isolated outputs."""
from build import HERE,W,ROOT,D,read,write
import subprocess,sys,shutil,json
TEST=W/'tests'
RUN=W/'runs'
for path in (TEST,RUN):path.mkdir(exist_ok=True,parents=True)
def harness():
    source=read(ROOT/'native033/verify.py').replace('walk033','walk033r').replace('import WORK,HERE,U,D','import W as WORK,HERE,U,D')
    # The old adapter is evaluated with this version's directory, not the previous output tree.
    env={'__name__':'comparison'}
    exec(source,env)
    return env
def newviews():
    arr=[]
    def add(k,title,eye,aim,fov=63,night=False):
        arr.append(dict(key=k,label=title,eye=eye,target=aim,fov=fov,world=True,absolute=True,night=night))
    add('seki','堰 ｜ 交差点全体',[-7067,58,-6367],[-7089,17,-6389.5],58)
    add('east','堰 ｜ 東側から陸橋へ',[-7063,18.55,-6396.2],[-7108,18,-6383.6],68)
    add('west','堰 ｜ 陸橋からの下り',[-7128,19.9,-6378.9],[-7080,17.1,-6394],68)
    add('se','堰 ｜ 南東側から',[-7069.6,18.6,-6361],[-7096.8,18,-6397.1],68)
    add('nw','堰 ｜ 北西側から',[-7108,18.4,-6416.5],[-7077,18,-6373.5],68)
    add('afterDark','堰 ｜ 夜間の交差点',[-7063,18.55,-6396.2],[-7108,18,-6383.6],68,True)
    return arr
def capture(port,tag,subset=None):
    env=harness()
    script=env['adapt']('photos')
    # Traffic remains live. Wait for a gap instead of rendering from inside a passing car.
    marker='      const fixture=r.shops'
    wait="""      if(['deck','deckLight','ramp','nw'].includes(spec.key)){
        const until=performance.now()+15000
        const occupied=()=>r.streetcars.cars.some(car=>{
          const [x,z]=r.streetcars.point(car,car.s),dx=x-eye.x,dz=z-eye.z
          return Math.abs(axis.x*dz-axis.z*dx)<2.6&&Math.abs(axis.x*dx+axis.z*dz)<car.half+9
        })
        while(occupied()&&performance.now()<until)await tick()
      }
"""
    assert read(script).count(marker)==1
    write(script,read(script).replace(marker,wait+marker))
    poses=TEST/'points.json'
    items=newviews()+json.loads(read(poses))
    write(poses,json.dumps(items,ensure_ascii=False,indent=2))
    cmd=['node',str(script),str(port),tag]
    if subset:cmd.append(subset)
    subprocess.run(cmd,check=True,cwd=ROOT)
def run(mode,port,extras):
    if mode=='photos':capture(port,*extras)
    elif mode=='motion':
        script=RUN/'motion.cjs'
        base=read(ROOT/'native033/drive.cjs')
        rec=base[base.index('function recorder('):base.index('let movie')].replace('recorder(cdp)','recorder(cdp,label)').replace('91,maxWidth','88,maxWidth').replace("'18','-movflags'","'21','-movflags'").replace("cdp.on('Page.screencastFrame',e=>{","const onframe=e=>{").replace(" })\n return {\n   start:"," }\n cdp.on('Page.screencastFrame',onframe)\n return {\n   start:").replace("assert(times.length>=20)","cdp.off('Page.screencastFrame',onframe);assert(times.length>=20)")
        write(script,read(HERE/'motion.cjs')+'\n'+rec)
        subprocess.run(['node',str(script),port,*extras],cwd=ROOT,check=True)
    else:harness()['run'](mode,port,extras)
if __name__=='__main__':run(sys.argv[1],sys.argv[2],sys.argv[3:])
