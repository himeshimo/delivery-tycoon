# 0.5-R 外装資料台帳

画像は実車と形状・配置を照合するために使用した。配布ZIPとGitには撮影画像・企業提供プレビュー・それらを切り出した素材を含めていない。下表の著作物表示は添付資料の各掲載元に対応する。車体名称・事業者名・商標について、掲載元の写真ライセンスから事業者の公認や標章利用許諾を推定しない。

|参照車両・資料|撮影者／掲載元・表示条件|用途|
|---|---|---|
|[S-3469 front-door-side](https://w.atwiki.jp/busphoto/pages/10266.html)|Rのバスフォト（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[S-3470 same-type](https://w.atwiki.jp/busphoto/pages/10275.html)|Rのバスフォト（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[AO1622 front-door-side](https://w.atwiki.jp/busphoto/pages/5659.html)|Rのバスフォト（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[AO1622 rear-offside](https://w.atwiki.jp/busphoto/pages/5659.html)|Rのバスフォト（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[C9370 standard-livery other-vehicle](https://buslineup.blog.fc2.com/blog-entry-990.html)|BUS LINE UP（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[F9377 2024 front](https://chofu-busfan.hatenablog.jp/entry/odakyuFajista)|撮影地不足な調布のバスオタ日誌（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[F9377 2026 wrapped geometry-only](https://njfan.sub.jp/album/03/odakyu-16-f9377.html)|路線バス車両アルバム・まさる（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[60 door-side](https://trans5885.livedoor.blog/archives/19991483.html)|trans5885（利用条件未確認・個人参照のみ）|個人照合・形状参照|
|[60 offside](https://days1980.com/vehicle/extra/coloring/c6-1.html)|釧オロ（撮影）、バスのカラーリング掲載。利用条件未確認・個人参照のみ|個人照合・形状参照|
|[JA322J left taxi](https://commons.wikimedia.org/wiki/File:Boeing_737-846_%E2%80%98JA322J%E2%80%99_Japan_Air_Lines_(32666483227).jpg)|Alan Wilson / CC BY-SA 2.0 https://creativecommons.org/licenses/by-sa/2.0/（検索取得の縮小表示）|個人照合・形状参照|
|[JA322J right flight](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Boeing_737-800_(JA322J)_at_Tokyo_Haneda_Airport.jpg)|Masahiro TAKAGI / CC BY 2.0 https://creativecommons.org/licenses/by/2.0/（検索取得の縮小表示）|個人照合・形状参照|
|[JAL official emblem reference](https://press.jal.co.jp/en/release/201704/004272.html)|日本航空・公式プレスリリース（個人参照のみ、商標等の使用条件確認）|個人照合・形状参照|
|[JAL wordmark reference](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Wordmark_(2011).svg)|Japan Airlines / Commons PD-textlogo 表示、商標等別途。PNGプレビュー。|個人照合・形状参照|
|[ANA wordmark reference](https://commons.wikimedia.org/wiki/File:All_Nippon_Airways_Logo.svg)|All Nippon Airways Co., Ltd. / Commons PD-textlogo 表示、商標等別途。PNGプレビュー。|個人照合・形状参照|
|[JA75AN right side](https://commons.wikimedia.org/wiki/File:JA75AN_ANA_Haneda_Airport_30-5-2026_-_1.jpg)|BWard 1997 / CC BY 4.0 https://creativecommons.org/licenses/by/4.0/（検索取得の縮小表示）|個人照合・形状参照|
|[JA75AN right touchdown](https://commons.wikimedia.org/wiki/File:JA75AN_ANA_Haneda_Airport_30-5-2026.jpg)|BWard 1997 / CC BY 4.0 https://creativecommons.org/licenses/by/4.0/（検索取得の縮小表示）|個人照合・形状参照|
|[JA89AN left side](https://dreamliner.hatenadiary.jp/entry/2022/08/27/NH375)|航空三昧（利用条件未確認・個人参照のみ）|個人照合・形状参照|

## モデルへの反映

- JAL胴体とANA胴体・尾翼の配布用文字は個別の輪郭をコードで作図した。JAL尾翼の配布意匠は赤い円とJAL文字。公式鶴丸は個人の比較用に選択できる。国旗、登録文字、細線は独立した層として作図。
- バスの社名は現車の位置を参考に新たに組版した。川崎市章は配布用に文字で代替。拓殖の復刻旧社紋は輪郭を特定できず仮表記。企業の現行ロゴと旧車体標章は別資料として扱う。広告、図柄ナンバーの記念模様、交通系カードロゴは省略。
- 個人確認版は利用者が提供した別ZIPからJAL公式図の鶴丸の赤画素、JALとANAの胴体文字、川崎市章を背景透過してローカル表示する。参照写真の投影は行わない。付属素材の外部配布や公式ベクターの同一性は確認していない。
- ロゴ資料の追加掲載先は [JAL広報](https://press.jal.co.jp/en/release/201704/004272.html)、[JAL文字](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Wordmark_(2011).svg)、[ANA文字](https://commons.wikimedia.org/wiki/File:All_Nippon_Airways_Logo.svg)、[東急](https://tokyu.bus-location.jp/)、[小田急掲載資料](https://weekly.ascii.jp/elem/000/004/121/4121364/)、[拓殖公式ショップ](https://takubus.official.ec/)。
- 車番とは別に川崎21-25、東急45-56、小田急20-01、拓殖・・60を表示。東急は特別仕様の白系の地色を採用。照合先は [川崎](https://dt50tr235.blog.fc2.com/?cat=2)、[東急](https://w.atwiki.jp/busphoto/pages/5659.html)、[小田急](https://njfan.sub.jp/album/03/odakyu-16-f9377.html)、[拓殖](https://dt50tr235.blog.fc2.com/?cat=254)。
- 小田急の型式接頭記号は上記の個体記事と添付資料で相違する。軸距5.30 mのLV290N1短尺を保持し、登録情報のQDG/QKGは要確認。照合資料は [日本自動車工業会の型式表](https://www.jama.or.jp/operation/maintenance/frame_number/pdf/2017/2017_chassis_isuzu.pdf)。

- JAL：鶴丸・正式ワードマーク（公式資料）　[参照ファイル掲載元](https://press.jal.co.jp/en/release/201704/004272.html)。提供見本は個人参照用。
- JAL：鶴丸＋ワードマーク（公式・透過）　[参照ファイル掲載元](https://www.jal.com/ja/philosophy-vision/brand/logo/)。提供見本は個人参照用。
- JAL：JAPAN AIRLINES ワードマーク　[参照ファイル掲載元](https://commons.wikimedia.org/wiki/File:Japan_Airlines_Wordmark_(2011).svg)。提供見本は個人参照用。
- JAL：3文字のワードマーク　[参照ファイル掲載元](https://commons.wikimedia.org/wiki/File:Japan_Airlines_%E2%80%9DJAL%22_Wordmark_(2011).svg)。提供見本は個人参照用。
- ANA：青・水色の正式ロゴ　[参照ファイル掲載元](https://commons.wikimedia.org/wiki/File:All_Nippon_Airways_Logo.svg)。提供見本は個人参照用。
- ANA：Inspiration of JAPAN 横組み　[参照ファイル掲載元](https://commons.wikimedia.org/wiki/File:ANA_logo_Horizontal_%22Inspiration_of_JAPAN%22_variant.svg)。提供見本は個人参照用。
- 川崎市：市章　[参照ファイル掲載元](https://commons.wikimedia.org/wiki/File:神奈川県川崎市市章.svg)。提供見本は個人参照用。
- 東急バス：企業標章　[参照ファイル掲載元](https://tokyu.bus-location.jp/blsys/navi?EID=nt&RAMK=180&SCT=1&VID=rtl)。提供見本は個人参照用。
- 小田急バス：企業標章　[参照ファイル掲載元](https://weekly.ascii.jp/elem/000/004/121/4121364/)。提供見本は個人参照用。
- 北海道拓殖バス：現行企業標章　[参照ファイル掲載元](https://takubus.official.ec/)。提供見本は個人参照用。
