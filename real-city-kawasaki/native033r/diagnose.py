"""Summarize the independent A/B diagnostics without including them in the principal comparison."""
from build import HERE,W,write,read
from statistics import mean
import json
def load(k):return json.loads(read(W/'tests'/(k+'.json')))
def meanms(a):return f'{mean(a):.2f}' if len(a) else '未計測'
def main():
    data={k:load(k) for k in ['sweep','live','raw']}
    assert [len(d['runs']) for d in data.values()]==[7,1,1]
    runs=[r for d in data.values() for r in d['runs']]
    assert all(not d['errors'] for d in data.values())
    assert all(r['mode']=='driver' and r['air']==0 and r['observedM']>=160 for r in runs)
    first=runs[0]['probe']['info']
    out=[]
    p=out.append
    p('# 0.3.3-R　処理別の診断と切り替え試験')
    p('')
    p('登戸駅南側の同じ160 mを使い、区間別の計時とGPU時間の照会を追加した。計測の負荷が異なるため[主比較](metrics.md)に合算しない。開発用の各切替を1本ずつ試して対象の処理が実際に変化したことを調べた。1本の差から有意な速度差を結論付けない。')
    p('')
    p('## 機能別の切り替え')
    p('')
    p('通常1から通常2までは同じページを使用。noReuseはインスタンス転送の再利用、noRangesは静止物の描画範囲削減、noHiddenは非表示階層の行列更新省略、noAheadは室内先読み、noHoldは隣接街区の保持をそれぞれ単独で停止した。noBakeは原版の室内形状を起動後に生成。noPackは0.3.3の路面生成で修正後の道路を組み立てる。後者2つは別プロセスの初回である。')
    p('')
    p('| 条件 | 平均FPS | 1% Low | 最長ms | 描画呼出/枚 | 三角形/枚 | GPU全描画ms | 影のみms（別フレーム） | 転送MiB | 最大GCイベントms |')
    p('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
    rows=[]
    for i,r in enumerate(runs):
        probe=r['probe']
        h=probe['info'];g=h['gpu'];f=r['stats'];s=r['draw']
        label={0:'通常1',6:'通常2'}.get(i,probe['variant'])
        gc=max([v['max'] for v in probe['gc'].values()]+[0])
        p(f"| {label} | {f['fps']:.2f} | {f['low']:.2f} | {f['maxMs']:.1f} | {s['callsPerFrame']:.0f} | {s['triangles']/f['frames']:,.0f} | {meanms(g['post'])} | {meanms(g['shadow'])} | {h['bufferBytes']/1048576:.2f} | {gc:.2f} |")
        rows.append(dict(name=label,stats=f,probe=probe))
    p('')
    p('GPU時間は EXT_disjoint_timer_query_webgl2 を使って交互に標本抽出した。転送はWebGLのバッファAPIに指定した量。動画メモリの使用量やバス実測値ではない。GCはEdgeトレースのV8イベント。別スレッドや入れ子の記録があり、停止時間に単純加算できない。描画呼出と三角形のフレーム集計は計測開始・終了のずれがあり概算。')
    p('')
    p('## 起動時の処理')
    p('')
    p('| 条件 | 操作可能まで秒 | 路面の組立ms | シェーダー等の準備ms | compile呼出 | link呼出 | 画像転送の同期計ms | 最長ms |')
    p('|---|---:|---:|---:|---:|---:|---:|---:|')
    for name,d in data.items():
        r=d['runs'][0]['probe'];g=d['gl']
        p(f"| {r['variant']} | {d['readyMs']/1000:.2f} | {r['build']['ms']:.1f} | {r['shaders']['ms']:.1f} | {g['compileShader']['n']} | {g['linkProgram']['n']} | {g['texSubImage2D']['ms']:.1f} | {g['texSubImage2D']['max']:.1f} |")
    p('')
    p('路面は展開済みバッファからの組立経過時間。生成処理の分割待ちを含み、ファイルの読み込み時間は含まない。シェーダーの準備は原版の並列準備の経過時間で、画像転送は texSubImage2D のJavaScript同期呼出。これらの処理は重なる。')
    p('')
    p('## 走行中の内訳')
    p('')
    p(f"通常1の追加計測は描画{first['frames']}回。走行本体のフレーム間隔は{runs[0]['stats']['frames']}件。CPU側の計時にはGPU待ちを含み得る。行ごとの呼び出しには親子関係がある。")
    p('')
    p('| 対象 | 呼び出し回数 | 平均ms/フレーム | 最大ms/呼び出し |')
    p('|---|---:|---:|---:|')
    for key,a in first['stages'].items():
        p(f"| {key} | {a['n']:,} | {a['ms']/first['frames']:.4f} | {a['max']:.2f} |")
    p('')
    v=first['opt'];c=first['changes']
    p(f"通常1で静的な描画対象を1枚あたり約{v['trimmed']/first['frames']:,.0f}三角形削減。バッファ転送を計{v['bytes']/1048576:.2f} MiB、非表示の更新を{v['hidden']:,}回省略した。街区は{c['chunks']['add']}件追加・{c['chunks']['remove']}件除去、地面は{c['tiles']['add']}件追加。室内の読み込みは{first['roomLoads']}件で、うち先読み{first['predictiveLoads']}件。温まったページでのnoAheadは読み込み待ちを再現できず、先読み自体の有効性は保留。")
    p('')
    p('最初の通常走行ではGPU全描画が60 FPSの予算16.67 msを上回った。影以外にも負荷があり、全体の主な制約は描画。走行中の最長停止の原因と継続的な描画負荷は区別する。前回の1,533.4 msの停止時にはGPU時間・GCの同期記録がなく、今回との因果関係は確定できない。')
    p('')
    p('## 登戸の約63 m地点の反復停止')
    p('')
    p('主比較の100 ms超を全件抽出。距離は開始地点からの走行投影距離。間隔が長くなる直前と観測時点の描画呼び出し全体を併記する。ブラウザーが提示するフレーム時刻と実行時計は異なるため、描画時間単独では停止を説明できない。')
    p('')
    p('| 走行 | 直前m | 観測m | 間隔ms | 直前の描画ms | 観測時の描画ms | 前後の街区数 | 地面区画数 | ジオメトリ数 | テクスチャ数 | プログラム数 |')
    p('|---|---:|---:|---:|---:|---:|---|---|---|---|---|')
    for version in 'uvr':
        for j in range(1,4):
            name=version+str(j)
            for n,row in enumerate(load(name)['runs'],1):
                if not row['spikes']:continue
                assert row['spikes']==[row['idx']], 'Review other spikes using full traces'
                around={t['i']:t for t in row['worst']}
                a,b=around[row['idx']-1],around[row['idx']]
                changes=' | '.join('～'.join(str(v) for v in sorted(set([t[k] for t in around.values()]))) for k in ('chunks','tiles','geometries','textures','programs'))
                p(f"| {name}-{n} | {a['m']:.3f} | {b['m']:.3f} | {b['ms']:.1f} | {a['post']:.1f} | {b['post']:.1f} | {changes} |")
    p('')
    p('表の末尾5列は前後各2枚を含む枚数・件数の範囲。u・v・rはそれぞれ0.3.2-U、0.3.3、0.3.3-R。今回の13回中11回が62～65 mに集中した。Rの4回はすべて再走時。うち2回で直前の描画呼び出しが100 msを超え、残る2回では前後とも30 ms未満だった。4回とも街区・地面区画・ジオメトリ・テクスチャ・プログラムの総数は一定。総数に出ない入替、GPUやブラウザー側の待ちを含めて切り分けが必要。次回は同じ地点を別速度・別の開始位置から通過し、処理が重なる時刻と位置を分離する。')
    p('')
    p('再実行時は川崎フォルダーで python -B native033r/driver.py 9073 sweep 7 を環境変数 RC_OPTION=sweep で実行し、次に noBake で live 1、noPack で raw 1 を実行する。最後に python -B native033r/diagnose.py で集計する。')
    write(HERE/'diagnostics.md','\n'.join(out)+'\n')
    write(HERE/'diagnostics.json',json.dumps({'start':{k:d['gl'] for k,d in data.items()},'runs':rows},separators=(',',':'))+'\n')
if __name__=='__main__':main()
