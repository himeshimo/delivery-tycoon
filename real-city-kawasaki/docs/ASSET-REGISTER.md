## 0.4-DURVAN.1　車両と表記

DURVAN は VEHICLE STUDIO の承認保管情報と一致する詳細 GLB。自作のシンボル、内装、架空の黄色文字の番号板を使用。原本は書換えず、組立てと実行時の結合を川崎で管理。[Studio比較](../durvan1/STUDIO.md) と [表記別の台帳](../durvan1/BRAND.md) を参照。PCX 個人用の銘板入り GLB は開発 Git・Pages に収録しない。新規録音・公式画像・動画素材の転用なし。三気筒の運転音と操作音は [自作の合成](../durvan1/van-audio.js)。従来の南武・地理・書体・Three.js 等の許諾とクレジットを各版に引き継ぐ。

## 川崎 0.4-PCX.2-R

個人用 PCX.2 目録を [build.py](../pcx2r/build.py) で照合。PCX-125.glb と Studio の機構はバイト列を保持し、試遊時メモリ上で VehicleLibrary.combine を適用。派生GLBは不要。南武のカメラ・影・時間処理は個人用パッケージ内で調整。[PCX.2音源台帳](../pcx2/SOUND.md) の手続き合成を継承。追加録音なし。車両原本、素材、テストの生ログ、映像・音声、画像入りHTML、配布ZIP・ハッシュはGitと公開版に含めない。検証用コードと匿名の数値報告を登録。

## 川崎 0.4-PCX.2

[音源台帳](../pcx2/SOUND.md) と [生成処理](../pcx2/build.py)。ゲーム音は追加分すべて手続き合成。反射映像はローカルの3Dシーンから都度生成。Studio 0.4-R3 のモデル・制御と南武由来の街・既存環境音は PCX.1 の利用範囲を継承。PCX.1 の SHA256SUMS.txt を照合し、PCX.2 の目録と個人用 ZIP の SHA-256 を別途生成。GLB・元データ・画面記録・ミックス音・配布ZIPは通常Git、LFS、一般公開の対象外。

## 川崎 0.4-PCX.1

VEHICLE STUDIO 0.4-R3（e0988bda6bf8bb1562100f3c683b12b2db360d38）の自作 PCX-125.glb と3スクリプトをローカルのみで使用。[組立処理](../native04pcx/assemble.py) に4入力のSHA-256を記録。実在標章・プレート等を含む個人用試遊物、原本、検証画像は Git・一般公開から除外。車両室原本の変更なし。Studio の制御をモジュール内に限定して既存 Three.js を共有。出典・改変範囲は [試作資料](../native04pcx/README.md) に記載。

## 川崎 0.3.3-R2

[資料別の利用範囲](../native033r2/SOURCES.md)。登戸・堰の標示原本はメートル単位の自作輪郭と変換手順。南武の路面材質、OSM・地理院・PLATEAU の扱いは前版から継承する。参照写真・映像、権利制限のある実行データ、試遊用の画像・動画・ZIPは登録しない。

## 川崎 0.3.2-U

## 川崎 0.3.3-R

[採用記録](../native033r/SOURCES.md) を参照。0.3.3の原本と利用条件を維持。堰や高架の地図・写真・映像は参照資料に限り、外部配布物には含めていない。実行用の地理・舗装バッファ、店舗・駅・車両、比較画像・動画、実測生ログ、個人用ZIPはローカル保管。Gitは川崎の組立差分・試験・集計・文書のみ。

## 川崎 0.3.3

[新旧の採用一覧](../native033/SOURCES.md) を参照。新規の外部都市素材はない。0.3.2-Uの地理、陰影、素材と同一の許諾範囲。路面・標高差分・建物の検査用輪郭・店舗室内の生成済み頂点・動画・画像・計測生ログは個人用のローカル管理。公開用の素材とは分ける。ソースには統合処理と再生成・検査手順、数値集計のみを追加。

[更新分の台帳と制作工程](../native032u/SOURCES.md) を参照。南武 af340cc3 の宿河原駅前と店舗、看板、陰影、JR駅名標、道路・設備の変更を依頼者の許諾範囲で個人利用。追加の [6枚の材質](../native032u/photos.json) と [書体3種・各許諾文](../native032u/fonts.json) は照合情報を登録。OFL原文と権利表示を試遊版に同梱する。

