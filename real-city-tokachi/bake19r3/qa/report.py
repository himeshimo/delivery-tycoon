"""Assemble a self-contained offline comparison from three real Edge captures.

Usage: python -B bake19r3/qa/report.py ../../bakeR3/qa
No framework, browser server, third-party Python packages or external assets.
"""
from pathlib import Path
import hashlib
import json
import statistics
import sys

here = Path(__file__).resolve().parent
keys = ('base','full','lite')
titles = {'base':'R2 Gate3', 'full':'R3 ベイク', 'lite':'R3 軽量'}
poses = json.loads((here/'poses.json').read_bytes())
mib = 1024*1024


def check(ok, message):
    if not ok:
        raise ValueError(message)


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def validate(folder):
    reports = {k:json.loads((folder/(k+'.json')).read_bytes()) for k in keys}
    original = reports['base']
    check(original['sha256']=='4209826ab087765e45faf0edd5e4ce9c14843436b69dcb82ef45dcd129016995','wrong R2 Gate3')
    check(reports['full']['sha256']==reports['lite']['sha256'],'R3 build changed between runs')
    for k,r in reports.items():
        check(r['mode']==k and not r['scout'] and not r['issues'],k+' execution')
        check(r['edge']==original['edge'] and r['viewport']==dict(width=1440,height=900),k+' browser')
        check(r['boot']>0 and r['gpuSamples'],k+' boot and GPU samples')
        check([i['id'] for i in r['images']]==[p['id'] for p in poses],k+' camera list')
        for cfg,base,i in zip(poses,original['images'],r['images']):
            tag=cfg['id']+'-'+k
            check(i['size']==[1440,900] and i['camera']==base['camera'] and i['local']==base['local'],tag+' camera')
            check(i['camera'][-1]==61 and all(abs(a-b)<.0001 for a,b in zip(i['local'],[cfg['camera'][n] for n in (0,2,1)])),tag+' pose')
            check(i['credit'] and i['inside'] and not any(i[f] for f in ('low','lost','grade','gl')),tag+' WebGL')
            check(i['gpu']==original['images'][0]['gpu'],tag+' GPU')
            check(i['bake']['ready'] and i['bake']['mode']==k,tag+' bake')
            check(i['triangles']>0 and i['calls']>0,tag+' renders')
            check(digest(folder/'views'/'r3'/(tag+'.jpg'))==i['sha256'],tag+' image')
        check([p['id'] for p in r['pans']]==['gate','lounge'],k+' benchmark titles')
        for p,ms in zip(r['pans'],[20000,10000]):
            check(p['elapsed']>=ms and p['frames']>0 and not(p['grade'] or p['gl']),k+' pan')
        if k!='base':
            maps=r['images'][0]['bake']
            check(maps['gpuBytes']>0 and maps['bytes']>0 and maps['width']>0,k+' maps')
    return reports


def summarize(reports):
    result={'poses':poses,'gpu':reports['base']['images'][0]['gpu'],'edge':reports['base']['edge'],'modes':{}}
    for k,r in reports.items():
        first=r['images'][0]
        before=[row[3] for row in r['gpuSamples'] if row[1]=='launch']
        pans={p['id']:p for p in r['pans']}
        result['modes'][k]={'boot':r['boot'],'jump':first['loaded'],'bytes':first['bake']['bytes'],
            'gpuBytes':first['bake']['gpuBytes'],'html':r['htmlBytes'],'startVRAM':before[-1] if before else None,
            'peakVRAM':max(row[3] for row in r['gpuSamples']),'pans':pans,
            'samples':[[x['calls'],x['triangles']] for x in r['images']]}
    return result


