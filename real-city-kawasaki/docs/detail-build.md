Git版ではこの階層の上で実行。配布用コピーは work/dist/、比較用HTML・資料・証跡画像はローカル生成。手元の旧版を指定する。

# Detail 1 の再現と検査

REAL-CITY-0.2.3-Detail1-Windows-Mac.zip は新しいフォルダーで展開する。作業場所は展開先の README.md と同じ階層。試遊だけならインターネットや開発ツールは不要。確認用に Layout 3 の単体版 HTML を用意すると、同位置からの新旧撮影を再現できる。前版の地理データ・看板や実景写真の再取得は不要。

## 編集するファイル

- passage.js は登戸の店舗キット、発光表示、照明器具、通路の実形状。扉、階段、床、地図への変換、カメラの宣言を Layout 3 のまま保っている。
- stations.js は高架下を別の描画グループにする。underpass-light.js は既存の照明付きマテリアルを複製し、日中の外光、店内の暖色光、施工目地、距離場による接触影を付与する。影用の格子は 288 × 208 × 56 の1バイト配列。WebGL 2 で使用し、3Dテクスチャが使えない場合のシェーダーは接触影を省く。格子生成用の三角形は実行時の駅部品から作る。
- data 以下、plaza-*.js、city.js、railway.js、station-art.js は Layout 3 と同一。試遊HTMLは index.html、app.js、画面スタイル、各モジュールと地理データを tools/portable.py でインライン化する。

## 手順

Python 3、Node.js を使用する。ブラウザ検査は Playwright と Windows Edge、検証報告HTMLの作成は marked を使う。図柄と表面処理はプログラム内で生成され、画像素材のダウンロードは不要。以下は新しく展開した開発コピーで実行する。テスト結果は evidence/detail と evidence/detail-tour に保存される。試遊用 HTML と ZIP のコピーおよび比較資料はwork/dist/ に出力される。

```powershell
python -B tools/portable.py
node tools/passage-geometry.cjs
node tools/rail-check.cjs
node tools/plaza-road-check.cjs
node tools/exit-walk.cjs
node tools/offline.cjs
$old = "../REAL-CITY-0.2.3-Layout3-Play.html"
node tools/detail-check.cjs $old
node tools/noborito-check.cjs $old msedge evidence/detail-tour
node tools/detail-rate.cjs $old
node tools/detail-walk-rate.cjs
node tools/detail-report.cjs
node tools/detail-notes.cjs
```

docs/detail.md の試験数値は提出時点の記録。別の環境で再計測した場合は rate.json と walk-rate.json を確認する。比較撮影は表示用のカメラを一時的に指定し、両者の座標・高さ・視野角・昼夜を揃える。製品のカメラ制御は変更しない。入力試験と計測は ZIP から展開した単体ファイルをそのまま使う。旧結果は evidence/side に保全済み。paths.json の SHA-256 を各版で比較できる。

## 受入と利用

位置は確認済みだが外観と0.2.3全体の受入は未確定。現況と異なる部分は docs/detail.md、既存素材の許諾は docs/reuse23.md と docs/licenses.md で確認する。付属の実景比較用の視点は実景に基づく推定であり、画角や寸法を測量したものではない。試遊版は個人利用を想定している。
