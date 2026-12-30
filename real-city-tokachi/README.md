# REAL CITY — TOKACHI 0.1.2

このディレクトリで Python 3.9 以上を使い、`python assemble.py final`、`python verify.py` の順に実行します。標準ライブラリだけで生成できます。[素材台帳](ASSETS.md) に過去版の保管方法を記載しました。

Windows で **REAL-CITY-TOKACHI-0.1.2.html** を Edge または Chrome で開いてください。ZIP は先にすべて展開します。WebGL 2 が有効なら、インストールやサーバー、通信は不要です。外部の出典を開く場合は通信が必要です。

## 見ていただきたい場所

帯広駅北口の地上から始まります。**N** を押すたびに西通り北口、東通り南口、西通り南口、北口の地下駐車場入口、西3条通の順で移動します。駐車場入口で **V** を押すと、上から車路とタクシー待機列の位置関係を確認できます。**C** で運転席に切り替えられます。

- 1 は帯広駅、2 は札内北栄町、3 は柏林台、4 はフレスポ帯広稲田、5 は空港です。左上の地名を押すと全39地点から選べます。N では新しい14地点を巡回します。
- 北栄町では「公園南の住宅」と「生活道路」で窓、玄関、給油タンク、庭と側溝を、柏林台では「柏林台駅 駅前」と「高架下」で駅と国道の距離感を確認できます。稲田では「受渡しレーン」「レジャーフィールド館」や2つの飲食店を比較してください。
- **右ドラッグで視点を回転、左ドラッグで平行移動**。俯瞰・地上・運転席で共通です。WASD または矢印で前後進と操舵。V は俯瞰と直前の道路視点、C は運転席と地上です。俯瞰ではホイールで高さを調整できます。
- R で地点の初期位置、M で地図、H で操作表示を切り替えます。店舗検索では館内テナントを含む168件の施設情報を参照できます。「？」から軽量表示を選べます。
- 「空港へ自動走行」で駅北口から約24.77 kmを走ります。倍率は1、2、4、8、16倍。Space で一時停止と再開、バーで途中に移動、Esc で自由移動に戻ります。自動走行中は経路を保ったままカメラだけを操作できます。停止・再開で視点を戻します。速度計は再生倍率適用前の車速を示します。

ローカル配布ZIP限定の **景観比較.html** は左右をドラッグして比較できる24地点の画像集です。「この場所を試遊する」は隣の試遊HTMLを開きます。運転席の旧版は比較撮影のため目線高と画角を合わせています。0.1.1に車内表示はありません。

## 再現範囲

晴天昼間の単独技術試作です。地理データを保ち、重点4地区と沿線の近景を優先しました。実物と推定の境界は「資料・推定・流用.md」と station、viaduct、shops に記録しました。地下駐車場は進入部までです。自由移動に物理衝突、交通規制、自動経路探索はありません。現地の運転や施設の営業確認には使えません。

## ソースと検証

以下は real-city-tokachi/で行います。手順と計測値の詳細は「開発・検証報告.md」を参照してください。

1. Python 3 で `python verify.py` を実行するとビルド入力と生成HTMLを確認できます。Windows で `python assemble.py final` を実行すると同名の試遊版を再生成します。必要なのは src と assemble.py だけです。変更前に検証用のコピーを取ってください。
2. `python assemble.py` は test.html を生成します。Node.js、Playwright と Windows 版 Edge があれば `node mouse.cjs`、`node check.cjs`、`node through.cjs`、`node bench.cjs`、`node motion.cjs`、`node routeperf.cjs`、`node station/validate.cjs`、`node shops/review.cjs` を実行できます。軽量での通走は環境変数 LITE を 1 にして through.cjs を実行します。テストは環境変数 OUT を未指定の状態から始めます。
3. `node rail/check.cjs` と `node viaduct/audit12.cjs` で橋や高架を検査できます。比較を撮り直すときだけ、保管済みの0.1.1のHTMLを before.html として置き、`node captures.cjs`、`python gallery.py`、`node gallerytest.cjs` を実行します。集約画像を作る場合は sharp を用意し `node contact.cjs` を実行します。配布版の比較画像は再撮影せずに参照できます。
4. 地理原典の再処理には別保管の同版ZIPから osm/ と dem/ の原典を作業コピーに展開してください。地理原典を再処理する場合は NumPy、Pillow、Shapely 2、NetworkX が必要です。収録した0.1由来の gsi.json、osm.json を固定し、dem.py、encode.py、zones.py osm、river.py、hosts.py、rail/compile.py の順に Python で実行します。入力や依存版の違いが派生データに影響します。欠けた標高タイルの再取得には通信が必要です。
5. 0.1.1の再現手順・資料の該当部分は基準時点の記録として保持しています。ローカルZIP内の配布物の確認には0.1.2の MANIFEST.sha256、差分の確認には changes を使ってください。

検証用の Node.js 依存は npm install --no-save --no-package-lock playwright sharp で準備できます。検査は記録ファイルを更新するため別コピーで行います。Git版の MANIFEST.sha256 は assemble.py と src/ のみが対象です。
