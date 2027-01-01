> 0.2.2までの記録です。今回の追加・変更については[0.2.3の流用・改変一覧](reuse23.md)を参照してください。

# REAL CITY 0.2.2　出典・ライセンス・観察記録

## 宿河原への拡張

- [東側の地図取得・変換・撮影時期](east-source.md)、[利用条件](licenses.md)、[個別の推定と保留点](limits.md)。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の道路、鉄道、施設等を抽出・接合した派生データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。今回の統合版は [OSM](../data/osm.json)・[補足情報](../data/streets-extra.json)・[経路網](../data/network.json) を参照してください。
- 川崎市・国土交通省 [Project PLATEAU 2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022) の建物と道路面を抽出・変換・一部補正。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。国土地理院・[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) の標高タイルを補間。比較資料に限り、同院の2019年度空中写真を接合・切り出して作成した画像を含みます。Three.js r160 は [MIT](../vendor/LICENSE-three.txt)。
- [駅の参照写真と構造](shuku.md) と [店舗・看板の個別資料](signage.md)。写真や映像の転載、公式ロゴの複製、フォントファイルの配布はしていません。商標は各権利者に帰属します。ブランド表示は個人試遊の範囲を想定し、一般公開・商用利用の許諾を示すものではありません。
- [南武線シミュレーターの調査と採否](research.md)。研究先のコード、地理データ、生成物を同梱していません。

### 動画を再生して確認した範囲

2026年12月30日にWindowsのEdgeで公開動画を再生し、次の時刻付近を確認しました。画面の座標を実測には用いていません。

