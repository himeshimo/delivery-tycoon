# 0.2.4　Windows 検証記録

初版の試遊用HTMLの SHA-256 は `32a8b8706b82584e5af6b6c36161cbb1eb3e5ed5f4e7f597234f3d73c7902b78`。Windows 11 Home、GeForce RTX 4060、Direct3D 11、Edge 159.0.4402.78、Playwright のヘッドレス起動、1440 × 900、DPR 1、詳細、外部通信を切った状態で実行した。機能と受入は別に判断する。Mac実機は未検証。

## 南口看板修正版（SouthBlack）

単体HTMLの SHA-256 は `9958a964b4fe9b3d107cfa7b47fc3d26043f30e61b4b0e7547a772e7a6439e4a`。Windows Edge 159、1600 × 900、オフラインで南口・北口の同一座標、向き、画角を昼夜とも前版と照合。例外と外部要求は0件。駅看板の埋め込みデータが同一で、南口以外の7材質の色設定が一致した。保護ファイルは station-art.js のみ新しいハッシュを適用。以下の性能測定は0.2.4初版の記録。

## 結果

同一ブラウザで承認版、新版の順に別ページを開いた。[生の計測値](../verification/fusion/benchmark.json)はフレーム間隔を記録。描画開始後の各地点で1.55秒待ち、静止地点は約3.8秒、車で進入は約6.5秒、運転席は約25.8秒。1% Low は遅い方から1%（端数切り上げ）の平均間隔の逆数。前版にも同じ方法を使用。

|場面|旧平均 FPS|新平均 FPS|旧1% Low|新1% Low|新平均 ms|新P95 ms|新P99 ms|新最長 ms|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|登戸デッキ|138.46|143.98|32.09|140.85|6.95|7.00|7.10|7.10|
|高架下店舗前|143.72|143.98|120.00|140.19|6.95|7.00|7.10|7.20|
|向ヶ丘遊園|142.94|143.98|85.23|140.52|6.95|7.00|7.10|7.20|
|宿河原|143.98|143.98|140.52|140.19|6.95|7.00|7.10|7.20|
|坂道|143.98|143.98|139.86|140.19|6.95|7.00|7.10|7.20|
|広場進入|143.98|143.98|138.12|140.25|6.95|7.00|7.10|7.30|
|宿河原方向の運転席|142.78|141.38|77.41|50.71|7.07|7.10|7.10|111.30|

- 平均60 FPSは超えた。運転席の低下が課題。旧版最長41.8 msから新版111.3 ms、50 ms超は0回から2回。安定60 FPSには未達。約232 mの間に近景10区画を生成、12区画を破棄。64 m格子を越えた6フレームと各直後は6.8～7.1 ms。2回の大きな遅延を格子の通過だけでは説明できない。
- [同じ区間を2回続けた検査](../verification/fusion/repeat.json)では1走目は平均141.77、1% Low 54.70、最長111.1 ms、2走目は142.70、74.61、41.7 ms。1走目の約35.6 mと223.5 mで50 msを超えた。局所舗装の更新、初回描画の準備、GPU転送、GCのどれが要因かは未確定。
- 初回の移動開始から地図の準備完了までは旧10.910秒、新7.953秒。短い間隔で取得したJSヒープの最高報告値は旧307.08、新202.18 MiB。測定精度はブラウザに依存し、GPU・ブラウザ全体の消費量を含まない。約144 Hzの上限、起動順、キャッシュ、OS負荷の差があり、読み込み短縮やメモリ削減を証明する計測ではない。
- [途中試作の測定](../verification/fusion/trial.json)でも旧・新を記録。向ヶ丘遊園で1回 2958.6 ms の長い停止が出た。近傍描画の索引追加後の上表では再現しなかったが、修正済みとは判定していない。今後はフレーム単位のCPU・GPU追跡と周回試験が必要。

## 保全と回帰

|検査|結果|
|---|---|
|承認版の固定箇所|[39ファイル](../verification/fusion/protected.sha256)一致。建物11,838棟、頂点712,526、既設部材60,293が一致。追加対象9,859面・全域換算334,254部材。64 m区画を66回生成、66回解放。|
|駅と道路|駅の三角形に対し鉄道3,254点・道路522点で検査箱との交差0。ロータリーの一般車430点、専用車591点。縁石までの最小距離は各約1.94 m。|
|登戸駅・店舗|5扉、床高、階段、通路、左右の経路記録が承認版と同じ。実キー入力とマウスで③から左右の出口まで歩行。横断通路を左へ曲がるとロータリー、右は踏切。比較27組の視点位置差0 m、視線単位ベクトル差最大0.000001未満、画角と昼夜区分一致。|
|交通・人物|車線22方向、検査23,099点、120秒試験で信号停止後44回・踏切停止後2回の再発進。歩行者経路・待機場所1,499点で検査上の干渉0。駅側の動線を交通データより優先。完全な衝突回避機能ではない。|
|列車・動作|単体版で踏切待機と再発進、ファイル書出し、再起動、外部要求・例外0。開発サーバー経由でJR南武線6両の宿河原停車0 km/h、発車後1 km/h超を確認。|
|UI・負荷|朝昼夕夜の同一地点と27方向を撮影。人と車の非表示、軽量化時の近景解放と再有効化、共通部品24点とブランド変更、6地点比較操作をEdgeで確認。部品は2地域×近遠で96例を形状検査。|

## 再現手順

Python 3.9以上、Node.js、Playwright から使える Edge、動画用の FFmpeg、単体報告書用の marked を使用。端末の既存環境を使い、配布用HTMLの実行にこれらは不要。旧版単体を別名で同階層に置く。最初に README のビルドを実行。以下はモジュール直下から実施する。

```
node tools/blocks24.cjs
node tools/people24.cjs
node tools/traffic24.cjs
node tools/library24.cjs
node tools/station-check.cjs
node tools/rail-check.cjs
node tools/plaza-road-check.cjs
node tools/passage-geometry.cjs
node tools/offline.cjs
node tools/exit-walk.cjs
node tools/shuku-check.cjs
node tools/fusion-views.cjs before REAL-CITY-0.2.3-Detail1-Play.html
node tools/fusion-views.cjs after
python -B tools/protect24.py --pairs
python -B tools/compare24.py
node tools/fusion-ui.cjs
node tools/fusion-rate.cjs REAL-CITY-0.2.3-Detail1-Play.html
node tools/drive24.cjs
node tools/fusion-film.cjs
ffmpeg -i work/fusion/tour.webm -vf "fps=30,ass=work/fusion/tour.ass" -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart -an work/fusion/REAL-CITY-0.2.4-Tour.mp4
node tools/report24.cjs
python -B tools/release24.py
```

Git履歴を持たないZIPの建物比較では tools/blocks24.cjs の第1引数に旧版の architecture.js を渡す。撮影ツールだけが作業用HTMLに視点設定を追加。性能・操作・動画は単体版をそのまま使用。撮影結果は work/fusion/、歩行とオフラインは evidence/detail/ に出る。比較生成で空中写真を使う場合は [既存範囲](aerial.md) の1、1、2、[宿河原](east-source.md)、5、6の順に air0.jpg ～ air5.jpg を work/fusion/ へ置く。Gitには写真を含めない。動画は1440 × 810、約43秒、無音。比較資料も個人試遊・内部検証に限る。
