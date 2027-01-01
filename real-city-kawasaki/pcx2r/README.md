# REAL CITY 川崎 0.4-PCX.2-R　Riding Performance Optimization

個人試遊用・受入待ち。第三者への配布、一般公開は不可。PCX.2、公開試遊版と別のフォルダに展開する。

## はじめに

Windows は Start-Windows.bat、Mac は Start-Mac.command で起動。Python 3.9 以上と WebGL 2 対応のPCブラウザが必要。手動起動は展開先で python3 -B serve.py または py -3 -B serve.py。ロード後、上部から「登戸駅南側の車道」を選んで 5 を押す。最初の操作で音が有効になる。上部の音声ボタンで全体の音を切り替える。

| 入力 | 操作 |
|---|---|
| 5・4・3 | 運転席・追従・徒歩。停止してから降車する。 |
| W、A・D | アクセル、左右の操舵。離すと惰行・復元。 |
| Space、S | 制動。S は停止後一度離して再度押すと押し歩きで後退。 |
| Shift | 低速モード。速度を徐々に30 km/h以下へ。 |
| Z・X・C | 左ウインカー・解除・右ウインカー |
| B、L | 押している間ホーン、ハイビーム切替 |
| 1・2・6・U | 広域・地区・自由視点・広域地図 |
| 走行設定 | 左右ミラー画質、エンジン系、走行系、環境音の調整。設定はこのブラウザの同じ配信元に保存。 |

ミラーを確認するときは運転席で走行設定を「標準」にする。処理が重い場合は「軽量」または「OFF」。ゲーム内時刻は鉄道の運行時計と共通。夜景ボタンは照明だけを変える。ウインカーは手動解除。市街地で信号に従う操作はプレイヤー自身が行う。前走車に対する補助は一部の区間に限る。

最高速の確認は走行設定から「専用試験路を開く」。別タブの2 kmの閉鎖コースで、R で開始点に戻る。平坦・上り・下りを選択可能。試験路は撮影用の実在道路ではなく、同一車体・制御の性能検査用。最高速98 km/hはゲーム調整値で実車の公称値ではない。

## 復元・試験

川崎版 real-city-kawasaki の下で、PCX.2 基点 91385494a7b1ebb8644e1c4fad5e8f0471fb3927 の個人試遊フォルダを work/pcx2/REAL-CITY-0.4-PCX.2 に復元する。元の Studio GLB や PCX.2 の配信物を公開リポジトリに入れない。公開版を入力にしない。

```text
python -B pcx2r/build.py --zip ../../../../outputs/REAL-CITY-0.4-PCX.2-R-personal.zip
python -B work/pcx2r/REAL-CITY-0.4-PCX.2-R/serve.py --port 9103 --no-open
node pcx2r/dynamics-test.mjs
node pcx2r/track.cjs
node pcx2r/audio-test.mjs
node pcx2r/profile.cjs one
node pcx2r/profile.cjs two
node pcx2r/profile.cjs two diag
node pcx2r/profile.cjs r
node pcx2r/profile.cjs r diag
node pcx2r/city.cjs
node pcx2r/summary.cjs
```

組立・試験は開発用。ZIP利用時はこの手順は不要。サーバーは別のターミナルで起動し、PCX.1 は9098、PCX.2 は9102で起動する。試験は Playwright、Windows Edge、Node.js を使用。計測を同時に実行しない。--quick はローカル調整中のみ。配布用は通常のビルドで入力をSHA-256照合後、出力とZIPの全目録を照合する。個人用のログ・走行記録は work/pcx2r/tests に保管。開発資料は pcx2r の REPORT.md、CONTRACT.md、../pcx2/SOUND.md を参照。