公式ロゴPNGと発車曲2点は実行版から除外。加工済みロゴ入り看板や地図等は個人試遊限定。南武の原本、組立済みファイル、比較画像、映像、生ログはGit・LFSに追加しない。旧版 f55cace4 の素材台帳も引き続き適用。

## 川崎 0.3.2-R

- [津久井道](../native032r/CROSSING.md) は既存 OpenStreetMap 由来の中心線・道路網を個人環境で加工。© OpenStreetMap contributors、ODbL 1.0。橋面形状の差分、床・前車制御は川崎制作。市の資料と現地記録は参照のみ。旧版の出典と表示を維持。
- [鉄道](../native032r/RAIL.md) と [店舗](../native032r/SHOPS.md) は既存の登戸素材、南武固定版の表示処理・看板・ロゴを利用。南武制作者の許諾と個別素材の条件は別管理。[固定版と制限](../native031/SOURCES.md) を継続。公衆向け再配布の許諾を追加取得した扱いにしない。
- Git は差分生成・接続コード、検査、計測値、出典と空の比較テンプレート。画像・動画・実行版・生ログはローカル限定。新たな原版データや図柄を LFS にも登録しない。

## 川崎 0.3.2

共通化準備で [南武原本と試遊版の店舗ロゴ](../engine-prep/SIGNS.md) 32点の SHA-256 を照合し、全件一致を確認。宿河原・遊園の看板表示の比較は個人環境限定。原本、加工画像、比較写真、組立済みの都市を Git と LFS へ追加しない。公開候補ごとに出典・版・著作者・許諾範囲・改変内容・表示義務を記録し、利用先が未確認の画像は除外する。今回追加した処理と試験は川崎側の自作で、外部図柄を内包しない。

[0.3.1 の台帳と固定原本](../native031/SOURCES.md) を継承。南武の都市・地理・鉄道・歩行は許諾範囲内で直接使用。Three.js r170 の描画直前にインスタンスを選別する処理を組み込み、元の MIT 表示を維持。住所は原版 Places の町名格子、広域地図はローカルの地図画像と線路・道路データを使う。

[復元一覧と資料](../native032/README.md) に旧作からの対応を記載。旧作の店舗・駅看板とブランド表記を個人試遊に引き継ぐ。新たな実景写真や映像、位置情報サービスの画面は未収録。発車曲2点は除外を維持。組立済み都市、ZIP、比較画像・動画、原版と派生物は Git 対象外。再配布、一般公開の許諾確認は未了。

## 川崎 0.3.1

[原版と第三者素材の記録](../native031/SOURCES.md) と [検証・差分](../native031/results.json) を参照。固定原本と制作済みの駅看板、高架下の店舗、広場形状と植栽をビルド時に結合する。川崎の編集原本を上書きしない。依頼者の許諾範囲は個人試遊を前提とし、組み立て済みの市街地と比較用画像、映像はローカルに限定する。発車曲2点は取り込まない。

## 0.3 Rail Direct 追加台帳

原本の接続範囲と改変は [技術記録](rail-direct.md)、個々のファイルは [Git blob と画像ハッシュ](../verification/rail-direct/source.json) に記載。以下は直接版だけに適用する。

