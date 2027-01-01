# 0.4-DURVAN.1　引き継ぎ

ユーザー受入待ち。川崎版のみ変更。main・承認タグ・PR・十勝原本には触れない。[実機試験](durvan1/REPORT.md)・[車両仕様](durvan1/CONTRACT.md)・[Studio比較](durvan1/STUDIO.md)・[表記](durvan1/BRAND.md) を参照。

1. 開発基準は 11f09318bd506e7156efd5f8305a5abf2bf4c7dc。個人用は Git 外で保持した work/pcx2r/REAL-CITY-0.4-PCX.2-R-camera のチェックサムを確認。VEHICLE STUDIO から照合済みの詳細 DURVAN.glb を読み出す。川崎モジュールから `python -B durvan1/build.py <DURVAN.glb>`、`python -B durvan1/package.py`。既存の作業階層で使う。個人用 PCX 承認保管庫の有無と銘板採用ログも確認する。成果は work/durvan1/REAL-CITY-0.4-DURVAN.1 とローカル outputs。端末内専用ポートは 9105。
2. 配信用は a9147f09db2f5ab6c17dd1c8f518bfa895e28ddc 時点の独立した公開ツリーを入力にする。川崎側から `python -B durvan1/build.py <DURVAN.glb> --public <公開リポジトリ>`、`python -B durvan1/public_docs.py <公開リポジトリ>/kawasaki-web`。個人版の複製は禁止。再現試験には当時のツリーの隔離コピーを使う。ステージ後に `python -B durvan1/verify-web.py <公開リポジトリ>`。過去の配信を戻すときは上書きせず新しいコミットで川崎の参照・件数・表示を戻す。
3. `node durvan1/van-test.mjs`、Edge と Playwright で `node durvan1/sound-test.cjs`、`node durvan1/course-test.cjs`、`node durvan1/check.cjs`。各スクリプトは引数で市街地の末尾スラッシュ付き URL を指定可（音声単体を除く）。負荷は `node durvan1/performance.cjs`、収録は `node durvan1/movie.cjs <URL> release`、FFmpeg と FFprobe を使い `python -B durvan1/encode.py`。動画は WebGL の最終描画とアプリの音声のみ。生データは Git 外。レポート作成には調整中の比較ログも必要。
4. 共通処理は川崎内で検証。十勝適用は正式受入と担当間調整後。承認保留項目は [バックログ](BACKLOG.md) に記載。

# 川崎 0.4-PCX.2-R　車両統合共通仕様・カメラ検証版

開発基点 a407e0180062e517adbcc5c3e9a0bd1627c2387d。正本は pcx2r/。[車両統合共通仕様](pcx2r/CONTRACT.md)・[試遊手順](pcx2r/README.md)・[検証結果](pcx2r/CAMERA.md) を参照。従来の個人試遊版は9103に保全し、今回は work/pcx2r/REAL-CITY-0.4-PCX.2-R-camera と9104を使う。旧版を再構成する場合は基点の組立処理を使用する。

公開中のPCX.2-Rは publish/kawasaki の a9147f09db2f5ab6c17dd1c8f518bfa895e28ddc。バンク設定は個人試遊のみ。公開用に加工した車両を維持し、個人用原本を公開フォルダに持ち込まない。十勝移行は川崎の実機試験とユーザー受入後。受入・統合待ち。

# 川崎 0.4-PCX.2-R　個人試遊・受入待ち

基点は dev/kawasaki の 91385494a7b1ebb8644e1c4fad5e8f0471fb3927。pcx2r/ が今回の正本。組立元の個人用 PCX.2 は work/pcx2/REAL-CITY-0.4-PCX.2、出力は work/pcx2r/REAL-CITY-0.4-PCX.2-R。サーバーはRが9103、PCX.2は9102、PCX.1は9098。再現は [試遊手順](pcx2r/README.md)、試験データは work/pcx2r/tests/。--quick は差分確認時のみ。

[性能報告](pcx2r/REPORT.md) の比較条件と [車両仕様](pcx2r/CONTRACT.md) を次期開発前に確認する。動画、HTMLレポート、個人用ZIPは作業場所直下の outputs。正式承認、共通仕様の確定、他室の更新、一般公開は未実施。

# 0.4-PCX.2　川崎個人用・受入待ち

dev/kawasaki の PCX.1 基点 3d07927c496142521b96f59ed73e2186e3dd5a10 を保全。正本は pcx2/。既存の個人用 PCX.1 完成フォルダが入力で、出力は work/pcx2/REAL-CITY-0.4-PCX.2。ローカル試遊ポート9102、旧版9098。[組立と操作](pcx2/README.md) の順で復元する。配布用に --quick を使用しない。

