# 公共交通車両の接続仕様　0.4-R3

## BUSの客室と乗車状態

`TransitModels.bus(low)` の `meta.layout` は車体座標（メートル、+Y上、−Z前、左側の扉は−X）で記述する。独立した前・中扉の開度を `update({frontDoor,middleDoor,...})` に0～1で渡す。両扉を同時に扱う既存呼出しは `doors` を使う。高精細と軽量で同じ座標・IDを使用する。

- `seats[]` の id / node / position / eye / look / floorY / facing / group と usable / folded を参照する。Seat_04 は乗降実演に使う前方優先席。収納中の席は着席対象から外す。車椅子区画・車輪覆い・床プロファイル・運賃機器の値は `zones / wheelhouses / floorProfile / equipment` にある。
- `boardPath / exitPath` は歩道と席を結ぶ**目線**の配列。車体のワールド変換を各点に適用する。扉が十分に開いてから歩行を進める。`views` は車体内の確認視点で、eye・look・垂直画角 fov を持つ。
- `busService={routeNumber,via,destination,currentStop,nextStop}` をモデルに渡す。via は経由地配列。必要に応じて destinationEn / nextStopEn / fare / fares を渡せる。前・側・後の行先板と車内モニターが同じ状態を参照する。`stopRequested` はボタン・車内表示灯・モニターのラッチ状態。`pressedStopButton` は押下の短い時間だけボタン名を渡す。表示データの変更はGLBを焼き直さず試遊用生成器で反映できる。GLB単体には書き出し時の表示が含まれる。
- 外部入力例は `bus.update({time:12,speed:7,distance:45,steer:0,frontDoor:0,middleDoor:0,lights:true,destination:0,busService:{routeNumber:'60',via:['中札内','大樹'],destination:'広尾営業所前',currentStop:'帯広駅バスターミナル',nextStop:'中札内'},stopRequested:true})`。ボタンの親ノードは `userData.role === 'stopRequest'`。試遊画面は車内クリックと画面の操作ボタンを同じ降車要求につなぐ。