def notes(data,reports):
    rows=['# とかち帯広空港　同一視点の材質・照明比較','','[ベイク比較を開く](ベイク比較.html)','',
          'Windows、Edge '+data['edge']+'、'+str(data['gpu'])+'。1440 × 900、画角61度、初期画質。オフライン。各条件で新しくEdgeを起動し、帯広駅から空港へ移動した。全12地点でカメラ位置、向き、画角、描画解像度の一致、WebGLの状態、36枚の画像のSHA-256を照合した。',
          '','## 同じ視点移動の比較','',
          '搭乗口正面で20秒、待合室で10秒、4秒周期で左右約16度の範囲を見回す。各区間で32フレーム準備し、測定中は画面の読み戻しを行わない。FPSは描画枚数を実時間で割った値。フレーム間隔はブラウザーの描画タイミングで記録。外れ値は除かない。描画呼び出しと三角形は1フレームの平均と最大。',
          '','| 場所 | 条件 | 平均FPS | 中央値 ms | P95 | P99 | 最大 | 50 ms超 | 1秒超 | 呼出 平均 / 最大 | 三角形 平均 / 最大 | JS最大 MiB |',
          '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for loc,title in [('gate','搭乗口'),('lounge','待合室')]:
        for k,v in data['modes'].items():
            p=v['pans'][loc]
            rows.append(f"| {title} | {titles[k]} | {p['fps']:.2f} | {p['p50']:.1f} | {p['p95']:.1f} | {p['p99']:.1f} | {p['max']:.1f} | {p['over50']} | {p['over1000']} | {p['calls']:.1f} / {p['maxCalls']} | {p['triangles']:,.0f} / {p['maxTriangles']:,} | {p['heap']/mib:.1f} |")
    rows+=['','## 読み込みとメモリ','',
        '| 条件 | HTML MiB | 起動 秒 | ジャンプ同期 ms | 移動完了 ms | 追加マップ MiB | ミップ込み推定 MiB | ゲートの全テクスチャ数 | VRAM 起動前 / 最大 MiB | GPU平均 % |',
        '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for k,v in data['modes'].items():
        r=reports[k]
        first=r['images'][0]
        use=[row[2] for row in r['gpuSamples'] if row[1].startswith('pan-')]
        gpu=f'{statistics.mean(use):.1f}' if use else '未測定'
        rows.append(f"| {titles[k]} | {v['html']/mib:.2f} | {v['boot']/1000:.2f} | {first['initial']:.1f} | {v['jump']:.1f} | {v['bytes']/mib:.3f} | {v['gpuBytes']/mib:.2f} | {first['tex']} | {v['startVRAM'] or '未測定'} / {v['peakVRAM']} | {gpu} |")
    rows+=['',
        '- 起動はナビゲーション開始からゲームの操作可能フラグまで。ジャンプ同期は初回の移動処理と描画送出に要した時間。移動完了はジャンプ開始から街区待ちがなくなり、使用画像の準備完了後に3フレーム描画して1画素を読み戻すまでの総時間。端末のファイルキャッシュは維持した。',
        '- R3は同じHTMLに2段階の画像を収録している。追加マップは選択したWebP画像の総バイト数。展開後の推定容量はミップマップも含む。元々両版に共通の画像やGLBはこの2列には含めない。全テクスチャ数は搭乗口に初めて移った直後のThree.jsの登録数。',
        '- NVIDIAのGPU番号0を約0.5秒ごとに監視。VRAMは起動直前の最終サンプルと全検査中の最大値。GPU平均は視点移動中の値。どちらも端末全体の値で、他のアプリも含む。区間差からゲーム単体の消費量や性能の因果関係は断定できない。',
        '- 1条件1回の固定場所の比較。長時間走行の安定性は別途確認が必要。画像の局所的な差には圧縮、画面の時間変化、反射が含まれる。','## 撮影と再現','',
        '| 撮影地点 | ローカル X, 高さ, Z (m) | R2 Gate3 | R3 ベイク | R3 軽量 |',
        '|---|---|---|---|---|']
    for pose in poses:
        links=['[原寸](views/r3/'+pose['id']+'-'+k+'.jpg)' for k in keys]
        rows.append('| '+pose['title']+' | '+', '.join(map(str,pose['camera'][:3]))+' | '+' | '.join(links)+' |')
    rows+=['','### 試遊HTMLのSHA-256','']+[f"- {r['file']}　{r['sha256']}" for k,r in reports.items()]
    return '\n'.join(rows)+'\n'


def generate(folder):
    reports=validate(folder)
    data=summarize(reports)
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    page=(here/'viewer.html').read_text('utf8').replace('__R3_DATA__',payload)
    (folder/'ベイク比較.html').write_bytes(page.encode())
    (folder/'比較結果.md').write_bytes(notes(data,reports).encode())
    print('OK',len(data['poses']),'matching positions, three builds/modes, 36 screenshots, 6 pans.')
    for k,v in data['modes'].items():
        print(k,'jump',round(v['jump']),'ms, peak VRAM',v['peakVRAM'],'MiB, FPS',
              {key:round(p['fps'],1) for key,p in v['pans'].items()})


if __name__=='__main__':
    generate(Path(sys.argv[1]).resolve())
