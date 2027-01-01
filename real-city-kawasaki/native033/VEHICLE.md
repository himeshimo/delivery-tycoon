# REAL CITY 川崎 0.3.3　VEHICLE STUDIO 接続仕様案

次期の REAL CITY 0.4 に向けた川崎側の提案。今回の成果は受け渡す情報、座標変換、検証条件の整理まで。既存の試遊車は南武のスクーターで、以下の車両の本搭載、車両物理、配達システム、他室の仕様変更は含まない。

## 参照版と役割

- 車両室の手元の提出物 VEHICLE STUDIO 0.4 に含まれる道路車両 0.3 の `docs/assets.md`、`docs/real-city.md`、`vehicles.js` と、公共交通の `transit/INTEGRATION.md`、`transit/bus.md`、`transit/bus.js` を参照した。車両室の版番号と都市の版番号は独立している。移行時は採用版の型式、ファイルのハッシュ、座標、可動部、取付点と権利の範囲を改めて確認する。
- REAL CITY は経路と入力、時刻、姿勢、接地と衝突、信号・踏切、乗降可否を確定する。車両側はモデル、局所座標での車輪・操舵・灯火・扉・計器の演出を担当する。外部ゲームには確定後の車両状態と乗降イベントを渡す。車両室の展示コース、画面、カメラ制御と時計は起動しない。
- 川崎では Three.js r170 を使う。車両室の r160 に依存する生成器と glTF 読込処理を単一の Three.js に合わせ、GLTFLoader を同じ版から解決する。二重にレンダラーを生成しない。色空間、透明材、照明、影、ミラー、可動部の生存を個別に試験する。まず車両室の許諾済みモデルで試し、原本や標章・プレート入り素材をGitや配布物へ自動コピーしない。

## 座標と車体の基準

地図の局所直交座標を右手系 XYZ・m、上を +Y、時間を秒、速度を m/s、角度を rad とする。地図座標には地域ID・座標系ID・版を付ける。補正前の道路データの整数単位を直接渡さない。都市の `world` が移動・回転してもシミュレーションは地図座標のまま保ち、描画時に一度だけ親変換を適用する。車体は +X が右、+Y が上、−Z が前。単位拡縮や左右反転を根オブジェクトに残さない。

川崎の歩行・試遊車の `face` を θ とすると水平前方は F = (sin θ, 0, cos θ)、右は R = (−cos θ, 0, sin θ)。車体の水平ヨーは atan2(−Fx, −Fz)。例えば θ=0 のとき車体の前方は地図 +Z、右は −X。操舵と車体の傾きは左を正とし、上りのピッチは正。地図の緯度・経度や住所への変換は地域側に任せる。

| 車両・内部キー | 長さ × 幅 × 高さ / 軸距（m） | 接地点・固有処理 |
|---|---|---|
| PCX 125・pcx | 1.935 × 0.740 × 1.125 / 1.315 | 前後2点。前後の半径を別々に取得し、横断勾配は路面法線から決める。車体傾斜とバッグを反映。乗車時の目線は車体の可動側 |
| DURVAN・van | 3.390 × 1.475 × 1.880 / 2.420 | 左右前後4点。前輪内外差と後輪の軌跡を分ける。傾斜演出は0。右ハンドルの眼点、ミラー、開扉域を確認 |
| GYRO CANOPY・gyro | 1.895 × 0.660 × 1.690 / 1.410 | 前1・後2点。車体原点から前軸 Z=−0.695、後軸 +0.715。前部の Swing と後部の PowerUnit を分け、後輪に前部の傾斜を重ねない。PCXとは別の加速・登坂設定 |
| バス・bus | 試作例 11.28 × 2.49 × 3.185 / 6.0 | 車体中央が原点。試作例の軸 Z=−3.18、+2.82。前後左右、前後の張り出し、内輪差、車高、中扉・前扉を評価。多軸車は軸とタイヤの配列を増やす |

上表は上記の車両室資料・実装で確認した**モデルの基準値**。特にバスは十勝の参考モデルで、川崎での採用車種・塗装・運行実績を示さない。PCX と DURVAN は軸間中央を路面へ下ろす。GYRO は軸間中央が原点の後方 0.010 m。各車体の原点と接地点は取込時に名前付きノードから照合する。車長・幅・高さの順の `dimensions` と XYZ の `collision.size`、ミラー・荷箱などを含む装備後の外接範囲を分ける。物理中心やタイヤ中心の高さを根の位置に足さない。

## 都市からの入力

