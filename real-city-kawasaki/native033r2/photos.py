"""Pin the 0.3.3-R cameras and force the same world transform for R2."""
from base import HERE,ROOT,W,BASE,D,T,read,write,json,subprocess,sys

def views():
    source=read(ROOT/'native033/verify.py').replace('from build import WORK,HERE,U,D','from base import W as WORK,HERE,BASE as U,D')
    env={'__name__':'fixed'}
    exec(source,env)
    path=env['adapt']('photos')
    R=json.loads(read(T/'points.json'))
    pts=[]
    def add(key,label,eye,target,fov=60,night=False):
        pts.append(dict(key=key,label=label,eye=eye,target=target,fov=fov,world=True,absolute=True,night=night))
    add('corridor','登戸 ｜ 交差点から陸橋・側道まで',[-9751,104,-7290],[-9751,22,-7294],59)
    add('main','登戸交差点 ｜ 直進・右折の分離',[-9771,50,-7295],[-9780,22,-7268],61)
    add('turn','登戸交差点 ｜ 陸橋からの下り',[-9751,25.6,-7286],[-9781,22,-7259],65)
    add('spur','側道 ｜ 一般道と陸橋の接続口',[-9707,52,-7294],[-9720,22,-7315],62)
    add('join','側道 ｜ 津久井道への進入',[-9712,25.8,-7311.5],[-9722,23.7,-7317],73)
    add('span','登戸陸橋 ｜ 直線部と南西側の勾配',[-9692,48,-7317],[-9719,24,-7323],60)
    add('deck','登戸陸橋 ｜ 線路上の走行方向',[-9580.6,31.1,-7439.4],[-9558,29.4,-7461],62)
    add('night','登戸陸橋 ｜ 夜間',[-9751,32,-7280],[-9777,22,-7268],68,True)
    add('seki','堰 ｜ 交差点と橋の取付部',[-7067,58,-6367],[-7089,17,-6389.5],58)
    add('east','堰 ｜ 東から陸橋へ',[-7063,18.55,-6396.2],[-7108,18,-6383.6],68)
    add('west','堰 ｜ 陸橋からの下り',[-7128,19.9,-6378.9],[-7080,17.1,-6394],68)
    add('tama','多摩水道橋 ｜ 交差点俯瞰',[-9271,70,-7624],[-9316.9,24,-7662.3],56)
    add('slope','多摩水道橋 ｜ 陸橋からの縦断',[-9345,28.25,-7638],[-9315,24,-7663],62)
    add('bank','多摩水道橋 ｜ 堤防道路から',[-9338,26.9,-7697],[-9317,24,-7662],61)
    pts.extend(v for v in R if v['key'] in ['plaza','pov','square','north','arcade'])
    write(T/'points.json',json.dumps(pts,ensure_ascii=False,indent=1))
    wait="""      if(['deck','join','turn','slope','east','west','bank','pov'].includes(spec.key)){
        const until=performance.now()+6000
        const occupied=()=>r.streetcars.cars.some(car=>{
          const [x,z]=r.streetcars.point(car,car.s),dx=x-eye.x,dz=z-eye.z
          return Math.abs(axis.x*dz-axis.z*dx)<2.1&&Math.abs(axis.x*dx+axis.z*dz)<car.half+5
        })
        while(occupied()&&performance.now()<until)await tick()
      }
"""
    write(path,read(path).replace('      const fixture=r.shops',wait+'      const fixture=r.shops'))
    return path
if __name__=='__main__':subprocess.run(['node',str(views()),*sys.argv[1:]],cwd=ROOT,check=True)
