# DELIVERY TYCOON 0.7　青凪市

## 起動

PCのブラウザで `dist/index.html` を開きます。単体HTMLだけでも遊べます。外部配信、通信、パッケージのインストールは不要です。「設定・セーブ」から別スロットへの保存やJSONの読み書きができます。ブラウザや保存場所を変える前にはJSONに書き出してください。旧0.1〜0.6は `reference/DeliveryTycoon-0.X/dist/index.html` に保管しました。新版の自動保存先は独立しています。逆方向の移行には対応しません。

- 初回は稼働スタイルとGO EATSの参加コースまたは不参加を決めて出発。Spaceで一時停止、Aで受諾、Rで見送り、Sで次の判断まで進みます。
- 「試遊」上段のA〜Hで市場・生活と判断を、Iで40日目の資産と分析を確認できます。試遊切替前は手動保存してください。
- 貯蓄残高の目標・月の自由予算・目標売上時給は「資産・収支」で設定。0で解除できます。期間分析に「色と集計の見方」があります。
- 詳しい遊び方、色の閾値、比較、実ブラウザ記録と制約は同梱の `DeliveryTycoon-0.7-Report.html` を開いてください。報告書はオフラインで読めます。

## 開発と検証

現行のNode.jsでプロジェクト直下から実行します。標準ライブラリのみ使用します。

```sh
node build.js
node tests/run.js
```

`src` は設定と共通関数（base）、需給と案件（market）、生活と予定（life、living）、経路（traffic）、ステップ進行と保存（game）、イベント・臨時募集（events、special）、移動と実績（trips）、評価（assessment）、画面（ui、play、report、panelsなど）を分けています。`assessment.js` の cfg に比較の振れ幅と最低標本数を置き、評価は取引を発生させません。`review.css` が評価の色を定義します。

比較を再集計する場合はPython 3.9以上で `python3 tests/report7.py` を実行します。記録済みのJSONとJPEGを読み込み、直下の報告書を再生成します。各試験の生データは `tests/results/study*-56*.json`、回帰ログは `release7.log`、移行は `migrate7.log`、速度比較は `tempo7.json` です。過去のログや旧検証コードは参考用です。

記録そのものを作り直す場合のコマンドです。比較試験は長くかかります。主試験は試遊Iの例を再生成するため、その後にビルドしてください。

```sh
node tests/balance7.js 6 56
node tests/balance7.js 7 56
node tests/balance7.js 7 56 variants
node tests/balance7.js 7 56 light
node tests/balance7.js 7 56 evening
node tests/balance7.js 7 56 final
node build.js
node tests/tempo7.js > tests/results/tempo7.json
node tests/legacy.js > tests/results/migrate7.log
node tests/run.js > tests/results/release7.log
python3 tests/report7.py
```

主試験は0.6比較のため、旧版の生活優先型の基本時刻に固定します。追加条件の final で変更後の新規予定を使用します。期間分布は観測された値で、次のゲームで同じ相場を保証するものではありません。旧版ごとの回帰テストは、旧版がさらに過去の版を参照する場合があります。再現と比較は0.7直下のテストを利用してください。
