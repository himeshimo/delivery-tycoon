"""Run one fixed test matrix against a local release. Servers on random loopback ports close on exit."""
from pathlib import Path
import contextlib,os,subprocess,sys,urllib.request,json
from driver import W,ROOT,execute
from metrics import metrics,HERE,document,check
from build import write
ORDER='r5 u5 v5 u6 v6 r6 v7 r7 u7'.split()

@contextlib.contextmanager
def serve(relative):
    proc=subprocess.Popen([sys.executable,'-B','native031/serve.py','--root',str(relative),
                           '--port','0','--no-open'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
    try:
        url=proc.stdout.readline().strip().split()[-1]
        assert url.startswith('http://127.0.0.1:')
        yield url
    finally:
        if proc.poll() is None:proc.terminate()
        proc.wait()

def drive(release):
    assert not os.getenv('RC_OPTION')
    with contextlib.ExitStack() as stack:
        links={k:stack.enter_context(serve(root)) for k,root in
               [('u','work/native032u/fused'),('v','work/native033/fused'),('r',release/'city')]}
        assert b'noSignPrep' in urllib.request.urlopen(links['r']+'app/main.js',timeout=10).read()
        for label in ORDER:
            port=links[label[0]].rstrip('/').split(':')[-1]
            for ext in ('.json','-gpu.csv'):
                if (W/'tests'/(label+ext)).exists():raise FileExistsError(label+ext)
            print('Launch',label,flush=True)
            execute([port,label,'3'])

def report():
    d=metrics(False,[5,6,7])
    base=json.loads((HERE/'metrics.json').read_bytes())
    for key in ['settings','browser','versions']:check(d[key]==base[key],key)
    check(d['order']==ORDER,'launch sequence')
    doc=document(d).replace('登戸南側の固定走行試験','配布候補と旧2版の交互走行試験').replace('(metrics.json)','(final.json)')
    doc=doc.split('今回の計測中はv1')[0].rstrip()+'\n\n'+(
        '看板用の描画プログラムを事前準備する配布候補で、各版が各巡の1・2・3番目に一度ずつ来るように再測定した。'
        '試験中の外部GPU負荷は制御できない。試験中は3版を固定。試験後に配布物で更新したゲームファイルは登戸の計測区間から離れた幹線道路5か所の路面データ2点（network.bin、field.bin）。[最終の路面と実走](README.md) は別集計。[先の27走](metrics.md) と [補足9走](release.md) は別集計。'
        '測定手順は [final.py](final.py)。集計だけ再生成するには `python -B native033r/final.py`。\n')
    write(HERE/'final.md',doc)
    write(HERE/'final.json',json.dumps(d,ensure_ascii=False,allow_nan=False,indent=1)+'\n')
    for i,key in enumerate('uvr'):
        q=d['pairs']['all'][i]
        print(key,q['fps'],q['low'],q['maxMs'],q['over100'],d['launches'][key]['meanMs'],d['launches'][key]['gpu']['busyP50'])

if __name__=='__main__':
    if len(sys.argv)==2:drive(Path(sys.argv[1]).resolve())
    report()
