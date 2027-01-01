# 川崎 0.3 Direct ｜ 運行・扉・線路・架線

原版は [Himeyama / nambu-simulator の固定版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app)。制作者の許可についてのユーザー申告に基づき、手元の試遊環境で使用した。原本、結合後のコード、画像、テクスチャの一般再配布・公開可否はこの検証では確定していない。原本と生成物はローカルに分けて保管する。第三者に由来する素材には個別の条件がある。

## 原版から接続した部分

|原版|川崎版での接続|
|---|---|
|[motion.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/motion.js) と [trains.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/trains.js#L106)|[運行アダプター](../engine/journey-direct.js) が原版の `Journey` と `Traffic` を生成する。`Traffic.update` が地域用に渡した旅程を読み、`Traffic.add` が編成位置、速度、扉の側と開度、ホーム用の開扉情報を更新する。車体の配置と描画は別の車体モジュールで担当する。|
|[stations-data.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/stations-data.js#L8) と [rides.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/rides.js#L102)|JRは `STATIONS`、小田急は `SPECS.odakyu.stations` のホーム端データを使用する。両線とも原版の距離程が減る向きに進む。開扉側は進行方向基準に換算して JR は左、小田急は右。|
|[rails.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/rails.js#L235)、[turnouts.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/turnouts.js#L142)、[clear.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/clear.js)|[結合処理](../tools/track_direct.py) が手元の原版から軌道生成、レール頭、道床、枕木、分岐器、ガードレール、区画管理と架線柱の処理を抽出する。原版の `Junctions` と `Clearance` に川崎の既存 OSM 中心線を渡す。|
|[scenery.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/scenery.js#L53)、[surface.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/surface.js)、[catenary.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/catenary.js#L239)|原版 `Builder`、レール材、砕石、枕木と法線マップ、`mast`、`beam`、`Catenary` を使用する。地図に沿って配置した柱に対し、原版の任意路線用の処理が架線・可動ブラケット・引き留めと距離別の描画を担当する。|

## 地域への適合と限界

- [鉄道本体](../railway.js) は [線路の接続処理](../engine/track-direct.js) がある版で従来のレール、枕木、架線、柱を抑止する。橋桁・橋脚、踏切のゴム舗装、駅前の構造物は川崎の既存配置を維持した。素の 0.3 の試遊環境も引き続き独立して動作する。
- 川崎では線路頂部から地表までの標準高さが 20 cm のため、地表との重なりを避ける目的で原版の地上の枕木面を 4.5 cm、道床面を 7 cm 上げた。駅間の架線柱は川崎の従来の 34 m 間隔の候補から道路や駅を回避し、建築限界を検査した。梁に合わせて柱頂を 7 m とした。柱位置は推定。
- JR 宿河原→登戸と小田急向ヶ丘遊園→登戸を各1編成が通過する。原版 [rails.js の区間走行設定](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/rails.js#L436) に合わせて区間の外側 700 m を含め、加減速 0.8 m/s²、停車 34 秒とした。最高速度は従来の JR 16 m/s、小田急 19 m/s。停車位置は既存ホーム中心。車体中心と先頭の距離は編成長の半分。原版の [発車案内との連動](../engine/led03.js) に渡す先発・次発は同一旅程の発車時刻と次周の時刻から求める。従来の [発車案内の資料](led03.md) にある12秒停車の予測は旧版のみ。
- 川崎の範囲には原版の南武線全駅、全列車の時刻表、車両基地や待機線の座標が揃っていない。`Traffic` の両方向の実ダイヤ生成、先行列車・乗り換え時の残留列車、留置編成は未接続。実時刻の再現、全線、全運用の移植は未完了。1周は JR 約421.383秒、小田急約310.569秒。

## 検証

原本を `work/direct/src/app` に置いたローカル環境で Node 24、Python 3 と既存の Three.js を使用する。

```
node tools/journey-direct.cjs --track
node tools/rail-check.cjs
node tools/led03.cjs
```

1. [単体試験](../tools/journey-direct.cjs) で原版運行、扉、開扉情報、発車予測の繰り上がりと次周、4停車地点を照合した。さらに 480 秒進め、従来の踏切制御の10か所の閉鎖、配達車両の停止・再発進を確認した。後者は新設の信号・踏切の試験とは別に実施した回帰試験。Node 単体試験は DOM や画像を要する描画を外して形状と数値を検証する。残り2本は従来版の回帰試験。
2. OSM 71本から19軌道、分岐先端25か所、17描画区画、222本の柱・222個の支持腕、356架線区間（引留部を含む）、引留金具2個を生成。中間の試作では向ヶ丘遊園付近の分岐で水平方向約20.4 cm、JRの渡り線で高さ約6.8 cmの差が出た。分岐処理に渡す前に両方向の走行線をそれぞれ連結し、原版が高さを調整した後の中心線を列車と共用することで修正した。走行経路を2 mおきに、JR 1,648点、小田急928点で再照合した。対応する軌道の欠落は0点、水平・高さの差は全点1 mm未満。これは内部の整合性であり実測地図に対する精度を示す値ではない。
3. Windows の Edge で通信をオフにした鉄道単独シーンを 1100×680 で検証した。宿河原、JR登戸、向ヶ丘遊園、小田急登戸、主踏切のカメラで稼働した架線の描画数は順に77、186、152、186、162。各駅呼び出し8秒後の運行データは指定側に全開。WebGL エラーと HTTP・HTTPS 要求はともに0。これらは車両モデルの扉の見た目、都市全体の性能、全時刻の安全性を保証しない。

## 広域16駅と周辺の軌道

[広域側](../engine/track03.js) も Direct では原版 `Rails` の処理を512 m区画ごとに進める。京急・新幹線相当の標準軌の指定と小田急高架の床版、川崎の既存の橋脚・桁、安全な高さを確保できない道路との交差部を除外する条件は従来版から引き継いだ。原版の分岐処理は区画内で完結するため、隣接区画を跨ぐ分岐接続は未確認。広域での架線、列車運行、踏切・信号制御は未実装。

[駅の接続処理](../engine/wide-direct.js) は [buildStation](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/stations.js#L172) と [Gates](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/gates.js#L269) を使う。JRは久地から川崎までの12駅、小田急は生田、読売ランド前、百合ヶ丘、新百合ヶ丘の4駅が対象。原版の駅間距離、構造、番線を保ち、既存の広域地形の高さと原点に合わせた。ホーム周辺で原版の駅名標とホームドアを描画し、既存の街並みと重なる駅外の追加生成は実行しない。小田急の広域4駅には原版データにホームドアの指定がない。和泉多摩川の個別ホームは対象外。広域では列車運行が未接続なのでホームドアは閉鎖状態を保つ。

メモリを抑えるため、1フレームに最大1駅を生成し、詳細設定で710 m以内、軽量設定で490 m以内の近い順に最大2駅を保持する。読み込み境界前後の再生成を避けるため離れるときは追加で110 m保持する。離れた駅のモデル、個別テクスチャ、扉のインスタンスを解放し、ほかの駅でも使う扉形状や共通材質は残す。

Windows の Edge で広域の地形・鉄道データを使い16駅をオフラインで順に描画した。30ホーム、駅名標316面、可動扉1,374枚を各駅の生成データから集計した。全駅で軌道中心を表す駅基準点からレール頭の内側までの水平距離は0.53〜0.54 m。新百合ヶ丘では広域地図の駅代表点と原版駅基準点の間に20.8 mの差がある。実際の出入口位置は別途現地資料による照合が必要。駅生成16件、試験終了時の解放16件。WebGL エラーと HTTP・HTTPS 要求は0だった。`node tools/track-check03.cjs` は従来版の回帰試験として別途通過した。

この広域試験は Playwright と Edge がある環境で `node tools/wide-direct.cjs` を実行して再現する。既定の結合ファイルは `work/direct/bundle.js`。別のローカル結合ファイルを使う場合はパスを第1引数に指定する。試験に合格すると `work/direct/wide-report.json` にブラウザの版、駅ごとの軌道との距離、ホーム・駅名標・扉の数、モデルの生成・解放件数が出力される。試験は広域のみの鉄道シーンで、都市全体の回帰試験は別途必要。
