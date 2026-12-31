# DELIVERY TYCOON

**街を走り、働き、暮らす。**

DELIVERY TYCOON は、フードデリバリーの仕事と日常生活を題材にした個人開発のゲームプロジェクトです。経済・生活シミュレーションのゲーム本体に加え、実在する街の3D再現と車両開発を並行して進めています。

## REAL CITY — 3D都市を試遊

[**川崎・十勝の公開試遊ページを開く**](https://himeshimo.github.io/delivery-tycoon/)

PCのChrome / Edge（WebGL 2対応）を推奨します。初回は読み込みに時間がかかる場合があります。

| 開発プロジェクト | 内容 | 開発ブランチ |
| --- | --- | --- |
| [REAL CITY 川崎](https://github.com/himeshimo/delivery-tycoon/tree/dev/kawasaki/real-city-kawasaki) | 登戸・向ヶ丘遊園を中心とする川崎広域の街並み、道路・駅・鉄道 | `dev/kawasaki` |
| [REAL CITY 十勝](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) | 帯広・十勝の街並み、橋、駅、空港への運転 | `dev/tokachi` |
| [DELIVERY TYCOON 本体](https://github.com/himeshimo/delivery-tycoon/tree/dev/tycoon) | 配達員としての収益・疲労・生活・経済を管理するゲーム | `dev/tycoon` |
| [VEHICLE STUDIO](https://github.com/himeshimo/delivery-tycoon/tree/dev/vehicle-studio/vehicle-studio) | ゲーム用車両の3Dモデル・運転席・動作検証 | `dev/vehicle-studio` |

公開試遊は川崎 0.3 Stations と十勝 0.1.6 駅設備版です。川崎の Rail Direct 版はローカル原本を必要とするため、試遊公開対象外です。各版は開発中のプロトタイプで、現実の施設案内や経路案内には使えません。

## 出典・素材

- [川崎版の素材台帳](https://github.com/himeshimo/delivery-tycoon/blob/dev/kawasaki/real-city-kawasaki/docs/ASSET-REGISTER.md)
- [十勝版の素材台帳](https://github.com/himeshimo/delivery-tycoon/blob/dev/tokachi/real-city-tokachi/ASSETS.md)
- [車両素材・ライセンス](https://github.com/himeshimo/delivery-tycoon/blob/dev/vehicle-studio/vehicle-studio/docs/licenses.md)

OpenStreetMap、国土地理院、PLATEAU、Three.js、および Himeyama 氏の南武線シミュレーターの出典・利用条件は各開発室の資料を参照してください。公開リポジトリであること自体は、すべての素材について自由な再利用・再配布を許諾するものではありません。店舗や交通事業者等の公認を示すものではありません。

---

## ゲーム本体 — main（0.7.3a）

dist/index.html を PC のブラウザで開きます。0.7.3 と保存形式を共用します。別ファイルの保存領域が分かれる場合は、旧版の「設定・セーブ」から JSON を書き出し、新版に読み込んでください。

## ゲージの表示時間

「設定・セーブ」で変更可能。受取・お渡しは通常、2倍速とも「ゆっくり」3.6秒が初期値で、「じっくり」は5.5秒です。「従来」は即受取1.65秒、調理後1.2秒、お渡し1.25秒で、2倍速では半分です。設定は端末内のブラウザに記録します。負荷やバックグラウンド化で実際の所要時間は延びる場合があります。

短い移動や調理の表示は、その工程の経過分と残り推定分に合わせて調整。通常で2.4秒、じっくりで3.8秒を目安にしています。2倍速ではこの目安を70%にします。交通待ちは最初の表示に余裕を持たせます。終了時刻が不明な待機の帯はゆっくり流れます。新しいゲーム内分や手動確認は追加していません。

## 検証

プロジェクト直下で node build.js、node tests/run.js の順に実行します。tests/reading73.js には設定と受取・お渡しの各速度テストを追加しました。tests/flow.js と tests/review7.js は旧版での再生時間を前提としていたテストの待ち時間上限を延長しました。判定対象と期待値は維持しています。

node tests/compare73a.js で今回の速度比較を再現できます。tests/results/clock73a.json の 073a 行と、旧版で採取済みの clock73.json の 073 行を比較します。3シードの行動を合わせた一日の仮想時計による平均値は通常397.8秒から520.3秒、2倍速260.5秒から399.5秒、スキップ中心68.9秒で変化なし。11時出発、19時以降に直帰。人の実測ではありません。

reference に0.1〜0.7.3の旧ゲームHTMLを収録。旧版の全ソースは各版の配布パッケージに保管しています。今回のZIPは開発用で、テスト、ビルド、各版のHTML比較用です。

## Mac / Windows 開発

Node.js 22.22.2 を推奨（Mac で検証済み）。Git とブラウザを使用します。npm install やDB、外部サーバーは不要です。

リポジトリ直下で実行（macOS のターミナルと Windows PowerShell 共通）。

```sh
node --version
node build.js
node tests/run.js
```

生成された dist/index.html をブラウザで開けば、オフラインでプレイできます。Windows では PowerShell から `Start-Process .\dist\index.html`、Mac では `open dist/index.html` でも起動できます。

reference の旧版ソース・試遊セーブ・HTML と tests/results の一部は互換性・ゲームバランス検証に使う固定入力です。実際のプレイデータは含めません。旧版の報告書用画像、全計測ログ、旧配布ZIPなどは従来の成果物に保管し、この開発リポジトリには含めません。過去の報告書を再生成する場合には、その版の成果物を使ってください。

### セーブの移行

ゲーム内の「設定・セーブ」で JSON を書き出し、別PCに個別転送してから、移行先の「JSON 読み込み」で復元します。読み込み前には移行先の進行中データを別途保存してください。ブラウザの localStorage は Git では同期されません。ゲーム設定の一部はブラウザにのみ保存されるため、新しいPCで再設定してください。書き出した実プレイのJSONはGit管理対象外の saves/ などに保管します。

## 開発室の運用

[共通ルール](AGENTS.md) と [引き継ぎ・報告書式](HANDOFF.md) を参照してください。[各室向け文書](docs/rooms) は確定後の担当フォルダーに反映するための原稿です。ゲーム本体の版とルールの版は別に管理します。
