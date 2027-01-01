"""Build the performance appendix from checked-in local measurements."""
from pathlib import Path
from statistics import mean
from hashlib import sha256
import json

root = Path(__file__).resolve().parent
mib = 1 << 20
out = []


def read(name):
    return json.loads((root / (name + '.json')).read_bytes())


def put(line=''):
    out.append(line)


def table(headers, rows):
    put()
    put('| ' + ' | '.join(headers) + ' |')
    put('|' + '---|' * len(headers))
    for values in rows:
        assert len(values) == len(headers)
        put('| ' + ' | '.join(map(str, values)) + ' |')
    put()


def f(v):
    return f'{v:.1f}'


def resources(name, stage, rows):
    return [name, stage, len(rows), f(mean(i[1] for i in rows)), max(i[1] for i in rows),
            max(i[3] for i in rows), f(mean(i[5] for i in rows)), f(max(i[5] for i in rows)),
            max(i[6] for i in rows)]


def frame(name, r):
    return [name, f(r['seconds']), f(r['distance']), f"{r['fps']:.3f}", f(r['p50']), f(r['p95']),
            f(r['p99']), f(r['max']), r['over50'], r['over1000'], f(r['heap'][1] / mib)]


def geometry(name, r):
    return [name, r['rendered'], f(r['calls']), r['peakCalls'], round(r['triangles']),
            r['peakTri'], r['peakGeo'], r['peakTex'], max(r['programs']),
            ', '.join(map(str, r['grades'])), r['missing']]


def clean(n):
    return f'{n:.2f}'


def phases(name, r):
    return [name, *(f(t['max']) for t in r['phases']), r['maxQueue'],
            r['after']['commits'] - r['before']['commits'], r['longTasks'],
            r['longest'][0][1] if r['longest'] else 0]


def transfer(name, r):
    def aggregate(*keys):
        entries = [r['transfers'][k] for k in keys if k in r['transfers']]
        return str(sum(m['n'] for m in entries)) + ' / ' + clean(max(m['max'] for m in entries))
    return [name, aggregate('park'), aggregate('bufferData'), aggregate('deleteBuffer'),
            aggregate('texImage2D', 'texSubImage2D', 'texStorage2D', 'compressedTexImage2D'),
            aggregate('deleteTexture'), aggregate('compileShader'), aggregate('linkProgram'),
            r['drops'], f(r['maxDrop'] / mib)]


