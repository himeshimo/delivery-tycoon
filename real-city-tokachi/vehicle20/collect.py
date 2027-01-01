"""Import only automated measurements. Exclude host paths and browser state."""
from pathlib import Path
import json,hashlib,re,sys
from shutil import copyfile

root=Path(__file__).resolve().parents[1]
dst=root/'vehicle20/results'
qa=Path(sys.argv[1])
dst.mkdir(exist_ok=True)
def read(file):return file.read_text('utf-8-sig')
def load(file):return json.loads(read(file))
def digest(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def write(file,obj):
    text=json.dumps(obj,ensure_ascii=False,indent=2)+'\n'
    if re.search(r'Users[\\/]|[a-zA-Z]:\\|127\.0\.0\.1|file://',text):raise ValueError(file)
    (dst/file).write_bytes(text.encode())
def check(flag,label):
    if not flag:raise ValueError(label)
trial=root/'REAL-CITY-TOKACHI-0.2.0.html'
before=qa/'pass1.html'
middle=qa/'pass2.html'
# The first pass used identical movement code. Check that only responsive CSS
# changed in pass 2. The last pass primes vehicle shaders before boot.
def scripts(file):
    return re.sub(r'<style>.*?</style>', '', read(file),flags=re.S)
check(scripts(before)==scripts(middle),'unexpected pass 2 diff')
delta=scripts(trial)
delta=delta.replace('stage, gradually, !TABLET && !!post','stage, gradually').replace('load(stage,gradually,precompile)','load(stage,gradually)')
delta=re.sub(r' // Submit the original Studio paint.*?Rail20\.prime\(\)\);\n }\n','',delta,flags=re.S)
delta=re.sub(r'function prime\(\)\{\n if\(!ready\(\)\).*?\n}\nreturn \{choices,step,visit,leave,action,prime,','return {choices,step,visit,leave,action,',delta,flags=re.S)
check(scripts(middle)==delta,'unexpected pass 3 diff')
versions=[digest(p) for p in (before,middle,trial)]
results={'versions':versions,'tests':{}}
for k in 'airport roads land cuts levels stairs junctions gate3 seats boarding transfer gates movement address rail'.split():
    stage=2 if k=='gates' else 0
    d=qa/('final' if stage else 'test')
    s=load(d/(k+'.status'))
    check(s['code']==0 and s['sha256']==versions[stage],k)
    results['tests'][k]=dict(stage=stage+1,code=s['code'],log=digest(d/(k+'.log')))
for k in ('boarding','transfer','airport','stairs'):
    results[k]=load(qa/'test'/(k+'.log'))
results['routes']=load(qa/'test/roads.log')['results']
for key,stage in [('pilot',1),('release',2)]:
    for kind in ('off','on'):
        p=(qa if stage==1 else qa/'final')/(kind+'.json')
        record=load(p)
        check(record['sha256']==versions[stage] and record['vehicles']==kind,'incompatible benchmark')
        write(key+'-'+kind+'.json',record)
for kind in ('on','off'):
    f='probe-'+kind+'.json'
    if (qa/'final'/f).exists():write(f,load(qa/'final'/f))
if '--pre' not in sys.argv:
    ride=load(qa/'final/qa/ride.json')
    write('ride.json',ride)
write('checks.json',results)
print(versions[-1],len(results['tests']),'checks')
