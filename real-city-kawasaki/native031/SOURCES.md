# REAL CITY 川崎 0.3.1　移植元と素材の扱い

## 個人試遊と公開の区分

移植元は Himeyama 作 [南武線シミュレーターの固定版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)（`f55cace443171e3b6fa390d719c99397c9f08187`）。依頼者が制作者から取得した許可の範囲で、個人の開発環境に原版を展開して直接組み込む。固定版全体の一般再配布許諾は確認できていない。

- Git には川崎側の接続・変換・試験コード、[入力の識別情報](../verification/rail-direct/source.json)、台帳を登録する。移植元の原本・加工物を含む `work/native031/`、組み立て済みの試遊版、比較画像・動画はローカル保管。第三者に渡す場合は、許諾を確認できたファイルと復元手順に限る。
- [組み立て処理](build.py)は原版の `app/`、ルートの鉄道車両 GLB、人物 VRM、HTML・アイコンを取り込み、読込先をローカルに変更する。原版の出典表示（`index.html` の `#licenses`）と下記クレジットを保持する。川崎独自の原本と実在ブランド表記は[既存台帳](../docs/ASSET-REGISTER.md)・[店舗記録](../docs/brands24.md)を引き継ぐ。
- 外部公開前に、制作者の許可がソース・加工モデル・映像の公開まで及ぶか、下記の個別条件を満たすかを確認する。企業名・商標は各権利者に帰属する。

## 地理データと加工

| 出典 | 固定版を通じて使用する内容と公開時の確認 |
|---|---|
| 国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/site-policy/) | 川崎市 2022 年度、横浜市 2024 年度ほかの 3D 都市モデルを建物・区画用に加工。自治体・年度ごとの配布条件、出典・加工表示を確認する。 |
| © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright/ja) | 道路・鉄道・施設等を抽出・加工。[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) の帰属表示を保持し、派生データベースの公開利用時は継承・提供方法も確認する。 |
| 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) | 全国最新写真・標高タイル・最適化ベクトルタイルを地形・地物等に加工。[利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) に基づき出典と加工を明示。データ種別に応じ測量成果の利用手続を確認する。 |

## エンジン・モデル・音声

- **描画**　[Three.js r170](https://github.com/mrdoob/three.js/blob/r170/LICENSE) 本体と追加モジュール。MIT、Copyright © 2010–2024 three.js authors。著作権表示と許諾全文を `vendor/LICENSE.txt` に保持する。Google Fonts の外部 CSS を外し、端末のフォントを使う。端末により字形が異なる。
- **路面・建材・空**　[Poly Haven](https://polyhaven.com/license) の素材は CC0 1.0。[12 材質の色・法線・ARM 計 36 枚](../tools/rail/surfaces.json)と [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) の HDR（1K・2K・4K）を SHA-256 で照合し、`app/photos.js` からローカル参照する。
- **道路車両**　Mint の[軽乗用車](https://mint.gg/free-3d-models/japanese-kei-car)、[軽トラック](https://mint.gg/free-3d-models/japanese-kei-truck)、[ハイブリッド車](https://mint.gg/free-3d-models/hybrid-hatchback-car)、[バン](https://mint.gg/free-3d-models/compact-cargo-van)、[ミニバン](https://mint.gg/free-3d-models/minivan)、[SUV](https://mint.gg/free-3d-models/compact-suv)、[タクシー](https://mint.gg/free-3d-models/white-taxi-sedan)、[箱型トラック](https://mint.gg/free-3d-models/white-box-truck)。各配布ページで原モデルの CC0 1.0 表示を確認。南武側が `scripts/slim_cars.py`・`scripts/pack_cars.py` で軽量化・寸法調整・部品分けした `app/data/cars.bin` と車両テクスチャを `app/fleet.js` で使用。加工物の公開範囲は別途確認する。
- **人物**　`models/ningen-web.vrm` は **AvatarSample_X / Himeyama（© ひかり）**。[VRM パブリック・ライセンス 1.0](https://vrm.dev/licenses/1.0/) とモデル内の指定に従う。クレジット必須、再配布・改変再配布可。過度な暴力・性的表現、政治・宗教、反社会的・差別的用途を許可しない設定。メタデータを保持する。
- **店舗・駅表示**　原版は [Wikimedia Commons](https://commons.wikimedia.org/) のパブリックドメイン画像の加工と独自描画を明記。`app/logos/` 32 点（SVG 29、PNG 3）は個々の原典・権利を照合し切れていないため個人環境に限定し、Git 登録と外部配布から除外する。電光表示は原版 `app/led.js` の実装を使用する。
- **音**　改札 IC 音は原版 `scripts/build_touch.py` が計測値を基に合成した `app/sounds/ic-touch.mp3`。走行・踏切等は原版のブラウザ内合成を使う。読み上げは端末依存で音声パッケージを同梱しない。発車曲 `train-nambu-v0.2.2.mp3`・`train-yokosuka-v1.0.0.mp3` は楽曲・音源の再利用条件が未確認のため比較用と試遊用の両方で除外し、`app/sound.js` の再生指定を無効化する。
