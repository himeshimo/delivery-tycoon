# 十勝 0.1.2　収録物と出典

[詳細な改変箇所と出典](資料・推定・流用.md) と [地理資料の表示](Geo/base/footprints/credits.md) を併読する。対象はプロジェクト内の開発用コピー。公開許諾の一括付与は行わない。

|区分|対象|取扱い|
|---|---|---|
|加工データ収録|src/osm.json、道路・施設・鉄道等の派生データ|© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、Geofabrik 北海道。OSM由来のデータベースに ODbL 1.0 を維持。|
|加工データ収録|src/gsi.json、dem.json、banks.json など|[国土地理院](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) の最適化ベクトルタイルと標高タイルを加工。出典・加工表示を維持。公開形態ごとに測量法の手続要否を再確認する。町域は CODH・e-Stat 令和2年国勢調査の加工物、CC BY 4.0。|
|ライブラリ収録|src/vendor/three.min.js|MIT、同梱の LICENSE-three.txt をビルドでも挿入する。|
|制作物収録|src の都市・駅・橋梁モデル生成コード、soil.json、材質・植生、運転席|プロジェクト制作物。地物の配置に原典の条件を維持。|
|プロジェクト内流用|src/art.json|川崎版 Signs6 自作看板8種。店舗写真の切り抜きは含まない。一般公開前に商標・図案の使用範囲を確認する。|
|許可済みの改変利用|src/terrain.js、clearance.js|[南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) の標高復元・補間と索引。制作者からの利用許可は依頼者確認済み。公開・再許諾範囲は未確定。外部モデルや画像は含めない。|
|参照のみ|提供スクリーンショット、ストリートビュー・航空写真、駅・空港・店舗・鉄道資料、映像|画像、動画、音声、原資料は登録しない。提供元または提供者の手元で保管。参照先・推定箇所は [駅前](station/駅前.md)、[高架](viaduct/高架.md)、[店舗](shops/店舗近景.md)、[店舗照合](店舗照合.md) に記録。|

## ローカル保管

版別 outputs に保管。SHA-256 は次のとおり。

- 0.1　REAL-CITY-TOKACHI-0.1.zip　`0d2965ea217e78af0ecb49c6e94b31c6dcd5aa733b227ab40f6f9baba8a59828`
- 0.1.1　TOKACHI-0.1.1/REAL-CITY-TOKACHI-0.1.1.zip　`329005cee7bdd51fcb57642fd47e513579f4fb029db070fdb48749183e4fd4bf`
- 0.1.2　TOKACHI-0.1.2/REAL-CITY-TOKACHI-0.1.2.zip　`7a4ceb86fc2b333c1c2b8d9cc02a2604f62f3e0cb9a6507dea6fff2c272313de`

0.1.2 の配布ZIP内の MANIFEST.sha256 で496件を検査済み。OSM抽出原典2件、DEMタイル230枚、撮影画像、比較ページ、差分、配布HTMLはZIPで保管する。再ビルドには不要。Gitは通常のオブジェクトで管理し、生成HTMLやZIPを重複登録しない。
