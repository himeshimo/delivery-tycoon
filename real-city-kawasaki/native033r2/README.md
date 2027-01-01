# REAL CITY 川崎 0.3.3-R2　Road Final Adjustment

**ユーザー受入待ちの個人試遊版**　[実機結果](REPORT.md) ｜ [性能](performance.md) ｜ [登戸](nobo.md) ｜ [堰](seki.md) ｜ [多摩水道橋](tama.md) ｜ [モブ車両](traffic.md) ｜ [素材と根拠](SOURCES.md)

## 試遊する

REAL-CITY-0.3.3-R2-personal.zip を旧版と別のフォルダーに展開し、Windows は Start-Windows.bat、Mac は Start-Mac.command を実行する。Python 3.9 以上と WebGL 2 が必要。手動起動は展開先で `py -3 -B serve.py` または `python3 -B serve.py`。Mac は起動ファイルの形式と実行権限のみ検査。終了はサーバーのウィンドウで Ctrl+C。

画面の開始地点から選び、5 で運転席に切り替える。W で加速、A・D で操舵、Space で制動。3 で地上、4 で追従、1・2 は広域と地区の俯瞰、U は地図。運転者が信号や停止線に合わせて制動する。経路の制限は自動車経路の選択に適用され、自由運転を強制的に曲げない。

| 開始地点 | 見どころ |
|---|---|
| 津久井道・登戸陸橋（登戸方面） | 橋の下りから側道の分岐と交差点へ |
| 登戸交差点・南西へ | 車線が広がる部分と矢印、停止線 |
| 登戸陸橋・側方道路 | 右上の側道から一時停止し、地上で津久井道に合流 |
| 堰交差点・陸橋方面 | 東から進入して橋上まで。交差方向は「堰交差点・南東側から」 |
| 多摩水道橋交差点・堤防 | 北西から南東へ通過し、舗装と地形の連続性を見る |

別添の comparison/index.html を開くと、19視点の左右比較、重ね合わせ、動画5本と固定条件の計測表をオフラインで切り替えられる。drive.mp4 は各区間の運転席動画を順に連結したもの。開始位置は区間ごとに選び直している。

## Rから再構築する

川崎モジュール直下で実行する。基準は [前版の開発資料](../native033r/README.md) の手順に従った `work/native033r/fused` と同版の `kit`。入力の取得許可・素材・地理情報が必要で、Git だけで無条件に原本を再構築することはできない。Python 3.11 以上、NumPy、Shapely 2、SciPy、Node.js、実機試験は Edge・Playwright・ffmpeg/ffprobe・nvidia-smi を使う。JS から Playwright を解決できるようにする。既存の `work/native033/vendor` と `work/native033/building-rings.json`、Rの梱包済み照合台帳も維持する。ビルド時は試遊を終了し、生成途中のツリーで配信しない。

```powershell
python -B native033r2/build.py
node native033r2/nobo-check.mjs work/native033r2/fused
python -B native033r2/seki-check.py
node native033r2/tama-check.mjs
node native033r2/tama-check.mjs work/native033r2/fused
node native033r2/traffic-check.mjs
python -B native033r2/bundle.py
```

[組立処理](build.py) は必ず旧版から別出力にコピーし、北東側、南西側、堰、白線の順に変換する。[前版のパック処理](../native033r/pack.mjs) で走行用と描画用の高さを照合する。インデックスのずれや不正な改変箇所はエラーとして扱う。比較対象の旧版は9074、R2は9078で別々に起動する。

```powershell
python -B native031/serve.py --root work/native033r/fused --port 9074 --no-open
python -B native031/serve.py --root work/native033r2/fused --port 9078 --no-open
```

## ブラウザーの再試験

上の2プロセスを別ウィンドウで維持したまま、下を順番に実行する。測定記録は `work/native033r2/tests`。既存の計測結果を上書きしないよう a1〜b3 は空の作業先を使う。

```powershell
python -B native033r2/photos.py 9074 r
python -B native033r2/photos.py 9078 u
python -B native033r2/drive.py 9078 bridge nobo side seki tama
node native033r2/contact.mjs work/native033r2/fused bridge nobo side seki tama
foreach ($id in 'a1','a2','a3') { python -B native033r2/perf.py 9074 $id }
foreach ($id in 'b1','b2','b3') { python -B native033r2/perf.py 9078 $id }
python -B native033r2/perf.py
python -B native033r2/gallery.py
node native033r2/gallery-check.cjs
python -B native033r2/audit.py
```

[車間と走行](motion.cjs) は各開始位置を設定後、スクーターのキー入力と実際のシミュレーションで記録する。動画は無音のH.264。前後の余裕を求める簡易検出は同方向で近い相手に限られ、全衝突を検証するものではない。[接地点検査](contact.mjs) は記録の約10フレームごとの座標で、橋の端を越えた場合に橋高の外挿を使わず地表車道と比較する。測定原本と撮影データはGitに含めない。
