"""The extra release run is reported separately to avoid substituting favorable timings."""
from metrics import metrics,HERE,VERSIONS,check
from build import read,write
import json
def main():
    base=json.loads(read(HERE/'metrics.json'))
    d=metrics(False,[4])
    for field in ['browser','settings','versions']:
        check(d[field]==base[field],field)
    lines=['# 看板事前準備前の配布候補での補足走行','',
        '[主比較](metrics.md) の後に堰の前後車間処理を加えた。補足走行では看板の描画準備を追加する前の試遊版と旧2版を1起動ずつ、初回と再走2本で比較した。実行順は '+' → '.join(d['order'])+'。主比較の各9走を保持し、この小標本は別集計とした。版間で等しいのはブラウザー・画質・経路・操作条件であり、他アプリの負荷やGPUの待ち時間は制御していない。','',
        'u4 は0.3.2-U、v4 は0.3.3、r4 は0.3.3-R。終了ヒープは3走のJSHeapUsedSize平均。GPUは起動と切り替えを含むPC全体の標本。','',
        '| 版 | 起動秒 | 平均FPS | 1% Low | 最大ms | 100 ms超 | 終了ヒープMiB | GPU使用率中央値 | 最大VRAM MiB |',
        '|---|---:|---:|---:|---:|---:|---:|---:|---:|']
    for i,(k,v) in enumerate(VERSIONS.items()):
        launch=d['launches'][k]
        gpu=launch['gpu']
        q=d['pairs']['all'][i]
        lines.append(f"| {v} | {launch['meanMs']/1000:.2f} | {q['fps']} | {q['low']} | {q['maxMs']} | {q['over100']} | {q['heap']} | {gpu['busyP50']}% | {gpu['peakMiB']} |")
    lines+=['','| 走行 | 距離m | FPS | 1% Low | 最長ms | 地点m | 100 ms超 | 非接地 |','|---|---:|---:|---:|---:|---:|---:|---:|']
    for label in d['order']:
        for i,r in enumerate(d['cases'][label]['runs'],1):
            lines.append(f"| {label}-{i} | {r['m']} | {r['fps']} | {r['low']} | {r['maxMs']} | {r['maxAtM']} | {r['over100']} | {r['air']} |")
    lines+=['','[初回・再走・同時間の集計と最長フレーム前後の記録](release.json)。同じ計測用スクリプトで任意の版を繰り返すには [再試験手順](README.md) を参照。']
    write(HERE/'release.json',json.dumps(d,ensure_ascii=False,indent=1)+'\n')
    write(HERE/'release.md','\n'.join(lines)+'\n')
    print(*lines[7:10],sep='\n')
if __name__=='__main__':main()
