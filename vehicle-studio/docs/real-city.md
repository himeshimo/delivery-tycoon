# REAL CITY 接続仕様　0.3

車種の外観と可動制御を単独で使用できる。都市側は位置・向き・車速・制動・灯火・カメラの決定を担当し、スタジオのUIや試験路を読み込む必要はない。既存のREAL CITYにファイルの追加・上書きは行っていない。

## 読み込み

Three.js r160 を想定。生成版では vendor/three.min.js、instruments.js、kit.js、plates.js、badges-pcx.js、pcx.js、cabin.js、van.js、gyro-decal.js、gyro-cockpit.js、gyro.js、vehicles.js の順に通常の script として読み込み、次のように生成する。

```js
const bike = VehicleLibrary.build('pcx', false, true); // 車種、軽量化、固定部の結合
bike.paint(0x324e6c);
scene.add(bike.root);
```

GLB を使う場合は、同じバージョンの Three.js と GLTFLoader を使用し、サーバーまたはアプリのアセット機構から読む。以下は three と three/addons/ を解決できるブラウザーの ES モジュール例。試遊版HTMLはローカルファイル制約を避けるため生成版を使っている。

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.THREE = THREE;
await import('./instruments.js');
await import('./kit.js');
await import('./plates.js');
await import('./vehicles.js');
const loader = new GLTFLoader();
const [file, bag] = await Promise.all([
  loader.loadAsync('./assets/PCX-125-game.glb'),
  loader.loadAsync('./assets/DeliveryBag.glb')
]);
const bike = window.VehicleLibrary.fromGLB(file, bag);
scene.add(bike.root);
```

軽ワゴンなら DURVAN.glb または DURVAN-game.glb を用い、バッグ引数を省略する。fromGLB は受け取った scene から車体を移す。複数台で同じ scene を渡さず各台に別の階層を渡す。可変マテリアルを個別に複製し速度表示を新しいテクスチャに置換する。スタジオの生成版は同一材質の固定物をまとめている。読み込んだ詳細GLBは編集用の分離を保ち、描画回数が多い。既存の都市測定値は結合済み生成版の結果。

## 毎フレームの入力

```js
function updateVehicle(v, pose, input, dt) {
  v.root.position.set(pose.x, pose.roadY, pose.z);
  v.root.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
  v.apply({
    speed: input.mps * 3.6, steer: input.steerDegrees,
    lean: v.def.code !== 'van' ? input.leanDegrees : 0,
    head: input.lowBeam, highBeam: input.highBeam,
    clock: input.hhmm, fuel: input.fuelFraction, odometer: input.kilometers,
    gear: input.selector, idle: input.idleStop, warning: input.warning,
    brake: input.braking, signal: input.signal,
    night: input.night, wiper: input.wiper, bag: input.hasRack
  }, dt);
}
```

| 入力 | 単位・意味 |
|---|---|
| pose | 軸間中央の路面位置 m、pitch は上り正、yaw は左正の rad。前方単位ベクトルが (dx, dy, dz) のとき yaw は atan2(−dx, −dz)、pitch は atan2(dy, hypot(dx,dz)) |
| dt | 秒。停止中もウインカーを進めるなら速度0で時間を進め、ポーズ時は0。長い中断後は積分を分割する |
| speed | km/h。車輪は走行距離を半径で割って回転。試験範囲は非負。バック走行の表示は未検証 |
| steer / lean | 度。正が左。スタジオの操舵角は各 ±30°、PCXの傾斜は ±30°、GYROのスイングは ±24°。DURVANの操舵は前軸中心の仮想角からトレッド・軸距を使い内外輪に分ける |
| head / brake / night | 真偽値。前照灯、制動灯、車内・計器の夜間表示。尾灯は前照灯、ハイビームまたは制動で点灯。路面への照射は都市側の担当 |
| signal | off、left、right、hazard。0.74秒周期で0.39秒点灯 |
| bag / wiper | PCXのラック一式の表示 / DURVANとGYROの前面ワイパーの往復。停止指示後は待機位置に復帰 |
| highBeam | 真偽値。青い表示灯と前照灯。試験路ではスポットの向き・広がり・強度も変化 |
| fuel / odometer | 燃料比率0〜1、積算距離km。PCXとGYROは小数1桁、DURVANは整数6桁。初期値は0.82と128 |
| clock | PCXの時刻を半角HH:MMで指定。初期値10:00。外部時刻には接続していない |
| idle / warning / lampTest | アイドル停止、警告灯、表示確認用のテスト点灯。車両の故障や診断動作はシミュレートしていない |
| gear | DURVANの表示 P、R、N、D、L。省略時は停車中P、移動時D。試験路は信号停止中もD |

すべての値を毎回渡す。省略時の既定値は速度・角度0、フラグfalse、ウインカーoff。車体色は v.paint(色, ツートンの真偽値) で変更。カメラは v.model.getObjectByName('CockpitEye').getWorldPosition(out) 等で取得。追従は v.def.ride / target を root のローカル座標で使用すると、二輪の傾きを追従カメラから分離できる。路面の高さが既にタイヤ中心の場合、必ず路面まで戻す。

## 当たり判定・運用

catalog の collision.size は XYZ。centre は車体原点からの局所オフセット。矩形の一次判定用で、ミラーや装備は含まない。狭路では最低でもPCX幅0.884 m、DURVAN幅1.822 mを見込み、傾斜・旋回・積載時には追加の安全域や装備別の形状を計算する。乗員、衝突応答、道路交通ルールや接触検出そのものは未実装。

VehicleLibrary.gameplay だけを変えると試験路の暫定加速・減速・坂の補正を調整できる。PCX は2.95 / 4.00 m/s²、DURVAN は2.23 / 3.70 m/s²、勾配補正係数は0.39 / 0.54。公表諸元からの実測加速ではない。cargo、weather、parking、fatigue、maneuver は将来のゲーム用の分類で、試遊画面に経済効果はない。

自車は高精細、他車は軽量から開始し、多数台の場合は画面上の大きさで切り替えることを推奨。境界を二つ設けて往復を抑え、車輪の位相・点滅・色を引き継ぐ。現版は手動LODのため、切替時に位相は一致しない。都市の座標変換例は tools/city-test.cjs、GLB読み戻しと可動部の試験例は tools/roundtrip.cjs。都市への恒久的な接続、多車両制御、廃棄時の共有テクスチャの参照管理は別工程。

## 0.1から0.2への変更点

内部キーは pcx / van を維持し、表示車名を HONDA PCX 125 / DURVAN、軽ワゴンの銘板を DUR:VAN に変更。DURVANのタイヤ半径は0.300 m、前後衝突中心は Z = −0.011 m。ドライバーの眼点をハードコードせずモデル内の基準点を参照。旧版ファイルを直接新制御に接続する試験は行っていない。

モデルの userData は両車の detail に計器の拡大視点を持ち、DURVANはさらに interior、cockpit、cargo で撮影位置を指定できる。各々の eye、look は m、fov は垂直画角の度。interior の撮影時は FrontSeats を一時的に非表示にする。cargo の撮影時は SlideDoorL を (−0.145, 0, 0.808) に移動する。走行前に必ず表示・閉位置へ戻す。DURVAN の BagMount は床板基準 y = 0.632 m。マット上に置く荷物は底面を 0.008 m 上げる。

## プレートの交換

取付位置は PlateMountF、PlateMountR。PCXとGYROは後部だけ。表面をローカル +Z とし、原点を取付面の中心に置いた。プレートを交換するときは親の回転を維持する。

```js
const socket = bike.model.getObjectByName('PlateMountR');
const replacement = PlateStudio.build(bike.K, 'pcx', {digits: '3521'});
const original = socket.children[0];
socket.remove(original);
socket.add(replacement);
```

逆の操作で元に戻せる。別ファイルの GLB を使う場合は、プレート GLB の scene を同じ親に追加する。DURVANは前後に別インスタンスを用意し番号を揃える。字形は plates.js の生成処理で変更できる。アセットを破棄する場合は、共有する材質やテクスチャの参照を確認してから解放する。

## 都市側への接続例

tools/city-test.cjs が 0.2.2 Signs の配布HTMLをメモリ上で開き、既存の走行経路から車速・曲率・勾配を与える。運転席では都市の既定カメラを車両眼点に合わせ、後方視界には mirrors.js を使用。組み込み先で描画・ロード・衝突判定を管理する。実装例は検査専用で、日常プレイへの恒久接続や経済システムは含まない。

## 0.3の追加と取付座標

```js
const threeWheeler = VehicleLibrary.build('gyro', false, true);
scene.add(threeWheeler.root);
threeWheeler.apply({speed:32.4, steer:5, lean:9, fuel:0.61,
    odometer:156.8, brake:false, head:true, highBeam:false,
    signal:'left', wiper:true, night:true}, 1/60);
