# REAL CITY 0.2.4　駅名・店舗・ブランド表示台帳

対象は川崎版の駅名板、外壁サイン、店頭、案内盤とそれらの生成器。0.2.3 Detail 1からの継承分を含む。各表の「原本」は非公開リポジトリの `dev/kawasaki` で確認した [基準コミット](https://github.com/himeshimo/delivery-tycoon/commit/56b61c842721ef6e3eaf9709a766f7fba3213571) に固定した。資料欄は以前の調査記録から引き継いだリンクで、掲載継続、店舗の営業、撮影時点、利用許諾の再確認を示さない。

## 全行に適用するクレジットと公開範囲

| 管理項目 | 記録 |
|---|---|
| 作図・モデル | REAL CITY 川崎版。独自に構成した文字・曲線・色帯、立体部材、実行時Canvas、埋込PNGを使用。写真、公式配布ロゴ、フォントファイル、Wikimedia Commonsのロゴ画像は未収録。外部ロゴファイルの元URL・CC区分・PD区分は該当なし。自作部分にCC・PD指定なし。 |
| 表示名・標章 | 表ごとのブランド名・施設名は各権利者に帰属。実在の店・駅の識別用に作った非公式の近似図。運営主体との提携、推奨、協賛を示すものではない。権利の帰属先が不明な旧店も同じ管理区分に含める。 |
| 配置・加工 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の店舗地点・道路等を加工（ODbL 1.0）。[川崎市3D都市モデル 2022年度](https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022) の形状等を加工（CC BY 4.0）。標高・ライブラリも含めて[出典と利用条件](licenses.md)に記載。 |
| 技術の移植 | Himeyama氏「南武線シミュレーター」の [app/shops.js](https://github.com/Himeyama/nambu-simulator/blob/main/app/shops.js) の画像集約・UV処理を広場の3棟に改変適用。高架下と駅の構成も参照。[個別の使用箇所・変更履歴](reuse23.md)を参照。制作者からの制作支援許可は依頼者申告に基づく。各社の標章、写真、外部配布は別管理。 |
| 公開範囲 | 非公開の制作と依頼者の個人試遊を想定。各社からの商標・ロゴ・意匠の使用許可、一般公開、第三者配布、商用利用、再許諾はいずれも未確認。Public化や対外資料への転用は保留。公開対象にする際は許諾範囲を個別に記録するか、該当表示を除外・差し替える。 |

## 駅名板・鉄道案内

[駅看板制作記録](station-signs.md)の写真番号を保持。依頼者提供写真は参照のみで、公開URL、撮影者、撮影日は未確認。方角は同記録が駅施設資料と照合したもの。表示を変更する際は[駅舎の配置](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/stations.js)、[高架下の配置](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js)、[画像集約](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/pack-plates.cjs)、[埋込データ](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/station-art.js)まで照合する。

| ブランド・地点 | Gitの作図原本と識別子 | 既存の参照先・補足 |
|---|---|---|
| 小田急電鉄・向ヶ丘遊園 南口 | [odMetal.svg](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/odMetal.svg) と [odYuen](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/yuen-plate.cjs) | 写真1。銀色の切り文字。[小田急電鉄の駅舎整備資料](https://www.odakyu.jp/news/o5oaa1000001puqw-att/o5oaa1000001pur3.pdf) |
| 小田急電鉄・登戸 デッキ | [odGlass.svg](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/odGlass.svg) と [作図処理](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/odakyu-plates.cjs) | 写真2。駅名・欧文・青系図形。[小田急登戸駅](https://www.odakyu.jp/station/noborito/homeview/) |
| JR東日本・登戸 外壁 | [jrWall](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/jr-plate.cjs) と [stone](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/pack-plates.cjs) | 写真3。緑の標章と白い駅名。[JR東日本 登戸駅](https://www.jreast.co.jp/estation/stations/1212.html) |
| 小田急電鉄・登戸 踏切側 | [odBlue.svg](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/odBlue.svg)、[odBlank.svg](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/odBlank.svg)、[駅名編集器](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/Odakyu-Editor.html) | 写真4。青白の地上入口看板。[小田急登戸駅](https://www.odakyu.jp/station/noborito/homeview/)。別駅用の書き出しも同区分 |
| JR東日本・宿河原 正面 | [jrGable、jrGableBase、jrGableType](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/shuku-plate.cjs) | 写真5。南武線の帯と桜の切妻。[JR東日本 宿河原駅](https://www.jreast.co.jp/estation/stations/839.html)。過去調査では構内図ファイル未確認 |
| 小田急電鉄・向ヶ丘遊園 北口 | [odNorth.svg](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/assets/station/odNorth.svg) と [作図処理](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/yuen-north.cjs) | 写真6。濃色の切り文字。[駅構内図](https://www.odakyu.jp/station/mukogaoka_yuen/homeview/)・[南北口の照合](https://iijan-noborito.jp/mukogaokayuen-station/) |
| 駅名・案内の共通画像6枚 | [共通生成器](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L82-L104) の `jrNoborito`、`jrGate`、`jrGuide`、`jrShuku`、`odNoborito`、`odYuen` | [画像の選択](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-runtime.js)。個別駅名板とは別に `signage.js` に収録。向ヶ丘遊園の `odYuen` は同名の別図案。[照合記録](signage.md) |
| JR南武線・小田急線 行先表示と車体塗色 | [列車と表示器](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/railway.js) | [JR東日本 E233系資料](https://www.jreast.co.jp/press/2016/yokohama/20170126_y02.pdf)、[小田急電鉄 車両紹介](https://www.odakyu.jp/company/railroad/train/index.html)。[鉄道の簡略化](railway.md) |

## 路面・上階の店舗

[店ごとの配置](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/storefronts.js)は12棟16店。[色と名称](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-runtime.js)、[図案](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs)、[埋込画像](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/signage.js)を分けて管理する。11種の横長図案に加えて、`Mark` を付した6種の正方形図案がある。[旧範囲13店](stores.md)と[宿河原3店](signage.md)で店舗地点と外壁の対応を追える。

| ブランド | Gitの図案ID | 配置地点と既存の店舗案内等 |
|---|---|---|
| セブン‐イレブン | [seven、sevenMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L114-L116) | [宿河原4丁目の住所資料](https://ptj.sej.co.jp/arbeit/recruitment/jobfind-pc/job/all/78001/)。地点の支店名一致は未確認 |
| ファミリーマート | [family、familyMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L117-L119) | [向ヶ丘遊園駅前](https://store.family.co.jp/detail/59510)、[登戸駅前](https://store.family.co.jp/detail/59553)、[登戸駅東](https://store.family.co.jp/detail/27148)、[宿河原駅前](https://store.family.co.jp/points/18508) |
| ローソン | [lawson、lawsonMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L120-L124) | [向ヶ丘遊園駅前](https://crew.lawson.co.jp/jobfind-pc/job/All/145905)、[宿河原駅前](https://www.lawson.co.jp/company/branch/case/ma_cases/detail/case_025.html)。特別装飾のキャラクターは未使用 |
| ケンタッキーフライドチキン | [kfc](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L125-L128) | [向ヶ丘遊園店](https://search.kfc.co.jp/map/51) |
| マクドナルド | [mcd、mcdMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L111-L113) | [向ヶ丘遊園駅前](https://map.mcdonalds.co.jp/map/14155)、[登戸](https://map.mcdonalds.co.jp/map/14129) |
| 吉野家 | [yoshi](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L129-L136) | [向ヶ丘駅前](https://stores.yoshinoya.com/yoshinoya/spot/detail?code=ysn_047471)。登戸駅構内の別図案は次表 |
| 松屋 | [matsu、matsuMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L137-L140) | [向ヶ丘遊園店](https://pkg.navitime.co.jp/matsuyafoods/spot/detail?code=0000000218) |
| ガスト | [gusto](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L141-L147) | [向ヶ丘遊園駅前](https://store-info.skylark.co.jp/gusto/map/018920/) |
| ライフ | [life、lifeMark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L148-L152) | [向ヶ丘遊園店](https://store.lifecorp.jp/detail/east855/) |
| バーミヤン | [bamiyan](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L153-L157) | [向ヶ丘遊園駅前](https://store-info.skylark.co.jp/skylark/map/171487/) |
| 珈琲館 | [coffee](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L158-L164) | [向ヶ丘遊園店](https://c-united.co.jp/store/detail/066080/) |

正方形画像は[袖看板・自立看板の処理](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L173-L180)でも生成する。名称差し替え時は矩形版と正方形版、店舗巡回メニューの表示を合わせる。

## 登戸 高架下・小田急マルシェ

[3店舗前と分岐の制作記録](detail.md)、[階段・店舗側の資料](layout.md)、[案内と動線](entry.md)を継承。依頼者提供の現地写真と図、[指定映像の1分26秒以降](https://www.youtube.com/watch?v=gv0tCvi4mTc&t=86s) は参考のみ。

| 表示 | Gitの原本 | 資料・使用箇所 |
|---|---|---|
| 小田急線・中央口改札 | [waymark](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L845-L875)、[sideSign](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L944-L978) | [小田急登戸駅の構内図](https://www.odakyu.jp/station/noborito/homeview/)・[階段の道順写真](https://noborito-hifuka.com/access.html)。上部と両側の青い誘導板 |
| ODAKYU MARCHÉ NOBORITO | [広場側表示](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L631-L636)、[drawDirectory](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L908-L940) | [小田急マルシェの紹介](https://iijan-noborito.jp/odakyu-noborito-station/)。テナント表示の重複箇所も変更対象 |
| 名代 箱根そば、セブン‐イレブン | [案内盤2F](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L918-L926) | [小田急登戸駅ガイド](https://iijan-noborito.jp/odakyu-noborito-station/)・提供写真。ここでは案内のみ。両店の個別公式図柄URLは旧記録にない |
| スターバックス | [coffee・seal](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L113-L133)、[縦サイン](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L481)、[広場側](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L631) | [小田急登戸駅店](https://store.starbucks.co.jp/detail-2301/)・[店頭資料](https://everyday-starbucks.com/2024/09/23/odakyu-noborito/)。緑の円・波と冠、白文字、入口2か所、案内盤 |
| 吉野家 | [駅側 blackYoshi](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L207-L210)、[通路側立体文字とメニュー](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L548-L600) | [小田急登戸駅店](https://stores.yoshinoya.com/yoshinoya/spot/detail?code=ysn_047467&lang=ja)・[店頭写真](https://tabelog.com/kanagawa/A1405/A140506/14040142/)。案内盤と[共通画像への参照](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L134-L139)も確認 |
| 熱烈中華食堂 日高屋 | [hidaka](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L194-L206)、[店頭掲示](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/passage.js#L291-L346) | [店舗案内](https://hidakaya.hiday.co.jp/hits/ja/shop/1/detail/286.html)・[店頭写真](https://retty.me/area/PRE14/ARE37/SUB58506/100000165910/)。白い横看板、メニュー、案内盤 |

## 登戸 広場東側の3棟

[商業ビルの照合記録](plaza-shops.md)と提供写真を参照。図柄IDは [plaza-shops.js](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js) 内の描画区画。共通の[階別一覧](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L105-L110)と[無銘の料理・室内図案（foods、inside、nightline、beer、curry）](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L111-L132)を含む。旧店・テナントは写真当時の目印として扱う。

| 建物・表示名 | Gitの図案ID | 既存資料 |
|---|---|---|
| シーザービル・カラオケまねきねこ | [maneki、smallCat](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L46-L58) | [登戸店](https://www.karaokemanekineko.jp/store/noborito-store/)・[出店発表](https://pdf.irpocket.com/C2157/xl10/bIJd/NSLJ.pdf#page=1) |
| 同・分あじこや | [ajikoya、grill](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L97) | [ぐるなび店舗情報](https://r.gnavi.co.jp/j3yss36f0000/) |
| 同・目利きの銀次 | [gin](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L95) | [店舗案内](https://shop.monteroza.co.jp/detail/855179/) |
| 同・3・6・5酒場 | [bar](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L94) | [コロワイドの案内](https://www.colowide.co.jp/gcd/) |
| 同・くいもの屋わん | [wan](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L93) | [店舗案内](https://search.oizumifoods.co.jp/detail/3054/) |
| 同・鳥貴族 | [toriki](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L96) | [店舗案内](https://map.torikizoku.co.jp/detail/560/) |
| 旧SLOT BIC | [bic、red](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L80-L92) | [第三者の履歴情報](https://minpachi.com/slot%E3%80%80bic/)。旧看板は非発光 |
| いろはビル・館名、ファミリーマート | [iroha](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L101)、[family](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/tools/sign-build.cjs#L117-L119) | [ビルの記事](https://sportsmania.jp/274363/)・[登戸駅前店](https://store.family.co.jp/detail/59553)。路面店は前掲16店に算入済み |
| 同・ANYTIME FITNESS | [any、floorA、fitness](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L75-L78) | [登戸駅前店](https://www.anytimefitness.co.jp/noboritoekimae/) |
| 同・カラオケの鉄人 | [tetsu](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L59-L62)、[karaoke、floorT](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L98-L99)、[mono](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L104) | [登戸店](https://www.karatetsu.com/tenpo/noborito/) |
| 同・ENCYCLE | [cycle、en](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L63-L79)、[cycleSmall](https://github.com/himeshimo/delivery-tycoon/blob/56b61c842721ef6e3eaf9709a766f7fba3213571/real-city-kawasaki/plaza-shops.js#L103) | [登戸店](https://www.encycle.net/noborito) |

## 将来、外部ロゴを採用するとき

0.2.4で南武線シミュレーター経由のWikimedia Commons由来ロゴの採用は **0件**。依頼者から伝えられた制作者の確認内容は個別ファイルの許可証として扱わない。

1. ロゴごとにCommonsのファイル説明ページ、版固定URL、元の出典、作者・権利者、取得日、原本ハッシュ、採用先IDを記録する。作者・出典・版が不明な場合は採用保留とする。
2. 表示されたライセンス名と版、条件のURL、PD表示なら根拠・対象範囲を原本ごとに確認する。改変、表示義務、継承条件、対象地域や用途を記録し、商標・意匠とブランド側の条件は別に確認する。
3. クレジット文、変更点、配布物内での表示場所、制作・個人試遊・Public・商用・第三者再配布の可否と根拠を残す。代替可能な図案IDを使い、条件の確認前にファイルを登録しない。
4. 公開判断はGitHub統合管理室が担当する。生成器、複製図柄、埋込HTML、画像・動画、パッケージ、Git履歴を含む公開範囲を再点検する。
