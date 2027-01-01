# REAL CITY 川崎 0.3 Rail Direct　個人試遊

この版では固定版の原本に接続する。元データを含む試遊用 HTML と ZIP は個人試遊用としてローカルに保存する。一般公開・第三者配布、他モジュールへの組み込みは別途権利確認が必要。初回の技術確認とユーザーの正式受入は別に管理する。

## 試遊

展開した REAL-CITY-0.3-Rail-Play.html を Windows の Edge または Chrome で開く。Mac は Chrome を想定し実機未検証。端末上で地理データ・車両・焼き込み陰影を展開する間は少し待つ。ロゴ欄の「0.3 R」が目印。従来の index.html やバッチから開いた「0.3 S」は保全した Stations 版の経路で、直接接続の試験には使わない。

- G を押して駅設備へ移動し、画面下の駅名をクリックする。「JR登戸駅　ホーム」などを選び約8秒待つ。ドラッグで車両の扉、吊り革、車内案内を確認できる。T で時間帯を切り替え、表示板と時計を確認する。
- 「橋上改札内観」「中央口内観」「北口内観」「南口内観」「駅構内」は南武の駅の改札階。W で選択レーンを通過、ドラッグで視線を変える。視点は改札前後に限定。Esc で内観を抜ける。
- 通常の改札では IC オン・オフの切り替え、通過拒否、券売機と精算機を試せる。W で歩く。券売機へ移動後 E で発券。改札通過後に精算機へ移動できる。
- エスカレーターは W で乗り、キーを離す。6 は船島踏切。列車通過に合わせて車両が停止・再発進する。L と Shift+L で従来の看板を確認する。

## 実行時に使う原本と接続点

[Himeyama / nambu-simulator 固定版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) の Git オブジェクトを読み取り専用で使用。Git blob と表面素材の SHA-256 は [入力台帳](../verification/rail-direct/source.json) に記録。70件はリンクの入力または関数抽出元。70ファイルの全機能を実行しているという意味ではない。個人用ビルドでは原版の JS、GLB、テクスチャ、データを HTML 内に収録し、外部サーバーへの依存を外した。

| 対象 | 使用箇所と地域側の変更 |
|---|---|
| [運行・軌道](journey-direct.md) | motion.Journey、trains.Traffic.update/add、rails.Rails の生成部分、Junctions、Catenary、Clearance。川崎の線形・停車位置・標高と区画に接続。JR 6両と小田急10両の1編成ずつ。 |
| [車体と乗降口](stock-direct.md) | 原本2種のGLB、車内外の陰影、main.js の3関数、consist、doorways、乗降扉、車内案内、前尾灯、行先。直接版では旧車体データを梱包せず、旧車両モデルも生成しない。 |
| ホーム・看板 | stations.buildStation、駅別の STATIONS と SPECS、Gates、Lines、Terrain.raise、Ride を使う。既存線路の距離程を反転し、下り線の横偏位を引いて基準軸に変換。宿河原1番線の案内板は上屋内の相対位置63 m・95 mへ調整。発車標は原版 led.drawBoard に当該便と次周の時刻を供給。運行を設定していない番線には架空の発車時刻を入れない。 |
| 改札階 | noborito、noborito-inside、yuen、shukugawara の生成処理から駅内を切り出し、改札位置を実際に生成された通路の端から取得。room3・room4 と bake.js の室内照明処理を接続。周辺の駅舎・駅名板・小田急入口・店舗・ロータリーは川崎版の位置を優先。内観は専用表示。外から改札を経て列車までの連続歩行は未接続。 |
| 改札、券売機・精算機 | wickets、passage.Turnstiles、sellers、Sound を使用。従来の駅舎の開口幅、レーン数、進行表示、事業者、既存の券種操作に合わせて接続。精算機は原版券売機に精算用表示を適用。 |
| [昇降設備](escalator03.md) | escalators.escalator、Escalators、moved。既存の登戸3基に接続。内観側は動く踏段を表示。内観での階段移動と乗り換えは未接続。 |
| [踏切と信号](signals-direct.md) | Crossings、Signals、Sound の警報。中心部で10踏切・24本の遮断かん・信号12基。既存の道路と列車の停止判定、待ち時間見積もりを接続。位置と信号区間には推定を含む。 |

## ビルドと再検証

川崎モジュールを作業ディレクトリにする。Python 3.9 以上、Node.js 24 で試験。上流原本は当該コミットのオブジェクトがすべて読める手元の Git コピーを指定する。ユーザーの許諾範囲を確認し、原本や個人用結合物はコミットしない。初回の依存導入にはネット接続が必要。再構築では npm キャッシュと work/direct/photos の36枚が揃えば rail_setup.py --offline を使用できる。

```text
python -B tools/rail_setup.py
python -B tools/rail_link.py "<南武の手元の Git コピー>"
python -B tools/portable.py --rail
python -B serve.py --check
node tools/journey-direct.cjs --track
node tools/stock-direct.cjs
node tools/doors-direct.cjs
node tools/signals-direct.cjs
node tools/escalator-direct.cjs
node tools/wicket-direct.cjs
node tools/wide-direct.cjs
node tools/platform-direct.cjs
node tools/equipment03.cjs --rail
node tools/offline.cjs --rail
python -B tools/rail_review.py
```

出力は work/dist。Edge の試験には Playwright と実機 Edge が必要。比較資料の旧版キャプチャは work/fittings の旧結果があれば併記する。旧版の再撮影には旧開発コミットの独立コピーを使う。原本が欠けたときは直接版のビルドを中止し、従来版で合格を代用しない。

## 未接続の範囲と技術上の理由

- 川崎の既存2区間に合わせた片方向の試遊運行。元の全線ダイヤ、双方向の複数列車、先行列車との閉塞、留置・車庫、乗換や車内操作は未接続。中心部と広域で距離程、道路干渉による軌道の省略、地表の高さの扱いが異なる。列車をそのまま延長するとレール欠落や立体交差での不一致を避けられない。まず軌道接続と停車点の連続性を検査する必要がある。
- 広域16駅は駅名標とホームが対象。駅前街区と干渉する原版の周辺建築生成、広域の架線・踏切・信号制御・運行は未接続。和泉多摩川はこの16駅に含まれない。夜間の光源、車両反射、線路の高さ、改札機台数と幅は地域側の調整を含み、原作と全視点の画質一致までは未確認。
- 再配布条件を確認できない第三者音源、発車メロディー、IC読取音源、別作品の店舗ロゴ、現地の参考写真・映像は収録しない。IC 成功音は従来の合成音。原本の音声一式の移植は未完了。

## Windows 確認記録

[計測値と試験結果](../verification/rail-direct/results.json) を参照。Windows 11・Edge 159.0.4402.78 のヘッドレス実行。ファイルからオフライン起動し、1440×900 の詳細設定で操作可能まで12.142秒（1回）。4ホーム停車時の各75フレームで画面更新の呼び出し間隔から求めた値は各144 FPS。各約0.51秒の短い観測で、走行し続けた場合の安定性、実モニターでの表示、GPU完了時間を示す値ではない。

駅内観5視点から W で通過。別途、既存の5改札口で各1回の無効通過拒否と3回ずつの有効通過を確認。エスカレーター3基に乗って降車まで確認。ホームドア3駅88口は最大前後差61 mm、片側の最小余裕244 mm。向ヶ丘遊園は原本でホームドア未設定のため、車体40口と設計線を照合した。試遊版で11場面、踏切での車両停止と再発進、地図書き出し、再起動を通過。検査用データや画像は試遊用HTMLに依存しない。
