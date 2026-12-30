# 川崎版素材台帳　0.2.3 Detail 1

非公開での開発用。全体の公開許可は未確定。以下はファイル単位の区分で、詳細は [地理データ](licenses.md)、[東側拡張](east-source.md)、[移植元と改変一覧](reuse23.md) に記録。2026年12月30日までに加工したスナップショットを継承し、移行時の再取得は行わない。

| 対象 | 内容・権利 | 公開する際の扱い |
|---|---|---|
| data、sources/base の osm、network、streets-extra など | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の道路、鉄道、地点、経路。ODbL 1.0 | 帰属とライセンスを表示し派生DBを同条件で提供。地物の由来を混同しない |
| plateau、roadsource、road-atlas.js | [川崎市3D都市モデル 2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022) の建物と道路面を抽出、整形。CC BY 4.0 | 提供者、出典、変更とライセンスを表示。OSMの派生部分は別途ODbLを維持 |
| dem、標高 | [国土地理院](https://maps.gsi.go.jp/development/ichiran.html)の地理院タイルを加工・補間 | [利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に従い出典・加工を明示。航空写真と地図の原画像は対象外 |
| vendor | Three.js r160、MIT | 著作権・許諾表示を LICENSE-three.txt と共に保持 |
| plaza-garden、plaza-road、plaza-shops、passage、stations | [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator) の上屋、樹木、補間、UV、配置等を改変。制作者の許可を取得済みとの依頼者申告に基づく本開発内の利用。元ファイルごとの識別子は reuse23.md | 第三者素材は許可に含めない。許諾原本、商用、公開再配布、再許諾は未確認。公開前に書面確認または対象を差し替える |
| signage.js、station-art.js、assets/station、駅と店のモデル・表示 | [駅看板](station-signs.md)・[店舗看板](signage.md)の独自作図、立体部材、自作PNGの埋込。写真は参照のみ。公式配布ロゴや写真の切り抜きなし | ブランド、標章、駅舎意匠等の対外利用は未確認。公開前に権利処理または除外・差替え。生成器内の図柄も対象 |
| 実景、航空写真、動画、Street View | [調査記録](references.md)、[広場と高架下](layout.md)に出典や推定箇所 | 外部の原画像、録画、音声、映像フレーム、個人の画面は登録しない |

Public化の前に統合管理室が過去のコミットと複製物を含む公開範囲を再点検する。現行版のファイル差替えだけでは過去の履歴に残る。実プレイ記録、認証情報、参考素材、試遊ZIPは管理対象外。自動試験記録のみ verification に収録。
