# REAL CITY 川崎 0.3　自動改札機・券売機・精算機

[駅設備の生成](../engine/station-kit03.js) → [立体形状・制御・合成音](../engine/wickets03.js) → [単体試験](../tools/wickets03.cjs)

## 採用した実装と範囲

Himeyama 氏の[南武線シミュレーター固定版](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187/app)から移植した。コミットは `f55cace443171e3b6fa390d719c99397c9f08187`。使用したソースは移植前に同版の Git ツリーと blob ID を照合した。下表にはその先頭12桁を示す。

|出典|blob ID|採用部分と変更|
|---|---|---|
|[wickets.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/wickets.js)|`fe28d592f206`|筐体の輪郭、ステンレス枠、読取面、切符投入口、LED、注意ステッカー、可動扉と扉識別用の三角形を移植。1通路単位で並べられるように分離。番号札を12番まで拡張。読取結果に合わせてその通路の手前の表示面だけを切り替える。|
|[passage.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/passage.js)|`3ed7b5efb5fb`|`Turnstiles` の扉抽出、タッチ位置と速度の判定、羽根の回転と法線更新を移植。通路中央を0にしても左右の扉が同じ組になるよう丸めを変更。前後の進行方向、カード可否、位置補正、通過件数、引き返しの処理を追加。|
|[sellers.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/sellers.js)|`4fba39c3bd95`|券売機の5点断面、投入・受取口の凹み、ボタン、点字、画面など `one` と `draw` を移植。正面を +Z に回転。券売・精算の別と会社に応じた画面、発券の短いアニメーションを追加。|
|[shukugawara.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/shukugawara.js#L96-L105)|`113be2167995`|`machine` の小田急用4行×4列の色付きボタンを上記の斜面に合わせて拡大。小田急線・PASMOの文字を追加。|
|[sound.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/sound.js#L303-L330)|`8c91394a9ef3`|拒否音に `tap(false)` の392 Hzと倍音、立ち上がり・減衰処理を転用。通過許可音と発券・精算音は独自の Web Audio 合成。|

[宿河原](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/shukugawara.js#L167-L188)、[JR登戸](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/noborito-inside.js#L145-L165)、[小田急登戸](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/noborito-inside.js#L362-L385)、[向ヶ丘遊園](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/yuen.js)、[川崎・北改札の精算機](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/kawasaki-north.js#L71-L74)も確認した。上流でも券売・精算に共通の機器を使う箇所がある。川崎版の配置は [fittings03.js](../engine/fittings03.js) が既存駅舎ごとに調整し、この部品には地名、緯度経度、改札数を持たせない。上流の設置数や実機の機種をそのまま保証するものではない。

許可範囲は依頼者が取得済みと申告した制作者の開発利用・改変許可に従う。第三者への頒布とリポジトリの公開には別途確認が必要。上流で参照した写真、音源、MIDI、標章画像、フォントファイルの追加収録はない。Suica・PASMO等は機器表示に使う名称のみ。図形と文字の描画はローカルの Canvas 2D と端末のフォント、立体形状は同梱の [Three.js](../vendor/LICENSE-three.txt) を使う。[素材台帳](ASSET-REGISTER.md) も参照。

## 寸法と取付

- 単位は m。原点は床面の中央。Y は上。+Z は機械の正面、改札の外。入場は +Z から −Z。
- 改札は1通路につき左右に幅0.175ずつの筐体があり、全長1.60、上端は約1.011。標準通路は内幅0.55、外幅0.90。幅広通路は内幅0.90、外幅1.25。改札機の端のステッカーは約1.5 mm 飛び出す。
- 券売機・精算機は幅0.72、高さ1.87、奥行0.36。受け皿の縁はさらに約0.013前に出る。幅は上流の写真からの推定。精算機の表示、操作音、機器の色、券面、画面の運賃例とボタンはゲーム用の近似。運賃計算、利用履歴、現金決済、IC残高の処理はない。
- 改札の筐体形状と2種の通路幅には上流の寸法を使用。実際の各駅の機種や設置位置、読取表示、効果音は現地の実測・録音をしていない。JR向けに黒色の切符併用と緑色のIC専用、小田急向けにステンレスと灰色の扉を用意した。

## 組み込み

`const kit = window.Wickets03(THREE)` を1つ作る。`kit.gate({operator:'jr',wide:true,number:1,direction:0,cards:false})`、`kit.machine({operator:'odakyu',kind:'ticket'})` が `group`、`size`（幅・高さ・奥行）、`update`、`stats`、`dispose` を返す。 `kind:'fare'` が精算機。JRのIC専用改札には `cards:true` を渡す。資源は通路間で共有し、`kit.dispose()` で一括解放する。

- `direction` は0で両方向、1で入場のみ、−1で出場のみ。`gate.update(dt,{x,z,valid:true,volume:0})` に経過秒と改札ローカルの歩行者位置を渡し、返却された `x,z` を適用する。階の判定は配置側で行う。歩行者が離れたら `gate.update(dt)` を呼んで扉を閉じる。
- タッチは筐体端から約0.28以内へ進んだとき。開閉は0.16秒。`event` は `accepted`、`denied`、`passed` または `null`。許可後に反対側の端を越えて初めて `passed` が増える。`valid:false` はテスト用の無効カード。拒否時は閉扉し筐体の手前で止める。
- `machine.use({volume:.25})` で発券または精算の演出を開始。`machine.update(dt)` で受取口の紙片が動く。演出中の二重実行を抑制。音声はユーザーの操作で `kit.unlock()` を呼び出した後、`volume` に0〜1の値を指定して鳴らす。

## 試験

モジュール直下から `node tools/wickets03.cjs` を実行。Windowsの Node.js と同梱 Three.js r160 で、歩行3 m/s、20・60・120 Hz の全144ケースに合格。2社 × 2幅 × 3方向設定 × 有効・無効 × 往復方向 × 3更新頻度。途中での引き返し、出口直後の逆行、隣接筐体との境界、片側のみの表示切替と復帰、2社×2機種、連打抑止、資源の解放も確認した。

この試験は実際の Three.js ジオメトリーと制御を使用し、Canvas・音声は呼び出しを記録する代役を使う。描画品質や実機スピーカーの音質、地図上の動線はこの試験の対象外。