| 映像 | 時刻と見えたもの | 反映と制約 |
|---|---|---|
| [幸多摩通り・登戸から丸子橋方面](https://www.youtube.com/watch?v=qSoHWuG5tVE&t=89s) | 1分29秒。多摩区宿河原4の表示。左に草の堤防、外側の細い帯と白い端線、橙色の中央線、右側に低い建物 | 河川側に開いた沿道の比較。撮影日、幅員、各建物の現況は不明。全区間の区画線の色は未照合。 |
| [南武線前面展望・立川から川崎](https://www.youtube.com/watch?v=hJO8bBgqmus&t=1788s) | 29分48秒。登戸から宿河原の複線、左側の遮蔽壁、右側の建物と架線柱。タイトルの撮影日は2025年3月2日 | 両側の建物と線路の近さを比較。壁材、架線柱の間隔と現況の一致は未確認。 |
| [JR宿河原駅 JN-13](https://www.youtube.com/watch?v=G0ZFMdrbTQE&t=21s) | 21秒で車内案内に宿河原の駅名、扉と帯色。撮影時期は未確定 | 車内表示を確認した時刻。駅舎正面の形・材質は別途記載した地上写真から判断。 |

## 0.2.1の資料と継承した原典

- [道路面の出典・取得時点・加工](surfaces.md) と [PLATEAU 交通面](../data/roadsource.json)。川崎市・国土交通省 PLATEAU 2022年度、CC BY 4.0。
- [旧域のOSM追加タグ](../sources/base/streets-extra.json) は2026年12月30日07時46分36秒 UTC のスナップショット。[派生道路網](../data/network.json) と [描画用道路面](../road-atlas.js) は ODbL 1.0。© OpenStreetMap contributors。座標変換、区間統合、幅推定と地形補間を行った。起動用HTMLでは「情報」の地理データ保存からも機械可読データを取り出せる。
- 検証資料に限り [国土地理院の地理院タイル・2019年度の空中写真](aerial.md) を接合・切り出して収録。技術参考先は [研究記録](research.md)、[店舗別出典](stores.md)、[外観](facade.md)、[駅舎](stations.md)、[踏切](railway.md)。店舗名は識別と個人試遊のために用い、ロゴ画像を複製していない。商標や施設の公認・営業継続を示すものではない。
- 0.1と0.2の資料も取得履歴として残している。以下の映像観察記録は0.2の調査を引き継いだもの。今回の結論は [現行版の開発報告](report.html) と [道路面の検討結果](network.md) を参照。

## 試遊版に含むもの

| 使用対象 | 出典と扱い |
|---|---|
| 道路、鉄道、踏切、緑地、水面、地点 | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)　[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。抽出・座標変換済みの全データ [osm.json](../data/osm.json) と [道路幅・重複判定](../tools/integrity-report.json) を提供。再利用時には出典、利用条件、対応する派生データを保持してください。 |
| 建物 | 川崎市、国土交通省 Project PLATEAU [川崎市2022年度版](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022)を加工。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。[原典外周と高さの抽出](../data/plateau.json)・[表示補正](../integrity.js)。駅の一部は外形を基に再構成。 |
| 地形 | 国土地理院 [地理院タイル・標高タイル](https://maps.gsi.go.jp/development/ichiran.html) 加工。[利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。[標高値](../data/dem.json) を4 mメッシュへ補間し道路周囲を局所調整。 |
| 描画 | [Three.js](https://threejs.org/) r160、[MITライセンス](../vendor/LICENSE-three.txt)。本体をローカルに同梱。 |
| 外観、駅舎、車両、踏切、音 | 本版の描画用に作成した手続き型形状、Canvasの文字、シェーダー、Web Audio APIによる合成音。表示フォントは端末のものを使用。試遊版は外部の写真・映像・録音・商標画像・モデル・フォントデータの同梱なし。 |

取得時の原記録は [道路](roads.md)・[建物](buildings.md)・[標高](terrain.md)・[出典詳細](licenses.md)。同じ地理データで0.1と比較するため、0.2では再取得による置換をしていません。これらの取得記録にある描画方式や旧版の問題点は、0.2では個別文書と[開発報告](report.html)を優先してください。

## 映像・写真・行政資料の照合

ブラウザーで確認した映像時刻はプレーヤー表示の秒単位。画像のピクセルから寸法や座標を採寸した箇所はありません。地理的な基準はデータの外周・中心線・属性で、動画の視野、レンズ、撮影位置、視点高は未知です。比較は近い向きや構図での目視です。下記の写真や動画は参照のみです。

| 出典・区間 | 観察 | 対応する画面と限界 |
|---|---|---|
| [登戸土地区画整理事業 2025年9月駅前再開発の様子 0:21–0:29](https://www.youtube.com/watch?v=XIyBFDnqYW4&t=21s) | 0:21 の事業図、0:23 の仮囲い、0:25 の電柱と引込線、茶・灰色の壁、縦看板、共同住宅の連続した腰壁、0:29 の草地。画面表示の撮影日は2025年8月31日。 | [登戸野川線から駅方向](../evidence/after/approach.jpg)。立面の配色、配線、庇を反映。建て替えや店舗名は同期せず、仮囲い・工事の進捗を固定しない。 |
| [同映像 0:34–0:37](https://www.youtube.com/watch?v=XIyBFDnqYW4&t=34s) | 左の空地、やや曲がった車道、奥の高架開口部、右に続く白い細柱のデッキと灯柱。 | [高架下](../evidence/after/underpass.jpg) は多摩沿線道路側から別方向の比較。[駅前の進入路](../evidence/after/approach.jpg) は駅より手前。桁や開口部の構成を照合。沿道の空地、電柱位置や路面の矢印には違いがある。 |
| [向ケ丘遊園駅 駅周辺の風景 2024年1月 12:40–12:42](https://www.youtube.com/watch?v=ePFT5wfHmdk&t=760s) | 歩道の車止め、白い横桟の防護柵、右手の集合住宅の奥まったバルコニー、角に面した細かいタイル張りと帯状の窓。 | [幹線道路の例](../evidence/after/street.jpg)。細い横桟、腰壁やタイルの目地を描画。銀行の曲面や固有表示は未再現。 |
| [同映像 13:28](https://www.youtube.com/watch?v=ePFT5wfHmdk&t=808s)・[14:05](https://www.youtube.com/watch?v=ePFT5wfHmdk&t=845s)・[15:12](https://www.youtube.com/watch?v=ePFT5wfHmdk&t=912s) | 商住混在の狭い道路。茶系の店舗、シャッター、丸い標識と電線。両側の緑の路側帯と白線。低い外塀、生け垣、濃い色の窓枠、上階の手すり。 | [住宅街](../evidence/after/housing.jpg) は同じ地域の類似構図。住宅地の一部に緑帯、植栽、低い塀と外壁の表現を追加。同じ街区、実際の規制、塗装範囲の確認には至らず、店舗・駐車車両・人は再現対象外。 |
| [川崎市の進捗図](https://www.city.kawasaki.jp/500/cmsfiles/contents/0000109/109989/R080401_sinchokuzu.pdf)・[駅前地区の事業](https://www.city.kawasaki.jp/500/page/0000182328.html)・[高架下道路の開通記事](https://www.townnews.co.jp/0203/2024/10/04/753305.html) | 再整備された道路と高架下の接続を照合。 | [表示補正の根拠と内訳](integrity.md)。街区ごとに候補を検討。個々の建物の移転時期は未確認。 |
| [多摩区の散歩コース](https://www.city.kawasaki.jp/tama/cmsfiles/contents/0000027/27778/r7-6-dekakeyou.pdf#page=16)・[東生田の高低差と水路](https://kawasakifp.livedoor.blog/archives/14921426.html)・[宿河原の住宅街](https://ameblo.jp/ironmaiden666666/entry-12842916551.html) | 丘陵と谷沿いの道、住宅と電線、植栽を確認する補助資料。 | [坂道](../evidence/after/hill.jpg)。勾配は標高データを基準に処理。壁は路肩との比高から推定。壁面材や植栽の正確な位置は未照合。 |

駅写真の個別URL、北口・南口・デッキの特徴と推定範囲は [駅の比較表](stations.md)。船島踏切は[銘板と写真1〜8](https://hbc.blog.jp/NambuLine_16k888.html)を参照。幅員6.0 mは銘板の表示値です。車両の参考とした鉄道会社の資料、鉄道橋、警報機の写真は [鉄道の比較表](railway.md) を参照してください。航空写真による基準点測量や実地踏査は行っていません。

## 参考作品の調査

[南武線シミュレーターの公開リポジトリ](https://github.com/Himeyama/nambu-simulator/tree/14306efaad92429b0f0e4092ace0acc5a7d790bf/app)で、公開実装の役割分担を確認しました。[公開デモ](https://nambu.hikari-dev.com/)の同一実機・同一画角・同一条件の比較は未実施です。参照した範囲でコード・素材一式の再利用を許可するライセンスは確認できず、データ、コード、素材を移植していません。

- [地形](https://github.com/Himeyama/nambu-simulator/blob/main/app/terrain.js)、[建築限界](https://github.com/Himeyama/nambu-simulator/blob/main/app/clear.js)、[立体道路](https://github.com/Himeyama/nambu-simulator/blob/main/app/overpasses.js) は、地形の参照と線路に置けない物の検査を分ける構成です。こちらは道路面積、駅モデルへの箱の交差、柱の離隔を別々に記録しました。
- [外壁](https://github.com/Himeyama/nambu-simulator/blob/main/app/facades.js)・[登戸駅](https://github.com/Himeyama/nambu-simulator/blob/main/app/noborito.js) は表面の奥行き表現や駅ごとの部材が細かく、[ベイク処理](https://github.com/Himeyama/nambu-simulator/blob/main/app/bake.js)・[復号ワーカー](https://github.com/Himeyama/nambu-simulator/blob/main/app/near-worker.js)は事前計算した陰影を使います。こちらは共有マテリアル、接地影、更新時のシャドウマップ、近距離用の部材で対応。外壁設備や高架下の細かな陰影、固有の建築意匠には差があります。
- [踏切](https://github.com/Himeyama/nambu-simulator/blob/main/app/crossings.js) と [運行](https://github.com/Himeyama/nambu-simulator/blob/main/app/motion.js)で、列車の位置に連動する警報と駅間の停車制御を確認。こちらは同梱道路上の配送車が遮断中に待つ動作を検査しました。鉄道の手動運転、車内設備、精密なダイヤは対象外です。
