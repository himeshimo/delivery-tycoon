# 共通都市部品　0.2.4

[比較用サンプル](../urban/sample.html) をブラウザで直接開く。初期画面は駅に近い川崎と郊外の十勝を想定した比較用の街区。表示欄で個別の部品を選び、角度・看板を変更できる。プログラム、Three.js、生成材質、看板は相対参照で完結する。サンプルを移動するときは vendor、signage.js、urban を同じ相対位置に保つ。

## 地域データを混ぜない

両地とも架空の敷地。比較用の設計例で、実在建物や地域を測量した数値ではない。川崎は道路幅6 m、建物中心間隔13 m、後退パラメータ1 m、集合住宅を含む。十勝は9 m、18 m、5 m、戸建中心で傾斜屋根、控えめな窓幅、樹冠の横幅を72%とする。共通の店舗モデル、ベンチ、車両を両方に使用する。実地では道路境界・地形・用途・植生・積雪・除雪に必要な空間を地域側で判定し、既存の地理データを優先する。既存の川崎の建物、保護した店舗、十勝の地図にこの配置を上書きしない。

## 台帳と利用方法

[urban/library.js](../urban/library.js) 内の rows と catalogue が台帳の正本。window.UrbanLibrary.list() は全24件をJSONに変換可能な配列のコピーで返す。機能単位で利用するため、地図の初期化を必要としない。モデルは Three.js r160。サンプルでは表示のたびに選択した部品だけを生成する。

| 分類 | IDの末尾 | 用途 |
|---|---|---|
| building | house, flats, office | 戸建、集合住宅、商業ビルの外形例 |
| shop | mart, diner, panel, canopy | 店舗外装と壁面サイン、庇 |
| person, vehicle | walker / compact, wagon, van | 衣装10種と車体3種の静止モデル |
| road | signal, stop, lamp, barrier | 信号機、一時停止標識、街灯、防護柵 |
| rail | crossing, gate | 踏切警報機、改札機 |
| utility | pole, span | 電柱、架空線 |
| street | bench, vendor | ベンチ、自販機 |
| green, surface | tree, shrub / paving | 街路樹、植栽帯、舗装材見本 |

各レコードの id は分類と末尾をドットで結ぶ。label は表示名、version はモデル版。size は幅・高さ・奥行の基準寸法（m）。原点は足元または底面中央、右手系 +Y 上、+Z 正面。車両は -Z 前向きの原型を180度回転して統一。寸法にミラー、衣装、樹冠などの突起を含めないため、生成後の実際の外形は Three.Box3.setFromObject(object,true) で測る。

model / material / texture は生成元、主材質、使用テクスチャ。variants は地域や色・ブランド・服装の選択肢。lod.nearBelowM 未満は近景。生成時の distance により人物・車両は低分割版、樹木は低分割樹冠、他は箱型の簡易版に替える。自動切替は呼び出し側が行う。collision が local AABB の場合、生成時に userData.collision が局所座標の最小点と最大点を返す。用途に応じて配置後に変換する。物理演算や進入可否の判定は含まない。

```js
await Signage.ready
const L = window.UrbanLibrary
const lot = L.plan('tokachi').lots.find(p => p.id === 'shop.mart')
const shop = L.create(THREE, lot.id, {region:'tokachi', brand:lot.brand, distance:12})
shop.position.set(lot.x,0,lot.z)
scene.add(shop)
// アンロード時に L.dispose(shop) で地図から外し、専用の材質と形状を解放する
```

ブランドは無指定または plain なら無地。個店の位置、回転、外形は地図側の担当。brand は既存の看板キーに結び、モデル側に画像を埋め込まない。車体は variant に pearl、navy、red または paint に色値、人物は variant に0〜9を指定する。樹木と看板はブラウザのCanvasを使う。

## 出典と制限

source と license に個別の区分を記録。新しい建物・店舗原型と街路設備は今回の自作簡易モデル。標識の図案や文字、機器の動作は簡略。車体は [川崎側の制御・モデル](traffic24.md) から造形を取り出す。人物とベンチは [部品別の移植記録](people24.md) を参照。樹木は [Himeyama氏の森林の区画処理](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/forest.js) を参考にした grove.js から取り出し、舗装は [同氏の表面処理](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/surface.js) を改変した surface.js の生成マップを使用。制作支援目的の許可に基づき、再配布、一般公開と再許諾については改めて確認する。実在店名は [自作看板](signage.md) と [素材台帳](ASSET-REGISTER.md) の商標・公開条件に従う。新規の外部ロゴ画像は使用しない。[Three.js のMIT表示](../vendor/LICENSE-three.txt) を保持する。

## 検証と移管案

node tools/library24.cjs で24件×2地域×2距離の形状、接地、衝突範囲の有無、台帳、未知IDの拒否を検査。NodeではCanvasの描画命令を代替し、画素やブランド描画はブラウザで別途確認する。

現段階は川崎版内の試験実装。共通配置案は、依存する部品生成関数を地図依存コードから切り出し、台帳・モデル・試験・利用条件を版ごとに共通の場所で配布する方式。配置、地図読み込み、個別の店舗、積雪対応は各地域に残す。正式移管のパス、版の互換性、配布条件、地域ごとの検証はGitHub統合管理室と両地域で協議する。十勝側および共通ルートには変更なし。
