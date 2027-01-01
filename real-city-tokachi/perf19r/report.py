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


def main():
    records, systems, details, versions, endings = [], [], [], [], []
    for key, label, html in [('previous', '旧', '../../../outputs/TOKACHI-0.1.9/REAL-CITY-TOKACHI-0.1.9.html'),
                             ('candidate', '改修', 'REAL-CITY-TOKACHI-0.1.9-R.html'),
                             ('control', '旧追加', '../../../outputs/TOKACHI-0.1.9/REAL-CITY-TOKACHI-0.1.9.html')]:
        base = read(key)
        aux = read(('previous' if key == 'control' else key) + '-inspect')
        system = read(key + '-system')
        assert base['sha256'] == aux['sha256']
        assert base['edge'] == aux['edge'] and base['viewport'] == aux['viewport'] == {'width': 1360, 'height': 768}
        assert not (base['errors'] or aux['errors'] or base['requests'] or aux['requests'])
        if key == 'candidate':
            candidate = base['sha256']
        elif (root.parent / html).is_file():
            assert base['sha256'] == sha256((root.parent / html).read_bytes()).hexdigest()
        versions.append([label, base['title'], base['edge'], f(base['boot'] / 1000), '`'+base['sha256']+'`'])
        for i, run in enumerate(base['runs']):
            assert run['cab'] and not (run['low'] or run['lost'] or run['error'])
            records.append((label + str(i+1), run))
        for phase, field in [('起動前', 'before'), ('起動・走行', 'includingBoot'), ('終了後', 'after')]:
            sample=system[field]
            if field == 'includingBoot':
                last=base['runs'][-1]
                limit=system['before'][-1][0]+last['sinceLaunch']/1000+last['seconds']+3
                tail=[row for row in sample if row[0]>limit]
                if tail:
                    endings.append(resources(label, '終了待ち等', tail))
                sample=[row for row in sample if row[0]<=limit]
            systems.append(resources(label, phase, sample))
        if key != 'control':
            details.append((key,label,aux))
    before=records[0][1]
    current=[r for name,r in records if name.startswith('改修')]
    control = read('control')['runs']
    assert len(current) == len(control) == 2
    assert all(r['gpu'] == before['gpu'] for _, r in records)
    assert len({row[2] for row in versions}) == 1
    put('# 0.1.9-R　走行性能と空港での描画負荷')
    put()
    if candidate == '52b1c0c70ee6dab27ab6be8abd091c69189102cc931a2f698c5b028d822e3964':
        put('**空港の事前処理を修正する前の開発版です。** 最終結果は[検証0.1.9-R.md](../検証0.1.9-R.md)を参照してください。')
        put()
    put('Windows版Edgeを画面非表示で実行。1360×768、通常画質、運転席、国道236号から帯広空港線へ走る自動運転の等速設定。'
        '保存済みHTMLを別々のEdgeで開き、通信を遮断した。旧版と改修版の1回目は起点から5分を測定。改修版の測定後に旧版も90秒×2回の短縮試験を追加した。'
        '再走時は同じブラウザーで再び起点を指定し、街区待ちがなくなるまで、最低5フレーム、最大100フレーム待機した。'
        '描画速度により実際に進む距離は異なる。計時を固定した再生や16倍の記録はここに含めていない。')
    put()
    put('走行と空港の値は[オフライン比較画面](index.html)でも確認できる。')
    put()
    if candidate == '52b1c0c70ee6dab27ab6be8abd091c69189102cc931a2f698c5b028d822e3964':
        put('改修版は0.1.9-Rの配布候補を実測。以下のSHA-256は計測時点のHTMLに対応し、空港シェーダーの追加準備や空白整理を反映する前の値を保持した。最終版の空港再測定はこの表に含めていない。')
        put()
    put(before['gpu'])
    table(['版','ウィンドウ名','Edge','起動秒','HTML SHA-256'],versions)
    put('## 運転席での実測')
    table(['版と回','秒','到達m','FPS','中央ms','P95','P99','最大ms','50 ms超','1秒超','JS最大MiB'],[frame(*r) for r in records])
    put(f"改修版1回目と今回の旧版の差は平均 {current[0]['fps']-before['fps']:+.1f} FPS、P99 {current[0]['p99']-before['p99']:+.1f} ms。"
        "旧版のリリース当時は47.9 FPS、P99は26.1 ms、最大7,250.3 ms、50 ms超49回。さらに前の0.1.8-Rは134.6 FPS、9.4 ms、46.3 ms、0回。過去の保存記録との単純な差を最適化効果とは見なせない。")
    put()
    put(f"等速での再走90秒同士を比べると、改修2と旧追加2の差は平均 {current[1]['fps']-control[1]['fps']:+.1f} FPS、"
        f"P99 {current[1]['p99']-control[1]['p99']:+.1f} ms、最大 {current[1]['max']-control[1]['max']:+.1f} ms。"
        "直前の試験時間が300秒と90秒で異なるため、残存キャッシュとGCの履歴まで同一とは限らない。短縮試験は5分間の代わりには使わない。")
    for i,r in enumerate(current,1):
        ok=[r['fps']>=60, r['p99']<=16.7+1e-6, not r['over50'], not r['over1000']]
        put()
        put(f"- 改修{i}　"+'、'.join(n+('達成' if a else '未達') for n,a in zip(['平均60 FPS以上','P99 16.7 ms以下','50 ms超ゼロ','1秒超ゼロ'],ok))+'。')
    put()
    put('合否は計測値を表示用に丸める前に判定。P99は浮動小数点計算の誤差を考慮して0.000001 msの差を許容。')
    put()
    put('## PC全体の負荷')
    table(['版','区間','標本数','GPU平均%','GPU最大%','VRAM最大MiB','CPU平均%','CPU最大%','RAM最大MiB'],systems)
    put('nvidia-smi と Windows の GetSystemTimes / GlobalMemoryStatusEx を約1秒間隔で収集。'
        'RAMは物理メモリ合計から利用可能量を引いた値。ブラウザー以外のアプリも含む。'
        '同じPCでも並行負荷、描画同期、発熱、OSのスケジューリング、メモリ圧力は固定できない。')
    put()
    put()
    put(f"新たに測った旧・改修・旧追加の各起動前のGPU利用率平均は {systems[0][3]}・{systems[3][3]}・{systems[6][3]}%。"
        "旧版の保存済み5分測定は起動前GPU平均41.8%、VRAM最大4,798 MiB。画面全体のメモリ負荷には測定ごとに差がある。")
    put()
    put()
    if sha256((root / 'candidate.json').read_bytes()).hexdigest() == 'c2686ff0c0f20803ec160ca72e08876add4d54a176f45287530463353a8375e8':
        put('改修版の再走中から、試験の外でもコマンドの出力が表示された後に終了通知が数分遅れる現象を確認。'
        '再走開始17.56秒後、75.9 mの592 ms中、街区処理0、描画呼出5.1 ms、計測外585.4 ms、直前比でヒープ減少なし。'
        'その付近でPC全体のGPU利用率は70%前後から一時100%、その後36%へ変動した。'
        'この時間帯に限り端末上の他の処理も影響を受けており、ゲーム単独の要因やGPU飽和が原因とは断定できない。再走の全フレームは集計に含めた。')
    put()
    put('負荷の生データ中のincludingBootには、試験完了後からプロセス終了までの待ち時間を含む。'
        '起動・走行の集計は最後の事前測定から最終走行のsinceLaunchと実測秒数、ブラウザー生成や再走準備の余裕3秒を加えた時点までに限定。'
        'PC全体のサンプルと個々のフレームは時刻の厳密な同期を取っていない。後続の負荷記録は次表に分離。')
    if endings:
        table(['版','区間','標本数','GPU平均%','GPU最大%','VRAM最大MiB','CPU平均%','CPU最大%','RAM最大MiB'],endings)
    put('## 走行中の描画量')
    table(['版','描画回数','平均コール','最大','平均三角形','最大','形状最大','テクスチャ最大','プログラム最大','自動画質段','街区欠落'],[geometry(*r) for r in records])
    put('Three.jsのrenderer.infoによる合計。ポスト処理や影など別パスの同じ表面も数えるため、モデルの固有ポリゴン数とは異なる。'
        '通常画質の自動調整は両版とも有効。0が通常の最上段。地理セル欠落の判定は従来のdrive.cjsと同じ。')
    put()
    put(f"旧1と改修1の平均ドローコール差は {current[0]['calls']-before['calls']:+.1f}、"
        f"平均三角形差は {current[0]['triangles']-before['triangles']:+,.0f}。"
        f"JSヒープ最大の差は {(current[0]['heap'][1]-before['heap'][1])/mib:+.1f} MiB。"
        "自動画質段の変化やNPC、到達距離の差を含む。")
    put()
    put('## 新版の追加カウンタ')
    table(['回','転送再利用回数','省略MiB','進行方向の優先判定','破棄数','最大保留MiB','最大破棄ms','強制破棄数'],
          [[i, r['final']['visibility']['reused']-r['initial']['visibility']['reused'],
            f((r['final']['visibility']['savedBytes']-r['initial']['visibility']['savedBytes'])/mib),
            r['after']['projected']-r['before']['projected'],
            r['final']['cache']['retired']-r['initial']['cache']['retired'],
            f(r['final']['cache']['peakRetiring']/mib), clean(r['final']['cache']['maxReleaseMs']),
            r['final']['cache']['pressure']-r['initial']['cache']['pressure']] for i,r in enumerate(current,1)])
    put('転送省略はエンジン上のインスタンス転送の積算値。物理メモリ使用量の削減値ではない。最大保留量・破棄時間は起動からの累計最大値。')
    put()
    put('## 走行中の最長処理')
    table(['版','移動','街区','地形等','設備','描画呼出','残処理','計測外','最大待ち','街区追加','長タスク数','最大長タスク'],[phases(*r) for r in records])
    put('単位ms。各処理の最大は別フレーム。計測外には次のフレーム通知の待ち、タイマー分解能や観測コードの影響を含む。'
        '長タスクはPerformanceObserverのlongtask。末尾で未通知のイベントは含まない。')
    put()
    for name,r in records:
        if not r['worst']:
            continue
        end,x,dt,q,move,blocks,world,fac,render,other,outside,drop,*_ = r['worst'][0]
        put(f'- {name} 最長 {dt} ms は {x} m。街区処理 {blocks} ms、描画呼出 {render} ms、残処理 {other} ms、計測外 {outside} ms、待ち {q} 件。前フレームとのJSヒープ減少は {drop/mib:.1f} MiB。')
    table(['版','街区退避','バッファ転送','バッファ破棄','テクスチャ','テクスチャ破棄','コンパイル','リンク','ヒープ減少回','最大減少MiB'],[transfer(*r) for r in records])
    put('API呼出の回数 / 最長ms。最終2列はJSヒープが1 MiB超減った回数と最大減少量。ヒープの減少だけでGC停止時間は特定できない。'
        'parkはキャッシュ退避または破棄を含む。bufferData、texImage2D、texSubImage2D、texStorage2D、compressedTexImage2D、'
        'deleteBuffer、deleteTexture、compileShader、linkProgramだけを走行時に計時。部分バッファ更新、起動時の事前転送やドライバー内部の遅延コンパイルを含まない。'
        'GL関数の呼出時間はGPUの専有時間を意味しない。強制的なGPU完了待ちや明示的GCは実施していない。')
    put()
    put('## 空港での入退場と再訪')
    old,new=[report['terminal'] for _,_,report in details]
    assert [a['index'] for a in old]==[a['index'] for a in new]
    table(['地点','初回通知 旧ms','改修','最大 旧ms','改修','設備最大 改修ms','コール 旧','改修','三角形 旧','改修','残キュー 改修'],
          [[b['name'],f(a['first']),f(b['first']),f(a['max']),f(b['max']),f(b['peaks']['facility']),a['calls'],b['calls'],a['triangles'],b['triangles'],b['waiting']] for a,b in zip(old,new)])
    for i in (1,2,4):
        a,b,c=old[i],new[i],new[i+9]
        put(f"- {b['name']}　最初のフレーム通知は旧版{a['first']:.1f} ms、改修版{b['first']:.1f} ms、"
            f"改修版の再訪{c['first']:.1f} ms。改修版の初訪問は地点選択の同期処理{b['sync']:.1f} ms、"
            f"設備処理最大{b['peaks']['facility']:.1f} ms、描画呼出最大{b['peaks']['submit']:.1f} ms。")
    put()
    put(f"改修版の空港8地点では初訪問で50 ms超が{sum(i['over50'] for i in new[1:9])}回、"
        f"再訪で{sum(i['over50'] for i in new[10:18])}回。"
        "初回描画時の転送・初回コンパイル・描画待ちの内訳までは未分離。")
    put()
    put('本走行とは別のEdgeで地点選択を使い、帯広駅から空港各階と搭乗橋、再び帯広駅までを2巡。'
        '初回通知は選択直前から最初のフレーム通知まで、最大はその値を含む。各地点で最低48フレーム、最長640フレーム、街区待ちがなくなるまで再描画。'
        'コールと三角形は最後の18フレームの中央値。徒歩での連続移動と別の試験で、地点変更時の地理セル入替費用も含む。')
    put()
    put('## 表示部品ごとの負荷')
    table(['版','一時的に除外','対象数','AO','中央値ms','描画呼出中央値ms','コール','三角形'],
          [[name,k['item'],k['objects'],k['shading'],f(k['frame']),clean(k['cpuSubmit']),k['calls'],k['triangles']] for _,name,r in details for k in r['ablation']])
    put('西2南11の固定視点。各条件で9フレームの準備後、46フレームを観測。baseは元の状態。'
        'signalは灯体インスタンスのみ、shopsは店舗ごとの静的グループのみ、foliageは葉・草・樹幹等の専用インスタンス、AOは画面空間の陰影パスのみを無効にした。'
        '信号の制御時計・独立した灯面、店以外と結合した壁面、太陽光の影は維持する。フレーム同期や負荷変動があるため、'
        '両端のbase値と比較し、時間の差がぶれの範囲内なら因果を判断しない。')
    put()
    baseline, signal, shops, plants, ao, last = details[-1][-1]['ablation']
    put(f"改修版の全表示は両端で{baseline['calls']}、{last['calls']}コール。"
        f"一時非表示にすると灯体{signal['calls']}、店舗{shops['calls']}、植生{plants['calls']}、AO{ao['calls']}コール。"
        "一時非表示によって遮蔽されていた面が見える場合や動的車両の数が変わる場合があり、各差分はモデル単体の面数ではない。")
    put()
    put('## GCの短時間診断')
    for _,name,r in details:
        gc=r['gc']
        if gc['available']:
            put(f"- {name}　観測したGC関連区間 {gc['intervals']}、合計 {gc['total']} ms、最長 {gc['longest'][0][1]} ms。50 ms超の {gc['longFrames']} フレームとの重なりは合計 {gc['overlap']} ms、単一フレーム最大 {gc['peakOverlap']} ms。")
        else:
            put(f"- {name}　GC区間を検出できなかった。GCなしとは断定できない。")
    put()
    put('空港試験と表示切替の後、別枠で起点から15秒間をChrome DevTools ProtocolのTracingで観測。'
        'performance.markと同じスレッドのV8.GC、MinorGC、MajorGCに一致する継続イベントのみを抽出し、入れ子の区間を統合した。'
        '関連イベント全体は純粋な停止時間と一致しない。走行5分の遅延をこの短い区間から直接GCに帰属することはできない。'
        'トレース全体や個人情報は記録しない。')
    put()
    put('## 実行方法')
    put()
    put('十勝モジュール直下から実行。Windows、Python、Node.js、Playwright、Edge、NVIDIAのコマンドを使う。'
        '測定対象の改修版は配布候補HTML。最終版での追試では対象のハッシュを区別して残す。各試験は同時に実行しない。再試験は結果ファイルを上書きするため、別の検証用作業先を作る。')
    put()
    put('```powershell')
    put("$old = '../../../outputs/TOKACHI-0.1.9/REAL-CITY-TOKACHI-0.1.9.html'")
    put("$new = 'REAL-CITY-TOKACHI-0.1.9-R.html'")
    for name,key in [('$old','previous'),('$new','candidate')]:
        durations='300' if key == 'previous' else '300 90'
        put(f"python -B perf19r/monitor.py {name} {key} {durations}")
        put(f"node perf19r/inspect.cjs {name} {key}")
    put('python -B perf19r/monitor.py $old control 90 90')
    put('python -B perf19r/report.py')
    put('```')
    put()
    put('各版の走行・PC負荷・補助試験の生データは同じフォルダのprevious、candidate、controlから始まるJSON。'
        'worst の配列は走行内の終了時刻ms、距離m、フレーム時間ms、待ち街区、移動・街区・地形等・設備・描画呼出・残処理・計測外の各ms、'
        'ヒープ減少バイト、コール、三角形の順。50 ms超のうち最大16件を保持。')
    from dashboard import render
    render(root, records, systems, details, versions)
    (root / 'README.md').write_bytes(('\n'.join(out)+'\n').encode())


if __name__ == '__main__':
    main()
