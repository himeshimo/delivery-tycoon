# 十勝 0.1.6　描画エンジンの移行記録

運転席では **45 柏林台・国道38号案内** で架線と道路の明暗を、**2 札内北栄町** で足元と樹木を、**13 稲田・バーガーキング** でガラス越しの奥行きを確認できる。駅の改札付近は **56**。標準表示はGPUで露出を計算する。外から構内へ視点を移すと露出を合わせ直し、走行中は徐々に明るさを変える。

## どの処理が映像を作るか

[川崎版の移行方針](https://github.com/himeshimo/delivery-tycoon/blob/c6ff506b6b589a646cc9164d744ce4d0a72be074/real-city-kawasaki/docs/fusion24.md)に合わせ、既存の地理と施設の編集原本を保ち、南武線シミュレーターの処理を接続した。十勝の標準画面では旧版の単一光源・空・直接描画ループを置換。南武線の主プログラムから描画の初期化とフレーム制御を抜き出し、下記の表示系を経由して全景を描画する。アプリケーション全体の移植は行っていない。

| 原典 | 動作経路・編集先 | 変更理由 |
|---|---|---|
| app/loading.js | [起動処理](../src/engine16/loading.js) の painted、show、stage、gradually を使用。索引、DEM、施設組立、描画準備、初回描画を分けて進行率を表示 | 大きな固定施設の初生成を走行前へ移した。進行率は工程ごとの目安 |
| app/main.js | [描画制御](https://github.com/himeshimo/delivery-tycoon/blob/13c15eff9e55d64eccf490184b0639589e6a0615/real-city-tokachi/src/engine16/main.js) はシーン、カメラ、WebGLRenderer、光源、Post の初期化、画質段階、サイズ変更、事前コンパイル、setAnimationLoop、経過時間、太陽の座標変換と描画順を抽出・改変 | 走行主体は道路。列車位置を原点に沿線を回転させる処理を外し、十勝のワールド座標でカメラを動かす。停止時は必要なフレームだけ描画 |
| app/light.js・surface.js | [光源](../src/engine16/light.js) で SUN_AT、空の雲・太陽、霞、環境反射の事前計算、setupLight、材質の登録、分割影を直接使用 | 4段から近・中・遠の3段へ調整。36、132、455 mの分割を採用。約3 mの移動・約4.9度の回転・視野変更・近景更新等で影と変換を同期。日高山脈側の稜線は推定。地表材質には別に天空光を追加 |
| app/post.js | [Post](../src/engine16/post.js) は奥行きからの陰と照り返し、輝度測定、露出追従、5段のにじみ、AgX、粒状感を含むクラスを使用 | オフライン用の名前空間で囲み、川のステンシル用途を外して深度テクスチャに変更。運転席の計器は最後に別カメラで重ねる |
| Three.js | [r160追加部品](../src/vendor/addons160.js) の FullScreenQuad、CSM、CSMFrustum、CSMShader | 既存のr160を維持。インポートをまとめ、影を切った時に同じ太陽を重ねない分岐を追加 |

[カメラ](../src/view.js)の初期化後、[入力](../src/ui.js) → [区画](../src/world.js) → engine16.render の順で実行する。force 付きの撮影は全区画の完成を待つ。試遊のジャンプは現在地周辺の区画を先に完成し、遠景を距離順で追加する。地上は中心が232 m以内にある区画、俯瞰は高さに応じて305～720 m以内の区画を最初に作る。再訪用には完成した近景・中景を区画IDと詳細度で識別し、最大48区画、専用の頂点・インデックス・インスタンス配列合計96 MiBを上限とする。共有テクスチャ・GPU内部領域等を含む総使用量の上限ではない。

看板は512×128画素単位で2048四方のシートに追加する。初回と大きな追記は全転送、以降は表示時に追加範囲だけをGPUへ転送する。縮小表示用のミップマップ生成は残る。地理の変更を伴わないため、測地入力JSONは0.1.5とのバイト一致で確認できる。

## 移行範囲の境界

- 南武線の City と TownLight は沿線専用の圧縮区画、Blenderで焼いた地点別の明度、駅固有の室内座標、外部取得を前提にする。十勝は国土地理院の建物外形、DEM、既存の駅構内、道路と根室本線の立体交差を使う。これらに一致する焼き込み原本がないため、既存の接地マスクと画面の奥行きによる陰を併用した。
- 南武線の列車制御、閉塞、旅客移動、車両固有の音声、関東の地理・駅・線路モデルは対象外。十勝の根室本線は非電化で、車両運転用の距離軸を基に道路を再配置していない。
- 写真の空を外部から読む処理は省いた。南武線の計算式で空と反射を生成し、画面の外から画像を取得しない。WebGL 2 の浮動小数点描画に対応しない場合は直接描画。軽量表示は画素比・範囲を落とし、多段の影と画面仕上げを省く。標準と軽量の切替時には描画プログラムの準備時間が発生する。
- 見え方と再現精度の限界は[実測報告](../検証0.1.6.md)、既存データの出典と使用範囲は[台帳](../ASSETS.md)を参照。

## 参照した入力の照合

制作者許諾のもとで使用した [南武線シミュレーター](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187) の対象ソース。一部抽出・改変を含む。表は取得元ファイル全体を照合するための値で、移植後のハッシュは [MANIFEST.sha256](../MANIFEST.sha256) にある。

| 入力 | SHA-256 |
|---|---|
| [main.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/main.js) | `fce0ef4c08dc623aa31d91aa50433fbe02b448004f623d7118db4d0554d74abc` |
| [light.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/light.js) | `de1b3a1ed85bd14da0f2645b5323030034f71e89179d63b371e5a31f90ec539a` |
| [post.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/post.js) | `3880c08bbe953328d9f6b355878244fcb402ca2d152283ef92f62d796865ec86` |
| [loading.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/loading.js) | `651659d7e28207c28e1dfedf33ca02a02009a9e0e8f65f4f5be046006cc05baa` |
| [surface.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/surface.js) | `7b2adeb13af91535e86a328953b7ecd165e045881fdc3200ebfae2bab99b557d` |
| [fronts.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/fronts.js) | `94022bdec74d1e06c8a88dec303a762f1f192fa0ffebfe69de45dfa624ca1f70` |
| [shops.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/shops.js) | `8a22e325eed18e8567a855dfdb4753de7f7de617f9a7bbb0f8136c78cca2d7f1` |
| [props.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/props.js) | `2247fa8be7c0c2ee35f3f6501546bb625beaf2c6edc368706399956fa9b082f5` |
| [grass.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/grass.js) | `68c7dc13147a2e533bc7d47bb56fa3a49c53f1e4ebed711ffa5ce638deb8d698` |
| [utility.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/utility.js) | `28c451146d6d3376a8dd00463eb75d041c5186705d88af1e5136038be032db5a` |
| [ground.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/ground.js) | `fcc78b304a14d63aa2a26e47c114ce968add697cf2c61a2d9650468d9dcef0a4` |