検証は [計測報告](pcx2/REPORT.md) と work/pcx2/tests。動画・音声・ZIPは作業場所直下の outputs に保管し、公開版へ流用しない。[共通接続仕様](pcx2/CONTRACT.md) の境界を守り、十勝・車両原本の変更は担当室と調整する。正式承認・main 統合・公開は未実施。

## 旧版の引き継ぎ

# 川崎 0.4-PCX.1　個人試遊・受入待ち

dev/kawasaki の 5f959aac1978151e55f3b1d4ff73b72c7daf0ab7 と車両室 0.4-R3 のローカル成果から [専用手順](native04pcx/README.md) で組み立てる。work/native04pcx/REAL-CITY-0.4-PCX.1 が試遊出力。Studio の3スクリプトとGLBを手で編集せず、川崎の接続は native04pcx/pcx.js と assemble.py で管理。0.3.3-R2 の道路、歩行、鉄道を継承。公開用 publish/kawasaki には反映しない。車両室の成果に変更なし。[試験記録](native04pcx/REPORT.md)。

# 川崎 0.3.3-R2　引き継ぎ

専用枝 `dev/kawasaki`、基準 `1cee5c66b3174af4216c23d2bbadcffb3a32e841`。独立出力は `work/native033r2/fused`。前版と混ぜず [組立手順](native033r2/README.md) で復元する。試遊提出はユーザー受入待ち。統合・タグ発行は行わない。

[改修一覧と検査結果](native033r2/REPORT.md) と [残件](BACKLOG.md) を確認する。登戸の分岐は地上17、橋端4066、信号6。車両接地の測定に橋の検索半径だけを使うと、橋を出た後も橋端の高さが返るので、端部断面で判定する。南武の直接移植方針と再配布条件は継続。測定原本、地理入力、比較画像、個人用ZIPはGit外。旧版は以下に残す。

# 川崎 0.3.3-R　引き継ぎ

基準は 8241805e83673e38df1ad746dd7084e00656dd76。川崎専用 dev/kawasaki の [組立・試験手順](native033r/README.md) を参照。南武の先端は前版の af340cc3 と同じ。三角形の継ぎ目は [幹線道路の接地検査](native033r/joins-test.mjs) で再確認。頂点番号は前版の道路データに対応し、別の原本に機械的に流用しない。旧版の入力一式を残し、新版の成果を work/native033r 以下に分けた。試遊版は依頼者の個人環境に限定。受入は保留。

地形、堰、路面事前生成、実行時の接続、描画の順に適用する。測定は独立した走行と診断に分け、[試遊候補の交互比較](native033r/final.md)、[看板準備前の比較](native033r/metrics.md) と [診断](native033r/diagnostics.md) を併読。最優先はGPU負荷の分離と100 ms超の停止、次に実際の規制と壁・軌道干渉の再照合。[次期への接続](native033r/VEHICLE.md) は仕様案まで。過去の記録を以下に残す。

## 川崎 0.3.3　引き継ぎ

専用 dev/kawasaki の [native033](native033/README.md) が作業先。親は c681d7667af3247d9d2d0f813c72fe75b2b0f883。0.3.2-U と原版は変更せず、work/native033 に検証・配布物を隔離した。受入待ち。

南武の直接移植対象と許諾は [更新記録](native033/SOURCES.md) を参照。駅の切り取り後の路面を取得し、地域別補正、道路分割、建物との照合、実行版組立の順で行う。街の版を更新したときはクリップ・DEM・橋・屋内の4種を同時に再生成する。0.4への接続は [車両仕様案](native033/VEHICLE.md) まで。次は100 ms超停止と [道路側の未確認位置](native033/BRIDGE.md) が優先。

## 川崎 0.3.2-U　引き継ぎ

川崎専用 dev/kawasaki。正本は [native032u](native032u/README.md)。川崎の親は 26d6667b4d03c737deb2643b73dcb5286e71ce79、採用した南武は af340cc3f68aa757d06a76080041c7ba3a898880。R、旧原版と旧比較用の組立を保全し、今回の入出力は work/native032u に分離。個人試遊・受入待ち。