| 情報 | 意味と整合条件 |
|---|---|
| tick、time、dt、vehicleId、modelVersion | 単調な更新番号、シミュレーション時刻、分割済みの経過秒、車両IDとモデル版。ポーズ中は積分を止める。同一車両・同一tickで二重更新しない |
| position、orientation、velocity、speed、distance | 地図座標の根位置 XYZ、単位クォータニオン XYZW、速度 XYZ、符号付き前後速度、累積走行距離。後退時の位相用には別途符号付き移動量を保持。地点選択を走行に加算しない |
| laneId、s、offset、deckId、surfaceId | 走行方向付き車線、始点からの距離、右正の横位置、橋面識別子、支持面識別子。IDは地図版と組にする。高さだけで階層を変更しない |
| contacts[] | 車輪ID、軸ID、局所取付点、半径、地図上の接地点 XYZ、上向き単位法線、支持面、材質、接地可否、推定区分。操舵や荷重による変位は別欄。接地のない車輪を高さゼロと混同しない |
| steer、lean、brake、gear、lights、doors | 操舵、相対傾斜、制動、選択段、灯火・方向指示、扉別開度。運転席表示には時刻、燃料比、積算距離、警告状態を併送。展示用の既定値へ毎フレーム戻さない |
| route、rules、stop、hazards | 接続車線、通行区分・規制と根拠、進行先に対応する信号・停止位置・踏切、動的障害物。規制不明は unknown。表示用データだけで進入を確定しない |

### 支持面とタイヤ接地

1. 直前の接続車線、進行方向、前回の支持面と高さを使って候補を絞る。橋のIDは0も有効。各車輪を車体から地図へ投影し、車輪ごとに同じ経路上の位置を求める。橋の出入口で前輪と後輪が別の連続面を踏む状態は許す。
2. 車線が属する橋面は `overpasses.height(id,x,z)`、地上の踏切・取付坂は `ramps.at(x,z)`、一般道は `terrain.roadAt(x,z)` を使う。路面値には地面補正 −0.6 m が適用済み。二重に差し引かない。いずれも高さ0を有効と扱う。橋面の高さ関数は周辺に余裕を持つため、車道幅や防護柵の内側かも検査する。
3. 橋面が見つからない場合に直下の地面へ落とさない。接続関係を再判定し、候補がなければ進入を止める。地下・構内は専用床の解決が必要。一般地形の `terrain.at(x,z) - 0.6` は補正済みの地表参考値。道路範囲外でこれを走行可能な車道とみなさない。
4. 中心の前後と左右の標高差を実際の水平距離で割り、縦断・横断の無次元勾配を得る。横断の正は進行方向の右が高い場合。同一面で採れない端は片側差分または隣接する接続面の高さを使う。上下の別道路をまたいで差分を取らない。複数輪は車輪ごとの高さへ支持平面を当て、残差を確認。法線に車体を合わせたうえで車種固有の傾斜を加える。
5. 取付点とタイヤ半径で接地状態を再照合する。前後輪が異なる坂にあるときはタイヤの最下点・接地の誤差も記録。車体やタイヤを拡縮して段差を隠さない。勾配変化に対する懸架や荷重移動は次期の物理試験に残す。

### JavaScript の接続例

この例の引数はホストが渡す。試験用グローバルや展示用 UI に依存しない。表面の選択、車体の根姿勢、車種ごとの入力変換を別々に試験できる。姿勢は同一面上の勾配が既に得られた場合の例。

```js
function heightAt(city, wheel) {
  const {x,z,deckId,layer} = wheel
  if (layer === 'bridge') {
    if (deckId == null) return null
    return city.overpasses.height(deckId,x,z)
  }
  if (layer === 'apron') {
    const extra = wheel.lane?.rcApron?.([x,z])
    if (extra == null) return null
    const ground = city.terrain.roadAt(x,z) ?? (city.terrain.at(x,z)-.6)
    return ground+extra
  }
  if (layer !== 'ground') return null
  return city.ramps.at(x,z) ?? city.terrain.roadAt(x,z)
}
function mountPose(T, root, pose) {
  const {position,face,grade,cross} = pose
  const s = Math.sin(face), c = Math.cos(face)
  const forward = new T.Vector3(s,grade,c).normalize()
  const side = new T.Vector3(-c,cross,s)
  const up = side.clone().cross(forward).normalize()
  const right = forward.clone().cross(up).normalize()
  const basis = new T.Matrix4().makeBasis(right,up,forward.negate())
  root.position.fromArray(position)
  root.quaternion.setFromRotationMatrix(basis)
}
function animate(v, kind, s) {
  if (s.speed < 0) throw new RangeError('reverse adapter required')
  if (kind === 'bus') {
    v.update({time:s.time, distance:s.distance, speed:s.speed,
      steer:s.steer, doors:s.doorFraction, lights:s.head,
      livery:s.livery, destination:s.destination})
    return
  }
  const deg = 180 / Math.PI
  v.apply({...s.instruments, speed:s.speed*3.6, steer:s.steer*deg,
    lean:kind === 'van' ? 0 : s.lean*deg, brake:s.brake, head:s.head,
    signal:s.signal, night:s.night, odometer:s.distance/1000},s.dt)
}
```

