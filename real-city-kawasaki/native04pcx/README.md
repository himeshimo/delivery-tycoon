# REAL CITY 川崎 0.4-PCX.1　個人用の接地・視点試作

Windows は展開先の Start-Windows.bat、Mac は Start-Mac.command から起動する。Python 3.9 以上と WebGL 2 対応のPCブラウザが必要。Mac 実機は未検証。個人試遊専用。再配布・公開不可。

駅前では徒歩で始まる。左上の地点選択で「登戸駅南側の車道」へ移動し、5 で PCX 125 の運転席、4 で乗車したまま追従に変更する。W で加速、A・D で旋回、Space で制動。停止して 3 で徒歩に戻る。広域地図は U。運転者が信号と周囲を確認しながら操作する。

## 開発者向けの再現手順

川崎版 0.3.3-R2（5f959aac1978151e55f3b1d4ff73b72c7daf0ab7）の個人用フォルダを work/native033r2/REAL-CITY-0.3.3-R2 に復元する。公開版のファイルは混ぜない。別に VEHICLE STUDIO 0.4-R3 の Windows-Mac 版を展開し、そのフォルダを引数に渡す。以下は real-city-kawasaki からの例。

```text
python -B native04pcx/assemble.py ../../../../outputs/VEHICLE-STUDIO-0.4-R3 --archive ../../../../outputs/REAL-CITY-0.4-PCX.1-personal.zip
python -B work/native04pcx/REAL-CITY-0.4-PCX.1/serve.py --port 9098 --no-open
node native04pcx/verify.cjs 9098
```

検証には別ターミナルで Playwright と Edge を使用する。実測値・スクリーンショットは work/native04pcx/tests に出力。実行モデル、Studio 原本、測定画像、試遊ZIPはGit管理外。組立時に旧市街の全ファイルとStudioの4入力をSHA-256で照合する。

## 出典と範囲

車両室の提出版 e0988bda6bf8bb1562100f3c683b12b2db360d38 の PCX-125.glb（精細版）、vehicles.js、kit.js、instruments.js を個人用の出力だけに組み込む。モデルの標章や計器表示も含めて一般配布の対象外。Studio の取付点・タイヤ・表示制御を川崎側で接続し、同じ Three.js r170 を利用する。駅・鉄道・地理データは0.3.3-R2の利用条件とクレジットを継承する。川崎の走行入力と衝突判定を使用。車種固有の駆動系、実車の制動性能、車体全体の接触判定、鏡面のリアルタイム反射、配達バッグは対象外。
