# 川崎 0.3　車両・改札機・券売機の原本接続

対象は Himeyama 制作の [南武線シミュレーター固定版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)。利用者申告の制作者許諾を前提とするローカル試遊用。アダプターと試験コードを管理し、原本、原本を含む実行ファイル、試験画像は作業領域に保全する。一般向け再配布は未確認。既存版の [車両](rail03.md)・[駅設備](wickets03.md) の記録と区別する。

## 車両

- [tools/stock_direct.py](../tools/stock_direct.py) は固定版 [app/main.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/main.js)（Git blob `ab78365dc7b9a6e1f8db3d9c61c7b863de9a50ed`）から `tune`、`makeTrain`、`placeCars` の関数本体をそのまま取り出し、川崎の座標と時刻を渡す。原作のアプリ全体の起動処理は呼ばない。依存モジュールと素材の Git blob は `work/direct/manifest.json` に出力される。
- [engine/stock-direct.js](../engine/stock-direct.js) で Three.js の GLTFLoader に原本の2ファイルを渡す。南武線は `e233-nambu-6cars.glb` の6両。小田急は `odakyu-4000.glb` の6両から原作 `trains.js/consist` が中間車を増やして10両にする。車号、運転台、座席、窓、台車、集電装置、連結部を原寸で使用する。原作 `stock.js` の車長20 m、台車間隔14 mを保持。川崎の線路上の東・標高・北を Three.js の X・Y・−Z に写す。原作の `way=-1` に対応する立川・新宿方向なので、両編成とも元モデルの Car6 が先頭になる。
- `trains.js` の前尾灯、行先表示、影用形状、`couplers.js` の連結部分、`bake.js` の頂点属性・外装の汚れ・車内照明、`light.js` の材質と空の反射、`gates.js` の両開き扉を使用。運行側が出す進行方向基準の左右を、原版の川崎方面を向いた座標に直して各車の扉に渡す。軽量設定でも原本を維持する。従来の車両は位置情報の参照に使い、旧車体・台車・車輪の描画を抑止する。
- 南武線車内は `cabin.js` の扉位置から `doorheads.js` の2画面式案内を生成。原作の表示内容にゲーム内時刻、停車、Journey の到着予定、カメラに最も近い車両番号を渡す。編成で表示テクスチャを共有する。小田急4000形は元の `makeTrain` でもこの案内画面の生成対象外。
- 反射は原作の計算空を PMREM に変換。夜間の反射強度は昼間の13%に調整した推定値。都市全体の光源・霧・影・トーンマッピングは川崎側を使用。原作の都市全体向けカスケードシャドウと空の写真はこの車両接続に含めない。全域の運転台操作、乗降、各駅でのホーム端の離隔、集電舟と全架線の接触はこの単体試験の対象外。

|原本ファイル|固定版の Git blob|
|---|---|
|e233-nambu-6cars.glb|b40062a442eb8c40a95068b793bd13c83149cef6|
|odakyu-4000.glb|a0b776e77bcc2d4d5bf3a14dd627eefc52d6a734|
|app/textures/train.jpg|d0912a9d5fd2ca33e65e53529a3ad4448cac36f1|
|app/textures/train-odakyu.jpg|ae89b48a49030af5f76507ba03afa5e98cbe733f|
|app/textures/cabin.webp|52f127e0bf6e753ec446b734270ba16a6c5e0b6c|
|app/textures/cabin-odakyu.webp|3c4fba3cb5b0d3da8b200f6b4ab4b36650b055b2|

## 改札機・券売機

- [engine/wickets03.js](../engine/wickets03.js) が `scenery.js/Builder`、`wickets.js/wickets`、`passage.js/Turnstiles`、`sellers.js/sellers` を実行する。川崎の各駅で確定済みの位置、通路方向、通常・幅広、IC専用、機番を維持するため、[tools/wicket-link.cjs](../tools/wicket-link.cjs) で既設の単通路指定と表示用UV範囲の取得を追加した。原作の複数通路呼び出しは既定値を維持する。
- 改札機中央の位置を表す非表示マーカーのXだけを厳密な0に揃えた。左右の `-0.0` と `0.0` が原作の通路識別で別物になるのを防ぐ。扉の頂点、通過判定、開閉、タッチ位置の計算は原作の処理。川崎のIC・乗車券・精算状態で通行許可を一時的に制約し、筐体との衝突処理、結果表示と通過イベントは川崎の仕様を保持。
- JRの券売機は原本材質と形状を使用。原作の登戸駅でも精算機は `ticketing` が `sellers` を回転配置する構成。川崎では同じ形状を駅のローカル座標に回転配置し、精算画面と小田急向けの表示、紙の排出・操作は従来の川崎版を使用。運賃や精算額を計算する機能は含まない。
- 拒否音と扉作動音は原作 `sound.js/Sound.tap` を使用。第三者MIDI由来のIC音源は同梱せず、読取成功の電子音と発券音は既存の合成音を維持。参考写真・フォントファイルを新規収録しない。

