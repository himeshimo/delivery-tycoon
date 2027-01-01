# 十勝バス1601号車　R3乗客室の参照記録

初期塗装と車型の対象は2016年導入の日野ブルーリボン QPG-KV290Q1、十勝バス1601号車。比較時点は2017年3月。車両ごとの席配置図や実測寸法が公開資料で裏付けられた範囲と、メーカー・他社の写真から補った設備を区別した。

## 1601号車と十勝バスの乗降方式

| 出典ID | 資料と時期 | 車両モデルへの適用 |
|---|---|---|
| Q1-1601 | 2017年3月26日、広尾から帯広行に乗車。対象車の外観・車内を撮影した記事。型式、長尺ノンステップ、郊外路線向けのハイバック・着席重視、復刻塗色を確認。[1601号車乗車記](https://hiroshi-project.jp/2017/06/tokachi-bus-90th-reprint-painted-car.html) | 背の高い客席と復刻色の根拠。本文・掲載写真からは正確な全席割付と細部寸法を確定できない。 |
| Q1-2016 | 2016年9月の記録で1601を復刻塗装車と識別。新型3台に郊外配置・ハイバックを記載。[導入時の記録](https://1831500.blog.fc2.com/blog-date-201609.html) | 車種と設備傾向の補強。配置数量は上記の乗車記と同様に未確定。 |
| OP | 乗り口の整理券、降車ボタン、運賃表示、運転席脇での支払いを事業者が説明。前扉のみの例も別途掲載。[十勝バスの乗り方](https://www.tokachibus.jp/rosenbus/norikata/) | 前・中扉の対象車で中乗り・前降りを実演。機器の銘柄や形状寸法は試作。 |
| CITY | 帯広市の2024年7月30日更新資料は、中扉乗車→整理券→着席、降車ボタン→前方運賃表→支払い→前扉降車の順を案内。[帯広市・バスの乗り方](https://www.city.obihiro.hokkaido.jp/kurashi/koutsu/bus/1002842.html) | 地域の乗車手順の公的根拠。車両固有の床図や寸法を規定する資料ではない。 |

同じ十勝バスの同型Q1でも、1705号車は客貨混載化により中扉以後の座席を撤去し、掲載記事では37席から19席への変更とされる。17系統の別車両から1601の定員・奥行きを決められない具体例である。[1705号車の客貨混載化と乗車記](https://hiroshi-project.jp/2024/06/tokachi-bus-17rikubetsu-line-1705.html/2)

## 提供ZIPの10点

受領ファイルは `VEHICLE-STUDIO-0.4-R3-BUS-References.zip`、SHA-256 `3f9e3dae0c28ce1221ad7bba8e452de5cbc3cba73a13fc0c8bbb5491a15f7764`。表のハッシュはZIP内の個別画像の値。HINO・ERGAの一部は検索プレビューからの部分表示で、被写体がフレーム外へ続く。撮影日・掲載日を確定できたときだけ記載した。

| ID・ファイル | SHA-256 | 見える特徴・出典 | 採用範囲と未確認点 |
|---|---|---|---|
| H1　`HINO/01-cabin-rear.jpg` | `6e99a1e18b1cc14bd1fdf8db2874175bbdc513416d3586375e70aadb418187d8` | 通路が中扉付近で広がり、前向き座席の間に床の固定金具が見える。後方は段鼻と明るい仕切りが区切る。 [掲載資料](https://www.hino.co.jp/blueribbon_rainbow/comfortable/index.html) | 車いす区画・段鼻・仕切りの比較に使用。1601の広さ・座数は推定。 |
| H2　`HINO/02-interior-materials.jpg` | `4eed5a666206153f0e022b11bd7f36c5d5f59316238b66651ea47348c4ea1a94` | 青い布地、明るい腰板・天井、橙の握棒、暗い床の明度差。 [掲載資料](https://www.hino.co.jp/blueribbon_rainbow/universal-design/index.html) | 表皮そのものは独自に生成。メーカーの表皮色には合成例がある。 |
| H3　`HINO/03-floor-plan-KV290N4.jpg` | `52dc2407b69a9f0d47d844ba2176bdaf8c24bac6d151d5a451de6deec0d18db6` | N4平面抜粋に低床エリア通路幅1,140 mmの表記。 [掲載資料](https://www.hino.co.jp/blueribbon_rainbow/comfortable/index.html) | KV290N4の参考値。対象QPG-KV290Q1の通路幅として扱わない。 |
| H4　`HINO/04-rear-floor-height.jpg` | `55e6e84fa8b5bb4e83a24416924ed69a09255d77cfda1718ad2fdfcf1565bd9d` | 側面断面の1,922 mmは後方段上部の室内高。後輪と低床・後床の位置関係が見える。 [掲載資料](https://www.hino.co.jp/blueribbon_rainbow/comfortable/index.html) | 床から天井の値。階段の高さ・1601の床下寸法をこの数値から決定しない。 |
| H5　`HINO/05-seat-detail.jpg` | `59994ccd73be1e2addc73851996fab236f1d2a8cc45756e1921ecfe2219f49c3` | 布の座面と背に対し黒い握り、肘掛、灰色の成形背面、金属の取付脚が別部材。 [掲載資料](https://www.hino.co.jp/blueribbon_rainbow/comfortable/index.html) | 成形構造のみを参考。1601の全座席に同じ型を装着した証拠にはしない。 |
| E6　`ERGA/06-LV290-cabin.jpg` | `4fe0f70bb8d3bb2dd3ec42bc20bddf218166ff5b86dc7938d12220eb8380dc6b` | 2015年東京モーターショー展示いすゞLV290。左右非対称の低床配置、格納席、床金具、右側単席、奥の段床。 [掲載資料](https://commons.wikimedia.org/wiki/File:Isuzu_Motors_ERGA_Non_Step_LV290_Cabin.jpg) | 撮影2015-11-05、Comyu。展示車と十勝バスは異なる仕様。 |
| E7　`ERGA/07-LV290N1-rear-steps.jpg` | `657deb3a00c48b1600c7b4ed89aea6437e29c4dec071c7dfd3ece4de92a3c6ea` | 関東鉄道QKG-LV290N1。中扉より後方の段鼻は途中で折れ、座台・上段床につながる。橙の握棒が段を避ける。 [掲載資料](https://www.tetsuyukan.com/bussound/kantou/kantetsu/QKG-LV290N1.html) | 公開ページの撮影許可は撮影者のもの。段数、色柄、座席配置を1601固有値にしない。 |
| E8　`ERGA/08-front-farebox-Seibu.jpg` | `a137b1ef50c86985df7d54fa1858321a11672217d1ecf86cbf160c77e83af33e` | 西武車の運転席参照。右ハンドルの左に白い運賃箱、上面操作器、背後の仕切り棒。 [掲載資料](https://kanaeworks.blogspot.com/2020/03/SeibuBus.A6-903.html) | 提供説明では西武バスA6-903。掲載元ページの取得は未確認。機器メーカー、寸法、1601の機種は未同定。 |
| T9　`TOKACHI/09-Tokachi-side.webp` | `38484cadfddf0766b72a89d55275f3c67f43c23b9d36147c33d0f448ae31d920` | 黄の一般色、黒い窓帯・扉、屋上機器、車体表記。R版の一般色斜め前画像とSHAが一致。 ユーザー提供。 | プレート末尾1309。1601の復刻塗色・客室図の代用にしない。 |
| T10　`TOKACHI/10-Tokachi-front.webp` | `661fc37c208a12ea0f4a133b1cdd42aa419f738881eeeb9110661c8b18133e12` | 二分割前窓、内寄りワイパー、方向表示、独立した下灯。R版の前面画像とSHAが一致。 ユーザー提供。 | プレート末尾314。1601と同一の型式・灯具であることは未確認。 |

日野公式の設備説明では、左前輪上の握棒、床固定式車いす装置、反転スロープ、前向き優先席とその前方グリップ、前／中扉のステップ、固定窓と室内灯を確認した。後期N4の通路図に示された数値と現行車の標準設備は、郊外仕様Q1に対する比較資料。試作の車いす区画、座席数、前後段床、ピッチ、手すりの個々の曲げ位置はモデル仕様として計測する。[日野・快適性能](https://www.hino.co.jp/blueribbon_rainbow/comfortable/index.html) ／ [日野・車内配色](https://www.hino.co.jp/blueribbon_rainbow/universal-design/index.html)

## 指定映像の再生確認

Windows Edgeで指定の通常視聴ページを消音再生。下の時刻はプレーヤーが実際に再生位置を進めた箇所。両ページとも、その時刻に機器・席・扉を識別できる字幕や章名を表示しなかった。特定設備を画面で確認した時刻は未確定。動画のスクリーンショット、音声、映像ファイルは保管・配布していない。

| ID | タイトル・範囲 | 確認した時刻と採用範囲 |
|---|---|---|
| V1 | 帯広市公式「路線バスに乗ってみよう！」、2023年3月8日公開。プレーヤー全長2分19秒。[指定動画](https://www.youtube.com/watch?v=BTO5NKMoRKw) | 00:09、00:25、00:40、00:54に再生進行を確認。市の説明により乗り方・支払い方法の案内と特定。個別の時刻に設備を割り当てる根拠はなく、動線の根拠は上表CITYを使用。 |
| V2 | 「十勝バス車窓[1/2]帯広駅BT→池田駅／17系統帯広陸別線」、全長59分26秒。撮影日、撮影車番は未確認。[指定動画](https://www.youtube.com/watch?v=XQiGb84r-M0) | 00:02、00:12に再生進行を確認。ページ名から区間と系統を識別。17系統の車窓を60系統1601の座席ピッチ、視点高や扉構造の証拠として扱わない。 |

## 平面図と写真の利用範囲

R2/R3の比較図は、R2のGLB付帯メタデータの着座アンカー・床生成器の段位置と、R3の座席・格納状態・通路・車いす区画・設備・乗降経路のモデル座標から同縮尺で作図した。R2は36席。R3の初期配置は30アンカーのうち28席が着席可、2席が折畳収納。モデル上の推定配置で、会社の竣工図ではない。日野の技術図、実車写真のトレースは使用していない。

ローカル比較帳だけに提供プレビューを表示。E6の原作は **Comyu**, *Isuzu Motors ERGA Non Step LV290 Cabin.jpg*, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。提供版は原作の一部を切り抜いたプレビュー。E7原作の表示は著作権者5861K、その他の画像・映像には第三者再配布の許諾を確認していない。十勝バスの名称・塗色は事業者の識別目的。自作図・車両表示と公式ロゴや媒体素材の利用条件は別々に管理する。[日野・サイト利用条件](https://www.hino.co.jp/recommend.html) ／ [ライセンス台帳](../docs/licenses.md)
