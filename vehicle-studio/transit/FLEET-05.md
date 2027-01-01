# 0.5 モニター試作段階の履歴

以下は271cd823時点の記録。統合ZIP受領後の結果は[最終試遊報告](FLEET-05-REPORT.md)を参照。

# VEHICLE STUDIO 0.5 開発記録

0.4-R3を今回の開発基準としてユーザーが承認した。基点は e0988bda6bf8bb1562100f3c683b12b2db360d38。R3の配布ZIP（SHA-256 dee219e4e9e924fc486c1d309b4ad361af0a462e0a15f0a0f172c95bb48e2d10）とその展開版は保全する。以下は0.5作業途中のモニター試作である。

## 乗客が見る前方案内器

BUSの「案内表示の比較」で同じ車体・照明・目線を使い、事業者による情報の優先順位を比較できる。試験路は十勝の閉じた周回路。停留所、行先、降車予約は試遊画面から連動し、運賃・時計は検証用の値を用いる。

|事業者|今回の表示|採用範囲|
|---|---|---|
|川崎市|青地に停留所名・英字、下段に系統と行先|過去の市交通局の液晶表示例。S-3469の現物とは未照合。[交通局資料13ページ](https://www.city.kawasaki.jp/980/cmsfiles/contents/0000107/107100/010530-2.pdf#page=13)|
|東急|始発待機時は行先と発車までの時間、走行時は次停留所を強調。赤い帯と緑の系統欄|渋42・渋51等の例。AO1622の搭載機種は未確認。[表示資料](https://w.atwiki.jp/109busannouncement/pages/16.html)|
|小田急|橙色のドット表示を仮選択。入力データを保ったまま別の表示器に交換できる|16-F9377の筐体・LED/LCDは未確定。[他車のLED時代の資料](https://www.youtube.com/watch?v=jCaYPfoz45k)|
|北海道拓殖|左に整理券番号と運賃の格子、右に行先と経由、上に次停留所|公式の乗り方写真を参照。60号車固有の機種と現在の運賃は未確認。[乗り方](https://www.takubus.com/路線バス時刻-路線図/バスの乗り方ページ/)|

busService.monitorProfile は kawasaki / tokyu / odakyu / takushoku を受け取る。従来の routeNumber・destination・via・nextStop・nextStopEn・fare・fares に加え、clock は表示用時刻、departureMinutes は分単位の発車待ち（未指定は走行案内）。stopRequested は乗客の降車要求。通常の bus.update に渡し、同じ描画コードを両LODで使用する。資料画像の貼り込みは行わず、自作の文字組みで描画した。現段階で交換する範囲は表示面。車体、筐体、取付金具は十勝バスを用いた検証台。

## 検証と資料管理

Windows Edge 159.0.4402.78 のオフライン環境で4表示×2段階のLOD、乗車後の要求灯と解除、十勝標準画面への復帰を確認した。外部要求・ページ例外ともに0件。再試験は車両室で `node tools/fleet-monitor-test.cjs 出力フォルダー` を実行する。PNGはモデルが生成した画面の確認用出力。

受領済み VEHICLE-STUDIO-0.5-BUS-Monitor-References.zip のSHA-256は b0504e476cca2ff5230e63ffa13f529ea202ded739913996803e5901cae6de7e。画像10点・文書2点。写真やPDFの抜粋は個人確認用で、Git管理対象から除外した。開発指示書 DEVELOPMENT-INSTRUCTIONS.md および外装・座席資料一式はこのZIPに含まれていない。

## 次工程に引き継ぐ基準

航空機の目標は737-800（NG）の全長39.5 m、全幅35.8 m。既存737-700の胴体断面・翼・脚を参照し、ドア、窓列、胴体延長部と搭乗橋接続点を同時に照合する。[JAL機材表](https://www.jal.co.jp/jp/ja/aircraft/conf/737.html) ／ [ANA機材表](https://www.ana.co.jp/ja/jp/guide/prepare/seatmap/domestic/738/)

鉄道の比較基準は特急とかちの基本編成。既存の2両表示は同じ先頭車を使う連結試験であり、中間車の製作、実編成の車種順、連結部、南武エンジンとの接続・札内〜柏林台の仮運行試験は未完。[JR北海道の編成・車内案内](https://www.jrhokkaido.co.jp/train/tr005_01.html)

南武線シミュレーターの main 先端 af340cc3f68aa757d06a76080041c7ba3a898880 で app/trains.js を確認した。consist は先頭・中間・末尾の車体ノードを選んで複製し、材質を差し替える。Formation は6両のモデルを前提とする。キハ261の編成では各号車の形式、車長、向き、車種別乗降口を渡せるようにしてから接続する必要がある。この段階の試作には南武のコードや車体素材は収録していない。[確認したソース](https://github.com/Himeyama/nambu-simulator/blob/af340cc3f68aa757d06a76080041c7ba3a898880/app/trains.js)

既存6車種のWindowsオフライン回帰試験で乗降、鉄道の連結、航空機の運行、ROAD切替・走行を確認した。ページ例外・外部通信は0件。RTX 4060、1440×585、走行中120フレームでバス高精細144.0 FPS、軽量141.6 FPS。航空機軽量は通し試験の1回で平均6.8 FPS、最長約3.29秒の遅延があった。同じ上昇区間を単独で3回測ると143.97～144.01 FPSだった。初回の遅延原因は未確定。[通し試験](../evidence/fleet-05-baseline.json) ／ [航空機再計測](../evidence/fleet-05-air-repeat.json)

0.5全体の配布ZIPと復元試験、全派生モデルの高精細・軽量GLBとBlender、全車の性能測定および受入提出は本体資料の照合後に行う。
