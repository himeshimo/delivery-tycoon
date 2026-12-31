"""Create the reviewer's performance sheet directly from offline WebGL traces."""
from build import base,work,write,read
import json,statistics
tests=work/'tests'
def report():
    data=json.loads(read(base/'results.json'))
    trials={p:json.loads(read(tests/f'repeat-{p}-run.json')) for p in [8930,8933]}
    assert all(not d['errors'] for d in trials.values())
    heading="""# 0.3.1　Windowsでの再試験

Windows、RTX 4060、Edge 159 ヘッドレス、Direct3D 11。ブラウザー表示枠1600×900、画角50度、詳細・陰影あり、動的画質低下を停止。外部通信を拒否し、同じPC内のサーバーだけに接続した。測定時は動画収録を止め、視線を左右に振る360フレームの時間差を使った。1% Low は時間が長い4フレームの平均から換算している。**60 FPSには未達**。通常ウィンドウの速度やゲーム全域の下限を示す値ではない。

## 同じ3地点での再測定

最終ZIPを別の場所に展開し、川崎版、原版の順に一つずつ起動した。同じ画角で各地点を再訪した。動的な歩行者、車の位置、常駐アプリの負荷は固定できない。

| 地点 | 版 | 平均FPS | 1% Low | 最大時間 ms | JSヒープ MiB |
|---|---|---:|---:|---:|---:|
"""
    rows=[]
    for k,label in [('station','登戸駅前'),('deck','駅前デッキ'),('road','駅南側の道路')]:
        a,b=[r['samples'][k] for r in trials.values()]
        assert a['grade']==b['grade']==0 and a['size']==b['size'] and a['shading'] and b['shading']
        assert max(abs(x-y) for x,y in zip(a['eye']+a['axis'],b['eye']+b['axis']))<.001
        for name,s in [('南武原版',a),('0.3.1',b)]:
            m=s['perf']
            assert len(m['frames'])==360
            rows.append(f"| {label} | {name} | {m['average']:.2f} | {m['low']:.2f} | {m['max']:.1f} | {m['heap']/1048576:.0f} |")
    rows.append(f"""
展開版のテスト用エンジン初期化は {trials[8933]['startup']/1000:.1f} 秒、原版は {trials[8930]['startup']/1000:.1f} 秒。通常操作試験の統合版は駅前に歩行者が立つまで {data['controls']['elapsed']/1000:.1f} 秒。JSヒープはブラウザーの推定値で、GPUのメモリは含まない。""")
    for port,run in trials.items():
        stats=json.loads(read(tests/f'repeat-{port}-profile.json'))
        med=lambda k:statistics.median(v[k] for v in stats)
        rows.append(f"\n駅南側道路で別途集計した{'南武原版' if port==8930 else '0.3.1'}の中央値は、1フレーム当たり描画呼出し {med('calls'):,.0f} 回、延べ {med('triangles'):,.0f} 三角形、描画処理の呼出しから復帰まで {med('render'):.1f} ms。")
    rows.append("""
延べ三角形は影などの複数パスを含む。処理時間にはGPUの待ちが混ざる。描画物の多さと影パスが負荷の候補で、個々のパスのGPU時間は未分離。駅前の新規部品は材質別バッチの統合と可視範囲外の影処理の削減を優先し、区画展開時は地形・駅・ライトの処理を分けて計測する。画質低下を使った補正はしていない。

初回の川崎版測定は平均11.19〜12.98 FPS、最大1312.7 ms。別のヘッドレスブラウザーも同時に動作し、観測時点でGPU使用率91%、空きVRAM 814 MiBだった。初回原版は22.78〜24.84 FPS。測定ごとの揺れが大きく、差の全てを統合コードに帰することはできない。両版でシェーダー微分に関する警告 X3595 を観測した。

## 実歩行と見た目

- JR登戸は駅前、上りエスカレーター、改札、下りエスカレーター、停車列車、ホーム、上りエスカレーター、改札、階段、駅前を約204m連続で往復。3本で無操作搬送を確認。乗車時に自動運転へ切り替わることを検出し、出発前に同じ扉から降車した。
- 登戸西側階段35.8m、向ヶ丘遊園の北口階段下から跨線橋52.1m、宿河原駅前から改札・1番線46.3mを各往復。各試験の起点配置後は移動キー・視線操作だけを使った。車両への乗降往復を証明したのは登戸のみ。
- 同一視線の7地点で原版と照合。西側階段は歩道の高さ変更に伴い目線の高さが約17.6cm異なる。他の6点の視点座標差は1mm未満。登戸の屋根付き乗降場、向ヶ丘遊園の立体駅名と夜間発光、宿河原の桜意匠に差がある。道路・車体の原版処理を継続利用しており、個々の汚れや店舗全ての実景対照は未実施。
- スクーター約26.4mの走行、視点切替、高架下の3店舗、向ヶ丘遊園昼夜の画面を確認。店舗群の横補正、全線運転、他路線の乗降、Mac実機と権利確認の残件は [バックログ](../BACKLOG.md) を参照。

[測定値・操作イベント・差分](results.json)　[再現手順](README.md)
""")
    write(base/'VERIFICATION.md',heading+'\n'.join(rows))
    print('\n'.join(rows[:6]))
if __name__=='__main__':
    report()
