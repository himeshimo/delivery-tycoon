# REAL CITY 川崎 0.3　都市情報と共通部品の接続仕様

川崎版 [engine/link03.js](../engine/link03.js) だけで実験する参照用インターフェース。地図を操作する既存の CityDemo と分離し、初期化後に window.RealCity で利用する。通信、記事の収集、個人データの保持、ゲーム進行の書き込みは行わない。経路と時刻は試遊環境での概算であり、実際の移動や乗換案内には使えない。

## 最初の確認

```js
const city = window.RealCity
const current = city.snapshot()
const starbucks = city.facility('noborito:starbucks')
const route = city.route([183, 488.15], [960.79, -92.04])
if (route.ok) console.table([{
  distanceM: route.distanceM, etaSeconds: route.etaSeconds, waitSeconds: route.waitSeconds
}])
console.table(city.crossings())
console.table(city.assets())
```

- `version` は文字列 `0.3`。`snapshot()` は地図名、位置、視点、車両状態、停止操作、試走シーン、時間帯、列車、踏切を返す。地上・俯瞰では表示中心が位置となり、車両速度は null。車両視点では車種ID、速度 km/h、コース上の距離 m、踏切停止を参照できる。モデルIDや速度などの未提供値は null。車両の所有、燃料、積載、走行特性は未接続。
- 平面の x は東、y は北。単位は m。緯度は 35.616 + y / 110950、経度は 139.5685 + x / 90596 の川崎版近似。Three.js の位置は (x, h, -y) で h が標高。headingRad は北基準の時計回り。roadId は旧域の走行可能な中心線を平面距離15 m まで検索した参考値。高架の上下、車線や進行方向の特定には使えない。
- `shops()`、`stations()`、`facility(id)` は地図とは切り離したコピー。前二つの一覧は `{query:'登戸',zone:'core',offset:0,limit:20}` のように名称の部分一致と範囲を指定できる。zone は core が詳細域、wide が広域。ID は現在の地図版の中で参照する。地理データの再生成時には地図版ごとに対応表を作り、同じ連番を別店舗へ引き継がない。
- 詳細域は OSM の飲食地点87件、駅4点と登戸通路3店。旧域の全ての商業ビルを網羅する台帳にはなっていない。駅は operator と ref を含み、JR登戸と小田急登戸を別のIDで扱う。登戸駅の `noborito:yoshinoya`、`noborito:hidakaya`、`noborito:starbucks` は [passage.js](../passage.js) の確定配置から5扉の位置を取得する。doors の先頭が代表点。扉IDも facility に渡せる。店内の動線や配達車両の停車位置は別途要調査。
- 広域は地域データの駅20点と店舗562点。駅のうち3点は詳細域に40 m未満で同名の候補が一つあり、nearbyCoreId で知らせる。会社や改札が同一かは未確定。地点数を足して実在駅数にはしない。広域IDの例に `wide:shops:ns-61` がある。地点の参照は建物・看板の個別制作や営業状況を保証しない。
- `roads()` は旧域の道路一覧。`roads({routable:true})` で検索対象に絞れる。`road(id)` では折れ線 p を [東,北,…] で取得できる。sourceId は OSM の way。分割で重複する場合だけ @ と道路配列番号を付けた id で区別する。広域の描画用道路33,785レコードは `roads({zone:'wide',offset:0,limit:100})` または `road('wide:road:0')` から取得できる。区画で分割された描画用レコードの数で、独立した道路の本数を示さない。最初の広域道路照会で全地域を復号するため、毎フレームの照会は避ける。現在地、店舗、経路だけの参照では広域道路の復号を起動しない。

## 車両経路と踏切

`network()` は詳細域の vertices [東,北,標高] と edges [始点番号,終点番号,道路ID,元の辺番号] を返す。データは [network.json](../data/network.json) と [osm.json](../data/osm.json) の対応版を同時に使用する。原本の辺3列目は osm.roads の添字であり、原本の ways は添字 i を持つ疎な一覧。道路番号145の確認済み水路橋 w46251369 には ways の行がないため、元の道路タグを使う。頂点3,691、全7,453有向辺のうち usableEdges に含まれる7,421辺、725道路を検索可能。通行方向は [グラフ生成処理](../tools/network.cjs) で確定し、要確認の32辺を除外する。motor_vehicle または access の明示的な no と private も除外する。

`route(from,to,options)` には位置 [x,y]、{x,y}、{vertex:番号}、施設・扉IDを渡せる。最寄りの利用可能頂点に既定75 m以内で対応付ける。options の maxSnapM は 0〜180 m、speedKmh は正数で既定32.4。start と end の offsetM で頂点までの直線距離がわかる。徒歩移動、駐車、敷地横断、立体交差での高さ照合は含まない。遠い広域点への経路は未接続。エラーは ok が false となり、error に範囲外・候補なしの outside-network、経路なしの unreachable、引数不正の options、未対応の右左折制約が追加された場合の unsupported-turn-rules を返す。

