"""Summarize every measured leg. Keep traces, decoded geodata and frames outside Git."""
from pathlib import Path
from build import WORK,HERE,D
from statistics import mean
import json,math,hashlib
T=WORK/'tests'
def load(name,p=T):return json.loads((p/(name+'.json')).read_text('utf8'))
def save(path,data):path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def metrics():
    old=[];new=[]
    cases={}
    ref=None
    for label in ['u2','u1','v2','v3','v4','u3']:
        data=load(label)
        assert not data['video'] and not data['errors'] and len(data['runs'])==(9 if label=='v3' else 3)
        dest=cases[label]=dict(readyMs=data['readyMs'],runs=[])
        for n,row in enumerate(data['runs']):
            cfg=row['setup']
            ref=ref or cfg
            assert all(cfg[k]==ref[k] for k in ['shadows','size','grade','gpu','heading','pitch','fov'])
            assert cfg['grade']==0 and cfg['shadows'] and row['mode']=='driver' and row['riding']
            assert 160<=row['observedM']<162 and row['side']<.1
            dt=row['intervals']
            low=1000/mean(sorted(dt,reverse=True)[:math.ceil(.01*len(dt))])
            assert abs(low-row['stats']['low'])<.0001
            dest['runs'].append(dict(m=round(row['observedM'],3),frames=len(dt),fps=round(1000/mean(dt),2),low=round(low,2),
              maxMs=round(max(dt),1),over100=sum(t>100 for t in dt),heap=round(row['monitor']['after']['JSHeapUsedSize']/1048576,1),
              groups=row['last']['geometries'],textures=row['last']['textures'],air=row['air'],stall=row['stall'],stepM=round(row['worstY'],4),
              render=round(row['totals']['post']['mean'],2),busy=round(row['monitor']['mainBusyPct'],2)))
            if n<3:(old if label.startswith('u') else new).append(dt)
    def pool(v):
        allframes=sum(v,[])
        N=math.ceil(.01*len(allframes))
        return dict(frames=len(allframes),fps=round(1000/mean(allframes),2),low=round(1000/mean(sorted(allframes,reverse=True)[:N]),2),maxMs=round(max(allframes),1),over100=sum(t>100 for t in allframes))
    pairs={s:[pool(k[::3] if s=='first' else [v for i,v in enumerate(k) if i%3] if s=='repeat' else k) for k in [old,new]] for s in ['first','repeat','all']}
    worst=load('v2')['runs'][2]
    trace=[{key:p[key] for key in ['i','m','ms','post','walker','town','land','streetcars','shops','forest','programs','geometries','textures']} for p in worst['worst'] if abs(p['i']-worst['idx'])<=2]
    dims={k:ref[k] for k in ['shadows','size','grade','gpu','heading','pitch','fov']}
    return dict(browser=data['browser'],settings=dims,cases=cases,pairs=pairs,trace=trace)
def summary():
    out=metrics()
    test=load('controls')
    assert not test['errors'] and test['ride']>5 and test['lift']>.1
    keys='ground district free wide driver follow map north south night shuku arcade hall'.split()
    addr={k:test['states'][k]['address'] for k in keys}
    assert '宿河原' in addr['shuku'] and '登戸' in addr['ground'] and test['states']['map']['mapOpen']
    out['controls']={'addresses':addr,'drive':test['ride'],'lift':test['lift']}
    out['walks']={}
    for k in ['jr','west','north','shuku']:
        rep=load(('' if k=='jr' else k+'-')+'report',WORK.parent/'native031/walk033')
        assert rep['success'] and not rep['external'] and not rep['errors']
        out['walks'][k]={key:rep[key] for key in ['distance','checks']}
    b=load('cross-run')
    h,r=b['setup'],b['result']
    assert h['dead']+h['gates']+len(h['nearCrossings'])==0 and r['shared']>0 and r['maxGap']<.2
    out['bridge']=dict(segments=h['lanes'],deck=h['crossingHeight'],rail=h['rail'],shared=r['shared'],gap=r['maxGap'],travel=r['travel'],other=r['carEnd']-r['carStart'])
    a,b=[load(t) for t in ['r','u']]
    assert a['setup']==b['setup'] and not a['errors'] and not b['errors']
    delta=0
    for shot in load('points'):
        q,v=[s['views'][shot['key']] for s in [a,b]]
        for prop in ['eye','axis']:delta=max(delta,max(abs(n-m) for n,m in zip(q[prop],v[prop])))
        assert q['grade']==v['grade']==0 and q['fov']==v['fov']==shot['fov'] and q['shadow'] and v['shadow']
        assert q['night']==v['night']==shot['night']
        if shot.get('room'):assert q['roomFetched'] and v['roomFetched']
    assert delta<1e-7
    out['comparison']=dict(count=len(load('points')),delta=delta)
    for key in ['weave','field','grade','package-check']:
        out[key]=load(key,WORK)
        out[key].pop('examples',None)
    for k in ['unclipped','building-audit']:
        raw=load(k,WORK)
        out[k]={loc:{a:val for a,val in info.items() if a not in ('lines','top')} for loc,info in raw['regions'].items()}
    assert raw['source']==hashlib.sha256((D/'app/data/network.bin').read_bytes()).hexdigest()
    film=load('drive')
    assert film['video'] and not film['errors'] and film['runs'][0]['observedM']>=160
    out['movie']={**film['movie'],'meters':film['runs'][0]['observedM']}
    save(HERE/'results.json',out)
    print('Controls, station walking, bridge, matched views, drive',out['comparison'],out['movie'])
if __name__=='__main__':summary()
