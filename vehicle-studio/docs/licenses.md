# 資料台帳・利用条件・標識の考証

## 0.4-Rで追加した資料

| 対象 | 参照・制作・収録範囲 |
|---|---|
| 提供ZIPのWebP 4枚 | バス2、鉄道1、航空機1。撮影者・写真の再配布許諾は未確定。個人確認用比較帳で照合。配布ZIP・Gitには自作モデルの描画画像を収録する。 |
| 十勝バス | 1601号車と提供写真で一致する部分を照合し、異なる車両の灯体を識別。表記・架空プレート・表示器は独自描画。図案・写真・車体出典は[バス台帳](../transit/bus.md)。 |
| キハ261系・JR北海道 | 塗色変更発表と提供写真を外形・配色の参考に使用。新旧塗装を独自の材質・形状で制作。公式資料・列車写真の再配布条件と来歴は[鉄道台帳](../transit/rail.md)。 |
| 南武線シミュレーター | 依頼者から制作者による流用許可の申告あり。参照車両を私的な同条件比較に使用。参照GLB・画像・音源は配布物・Gitに含めない。照明・材質の調査内容と直接利用の範囲は[鉄道台帳](../transit/rail.md)。 |
| AIRDO・Boeing | 寸法・地上高・運航機材と配色を照合し三次元形状を制作。機体写真・ロゴ図版・キャラクター美術を配布物に収録していない。[航空機台帳](../transit/air.md) |

環境マップは実行時に独自生成する。車体テクスチャは生成器内の図形・文字・模様で制作し、GLBおよび編集用Blenderファイルに格納する。PCX・GYRO CANOPYの個人利用版とGit版の標章の扱いは承認記録に準ずる。

確認日 2026年12月30日。モデルは個人の開発・試遊を想定。メーカーの公認や一般配布・商用利用の許諾を示すものではない。

## 0.3で追加した資料

