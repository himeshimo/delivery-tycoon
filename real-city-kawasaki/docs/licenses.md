> 0.2.2までの記録です。今回の追加・変更については[0.2.3の流用・改変一覧](reuse23.md)を参照してください。

# Project REAL CITY 0.2.2 ｜ 出典と再配布の手引き

今回の駅看板には [制作記録](station-signs.md) も適用。追加の地理データ、比較写真、モデルと参考資料の扱いは [0.2.2 出典目録](references.md) にまとめた。以下は0.1以来の原典の記録。

資料確認日・Three.js 取得日　2026年12月30日（日本時間）

地理データの取得日時は各変換時の記録を優先する。以下には比較した供給元も含む。データの整備年度、配信時点と取得日は異なる。表示するレイヤーと年度に対応したクレジットを使う。用途はゲームの地形・景観表現。測量、経路案内、営業状況の確認には利用できない。

## OpenStreetMap ｜ 道路・鉄道・水域・緑地・地点

**© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)**

- [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) から範囲とタグを指定し OSM JSON を抽出。道路種別、交差する共通ノード、一方通行、橋・トンネル、信号、鉄道、踏切、駅、飲食店などを調べられる。タグの網羅性は地域依存。平面交差だけで道路接続を確定しない。道路幅や橋の表示用補正は実測と区別する。
- 広域化時は [Geofabrik 関東](https://download.geofabrik.de/asia/japan/kanto.html) の地域抽出を候補とする。調査時の一覧で OSM PBF は約509 MB。対象地域の容量とは異なる。OSM の[標準画像タイル](https://operations.osmfoundation.org/policies/tiles/)は一括保存やオフライン用先読みを行わない。
- 本作の OSM 由来の抽出・変換データは **ODbL 1.0** で提供する。範囲の切り出し、座標変換、属性選別後の機械可読データ、上記の表示とライセンス URL をデータ・文書の両方に残す。ゲーム画面やクレジット、画像・動画にも出典を読める形で示す。[OSMF 表示指針](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines)
- ODbL 第4.2～4.7節に従い、派生データベースまたはそれから作った画面等を公に利用するときは、受領者に機械可読な派生データベース全体、または原版からの全変更を再現できる差分・手順と追加内容を提供する。インターネット経由なら無償とし、再利用に制限をかけない。配布時は対応する OSM 由来 JSON を添える。公開先を分ける場合は取得先も通知する。
- プログラムやレンダリングした画像に一律に ODbL が及ぶわけではない。PLATEAU、標高、ゲームの経済情報をそれぞれ独立して保持する。将来 OSM と他の地物を照合・修正して単一のデータベースにする際は、結合の内容と各ライセンスの両立を再確認する。[OSMF レイヤー指針](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Horizontal_Map_Layers_-_Guideline)

## 国土交通省 Project PLATEAU ｜ 建築物

**出典　[3D都市モデル（Project PLATEAU）川崎市](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022)（川崎市、2022年度）を加工して作成。 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)**

- [国土交通省の自治体一覧](https://www.mlit.go.jp/plateau/open-data/)から川崎市を選択。[CityGML 配信 API](https://docs.plateauview.mlit.go.jp/api/rest/operations/datacatalogcitygmlconditions/) では緯度経度の矩形またはメッシュと `types=bldg` で対象ファイルに絞り、年度・取得 URL・バイト数を確認できる。別年度や隣接自治体を取得した場合は上記の出典も差し替える。
- [LOD の違い](https://www.mlit.go.jp/plateau/learning/tpc01-2/)　LOD0 は面、LOD1 は代表高さで押し出した立体、LOD2 以上の屋根形状等は整備地区に限られる。対象域の LOD2・3 の全域整備は未確認。外周、高さ、用途は値のある範囲で抽出し、モデルの高さと実物の最高点を区別する。[3D Tiles / MVT](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/) も地物種別に応じて配信される。
- 規模比較用の参考値として [shiwaku の別年度・加工済み PMTiles](https://github.com/shiwaku/plateau-lod1-bldg-pmtiles) は川崎市の建物 LOD1 で 202.9 MB。2022年度の公式 CityGML のサイズには換算できない。
- [サイトポリシー](https://www.mlit.go.jp/plateau/site-policy/)・[公式 FAQ](https://www.mlit.go.jp/plateau/faq/)に基づき、地方公共団体が権利を持つ対象のオープンデータを CC BY 4.0 で利用する方針。商用利用・加工・再配布が可能。提供者名、対象資料、出典 URL、ライセンス、変更内容と元の権利表示を保持し、行政機関の作成・推奨と誤解させない。個別の条件や第三者の権利がある場合は別に確認する。

## 国土地理院 ｜ 標高・水域の候補

**出典　[国土地理院 地理院タイル（標高タイル）](https://maps.gsi.go.jp/development/ichiran.html)を加工して作成。 [国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) ・ [公共データ利用規約第1.0版](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)**

- [標高タイルの仕様](https://maps.gsi.go.jp/development/demtile.html) に沿い、地理院の XYZ PNG から標高を復号し局所座標に再標本化する。DEM5A は最大ズーム15、DEM10B は14。対象正方形は前者9枚、後者4枚と交差する。1枚は256 × 256画素、復号したRGBAは256 KiB。PNG転送量は地形により変わる。テキスト版の更新は2024年10月に停止。
- [計算方法と精度](https://maps.gsi.go.jp/development/hyokochi.html)　水域に欠測や不正確な値があり得る。地表面の標高から橋面や高架の高さは確定できない。欠測色（RGB 128, 0, 0）は標高0 mとして扱わない。
- 一覧第2区分の標高タイルは出典を示して使用できる。複製・加工・商用利用・再配布の際に出典と加工の旨を保持する。標準地図や基盤地図情報そのものを改めて取得する場合は[測量成果の利用手続](https://www.gsi.go.jp/LAW/2930-index.html)を別途確認する。
- 河川や水域面の比較候補には[国土地理院最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap)の試験公開版（PMTiles）がある。採用する場合は「国土地理院最適化ベクトルタイルを加工して作成」と表示し、標高のクレジットと区別する。

## 描画と技術参考

- [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) © 2010–2023 three.js authors。 [MIT License](https://github.com/mrdoob/three.js/blob/r160/LICENSE)。改変・商用利用・再配布可。コピーまたは実質的部分の配布時は著作権表示および許諾文を含める。同梱の [ライセンス全文](../vendor/LICENSE-three.txt) を維持する。
- **0.2.2以前の履歴**　0.2.3は[流用台帳](reuse23.md)と[公開区分](ASSET-REGISTER.md)を優先。以下は移植前の調査記録。
- [Himeyama/nambu-simulator](https://github.com/Himeyama/nambu-simulator) の公開構成と[公開デモ](https://nambu.hikari-dev.com/)の視点切替・情報源の分け方を技術参考とした。コード、加工済み地図、モデル、音声、画像は取り込んでいない。公開閲覧可能であることを再配布許諾の根拠にはしない。