threeWheeler.root.updateMatrixWorld(true);
const eye = threeWheeler.model.getObjectByName('CockpitEye');
const target = threeWheeler.model.getObjectByName('CockpitTarget');
eye.getWorldPosition(camera.position);
camera.up.set(0,1,0).applyQuaternion(eye.getWorldQuaternion(new THREE.Quaternion()));
camera.lookAt(target.getWorldPosition(new THREE.Vector3()));
```

- Z方向の前輪中心は −0.695 m、後輪は +0.715 m、車軸間の中点は +0.010 m。道路上の経路は軸間中央に近い原点。車両の向きと縦断勾配は root、前部だけのロールは Swing が受け持つ。後輪・駆動部には車体ロールを加えない。車体全体を二重に傾けない。スイング軸は (0, 0.205, 0.335) m。接地補正は平面を仮定し、前輪タイヤの頂点最低点に合わせて支点のピッチを反復する。
- speed は後輪軸中央での km/h。左右後輪は回転距離を 1 ± (0.520 / 2) × tan(steer) / 1.410、前輪は 1 / cos(steer) で補正。表示の各輪は個別の積算値を持つ。入力角は度、内部三角関数はラジアン。操舵は展示で±30°、スイングは±24°に制限。コースでのスイングは曲率と速度から得るバンク角の83%を試験値とする。
- 試験用の加速度1.47、減速度3.25 m/s²、勾配補正0.68。公称性能や改造車の実測値ではない。判定用にミラー・荷箱を考慮した直立時の余裕込み寸法を使う。旋回・傾斜時は外形が動くため動的な境界計算が別途必要。
- SpeedNeedleは0〜60、FuelNeedleは0〜1を各部の userData.range に写像。Odo0〜5 は0.1 km位から順に回す。距離は表示桁を超えると周回表示。車速で増える試験路の距離はセッション内の値。ワイパー2本と BladePivot は同位相で逆向きに補正する。灯火 turn / speedWarn / fiWarn / beam は計器内。トランクは DeliveryBox 単位で交換する。
- 標準生成データとGLB再読込では同じ apply を使用。独立GLBのノードは制御前の静止状態。計器の絶対角に初期角を二重加算しない。将来の車内操作は[バックログ](backlog.md)参照。


