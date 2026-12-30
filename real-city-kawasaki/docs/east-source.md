# 宿河原の拡張に使った地理データ ｜ REAL CITY 0.2.2

2026年12月30日（日本時間）に公開データを取得しました。旧版と同じ東経139.5685°・北緯35.6160°を原点とし、経度差×90,596 が東向き X、緯度差×110,950 が北向き Y のメートル値です。固定縮尺での局所近似です。

## 旧境界をまたぐ駅と道路

![宿河原駅と周辺道路の空中写真](../evidence/shuku-air.jpg)

国土地理院・[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)（年度別空中写真・2019年度）を接合し、比較範囲を切り出して作成。[地理院地図で同じ地点を見る](https://maps.gsi.go.jp/#18/35.6153067/139.5797592/&base=std&ls=std%7Cnendophoto2019&disp=11)。[撮影期間の情報](https://maps.gsi.go.jp/xyz/seamlessphoto_spec/11/1818/806.geojson) によると、2019年6～11月の電子国土基本図（オルソ画像）です。現況と異なる場合があります。写真は比較資料専用です。

- 上が北、中心 X=1,020.0421 m、Y=−76.9218 m。範囲は東西361.5801 m、南北269.9886 m。744×558ピクセル。[投影範囲](../tools/shuku-air.json) は中心X・中心Y・幅・高さの順です。
- 旧東端 X=1,024 m は左から約380.14 px、全幅の51.1%です。写真中央の赤茶色の跨線部がこの境界に重なります。線路は左上から右下に延び、右下まで続くホームと東側の住宅街が旧範囲からはみ出します。南側の駅前から水路沿いに下る道、北側の細い生活道路を目視しました。撮影画像から高さや看板寸法を算出していません。
- 現在の位置の基準は [宿河原駅ノード](https://www.openstreetmap.org/node/7810402933) の X=1,020.55 m、Y=−73.58 m。[1番線ホーム](https://www.openstreetmap.org/way/396041331) と [2番線ホーム](https://www.openstreetmap.org/way/396041333) の輪郭を取得しました。ホーム中央の一点だけを収めると駅舎・東側の線路・アクセス街路が分断されます。

## 取得した候補と利用条件

以下の集計は境界を接続するために余白を含めた**候補データ**です。ゲーム内の増加数は [範囲統合の記録](../evidence/extent.json) を参照してください。

| 種類 | 取得・加工 | 出典・利用条件 |
|---|---|---|
| [道路・鉄道・水系・POI](../data/east-osm.json) | Overpassのデータ基準日時は2026年12月30日08時15分06秒UTC。10,898要素を取得、地物を局所座標に変換し属性を選別。道路1,354、線路17、水路11、緑地・水面66、地点93、店舗等158、鉄道・バス乗降地点等33。補足ノードは歩行者横断地点60とカーブミラー1。 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。OSM由来の派生データは同条件で提供。取得先、クエリ、日時、原典ハッシュは meta。 |
| [建物](../data/east-plateau.json) | [建物の配信カタログ](https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:139.5771648,35.6057251,139.5921214,35.6262749?types=bldg) の川崎市6メッシュ計106,646,793バイト。10,844棟を調べ、4,943棟を抽出。頂点平均で選び、外周の切断を回避。高さ4,289棟は measuredHeight 属性、654棟はLOD1の最大・最小標高差。外周は0.1 m単位。 | 川崎市・国土交通省 [Project PLATEAU 川崎市2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022) を加工。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)、[利用条件の説明](https://www.mlit.go.jp/plateau/faq/)。 |
| [道路面](../data/east-roadsource.json) | [道路の配信カタログ](https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:139.5771648,35.6057251,139.5921214,35.6262749?types=tran) の同6メッシュ計7,641,370バイト。3,626件のうち1,690面。一般980、不明707、橋3。0.01 m単位で外周・穴を切り出した。全座標の高さが0のため、路面標高には用いない。 | 川崎市・国土交通省 [Project PLATEAU 川崎市2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022) を加工。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。 |
| [標高](../data/east-dem.json) | 国土地理院の標高タイルPNG 8枚・合計499,316バイト。RGBを符号付き標高として復号。DEM5Aの4画素で補間できた点は39,340、欠測時にDEM10Bを用いた点は2,037。原点 X=768、Y=−1,024、8 m間隔、161列257行。各行は西から東、行は南から北。 | 国土地理院 [地理院タイル・標高タイル](https://maps.gsi.go.jp/development/demtile.html) を加工。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。 |
| [空中写真](../evidence/shuku-air.jpg) | 地理院タイルの2019年度、ズーム18、X=232709～232712、Y=103284～103286 の12枚を接合して切り出した。[原画の一例](https://maps.gsi.go.jp/xyz/nendophoto2019/18/232710/103285.png)。 | 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) を加工。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。 |

CityGML は都市コード14130、仕様4.1、EPSG:6697、3次メッシュ 53393426・27・36・37・46・47（先頭6桁共通）。両レイヤーの creationDate は全件2021年3月26日です。整備年度や作成日を建物・道路の実測日と区別しています。候補範囲は X=840～2,100 m、Y=±1,024 m。取得URL、日時とハッシュ値は各 metadata.files に収録しました。OSMのほうが新しく、店舗の名称・営業状況や道路の付け替えが建物輪郭と一致しない箇所があります。規制候補 r13555849 は拡張域外で via のみです。通行可否の根拠には使えません。

## 旧版との照合

- 旧東端で切れた道路60端点、鉄道4端点、水路3端点を、新取得した同じOSM wayの線と比較しました。最大ずれは順に約4.80 mm、2.51 mm、3.74 mm。これは局所座標への丸めと切断計算のずれで、実地での位置精度を示しません。ゲーム範囲から外れた道路も含む原典間の接続検査です。
- 旧版と重なる765棟は、外周の頂点列、高さ、用途が完全一致しました。道路面は1,690面すべて有効なポリゴンです。
- 標高タイルは旧版と同じPNGを選択し、重複する8,481頂点すべてで標高が一致しました。照合は縦断の平滑化を行う前の値です。原標高の範囲は9.88～81.98 mです。

## 再生成

Python 3.13、Shapely 2.2、Node.js、空中写真用に FFmpeg を使用しました。プロジェクトのルートで実行します。試遊には必要ありません。1行目は同梱候補と sources/base の旧データのオフライン照合、2行目は再取得・候補の上書き、3行目は写真を別フォルダーに再生成する手順です。

```text
python -X utf8 -B tools/east-fetch.py verify
python -X utf8 -B tools/east-fetch.py --online osm bldg tran dem verify
python -X utf8 -B tools/east-fetch-air.py --online --out work/air-check
```

取得した原典は work/east-cache に置きます。キャッシュがそろっていれば --online を外して再変換できます。OSMの取得先や配信カタログは変わり得ます。再取得は別コピーで行い、旧ID、位置、重複、接続の検証後に [統合処理](../tools/expand.py) を実行してください。空中写真の出力先は新規の場所を指定します。