| 参照元 | 使用箇所と取扱い |
|---|---|
| ユーザー提供の2点、GYRO CANOPYデカールと車上写真 | 黒と橙の字形を gyro-decal.js に描き起こし、コックピットと計器を gyro-cockpit.js の形状として制作。撮影日・撮影者・第三者への配布許可は不明。私的比較版だけに提供画像を配置 |
| [Honda 4ストローク世代](https://global.honda/jp/news/2017/2170822-gyro.html)・[カタログ](https://www.honda.co.jp/GYRO/cq_img/gyro_canopy_catalog.pdf) | 基準モデル、外観と主要諸元。画像の再収録なし。[外装台帳](gyro.md)・[計器の資料](gyro-cockpit.md) |
| [Hondaの機構説明](https://global.honda/jp/news/1993/2930407.html) | 動力部と車体の連結、旋回時の後輪差の考え方。旧世代の説明から機構概念だけを参照 |
| [川崎市のミニカー区分と標識色](https://www.city.kawasaki.jp/530/page/0000175761.html) | 49 cm³、輪距520 mmを試作。架空の川崎市 み 8316。書体、かな、ボルトや保険標章は表現用に設定。実際の交付番号・車両登録条件の保証なし |
| [GitHubのファイルサイズ上限](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) | 通常Gitで100 MiB超は不可。Git LFSの利用は管理室の確定方針に従う |

完成車の外部モデル、GitHub上の第三者車体コード、音源、公式写真の画素や映像は流用していない。既存自作モデル、手続き生成する表皮と部品、デカール・銘板を別管理する。Honda商標、デカールや参考写真の一般公開・商用利用・再配布許諾は未取得。ロゴが焼き込まれた車体ファイル、画面記録も未処理のままGitに送らない。公開前には権利処理または表示素材の交換と再出力が必要。

## 0.2から引き継いだ提供資料と実装箇所

| 添付ZIPの画像 | 参照した特徴 | 本作での扱い |
|---|---|---|
| 01-DURVAN-Exterior.png | 4方向の外装、窓帯と後部小窓、前後灯火、ガンメタの稜線 | 断面、窓開口、樹脂、バンパー等を立体化。前後の黒い意匠プレートは依頼の事業用仕様を優先 |
| 02-DURVAN-Interior.png | 前席・中央・ステアリング近接・荷室の4構図 | ナビ図、布・革、スイッチ、ロゴを生成。室内全景と走行時の目線は別々に設定 |
| 03-PCX-Logo.webp | 専用文字の傾き、細い払い、Xの交差 | 輪郭を描き起こし。側面両側・メーター下とも125の付記を省く |
| 04-HONDA-Wing-Logo.webp | 羽根、隙間、基部、HONDAの字形 | 中央の銀色レリーフと他の銘板を独立形状で作成 |
| 05-PCX-Cockpit.webp | 緑の方向表示、ワイド液晶の表示配列、スイッチ、タンク、ハンドル | 可動計器と3D部品の配置を照合。[PCXの公式写真と映像の記録](pcx.md)を参照 |
| 06-PCX-Pink-Plate.webp | 桃色板の肩の切り落とし・縁・ボルト・ステッカー | 写真とは別の架空番号。色、書体、縁、ステッカーは独自に作図 |
| 07-DURVAN-Black-Plate.webp | 黒地、黄文字、上下の組み方 | 地域・用途記号・番号は下記に差し替え |

添付の原データには第三者の素材を外部に再配布できることを示す使用許諾書がなかった。[Hondaのウェブサイト利用条件](https://www.honda.co.jp/legal/)と[ブランド利用案内](https://www.honda.co.jp/license/brands/)も確認。メーカーのロゴファイルや写真をダウンロードして試遊版へ貼り付ける方法は採用していない。提供資料の輪郭を基に作った立体マークにも商標等の権利が関係するため、公開利用時の権利処理は未完了。試遊HTML、ソースZIP、GLB、Blenderには添付写真・完成予想図そのものを収録していない。参考画像とレンダーを並べた個人確認用の4枚は専用フォルダーと旧版の別ZIPに限定。0.3には含めない。

## 番号の選定

- DURVAN は前席2名と平床の積載空間を持つ初期仕様を事業用軽貨物と仮定。[軽自動車検査協会の分類・かな・色の説明](https://www.keikenkyo.or.jp/information/knowledge/plate_number.html)で貨物の4系、営業用「り」「れ」、黒地・黄文字を確認。[国土交通省の標識例](https://www.mlit.go.jp/jidosha/content/001745220.pdf)にも480と「り」の組合せがある。これを踏まえて **川崎 480 り 37-26** を前後に設定。地域とかなの組合せが実際にどの時期に払い出されたかの照会はしていない。
- PCX は国内8BJ-JK05、124 cm³・9.2 kWを想定。[川崎市の原付登録案内](https://www.city.kawasaki.jp/230/page/0000183332.html)と[市の区分案内](https://www.city.kawasaki.jp/templates/faq/530/0000138829.html)、添付06を参照し、桃色・黒文字の **川崎市 す 5627** を設定。図柄、肩の切り落とし、書体、保険ステッカーは例示で、川崎市が実際に交付する現物の厳密な複製ではない。
- 番号は創作であり、実在車の登録番号から採取していない。偶然の一致は排除できない。実車用の標識や登録申請用資料としては使用できない。

## 使用した基盤

- [Three.js r160](https://github.com/mrdoob/three.js/tree/r160) は [MIT](../vendor/LICENSE-three.txt)。試遊HTMLにも通知文を埋め込んだ。外部車両モデル、第三者のテクスチャ、フォントファイル、音楽は含まない。文字表示に端末のフォントを使用。
- 検査・記録には [Blender](https://www.blender.org/)、[glTF Validator](https://github.com/KhronosGroup/glTF-Validator)、[Playwright](https://playwright.dev/)、[FFmpeg](https://ffmpeg.org/)、esbuild、Markedを使用。開発ツールの実行環境は同梱していない。
- 市街地の検証画像と別添動画はREAL CITY 0.2.2 Signsの画面。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)、[国土地理院・標高タイル](https://maps.gsi.go.jp/development/ichiran.html)加工、川崎市・国土交通省 [PLATEAU川崎市2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022)加工 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。都市データ、店舗の看板、駅舎等の都市用モデルは車両の試遊版には同梱していない。


## 承認原本の標章照合と復元

| 標章 | 照合元と判定 | Git版 |
|---|---|---|
| Hondaウイング | 提供資料04を元にした承認原本の5本の羽形、下部のHONDA文字、全体の縦横比を [File:Honda Logo.svg](https://commons.wikimedia.org/wiki/File:Honda_Logo.svg) と照合。Honda Motor Co., Ltd.、2017年版のベクトル化 Юкатан。ページの表示はPD-textlogo・Trademarked | 承認原本の輪郭・材質・位置でPCXとGYROのハンドルに復元 |
| HONDA文字 | 同じ資料04の下段の5文字とO・D・Aの抜き。上記二輪用標章の文字部分、および [File:Honda logo.svg](https://commons.wikimedia.org/wiki/File:Honda_logo.svg) の横長の文字図案に対応。後者の作者表示はTTTNIS。PD-textlogo・Trademarked | PCX前部・駆動部・後部に復元 |
| PCX専用ロゴ | 資料03の斜体の3文字、Xの交差。市販部品・ベクター配布例はあるが同じ図案のWikiファイルページと利用条件を特定できず | 左右カウルと液晶周辺は保留 |
| GYRO CANOPYデカール | 提供写真の黒CANOPY・橙GYROと原本のデカール生成器を照合。[CommonsのHonda Gyro分類](https://commons.wikimedia.org/wiki/Category:Honda_Gyro)には車体写真がある。該当デカール自体の利用条件は特定できず | 左右デカールは保留 |

復元した形状の直接の出典は提供資料から描き起こした承認版 badges-pcx.js。WikiのSVGは図案と掲載条件の照合に使用した。提供画像の取得元URL・バイト単位の同一性は未確認。PD-textlogoは掲載者の著作権上の分類。商標の注記は引き続き適用される。Privateプロジェクト内の実車識別に使用。

## PCX専用ロゴ・GYRO CANOPYデカールの再配布調査

**判断：保留。** ユーザーの指定により、両図案はローカルの個人試遊用の承認原本に保全する。GitHub版での復元は、同じ図案をモデルに組み込み、GLB・Blender原稿・試遊用HTMLとして第三者に配布できる条件を確認できた時点で再検討する。保管先は共通作業フォルダー内の `outputs/VEHICLE-STUDIO-0.3-Approval/original/`。

| 対象 | Commons以外で確認した出典と利用条件 |
|---|---|
| PCX専用ロゴ | 2025年型PCX125の部品資料にエンブレムの掲載がある。VectorSeekのロゴ配布ページは個人・編集・識別目的を掲げている。掲載データと提供資料03の輪郭の同一性、および車両モデルに組み込んで再配布できる条件は未確認。[2025年型の部品資料](https://www.hondastore.fr/en/eclates/pcx-125-2025/marque-embleme-f-48.html) ／ [VectorSeekの配布条件](https://vectorseek.com/vector_logo/honda-pcx-logo-vector/) |
| GYRO CANOPYデカール | Honda公式カタログはGYRO CANOPYを本田技研工業の登録商標と記載している。Webikeにはゼネラルステッカー製の同名ステッカーがHonda公式ライセンス商品として掲載されている。掲載資料で確認できた許諾範囲は現物商品に関するもの。提供画像の黒・橙の図案をデジタルモデルに組み込んで再配布する条件は未確認。[Honda公式カタログ8頁](https://www.honda.co.jp/GYRO/cq_img/gyro_canopy_catalog.pdf#page=8) ／ [商品掲載情報](https://www.webike.net/md/6274/tab/parts/bm/1105/br/2820/) |

Hondaの国内窓口は、ゲームへの車両・製品の登場を商品化ライセンスの相談例としている。今回確認した公開資料の範囲では、本プロジェクトに両図案の再配布を認める記載は確認できなかった。[Honda ブランド・デザイン活用](https://www.honda.co.jp/license/brands/)

## 0.4 公共交通の参照資料と利用範囲

3モデルの形状・塗装用材質・表示器・部品は本作で生成。写真・事業者支給のロゴや南武線の車体モデルをパッケージには含まない。運行者名は通常活字。固有意匠・一般公開・商用利用の条件は事業者別に確認する。撮影資料と推定箇所、南武線の参照ファイル・版は [十勝バス](../transit/bus.md)、[JR北海道・南武線](../transit/rail.md)、[AIRDO](../transit/air.md) に記録。比較ギャラリーは自作レンダーと原典リンクで構成する。