if __name__ == '__main__':
    old=read('previous')
    new=read('release')
    tests=[('0.1.9-R','previous'),('0.1.9-R2','release')]
    if (root/'fixedNew-system.json').exists() and (root/'fixedOld-system.json').exists():
        tests.extend([('R固定','fixedOld'),('R2固定','fixedNew')])
    runs, machine, slow=[],[],[]
    assert old['sha256']=='ea026d16f449ac162e3155c237c84120694c51ec000a7056620faddc76748eb2'
    assert new['sha256']==sha256((root.parent/'REAL-CITY-TOKACHI-0.1.9-R2.html').read_bytes()).hexdigest()
    for name,key in tests:
        d=read(key)
        assert d['edge']==old['edge'] and d['viewport']==old['viewport']
        assert not d['errors'] and not d['requests']
        assert d['sha256']==(old if key in ('previous','fixedOld') else new)['sha256']
        stats=read(key+'-system')
        machine.append(resources(name,'起動前',stats['before']))
        for i,r in enumerate(d['runs']):
            label=name+(' 再走' if i else '')
            assert not any((r['lost'],r['missing'],r['low'],r['error'])) and r['cab']
            assert r['gpu']==old['runs'][0]['gpu']
            runs.append((label,r))
            t=stats['before'][-1][0]+r['sinceLaunch']/1000
            segment=[v for v in stats['includingBoot'] if t<=v[0]<=t+r['seconds']]
            machine.append(resources(label,'走行',segment))
            if r['worst']:
                e=r['worst'][0]
                win=[v for v in segment if abs(v[0]-t-e[0]/1000)<1.8]
                vals=[f(mean(v[k] for v in win)) if win else '—' for k in (5,1)]
                slow.append([label,e[1],e[2],e[3],e[5],e[7],e[8],e[9],e[10],*vals])
    put('# TOKACHI 0.1.9-R2　等速走行の計測')
    put()
    put('Windows、GeForce RTX 4060、Edge '+new['edge']+'、1360 × 768。通常画質、通信を切った独立ブラウザー。両版とも帯広駅を起点に国道236号経由、運転席、1倍速。初回300秒、同一ページで起点へ戻って90秒。実時間で計測し、フレームの間引きや外れ値の削除は行っていない。走行距離は実際に進んだ区間。空港までの経路検査とは別の試験。')
    if len(tests)>2:
        put('固定は別起動で自動画質変更を止め、両版の初期設定を維持した短時間比較。')
    put()
    put('## フレーム間隔')
    table(['版','秒','距離m','平均FPS','中央値ms','P95','P99','最大ms','50ms超','1秒超','JS最大MiB'],[frame(*r) for r in runs])
    for label,r in runs:
        if 'R2' not in label:continue
        goals=[('平均60 FPS',r['fps']>=60),('P99 16.7 ms以下',r['p99']<=16.700001),('50 ms超なし',not r['over50']),('1秒超なし',not r['over1000'])]
        put('- '+label+'　'+'、'.join(k+(' 達成' if ok else ' 未達') for k,ok in goals)+'。')
    put()
    put('## PC全体の負荷')
    table(['版','期間','標本数','GPU平均%','最大%','VRAM最大MiB','CPU平均%','最大%','RAM最大MiB'],machine)
    put('約1秒間隔のWindowsシステム時間と nvidia-smi の観測値。起動前の負荷を併記し、他アプリは停止させていない。ゲーム単体の占有率は分離できない。ドライバやOSのキャッシュ状態も同一とは限らない。')
    put()
    fixed=[(label,r.get('timing')) for label,r in runs if r.get('timing')]
    if fixed:
        put('## 初期画質固定・描画時間の追加計測')
        rows=[]
        for label,t in fixed:
            for k,stage in [('gpu','GPUコマンド区間'),('submit','CPU側の送出')]:
                r=t[k]
                if r:
                    rows.append([label,stage,r['count'],f(r['median']),f(r['p95']),f(r['max']),t['disjoint'],t['pending']])
        table(['版','観測区間','標本数','中央値ms','P95','最大ms','無効検出','未回収'],rows)
        put('画質段0の60秒走行で8描画に1回、南武のポスト処理を含むシーン描画に対して EXT_disjoint_timer_query_webgl2 と performance.now で非同期計測。GPUはコマンド間の経過時間で、他コンテキストによる待機も含み得る。CPU側は送出中の待機を含む。フレーム全体、運転席の重ね描き、HUDはこの区間外。無効な未回収クエリは破棄し、結果を待ってフレームを止めない。')
        put()
    put('## CPUで計時した各工程の最大値（ms）')
    table(['版','移動','街区','地形等','設備','描画送出','残処理','計測外','最大待ち数','街区追加','長タスク数','最長ms'],[phases(*r) for r in runs])
    put('同一行内でも各列の最大を記録したフレームは異なる。描画送出はWebGL呼び出しを含むCPU側の経過時間。計測外にはフレームの間の待ち時間も含まれる。')
    put()
    put('## 50 ms超が発生した走行の最長フレーム')
    table(['版','地点m','最大ms','待ち数','街区','設備','描画送出','残処理','計測外','CPU%','GPU%'],slow)
    put('CPUとGPUはフレーム終了前後1.8秒以内の標本の平均。同期は起動時刻と観測間隔からの概算。時間の重なりだけでは停止の原因を確定できない。')
    put()
    put('## 描画と読み込み')
    table(['版','描画数','呼出平均','最大','三角形平均','最大','形状最大','画像最大','シェーダー最大','自動画質段','街区欠け'],[geometry(*r) for r in runs])
    table(['版','退避','頂点等','解放','画像','画像解放','コンパイル','リンク','ヒープ減少回数','最大減少MiB'],[transfer(*r) for r in runs])
    put('退避からリンクまでは回数 / 最長ms。ヒープは前フレームから1 MiB超減少した回数を数えた。GCを直接計時した数値ではない。画質段は0が標準で1は間接陰影を休止、2は解像度も調整。')
    pix=read('pixels')
    assert pix['sha256']==new['sha256'] and not pix['errors']
    put()
    put('## 同じ画面での描画省略の検証')
    table(['視点','無効時の三角形','有効時の三角形','最大色差 / 255','色差4超の画素数'],[[r['name'],r['all'],r['reduced'],r['peak'],r['changed']] for r in pix['points']])
    put('新旧版間の画像比較とは別に、R2で川崎由来の3処理を無効・有効に切替。カメラと粒子ノイズの位相を固定して同一時点のRGBを比較。画像読み戻しは走行計測に含めない。')
    put()
    put('実行は十勝のルートから python -B perf19r2/monitor.py 旧HTML previous 300 90 と python -B perf19r2/monitor.py 新HTML release 300 90。固定比較は環境変数 FIXED_QUALITY=1 で fixedOld と fixedNew。node perf19r2/passes.cjs 新HTML の後に python -B perf19r2/report.py で再集計する。記録を保持する場合は別コピーを使う。')
    (root/'README.md').write_bytes(('\n'.join(out)+'\n').encode())
