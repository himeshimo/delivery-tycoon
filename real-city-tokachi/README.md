# REAL CITY — TOKACHI 0.1.6

配布版は ZIP を展開して **REAL-CITY-TOKACHI-0.1.6.html** を Windows 版 Edge または Chrome で開く。WebGL 2 と DecompressionStream に対応する環境で通信不要。出典リンクを開く場合は通信が必要。

**景観比較.html** では0.1.5と0.1.6の24地点を同じ位置から比較できる。地上・運転席・俯瞰を切り替え、境界をドラッグする。「この場所を試遊する」で現在の構図を開く。

## 今回の見どころ

**45 柏林台・国道38号案内** を選んで C で運転席に入る。午後の光が当たる舗装、電線、案内板の支柱と影を確認できる。**2 札内北栄町** は街路樹と電柱、**13 稲田・バーガーキング** はガラス越しの店舗、**56 帯広駅 東西自由通路・改札** は天井照明と明暗の変化を比較しやすい。

[エンジン移行](engine16/README.md) ／ [店舗の奥行き](front16/README.md) ／ [植栽](nature16/README.md) ／ [街路設備](street16/README.md) ／ [実測と判断](検証0.1.6.md)

ジャンプ先は近景から描画し、遠景が順に現れる。全域を見比べる場合は数秒待つ。初回は起動中に大型施設と描画プログラムを準備する。「？」から軽量表示にすると画面全体の陰影・露出処理と分割影も省く。

**50 十勝大橋・帯広側** で C を押し、W で音更側へ渡る。駅構内は **56 帯広駅 東西自由通路・改札** を選び、地上で右ドラッグすると両側の改札を見渡せる。N で次の地点へ進む。俯瞰は V。駅構内やホームでも運転席の画角を確認できるが、車両の進入経路を示すものではない。

[2橋の構造と走行](bridges/README.md) ／ [駅の通路とホーム](station/INTERIOR15.md) ／ [住宅地・商業施設](sites/README.md) ／ [航空写真と参考映像](航空写真・映像15.md) ／ [共用候補](共用候補15.md)

左上の地名から64地点を選べる。番号は画面表示に対応する。

| 地点 | 見方 |
|---|---|
| 50〜52 十勝大橋 | 帯広側・音更側からの眺め。52 は主塔と斜材 |
| 53・54 札内橋 | 幕別方面と帯広方面で橋の桁、歩道、照明を比較 |
| 55〜59 帯広駅 | 南北自由通路、東西自由通路、北改札、階段・エスカレーター、3・4番線 |
| 60 札内西公園、61 柏林台駅前、62 スズランプラザ | 屋根、駅前車路、商業施設の立体駐車場。地上と俯瞰を切り替える |
| 63 札内モール、64 西17条へ | 駐車列の間から店を見る。国道38号で中央分離帯を確認 |
| 47 駅前通り 西側歩道 | 入口と色分け案内、袖看板、自販機。Wで前進しながらガラスの反射を見る |
| 45 柏林台・国道38号案内、49 札内 | C で案内標識の裏表、路線番号、街灯と電線を確認 |
| 46 西17条北・信号 | 地名板と縦型灯器、歩行者灯、横断歩道の配置 |
| 48 柏林台・ラーメン光林坊 | 入口脇の短冊、看板上の照明と道路に向いた駐車場案内 |
| 25 帯広・駅前通り | 窓の奥行きや外壁、両面バナー、庇と立体入口を歩道の両側で比較 |
| 29 帯広駅北 地下駐車場 | V で提供画像03に近い俯瞰。駅舎、車路と乗り場の距離を確認 |
| 43 タクシー待機場、44 地下車路 | 車列、歩道、植栽や柵を地上から確認。C で坂路の運転席へ |
| 38 北栄町・公園南の住宅 | 木塀・灯油タンクとカーポート、窓越しのカーテン |
| 42 柏林台 国道38号交差点、23 柏林台駅 駅前 | 縦型信号、駐車車両、駅前の緑地と歩道 |
| 13・14 稲田 | 店頭から見える客席や外構、受渡し口は37 |
| 40 空港 滑走路側、41 空港 立体駐車場 | 赤い英字と搭乗橋、屋根付き駐車場と車寄せ |

