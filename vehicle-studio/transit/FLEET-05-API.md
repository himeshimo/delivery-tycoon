# REAL CITY向け車両接続　0.5

すべて実寸m、Y上、前方−Z。各GLBに組み込んだ画像と材質を同名のBlenderファイルから編集できる。車体のカテゴリと車番は都市側の運行IDとは別に保持する。試遊用の停留所・試験運賃はターミナル配置時に上書きする。

|カテゴリ|生成と配布アセット|運行側から渡す情報|乗客との接点|
|---|---|---|---|
|BUS|TransitModels.bus(low, operator)。operatorはkawasaki / tokyu / odakyu / takushoku、空文字で十勝。assets/transit/bus-事業者.json と同じmeta|distance(m)、steer(rad)、frontDoor / middleDoor(0–1)、lights、busService|meta.boarding / alighting、layout.boardPath / exitPath、layout.seats、cameras、stopButtons|
|RAIL|TransitFleet.tokachiConsistが走行先頭側から4・3・2・1号車のasset・形式・向き・連結面間距離を返す|distance(m)、doors(0–1)、platformSide(−1または+1)、lights、livery(0新・1旧)、destination|各形式JSONのcouplers、seats、doorCentres、cameras。キロは反転するためホーム側の符号を変える|
|AIR|TransitModels.air(low, 'jal' / 'ana')、空文字でAIRDO。air-jal.json / air-ana.json|時刻からTransitFlight(t)で座標・姿勢・速度・脚の展開率を取得し、車体のupdateにdistance(m)・gear(1で展開)・lightsを渡す|Boarding_L1 / Boarding_L2、meta.anchors.boardingLeftFront。地上停止・扉側のスポットと照合して搭乗橋を接続|

4事業者の営業形態は試遊用の初期設定。都市側は区間・運賃方式と乗車口を車体から独立して管理する。busServiceの入力例は [モニター仕様](FLEET-05.md) を参照。試遊中の運賃額は例示値。

## 南武形式の路線距離程を受け取る

次は市街地側が路線の座標変換を終えた後の接続例。route.at(s)は距離程mにおける{x,h,z}、route.angle(s)は横方向オフセットに用いる向き、side(s)は軌道中心からの横変位m。姿勢は台車中心間14.4 mの弦から求め、連結面を隣車と一致させる。

```js
const poses = TransitFleet.placeOnNambuRoute(route, trainCenterMeters, side);
poses.forEach((pose, index) => {
  const car = loadedCars[index];
  car.root.position.fromArray(pose.position);
  car.root.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
  car.update({
    distance: (pose.reverse ? -1 : 1) * odometerMeters,
    doors: opening, platformSide: pose.reverse ? -platformSide : platformSide,
    livery: historicalPaint ? 1 : 0, lights: night
  });
});
```

TransitFleet.assetPath('rail-middle1200', true, true) は旧塗装・軽量の中間車GLBを返す。GLBプレイヤーは各号車の姿勢をこの例と同じ順序で設定し、走行・扉は内包クリップまたは識別ノードから駆動する。静的GLBの画面画像をリアルタイムに変える場合は車内表示器のテクスチャを更新する。試遊用HTMLは生成元を動かす。

札内〜帯広〜柏林台の駅・線形・運行時刻・乗降判定は十勝側が供給する。今回の試験路は合成線形。キハ261系を普通列車に仮配置する場合は開発用途として扱う。
