"""Prove origins, track changes and flag missing assets. No media or source is exported."""
from build import work, base, digest, pin
from pathlib import Path
import json, statistics, sys, re
def measure():
    root=work/'fused'
    src=work/'ref'
    baseline=work/'baseline'
    tests=work/'tests'
    group={}
    missing=[]
    for f in sorted(src.rglob('*')):
        if not f.is_file():continue
        name=f.relative_to(src).as_posix()
        if not (root/name).is_file():missing.append(name);continue
        a=digest(f)
        b=digest(root/name)
        if a!=b:
            group[name]={'original':a,'fused':b}
    excluded={'train-nambu-v0.2.2.mp3','train-yokosuka-v1.0.0.mp3'}
    assert set(missing)<=excluded,missing
    assert all(not (root/f).exists() for f in excluded)
    critical='walker solid ground cars fleet gates escalators crossings signals rails catenary surface scenery traffic bake post'.split()
    same=[f.name for f in sorted((src/'app').glob('*.js')) if 'app/'+f.name not in group]
    for filename in critical:
        if (src/f'app/{filename}.js').is_file():assert filename+'.js' in same,filename
    def count(path):return sum(f.is_file() for f in path.rglob('*'))
    report={'upstream':pin,'excluded':sorted(excluded),'files':{'upstream':count(src)-len(missing),'fused':count(root),'identical':count(src)-len(group)-len(missing)},'edited':group,'uneditedJS':same}
    def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
    routes={}
    for path in sorted((work/'walk-check').glob('*report.json')):
        r=read(path)
        assert r['success'] and not r['external'] and not r['errors'],path
        routes[r['routeName']]={k:r[k] for k in ['distance','frames','checks','maxFrameMove','events','success','fast']}
    assert set(routes)=={'jr','west','north','shuku'}
    report['walk']=routes
    report['controls']=read(tests/'8932-play.json')
    assert not report['controls']['errors']
    report['frames']={}
    reference=None
    for port in [8930,8932]:
        result=read(tests/f'{port}-run.json')
        assert not result['errors']
        data=result['samples']
        if not reference:reference=data
        match={}
        for name,s in data.items():
            if name in reference:
                diff={k:round(max(abs(a-b) for a,b in zip(reference[name][k],s[k])),6) for k in ['eye','axis']}
                assert s['size']==reference[name]['size'] and s['fov']==reference[name]['fov'] and s['grade']==0 and s['shading']
                match[name]=dict(diff,eyeTarget=s['eye'],forward=s['axis'],fov=s['fov'],size=s['size'],cars=s['cars'])
                if 'perf' in s:
                    perf=s['perf']
                    match[name]['measurements']={k:v for k,v in perf.items() if k!='frames'}
                    match[name]['n']=len(perf['frames'])
        report['frames'][str(port)]={'startup':result['startup'],'browser':result['browser'],'gpu':data['station']['gpu'],'locations':match,'requests':result['requests'],'errors':result['errors']}
    profile=read(tests/'8932-profile.json')
    report['profile']={k:statistics.median(a[k] for a in profile) for k in ('render','interval','calls','triangles')}
    print(report['files'],report['profile'])
    for n in match:
        d=match[n]
        print(n,d['eye'],d['axis'],d.get('measurements',{}))
    for port in (8930,8932):
        p=tests/f'repeat-{8933 if port==8932 else port}-run.json'
        if p.is_file():
            doc=read(p)
            report['frames'][str(port)]['repeat']={k:{n:v for n,v in s['perf'].items() if n!='frames'} for k,s in doc['samples'].items() if 'perf' in s}
    (base/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
if __name__=='__main__':
    measure()
