# REAL CITY — TOKACHI 0.1.3

配布版は ZIP を展開して **REAL-CITY-TOKACHI-0.1.3.html** を Windows 版 Edge または Chrome で開く。WebGL 2 と DecompressionStream に対応する環境で通信不要。出典リンクを開く場合は通信が必要。

**景観比較.html** では0.1.2と0.1.3の24地点を同じ位置から比較できる。地上・運転席・俯瞰を切り替え、境界をドラッグする。「この場所を試遊する」で現在の構図を開く。

## 今回の見どころ

左上の地名から44地点を選べる。番号は画面表示に対応する。

| 地点 | 見方 |
|---|---|
| 29 帯広駅北 地下駐車場 | V で提供画像03に近い俯瞰。駅舎、車路と乗り場の距離を確認 |
| 43 タクシー待機場、44 地下車路 | 車列、歩道、植栽や柵を地上から確認。C で坂路の運転席へ |
| 38 北栄町・公園南の住宅 | 木塀・灯油タンクとカーポート、窓越しのカーテン |
| 42 柏林台 国道38号交差点、23 柏林台駅 駅前 | 縦型信号、駐車車両、駅前の緑地と歩道 |
| 13・14 稲田 | 店頭から見える客席や外構、受渡し口は37 |
| 40 空港 滑走路側、41 空港 立体駐車場 | 赤い英字と搭乗橋、屋根付き駐車場と車寄せ |

- 1〜5 で帯広駅・札内北栄町・柏林台・フレスポ帯広稲田・空港。N で19の見どころを順送り。
- **右ドラッグで視点を回転、左ドラッグで平行移動**。俯瞰・地上・運転席で共通です。WASD または矢印で前後進と操舵。V は俯瞰と直前の道路視点、C は運転席と地上です。俯瞰ではホイールで高さを調整できます。
- R で地点の初期位置、M で地図、H で操作表示を切り替えます。店舗検索では館内テナントを含む168件の施設情報を参照できます。「？」から軽量表示を選べます。
- 「空港へ自動走行」で駅北口から約24.77 kmを走ります。倍率は1、2、4、8、16倍。Space で一時停止と再開、バーで途中に移動、Esc で自由移動に戻ります。自動走行中は経路を保ったままカメラだけを操作できます。停止・再開で視点を戻します。速度計は再生倍率適用前の車速を示します。

信号表示は固定。自由移動に物理衝突や交通規制はない。駅北は地下車路の開口まで、空港立体駐車場は外観を主に再現した。将来の完成形や地下の区画は含めていない。施設の利用案内やナビゲーションには使えない。

## 再ビルドと試験

- Git からは real-city-tokachi で Python 3.9 以上の標準ライブラリを使い、環境変数 OUT を外して `python assemble.py final` → `python verify.py`。MANIFEST.sha256 は src と assemble.py を対象とし、配布HTMLも別に検査する。
- Windows 版 Edge と Node.js を使用。テスト用コピーで `npm install --no-save --no-package-lock playwright sharp`、`python assemble.py` を実行して test.html を用意する。
- `node mouse.cjs`、`node check.cjs`、`node through.cjs`、`node bench.cjs`、`node motion.cjs`、`node routeperf.cjs`、`node station/layout13.cjs`、`node station/validate.cjs`、`node shops/review.cjs`、`node airport/validate.cjs`。軽量通走は LITE=1。試験は記録ファイルを更新する。
- 比較を再撮影する場合は保全した0.1.2 HTMLを before.html として配置し、`node captures.cjs` → `python gallery.py` → `node contact.cjs` → `node gallerytest.cjs`。比較HTMLの試遊リンクには同じフォルダに final 版が必要。
- [出典・素材台帳](ASSETS.md)、[駅北口](station/駅前.md)、[空港](airport/空港.md)、[住宅・店舗](shops/店舗近景.md)、[検証結果](検証0.1.3.md) を参照。地理原典の再処理には保全した0.1.2 ZIPの osm と dem が必要。地理データは加工済みの同一JSONを継承。
