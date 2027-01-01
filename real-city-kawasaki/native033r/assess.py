"""Only publish numerical regression aggregates. Screenshots, vehicle traces and video stay local."""
from build import W,HERE,read,write
import json,sys,math,statistics
T=W/'tests'
def get(k,d=T):return json.loads(read(d/(k+'.json')))
def views():
    a,b=get('r'),get('u')
    assert a['setup']==b['setup'] and not a['errors'] and not b['errors']
    delta=0
    poses=get('points')
    for shot in poses:
        q,v=[s['views'][shot['key']] for s in (a,b)]
        for prop in ['eye','axis']:delta=max(delta,max(abs(n-m) for n,m in zip(q[prop],v[prop])))
        assert q['grade']==v['grade']==0 and q['fov']==v['fov']==shot['fov'] and q['shadow'] and v['shadow']
        assert q['night']==v['night']==shot['night']
        if shot.get('room'):assert q['roomFetched'] and v['roomFetched']
    assert len(poses)==30 and delta<1e-7
    return dict(count=len(poses),delta=delta)
def routes(k):
    row=get(k)
    assert not row['errors'] and row['setup']['grade']==0 and row['setup']['shadows']
    keep=['ok','air','off','wheel','error','maxY','light','seconds','metres','progress','max']
    out={key:row[key] for key in keep}
    ms=row['ms'];n=math.ceil(len(ms)*.01)
    out.update(fps=round(1000/statistics.mean(ms),2),maxMs=round(max(ms),2),low=round(1000/statistics.mean(sorted(ms,reverse=True)[:n]),2),over100=sum(x>100 for x in ms))
    if k.startswith('endurance'):
        t=0;out['stalls']=[];out['frames']=len(ms)
        for dt in ms:
            t+=dt
            if dt>100:out['stalls'].append([round(t,1),round(dt,1)])
        out.update(memory=row['mem'],peakHeap=max(t['heap'] for t in row['mem']))
    else:out.update({i:row[i] for i in ['film','close','minGap','braking']})
    return out
def regression():
    test=get('controls')
    assert not test['errors'] and test['ride']>5 and test['lift']>.1
    keys='ground district free wide driver follow map north south night shuku arcade hall'.split()
    addr={k:test['states'][k]['address'] for k in keys}
    assert '宿河原' in addr['shuku'] and '登戸' in addr['ground'] and test['states']['map']['mapOpen']
    out={'controls':{'addresses':addr,'drive':test['ride'],'lift':test['lift']},'walks':{}}
    for k in ['jr','west','north','shuku']:
        r=get(('' if k=='jr' else k+'-')+'report',W.parent/'native031/walk033r')
        assert r['success'] and not r['external'] and not r['errors']
        out['walks'][k]={key:r[key] for key in ['distance','checks']}
    b=get('cross-run')
    h,r=b['setup'],b['result']
    assert h['dead']+h['gates']+len(h['nearCrossings'])==0 and r['shared']>0 and r['maxGap']<.2
    out['bridge']=dict(segments=h['lanes'],deck=h['crossingHeight'],rail=h['rail'],shared=r['shared'],gap=r['maxGap'],travel=r['travel'],other=r['carEnd']-r['carStart'])
    out['comparison']=views()
    out['seki']={k:routes(k) for k in ['nw-se','e-w','se-e','w-nw']}
    assert all(v['ok'] and v['light']==0 and v['air']==v['off']==0 for v in out['seki'].values())
    out['long']=routes('endurance')
    if (T/'endurance-after.json').exists():
        out['longAfter']=routes('endurance-after')
        assert out['longAfter']['ok'] and out['longAfter']['metres']>2850 and out['longAfter']['air']==0
    if (T/'endurance-joined.json').is_file():
        out['longJoined']=routes('endurance-joined')
        q=out['longJoined']
        assert q['ok'] and q['metres']>2850 and q['air']==0
    assert out['long']['ok'] and out['long']['metres']>2850
    assert out['long']['air']==0
    assert all(test['states'][k]['mode']==k for k in keys[:6])
    for k in ('package-check','pack'):out[k]=get(k,W)
    write(HERE/'checks.json',json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    print('Regression:',out['comparison'],out['bridge'],out['long']['metres'])
if __name__=='__main__':
    if len(sys.argv)==1:regression()
    elif sys.argv[1]=='views':print(views())
    else:
        for k in sys.argv[1:]:
            q=routes(k)
            print(k,{p:v for p,v in q.items() if p!='memory'})