- 1〜5 で帯広駅・札内北栄町・柏林台・フレスポ帯広稲田・空港。N で39の見どころを順送り。
- **右ドラッグで視点を回転、左ドラッグで平行移動**。俯瞰・地上・運転席で共通です。WASD または矢印で前後進と操舵。V は俯瞰と直前の道路視点、C は運転席と地上です。俯瞰ではホイールで高さを調整できます。
- R で地点の初期位置、M で地図、H で操作表示を切り替えます。店舗検索では館内テナントを含む168件の施設情報を参照できます。「？」から軽量表示を選べます。軽量表示では窓の周辺建物の反射計算や石材の詳細を省きます。
- 「空港へ自動走行」で駅北口から約24.77 kmを走ります。倍率は1、2、4、8、16倍。Space で一時停止と再開、バーで途中に移動、Esc で自由移動に戻ります。自動走行中は経路を保ったままカメラだけを操作できます。停止・再開で視点を戻します。速度計は再生倍率適用前の車速を示します。

案内板の文言・位置、設備、店舗意匠、階数の一部とガラスに見える景観は推定。信号表示は固定。自由移動に物理衝突や交通規制はない。駅構内の設備・表示は静止例。フレスポの上階駐車面は外観用。駅北は地下車路の開口まで、空港立体駐車場は外観を主に再現した。将来の完成形や地下の区画は含めていない。施設の利用案内やナビゲーションには使えない。

## 再ビルドと試験

新しい検査はモジュール直下で final ビルド後、PowerShell で `$env:OUT='REAL-CITY-TOKACHI-0.1.6.html'` を指定して行う。`node engine16/atlas.cjs`、`node front16/check.cjs`、`node nature16/check.cjs $env:OUT`、`node street16/check.cjs $env:OUT`。`node engine16/check.cjs` は旧版 before.html を使い、初回と完成時間を測る。復元後に現行版だけを検査する場合は `$env:CURRENT_ONLY='1'` を指定する。再ビルドの前に `Remove-Item Env:OUT -ErrorAction SilentlyContinue` で出力先の指定を解除しておく。

- メッシュ生成の数値照合は `node stream15.cjs`。新規検査は `node sites/check.cjs` と、OUT にモジュール直下の単体HTML名を設定して `node station/interior15.cjs`、`node bridges/test.cjs` を実行。橋の長押し走行は BRIDGE_DRIVE=1 を追加。新旧の比較には[0.1.5のソース](https://github.com/himeshimo/delivery-tycoon/tree/50fcb2760f6755bdb7f315af70265e3bb0c236c9/real-city-tokachi)からも旧版をビルドできる。

- Git からは real-city-tokachi で Python 3.9 以上の標準ライブラリを使い、環境変数 OUT を外して `python assemble.py final` → `python verify.py`。MANIFEST.sha256 は src と assemble.py を対象とし、配布HTMLも別に検査する。
- Windows 版 Edge と Node.js を使用。テスト用コピーで `npm install --no-save --no-package-lock playwright sharp`、`python assemble.py` を実行して test.html を用意する。
- `node quality14.cjs`、`node traffic/test.cjs test.html`、`node station/layout13.cjs`、`node rail/check.cjs`、`node viaduct/audit12.cjs`、`node mouse.cjs`、`node check.cjs`、`node through.cjs`、`node bench.cjs`、`node motion.cjs`、`node routeperf.cjs`、`node station/validate.cjs`、`node shops/review.cjs`（この試験だけ OUT は shops からの相対位置を指定。既定は ../test.html）、`node airport/validate.cjs`。軽量通走は LITE=1。試験は記録ファイルを更新する。
- 比較を再撮影する場合は保全した0.1.5 HTMLを before.html として配置し、`node captures.cjs` → `python gallery.py` → `node contact.cjs` → `node gallerytest.cjs`。比較HTMLの試遊リンクには同じフォルダに final 版が必要。
- [出典・素材台帳](ASSETS.md)、[駅北口](station/駅前.md)、[空港](airport/空港.md)、[住宅・店舗](shops/店舗近景.md)、[検証結果](検証0.1.6.md) を参照。地理原典の再処理には保全した0.1.2 ZIPの osm と dem が必要。地理データは加工済みの同一JSONを継承。