次回は原版更新前に固定IDと差分を再確認する。宿河原では専用棟による建物の分割前の添字を屋根・外壁に使い、店の除外には元の座標を使う。[統合上の注意](native032u/SHOPS.md) に留意。看板の多言語表示にはオフラインのNoto 3書体とOFL全文が必要。[検証値](native032u/results.json) は測定順の異なる2試験を含む。街全体の性能目標は継続中。次の道路総合修正・車両統合は別工程。

## 0.3.2-R　引き継ぎ

正本は dev/kawasaki の [native032r](native032r/README.md)。基準 5245ecadb8c8248ba0d577dc8d9e858fe9b2d519。旧版 work/native032/fused と kit を入力に使い、出力を work/native032r に分ける。配布物は個人用。再試遊で橋上の走行、駅入口の初回旋回、看板の昼夜を確認する。承認待ち。

正式報告には [比較条件と試験結果](native032r/README.md) を参照。固定地点での性能と操作直後の遅延は別に追う。最初の登戸 JR 歩行で生じた約3.28秒の停止は再試験で完走しても未解決。旧版で記録した673.2msの原因を断定しない。[移行時の注意点](engine-prep/MIGRATION.md) を十勝室と統合管理室へ渡す。十勝の実装・ルート設定は変更していない。

## 0.3.2 までの経緯

## 統合管理室・十勝開発室へ

[移行仕様案](engine-prep/MIGRATION.md) と [差分・検証手順](engine-prep/README.md) を参照。試遊版の基点は `c1277859f93bf1f19a2891fe637186081f99b604`。十勝は `a04133ae62c2daf771afa87c1717b65fab4cbf6e` を読み取り照合。両者の起動経路、共有設定、素材原本は維持。共通基盤への登録と十勝側の導入は各室と調整してから進める。

先に集計と起動・停止区間の記録を接続する。影は現行両版が管理中。十勝 r160 の3段に川崎 r170 の4段処理を重ねない。個人用の看板比較は [再現条件](engine-prep/SIGNS.md) を参照。南武の既存ロゴを優先する案は検証段階。店舗位置・駅看板は変更していない。

## 0.3.2 試遊版の正本

専用枝 dev/kawasaki。採用基盤の 0.3.1 は 4cd6209897b535f279bf31d582df9fc679589190 に保全。0.3.2 の編集先は [native032](native032/README.md)。0.3.1 の組立先から別の work/native032/fused を生成する。生成物に直接修正を残さない。南武の鉄道関連は引き続き依存関係を含む直接移植とする。公開可否は別途確認。

[実機試験](native032/VERIFICATION.md) と [残課題](BACKLOG.md) を確認し、登戸の駅前・地上とホームの連続性、広域地図と六視点を再試験する。個人試遊の提出段階。main への統合やタグ発行は統合管理室の担当。以下は過去の引き継ぎ。

# 川崎 0.3.1　引き継ぎ

開発枝 dev/kawasaki。旧 0.3 は 132a75ab8c459e99442514c49a5b1b0aa9caef49 で保全、未承認。0.3.1 は [native031](native031/README.md) が正本。原版を固定し、移行環境で連続歩行と乗降を成立させてから、原版の駅生成・区画管理に川崎の制作物を組み込んだ。原版の動作やモデルを簡易実装に交換しない。

次回は [検証結果](native031/results.json) の4経路と同じカメラ条件を維持し、[バックログ](BACKLOG.md) の性能・駅別試験を優先する。とくに向ヶ丘遊園は階段開口部と車止め・手すり、登戸高架下は側面入口と上階の位置を一体で確認する。参照画像や試遊用の第三者原本をGitに追加しない。試遊版、比較画像・動画、作業用原本は work/native031 に別保管。統合・公開・承認タグは対象外。

---

# 川崎 0.3 Rail Direct　直接接続版

専用枝 dev/kawasaki、作業は real-city-kawasaki 内。旧 Stations は e0a119b0f589268c963fab56414d8daa31104ca4 で保全。新しい原本接続の定義は AGENTS.md。次の作業では [試遊と再構築](docs/rail-direct.md) と [素材台帳](docs/ASSET-REGISTER.md) を先に読む。従来の起動用バッチや index.html は旧版の経路。直接版の左上は必ず 0.3 R。原本・CC0キャッシュ・個人試遊物は Git 外。保護対象52件。変更のない旧版ファイルを上書きしない。

正常系は発車標の時刻、停車・開扉・再閉扉、踏切待機、改札の拒否と通過、昇降設備、広域16駅の読み込みと解放。駅の内観は街とは別レイヤーで、連続歩行の課題が残る。別の駅へ展開するときは、既存の駅名板・店舗・広場を維持し、原版の周辺街区を重ねない。運行は2区間。台帳は抽出前の入力を固定しており、更新時に断りなく検査を解除しない。受入と一般公開は未承認。

