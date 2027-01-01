> 0.2.2までの記録です。今回の追加・変更については[0.2.3の流用・改変一覧](reuse23.md)を参照してください。

# REAL CITY 0.2.2　駅と沿道の制作手順

[南武線シミュレーター](https://github.com/Himeyama/nambu-simulator) の [調査した版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) で実装を読み直しました。GitHubで本体の再利用許諾を確認できず、コード、画像、モデル、データを移植していません。

| 読んだ実装 | 検討した方法 | REAL CITY 側の判断 |
|---|---|---|
| [宿河原駅](https://github.com/Himeyama/nambu-simulator/blob/main/app/shukugawara.js) | 走行線に沿う座標と駅前の個別造形を使い分ける | 2面を1つの矩形に近似すると東西端のずれが失われる。各ホームをOSMの別の輪郭から作り、改札内外の橋と駅前は独立形状にした。駅構内の移動は対象外。 |
| [店舗の生成](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_shops.py) と [店頭の配置](https://github.com/Himeyama/nambu-simulator/blob/main/app/shops.js) | POIを建物に結び、道路側に合わせた開口や什器で外観を作る | テナントの階・入口をPOIだけで特定できないため、外壁の辺と間口、入口、袖看板を店舗別に指定。建物番号はデータ更新時に再検査する。 |
| [道路標識](https://github.com/Himeyama/nambu-simulator/blob/main/app/roadsigns.js)、[鉄道標識](https://github.com/Himeyama/nambu-simulator/blob/main/app/signs.js)、[輪郭作成](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/trace_signs.html) | 表示面の共用と見る方向を分離する | 画像のトレースは採らず、23点を独自に作図しPNG化。壁面・袖・独立柱の寸法を店舗側に残し、両面の向きと夜間輝度を設定した。 |
| [街の変換](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_city.py) と [読み込み](https://github.com/Himeyama/nambu-simulator/blob/main/app/city.js) | 地物を分割し、必要な範囲を順に描く | 既存道路の連続性を保つため、切り分け前に同じ地物を接続。従来の512 m区画を6×4に拡張した。今回は単一HTMLのオフライン起動を優先し、外部サーバーへの分割取得は見送った。 |

遠景は一般建物をまとめ、店舗・駅は画像共有と近距離の部材に予算を使っています。全域の陰影再ベイクは地形・橋・時刻の変更に追従しにくく、従来の接地表現と夜間の発光を継承しました。今後のエンジン分離は [ロードマップ](../ROADMAP.md) を参照してください。

---

以下は基準版の調査記録です。

# REAL CITY 0.2.1　技術研究記録

## 調査範囲

2026年12月30日、[南武線シミュレーターのリポジトリ](https://github.com/Himeyama/nambu-simulator)を確認。調査した main は [66b5574](https://github.com/Himeyama/nambu-simulator/tree/66b55746886c006894e639845155811e5007b100)。[公開版](https://nambu.hikari-dev.com/)をWindowsのEdgeで開き、沿線データの読み込み、運転台・前方・後方・空撮などの視点切替、音と街の色の操作を確認した。こちらで確認した範囲は読み込み画面まで。公開版との走行性能比較はしていない。GitHub で本体の再利用許諾を確認できなかったため、同作のコード、モデル、素材、出力済みのデータは一切収録していない。

[AGENTS.md](https://github.com/Himeyama/nambu-simulator/blob/main/AGENTS.md) は同作の開発記録として読んだ。駅構内、外の街、車内などで分けて陰影を作り直す運用と、広域データの更新手順が記載されている。今回の製品は0.2と同じThree.js r160、WebGL、ローカルデータを基盤にした。

## 調査結果と採否

| 読んだソース | 観察した方法 | この版の判断 |
|---|---|---|
| [fetch_city.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/fetch_city.py)・[build_city.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_city.py)・[city.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/city.js) | 建物・標高・水面を取得と生成に分け、外側を1,024 mごとに管理。遠景で小さな建物を減らす。 | 2,048 mの既存範囲では512 mずつ16区画。配布HTMLはローカルに全データを持ち、距離でメッシュと部品を切り替える。ディスクからの分割読み込みは広域化まで保留。 |
| [build_streets.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_streets.py)・[streets.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/streets.js)・[overpasses.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/overpasses.js) | 地理院の最適化ベクトルタイルで道路を接続。地表に追従する面と高さのある橋を分離し、大きな高架には個別の縦断を用意。 | OSMを方向・道路識別の基準にした。PLATEAU道路面を境界の根拠に、交差点を含む車道を面合成。地形と同じ三角形で塗り、橋には別の床版を残した。 |
| [clear_roads.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/clear_roads.py)・[build_terrain.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_terrain.py) | 中心線と建物の重複を抽出して個別に修正。DEM5Aを軸に欠測はDEM10Bで補い、OSMの緑地を整理。 | 0.2の建物補正は維持。車道幅を含めて再検査し、壁前で路面を切り、通れない候補は明示する。原標高を保存し、道路上4 mごとに標高差と勾配差を抑える。 |
| [noborito.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/noborito.js)・[build_shops.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_shops.py) | 駅の外形は基準軸を使う個別モデル。店舗群は位置データを整備して管理。 | 実座標とPLATEAU壁面を起点に、登戸の南の階段や連絡通路、遊園の折れ屋根と乗り場を個別実装。店舗データとブランドの配色や文字を分離。実測していない奥行・看板・階数は推定。 |
| [street の town.js](https://github.com/Himeyama/nambu-simulator/blob/main/samples/street/town.js)・[kit.js](https://github.com/Himeyama/nambu-simulator/blob/main/samples/street/kit.js) | 道路沿いの敷地に住宅、商店、物干し、配線などを組み合わせる。実寸UVと材質単位の集約で部品を共有。 | 敷地の自動生成は実在の棟を動かすため採用せず。用途と幅に応じた壁面、手すり、雨どい、室外機などを合成。アトラスと近距離インスタンスを併用する。 |
| [street の main.js](https://github.com/Himeyama/nambu-simulator/blob/main/samples/street/main.js)・[assets.js](https://github.com/Himeyama/nambu-simulator/blob/main/samples/street/assets.js) | 写真ベースの材質、環境光、WebGPU、画面空間の間接光と時系列処理。 | OSやGPUの条件と単体HTMLの容量を考え、外部素材の同梱、SSGI・TRAAは見送り。窓の角度依存色、外壁の複数素材とシェーダーで補う。 |
| [bake_town.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/bake_town.py) | Blender Cyclesで静的な陰影を512 m区画ごとに2 m間隔で記録。 | 建物が密な路地には有望。ただし地形や店舗変更のたびに再生成が必要。昼夜別の管理や動く車両の影も必要になるためこの版でのベイクは保留。 |

## 昼夜と負荷

この版で採用したのは、局所的なリアルタイムのシャドウマップ、建物足元の濃淡、軒の暗部、街灯ごとの地表の照度分布。足元の濃淡は遮蔽の近似で、周囲にレイを投げるAOではない。影の更新回数を抑え、ライトを1基ずつ動的な光源にせず、夜間だけ1枚の地面用テクスチャを追加合成する。光が壁を回り込む現象や濡れた道路の反射、正確な車両投影は再現していない。CyclesとSSGIは方式調査にとどまり、同じ都市で実速度を比較した数値はない。実測は採用した描画方式の詳細・軽量、夜景は画面検証。

## 実景との対応

* 登戸は [JR東日本の1～2階構内図](https://www.jreast.co.jp/estation/stations/1212.html) と [小田急の登戸駅図](https://www.odakyu.jp/station/noborito/homeview/)、遊園は [小田急の構内図](https://www.odakyu.jp/station/mukogaoka_yuen/homeview/) の出入口とホームの向きを確認。写真の階段脇、改札上の帯、屋根、乗り場の比較は [駅資料](stations.md) に記録。0.2.1はJR階段下の誘導舗装、車止め、駅名灯、小田急高架下面の梁と配管、遊園北口の上屋の案内盤と雨どいを追加。寸法と位置は推定。
* [再開発の記録映像 0分21～37秒](https://www.youtube.com/watch?v=XIyBFDnqYW4&t=21s) と [遊園周辺 12分40秒以降](https://www.youtube.com/watch?v=ePFT5wfHmdk&t=760s) は0.2で確認した画角・観察記録を継承。[道路開通時の取材](https://kawasakitama.goguynet.jp/2024/09/03/odakyunoborito-koukashita/) と [市の変遷写真](https://www.city.kawasaki.jp/500/page/0000172059.html) から、旧版空中写真だけでは開通後の街路を確定できない点に注意した。
* [2025年3月2日 南武線上り前面展望](https://www.youtube.com/watch?v=hJO8bBgqmus&t=1735s) は公開説明欄の中野島発25分58秒・登戸発28分55秒の章情報を調査。映像中の踏切通過時刻と寸法は未確定。道路側の構造には [船島踏切の記録](https://hbc.blog.jp/NambuLine_16k888.html) とOSMの踏切ノードを用いた。走行調査用の車載・バイク映像から新しく形状を確定した箇所はない。
* 比較用に再配布する実景は [国土地理院の年度別空中写真](aerial.md) のみ。店舗と住宅の参照先は [店舗](stores.md)、[一般建物](facade.md)、[映像・写真目録](references.md) を参照。未許諾の写真や動画、他作品のロゴ画像、テクスチャ、3Dモデルをゲームに組み込んでいない。
