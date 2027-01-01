"""Use the same R integration tests without replacing earlier measurements."""
import argparse,subprocess
from pathlib import Path
from acquire import HERE,WORK

def adapt(key):
    source={'controls':'native032/play.cjs','bridge':'native032r/cross-run.cjs','local':'native032/profile.cjs'}[key]
    s=(HERE.parent/source).read_text('utf8')
    s=s.replace("require('../native031/test.cjs')","require('../../../native031/test.cjs')")
    old='../work/'+source.split('/')[0]+'/tests'
    assert s.count(old)==1
    s=s.replace(old,"../tests")
    if key=='local':
        s=s.replace("'../native031/spots.json'","'../../../native032/scenes.json'").replace("'../native031/position.js'","'../../../native031/position.js'")
        a=s.index('Object.entries({station:spots.station')
        b=s.index(')){',a)
        s=s[:a]+"""Object.entries({station:spots.station,road:spots.road,inside:['登戸改札','登戸','jr',-2.05,-17.9,0,.02,6.4],wide:spots.station,ride:spots.road,shuku:spots.shuku,post:['川崎宿河原郵便局','宿河原','jr',-59.65,-2.8,-2.685,-.07,-.42],grocery:['まいばすけっと','宿河原','jr',-29.25,-18.1,2.855,-.06,-.42]}"""+s[b:]
    if key=='controls':
        marker=' results.requests=run.requests.size'
        assert s.count(marker)==1
        s=s.replace(marker,""" results.assets=await p.evaluate(async()=>{
   const labels=['JP','KR','SC'],fonts=[]
   for(const lang of labels){
     const family='Noto Sans '+lang
     const selected=await document.fonts.load('700 100px "' + family + '"')
     fonts.push([family,selected.length,selected.every(f=>f.status==='loaded')])
   }
   const r=window.RC031,s=window.rcDistrict.signs
   return {fonts,interfaces:[s.fronts.length,s.poles.length,s.blades.length,s.atlas],
    rooms:r.shops.inlaid.map(t=>t.brand),grade:r.current().grade,shadow:r.post.shading,
    revision:r.THREE.REVISION,prep:r.renderer.rcPreparation}
 })
 assert.ok(results.assets.fonts.every(([,count,ok])=>count>0&&ok))
 assert.deepEqual(results.assets.interfaces,[7,4,2,'ready'])
 assert.deepEqual(results.assets.rooms.sort(),['lawson','mybasket','shukupost'])
"""+marker)
    dest=WORK/'runs'/(key+'.cjs')
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(s,encoding='utf8',newline='\n')
    return dest
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('suite',choices=['bridge','controls','walking','profile','local'])
    p.add_argument('port',type=int,default=9053,nargs='?')
    a=p.parse_args()
    if a.suite=='walking':
        args=['native031/test/walk.cjs','--port='+str(a.port),'--name=walk032u','--routes=jr,west,north,shuku','--fast']
    elif a.suite=='profile':
        args=['native032/profile.cjs',str(a.port),'updateU','360']
    elif a.suite=='local':
        args=[adapt('local'),str(a.port),'district-'+str(a.port),'360']
    else:args=[adapt(a.suite),str(a.port)]
    subprocess.run(['node',*args],cwd=HERE.parent,check=True)
