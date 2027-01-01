# REAL CITY 0.2.3　流用・改変箇所と第三者資料

依頼者から、Himeyama氏より南武線シミュレーターのコード・モデル等を本開発に流用・改変する許可を取得済みと申告された範囲で採用しました。今回の納品は個人試遊と開発の継続を想定しています。許諾文面の原本は見ていません。第三者への再許諾、公開配布、商用利用まで認められたとは判断していません。従来版の「研究のみ」という記載はその版の履歴です。

## [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator)からの採用内容

| 調査対象 | 採用・改変箇所 | 移植を見送った部分 |
|---|---|---|
| [app/noborito.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/noborito.js) | plaza-garden.js の shelter、tree、植栽内のベンチ。上屋を一定スパンで分割し、梁と柱を別に置く処理、株立ち若木の角度と葉の散布を改変しました。柱の位置は店先を避けて調整し、葉は両面描画にまとめました。 | 原作の固定標高とロータリー輪郭は継承していません。駅の外殻には既存のPLATEAU形状と階段を継続使用します。 |
| [app/noborito-inside.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/noborito-inside.js) | passage.js と stations.js で対面店舗の間隔・棟の向き、階段とエスカレーターの配置、通路開口の考え方を利用。既存の桁や柱と地上通路の間を通れるよう寸法を調整しました。 | 改札内の作り込み、経路探索および原作の室内用ライティング一式は移植対象外です。 |
| [app/plaza.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/plaza.js) | plaza-road.js の along の補間を平面の角度出力と長さゼロの区間に対応。plaza-garden.js の inside、gap、lerp は同ファイルから改変。 | 主たる対象駅は川崎です。建物の位置、駅の設備、ロゴや画像の読込み処理は使用していません。 |
| [app/shops.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/shops.js) | plaza-shops.js に picture と cellUV の図案の集約・切出し手法を移植。外装、窓、看板の区画とUVを3棟用に再設計し、インスタンス描画と発光区分に合わせました。 | 南武線シミュレーターのディスク上のロゴ、画像素材、外部フォント、3Dモデルファイルは同梱していません。 |
| [scripts/build_shops.py](https://github.com/Himeyama/nambu-simulator/blob/main/scripts/build_shops.py) | passage.js に FIXED の2店舗の位置と基準緯度経度の変換を利用。REAL CITYの東・北のメートル座標に変換しました。 | 南武線沿線の全店を取り込む処理は実行していません。既存店舗を継続使用します。 |

### 読み取ったGitHubファイルの識別子

APIが返したファイル単位のGit blob SHAです。異なるファイルの識別子を一つのリポジトリのコミット番号として扱わないでください。

- `app/plaza.js`　`86f498ae93ac2acd658ea17e761b5e785e7090fc`
- `app/noborito.js`　`eb7d25a57f54a8b47ab95a0f408b58903f9b99d0`
- `app/noborito-inside.js`　`e3d523b5cb8001f0b6cd6f1b619d0a050b92ff9d`
- `app/shops.js`　`f33cc0fd826320ccc3aa9b90a35a90f963c3f214`
- `scripts/build_shops.py`　`bc510948199121a6bbc9672502dd06ef5279b36d`

## 素材の扱い

- [川崎市の供用概要](https://www.city.kawasaki.jp/templates/prs/500/0000188195.html)と[全体図1ページ](https://www.city.kawasaki.jp/templates/prs/cmsfiles/contents/0000188/188195/noborito_houdou.pdf)を参照しました。[市の著作権に関する案内](https://www.city.kawasaki.jp/main/site_policy/0000000027.html)に留意し、資料の原画像や地図の切り抜きは納品に含めていません。乗降場所、設備の相対配置と形状を読み、OSM上の駅・道路との整合を取ってポリゴン・白線・植栽を独自に構成しています。
- 登戸駅前の添付写真と以前の駅看板写真6枚は外観確認用。元画像、通行人や映像の転載はありません。画面内の店舗名・マークは外観の識別を目的に作図した非公式の近似です。商標の使用許諾や現在の営業を示すものではありません。看板の位置と個別の参照先は[商業ビル](plaza-shops.md)、[高架下](passage23.md)、[看板](station-signs.md)に記録しました。
- 旧版から継承した [OpenStreetMap](https://www.openstreetmap.org/copyright) の派生データは ODbL 1.0、川崎市3D都市モデルは CC BY 4.0。国土地理院の地理院タイルを加工。各データの取得元、加工履歴とライブラリの明細は[既存ライセンス一覧](licenses.md)へ。Three.js r160のMITライセンス全文は同梱しています。
- 今回のUI、ジオラマの比較ページ、車両の形、地図上での自動歩行と座標の統合は本プロジェクト側で制作しました。統合前後の[実ブラウザ比較](comparison.html)で確認できます。


## REAL CITY 0.2.3 Layout Fix　登戸駅

旧版の移植元 FIXED と STALLS を座標監査に使用。旧モデルの対面二店を再構成し、日高屋、段差、駅名板位置、柱、歩行動線は実景資料から独自に修正した。新規に移植した外部コード・モデルはない。写真や動画の転載はない。[座標・確認資料](layout.md)

## REAL CITY 0.2.3 Layout 2　登戸駅・手描き図反映版

既存の座標変換・駅外周を継承。手描き図と追加説明に基づき[入口と動線](entry.md)を独自に修正。新たな外部アセット・コードの移植はありません。手描き原画、動画や写真は同梱せず、比較画像と模式図を生成しました。

## REAL CITY 0.2.3 Layout 3　登戸駅・出口の左右修正

[視点と配置](side.md)に写真の役割、実測と推定を記載。南武線シミュレーター由来の基準点・局所軸を維持し、構内の向きは確認図に合わせて独自変更。追加の外部コード・原写真・画面キャプチャは収録していない。
