# 川崎 0.3 Stations ｜ 駅設備と歩行

ベースは [0.3 Engine Fusion](https://github.com/himeshimo/delivery-tycoon/commit/5947d86ded8821c034e5300ac3b62d3d43a5c7d8)。個人試遊向け追加版。受入待ち。

## 試す

「街を巡る」から「改札・駅設備を巡る」を選ぶ。起動直後の登戸ツアーからも G で移動できる。下の駅名を開くと全12地点。G で次、Shift + G で前、P で表示を隠し、Esc で通常操作に戻る。

- W で正面の幅広改札へ進む。初期状態は IC 有効。読取部の表示が変わり、扉が開いて通過できる。改札内から「改札へ」を押すと出場方向を向く。S で後退、ドラッグで見回す。
- IC をオフにして近づくと扉が開かない。少し戻って再タッチするか、「券売機へ」から E で模擬発券し「改札へ」。緑の IC 専用通路は紙券を受け付けない。JR 登戸の右端は出場専用に設定した。
- 入場後は「精算機へ」から E で模擬精算できる。紙券・精算済の状態は出場時に消える。決済、運賃計算、乗車券の永続保存は行わない。右上の音量は駅設備と踏切で共用。
- エスカレーターは W を押し、上昇または下降が始まったら手を離す。途中で自由に見回せる。ホームの観察位置では線路への転落を避けるため歩ける範囲を限定している。
- 駅を選ぶと当該線の列車を接近状態に移す。時計は T の時間帯と運行の経過秒で決まる。時刻表の配信は行わない。未運行の逆方向は方面案内。実際の移動や乗換には使用しない。

## 既存配置との照合

|対象|通路数|操作できる券売機＋精算機|配置・省略|
|---|---:|---:|---|
|JR登戸|10|3＋1|中央デッキの既存正面。券売機を左、幅広通路を左端と中央に配置。参考実装の12通路・券売6台から縮小|
|宿河原|3|3＋1|入場時右手の窓口と券売機、正面のホーム階段を維持。参考実装の4通路に対し訪問記の自動3通路を採用。右の有人側は閉鎖表現|
|小田急登戸|7|2＋1|既存の中央改札側。参考実装の2列を1列へ。北口改札は未実装。踏切側の青い駅名板と高架下の店舗は既存位置を維持|
|向ヶ丘遊園 南口|5|3＋1|柱を避けて中央の幅広通路を右へ寄せた。跨線橋の上端を維持し下部を折れ曲がる階段とし、下端を旧位置から約0.9 mホーム側へ移動。券売機・精算機を左に配置|
|向ヶ丘遊園 北口|4|3＋1|外壁・柱・運賃表の位置に合わせ、券売機を左、改札を右に配置。既存の外壁照明を保持|

計29通路、券売14台、精算5台。入口の自動機を集計し、古い壁際の装飾模型は除外した。発車案内は改札5基、ホーム8基。南武線と小田急線の運行中の2編成に合わせて表示する。駅舎内の照明・行先表示板・券面・機種・高さ・台数・精算機の向き・通路ごとの入出場制限・エスカレーターの運転方向は試遊用の推定を含む。改札内から全ホームまでの連続歩行、駅員、旅客の乗降や全実機の再現は未対応。

[JR登戸](https://www.jreast.co.jp/estation/stations/1212.html)・[宿河原](https://www.jreast.co.jp/estation/stations/839.html)の駅案内と[JR登戸の写真解説](https://ameblo.jp/s-limited-express/entry-12620692596.html)・[宿河原の写真解説](https://ameblo.jp/s-limited-express/entry-12657897306.html)で券売側や改札とホームの関係を照合。JR公式の構内図画像本体は取得できなかった。訪問記は整備前の姿を含む。小田急は[登戸](https://www.odakyu.jp/station/noborito/homeview/)・[向ヶ丘遊園](https://www.odakyu.jp/station/mukogaoka_yuen/homeview/)の立体図と既存入口を照合。施設の実測・現地での現況確認は未実施。

## 分離と移植

[改札・券売・精算・音](wickets03.md) ／ [発車案内](led03.md) ／ [踏段・手すり・搬送](escalator03.md) ／ [素材台帳](ASSET-REGISTER.md)

- [StationKit03](../engine/station-kit03.js) は地図と画面操作に依存しない。Three.js の後に wickets03.js、led03.js、escalator03.js、station-kit03.js を読み込む。単位 m、上 +Y。StationKit03.list() または街の RealCity.stationAssets() で出典、原点、全5種を取得できる。既存27種の一覧と互換性を維持した。
- [配置と歩行](../engine/fittings03.js) は建物側の基準軸を1回だけ Three 座標に変換する。駅前から見て u は右、v は奥。改札のローカル座標で z は v と逆。改札内外、機器との距離、通路、各階の高さを分けて判定する。駅舎は従来の近距離表示を維持し、設備は詳細69 m・軽量36 mで必要になった駅から作る。ホームの表示面は駅と方向ごとに共用する。
- 部品は川崎版内に収録。十勝版や共通基盤は変更していない。別路線で使う際は駅別の配色・方面設定と運行入力、駅の座標・歩行領域を追加する。共通化の実施前に統合管理室と調整する。

```js
const kit = StationKit03.create(THREE, rail)
const gate = kit.make('gate', {operator:'jr', wide:true, number:1})
const ticket = kit.make('ticket', {operator:'odakyu'})
const board = kit.make('display', {station:'宿河原', double:true})
const flight = kit.make('escalator', {rise:3.5, run:6.06, wide:1, up:true})
// .group を各設置位置に置き、フレームごとに実行
gate.update(dt, {x, z, valid:true, volume:0})
ticket.update(dt)
kit.led.update(dt, {phase:'day', camera})
flight.update(dt)
// すべての利用終了時に kit.dispose()
```

[試験と復元の記録](station-validation03.md)