# 川崎版 0.3 Stations　試遊・受入待ち

正本は dev/kawasaki の real-city-kawasaki/。直前の 0.3 は 5947d86ded8821c034e5300ac3b62d3d43a5c7d8 で保全。[駅設備](docs/stations03.md) と [復元・試験](docs/station-validation03.md) を優先。保全対象は現行44件。前版の試遊物と区別するため配布物名に Stations を付す。

部品は川崎版内の StationKit03 として切り出した。十勝側やルートへの変更なし。第三者への配布と公開は素材台帳に沿って別途判断する。0.3 本体と追加試遊版は正式受入待ち。次の作業は [課題](BACKLOG.md) を参照。

# 川崎版 0.3　試遊・受入待ち

正本は dev/kawasaki の real-city-kawasaki/。0.2.4 の基準 4e9241869015c576db13714c86250f4d19db0d62、直前の0.2.4 SouthLight c6ff506b6b589a646cc9164d744ce4d0a72be074 を履歴と外部成果物で保全。訂正後の指定は南口の文字だけ夜間発光。北口発光は採用しない。0.2.4 と 0.3 は正式承認待ち。

1. [README](README.md) から試遊版をビルド。[記録](docs/validation03.md) の SHA-256、39項目、広域544区画、左ロータリー・右踏切、南口看板、宿河原東端の通過を照合。
2. [移行手順](docs/engine03.md) と [原典](docs/region03.md) を確認。広域ソースの再取得は通常ビルドに不要。生成器を変更したら区画・店舗・除外道路・経路の順に再生成、試験、出典棚卸しを行う。work/ の取得物、evidence/、試遊ZIP、航空写真、映像はGit対象外。
3. [接続仕様](docs/link03.md) は川崎版の参照用。十勝、車両、2D本体、共通ルートは変更しない。[次の課題](BACKLOG.md) は広域経路の通行規制・高低差、実景照合、停止時間、Mac試験。main 統合・承認タグ・公開可否は統合管理室扱い。

以下は旧版の記録。

# 川崎版 0.2.4　試遊・受入待ち

南口への訂正を反映。北口は 7c6eabb の壁面照明と通常の文字に復元。南口の黒いロゴと日中の黒文字はそのまま。旧 NorthLight は履歴保管のみ。単体版 SHA-256 は fc11867fe29865225288bf7d865334c3cac07bb03126c1a1424addd803072186。

南口看板の黒色指定を反映。odYuen の表示材質だけ変更し、生成元 tools/plate-runtime.js と station-art.js を同期。照合表は station-art.js の1行だけ更新。直前の0.2.4は 4e9241869015c576db13714c86250f4d19db0d62。修正版単体HTMLのSHA-256は 9958a964b4fe9b3d107cfa7b47fc3d26043f30e61b4b0e7547a772e7a6439e4a。

正本は [dev/kawasaki](https://github.com/himeshimo/delivery-tycoon/tree/dev/kawasaki/real-city-kawasaki) 内のみ。承認版 0.2.3 Detail 1 は 56b61c842721ef6e3eaf9709a766f7fba3213571。旧版単体SHA-256 は 05420e22f952e0789dc45ed711ea74f3ed87568edaf54e45a57a9a4f8f03761a、旧版 Windows-Mac.zip は d5150c717eb811d5463b90d50506d1be0f3711d2045924817b2a331c53717e0a。旧版は outputs 内で分離保管。今回の単体版ハッシュと試験値は [検証記録](docs/validation24.md)。

1. [ビルド](README.md) と tools/protect24.py を実行する。保護対象を更新する場合は理由を記録し、ユーザーの承認を得る。照合表を無条件に再生成しない。
2. 登戸③から左が広場、右が踏切。吉野家の2方向、スターバックスの2扉、日高屋の小下がりは維持。旧版の確認済み施設は上書きしない。歩行・列車・夜景・車両の回帰と負荷を再確認する。
3. 川崎内の [共通部品案](docs/library24.md) と [権利状態](docs/ASSET-REGISTER.md) を統合管理室と協議してから共通配置へ進む。提案段階。十勝版・他室・ルート変更なし。
4. 町全域への交通展開は [残作業](BACKLOG.md) を参照。現状は専用枝のみ。0.2.4の正式承認、main統合、タグ・公開の判断は分ける。
