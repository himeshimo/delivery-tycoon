# 川崎 0.3 ｜ 発車案内と列車の連動

[発車標](../engine/led03.js) は、駅の改札とホームで同じ列車を案内する。南武線では緑・橙の2段LED、小田急線では青を基調にした液晶風の2段表示を用いた。発車時刻は試遊中の予測で、実際の列車の時刻表や遅延情報は配信しない。

|対象駅|試遊中の先発・次発|反対側の方面案内|
|---|---|---|
|JR登戸|1番線、各停 立川|2・3番線、川崎方面|
|宿河原|1番線、各停 立川|2番線、川崎方面|
|小田急登戸|3・4番線、各駅停車 新宿|1・2番線、小田原・片瀬江ノ島方面|
|向ヶ丘遊園|3・4番線、各駅停車 新宿|1・2番線、小田原・片瀬江ノ島方面|

南武線は宿河原から登戸へ進む6両、小田急線は向ヶ丘遊園から登戸に進む10両が対象。行先は[既存の列車前面](../engine/rail03.js)と一致させた。列車の走行を実装していない逆方向では方面案内と現在時刻だけを表示する。2・3番線や3・4番線は同方向のホームをまとめた表示で、未確認の個別発着番線や折返し・臨時運用は案内しない。

## 時刻と連動条件

- [運行処理](../railway.js) の更新後に速度、列車先頭位置、次の停止位置、停車残秒、周回条件を読み取る。通常は次発情報を出し、到着まで約15秒で「接近」、停車したら「停車中」、残り3秒で「発車間近」、走り出しの約4 mは「発車」を表示。発車すると予測欄を1行繰り上げる。
- 各駅での加減速を区分し、加速0.94 m/s²・減速1.12 m/s²、現行の最高速度、12秒の停車、路線末端からの再進入を含め、当該駅での次の2回の発車を求める。次発車両は同じ編成の次の周回。運行側が0.05秒以下の刻みで走るため、連続時間で算出する予測とは僅差が出る。分表示の境で1分変わる場合がある。運行側で加速度や周回方法を変える場合はこの予測と試験を再点検する。
- 朝08:00、昼12:00、夕方17:30、夜20:00を時間帯変更時の仮の起点にする。時計は運行と同じ経過秒で進む。時間帯を変えると表示時刻だけを変更し、駅への移動時は変更後の列車位置で予測し直す。点灯面は昼夜とも自発光相当の材質で、周辺を照らす光源にはしていない。
- 改札口の表示面と同駅のホームでテクスチャを共有し、分表示や状態が変わったときだけ再描画する。駅名と方向ごとに最大1面。カメラ付き更新では210 m以上の標体を隠す。列車のデータは変更しない。

## 移植と権利

出典表示は「Himeyama / 南武線シミュレーター、発車標の描画処理を改変」。ユーザー申告の制作者許可に基づく個人開発・試遊向け。一般再配布・公開は別途確認する。駅の写真、構内図、時刻表、外部フォントや画像を同梱しない。

|固定版の原典と Git blob|採用・変更点|
|---|---|
|[app/led.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/led.js) `bdae3bc16ae8a263612ecb945639521428862939`|字形変換 `glyph`、点灯列 `lit`、描画 `drawBoard`、128×32ドット、1320×454画素、緑札と2段の配色、表示面1.86×0.64 mを直接移植。試遊時計、状態欄、逆方向案内を追加。原典が[別作品](https://github.com/Himeyama/nambu)を出典とする固定字形表は含めず、数字を自作、漢字は端末の書体から生成。種別は2文字の「各停」に省略し、小田急は別デザインに変更。|
|[app/stations.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/stations.js) `30debea09fe68b7f34fa236031900566271f47ab`|表示面の両面設置、面の周囲2 cmの縁、中心から左右70 cmの吊り棒、ホーム床面から中心2.68 mを参照。吊り長を設置先で指定可能とし、筐体奥行きは約16 cmに調整。|
|[app/stations-data.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/stations-data.js) `44690ff602d88dd598487ba1eeadee6bac930233`|登戸の1番線と2・3番線、宿河原の1・2番線、階段と上屋の区分を照合。川崎版の駅座標と運行を保持。|

## 現地資料と推定範囲

- JR東日本の[登戸駅](https://www.jreast.co.jp/estation/stations/1212.html)・[宿河原駅](https://www.jreast.co.jp/estation/stations/839.html)の案内、[登戸の時刻表](https://timetables.jreast.co.jp/timetable/list1212.html)・[宿河原の時刻表](https://timetables.jreast.co.jp/2701/timetable/tt0839/0839010.html)、[登戸のホーム写真解説](https://iijan-noborito.jp/jr-noborito-station/)・[宿河原の乗車位置](https://wadattsu261.com/content/shukugawara-nambuhome-info/)で方面と番線を照合。JR公式の構内図PNGはこの調査では画像本体を開けず、機器位置は実測していない。
- [JR登戸の改札と券売機](https://ameblo.jp/s-limited-express/entry-12620692596.html)と[窓口案内](https://rekichiri.com/noborito-midori-madoguchi/)では入場時に左側、[宿河原の改札写真解説](https://ameblo.jp/s-limited-express/entry-12657897306.html)では入場時に右側に券売機。2019～2020年の訪問記を含むので現在の位置、台数、精算機との正確な離隔は未確認。
- 小田急の[登戸駅構内案内](https://www.odakyu.jp/station/noborito/homeview/)・[向ヶ丘遊園駅構内案内](https://www.odakyu.jp/station/mukogaoka_yuen/homeview/)・[登戸駅時刻表](https://www.odakyu.jp/station/pdf/noborito.pdf)、[登戸のホーム案内](https://wadattsu261.com/content/noborito-odakyuodawarahome-info/)・[向ヶ丘遊園の改札とホームの解説](https://iijan-noborito.jp/mukogaokayuen-station/)で方面、番線、改札付近の案内を照合。発車標の個別機種、書体、寸法、細かな設置点、配色は推定。

## 組み込みと試験

`Led03(THREE, rail)` の `create({station,reverse:false,double:false,hang:0.35})` は中心が原点、上が +Y、正面が +Z のグループを返す。駅名は上表に合わせる。吊り棒は筐体上端からの長さを m で指定。両面は `double`、逆方向の案内は `reverse`。列車未接続時は方面案内。毎フレーム `update(dt,{phase,night,enabled,camera})` を呼び、`stats()` で予測と更新回数を取得し、終了時は `dispose()` で共有資源を解放する。

川崎版のルートで `node tools/led03.cjs`。ローカルの実データで4駅の接近、停車、発車、次の周回の到着後を確認。既定シナリオの次周発車予測と運行上の差の絶対値はJR約0.09秒、小田急約0.10秒。時間帯、日付の繰り上がり、掲示板の寸法、面共有、距離制御、廃棄も確認した。Node の Canvas 代替は描画手順の試験用。別途 Windows のオフライン Edge で4種類の表示面を描画し、日本語の収まりと時計の配置を確認した。端末書体による差と macOS は未確認。
