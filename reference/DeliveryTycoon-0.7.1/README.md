# DELIVERY TYCOON Prototype 0.7.1

青凪市を走るオフラインの配達戦略ゲームです。PCブラウザで dist/index.html を開きます。サーバー、アカウント、ライブラリのインストールは不要です。試遊手順、画面写真、設定根拠、比較結果と制約は dist/Report.html で確認できます。

## 遊び方

- 最初は「試遊シナリオ」またはメイン画面右下の「試遊」から4社の画面と交通判断を選べます。試遊は自動保存を置き換えます。必要な街は手動スロットかJSONに保存してください。
- ロゴは閲覧、直下の ON / OFF は受信。受諾で配達先の会社に切り替わります。全件の配達が済むまで同じ会社の追加依頼だけを受信します。
- A で受諾、R で見送り、S で次の判断、Space で停止と再開。1倍も2倍も判断時間は実時間です。経路選択は2本のボタンと地図の実線・破線を見比べます。
- セーブ形式7を維持し、0.7.1の保存先を tycoon.aonagi.071. に分離しました。同じ保存領域の旧版自動記録は設定からコピーできます。別ファイル・別ブラウザ間の移動はJSONを使います。新しい街を旧版に戻す操作は未保証です。

## 構成

- src/partners.js、identity.css は表示アプリ、会社別詳細と経路比較。src/play.js、ui.js は既存オファー、時計と入力を統合します。
- src/traffic.js の cfg.dynamics と cfg.reroute は車列と再提案の調整箇所です。trips.js、tripsUI.js は判断時の予測幅と実績を保存・表示します。
- examples/Scenarios71.json は通常の配車と走行から選んだ開始状態です。再生中の結末を制御しません。examples/ のその他の試遊は継承分です。
- screens/ はブラウザ実写、tests/results/v71-* は今回の実験と回帰ログです。既存の履歴・試験も同梱しています。
- reference/DeliveryTycoon-0.1 から同 0.7 までの dist/index.html は各版のオリジナル単体HTMLです。比較時は各版のフォルダのまま開いてください。旧版を個別に復元する場合はそのフォルダをコピーして利用できます。

## 再構築と再検証

ルートで Node.js 22 と Python 3 の標準機能を使用します。単体HTMLだけでプレイする場合は不要です。

```sh
node build.js
node tests/run.js
node tests/legacy.js
node tests/identity71.js
```

市場・経済・疲労を直接設定し直すことなく通常の操作で計測します。対比較は完了時点までの3分岐を生成し、試遊用JSONも再構成します。長期比較の第1引数は従来の比較ランナーの切替番号を維持しており、6 が保存版0.7、7 が現行版0.7.1です。

```sh
node tests/pairs71.js
for engine in 6 7
do
  for style in stay turn risk
  do
    node tests/drive71.js "$engine" 28 1,2,3,6 "$style"
  done
done
node build.js
node tests/run.js
python3 tests/report71.py
```

report71.py は同梱の撮影画像と確定データを前提とします。交通係数等を変更した場合は集計の前提・文中の例・保存時刻・テストの期待値も再確認してください。無作為の実験結果と利用者による主観評価は別のものです。
