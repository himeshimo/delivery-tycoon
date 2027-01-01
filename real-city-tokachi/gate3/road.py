"""Summarize the unmodified R2 benchmark. Use a separate work directory for raw logs."""
from pathlib import Path
from statistics import mean
import sys
import json

root = Path(__file__).resolve().parents[1]
directory = root/'gate3'
if len(sys.argv)==2:
    for dst,src in [('road.json','candidate.json'),('road-system.json','candidate-system.json')]:
        (directory/dst).write_bytes((Path(sys.argv[1])/src).read_bytes())


def load(p):
    return json.loads(p.read_bytes())


pairs = [('追加前R2',root/'perf19r2/release'),('搭乗口3詳細版',directory/'road')]
texts = []
worst = []
load_rows = []
summary = []
for title,stem in pairs:
    report = load(stem.with_suffix('.json'))
    status = load(stem.with_name(stem.name+'-system.json'))
    assert not report['fixed'] and not report['requests'] and not report['errors']
    assert report['viewport']=={'width':1360,'height':768}
    assert len(report['runs'])==2
    for i,r in enumerate(report['runs']):
        label = title+(' 再走' if i else ' 初回')
        assert r['seconds']>=(90 if i else 300) and not r['lost'] and not r['error'] and not r['missing']
        peak = r['heap'][1]/1048576
        texts.append(f"| {label} | {r['seconds']:.1f} | {r['distance']:.1f} | {r['fps']:.1f} | {r['p50']:.1f} | {r['p95']:.1f} | {r['p99']:.1f} | {r['max']:.1f} | {r['over50']} | {r['over1000']} | {peak:.1f} |")
        if r['worst']:
            w = r['worst'][0]
            worst.append('| '+label+' | '+' | '.join(str(round(x,1)) for x in w[1:11])+' |')
        t0 = status['before'][-1][0]+r['sinceLaunch']/1000
        ss = [s for s in status['includingBoot'] if t0<=s[0]<t0+r['seconds']]
        cpu,gpu = [mean(row[j] for row in ss) for j in (5,1)]
        load_rows.append(f"| {label} | {len(ss)} | {cpu:.1f} | {gpu:.1f} | {max(s[3] for s in ss)} | {max(s[6] for s in ss)} | {r['peakCalls']} | {r['peakTri']:,} | {r['maxQueue']} |")
        if title=='搭乗口3詳細版':
            flags = [k for k,v in [('平均60 FPS以上',r['fps']>=60),('P99が16.7 ms以下',r['p99']<=16.7),('50 ms超なし',not r['over50']),('1秒超なし',not r['over1000'])] if not v]
            summary.append('- '+label+'で未達の項目は'+'、'.join(flags)+'。' if flags else '- '+label+'は全4項目に到達。')

rows = [
'# 搭乗口3詳細版　市街地の走行試験',
'',
'Windows、GeForce RTX 4060、Edge 159.0.4402.78、1360 × 768。通信を切り、通常画質、運転席、国道236号経由で帯広駅から1倍速走行。初回300秒、同じタブで起点に戻って90秒。実時間で走った距離を記録した。空港への到着試験と[搭乗口正面の試験](README.md)は別に行っている。',
'',
'| 版 | 秒 | 距離 m | 平均FPS | 中央値 ms | P95 | P99 | 最大 ms | 50 ms超 | 1秒超 | 最大JS MiB |',
'|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
*texts,'',*summary,'',
'## 負荷の内訳',
'',
'| 版 | 標本数 | CPU平均 % | GPU平均 % | VRAM最大 MiB | RAM最大 MiB | 最大描画呼出 | 最大三角形数 | 最大街区待ち |',
'|---|---:|---:|---:|---:|---:|---:|---:|---:|',
*load_rows,'',
'遅いフレームのうち各走行で最も長い1件を示す。単位は時間がms、距離がm。50 msを超えなかった走行は掲載しない。',
'',
'| 版 | 距離 | 全体 | 街区待ち数 | 移動 | 街区 | 地形等 | 設備 | 描画送出 | その他 | 計測外 |',
'|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
*worst,'',
'CPU・GPU・メモリはPC全体の約1秒ごとの観測。起動前の負荷、描画キャッシュ、他アプリの状態は同一にはできない。描画送出には待ち時間も含まれる。計測外は次のフレームを待った時間などで、直ちにGPUやGCが原因とは判定できない。空港設備の表示範囲外での測定なので、設備追加と走行時間差の因果も断定しない。',
'',
'## 計測記録',
'',
'[追加前R2の走行](../perf19r2/release.json) ／ [旧PC負荷](../perf19r2/release-system.json) ／ [今回の走行](road.json) ／ [今回のPC負荷](road-system.json)',
'',
'十勝版直下でPowerShellから実行。計測用の新しい作業先を使い、追加前と同じ測定器をコピーする。試遊ページはEdgeで動作し、PC全体の負荷採取にはnvidia-smiを使用する。',
'',
'```powershell',
'New-Item -ItemType Directory ../road-gate3',
'Copy-Item -LiteralPath perf19r2/monitor.py,perf19r2/bench.cjs -Destination ../road-gate3',
'python -B ../road-gate3/monitor.py REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html candidate 300 90',
'python -B gate3/road.py ../road-gate3',
'```','']
(directory/'road.md').write_bytes(('\n'.join(rows)).encode())
print('\n'.join(texts+worst+load_rows))
