> 登戸・向ヶ丘遊園の旧範囲で行った調査記録です。掲載の地点数・キー・試験値は当時のものです。0.2.2の現行資料は [新旧比較と検証](report.html)・[宿河原](shuku.md)・[看板](signage.md)・[未解決事項](limits.md) を参照してください。

# 登戸・向ヶ丘遊園の建築物

**川崎市の建物8,325棟**を [data/plateau.json](../data/plateau.json) に収録した。起動時にこのファイルを読み込む。通常の試遊に Node.js や外部通信は不要。

## 出典と利用条件

[3D都市モデル（Project PLATEAU）川崎市（2022年度）](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022)（川崎市、国土交通省）を加工して作成。建物外周、高さ、用途コードを抽出し、範囲選択と座標変換を行った。建物レイヤーは [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) で利用。[PLATEAU サイトポリシー](https://www.mlit.go.jp/plateau/site-policy/) と [出典一覧](licenses.md) を参照。

2026年12月30日 01時22分（日本時間）、Windows 上で [配信カタログの対象範囲](https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:139.5571,35.6067,139.5799,35.6253?types=bldg) に該当する川崎市（14130）2022年度、仕様 4.1 の CityGML を取得・変換した。[配信 API の仕様](https://docs.plateauview.mlit.go.jp/api/rest/operations/datacatalogcitygmlconditions/) に従い、建築物のみを照会した。用途は同版の [コード一覧](https://assets.cms.plateau.reearth.io/assets/9b/60be03-b866-47d6-a77a-1abe289b8af3/14130_kawasaki-shi_city_2022_citygml_4_op_codelists.zip) 内の `Building_usage.xml` と照合した。整備年度、個々の地物の調査時点、取得日は異なる。

## 変換と検査

対象の3次メッシュ12区画のうち、川崎市のファイルは11件。すべて取得できた。北東の 53393456 はカタログで狛江市のみに該当し、隣接自治体の建物は収録していない。入力は展開後合計 219,584,532 バイト、出力は 764,377 バイト。各ファイルの URL、SHA-256、読取件数、抽出件数、取得日時（UTC）は JSON の `metadata.files` に収録した。

| 検査項目 | 結果 |
|---|---|
| CityGML の建物 | 22,239棟。元の建物 ID の重複なし |
| 対象外 | 13,914棟 |
| 採用 | 8,325棟。全棟で LOD1 の外周を取得、同一頂点集合の重複なし |
| 高さ | 1.71〜84.7 m。7,239棟は `measuredHeight`、欠測値 −9999 の1,086棟は LOD1 頂部と底部の標高差を採用 |
| 用途 | 7,518棟で判明。807棟はコード 461（不明）。対応表は `metadata.usageCodes` |
| 屋根 | Three.js で全棟を35,357三角形に分割。各外周の面積と屋根三角形の総面積の差は各棟 0.0001 m² 未満 |
| 再現性 | 配信元からの直接変換とローカル CityGML の再変換で `buildings` 配列が完全一致 |

引き継いだ [plateau.js](../tools/plateau.js) の変換器を使用。EPSG:6697 の緯度・経度・標高から、東経139.5685度・北緯35.6160度を原点とし、経度差に90,596、緯度差に110,950を乗じて東・北のメートル座標を求める。各座標を0.1 mに丸め、連続する重複頂点と閉じ点を除く。外周頂点の座標平均が各軸 ±1,024 m 以内にある建物を採用した。高さは0.01 m単位で記録した。

別に Python の XML パーサーで元データを再読込し、範囲内の棟数、各棟の高さ・用途を照合した。元の底面外周52,020頂点について、換算後に同じ建物の最も近い出力頂点との距離を求めた。最大値は約0.07045 m。これは同じ局所座標系で測った丸めの影響であり、現地との絶対位置精度を示す値ではない。

**形状の制約**　境界をまたぐ107棟は外周を維持しており、頂点は最大28.9 m地形の縁を越える。6棟は中庭などの内周を省略した。屋根の細部と現地の建て替え状況は反映していない。LOD1 から算出した高さを含め、現地測量との一致は未検証。

## 再現手順

Windows と Mac 共通でプロジェクトのルートから実行する。再取得・検査には Node.js 22 以降を使用する。Windows の Node.js 24.15.0 で以下を確認した。外部 npm パッケージは不要。Three.js の従来形式に関する警告が出る場合がある。

同梱ファイルの検査はオフラインで実行できる。

```sh
node tools/plateau.test.js
node tools/buildings.js --verify
```

同じ年度・版の原典11件を順にダウンロードして別名で再生成し、検査する場合は次のコマンドを使う。

```sh
node tools/buildings.js --output work/plateau-new.json
node tools/buildings.js --verify --output work/plateau-new.json
```

原典の展開済み `udx/bldg` ディレクトリが手元にある場合は、次のように指定する。ファイル名は元の `53393424_bldg_6697_op.gml` 形式または `53393424.gml` 形式を使う。

```sh
node tools/buildings.js --source-dir udx/bldg --output work/plateau-local.json
```

出力先の既存ファイルを保護するため、再実行時は新しいファイル名を指定する。出力先省略時は `data/plateau.json` を新規作成する。配布時の原典と SHA-256 が異なる場合やファイルが欠けた場合は保存を中止する。メタデータの日時は再取得ごとに変わる。比較用の `JSON.stringify(buildings)` の UTF-8 バイト列の SHA-256 は `c1a12d9f765d1476898cd962608f0ebb961324fec4437f61e08ec6a4ca68a9f5`。
