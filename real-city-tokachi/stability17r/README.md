# 0.1.7-R　描画処理の変更と川崎版からの移植

## 前提

[0.1.7](https://github.com/himeshimo/delivery-tycoon/tree/a04133ae62c2daf771afa87c1717b65fab4cbf6e/real-city-tokachi) の起動経路を維持する。南武の main、City、Ribbons、Rails、Water、Solid、人物、車両、信号、照明、ポスト処理の役割は[移行報告](../engine17/README.md)に記載。十勝の平面位置と標高を使い、描画ループは1本。新たなマップや交通手段は追加しない。

## 川崎 0.3.2 の直接移植

原本は同じモノレポの [dev/kawasaki で調査したコミット](https://github.com/himeshimo/delivery-tycoon/tree/c1277859f93bf1f19a2891fe637186081f99b604/real-city-kawasaki) `c1277859f93bf1f19a2891fe637186081f99b604`。取得先を十勝の作業ツリーから分けた。川崎の地物、焼き込み、外部画像は同梱していない。

| 元ファイル | 十勝での使用先と差分 |
|---|---|
| [native032/visibility.js](https://github.com/himeshimo/delivery-tycoon/blob/c1277859f93bf1f19a2891fe637186081f99b604/real-city-kawasaki/native032/visibility.js) | [同名処理](../src/engine17/visibility.js)に行列・色・付加属性の抽出、視錐台による選別、WeakMap での転送領域の再利用、影の更新判定を直接移植。カメラごとに選別するため、画面外の物体も影を落とせる。元の配列は送信後に戻し、衝突判定・交通の台数を変えない。独立した属性だけを対象とする。 |
| 同 shadowSchedule | [Light16](../src/engine16/light.js)の既存3段に適合。近景は既存の更新判定、次の2段は移動4 m／11 m、回転、経過0.235秒／0.52秒を影の更新機会ごとに検査する。画角変更、ジャンプ、近景の入れ替えで全段を更新。 |
| [native032/optimize.py](https://github.com/himeshimo/delivery-tycoon/blob/c1277859f93bf1f19a2891fe637186081f99b604/real-city-kawasaki/native032/optimize.py) | Three.js r170 用の描画呼び出しの差し替えを、[組立](../assemble.py)で同梱 r160 の関数引数・既存の WebGL バッファ更新処理に合わせた。原本とライセンスは保持。該当箇所の数が変われば組立中止。 |
| [engine/track03.js](https://github.com/himeshimo/delivery-tycoon/blob/c1277859f93bf1f19a2891fe637186081f99b604/real-city-kawasaki/engine/track03.js#L694-L719) | [Batch](../src/geometry.js)の四角形索引・頂点範囲の集計。[別検査](../geometry17r/README.md)で頂点、外接球、処理時間を照合。 |

[原文検査](upstream.py)は改行を揃えた3ファイルのSHA-256と変更しなかったコードの一致を確認する。原本の全行が同一という意味はない。川崎の遠景を短距離に切り替える設定、列車に追従する座標更新、サーバー向けの先読みは、十勝の固定座標と1ファイルでの起動に合わないので採用していない。

## 十勝独自の調整

- [街区の選別と生成](../src/engine17/city.js)は210 m格子から検索円に外接する候補だけを抽出する。候補の同距離順、描画半径、詳細化距離を維持。強制更新時は円外を退去し、未完成の処理を再使用または中止する。ジャンプ直後は地上176 m、俯瞰232～520 mの範囲を先に組み立て、残りは近い順に同じ最終密度まで処理する。初回表示時間と完了時間を分けて計測した。
- 地物・街路・建物の生成を[分割](../src/world.js)。通常移動1.6 ms、4倍速以上の自動走行2.6 ms、静止中3.45 msを目安に、選別に費やした時間も差し引く。同期で必要な直近の欠損、単一地物の計算やGPU転送には超過があり得る。建物の生成途中は旧メッシュを残す。再開時に乱数列を復元し、取り消し時は作業配列を返す。完成済みの街区キャッシュは引き続き96 MiB・48区画が上限。
- [ワールドへの登録](../src/engine17/main.js)時に影用の材質を準備し、表示中の全材質の毎フレーム検査を解消。[駐車車両](../src/fleet.js)も登録・退去時に対象を絞る。店舗生成を前倒しする際は一度に1件。地形・水域・レール等は視点の変化が6 m未満の間は前回結果を使い、余白を6 m追加する。高度や軽量設定が変われば即時再評価。
- [地図の描画](../src/ui.js)はミニマップの同一位置・同一方向の再描画を抑えた。広域地図は初回表示時に索引を作り、[既存の住所判定](../address17r/README.md)と共有。地理データの元ファイルは置き換えていない。

## 検査手順

十勝モジュール直下で実施。Windows版Edge、Node.js、Playwright、sharp、Pythonを使用する。試遊だけの場合はブラウザだけで動作する。試験対象は実ブラウザのローカルファイル。画像とテストの一時ログは通常のコミットに含めない。

```powershell
python assemble.py final
python verify.py
python -B engine17/verify.py
python -B geo17/check.py
node stability17r/check.cjs
node relief17r/check.cjs
node address17/check.cjs
$old = '..\TOKACHI-0.1.7\REAL-CITY-TOKACHI-0.1.7.html'
$new = 'REAL-CITY-TOKACHI-0.1.7-R.html'
node stability17r/drive.cjs $old 16 pre16.json
node stability17r/drive.cjs $new 16 post16.json
node stability17r/drive.cjs $old 1 pre1.json
node stability17r/drive.cjs $new 1 post1.json
node stability17r/jump.cjs $old pre-jump.json
node stability17r/jump.cjs $new post-jump.json
node stability17r/profile.cjs $old pre-profile.json
node stability17r/profile.cjs $new post-profile.json
node stability17r/drive.cjs $new 16 repeat16.json
node stability17r/drive.cjs $new 1 repeat1.json
node stability17r/sections.cjs $new sections.json
python stability17r/regress.py $old ..\logs17r
```

[描画負荷の内訳](profile.cjs)は処理の前後で時刻を計る。計測が入るため、所要時間の比較は別に[実走行](drive.cjs)を実施する。入れ子の計測値は足し合わせられない。各版で world.traverseVisible の呼び出しを集計する adopt は、登録処理のほか駐車対象探索も含み得る。GPU の完了時間は [ジャンプ試験](jump.cjs) で1画素を読み戻して計測した。

川崎の独立コピーを用意した場合は `python -B stability17r/upstream.py <川崎モジュール>` で原文を検査する。試遊HTMLと ZIP の復元に川崎のコピーや外部画像は不要。画像を作り直す場合は同じ構図でも時間・影・交通が変動する。手元の再撮影を既存検証済み画像と混同しないよう、配布処理は記録にない画像ハッシュを受け付けない。
