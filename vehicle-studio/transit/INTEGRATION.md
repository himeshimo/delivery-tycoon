# 公共交通車両の接続仕様　0.4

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
node tools/transit-export.cjs
python -B -X utf8 tools/transit-blender.py
node tools/transit-test.cjs . path-to-local-results
```

詳細・軽量モデルの切替は手動。試験記録は `evidence/transit-*.json`。市街地多数台、Mac実機・長時間運行と自動距離LODは継続課題。
