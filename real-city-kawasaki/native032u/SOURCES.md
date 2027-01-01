# 0.3.2-U　南武の更新分と素材の取扱い

川崎の個人用開発環境で、依頼者が Himeyama 氏から得た許可の範囲で使用する。南武の原本・加工物、撮影資料、実行版とその比較画面はローカルで保全する。Git と LFS には原本・画像・モデル・フォントを追加しない。再配布の可否は素材ごとに管理する。[既存台帳](../docs/ASSET-REGISTER.md) と [南武の既採用品](../native031/SOURCES.md) を継承する。

## 原版の範囲

[採用前](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) から [採用先](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880) までの [9コミット・192ファイル](https://github.com/Himeyama/nambu-simulator/compare/f55cace443171e3b6fa390d719c99397c9f08187...af340cc3f68aa757d06a76080041c7ba3a898880) を対象にした。下表は原版の差分数。キャッシュ番号だけの変更や制作時のみ使う入力も数えており、すべてが描画されるわけではない。

| 原版の差分 | 件数 | 用途・公開上の扱い |
|---|---:|---|
| app の JavaScript、index.html | 75＋1 | JSは新規4件・更新71件。[店舗外装](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/storefronts.js)、既存建物との重複除去、看板画像、非常ボタンを追加。川崎側では許諾原本から組み立て、原本の公開は保留 |
| 店舗形状・重複除去 JSON、店舗別 BIN、室内 BIN | 2＋13＋2 | 宿河原の13組の外装とその陰影。郵便局・まいばすけっとの室内陰影。PLATEAU 由来の建物と OSM 由来の店舗との関係を含む |
| app/light、app/near | 4＋4 | 宿河原付近の同じ4区画の陰影を更新。建物の変更と一緒に扱う。加工データとして原版の公開範囲を引き継ぐ |
| app/signs の WebP | 74 | 動画から制作した画像、図案、文字、合成画像。下記のとおり権利者が異なるため公開保留 |
| app/logos/mybasket.png | 1 | 公式サイト由来の制作入力。原本PNGを試遊版に収録しない。加工後のロゴと立体輪郭も個人環境に限定 |
| 制作資料・ツール等 | 16 | 動画関連9件、店舗関連の生成・位置選定・梱包スクリプト5件、開発資料と除外設定2件。原版を参照し、実行版に同梱しない |

[原版の制作記録](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/AGENTS.md) と [店舗生成処理](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/build_storefronts.py) によると、撮影動画で並びを、昼間のストリートビューで色や構造を確認している。寸法は映像からの推定を含む。実測値として転用しない。川崎の更新では原動画やストリートビュー画像を取得・転載しない。原動画の撮影日、所在、個々の切り出し時刻は特定できていない。[宿河原駅の原版](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/shukugawara.js) には切妻の寸法参照で「179秒」と記載がある。今回新たに撮影した記録ではない。

## 追加看板の由来と依存

- [pack_signs.py](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/pack_signs.py) の対象44名がすべて原版の74点に含まれる。撮影から作った駅前舗装、案内図、点字図、運賃精算、各店の表示、ポスター、非常ボタン等。撮影者の許諾に加え、写り込んだ地図・広告・商標等の公開範囲も別に確認する。撮影由来の mybasket_sign は、モデルの正面文字に使用する mybasket_letters とは別ファイル。
- 残る30点は店舗生成側の図案や合成画像。例として商品棚・花・多言語の道案内・郵便局の局名、撮影成果から作った create_letters と shoya_big、既存 SVG を加工した lawson_band・smbc_front・post_door がある。[原版の出典表示](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/index.html) の Wikimedia Commons に関する説明だけでは個別の図柄やブランドの利用範囲を確認しきれない。焼き込まれた連絡先や広告も公開前の確認対象。
- **まいばすけっと** は [生成時に公式PNGの文字を抽出](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/build_storefronts.py#L161-L194) して mybasket_letters.webp を作り、さらに [その輪郭を立体化](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/build_storefronts.py#L650-L651) する。原版の実行時データにあるのは処理済みの看板と形状。[公式サイト](https://www.mybasket.co.jp/) のロゴ原画の個別URL・第三者再配布許諾は未確認。公開する場合は画像、輪郭を含む形状、比較画面を一緒に確認する。
- 郵便局の post と室内 shukupost、まいばすけっとの mybasket と同名の室内、複合棟 row と既存 lawson 室内の対応を入力データで確認。建物と重複する切り取り対象のキー18件、元の店構えを除く位置6件、追加1件が [cut.js の入力](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/cut.js) にある。18棟すべてを撤去したという意味ではない。外装、切り取り、室内、陰影の版を合わせる。

## 追加の外部依存

| 素材 | 確認先・範囲 |
|---|---|
| Poly Haven | [Red Brick 03](https://polyhaven.com/a/red_brick_03) は Rob Tuytel、[Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) は Jenelle van Heerden 作。[CC0 の対象](https://polyhaven.com/license) は材質。1K の色・OpenGL法線・ARM を各3枚、計6枚追加し、既存12材質と合わせ14材質42枚。空のHDRは従来の3点。個々のハッシュは [photos.json](photos.json) を参照。サイト用のプレビュー画像・コードは収録対象外 |
| Noto Sans JP・SC・KR | Google Fonts 固定版 d50d12f1 の [JP](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/notosansjp/OFL.txt)、[SC](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/notosanssc/OFL.txt)、[KR](https://github.com/google/fonts/blob/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/notosanskr/OFL.txt) は Adobe 2014–2021、SIL Open Font License 1.1。入力の可変フォント3点と各許諾文の SHA-256 を照合。原版の Google Fonts へのオンライン照会をローカル参照に変更 |
| 継続分 | Three.js r170 と MIT 許諾文、PLATEAU、© OpenStreetMap contributors、国土地理院、車両・人物・音声は [既存の条件と出典](../native031/SOURCES.md) を保持。発車曲2点は再利用条件未確認につき引き続き除外 |

[書体と許諾文の入手先・ハッシュ](fonts.json) は各言語別に記録。フォントを収録するときは対応する著作権表示と OFL 全文を残す。フォント自体の単体販売や権利者による推薦を装う表示は行わず、改変版・文字を絞った版にも OFL を維持し、予約名 Source を主名称に使わない。JR駅名標の再描画には日本語の複数の太さと中国語・韓国語の700、宿河原の運賃表示には日本語の400と700が必要。制作ツールが参照する Windows のフォント一式は配布しない。実機でフォールバック、字欠け、初回読込後の再描画を確認する。

## 次回の動画からの制作手順

[原版の制作フロー](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880/.claude/skills/video-texture) を調査した。以下は川崎・十勝で利用する際の手順案。今回は既成の画像とモデルを採用し、動画の新規処理は実行していない。

1. **撮影と許諾**　自前または加工利用を確認した動画を選び、撮影者・場所・日付・時刻範囲・使用可能な媒体を記録する。参照だけの公開映像は画像化して同梱しない。人物や車番、個人情報、権利未確認の図案は素材化の範囲から外す。
2. **位置と形状**　FFmpegで縮小一覧を作り、目的の平面が明瞭な複数フレームを選ぶ。看板四隅と全画面の特徴点を使ってカメラ姿勢や縦横比を推定。実寸は現地寸法や地理データで補い、推定と区別する。袖看板や庇の裏は別の面として扱う。
3. **正面化と合成**　OpenCVのSIFTで対応点を求め、射影変換とオプティカルフローで位置を合わせる。ぼけ・遮蔽・反射を除き、有効な画素を合成する。撮影時の影や夜間の白飛びを材質に固定せず、色、凹凸、発光、厚みを分ける。
4. **描画と検査**　必要に応じてCanvasで文字や縁を描き起こし、元の画像と重ねて文字・背景別に差を検査する。最長辺256・512・1024・2048画素の用途別WebPを生成し、透過境界、左右両面の矢印、近景・遠景、昼夜を確認。自動処理だけで色や字形を確定しない。
5. **街への接続**　OSMの店舗位置と建物面を照合し、[壁の選定](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/find_sign_walls.py) には各地域の原点・方位を使う。形状変更時は [店舗の陰影](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/bake_storefronts.py) と室内・該当区画の陰影を再生成する。外装の面分割・順序と陰影データを合わせ、画像や形状に応じてキャッシュ版を更新する。

**共通候補**はフレーム選定、正面化、比較、梱包、画像共有、領域別の面選定と陰影検査。撮影入力、承認済み図柄、鉄道会社の標章、地図・店舗配置、建物の切り取りキーや陰影データは地域ごとに保管する。制作工程はFFmpeg、Python 3.11以上、NumPy、OpenCV、SciPy、Pillow、Shapely、resvg-py、scikit-image、Edge、Blenderを必要に応じて使う。試遊は生成済み素材を読み込むため、動画変換や焼き込みは不要。十勝側のファイルや環境には変更を加えていない。