## 検証

川崎ディレクトリでローカル依存を結合後、Playwright と Microsoft Edge がある環境で次を実行する。

```text
node tools/stock-direct.cjs work/direct/bundle.js
node tools/wicket-direct.cjs
```

Windows の Edge 159.0.4402.78 をオフラインで実行。車両は直線上の南武線6両と小田急10両で、先頭・最後尾の位置、前尾灯、外装画像と車内用3Dテクスチャが実データに更新されること、半開時の全16両の扉位置、閉扉、非表示、片付けを確認。両編成が入る試験画角で閉扉時412回・947,800三角形、半開時504回・956,888三角形。都市全体のFPS測定は別途必要。

改札は事業者2種、幅2種、方向3種、更新頻度3種、進行方向2種、通行資格2種の合計144通りで48通過・96拒否を確認。JR・小田急の券売機と精算機計4種の形状・表示・出券を確認。試験時の音量は0。実際の聞こえ方は未確認。試験記録は `work/rail03/direct-stock.json`、`direct-wicket.json` と同じ場所のJPEG。旧版の `node tools/rail03.cjs`、`node tools/wickets03.cjs` も合格。

## 停車時の乗降口とホームドア

[tools/doors-direct.cjs](../tools/doors-direct.cjs) を `node tools/doors-direct.cjs` で実行。結合済みの `work/dist/REAL-CITY-0.3-Rail-Play.html` の複製に検査用の参照だけを追加し、Edge 159.0.4402.78 のオフライン環境で4駅停車を検査した。再現用に指定の試遊版HTMLを引数で渡すこともできる。全128口の記録は `work/rail03/direct-doors.json` にある。

1. 各編成の Journey を到着1秒前、到着2秒後、5秒後、33秒後に進める。半開時に現れる原本GLB由来の扉メッシュの全頂点を車両ごとに集め、前後位置の連続性から4口に分ける。各開口の中心と幅を線路座標へ変換し、先頭車の正面と進行方向も照合した。
2. [gates.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/gates.js) の `centers` が返す順に対応づけ、ホームドア各対の基準位置との差を線路の接線方向に投影した。全開時の左右の扉の描画行列から開口の半幅を求め、車両扉半幅と中心差を差し引いた値を片側余裕とした。向ヶ丘遊園は固定版 `rides.js` が `doors: null` を指定するため、設計上の中心線との比較だけを行った。

|停車地点|先頭方位（北から時計回り）|進行方向から見た開扉|ホームドア種別|前後の最大中心差|最小片側余裕|車両扉中心からホーム端までの横距離|扉下端とホーム基準高の最大差|
|---|---:|---|---|---:|---:|---:|---:|
|JR登戸|295.6°|左24口|wall|61 mm|244 mm|64〜215 mm|49 mm|
|宿河原|297.1°|左24口|bar|23 mm|282 mm|200〜274 mm|47 mm|
|小田急登戸|27.8°|右40口|panel|33 mm|422 mm|154〜274 mm|30 mm|
|向ヶ丘遊園|64.7°|右40口|原版に設定なし|68 mm|対象外|115〜285 mm|83 mm|

ホームドアがある3駅の88口すべてが開口内に収まり、左右の向きと再閉扉を確認した。横距離は車両扉の厚みの中心と原版 `lines.edge` の設計線との比較で、下端の基準はレール面から1.10 m。数値はシミュレーション内部の値であり、現地の実測、車体全体の最小隙間、床の段差、乗降の安全性を示すものではない。急な線形変化や勾配のある箇所の離隔は引き続き検証が必要で、試験では扉や車体を拡縮していない。
