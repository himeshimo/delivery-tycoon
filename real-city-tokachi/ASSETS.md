# 十勝 0.2.1　収録物と出典

## 0.2.1　航空・鉄道

- [共有版受入記録](vehicle20/studio/source.json)。VEHICLE STUDIO 0.5-R2 の e9c5547a0041eccc16f799101cdac8b9a71304eb から transit/air.js、airline-marks.js、rail.js を直接移植。原本と LF 正規化後の個別ハッシュを記載。乗用車・二輪・バスは 0.4-R3。共有用 737-800 の JAL・ANA はユーザーが今回の試遊・公開を承認。個人専用ロゴを取り込まない。737-700 の AIRDO 参考色・STUDIO 04、キハ261系の新塗装・特別旧塗装を使用。非公式の試験表現であり、各社公認や素材単体の再配布許可を示さない。
- [南武](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880) を照合。制作者許諾済みの app/motion.js Journey、編成配置、駅の表示・点字ブロック生成等の直接移植を継続。src/v20/rail.js が十勝の停車パターン、乗降、視点を接続。src/station16/led.js が試験便を反映。電化設備は追加しない。src/v20/air.js は Studio の区間積分を十勝の曲線・後退・周回に適合。
- [空港施設](https://www.hokkaido-airports.com/ja/obihiro/service/)・[バス](https://www.hokkaido-airports.com/ja/obihiro/access/bus/)・[タクシー](https://www.hokkaido-airports.com/ja/obihiro/access/taxi/) は配置の参照。既存 OSM 平面線形・地理院標高・提供写真を基準とした。航空機経路・標示細部・時刻・誘導灯・支援機材は試験用推定。計画図や写真・動画の直接収録なし。
- experience21/K31.blend、k31.ao は bake.py による自作。画像と動画は十勝版の実行画面。動画は配布先に別置きし、生成手順を Git に保管。

## 0.2.0　公開版の接続
- 接続先は [川崎 0.4-PCX.2-R Public Preview](https://github.com/himeshimo/delivery-tycoon/tree/a9147f09db2f5ab6c17dd1c8f518bfa895e28ddc/kawasaki-web)。既存の公開ページを同一サイトのフレームで起動し、試遊用の RC031 を使用する。川崎版の素材の複製・再加工・十勝への同梱はない。個人用版は公開対象外。

## 速度・川崎接続 更新分

- PCX 125 の上限は [Honda 欧州 25YM Honda PCX125 Press Kit](https://hondanews.eu/eu/en/motorcycles/media/pressreleases/503766/25ym-honda-pcx125-press-kit) の Max Speed 98 km/h をゲーム用に採用。日本仕様の実測値を示すものではない。DURVAN はユーザー指定の 140 km/h。
- 仕様値のみ参照し、写真・資料本文の転載なし。車両原本と南武の出典は従前通り。川崎版はローカルで既存の配布物を読み込む。川崎版の素材、個別の保存先、個人用データは同梱しない。

## 0.2.0　乗り物

- [受入仕様](vehicle20/README.md)、[交換GLBの検査](vehicle20/exchange.json)、[原本と正規化後のハッシュ](vehicle20/studio/source.json)、[道路車・権利の詳細](vehicle20/road/README.md)、[鉄道](vehicle20/rail/README.md)、[航空機](vehicle20/air/README.md) を参照。VEHICLE STUDIO 0.4-R3、dev/vehicle-studio、e0988bda6bf8bb1562100f3c683b12b2db360d38 の共有版。オリジナル形状・塗装・表示・動作生成器を直接内蔵した。
- 制作者許諾済み [南武の車体座標](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/cabin.js) の変換、Journey、Formation.placeを移植。既存の南武の歩行、交通、川崎の事前コンパイルに接続した。十勝側の試験経路は既存の © OpenStreetMap contributors の道路・線路、標高と駅モデルを使用。従来のデータと出典の取り出しは維持。
- 車内表示・灯火はStudioの制御と十勝の状態を連携。音はWeb Audioによる合成。布法線は本モジュールのR3の自作ベイクを再利用。プレビューは開発用の試遊画面のみ。既存の第三者ライセンスと公開前確認を継承。
- 共同開発の承認と商標・塗装の一般公開判断は別。外部公開は統合管理室で権利を再確認する。実写画像、実録音、実プレイ記録、ナンバー・個人図案部品、川崎の都市とフォント、別管理のGLBを追加配布しない。個人用版を読まず共有原本とゲーム用LODのみを登録する。

## 0.1.9-R3　ベイクの原本と利用範囲

| 内容 | 出典・改変・扱い |
|---|---|
| Cyclesの受光面、材質、平滑化と焼き込み | 制作者の直接流用許諾により [南武 af340cc3](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/scripts/bake_room.py) から [cycles_room.py](bake19r3/light/cycles_room.py) へ移植。直接一致を検査した行と除外判定の変更は [照明台帳](bake19r3/light/README.md) に記載。南武の地理形状や照明画像の追加収録なし。 |
| 室内の縁の暗さ、仮テクスチャと初回読込 | 同コミットの [app/bake.js](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/bake.js) の室内減衰式を空港座標に改変。[app/roomlight.js](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/roomlight.js) の処理を5枚のローカル読込へ適用。従来の南武由来の材質・露出・改札処理を継承。 |
| 8材質、部品と空港の投影照明 | 十勝で数式と既存の許諾済み形状から生成。外部撮影画像・音声・素材集の新規収録なし。寸法や反射率は推定。[原本と仕様](bake19r3/README.md) を参照。Blender、Pillow、NumPy、Edge、Playwrightは制作と試験に使用し配布しない。 |
| Git外の成果 | 編集原本は保存履歴や個人パスを除去して開き直し、配布ZIP内のBlender/に保管。比較画像は自作ワールドの実機出力のみ。素材の利用は従来の許諾・出典条件を引き継ぎ、外部への単体素材再配布は別途確認する。試遊HTML・ZIP、比較画面・画像、原本、途中ファイル、外部ゲーム本体、ローカル実行ログはGit外。 |

## 0.1.9-R2　搭乗口3の追加分

| 出典・原本 | 対応と利用範囲 |
|---|---|
| [南武 f55cace](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app) | 制作者許諾に基づく直接移植。[帯広駅の移植台帳](station/WICKETS16.md)から passage.js のレーン軸投影、通過・閉鎖判定、wickets.js の曲線と表示、led.js の描画、sound.js の音声出力を使用。空港の左右・透明引き戸・手動読取・独自の音に対応。第三者の素材や録音の新規収録なし。 |
| [専用メッシュ](src/air18/gateHardware.js)・[周辺造作](src/air18/gateHall.js)・[動作](src/air18/boarding.js)・[効果音](src/air18/boardingAudio.js) | 上記移植分を含む十勝版の編集原本。形状、表示画像、サウンドは実行時に生成。既存のTerminalKitとThree.jsを使用。新規GLBやLFSファイルなし。 |
| ご提供の帯広搭乗口3写真・[新千歳の搭乗映像](https://www.youtube.com/watch?v=XeRietVpXg8&t=455s)・[帯広の過去の写真](https://blog.livedoor.jp/takahappy/archives/23294037.html) | 位置関係、表示、動作と音を参照。過去の機器は復元しない。原写真、動画、音声、ロゴの転写は配布・Gitの対象外。提供写真を含む手元用の比較ページは再配布しない。 |
| [検証画像の照合値](gate3/results.json) | Gitには試遊画面のハッシュと試験結果を収録。配布版の比較は自作試遊画面だけを使用。個人情報、実際の搭乗記録や認証用データは使わない。 |

## 0.1.9-R2　操作と描画

| 原典 | 移植内容と調整 | 利用区分 |
|---|---|---|
| [南武 af340cc3](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880/app) | cabin.js nearest、walker.js pose、avatar.js update の座席選択・姿勢・指数補間を [固定席向けに移植](seats19r2/README.md)。車両座標を家具ごとの座標に置き換え、地面、床、目高、離席を十勝の判定に接続 | 制作者のプロジェクト内流用・改変許諾。外部公開や素材単体での再配布は別途確認 |
| [川崎 0.3.3-R](https://github.com/himeshimo/delivery-tycoon/tree/1cee5c66b3174af4216c23d2bbadcffb3a32e841/real-city-kawasaki/native033r) | opt.mjs、opt.py、opt-test.mjs の [移植と照合](perfengine19r2/README.md)。Three.js r160 に合わせビルド時に挿入。Three.js の MIT 表示を保持 | 同プロジェクトの許諾済み処理。川崎側の配布データ・個人データは同梱しない |
| 十勝の地理・造形 | 空港GLBのSHA-256は fd91c30c5e44e392a4dafd5c7e45ae683bdee856d38915fc6a5c27f6e69f032b。採用版と一致。座る位置や視点高は試遊用のモデル設定 | 既存の出典と条件を維持。編集用Blender原本は旧版の保全先、今回のGLBと再生成用スクリプトは通常Git |
| 十勝の追加制作物 | 操作案内と移動確認、視点、通路復帰、道路候補の索引、南武由来の空・陰影の重複計算削減、検査用の画面と実測 | 新規の外部画像・音声・動画・住宅データなし。画面画像とZIP、検査の生ログはGit外。計測値と画像ハッシュを登録。新規LFSなし |

## 0.1.9-R　空港の専用メッシュと描画処理

| 原本・許諾 | 使ったもの | 収録と公開区分 |
|---|---|---|
| [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880/app) af340cc3、制作者のプロジェクト内流用・改変許諾 | wickets.js 118〜125の輪郭関数と制御点を [Blender生成器](air19r/studio/model.py) に移植。plaza.js 127〜134の階段手すり計算と rooms.js 245〜246の食器・植木を [館内造作](src/air18/design.js) へ直接移植。手すり幅、取付点、段の数、材質は十勝側。既存の描画基盤、床と金物、LED、改札、エスカレーター・搬送は継続使用 | 原作の権利は制作者に帰属。原作の他都市の配置、ゲーム本体、素材集は同梱しない。外部への公開や単独での素材再配布条件は別途照合する |
| [川崎版 0.3.2-U](https://github.com/himeshimo/delivery-tycoon/tree/c681d7667af3247d9d2d0f813c72fe75b2b0f883/real-city-kawasaki) | [実装単位の記録](perfengine19r/README.md)。進行方向予測を移植。頂点色、転送とシェーダー準備の手法を十勝向けに変更 | 変更は十勝側に限定。川崎の配布データは含まない |
| 十勝の編集原本 | [部品表](air19r/studio/説明.md) の8点。ゲート輪郭の流用を除き、新規の断面・曲面・UV・材質。造作、接地陰影、ガラス、粗さ等は十勝側で生成 | スクリプトと自己完結GLBをGit管理。GLBは684,020バイト。LFS追加なし。編集用 .blend は保存ダイアログの個人パスを除いたコピーを試遊ZIPで保全。Blender・Python・Node・ブラウザなど制作ツールのバイナリは収録しない |
| [北海道エアポート1階](https://www.hokkaido-airports.com/ja/obihiro/floormap/)・[2階](https://www.hokkaido-airports.com/ja/obihiro/floormap2f/)・[3階](https://www.hokkaido-airports.com/ja/obihiro/floormap3f/)・[店舗](https://www.hokkaido-airports.com/ja/obihiro/spend/) | 階構成、出発・到着の位置関係、縦動線、待合と売店の用途。提供写真の滑走路側を展望窓と照合。完成予想図は現況として採用しない | 公開資料の参照のみ。元写真・図面・個人パスはGit・ZIPに収録しない |
| [手続きロビー参考](https://travelist.jp/airport_OBO/guide/posts/p1550)・[空港訪問資料](https://airport.zashiki.com/3airport/tokachi-obo.html)・[素材と機能](air18/README.md) | 公開検索資料、旧版の映像確認記録から床の色、直線照明、柱、カウンターと列整理、搭乗橋の内壁・手すりを反映。什器寸法、便名・時刻、番号、座席数、商品は推定・表示例 | 企業・店舗の名称と標識は場所の識別用。公式ロゴ画像、動画フレームの取り込みなし。商標・対外利用は公開前に再確認 |

提供動画8本は [札内橋方面](https://www.youtube.com/watch?v=qi5WLHfxRSI)、[空港線](https://www.youtube.com/watch?v=GOnKXC9WaX4)、[駐車場](https://www.youtube.com/watch?v=YrC9fGKeSE0)、[広尾道1](https://www.youtube.com/watch?v=U5_v0B6GzAg)、[広尾道2](https://www.youtube.com/watch?v=EJjbIdjIpS8)、[空港](https://www.youtube.com/watch?v=0U8kI9RiJ-s)、[館内](https://www.youtube.com/watch?v=WhG3f3OCxCA)、[搭乗](https://www.youtube.com/watch?v=5whBlHX8JP0)。今回は閲覧環境で本編を再生できず、旧版で目視した記録と現行の公開案内・提供写真を使用。8本を再視聴したという扱いにはしない。過去の地理データと第三者ライブラリには以下の従来条件が継続する。

## 0.1.9　原本・変更点・公開範囲

[0.1.8-R](https://github.com/himeshimo/delivery-tycoon/commit/92ba028e1192d225867c8439c39758bfe52d0a5a)を基点とし、南武の従来のホストを維持。下記の直接利用はユーザーから申告された制作者の許諾を前提とする。作業対象は十勝の開発ブランチと個人試遊版。南武全体や第三者制作物を一般向けに再配布できるとは判断していない。公開範囲の変更前に許諾内容と第三者の条件を確認する。

| 原本 | 移植先・変更内容 | 照合先 |
|---|---|---|
| [南武 af340cc3](https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880/app) の lamps.js、shade.js、data/signal-shade.bin | src/junction.js と src/signals19/ に横型2種の灯体・支持具・頂点陰影を取り込み。街灯延長・緑色の仕上げと地名は十勝用。分離道路の信号ノードと既存制御を接続 | [信号の写真対応、原本SHA、生成方法](signals19/README.md)。26,448バイトの陰影は同一の生成物。標準Git、LFS追加なし |
| 同版 shops.js、yards.js、props.js | 店頭庇、引き戸・枠、庭の部品を直接移植。既存の葉・遠景樹冠と同じ実装を照合して、防風林の樹形にも適用。支柱、植木、手すりの位置は地理や敷地ごとに調整 | [店舗](shops19/README.md) ／ [比較地点別資料](shops19/views.json) ／ [住宅](homes19/README.md) |
| [南武 f55cace4](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app) | 既存のホスト、道路帯、動的交通、駅・空港設備を継続。車両の判定分岐を保ち、歩行者の点滅を追加。既存の空港内装材をPC起動時に準備 | engine17、mobility17、station18r の照合スクリプト。新しい版の宿河原の個別建物や店内の写真をそのまま持ち込んでいない |
| [川崎 0.3.2-R](https://github.com/himeshimo/delivery-tycoon/tree/26d6667b4d03c737deb2643b73dcb5286e71ce79/real-city-kawasaki) | native032r/shop-faces.js の slot / owns を直接使用。pavement.js の色、側溝ピッチ、格子間隔は src/edge19.js に適用し、標高に合わせる断面形状は十勝で作成。従来の描画準備と可視範囲管理を維持 | [行と識別子](urban19/source.json) ／ [原本照合](urban19/audit.py)。川崎のデータ・成果物は含まない |
| [北海道開発局 道路設計要領の固定式視線誘導柱](https://www.hkd.mlit.go.jp/ky/kn/dou_ken/ud49g70000001riu-att/splaat0000003vgr.pdf#page=57) | 高さ5 m、矢羽長1.2 m、軸幅0.15 m、最大幅0.35 m、路肩側の離隔1.5 mを参考に立体化。個々の設置地点、支柱の仕上げ、道路幅と路肩の対応は推定 | 出典の標準寸法のみ参照。設計図・写真は非収録 |
| [国土地理院](https://maps.gsi.go.jp/development/ichiran.html)・[OpenStreetMap](https://www.openstreetmap.org/copyright) | 建物外形・標高・水域・道路・信号ノードの供給元、版、単位は[地理台帳](geo17/README.md)を継承。実景照合画面は要求時のみ撮影時期の異なる全国最新写真を読み込み、出典を表示。PLATEAUの[公開データ](https://www.mlit.go.jp/plateau/open-data/)も調査し、形状と属性・LODの分離を継続。今回の建物に新規CityGMLは使っていない | OSM派生地理データはODbL 1.0、クレジットと元データ抽出を維持。公開時には加工済み地理院成果の用途別手続も再点検する |

新規の実景写真、動画・音声、公式ロゴ画像、地理院の写真タイル、店舗の写真や第三者のWebページ、個人用資料、住民情報はGitとZIPの両方から除外。看板の文字と図形は既存の描画部品やコードで作成し、実際の屋号や識別図形を含む。商標の権利は各権利者に帰属する。実物照合用の一時画像は作業用の別領域に置き、試遊者はリンクから原典を参照する。プレイ画面の画像は試遊者向けの別出力とZIPにのみ格納。地名のない場所でも実在の看板がないとは限らない。住宅は既存外形に地域的な特徴を付与したもので、個別住所の設備台帳ではない。

以下は旧版ごとの記録。

## 0.1.8-R　追加・変更分

許諾の根拠は依頼者からの制作者許可の申告。[南武線シミュレーターの原本](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app) を同じ版で直接照合した。既存の第三者ライブラリ、画像、地理情報は従来の条件を継承。今回の追加画材はコードから生成。動画フレーム、音声、画像資料、地理院タイル原本、個人用素材、住宅の新たな詳細情報、川崎本体は登録・配布しない。一般公開、第三者再配布や再許諾の範囲は別途確認が必要。

| 原典 | 実際に取り込んだ部分・十勝での変更 |
|---|---|
| app/escalators.js、scenery.js、blocks.js、stations.js、roomlight.js、walker.js、solid.js | [上下機と歩行](station18r/README.md)に行数、移植先、改変点を記録。移動量と踏段描画を共用。ホーム開口・階段・着地面と吊り案内は十勝の造形。station18r/verify.py で照合 |
| app/rooms.js、azalea.js など | [空港内装と使用箇所](air18/README.md)に原典のハッシュと現地比較を記録。材質生成関数を直接使用し寸法・配色を変更。搭乗橋の傾斜、機体ドア、乗降口到達の判定は十勝の専用処理。air18/check.cjs で照合 |
| app/surface.js、ground.js、roadsigns.js | [草地・法面](land18r/README.md)に前者の式を移植。既存の南武の道路帯生成を保ち、[分割と交差点の調整](land18/舗装.md)を追加。既存の案内描画関数 word、line、polygon、head を継続使用。標識図柄と取付具は原典や映像からの画像コピーを含まない |
| 国土地理院・OpenStreetMap | 国土地理院の標高タイル DEM1A を加工。道路軸は © OpenStreetMap contributors、ODbL 1.0。原本の標高画像56枚の識別・再照合方法は[計測資料](land18r/README.md)参照。補正断面は造形上の推定を含む。地理データの原ファイルは不変 |
| 駅・空港・橋の資料 | 施設公式図、車載・搭乗映像、提供写真、道路資料は上記各資料で参照のみと収録を区別。実景写真・営業時刻・看板表示の完全な複製ではない。試遊画面の比較画像はローカル配布用。実景照合の外部表示は利用者が選択したときだけ |

## 0.1.8　直接流用と新規制作

| 収録範囲 | 原典と扱い |
|---|---|
| 基本エンジン、移動・衝突、鉄道、水面、設備 | [Himeyama/nambu-simulator 原本](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app) から許諾範囲で直接取り込んだ既存モジュールを継続。[原本と差分](engine17/README.md)。起動、街区、移動の接続処理を更新した |
| 空港案内板 | [駅案内の移植記録](station/LED16.md)にある picture から glowing までの実コードを [空港](src/air18/main.js) に直接収録。air18/check.cjs が一致を検査。文字・データは空港用に自作。南武線の地理や時刻を移していない |
| 川崎 0.3.2-R | [26d6667b4d03c737deb2643b73dcb5286e71ce79](https://github.com/himeshimo/delivery-tycoon/tree/26d6667b4d03c737deb2643b73dcb5286e71ce79/real-city-kawasaki/native032r) の render-prep.mjs からコンパイル時の重複整理・非同期待ちを [programs18.js](src/engine17/programs18.js) に直接移植。モジュール形式と Three r160 の判定を適合。performance.py の遠景2件上限を [city.js](src/engine17/city.js) で十勝の街区管理に適用。後者は処理方針の適用。ライブラリの追加同梱なし |
| 川崎接続 | [接続画面](connect18/arrival.html) とローカル起動補助は十勝用。川崎側の本体・第三者素材・確認写真は一切収録しない。[接続条件](connect18/README.md) |
| 道路・河川・高さ | 元の OSM、国土地理院の標高と既存の土地利用を継承。差分29件は [抽出条件と元データ](routes18/README.md) を含め ODbL 1.0。元のOSM書き出しボタンは従来収録分。追加分は配布物内 src/routes18/data.js に収録。[堤防・清柳の構造図と撮影期](land18/README.md)、[3掘割の根拠](cuts18/README.md) |
| 新作モデル | 十勝の道路構造、橋、空港内装、駐車場・案内表示は資料照合と既存モデルを基に編集可能なコードで制作。空港は[公式案内と推定の区別](air18/README.md)を参照。第三者の写真・ロゴ画像の新規収録なし。便名等は表示例 |
| 照合画面 | 撮影した試遊画面は配布物のみ。実景照合は利用者の操作で[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)の全国最新写真をリアルタイム表示。出典とリンクを表示し、画像を同梱しない。[地理院タイルの利用方法](https://maps.gsi.go.jp/help/use.html)・[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。試遊本体からの自動読込なし |

## 映像資料　参照のみ

各動画の序盤から終盤に分散して場面を標本確認。実時間で全フレームを連続視聴した記録ではない。映像・音声・画像・字幕は取り込みも配布もしない。撮影日時が確定できない映像から営業状況や新設を判断しない。

| 参照先 | 確認した特徴と使い方 |
|---|---|
| [一般道から空港へ](https://www.youtube.com/watch?v=qi5WLHfxRSI) | 弥生通方面からの道路、盛土と樹列、跨道部の注意色 |
| [札内清柳大橋](https://www.youtube.com/watch?v=GOnKXC9WaX4) | 緑色の主塔、中央部の斜材、欄干、照明、方向別の青い案内 |
| [駐車場周辺](https://www.youtube.com/watch?v=YrC9fGKeSE0) | 駐車場の橙色のポール、屋根付き通路、植栽 |
| [広尾道・積雪](https://www.youtube.com/watch?v=U5_v0B6GzAg) | 畑と路肩の位置、跨道部、柵の連続。季節表現の根拠と道路形状を分けた |
| [広尾道・無積雪](https://www.youtube.com/watch?v=EJjbIdjIpS8) | 中央柵、路面線、視線誘導、防雪柵を冬の映像と照合 |
| [館内・駐機場](https://www.youtube.com/watch?v=0U8kI9RiJ-s) | ロビーのガラス、濃紺・白・青の案内画面、駐機場の見え方 |
| [空港内部](https://www.youtube.com/watch?v=WhG3f3OCxCA) | 茶色の円柱、線形照明、上下階の床色、バス・タクシー乗り場 |
| [搭乗時の眺め](https://www.youtube.com/watch?v=5whBlHX8JP0) | 搭乗橋と屋根の位置関係、駐機場の車両と見通し |

許諾済みの制作者の資産と第三者分を区別し、従来のライセンス・出典表記を維持。個人素材・住宅別追加情報・私有の川崎環境・生のPBF・航空写真・測量図・動画の複製をGitとZIPに含めない。Public化の際は原作者の公開許諾範囲と既存の第三者クレジットを統合管理室で再確認する。

## 0.1.7-R　追加・改変の区分

| 対象 | 出典、加工と収録範囲 |
|---|---|
| 描画・形状生成 | 川崎0.3.2 [c1277859f93bf1f19a2891fe637186081f99b604](https://github.com/himeshimo/delivery-tycoon/tree/c1277859f93bf1f19a2891fe637186081f99b604/real-city-kawasaki) から共通開発の許可範囲で移植。[原本・差分一覧](stability17r/README.md)と[形状検査](geometry17r/README.md)。Three.js の同梱ライセンスを維持。川崎の画像、地図、第三者モデルは追加収録なし |
| 地形・道路 | 国土地理院の標高タイルと既存の OpenStreetMap データを加工。[格子、航空写真の時期、道路資料、取得条件](relief17r/README.md)。計算済みの差分と生成手順を収録。写真・道路台帳PDF・作業用の生格子はGit・配布ZIP外。既存の国土地理院・OSM の表示と ODbL 条件を継承 |
| 地図・ラベル | 2021年経済センサス町丁・大字境界を既存の判定処理と共用。[住所の出典](address17/README.md)。道路と地物描画は同梱 OSM 等のデータを使用。主要地区は既存地点、地名は統計境界に基づく。航空写真・動画の直接収録はない |
| 比較 | 両版のローカル描画から生成。試遊・比較用成果物をGit外に置き、構図、生成処理、検証値とハッシュを保全。外部素材の公開・再許諾の可否は従来の台帳と統合管理室の確認を継承 |

## 0.1.7 直接移植と追加資料

| 収録・使用先 | 出典・利用範囲 |
|---|---|
| [ホスト・都市・道路・描画](engine17/README.md) | Himeyama/nambu-simulator f55cace443171e3b6fa390d719c99397c9f08187 の app/main.js、city.js、ground.js 等。作者から取得済みの直接移植・改変許可に基づく。原文一致の検査範囲と十勝用の接続を区別 |
| [鉄道・河川](railwater17/README.md) | 同版の Rails、分岐と面の生成、Water。作者の生成した track.jpg、track-normal.jpg を収録。既存のバラスト・コンクリートを再使用。Nambuの第三者写真は追加しない |
| [移動・街路](mobility17/README.md) | 同版の Solid、Walker、Cars、People、Rows、SignalLamps 等。作者の車両接地影 contact.jpg を収録。既存の車両原形の条件と加工範囲はリンク先 |
| [住所区域と検索](address17/README.md) | 川崎 0.3.1 の Places を直接使用。総務省・経済産業省「令和3年経済センサス‐活動調査 町丁・大字境界データ」（e-Stat）北海道の一部を加工。地域名と境界のみ。未加工のZIPは同梱しない |
| [十勝の基準データ](geo17/README.md) | 0.1.6-open の OpenStreetMap、国土地理院、施設・土地利用等の十層を検証。PLATEAUの仕様を参照、モデルの新規収録なし |
| [Three.js r160](src/vendor/LICENSE-three.txt) | MIT。元のファイルを保持。組立時に WebGL の多重サンプル解決で対象の resolveStencilBuffer が false のときだけステンシルの転送を除外。著作権・許諾表示をHTMLとZIPに維持 |

旧版の台帳は以下に保全。直接移植許諾を他の第三者の素材へ拡張しない。南武の作者提供部分に新たな汎用ライセンスを付与しない。配布範囲を変更する際は作者との許諾内容、元データと各ライブラリの表示・再配布条件を再確認する。比較画像はローカルの試遊画面から生成。

## 0.1.6 帯広駅・改札開放版

- [南武線版の原本](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app)から[ホーム生成](src/station16/platform.js)へ制作者の許可範囲内で直接移植。`stations.js` の `strip` と `blocks.js` の `ramp`、`speck`、`yellow`、`dot`、`bar`、`near` を収録。突起の配置式を転用し、色、駅の輪郭、共有テクスチャへの出力は十勝向けに改変。
- Git内の原本SHA-256 は `stations.js` が `a60e602f57d0da48b03e491ff7e6af812c6ba6010def16341fe7b36741cdbe8a`、`blocks.js` が `7e12eb8039b8c55abe0b5c6f6c584720865ffda22207b84c90b774845cef515f`。原本のソース断片を照合。既存の移植LED字形・点灯処理、改札制御・音は維持。中央時計の取付、片側一段表示、床・天井・窓口は十勝側で実装。
- [帯広駅の参考動画](https://www.youtube.com/watch?v=VIbFIbCSXIQ)は構造・色・配置の目視照合専用。[使用した場面](駅構内16.md)。動画の画像、音声、広告は保存・収録していない。比較画像は試遊版のレンダリング。新しい第三者の画像・音素材は追加していない。公開範囲の拡大は行わない。

## 0.1.6 案内表示修正版

| 対象 | 区分と原本 |
|---|---|
| 青看板・橋名板 | 南武 `app/roadsigns.js` から文字・配色と作図処理7行を `bridgeInk16` に直接移植。原本の版、行番号、SHA-256は[橋梁台帳](bridges/README.md)。十勝の行先、支柱、板割、橋名図記号は独自制作 |
| 発車標と改札 | [発車標](station/LED16.md)と[改札機](station/WICKETS16.md)で直接移植した処理を継続使用。帯広用の3段表示、中央時計、番線案内、照明・床、案内所の形状は十勝側で制作 |
| 資料 | [参照記録](案内表示16.md)記載のユーザー提供2画像・走行映像・駅映像は位置と色の目視照合専用。画像、動画、音声、広告、スクリーンショットをGit、HTML、ZIPに直接収録していない。比較画像は試遊版の自前の描画結果で配布用に別保管 |

移植は制作者から許可された範囲に限定。第三者の資料や素材を含め公開条件を一括で拡張しない。

## 南武の流用を判定する基準

[開発指示](AGENTS.md)に従い、原本を取り込んだ部分を「直接移植」、取り込んで変更した部分を「直接移植後に改変」と記録する。どちらも許諾範囲内で流用割合に上限はない。「参照のみ」「独自制作」は区別し、流用に含めない。地理データも同じ基準を適用する。元データの出典と適用地域を記録し、十勝の現況との整合を確認する。

### 0.1.6 駅設備版で照合した例

[南武線シミュレーター原本](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)と[十勝版の実装](https://github.com/himeshimo/delivery-tycoon/tree/463b07c10a19797f62fca3b4076e00fc5d00a0b7/real-city-tokachi)の Git 格納内容を照合した。行番号はこの2版のもの。抜粋範囲の一致はファイル全体の一致を意味しない。

| 対象 | 原本 → 十勝版 | 判定と範囲 |
|---|---|---|
| 改札機 | `app/wickets.js` 156–225行 → `src/station16/wickets.js` 173–242行 | 通路割付・形状生成の該当部分は直接移植。別箇所で読取部と液晶を変更 |
| 扉と通過判定 | `app/passage.js` 13–79行 → `src/station16/passage.js` 15–81行 | 通路抽出、扉の回転、進行方向判定の該当部分は直接移植。読取点や表示連動は改変 |
| 発車表示 | `app/led.js` 36–49行、`app/stations.js` 24–35行 → `src/station16/led.js` 35–48行、108–119行 | 字形変換とテクスチャ生成の該当部分は直接移植。改札上のビジョンの画面構成と表示例は十勝用に制作 |
| 効果音 | `app/sound.js` 120–132行、318–329行 → `src/station16/audio.js` 42–54行、67–78行 | 機械音と拒否音の該当部分は直接移植。字下げを除き一致。読取音は原版の生成方式をWeb Audio向けに書き直した。音源ファイルの直接移植には含めない |
| 砕石・コンクリート | `app/textures/` → `src/materials15/` | 色・法線のJPEG計4点は直接移植。各ファイルの全バイトが一致 |
| 駅の配置と操作 | `src/station16/hall.js` | 既存の帯広駅に合わせた座標、体験用の移動・操作は十勝側で制作。南武沿線の地理データの移植は今回なし |

## 駅設備版で追加したもの

[筐体と制御](station/WICKETS16.md)、[発車標とビジョン](station/LED16.md)、[通過判定と合成音](station/設備16.md)に原典、使用部分、加工、確認範囲を記録。Himeyama/nambu-simulator の `f55cace443171e3b6fa390d719c99397c9f08187` を制作者からの許可に基づき流用。原版の発車標は字形の由来として Himeyama/nambu を明記。一般公開、別プロジェクトへの再許諾については別途確認する。

南武線固有の行先・運用、鉄道事業者の案内画像、実在の乗車券、第三者の録音やフォントファイルの新規収録はない。発車時刻と駅設備の一部は推定。比較画像は試遊版から出力。公開範囲の変更なし。

## 追加・変更した描画基盤と景観

| 対象 | 編集先と使用範囲 | 由来・利用条件 |
|---|---|---|
| 描画と起動 | [エンジン台帳](engine16/README.md) の main、loading、light、post。範囲と原典のハッシュを記載 | [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)。申告済みの制作者許諾に基づき、プロジェクト内で流用・改変 |
| 建物・自然・街路設備 | [一階外装と室内](front16/README.md)、[樹木と草株](nature16/README.md)、[電柱・標示](street16/README.md) | 同許諾。形状、テクスチャ生成とシェーダーを適用。川崎の道路・店舗・樹木座標は移していない |
| Three.js補助ライブラリ | [展開済みの部品](src/vendor/addons160.js)。[Pass](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/postprocessing/Pass.js)、[CSM一式](https://github.com/mrdoob/three.js/tree/r160/examples/jsm/csm)からHelperを除外。名前空間と軽量分岐を調整 | three@0.160.0、[MIT](src/vendor/LICENSE-three.txt)。単体HTMLにライセンス全文を内包 |
| 比較画面 | 0.1.5と0.1.6で自作シーンを同じ位置から撮影。地図の帰属を保持 | 版別の配布物に同梱。実写資料・動画・ストリートビューを直接収録していない |

原典は下記の従来版の条件を引き継ぐ。許諾を第三者への再許諾や一般公開の承認と解釈しない。新規の外部画像・音声・地理ファイルの追加はない。改変したJSを編集原本とし、テクスチャは実行時に生成する。

## 十勝 0.1.5　収録物と出典

- 依頼者が取得した制作者許諾に基づき、[南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) の指定版を利用した。原作者のモデル・表現のプロジェクト内流用と改変が対象。第三者の画像、動画、ライブラリ、企業ロゴは別管理。素材単体の再配布や将来のPublic化に際しては、許諾文書と収録範囲の最終確認が必要。
- `app/textures/` の下記4点を原本とバイト照合し `src/materials15/` に直接収録。`scripts/bake_textures.py` で手続き生成する2.5 m四方の材質。`app/surface.js` の反復を目立ちにくくする描画を参考に、十勝では近景の砕石・コンクリートを2方向の実寸座標で合成し、色・法線に別の強度を適用。軽量表示は詳細層を省く。ファイルに含まれるデータはビルド時にHTMLへ埋め込む。

| 元ファイル | バイト数 | SHA-256 |
|---|---:|---|
| ballast-normal.jpg | 732305 | `086fe1d0fc48933147f4a16e61cdfd7c71a586b6372e3a7c28a248e76cded50f` |
| ballast.jpg | 357070 | `be6d637504e82079a34534cc15925fd649ba66cfb362a7bb5e700e5261f0ed81` |
| concrete-normal.jpg | 500365 | `2623e94e5dd4c3623c662b685438a3b836f198d265f1e58e34bb1f758e0b26a7` |
| concrete.jpg | 148710 | `fd8fc3e79d88e49000b8924ec5d00777da6343722fe570ed5589c09e2ff5897c` |

- `app/roadsigns.js` の板と背面留具・支柱を現地の道路断面に合わせて改変。歩行者と円形標識は独自作図。`app/lamps.js` 移植済み灯器の背面・配線・レンズに追加造形。標識・灯色・陳列・街路樹・車両は景観用推定。`app/houses.js`、`app/smalls.js` と駅の `app/wickets.js`、`app/escalators.js`、`app/concourse.js` の適用範囲は [地区別記録](sites/README.md) と [駅構内記録](station/INTERIOR15.md) に記載。
- [航空写真と6本の動画](航空写真・映像15.md)、[両橋の資料](bridges/README.md) は参照用。国土地理院の全国最新写真と撮影時期データを参照し、既存道路・建物・標高に合わせてモデルを調整。閲覧用タイルやグリッド作業画像、資料の原画、動画、スクリーンショットは収録しない。比較画像は試遊版の実描画。地理データの出典・条件は下記の既存台帳を継承。
- [共用候補6分類](共用候補15.md) は検討資料。外部提供や権利移転は行っていない。

# 十勝 0.1.4　収録物と出典

## 映像は参照のみ

[帯広市の街歩き](https://www.youtube.com/watch?v=BdG2x2QWP-E&t=263s) の4分23秒付近で入口横の階別案内、袖看板、置き看板、自販機を観察。[帯広の車載映像](https://www.youtube.com/watch?v=NgEK3g0YW7M) では道路に張り出す標識、Y形街灯、電線、飲食店の看板照明、短冊、駐車案内を観察した。いずれも抜粋視聴。映像の場所や撮影時点のテナントをそのまま移設せず、既存の地理入力と店舗台帳を維持した。動画・音声・スクリーンショットの素材収録はない。原資料はリンク先で参照する。

## 南武線からの移植と改変

[Himeyama/nambu-simulator](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) の制作者許諾により、本プロジェクト内の試作に使用。川崎版の扱いに合わせ、第三者写真や公式画像は含めず、一般公開・再許諾時にあらためて対象範囲を確認する。

| 出典・範囲 | 十勝での使用先 |
|---|---|
| app/facades.js の壁面14種、色・奥行き・窓マスク、視差探索 | [建物](buildings14.md) の通り、src/facades14.js で客室と路面店を加えた16種を描画時に生成。画像ファイルを別途取り込まない。 |
| app/shops.js の店舗帯と自立看板 | [店舗](shops/RETAIL14.md) の通り、src/retail14.js などで現地の店舗情報に対応。確認済みの名称を識別に用い、表示は独自の簡易意匠。 |
| app/roadsigns.js、plates.js、lamps.js の標識・灯器 | [道路設備](traffic/README.md) の通り、src/traffic14.js と junction.js に組み込み、十勝の道路方向に適合。南武線沿線の地物は移植しない。 |
| 十勝の追加実装 | 既存の建物外形と一部推定の階数を使った反射の近似、街路バナー、看板の分割・向き・材質。元の地図の出典と利用条件を継続する。 |

0.1.3配布ZIP の SHA-256 は `78fe817fcc5a58fa34e109341b3efd4a5b8ebe00bbc8b72f2e57d879dba9f1c2`。0.1.4の自作コードと変換前の入力は通常Git、再生成可能なHTML・ZIP、比較用画像はローカルの版別フォルダ。車両の材質、地図と第三者ライブラリは以下の旧版記録を継承。

---

# 十勝 0.1.3　収録物と出典

## 提供資料

REAL-CITY-TOKACHI-0.1.2-Reference-Images.zip は提供元で保管。01は完成イメージ、02は過去の南口、03は北口、04は滑走路側。配置・形状の参考に限定し、画像データを配布物・Gitに収録していない。現況確認と推定は [帯広駅](station/駅前.md) と [空港](airport/空港.md) に記載。地理入力と既存の権利表示は0.1.2を継承する。

## 南武線シミュレーター

[Himeyama/nambu-simulator f55cace443171e3b6fa390d719c99397c9f08187](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) のモデリング・実装を、依頼者が制作者から取得した直接流用許可に基づいて本試作内で利用。プロジェクト外への再許諾、Public 化は別途確認する。

| 出典 | 組込先・変更 |
|---|---|
| app/lamps.js | src/junction.js に灯器、庇、環、歩行者表示とLED粒の描画を移植。北海道の縦型向けに組み替え、近傍区画で形状を共有。OSM信号点と道路方位から配置・灯色を推定。信号制御は行わない。 |
| app/roadsigns.js、app/smalls.js | 同ファイルに標識支持具と住宅室外機の寸法・造形を移植。国道番号の図案と雪対策の架台は独自。標準図のトレースデータ、外部写真は不使用。 |
| app/fleet.js、app/data/cars.bin、app/textures/cars*.jpg | src/fleet.js に復元・材質処理と距離による描き分けを移植。圧縮形状と材質3枚を src/fleet に保存し、ビルド時にHTMLへ埋め込む。自動車は静止配置。川崎の交通、電化設備、E233系、駅固有モデルは収録しない。 |

### 車両の原典

[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) の Mint 配布モデル8点。南武線の scripts/slim_cars.py と scripts/pack_cars.py による減面・材質統合・ナンバー描画・タクシーから一般セダンへの派生を含む9形式3段階のデータを保持。形状に付いた番号は作成した図案。通常の停車配置に箱型トラックは使わない。

[japanese-kei-car](https://mint.gg/free-3d-models/japanese-kei-car)、[japanese-kei-truck](https://mint.gg/free-3d-models/japanese-kei-truck)、[hybrid-hatchback-car](https://mint.gg/free-3d-models/hybrid-hatchback-car)、[compact-cargo-van](https://mint.gg/free-3d-models/compact-cargo-van)、[minivan](https://mint.gg/free-3d-models/minivan)、[compact-suv](https://mint.gg/free-3d-models/compact-suv)、[white-taxi-sedan](https://mint.gg/free-3d-models/white-taxi-sedan)、[white-box-truck](https://mint.gg/free-3d-models/white-box-truck)

[検証記録](検証0.1.3.md) と MANIFEST.sha256 に照合手順・識別値を記載。各入力は通常Git管理。ローカルで保管する成果は生成済みHTML、配布ZIP、比較画像、外部参考原典。

---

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
