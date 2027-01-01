# REAL CITY 川崎 0.4-DURVAN.1　試遊版

[公開試遊](https://himeshimo.github.io/delivery-tycoon/kawasaki/) ｜ [運転方法](durvan1/PLAY.md) ｜ [試験結果](durvan1/REPORT.md) ｜ [車両接続仕様](durvan1/CONTRACT.md) ｜ [Studio比較](durvan1/STUDIO.md) ｜ [表記台帳](durvan1/BRAND.md)

カメラ設定対応版 PCX.2-R を引き継ぎ、軽ワゴン DURVAN を追加。登戸駅南側の車道で 5 を押すと右ハンドルの運転席に入る。停車中に上部の車種設定から PCX と切り替えられる。D と R はクリープあり。見回しはドラッグ、ブレーキは Space。車両の受入は未確定。以下は過去版の記録。

## 車両統合共通仕様とPCXカメラ検証版

[視点・車種・地域の共通仕様](pcx2r/CONTRACT.md) ｜ [試遊と組立](pcx2r/README.md) ｜ [カメラ検証](pcx2r/CAMERA.md)

川崎版の個人試遊で「走行設定」→「運転席のバンク連動」を選ぶ。初回はON。OFFは車体を傾けたまま視界の水平を保つ。専用試験路でも同じ設定を利用できる。今回の設定変更は開発版で先行検証中。

# REAL CITY 川崎 0.4-PCX.2-R　Riding Performance Optimization

[試遊と復元](pcx2r/README.md) ｜ [描画性能と試走の記録](pcx2r/REPORT.md) ｜ [共通車両接続仕様](pcx2r/CONTRACT.md)

運転席は5、音と鏡は走行設定で変更。PCXの上限はゲーム内98 km/h。個人試遊・受入待ち。川崎の開発ブランチのみの変更。従来の個人版と公開版は別に保管。

# REAL CITY 川崎 0.4-PCX.2　Riding Experience

[個人試遊版の起動・操作と復元](pcx2/README.md) ｜ [実測報告](pcx2/REPORT.md) ｜ [車両と共通接続仕様](pcx2/CONTRACT.md) ｜ [音源と権利](pcx2/SOUND.md)

PCX.1 と同じ Studio モデルに、速度・勾配に応じた制御、左右の鏡、計器・灯火と合成音を接続。運転席は 5、ミラーと音量は走行設定で変更できる。ゲーム上の上限105 km/hの確認は専用試験路で行う。ユーザー受入待ち。公開試遊版の更新なし。

## 過去の版

# REAL CITY 川崎 0.4-PCX.1　車両連携の初回試作

[個人用試遊版の組立と操作](native04pcx/README.md) ・ [接地と視点の実測](native04pcx/REPORT.md)。0.3.3-R2 の個人版を別フォルダに復元し、VEHICLE STUDIO の PCX 125 を接続。従来の開発・公開版は以下の履歴と別ブランチに保全。

# REAL CITY 川崎 0.3.3-R2　Road Final Adjustment

**個人試遊用・ユーザー受入待ち。** [起動・検証手順](native033r2/README.md) ｜ [修正と実機試験](native033r2/REPORT.md) ｜ [固定コースの計測](native033r2/performance.md) ｜ [参照資料](native033r2/SOURCES.md)

登戸交差点と陸橋南西端の間に地上の分岐を復元した。堰の標示と多摩水道橋交差点の起伏も調整。開始地点の「登戸陸橋・側方道路」を選び、5 で運転席、W で前進、A・D で操舵、Space で制動。現地規制と推定部分は [登戸](native033r2/nobo.md)、[堰](native033r2/seki.md)、[多摩水道橋](native033r2/tama.md) を参照。以下は前版の記録。

# REAL CITY 川崎 0.3.3-R　Performance Stabilization & Road Refinement

[試遊と検証](native033r/README.md) ｜ [堰の実景照合](native033r/seki.md) ｜ [道路監査](native033r/terrain.md) ｜ [交互走行比較](native033r/final.md) ｜ [処理別診断](native033r/diagnostics.md) ｜ [車両接続仕様](native033r/VEHICLE.md) ｜ [十勝への引き継ぎ](engine-prep/MIGRATION.md)

個人試遊での受入待ち。許諾済みの南武を継続し、0.3.3から堰交差点、勾配、接地、路面の事前生成と視界外の描画を変更した。過去の性能目標をすべて満たした段階には至っていない。下記は前版の履歴。

## REAL CITY 川崎 0.3.3　Urban Finalization

[試遊・検証報告](native033/README.md) ｜ [道路面と勾配](native033/ROADS.md) ｜ [高架](native033/BRIDGE.md) ｜ [性能対策](native033/PERF.md) ｜ [車両接続仕様](native033/VEHICLE.md) ｜ [十勝向け手順](engine-prep/MIGRATION.md)

個人試遊用。南武の採用元は前版と同じ af340cc3。地上道路を交差点でつなぎ、陸橋の材質と勾配、室内の準備処理を調整した。走行の安定性と一部の道路整合に課題が残り、第一期の完了承認は保留。

## REAL CITY 川崎 0.3.2-U　Upstream Update

[試遊・取込と検証報告](native032u/README.md) ｜ [宿河原の比較](native032u/SHOPS.md) ｜ [移植元と許諾](native032u/SOURCES.md) ｜ [実機結果](native032u/results.json) ｜ [十勝への手順](engine-prep/MIGRATION.md)

0.3.2-Rに南武の9コミットを統合した個人試遊版。宿河原の駅前広場、店舗と窓越しの室内、JR駅名標、非常停止ボタン、道路の白線を更新した。配布版の「地点選択」から「宿河原駅前」へ移動する。許諾素材はGitの外で管理する。

## 0.3.2-R　Urban Refinement & Performance

[試遊方法・開発報告](native032r/README.md) ｜ [登戸陸橋](native032r/CROSSING.md) ｜ [鉄道案内](native032r/RAIL.md) ｜ [店舗の看板](native032r/SHOPS.md) ｜ [実機記録](native032r/results.json)

R は 0.3.2 と共通化準備版を残した独立試遊版。南武の描画・鉄道・歩行を継続し、登戸陸橋の走行経路、向ヶ丘遊園北口の黒文字、駅の案内、店舗の重複と起動中の処理を修正した。試遊版は許諾済みの手元環境で組み立てる。リポジトリに実行用の素材一式は含めない。

## 0.3.2　Performance & Identity Restoration

**共通エンジン移行準備**　[性能差分と独立検査](engine-prep/README.md) ｜ [十勝への適用手順](engine-prep/MIGRATION.md) ｜ [宿河原・遊園の看板比較](engine-prep/SIGNS.md)

試遊版の履歴は `c1277859f93bf1f19a2891fe637186081f99b604`。移行候補の処理は engine-prep に分け、試遊版の組立・起動からは呼び出さない。川崎モジュールで `node engine-prep/check.mjs` を実行すると地域データなしで接続条件を検査できる。

[試遊と再構築](native032/README.md) ｜ [実機比較](native032/VERIFICATION.md) ｜ [数値](native032/results.json) ｜ [出典と利用範囲](docs/ASSET-REGISTER.md) ｜ [課題](BACKLOG.md)

南武エンジン上で駅前の固有景観を復元した個人試遊版。広域・地区・地上・追従・運転席・自由視点を 1〜6 で切り替える。U で広域地図を開き、駅や道路の近くへ移動できる。ユーザー受入前。以下は保全した過去版の記録。

# REAL CITY 川崎 0.3.1　Native Engine & Urban Fusion

[試遊版と再構築](native031/README.md) ｜ [歩行・描画の記録](native031/results.json) ｜ [権利と利用範囲](native031/SOURCES.md) ｜ [課題](BACKLOG.md)

最新版は個人試遊用で正式承認前。旧 0.3 は未完成・未承認として保管する。旧版の起動ファイルは以前の状態を再現するために残している。0.3.1 は専用の組み立て先 REAL-CITY-0.3.1 内から起動する。

---

# 川崎 0.3 Rail Direct　個人試遊・受入待ち

[原本接続の操作・ビルド手順](docs/rail-direct.md) ｜ [検証結果](verification/rail-direct/results.json) ｜ [入力台帳](verification/rail-direct/source.json)

試遊ファイルは REAL-CITY-0.3-Rail-Play.html。左上の版表示は 0.3 R。G を押して駅名を開く。ホームは約8秒待ってドラッグで車両を確認し、内観では W で改札を通過する。通常の改札画面で発券と精算も試せる。個人用試遊ファイルと南武原本は Git 管理外。直接版は許諾済みの固定版を指定し、tools/portable.py --rail で生成する。以降の無指定の起動・配布手順は旧版用。

# REAL CITY 川崎　0.3 Stations

**G で改札・駅設備へ**。W で改札を通過。画面下の「券売機へ」から E で発券、「改札へ」で戻る。改札内は「精算機へ」。駅名からホームとエスカレーターを選べる。踏段に乗ったらキーを離す。P で画面表示を切り替え、Esc で終了。

[配置・操作と部品の使い方](docs/stations03.md) ｜ [駅設備の実機検証と配布版の作り方](docs/station-validation03.md)

## 0.3 Engine Fusion の基本機能

個人試遊用。開発枝 dev/kawasaki。登戸・向ヶ丘遊園・宿河原を核に、新百合ヶ丘、和泉多摩川、武蔵小杉、川崎、南側住宅地へ地図を拡張。

[移行報告](docs/engine03.md) ｜ [試験結果](docs/validation03.md) ｜ [区画の読み込み](docs/stream03.md) ｜ [地理・店舗](docs/region03.md) ｜ [広域の鉄道](docs/track03.md) ｜ [車両](docs/rail03.md) ｜ [外部接続と共通部品](docs/link03.md) ｜ [素材台帳](docs/ASSET-REGISTER.md) ｜ [引き継ぎ](HANDOFF.md)

試遊 ZIP を展開し、REAL-CITY-0.3-Play.html を Windows は Edge または Chrome、Mac は Chrome で開く。WebGL 2 を使用。単体版はサーバー・ログイン・通信不要。Windows で試験し、Mac 実機は未検証。8 で軽量表示。起動直後に L で向ヶ丘遊園駅南口、Shift + L で北口へ移動する。南口の和文・英文は昼は黒、夜だけ暖白色で点灯。北口は壁面照明のまま。

|操作|動作|
|---|---|
|U、広域地図|20駅・3住宅地の制作状況、俯瞰・地上・運転席。宿河原から久地方面へ出発して旧境界を通過|
|WASD、ドラッグ|地上を歩く、見回す。広域の地上は近隣道路から開始|
|T、レイヤー|昼、夕暮れ、夜、朝。歩行者と車、詳細・軽量の切替|
|N、Shift + N|登戸の見どころを順に移動。画面下から直接指定も可能|
|M、WASD、マウスドラッグ|高架下の自動歩行、手動歩行、見回し|
|P、Esc|パネルの表示切替、通常画面に戻る|
|1・2・3・9|登戸・向ヶ丘遊園・坂道・宿河原|
|0、V、スペース|運転席で出発、追従との切替、停止・再開|
|L|駅看板を順に表示|

## 復元

dev/kawasaki の real-city-kawasaki/ で Python 3.9 以降の標準ライブラリを使う。Mac は python3 に読み替える。

```
python -B tools/protect24.py
python -B tools/portable.py
python -B serve.py --check
```

単体 HTML はここ、試遊 ZIP は work/dist/、検証用の展開先は work/portable-check/ に生成。地理データは同梱。開発用の HTTP 起動は Windows で Start-REAL-CITY.bat、Mac で python3 -B serve.py。共通部品だけ試すには [urban/sample.html](urban/sample.html) を直接開く。十勝の街区は配置規則を示す仮想例。

## 管理範囲

承認基準は 0.2.3 Detail 1。0.2.4 は正式受入待ち。個人試遊と非公開開発に限定し、改変元・商標の外部公開条件は別途確認。Gitには原本と数値記録を収録。実景資料、映像、比較 HTML と試遊版は版別にローカル保管。過去の資料の版名・evidence/ へのリンクは当時の配布物を指す。
