# 市街地の建物・水域・小径・町域

国土地理院最適化ベクトルタイル（試験公開、2026年10月1日時点）を加工して作成。建物外形、水域、札内北栄町の西側の小径に使用。座標の変換、タイル境界の統合、切り出し、形状の簡略化を行った。

- https://github.com/gsi-cyberjapan/optimal_bvmap
- https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html
- https://maps.gsi.go.jp/help/pdf/vector/optbv_featurecodes.pdf

札内北栄町の町域は、CODH作成『国勢調査町丁・字等別境界データセット』（「令和2年国勢調査町丁・字等別境界データ」e-Statを加工）から町丁コード016430260を抽出し、座標を変換して使用。CC BY 4.0。

- https://geoshape.ex.nii.ac.jp/ka/resource/01/016430260.html
- https://doi.org/10.20676/00000450
- https://creativecommons.org/licenses/by/4.0/

## 照合結果

市街地の地物データには建物外形111,303件を収録。普通建物99,448件、堅ろう建物1,834件、無壁舎10,021件を含む。3㎡未満は除き、外周のみを格納した。高さ、階数、用途の情報はこの資料に含まれない。無壁舎には車庫や屋根のみの構造物などが含まれ、件数は住宅戸数を表さない。

札内北栄町の町域は約0.483km²。重心が町内にある外形は普通建物623件、無壁舎96件。町内の国土地理院の道路中心線のうち、幅員区分3m以上の計9,755mを、歩道・自転車道等を除くOpenStreetMapの道路線と照合した。全区間が5m以内に収まった。幅員区分3m未満では西側の河川敷付近を中心に欠落があり、同区間は地理院の線形17本、合計約1,295m（町域外の接続部を含む）を抽出した。比較は原資料間の整合性の確認であり、現地での車両通行可否を示さない。

照合用道路は © OpenStreetMap contributors（ODbL）。この比較用の道路座標は gsi.json に含めていない。

- https://www.openstreetmap.org/copyright

## 再生成

Python 3.13、pmtiles 3.8.2、mapbox-vector-tile 2.3.0、shapely 2.2.0、numpy 2.6.0、Pillow。work/footprints で gsi.py、extract.py、extras.py、town.py、export.py の順に実行。town.py の照合には別途 work/osm/region.ndjson が必要。小径の選択番号は取得時点の道路データによるため、資料を更新した場合は比較図と照合して再選択する。