上の処理で `position` は接地解決後の根位置。量産時は行列とベクトルを使い回す。`s.instruments` へ車両室定義の gear、clock、fuel、warning、idle、highBeam、wiper、bag などを明示する。道路車両の `VehicleLibrary` は km/h・度、バスの `TransitModels.bus` は m/s・rad。負速度の例外は未実装の後退変換を見逃さないためのもの。バス試作は扉に一つの開度を使う。前後扉の独立制御は今後拡張する。

地上の一般道は [路面メッシュの照会](road-field.mjs) を使う。登戸広場のように独自の舗装がある場合に限り、接続済みの専用車線を apron として [車両側の補正](build.py) を一度だけ加える。例の layer と deckId は、前回の支持面・経路・高さを照合したあと呼び出す側で設定する。

## 経路・交通・衝突

- 現行の `streetcars.lanes` で from、to、length、deck、dead と接続先を調べ、`streetcars.spot(lane,s)` と交差点の曲線補間を使用する。通行不能、逆向き、車種別制限、幅・高さ不足を除く。道路図形の配列番号と車線の識別子は別。立体交差は同一平面上の近さを接続条件にしない。
- 車線の light があるとき `streetcars.state(light.signal,light.group)` の 0・1・2 を青・黄・赤へ対応付ける。信号が存在しない場合と情報不足を区別する。車線の gates、early、stop、exit と `gate.crossing.closed`、自車後端が抜ける先の空間を確認。橋上では直下の踏切に反応させない。既存のモブ車両処理と同じ時計を参照する。これらの情報を全車種へ自動適用する機能は今回の範囲外。
- 車体ローカルの衝突箱と中心を地図へ変換し、前の姿勢から次の姿勢までの移動・旋回を覆う範囲を先に絞る。次に縁石、防護柵、壁、橋脚、頭上の桁、他車・歩行者との接触を調べる。バスの内輪差と外振り、PCXの傾斜、ミラーと積載物を含める。既存の試遊車用前方制御と徒歩用 Solid だけでは大型車の通過判定を満たさない。

## 視点・乗降・LOD

- 車両更新後に行列を確定し、運転席は CockpitEye / CockpitTarget、追従は ChaseEye / ChaseTarget または def.ride / def.target を使う。バスは meta.cameras と取付点を使う。GYRO の眼点は SwingFrame 側、追従は車体全体を基準とする。カメラの親が異なる場合は目と目標をカメラ親の座標に一度変換。追従カメラは壁との間隔を検査し、車内から自車の顔や頭を描かない。
- 停車、支持面、周囲の空き、乗員枠、扉状態を確認して徒歩から乗車へ移る。乗車後は歩行側の入力・衝突を停止し、乗車中の位置を都市の地図・住所へ送る。降りるときは車種別の出口候補を支持面へ投影し、`solid.floor`、`solid.ceiling`、周囲の障害物と徒歩到達性を検査する。橋の下、対向車線、柵外へ置かない。安全な候補がなければ乗車を維持する。バス試作では Boarding_Middle と Alighting_Front を出入口の基点とし、車両側の床端と歩道への降車点を分ける。
- 自車と乗降中の車両は高精細を維持。遠方は軽量版を用い、画面上の投影サイズに異なる切替しきい値を設ける。読み込みが終わるまで現在のモデルを使い、同じtickの姿勢、車輪位相、扉、灯火、計器、装備を引き継いでフレーム境界で一度だけ交換。現行の手動LODで保持されない位相の引継ぎは別途実装する。共有材とテクスチャは最終参照で解放し、個別の計器・塗装・ミラーは車両ごとに管理する。

## 0.3.3での仕様例の確認

上記 JavaScript のみを Node.js と川崎の Three.js r170 で実行。模擬の市街地入力で高さ7件（地面0、一般道、範囲外、橋ID 0、橋の空振り、専用舗装2件）を確認した。前後左右4方位 × 縦断 −8・0・8% × 横断 −2・0・2% の36通りで、車体前方、右、上向き法線を照合。道路車両3種とバスの模擬受信側で10 m/s、操舵 π/6 rad、距離1,234 mの単位変換も確認した。車両本体との連携試験は次期に実施する。

## 次期の受入試験

1. 平地で方位4方向と上り・横傾斜の座標変換、角度と速度の変換を照合。車種ごとの車輪ノード、装備、左右、軸間、眼点、接地点を高精細・軽量の双方で検査する。
2. [登戸駅南側の定距離試験](DRIVE.md) に同じ開始条件で追加する。登戸陸橋の上下、地上踏切、勾配の頂部、交差点の内外輪、防護柵、駅前の乗降、開扉中の発進禁止を個別に確認する。
3. 歩行復帰、地図・住所、カメラの遷移、昼夜、ミラー、LOD、メモリと最長フレームを同時に検査する。街と駅構内の連続歩行も回帰対象とする。車両側との照合後に統合管理室と受け渡し版を確定する。
