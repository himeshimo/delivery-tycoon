"""Publish both the release test and the prewarm investigation. Run after monitor.py."""
from hashlib import sha256
from report import read, f, out, root, put, table, frame, phases, resources, geometry, transfer, mib

old, trial, final, extra = [read(k) for k in ('previous','candidate','release','control')]
exams = [read(k+'-inspect') for k in ('previous','candidate','release')]
assert final['sha256'] == sha256((root.parent/'REAL-CITY-TOKACHI-0.1.9-R.html').read_bytes()).hexdigest()
assert len(final['runs']) == 2
for drive, detail in zip([old,trial,final],exams):
    assert drive['sha256'] == detail['sha256']
    assert drive['edge'] == detail['edge'] == final['edge']
    assert not (drive['errors'] or detail['errors'] or drive['requests'] or detail['requests'])
    assert drive['viewport'] == detail['viewport'] == final['viewport']
    for r in drive['runs']:
        assert r['cab'] and not (r['low'] or r['error'] or r['lost'] or r['missing'])
        assert r['gpu'] == old['runs'][0]['gpu']
first, replay = final['runs']
rows = [('旧版',old['runs'][0]),('変更前',trial['runs'][0]),('試遊版',first),
        ('旧版・再走',extra['runs'][1]),('変更前・再走',trial['runs'][1]),('試遊版・再走',replay)]
put('# 0.1.9-R 最終試遊版の実測')
put()
put('「旧版」は0.1.9、「変更前」は0.1.9-Rの空港シェーダー準備を変える前、「試遊版」が今回の配布HTML。'
    '同じWindows PC、RTX 4060、Edge '+final['edge']+'、1360×768、通常画質、オフライン。'
    '起点は帯広駅、国道236号経由の等速自動走行、運転席。5分後に同じ起点から90秒再走。'
    '旧版の再走は別起動の90秒直後。走行試験は空港までの距離の一部で、3経路の接続検査とは別。')
put()
put('## 走行の安定性')
table(['版','秒','到達m','FPS','中央ms','P95','P99','最大ms','50 ms超','1秒超','JS最大MiB'],[frame(*r) for r in rows])
for tag,r in [rows[2],rows[-1]]:
    goals = [('平均60 FPS以上',r['fps']>=60),('P99 16.7 ms以下',r['p99']<=16.700001),
             ('50 ms超なし',not r['over50']),('1秒超なし',not r['over1000'])]
    put('- '+tag+'　'+'、'.join(k+(' 達成' if ok else ' 未達') for k,ok in goals)+'。')
put()
ref=old['runs'][0]
put(f"5分間の旧版との差は平均 {first['fps']-ref['fps']:+.2f} FPS、P99 {first['p99']-ref['p99']:+.1f} ms、"
    f"最大 {first['max']-ref['max']:+.1f} ms、50 ms超 {first['over50']-ref['over50']:+} 回。"
    "これは同日測定の差。旧版の発表時に記録された7,250.3 msの原因を、この比較だけから特定することはできない。")
put()
put('## マシン全体の状態')
sysrows=[]
for key,label,doc in [('previous','旧版',old),('candidate','変更前',trial),('release','試遊版',final),('control','旧版短縮',extra)]:
    s=read(key+'-system')
    last=doc['runs'][-1]
    end=s['before'][-1][0]+last['sinceLaunch']/1000+last['seconds']+3
    sysrows += [resources(label,'起動前',s['before']),resources(label,'起動・等速走行',[r for r in s['includingBoot'] if r[0]<=end])]
table(['版','時点','標本数','GPU平均%','最大%','VRAM最大MiB','CPU平均%','最大%','RAM最大MiB'],sysrows)
put('Windowsと nvidia-smi の約1秒間隔の値。物理メモリ使用量はシステム全体。基準時刻と計測開始にずれがあるため区間境界は概算。'
    '他のアプリを止めず、起動前GPU使用率やメモリに差がある。ドライバのキャッシュも固定していない。'
    'このため数値差の全てを実装修正による効果とは判定しない。'
    '変更前の再走で見られたPC全体の終了待ちは[調査経過](README.md)に記録した。')
put()
from statistics import mean
overlaps=[]
for key,tag in [('previous','旧版'),('candidate','変更前'),('release','試遊版'),('control','旧版短縮')]:
    sampling=read(key+'-system')
    for j,r in enumerate(read(key)['runs']):
        base=sampling['before'][-1][0]+r['sinceLaunch']/1000
        clock=[x for x in sampling['includingBoot'] if base < x[0] < base+r['seconds']]
        def near(e):
            return [a for a in clock if abs(a[0]-base-e[0]*.001) < 1.8]
        windows=[near(e) for e in r['worst'] if near(e)]
        overlaps.append([tag+(' 再走' if j else ''),len(clock),sum(x[5]>=95 for x in clock),len(windows),
                         sum(mean(x[5] for x in w)>=95 for w in windows),
                         *(f(mean(x[q] for x in windows[0])) if windows else '—' for q in (5,1))])
put('### 長いフレームとPC全体の負荷の重なり')
table(['版','標本数','CPU 95%以上','長いフレーム抽出数','95%以上と重複','最長付近CPU%','同GPU%'],overlaps)
put('各走行の50 ms超から長い順に最大16件を取り出し、フレーム終了前後1.8秒以内の標本を平均。起動前の最終標本とブラウザー起動後の経過時間から対応を近似した。'
    '試遊版の5分間にはCPU使用率95%以上の標本が23件あり、長かった16件中12件で窓平均が95%以上。旧版5分間では該当なし。'
    'これは同時発生の記録。アプリ別のCPU内訳はなく、他アプリとゲームの寄与率は分からない。'
    'フレーム間隔とは別に、試遊版で最長1,120 msの Long Task が記録されたため、秒単位の停止リスクが消えたとは判断できない。')
