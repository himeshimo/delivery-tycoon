# 川崎 0.3 ｜ 南武線・小田急線の車両統合

## 直接採用と権利の扱い

固定版は Himeyama 制作の [南武線シミュレーター @ f55cace443171e3b6fa390d719c99397c9f08187](https://github.com/Himeyama/nambu-simulator/tree/f55cace443171e3b6fa390d719c99397c9f08187)。ユーザーから申告された制作者の流用許可に基づき、川崎版の私的開発と個人試遊用に採用した。一般向け再配布を許すライセンスは確認していない。公開前には改変コード、派生メッシュ、配布用 HTML、比較画像・映像も含めて再確認し、許可範囲を超えるものを除外または差し替える。出典表示は「Himeyama / 南武線シミュレーター、車両モデル・描画処理を改変」。鉄道会社による公式モデルではない。既存地図の条件は [出典台帳](licenses.md) を参照。

|原典と Git blob|採用と改変内容|
|---|---|
|[e233-nambu-6cars.glb](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/e233-nambu-6cars.glb) `b40062a442eb8c40a95068b793bd13c83149cef6`|先頭車、中間車、台車、集電装置を読み込み、座席・つり革を含む内装、車体、窓、行先表示面、前照灯、尾灯に分けた。メタデータの生成元は `e233-nambu build.mjs`。Himeyama 名義の [初出](https://github.com/Himeyama/nambu-simulator/commit/0f0b1eba7b1d97a74543bffa1f271e90e207d6b7) と [内装更新](https://github.com/Himeyama/nambu-simulator/commit/35760c395140d4ac9ca3262a1a325dbc2c853e7f) を確認。|
|[odakyu-4000.glb](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/odakyu-4000.glb) `a0b776e77bcc2d4d5bf3a14dd627eefc52d6a734`|同じ部位を変換し、青帯と貫通扉の外形を保持。生成元は `odakyu-4000 build_odakyu_train.py`。Himeyama 名義の [初出](https://github.com/Himeyama/nambu-simulator/commit/c6f5ab7d3f188cd0b33a981d2a8806b96bb87e40) と上記の内装更新を確認。[制作者の生成コード](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/scripts/build_odakyu_train.py) には E233 からの変換、前面比率を Commons の写真「Odakyu 4000 Zushi 20070522」で推定したことが記載されている。この写真は取得、同梱していない。|
|[app/e233.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/e233.js) `57221c34c4c4f7cb3514aa27bcb502f6b56d041e`|部品ごとの InstancedMesh の確保、フレーム単位の個数初期化、行列書き込み、更新通知を [rail03.js](../engine/rail03.js) に移植。容量を実編成長とし、既存の車体行列を入力に変更。前後の灯具を別に管理。|
|[app/trains.js](https://github.com/Himeyama/nambu-simulator/blob/f55cace443171e3b6fa390d719c99397c9f08187/app/trains.js) `13e38d92f11c0eb4cfe6961d49f342aeec12b7ad`|行先表示を描く `destination` を改変。各駅停車の文字と「立川」「新宿」を端末の書体で描画する。|

モデルは Himeyama 名義の履歴、生成元メタデータ、制作者の変換手順から自作と判断した。第三者の写真、フォントファイル、元の埋め込み画像や車番テクスチャ、原本 GLB は派生データに含めない。原作者以外の権利の有無を網羅的に保証するものではない。既存の Three.js を使用し、新たなランタイム依存はない。

## 座標・運行・負荷

- [railway.js](../railway.js) が保持する路線、停止位置、速度、時計、踏切、信号と車両位置を維持。描画だけを運行更新後に同期する。南武線は6両、小田急は10両。既存の路線端ではまだ進入していない車両を除外する。
- Y 軸が上。原典の先頭はローカル +Z、川崎は −Z。後尾だけを除き Y 軸で半回転させた。車両中心間隔は既存の20 m。台車は川崎の旋回行列に従う。
- ホームとの干渉を抑えるため南武線の横幅を 0.964 倍に補正した。突起を含む描画幅は約 2.95 m、小田急は約 2.88 m。集電舟を 5.03 m に合わせるため 53 mm 上げた。集電装置は南武線の2・4両目、小田急の2・5・8両目。これらは描画上の推定で、実車の全形式や全架線の接触を保証しない。
- 詳細表示かつ最寄りの車両中心まで192 m未満で編成を切り替え、218 m以上で戻す。車内は各車両中心から88 m未満、精密台車は編成まで95 m未満で出し、113 m以上で戻す。軽量表示と遠景では旧車両を使用。運行そのものを間引かない。
- 頂点位置は 1/3000 m 刻み、法線は符号付き8ビット、色は8ビット、行先表示の UV と索引は16ビット。重複頂点と同一部品をまとめた。元ファイルの読み込みや外部通信は試遊時に不要。
- この統合は既存の2線に限る。広域地図の全区間への列車運行、車内の乗客、停車時の扉開閉、車両ごとの固有番号、運転台の操作、全駅の保安装置は未実装。停車中の6両・10両は編成全体の描画数であり、手前の設備の陰に隠れる部分がある。

## 再生成と試験

川崎ディレクトリで実行する。配布用ソースの `engine/rail03-data.js` をそのまま使用する場合、取得と再生成は不要。

1. Python 3.9 以降で `python -B tools/rail03.py --fetch`。未取得の2モデルを `work/rail03/` へ保存する。既存原本を同名で置いた場合は `python -B tools/rail03.py` でオフライン再生成。両方の Git blob が上表と一致するときだけ変換する。
2. 出力は24種類の部品、重複除去後162,984三角形、3,861,208 bytes。生成直後の LF 版の SHA-256 は `2bf17361985a5ec49b1bead884d19bfe72590a5b1872c2255b7ed6f2cdac0235`。
3. `node tools/rail03.cjs` で実データを読み、先頭・後尾の向き、車幅、行列、部品数、夜間の車内、軽量・遠距離復帰、非表示、廃棄を試験する。踏切の列車進入と再開放を0.1秒ずつ480フレーム、描画更新前後の運行状態が同一であることも確認。
4. Windows の Edge と Playwright で `node tools/pairs03.cjs <0.2.4-SouthLightのHTML> <0.3のHTML>`。作業用コピーにだけ撮影コードを挿入する。宿河原と小田急登戸で到着直前の合図から5秒分の既存運行処理を進め、停止を検証して撮影する。比較全地点でカメラの位置・視線の各成分を許容差 0.000001、画角と時刻区分を完全一致で照合。出力は `work/v03/pairs/`、`pairs.json`、`REAL-CITY-0.3-Compare.html`。写真は [既存手順](validation24.md) の `work/fusion/air0.jpg`、`air2.jpg`、`air3.jpg` がある場合だけ位置照合用に収録する。素材は [国土地理院の年度別空中写真](aerial.md)（[宿河原](east-source.md) を含む）で、車両や地上外観の同一画角の実写ではない。

5. 動画は Edge・Playwright と FFmpeg、ffprobe を使用する。川崎ディレクトリで `node tools/film03.cjs <0.2.4-SouthLightのHTML> <0.3のHTML>` を実行する。南武線・小田急線の入線、向ヶ丘遊園南口の昼夜、登戸から宿河原方面の運転席の5組を左右に配置し、最後に広域試作区間の武蔵小杉を全画面で収録する。5組は各開始時の位置と向きを照合する。別収録のため車両の進行や人の位置はフレーム単位では同期しない。武蔵小杉は運転席で読み込み待ち区画がゼロになるまで停止し、走行を確認する。出力先は `work/v03/REAL-CITY-0.3-Tour.mp4`（H.264、1440 × 810、30 fps、32.4秒、無音）、`film.json`、`film/`。動画と比較画像は個人試遊と内部検証に限る。