停留所名は広尾線の例、試験路は同一オーバル上の2か所の乗降場を交互に使う。実路線の距離・運行時分・運賃は都市側の管轄。[十勝バス・広尾線路線図](https://www.tokachibus.jp/route/ROSEN/R_PDF/R_60.pdf)

## 0.4-R2までの共通仕様

BUS・RAILの `meta.cameras.aisle` と `aisleLook`、BUS・AIRの `marking` と `markingLook` はいずれも車両ローカル座標の目と注視点。垂直画角は `meta.aisleFov`（既定53度）と `meta.markingFov`（既定36度）。位置・回転が変わる走行中も両点に車体のワールド変換を適用する。従来の `cameras.passenger` は着席と乗降経路の終点として使う。モデル表面の文字や布地はGLBに画像として埋め込む。

0.4の原点・進行方向・乗降アンカー・制御入力を引き継ぐ。鉄道の `livery: 0` は新塗装、`livery: 1` は旧「スーパーとかち」塗装。編集原本は rail.blend と rail-old.blend、交換用モデルは rail-high/lite.glb と rail-old-high/lite.glb。塗装ごとに使用するメッシュと材質を選び、GLB単体でも表示を再現する。実行環境では同じ車体の材質と塗り分けを切り替える。昼夜の反射は描画環境側が与えるため、外部ビューアでもHDR環境またはスタジオ照明を設定する。

展示環境は外部画像を要求せず、空・地平線・庇・窓明かりの輝度を合成した昼夜2種類の環境を使用する。粗さに応じた反射をPMREMで計算し、次回の照明切替で再利用する。車体周囲の影は1024ピクセルの方向光影マップを使用。走行・扉の変化に応じて更新し、着席時の夜間照明は室内灯と素材の発光で補う。実地の映り込みや走行位置別の鏡面映像は将来の都市側で扱う。

試遊はフォルダー直下の `Library.html` から開始する。起動時は十勝バス。ROADを選ぶと0.3の展示・テストコースを同じ画面内で開く。BUS・RAIL・AIRは自動運行する車両で、利用者向けの操作は鑑賞、乗降の実演、状態の確認に限る。

## 乗る・降りる・観察する

停車位置で「乗車実演」を選ぶと、扉が開き、乗降口から通路を通って窓側の座席まで視点が移る。「降車実演」はバスでは前扉、鉄道では別の客扉を通る。人のモデル、乗車人数、きっぷの状態は扱っていない。客席で自動運行を開始すると車窓を観察できる。「次の運行区間」は展示用の時間送り。連続運行中の動きを見るには「自動運行」を使用する。実演中のドラッグで目線を変えられる。モデル切替は停車位置から開始する。

## 実装と書き出し

`vendor/three.min.js` はThree.js r160。グローバルに空の `window.TransitModels` を用意して各モデルJSを読み込む。返り値は `{root,meta,update}`。実時間の状態駆動はJS、交換用は `assets/transit/` の各カテゴリの `-high.glb`・`-lite.glb`、編集用は同じ場所の `.blend`。各カテゴリのJSONは生成時のメタデータ。メートル・右手系、車体中央の地面・レール面が基準、前方−Z、上+Y。機首・車両前方を−Zとして配置し、車両全体の位置・姿勢は利用側が設定する。

```js
const bus = TransitModels.bus(false);
scene.add(bus.root);
bus.update({time: 0, distance: 0, speed: 0, steer: 0,
  doors: 1, lights: true, livery: 0, destination: 1, gear: 1});
const entrance = bus.root.getObjectByName('Boarding_Middle');
const worldEntrance = entrance.getWorldPosition(new THREE.Vector3());
```

| 入力 | 単位・動作 |
|---|---|
| time、distance、speed | 秒、累積m、m/s。車輪の位相は距離から算出 |
| steer | ラジアン。バス前輪の操向、鉄道先頭台車の相対ヨー |
| doors、platformSide | 閉0～開1。鉄道は−1が左、+1が右。道路・線路担当が停車とホーム側を確定 |
| lights、destination、livery | 灯火の真偽値、行先0/1、塗装0/1。各モデルの色・表示・内装構成を個別指定 |
| gear | 航空機の降着装置。展開1・格納0 |
| root、meta.cameras | ワールド変換はroot、視点はローカルの目線位置。バス・鉄道の `passengerLook` は注視点 |
| 乗降と座席 | バスの中央入口・前出口、鉄道の左右乗降口、航空機左舷L1/L2は名前付きノード。バス・鉄道の座標一覧はmeta.seats。機内座席は未定義 |

川崎・十勝の地図は同じモデルを使える。乗降判定、乗客の割り当て、経路・時刻表・駅や空港の実座標はREAL CITY側、移動先や経済イベントはゲーム側で管理する。都市側からの入力とモデル側の更新を分けてある。塗装や運賃機器は実車と運用が同じ場合に限って共用する。

## 展示用コースと編集時の注意

- バスは直線と接線の連続するカーブを周回。停車中に開閉、加速・巡航・減速・停車を繰り返す。運転台視点からの運転操作は提供していない。
- 鉄道は台車中心で線路の2地点をサンプリングし、弦方向に車体を配置する。2両連結試験は同一先頭車を逆向きに配置し、曲線上で連結点を合わせる幾何試験。営業列車の編成表とは異なる。
- 航空機は駐機スポットから滑走路へ進み、離陸、上昇、周回、着陸から駐機位置までの連続経路を使用する。展望デッキはテスト施設。空港の測量図や実際の進入方式の再現は今後の都市側の作業。
- GLBの動作クリップは扉または脚の動作と車輪回転の例。JSで動く全ての行先・発光状態・デモ経路の再生には各モデルのupdateと利用側の経路が必要。動的テクスチャは書出し時の状態をGLB内に格納している。
- メッシュの法線・材質・部品名・動作用ノードを維持する。Blenderでの手編集からJSへの自動反映はない。原稿への上書きを避け、別の作業コピーで再出力する。
- 出典と寸法の区分は [BUS](bus.md)、[RAIL](rail.md)、[AIR](air.md) を参照。看板や商標の専用図案を追加する場合は個別に利用条件を確認する。

## 再生成・検査

WindowsでNode.js、Python 3、Edge、Blenderまたはbpyを使う。試遊にはこれらの開発依存は不要。開発コピーで `npm.cmd install --prefix tools` を実行し、車両室直下から次を実行する。

```powershell
node tools/transit-export.cjs --bus-only
python -B -X utf8 tools/transit-blender.py --bus-only
node tools/bus-interior-audit.cjs . path-to-layout-check.json
node tools/bus-signs-test.cjs . path-to-local-signs
node tools/transit-test.cjs . path-to-local-results
node tools/refinement-test.cjs . path-to-fixed-views-and-timings
```

詳細・軽量モデルの切替は手動。試験記録は `evidence/transit-*.json`。市街地多数台、Mac実機・長時間運行と自動距離LODは継続課題。