- Himeyama 氏 [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)。制作者の許可を受けた旨の依頼者申告に基づく開発・個人試遊。原本の GLB 2点、室内・線路・車両等の焼き込み、駅内の描画処理、運行と設備、地形と線路データはローカルで使用。発車標の字形は原版 led.js に埋め込まれた同作者の [nambu](https://github.com/Himeyama/nambu) 由来。一般配布前に許可範囲を再確認。元のアプリ本体や結合ファイルは登録しない。
- 広域データの PLATEAU、OpenStreetMap、国土地理院の条件は従来の台帳を継承。原本データを再配布する前に ODbL に基づく派生 DB の提供範囲と原本の提供条件を確認。原版の第三者ロゴ取得は切り離し、画像・地図サービス画面や音源ファイルは追加していない。
- [Poly Haven](https://polyhaven.com/license) の表面12種、1Kの色・法線・ARM 各1点は CC0 1.0。原本の photos.js と photo-worker.js で利用する。[ファイル台帳](../tools/rail/surfaces.json) と [取得手順](../tools/rail_setup.py) を登録。写真は Git 対象外。
- Three.js 0.160.0 と GLTFLoader・BufferGeometryUtils は MIT、既存の vendor/LICENSE-three.txt を試遊版に同梱。ビルド用 esbuild 0.25.0 は MIT。バージョンと依存の整合値は tools/rail/package-lock.json。非公開の開発用途を越える前に、すべての素材とクレジットを再点検する。

# 川崎版素材台帳　0.3

共通の改変元は Himeyama 氏 [nambu-simulator](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)。制作者から開発支援のため流用・改変の許可を取得した旨の依頼者申告に基づく。第三者への頒布・Public化は別途確認。固定版、対象ファイル、改変、第三者の利用条件は下記の台帳に分けた。

|対象|由来と範囲|扱い|
|---|---|---|
|[駅設備](stations03.md) の部品生成と配置|[自動改札・券売機・精算機・合成音](wickets03.md)、[発車標](led03.md)、[エスカレーター](escalator03.md) は上記の固定版から許可に基づき移植。筐体・動作・表示を駅側へ適合。配置と共用窓口は自作|開発・個人試遊。第三者への配布・公開は未確認。参考写真・構内図・固定字形データ・録音は含めない|
|engine/stream03.js、architecture.js|[都市処理](stream03.md) の移植・座標変換・中断処理|開発利用。元のゲームUI・進行は対象外|
|engine/region-data.js、shops03.js、trips03.js、excluded03.json|[地理・店舗](region03.md) の加工と実在店の自作図案、試走経路。© OpenStreetMap contributors ODbL 1.0、国土交通省 PLATEAU 川崎2022・横浜2024 CC BY 4.0、国土地理院タイル等を加工|帰属表示を維持。広域道路、駅、施設、線路、試走経路は情報画面から出力可能。結合データ・建物・商標の公開は再点検|
|engine/rail03.js、rail03-data.js、track03.js|[車両台帳](rail03.md)・[線路台帳](track03.md)。車両2種の幾何形状・内装、標識と設備を改変|上流の実画像、フォント、録音は収録しない。外部配布未確認|
|engine/atlas03.js、district03.js、verge03.js、link03.js|地図・地域描画・接続APIと [27品の共通部品](link03.md)。店舗・設備の表現は自作または既存部品から構成|下記の依存元ごとの条件を維持。第三者商標は交換可能|
|試験媒体|ブラウザ画面、地理院年度別空中写真を接合したローカル比較資料、操作動画|すべてGit外。一般公開しない。旧版の資料や参考動画・ストリートビュー画面の転用なし|

# 川崎版素材台帳　0.2.4

[技術別の移植・改変と見送り](fusion24.md) ｜ [看板の原本・商標・公開区分](brands24.md) ｜ [共通部品の範囲](library24.md)

|追加領域|出所・変更|公開範囲|
|---|---|---|
|urban/surface.js、sky.js、grove.js|[Himeyama氏の参照版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app) の surface、blocks、light、props、forest を基に起伏・雲・樹冠・区画を再構成。葉、粒状面、空は自動生成|本人からの制作支援許可を依頼者が確認。非公開開発用。一般公開・第三者配布は未確認|
|urban/blocks.js、people.js、traffic.js、architecture.js、streets.js|[外装](blocks24.md)、[人物](people24.md)、[車両・信号](traffic24.md)に原典・改変を記録|同上。参照先の第三者アセットを複製していない|
|urban/library.js、sample.html|データ構造と設計例は自作。人物・ベンチ・植生・舗装・看板は依存元の条件も継承|部品の source、license と本台帳を両方確認。ブランドは初期状態で無地に差替え可能。外部のロゴファイル採用0件|
|比較資料|[地理院タイルの2019年度空中写真を接合・切り出し](aerial.md)、[宿河原](east-source.md)、試遊画面|空中写真は比較HTMLに限定、Gitとゲーム本体には未収録。写真・動画サイトの原画、個人の画面は含めない|

## 0.2.3 Detail 1から継承した範囲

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
