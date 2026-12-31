# REAL CITY 川崎 0.3.1　Native Engine & Urban Fusion

個人試遊・未承認。旧 0.3 Rail Direct は未完成のまま残した。通常起動は登戸駅前から。駅へワープする旧 E 操作を外し、階段、改札、開扉中の列車まで同じ歩行者で移動する。乗車すると原版の自動運転に接続する。地図や開始地点選択は検証用の移動手段で、連続歩行試験には使わない。

[操作と起動](README.txt)　[移植元と権利区分](SOURCES.md)　[実機比較](VERIFICATION.md)　[検証値](results.json)　[残課題](../BACKLOG.md)

## 正本と復元

正本は dev/kawasaki の real-city-kawasaki/native031 と、その親にある川崎版制作物。0.3以前のソース、2D版、十勝版のランタイムや共有設定には変更を加えていない。開発時に独立した work/native031 を使う。次のコマンドの起点は real-city-kawasaki。Python 3.12 以上、Git、Node.js と npm を使用。配布済みの個人用試遊版を開くだけなら Python 3.9 以上で足りる。

1. 制作者から許可された南武原本のローカルGitコピーに [固定コミット](SOURCES.md) が存在することを確認する。コピーへの書き込みはない。
2. 新しい開発用コピーでは `python -B native031/inputs.py` を実行。Three.js r170 をロックファイルから用意し、Poly Haven の地表画像36点と空のHDR3点のハッシュを確認する。通信は初期取得時のみ。復元時は検証済みの work/direct/photos と work/native031/{sky,node_modules} の保全コピーでもよい。
3. `python -B native031/build.py --repo "<許諾済み原本の場所>" --baseline` で比較用の work/native031/baseline を生成する。git archive による入力は work/native031/ref に展開される。原版のコード実行をビルドに必要としない。
4. `python -B native031/build.py --core` で川崎固有の変更を入れる前の移行検証先 engine を生成する。`python -B native031/build.py` で統合先 fused を生成する。通常の試遊では fused を使う。
5. `python -B native031/serve.py --root work/native031/fused` で起動。ブラウザー終了後はサーバーのウィンドウで Ctrl+C。別の部屋のサーバーを停止しない。
6. `python -B native031/package.py` で個人用フォルダー、Windows・Mac共通ZIP、照合用ハッシュを work/native031 に作る。楽曲等の混入を検査し、格納後に各ファイルを再照合する。一般配布・Git登録はしない。

## どの処理が動くか

| 対象 | 組み込みと変更 |
|---|---|
| 起動・描画 | 原版 app/main.js の依存グラフ、Three.js、post、light、bake、terrain、ground、surface、scenery、建物と植生・区画・遠景。ローカルに固定したHDRとPBR材質を使用。詳細を既定とし、自動画質低下を停止。原版の描画準備と区画読み込みを開始地点移動時にも実行する。|
| 歩行 | walker、solid、ground、乗降、室内・階段の床、エスカレーター搬送、改札判定を直接使用。人の配置処理 people は川崎版の入れ子部品も検査できるよう変更。階段回避用の人工床、衝突無効化、駅専用シーンへの切替は用いていない。|
| 鉄道・交通 | 原版の車体GLB・車内・扉、ホーム、案内表示、改札、架線、線路、踏切、信号、車両運用、対向車、道路車両と歩行者。cars と fleet による車種、材質、動きは原版。原版の列車操作UIは通常表示から外し、駅と街を歩く操作を優先。|
| 川崎の駅 | signs.py で station-art.js と stations.js の意匠を駅生成時に取り付ける。登戸JR・小田急ガラス面、向ヶ丘遊園両口、宿河原。南口は昼黒、夜発光。6面目の青看板は高架下の一部。北階段の出口にあった手すりを north.py で壁の開口にそろえ、隣の壁の判定を保持。駅全体の寸法・改札・ホームは原版が主体。|
| 登戸駅前 | plaza-road.js、plaza-garden.js の道路形状・歩道・植栽を東北座標から原版の東南座標へ換算。階段直下で既存歩道に高さをすり合わせた。原版の舗装シェーダーを適用。旧版の全道路網と全商業ビル外形を重ねる処理はない。|
| 高架下 | shops.py が passage.js、stations.js、signage.js の固有部品を直接接続。スターバックス2方向、吉野家2方向、日高屋の配置を維持。小田急の昇降設備の昇り方向を反転し上階の開口と手すりを合わせた。階段を改札外へ出すため店舗群を旧地理基準から横に約7.2 m補正した。実測未確認。|
| 統合境界 | 旧版のレンダラー・歩行・区画エンジンは起動しない。city.js と position.js が操作、開始地点、夜の空と光源を担当。川崎の標準材質にも原版の影処理を接続。全市の照明ベイク再制作は未実施。|

直接使用したファイルのハッシュ差、変更のないJS、歩行記録と計測値は results.json に記録した。原版のライセンス表示は操作案内から確認できる。固定版を更新する場合は差し替え対象の原文アンカー、座標、依存先、許諾を再検証する。

## 実機試験の再現

Windows の Edge、Node.js から解決できる Playwright、動画出力には FFmpeg を使用。比較する各フォルダーに対して serve.py を別々に実行し、baseline は 8930、engine は 8931、fused は 8932 を指定する。例は `python -B native031/serve.py --root work/native031/fused --port 8932 --no-open`。

- `node native031/test.cjs 8930` と `node native031/test.cjs 8931` で移行前後の基本起動。テストモードは計測用の入口を公開し、原版でも詳細描画を固定する。
- `node native031/test/walk.cjs --port=8932 --name=walk-check --routes=jr,west,north,shuku --sequence --fast` で3駅を試す。各ルートの最初に一度だけ配置し、以降は歩行キーと視線を操作する。fast は走れる部分で Shift を使う。判定と経路を JSON に、登戸の実描画を時間付き連番に記録する。
- `node native031/play.cjs 8932` で通常起動、追従視点、操作案内と出典画面、開始地点移動、スクーター、看板と夜景を検査。外部通信をテストランナーで遮断する。音声の聴取は未確認。
- 再測定は ZIP を展開し、展開先の serve.py をポート 8933 で起動する。REPEAT=1、PROFILE=1 を環境変数に指定し、`node native031/verify.cjs 8933 station deck road` の終了後に 8930 でも同じ3地点を測る。
- `node native031/verify.cjs 8930 station deck west road north south shuku` で原版を測る。統合版は環境変数 PROFILE=1 を指定して `node native031/verify.cjs 8932 station deck west road north south shuku entry hall arcade`。主要3地点の視点を左右に振り、各360フレームを測る。1% Low は遅い順の4フレームの平均時間の逆数。描画呼び出しの集計は計測後に別途実施。
- 動画比較では PROFILE と REPEAT を外し、環境変数 QUICK と CLIP をともに 1 にして `node native031/verify.cjs 8930 station road`、同じ指定で 8932 も実行する。静止画比較と映像、計測値を `python -B native031/audit.py`、`python -B native031/verification.py`、`python -B native031/evidence.py --walk`、`python -B native031/evidence.py` でまとめる。比較映像は視線角を同期した実描画の連番。駅の実歩行映像は収録時の経過時間を維持する。`node native031/check-gallery.cjs` で比較画面を検査する。