経路は有向グラフに対するダイクストラ法で所要時間を最小化する。各辺の平面長を指定速度と最高速度タグの小さい値で割り、検索時点で閉鎖中の踏切の推定待ち秒を足す。etaSeconds は drivingSeconds と waitSeconds の合計。roadIds と edgeIds は経路順で各辺に対応する。restrictions は道路ごとの一方通行、通行制限、速度タグの一覧。元データの右左折制約は空で、turnCoverage は unknown。信号待ち、渋滞、勾配、加減速、到着までに変わる踏切は未反映。

`crossings()` は旧域10踏切の現在の警報、遮断、通過、状態、開放までの概算を取得する。鉄道側の remaining は列車先頭までの符号付き距離 m。列車長、余裕距離を加えて現在速度で割り、遮断機上昇の2.7秒を足す。上昇中は残る角度の比率で計算し、速度を得られない時は12秒の仮値。車道IDが一致し中心まで12 m以内の最寄りの辺に、往復とも1回ずつ同じ踏切IDを割り当てる。6地点が対象。歩道・小道・サービス路の4地点は sourceRoadId のみで roadId は null。avoidClosed を true にすると現在閉鎖中の辺を避ける。列車側で実際にデモ車が停止する制御と所要時間の試算は独立している。

## 共通部品と移管手順

[既存台帳24品](library24.md) と新規3セットを `CityLink03.library` から同じ操作で取得する。川崎・十勝の地図がない状態でも試せる。Three.js と urban の people、traffic、surface、grove、library を先に読み込む。素材の画像は追加していない。個別ブランドは任意の指定となり、従来の看板が必要。原点は底面中央、右手系 +Y 上、+Z 正面。寸法は突起を含まない設計上の基準。3セットは55 mで各構成品を近景から簡略形状に切り替える。距離を変えるときは一度 dispose し、再生成する。

| ID | 内容 | 幅 × 高さ × 奥行 m | 原型 |
| --- | --- | --- | --- |
| set.concourse | 改札機4台で3通路 | 4.10 × 1.10 × 1.80 | rail.gate |
| set.rest | 街灯、ベンチ、自動販売機 | 4.80 × 4.50 × 1.20 | road.lamp、street.bench、street.vendor |
| set.verge | 植え込み2区画と防護柵 | 4.00 × 0.90 × 1.60 | green.shrub、road.barrier |

```js
const L = CityLink03.library
const sample = L.create(THREE, 'set.rest', {region:'tokachi', distance:15})
scene.add(sample)
// 区画の解放時
L.dispose(sample)
```

list() の各項目には id、version、size、unit、origin、up、forward、lod、source、license、conditions を付ける。セットは構成品の利用条件を全て引き継ぐ。衝突範囲の外接箱は配置確認用で、改札の歩行可能な間隔などには使わない。個別の駅舎や商標、実在建物の配置は共有セットに組み入れない。

1. 川崎内で部品の生成・解放、LOD、規制の試験を先に固定する。区域管理は [UrbanStream](stream03.md) に閉じ、地理変換は地図ごとの方位と縮尺を使う。
2. 統合管理室と両開発室で版と公開範囲、依存する描画ライブラリを照合する。道路・標識・住宅外装・植栽・鉄道設備・空と天候の部品を順に抽出し、十勝の道路境界、積雪と除雪幅、植生、地形で比較試験する。十勝版、共通設定、他室のファイルは今回変更しない。
3. VEHICLE STUDIO が PCX 125、DURVAN、GYRO CANOPY の車体・運転席・メーター・車種別性能を担当。車体原点、車輪接地点、寸法、操舵角、前方軸と入力単位を車種ごとに合わせ、REAL CITY が道路・地形・交通・踏切の状態を提供する。本版は参照のみ。
4. DELIVERY TYCOON で必要なときに位置、店舗ID、所要時間と不確実性を読み取る。配達オファー、市場・報酬、疲労、生活、資産、クエスト、UI、セーブはゲーム側の責任。経路なしを所要時間ゼロとして扱わない。運行経済やプレイデータの統合は保留。

## 検証・権利

`node tools/link03.cjs` は27品 × 2地域 × 2距離の生成・解放108件、5扉、実データの車両経路、踏切開閉、仮想の逆走・通行拒否、コピー独立性、広域データ参照を検査する。描画画素の試験は対象外。試験中の列車を踏切直前へ移して3秒進めると船島の推定待ちが0秒から18.01秒になり、通過後は0秒に戻った。開放時の F・G・J・K 端点間の時間最小経路は順に137.58、980.63、1,509.78、201.82 m。試走コースの線形と一致することは前提にしない。

参照APIと合成処理は川崎版で新規制作。部品は [urban/library.js](../urban/library.js) と [従来の出典・制限](library24.md) を継承する。ベンチ等は [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) 関連の[部品別記録](people24.md)に従う。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)・ODbL 1.0、[地理データと標高の出典](licenses.md)、[素材台帳](ASSET-REGISTER.md)、[Three.js MIT](../vendor/LICENSE-three.txt) を維持する。広域の取得元は [地域データ変換](../tools/region03.py) を参照。制作上の利用許可を第三者向け再配布許可としては扱わない。全品の publicRelease は review。