put()
put('## 走行の内訳')
table(['版','描画数','呼出平均','最大','三角形平均','最大','形状最大','画像最大','シェーダー最大','自動画質段','街区欠け'],[geometry(*r) for r in rows])
table(['版','移動','街区','地形等','設備','描画呼出','残処理','計測外','最大待ち件数','街区追加','長タスク数','最長ms'],[phases(*r) for r in rows])
put('各時間列は工程ごとの最大ms。同じフレームの合計ではない。描画呼出はCPUでの送出時間で、GPU内部の所要時間とは異なる。')
put()
for name,r in [rows[2],rows[-1]]:
    if r['worst']:
        when,x,total,q,step,tile,other,facility,submit,tail,gap,drop,*_=r['worst'][0]
        put(f'- {name}の最長は開始{when/1000:.2f}秒後、{x} m付近の{total} ms。移動{step}、街区{tile}、地形等{other}、設備{facility}、'
            f'描画呼出{submit}、その他{tail}、計測外{gap} ms。街区待ちは{q}件。JSヒープの直前からの減少は{drop/mib:.1f} MiB。')
    v=r['final']['visibility']
    c=r['final']['cache']
    put(f"- {name}で前回と同じ転送を{v['reused']-r['initial']['visibility']['reused']:,}回省略。"
        f"積算{(v['savedBytes']-r['initial']['visibility']['savedBytes'])/mib:.1f} MiB。破棄待ち最大{c['peakRetiring']/mib:.1f} MiB、解放最大{c['maxReleaseMs']:.2f} ms。")
table(['版','街区退避','バッファ転送','破棄','画像転送','画像破棄','コンパイル','リンク','ヒープ減少回','最大減少MiB'],[transfer(*r) for r in rows])
put('API欄は呼出数 / 最長ms。ヒープ減少回は1 MiB超。転送の省略は処理量の積算で、常駐メモリの削減量とは異なる。')
put()
put('## 空港への切り替え')
put()
put('走行測定とは別の新しいブラウザーで、駅前、空港駐車場、1〜3階と搭乗橋、再び駅前の順に移動し、繰り返した。'
    '地点を選んで最初のフレームを受け取るまでを計測。各地点につき最低48フレームを取り、描画数は最後の18フレームの中央値。')
before, candidate, accepted=[d['terminal'] for d in exams]
data=[]
for i,r in enumerate(accepted[1:9],1):
    assert r['index']==before[i]['index']==candidate[i]['index']==accepted[i+9]['index']
    data.append([r['name'],f(before[i]['first']),f(candidate[i]['first']),f(r['first']),
                 f(r['peaks']['facility']),f(r['peaks']['submit']),r['calls'],r['triangles'],
                 f(accepted[i+9]['first']),f(accepted[i+9]['max'])])
table(['地点','旧ms','変更前','試遊版','設備最大','描画呼出最大','呼出','三角形','再訪','再訪最大'],data)
put('駐車場の初回選択では、事前準備前の描画呼出が最大901.3 ms、設備が122.5 ms。'
    '試遊版で空港用の3つの描画プログラムを初期化中にコンパイルするよう変更した。'
    '実物のメッシュと9種の仕上げ用画像は空港地域まで遅延する。'
    '最初の駐車場と2階の待ち時間が短くなったが、旧版より長い。'
    '2階でプログラム数が49から51に増えるため、追加の描画パターンとドライバ側の初回処理を次に切り分ける。')
put()
put(f"起動は旧版{old['boot']/1000:.3f}秒、変更前{trial['boot']/1000:.3f}秒、試遊版{final['boot']/1000:.3f}秒。"
    "飛び先の処理を一部起動時に移しており、起動の負担も併記した。")
put()
put('## 個別の負荷とGC')
table(['非表示にしたもの','対象数','中央値ms','送出ms','描画呼出','三角形'],
    [[{'base':'全表示','signal':'信号','shops':'店舗','foliage':'植生','AO':'画面の陰影'}[r['item']],r['objects'],f(r['frame']),f(r['cpuSubmit']),r['calls'],r['triangles']] for r in exams[-1]['ablation']])
gc=exams[-1]['gc']
put('駅前で各55フレーム、最初の9フレームを除外。動く車や描画範囲の変動がある。信号・店舗・植生・陰影を一つずつ隠しても中央値は16.5〜16.8 msで、単独原因と断定できない。'
    f" 別の約15秒だけV8のGC記録を採取。重複を除くと{gc['intervals']}区間、合計{gc['total']} ms、最大{gc['longest'][0][1]} ms。"
    'この短い観測で5分間のGCやOS側の待機を否定できない。')
put()
put('## 再測定')
put()
put('空の検証コピーでモジュール直下から実行する。Windows版Edge、Playwright、Node.js、Python、nvidia-smi が必要。'
    '試験間は他の描画試験を止める。JSONには試遊HTMLのハッシュがあり、画像や個人のセーブは含めていない。')
put()
put('~~~powershell\nnode perf19r/inspect.cjs REAL-CITY-TOKACHI-0.1.9-R.html release\n'
    'python -B perf19r/monitor.py REAL-CITY-TOKACHI-0.1.9-R.html release 300 90\n'
    'python -B perf19r/final.py\npython -B perf19r/dashboard.py\n~~~')
put()
put('[走行](release.json) ／ [PC全体](release-system.json) ／ [空港・個別負荷・GC](release-inspect.json) ／ [比較グラフ](index.html) ／ [回帰試験](../検証0.1.9-R.md)')
(root/'FINAL.md').write_bytes(('\n'.join(out)+'\n').encode())
