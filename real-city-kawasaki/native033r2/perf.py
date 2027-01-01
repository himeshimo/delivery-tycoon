"""Same recording harness, simulation, timestamping, and statistics as 0.3.3-R."""
from base import HERE,W,T,ROOT,read,write,json,sys
import importlib.util,os
def module(name):
    spec=importlib.util.spec_from_file_location(name,ROOT/f'native033r/{name}.py')
    m=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m
def drive(port,tag):
    assert not os.getenv('RC_OPTION')
    assert tag[0] in 'ab' and tag[1] in '123' and len(tag)==2
    assert not (T/(tag+'.json')).exists()
    driver=module('driver')
    driver.W=W
    driver.execute([port,tag,'3'])
def report():
    m=module('metrics')
    m.TEST=T
    m.VERSIONS={'a':'0.3.3-R','b':'0.3.3-R2'}
    d=m.metrics(False)
    write(HERE/'performance.json',json.dumps(d,indent=1,ensure_ascii=False,allow_nan=False)+'\n')
    doc=m.document(d).split('[前回の計測]')[0]
    doc=doc.replace('0.3.3-R　','0.3.3-R2　').replace('(driver.py)','(perf.py)').replace('(metrics.py)','(../native033r/metrics.py)').replace('(metrics.json)','(performance.json)').replace('u は0.3.2-U、v は0.3.3、r は0.3.3-R。','a は0.3.3-R、b は0.3.3-R2。')
    doc+='\n同じPCで複数の作業が進行し、外部負荷は固定していない。GPU占有、読み込み・GCやほかのプロセスの変動も同時に確認する。運転動画の収録と本計測は別にした。\n'
    write(HERE/'performance.md',doc)
    for k,row in zip('ab',d['pairs']['all']):
        print(k,row['n'],row['fps'],row['low'],row['maxMs'],row['over100'],d['launches'][k]['meanMs'],d['launches'][k]['gpu']['busyP50'])
if __name__=='__main__':
    if len(sys.argv)==1:report()
    else:drive(*sys.argv[1:])
