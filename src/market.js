/* Delivery Tycoon — 市場 / 店舗 / 公募
 * read and pay are read-only. Only init, tick, force, generate, observe and weather mutate state.
 * Demand, rider supply, traffic and price boosts have different clocks.
 */
(() => {
  'use strict';
  const D = globalThis.DT;
  const { clamp } = D;
  // adjacent / across / far are first-stop tendencies, adjusted for local pull.
  // inbound is the chance of finding a ride back from an outlying city.
  const platforms = [
    {name:'GO EATS', color:'#53e2ac', desc:'終日、近場を回転。追加・週間達成と配達員不足の割増を狙う。', base:173, km:73, minute:4, extra:161,
      adjacent:.206, across:.019, far:.004, inbound:.08, range:1.2, bundle:1.22, add:1.34},
    {name:'DELIPORT', color:'#ff805c', desc:'川見・新川中央の昼夜に集中。食事時を外すと依頼も単価も落ちる。', base:217, km:81, minute:4, extra:203,
      adjacent:.344, across:.115, far:.013, inbound:.17, range:2.4, bundle:.98, add:.85},
    {name:'FLASH NOW', color:'#ffce54', desc:'別の商圏や遠方へ。高額でも復路と次の待機先を確認。', base:370, km:85, minute:4, extra:216,
      adjacent:.335, across:.43, far:.13, inbound:.62, range:6.5, bundle:.43, add:.39},
    {name:'NEX DELIVERY', color:'#ab9aff', desc:'加盟店と進出地域に限定。週替わりの出店と獲得ボーナスに注目。', base:184, km:77, minute:4, extra:167,
      adjacent:.30, across:.06, far:.01, inbound:.14, range:2, bundle:.76, add:.74}
  ];
  const quests = [
    {name:'ライト', count:20, bonus:1500},
    {name:'スタンダード', count:45, bonus:5100},
    {name:'チャレンジ', count:75, bonus:11500}
  ];
  // Base demand, rider supply, road pressure, NEX rollout week (1-based).
  const regions = [
    [.79,.77,.32,6], [.54,.71,.26,4], [1.44,1.28,.48,1],
    [1.73,1.93,.79,2], [.74,.79,.39,3], [1.03,.94,.36,1],
    [1.52,1.46,.69,1], [.61,.72,.3,4], [.84,.83,.46,5]
  ];
  const neighbors = [[1,4],[2,4,5],[1,3,5,6],[2,6],[1,5,7],[1,2,4,6,7],[2,3,5,7],[4,5,6],[3,6,7]];
  // Lunch and dinner: center in hours, half-width, magnitude. Rider turnout varies separately.
  const week = [
    [12.05,1.85,1.04,19.0,2.3,.96,1.02],
    [12.10,1.70,.92,19.1,2.2,1.03,.96],
    [12.15,1.75,1.00,19.1,2.4,1.04,1.04],
    [12.05,1.85,1.03,19.25,2.4,1.08,.98],
    [12.15,1.80,1.02,19.65,2.9,1.34,1.08],
    [12.80,2.7,1.10,19.1,3.25,1.22,1.21],
    [12.45,2.5,1.22,18.6,2.7,1.29,1.06]
  ];
  const holidays = {3:'開港記念日',16:'緑と水の日',24:'市民感謝デー'};
  const holiday = day => holidays[day%28] || '';
  const holidayProfile = [12.85,2.9,1.21,18.85,3.0,1.33,1.12];
  const offDayDemand = [1.10,1.26,.96,.81,1.16,1.18,1.12,1.23,1.12];
  // Incentives change separately from order volume. The rotation is visible in the notices.
  const policies = [
    {extraLong:0,extraRain:0,extraPeak:0, notice:'通常料金に復帰。各社の手当を再確認しよう。'},
    {extraLong:120,extraRain:0,extraPeak:0, notice:'FLASH NOW が長距離手当を120円増額。'},
    {extraLong:0,extraRain:45,extraPeak:0, notice:'GO EATS が雨天手当を1件45円増額。'},
    {extraLong:0,extraRain:0,extraPeak:65, notice:'DELIPORT が食事時の割増上限を65円引き上げ。'}
  ];
  const policy=day=>policies[Math.floor(day/7)%policies.length];
  const rates = {
    rainDemand:[1,1.11,1.28,1.46], rainSupply:[1,.96,.85,.7],
    offer:[.146,.169,.041,.081], // Per-minute arrival intensities before dispatch factors.
    // Relative reach of restaurants, then local brand strengths in zone order.
    reach:[.89,.65,1.13,1,.85,.99,1.09,.66,.89],
    footprint:[
      [1.07,.94,1.10,.95,1.08,1.04,.99,.98,1.04],
      [.88,.92,1.37,1.16,.87,1.01,1.34,.93,.88],
      [1.43,1.07,.77,1.21,.85,.92,1.02,1.18,1.44],
      [.75,.53,1.56,.74,.66,1.47,1.23,.56,1.08]
    ],
    // Short supply windows embedded in longer district-level dry spells.
    pulses:[19,23,29,14], cutoff:[.075,.123,.167,.205], wave:27,
    fareJitter:[.053,.076,.067,.052], // platform-specific fare noise amplitude
    threshold:1.285, quietOdds:.074, regionalRate:[.97,.96,1.01,1.05,.99,1.0,1.03,.96,1.02],
    double:[.042,.245], triple:.065, add:[.0018,.018],
    quest:{general:.55,dispatch:1,fare:.09},
    shortage:{min:1.36,odds:.084,steady:.105},
    connection:{quiet:.14,minutes:5,remote:3},
    intercity:{pickupRadius:2.25,falloff:1.65},
    peakPay:157, longPay:169, rainPay:60, nexPay:232, nexBase:53,
    longDistance:6, tariff:{base:.795,lunch:.875,dinner:.912,late:1.105}
  };
  // name, service starts, service ends (after midnight = 24+), base prep, popularity.
  const catalog = [
    [['帆見野そば',7,19,4,1.25],['コメットバーガー',0,24,3,1.44],['肉のたじま',11,21,5,.88],['ピッツァ森の家',11,23,7,1.06],['フクロウ食堂',17,26,5,.92]],
    [['ベーカリー木の実',7,16,2,1.08],['風待の茶屋',10,19,4,.79],['ビストロ・テラス',11,22,6,1.22],['風待マート',0,24,3,.6]],
    [['中華そば 一路',11,24,4,1.62],['川見餃子',11,23,6,1.27],['タコス・リオ',10,22,3,1.02],['カレー工房ナナ',10,25,4,1.42],['みなも珈琲',7,19,3,.96],['米丸食堂 川見駅前',0,24,3,1.3],['魚河岸すし',11,22,6,1.15],['宵街キッチン',17,27,5,1.06],['川見ロースタリー',8,21,3,1.28]],
    [['潮路ダイナー',0,24,4,1.23],['点心 紅楼',10,23,6,1.51],['ステーキ六番街',11,24,7,1.42],['翠園サラダ',8,20,3,.9],['珈琲アーク',7,21,3,1.12],['夜鳴きそば 八番',17,29,4,1.45],['グリル天王',11,24,6,1.66],['天丼 つばき',10,22,5,1.15],['ミッドナイトピザ',14,28,7,1.39]],
    [['鈴坂ベーグル',7,15,3,1.1],['峠の釜めし',10,21,6,1.27],['チキンハウス坂上',10,23,5,1.36],['坂の下商店',0,24,3,.78],['山手カレー',11,22,5,1]],
    [['桜凪町バーガー',0,24,3,1.69],['喫茶つばめ',7,19,3,1.12],['とんかつ松葉',11,22,6,1.45],['キッチン日和',10,21,4,.94],['米丸食堂 桜凪町店',0,24,3,1.35],['麺屋 七福',11,25,5,1.4]],
    [['新川飯店',11,23,5,1.52],['一番亭の唐揚げ',10,22,6,1.39],['コメットバーガー中央',0,24,3,1.56],['鮨 青海',11,22,6,1.18],['新川シティデリ',7,21,3,1.15],['コーヒーの庭',7,20,4,.77],['スパイス市場',10,25,4,1.32],['夜市チキン',16,28,6,1.33],['パスタ・カンポ',11,23,6,1.08]],
    [['夕凪台カフェ',8,18,3,.91],['手打ちうどん千鳥',11,21,3,1.3],['夕凪台キッチン',10,22,5,1.09],['夕凪台ストア',0,24,3,.75]],
    [['南帆フィッシュ',10,22,6,1.14],['波止場サンド',6,18,3,1.23],['南帆ハンバーグ',11,23,5,1.52],['埠頭食堂',0,24,4,1.07],['海辺のピッツァ',11,24,7,.96],['ラーメン海風',11,26,5,1.22]]
  ];
  const stores = [], locations = catalog.map((rows,z) => rows.map(([name,from,to,prep,pop],k) => {
    const store = {
      id:stores.length, z, name, from, to, prep, pop,
      node:z*9 + [4,1,5,3,7,0,2,6,8][k], nex:k===0 || k%3===2,
      holidayClosed:from!==0 && (k===1 || z===3&&k===3),
      weekendLate:from!==0 && (k===0 || k===2),
      debut:z===2 && k===8 ? 3 : 0, final:z===6 && k===5 ? 12 : null
    };
    stores.push(store);
    return store;
  }));
  // A shop's catalogue identity survives policy changes and old receipts.
  const chains=[
    ['comet','コメットバーガー','ファストフード',[1,40],1.35,'M2 14h9l-1 4 9-10h-7l2-5-11 8h6'],
    ['rice','米丸食堂','定食',[14,36],1.4,'M3 10h16Q17 19 11 18Q5 19 3 10M7 20h8M6 8Q5 4 11 4Q17 4 16 8M11 2v3'],
    ['deli','街角デリ','軽食',[8,30,50,42],1.46,'M4 9h14v10H4zM2 9l3-6h12l3 6M8 4v5m6-5v5m-5 9v-5h4v5'],
    ['wing','ウイングキッチン','ファストフード',[29,39,45],1.09,'M3 4h16l-4 5H6l-3-5M7 12h9l-5 6z'],
    ['roast','アーク珈琲','カフェ',[13,22,47],1.22,'M6 17Q-1 10 9 5Q16 1 18 7Q22 14 12 18Q8 20 6 17M6 17C14 14 8 9 17 5']
  ];
  const genres=[
    [/そば|麺|うどん|ラーメン|パスタ/,'麺料理','M2 11h18q-2 7-9 7t-9-7M8 20h6M6 3l13 3M5 7l14 1M7 5v5m3-5v5'],
    [/ピザ|ピッツァ/,'ピザ','M3 6Q10 0 19 6L11 20zM5 9q6-4 12 0M10 10v1m3 1v1'],
    [/ベー|珈琲|コーヒー|喫茶|茶屋|ロースタリー|サンド/,'喫茶・軽食','M3 7h13v5q0 5-7 5t-6-5zM16 8q8 1 0 6M3 20h15M7 2v2m5-2v2'],
    [/すし|鮨|フィッシュ/,'魚料理','M2 11Q9 2 16 10l4-3v8l-4-3Q9 20 2 11M7 10v1'],
    [/バーガー|タコス/,'ファストフード','M3 9a8 6 0 0 1 16 0zM2 12h18M3 15h16q0 4-5 4H8q-5 0-5-4'],
    [/カレー|スパイス/,'カレー','M2 11h18Q19 18 11 18T2 11M8 20h6M13 10l5-7M4 9q2-6 7-3'],
    [/./,'食堂・レストラン','M2 16h18M4 13a7 7 0 0 1 14 0zM11 3v3M6 19h10']
  ];
  for(const a of stores){
    const family=chains.find(f=>f[3].includes(a.id)),genre=genres.find(g=>g[0].test(a.name));
    const urban=[2,3,6].includes(a.z);
    const capacity=+( (family?.[4]??(a.prep<=3?1.19:.98)) + ((a.id*7)%5-2)*.056 + (a.id===48?.28:0) ).toFixed(2);
    const food=family?.[2]||genre[1],fast=food==='ファストフード',quick=capacity>=1.25&&(!urban||a.pop<1.4);
    const popular=urban&&a.pop>=1.35||a.pop/capacity>1.45;
    Object.assign(a,{family:family?.[0]||null,brand:family?.[1]||'',food,urban,fast,quick,popular,capacity,glyph:family?.[5]||genre[2],
      type:family?'系列店':'個人店',place:urban?(a.z===2?'駅前':'都心・商業地'):'郊外',
      trait:quick?'高回転':popular?'ピークに集中':a.prep>=6?'注文後調理':capacity>1.1?'受取スムーズ':'標準ペース'});
  }
  function loadAt(s,a,row=read(s,a.z)){
    const flow=.52+.82*signal(s.market.seed,s.t,18,3501+a.id);
    const load=(row.demand*.68*a.pop*flow+(row.backlog||0)*.35+(row.shock?.16:0))/a.capacity;
    return {load,level:load<.55?0:load<1.05?1:load<1.65?2:3};
  }
  const crowds=['空いている','通常','混雑','非常に混雑'];
  const prepRates={朝ピーク:.29,昼ピーク:.59,夜ピーク:.70,深夜:.12,アイドルタイム:.078,夜間:.10,早朝:.08};
  // Orders can be routed to the driver late in cooking. Use the expected
  // approach at dispatch, never the future route actually taken.
  function prepare(s,o,i){
    const a=stores[o.store],m=read(s,a.z),{load}=loadAt(s,a,m);
    const roll=k=>noise(s.market.seed,s.t,4400+a.id*71+i*11+k);
    const peak=['昼ピーク','夜ピーク'].includes(m.peakName);
    const approach=Math.min(8,Math.round(D.traffic.path(s,s.loc,a.node).minutes));
    const busy=clamp(load-1,-.65,1.5);
    const chance=clamp((prepRates[m.peakName]??.13)*(1+busy*.19+(a.urban?.055:-.055)+(1.1-a.capacity)*.36+(a.prep-4)*.036),.016,.93);
    const delay=roll(1)<(peak?.012:.003)*(1+Math.max(0,busy)*1.7);
    const width=a.quick?2:a.fast?(a.urban?6:4):a.family?5:a.urban?7:5;
    const cook=1+Math.floor(roll(2)*Math.max(1,(peak?width:width*.55)+busy*.7+(a.prep-4)*.33));
    const tail=delay?9+Math.floor(roll(3)*7):0;
    const lead=roll(0)<chance?cook:-Math.floor(roll(4)*4);
    const duration=Math.max(2,o.prep,lead+Math.min(approach,5))+Math.round(Math.max(0,busy)*1.6);
    const starts=s.t+Math.min(0,approach+lead-duration);
    const queue=Math.floor(Math.max(0,busy)*3);
    Object.assign(o,{orderedAt:starts-queue,cookedBeforeOffer:s.t-starts,startedAt:starts,readyAt:starts+duration+tail,recipeMin:duration,redo:!!tail});
  }
  function badge(id){
    const a=stores[id];if(!a)return '';
    return `<svg class="shop72 ${a.family?'chain72':'solo72'}" viewBox="0 0 22 22" aria-label="${a.brand||a.food}"><path d="${a.glyph}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"/></svg>`;
  }
  const baseline = locations.map(row=>row.reduce((v,a)=>v+a.pop,0));
  function isOpen(s,store) {
    if (typeof store==='number') store=stores[store];
    const h=s.minute/60;
    const off=holiday(s.day);
    if(off && store.holidayClosed) return false;
    const from=store.from+((off || s.day%7>=5) && store.weekendLate?1:0);
    return s.day>=store.debut && (store.final===null || s.day<store.final) &&
      ((h>=from && h<store.to) || h+24<store.to);
  }
  function hasNex(s,z) { return 1+Math.floor(s.day/7) >= regions[z][3]; }
  const rnd=(s,low,high)=>low+Math.floor(D.rand(s)*(high-low+1));
  function weighted(s,list,weight) {
    let total=0;
    for(const v of list) total+=weight(v);
    if (!(total>0)) return null;
    let r=D.rand(s)*total;
    for (const v of list) if ((r-=weight(v))<0) return v;
    return list[list.length-1];
  }
  const choose=(s,arr)=>arr[rnd(s,0,arr.length-1)];
  // Stateless signals ensure that opening extra panels cannot affect future offers.
  function noise(seed,index,channel) {
    let u=seed ^ Math.imul(index+87,0x9e3779b1) ^ Math.imul(channel+47,0x45d9f3b);
    u=Math.imul(u^(u>>>16),0x7feb352d);
    u=Math.imul(u^(u>>>15),0x846ca68b);
    return ((u^(u>>>16))>>>0)/4294967296;
  }
  function signal(seed,minutes,period,channel) {
    const n=Math.floor(minutes/period), k=minutes/period-n;
    return noise(seed,n,channel)*(1-k) + noise(seed,n+1,channel)*k;
  }

  // Citywide turnout persists across both meal periods. Each row is a cumulative
  // probability, order multiplier, independent rider turnout, and subsidy offset.
  // A service day rolls at 04:00 so the same night can continue across midnight.
  const cycles={
    rollover:240,
    // Drivers respond to the same regional outlook over several days. Meals,
    // local competition and pop-up promotions run on independent clocks.
    climate:{span:4,weak:.38,crowded:.66,thin:.86,quietReach:.60,lateRecovery:.58,
      lowOrders:.65,extraRiders:1.41,eveningLift:1.13,focusRiders:.84},
    outlook:[
      [.15,.57,1.26,-.07], [.34,.79,1.12,-.04], [.47,1.12,1.52,-.03],
      [.74,1,1,0], [.91,1.18,.89,.03], [1,.79,.55,.02]
    ],
    // Neighbouring markets share the timing of a shift in rider supply.
    sector:[0,0,1,2,0,1,2,1,2],
    // Cutoffs on a blended sector–district signal, not independent probabilities.
    fadeThreshold:.43,dudThreshold:.19,returnChance:.32,
    bonusChance:.38, lateChance:.20, lulls:[.27,.59,.32,.70],
    strongRate:3000,minNet:390,longFloor:133,
    window:60,sample:4,alertGap:50
  };
  const calendarCache=new WeakMap();
  function districtDay(s,z){
    const m=s.market, day=Math.floor((s.t-cycles.rollover)/1440);
    // Preserve the opening day's familiar offer sequence and training scenarios.
    if(day<0||day===0&&(s.t<720||!m.openingWaves||m.legacyDemo))return null;
    let record=calendarCache.get(m);
    if(!record||record.seed!==m.seed||record.day!==day){
      record={day,seed:m.seed,areas:[]};
      calendarCache.set(m,record);
    }
    if(record.areas[z])return record.areas[z];
    const draw=c=>noise(m.seed,day,1200+c);
    const block=c=>draw(10+cycles.sector[z]*32+c);
    const local=c=>draw(120+z*32+c);
    const roll=draw(0);
    const [,demand,riders,subsidy]=cycles.outlook.find(([limit])=>roll<limit);
    // One local stronghold can outperform a weak city. Independent riders can
    // still crowd that district, and thin restaurant coverage remains a handicap.
    const focus=Math.floor(draw(1)*regions.length)===z;
    const c=cycles.climate;
    const wave=noise(m.seed,Math.floor((day+2)/c.span),902);
    const cold=wave<c.weak, packed=wave<c.crowded;
    const face=focus?.35:1;
    const profile={
      cold, packed, focus,
      orders:1+face*((cold?c.lowOrders:packed?.91:wave>c.thin?1.04:1)-1),
      staff:focus?c.focusRiders:cold?c.extraRiders:packed?1.21:wave>c.thin?.94:1,
      meals:[0,1].map(i=>.74*draw(420+i)+.26*local(29+i)),
      cliff:1230+block(26)*193+local(11)*62, close:local(30)<(cold?.85:.42),
      demand:(focus?Math.max(demand,1.12):demand)*(.80+.30*block(0)+.10*local(0)),
      riders:riders*(.78+.24*block(1)+.20*local(1)),
      subsidy:subsidy+(focus?.12:0)+.14*(local(2)-.5),
      episodes:[],brand:Math.floor(local(3)*4),weak:Math.floor(local(4)*4)
    };
    const [lc,,,dc]=holiday(day)?holidayProfile:week[day%7];
    const add=(kind,start,duration)=>profile.episodes.push({kind,start,stop:start+duration});
    for(const [meal,centre] of [lc,dc].entries()){
      const i=4+meal*6;
      const choice=.78*block(i)+.22*local(i);
      const t=centre*60+(local(i+1)-.5)*42;
      // A no-show attenuates the crest itself. Otherwise an early departure
      // leaves the riders chasing far fewer orders while the meal bell is high.
      if(choice<cycles.dudThreshold)add('dud',t-72,147+36*block(i+1));
      else if(choice<cycles.fadeThreshold){
        const start=t-36+block(i+1)*66;
        const length=68+88*local(i+2);
        add('fade',start,length);
        if(block(i+2)<cycles.returnChance)add('rebound',start+length+local(i+3)*26,55+88*local(i+4));
      }
    }
    // Local campaigns and lost dispatch coverage have independent clocks.
    if(focus||local(17)<cycles.bonusChance){
      const t=local(18);
      add('bonus',t<.34?814+151*local(19):t<.68?1055+170*local(19):601+123*local(19),55+112*local(20));
    }
    if(local(21)<cycles.lateChance)add('late',1235+149*block(17),143+122*local(22));
    if(local(23)<cycles.lulls[profile.weak])add('lull',(local(24)<.4?lc:dc)*60+62*local(25)-48,74+99*local(26));
    return record.areas[z]=profile;
  }
  function conditions(s,z){
    const day=districtDay(s,z);
    if(!day)return null;
    const t=s.minute+(s.minute<cycles.rollover?1440:0);
    const out={demand:day.demand,riders:day.riders,subsidy:day.subsidy,orders:0,
      bonus:0,lull:0,brand:day.brand,weak:day.weak,hint:''};
    const c=cycles.climate;
    const lunch=t<930;
    const strength=day.meals[lunch?0:1];
    const bounce=clamp((strength-.59)*3,0,1);
    const meal=bell(t/60,lunch?12.4:19.2,lunch?2.25:3.15);
    const dry=clamp((.43-strength)*3.7,0,1);
    const off=1-meal;
    const night=t>=1320;
    const core=night&&(z===3||z===6);
    const cliff=day.close?clamp((t-day.cliff)/56,0,1):0;
    out.demand*= (day.orders+(1-day.orders)*bounce*meal)*
      (1+meal*(.32*bounce-.47*dry+(lunch?0:c.eveningLift-1))-.12*off)*(1-.76*cliff);
    out.riders*=day.staff*(1+meal*(.33*dry-.23*bounce)-.32*cliff);
    out.dispatch=1-(1-c.quietReach)*off*(day.focus?.36:1);
    if(night){
      const lift=core?c.lateRecovery:.26;
      out.demand+=(1-out.demand)*lift*(1-cliff*.65);
      out.riders+=(1-out.riders)*lift;
      out.dispatch=core?1.08:.91;
      if(core&&cliff<.6)out.subsidy+=.14;
    }
    if(meal>.32&&strength>.50)out.subsidy+=.09*meal;
    if(day.focus&&meal>.4)out.orders=.25*meal;
    out.subsidy+=meal*(.13*bounce-.10*dry)-(day.packed&&!day.focus?.055:0);
    if(cliff>.7)out.hint='営業終了が相次ぐ';
    for(const {kind,start,stop} of day.episodes){
      if(t<=start||t>=stop)continue;
      const f=Math.min(1,(t-start)/12,(stop-t)/15);
      if(kind==='dud'||kind==='fade'){
        out.demand*=1-f*(kind==='dud'?.62:.72);
        out.riders+=f*.21;
        out.subsidy-=f*.095;
        out.hint=kind==='dud'?'注文の伸び悩み':'注文が失速';
      }else if(kind==='lull'){
        out.lull=f;
      }else{
        const late=kind==='late';
        out.orders=Math.max(out.orders,f*(late?.34:.62));
        out.bonus=Math.max(out.bonus,f*(late?.31:.40));
        out.hint=late?'深夜割増':kind==='rebound'?'注文が再び増加':'地域割増';
      }
    }
    return out;
  }
  function weatherAt(s,t) {
    const m=s.market;
    const sky=signal(m.seed,t,300,93);
    // Wet fronts persist for multiple hours, while showers change faster.
    const value=.74*sky+.26*signal(m.seed,t,90,96);
    const level=m.fixed ?? (t<840 ? 0 : value>.867?3:value>.765?2:value>.667?1:0);
    return {level,label:level===0 ? (m.fixed===null && value>.47 && t>=840?'曇り':'晴れ') : ['','小雨','雨','大雨'][level]};
  }
  // A cold-season city. Combine daily variation, passing fronts and current rain.
  function temperature(s,offsetMin=0) {
    const t=s.t+offsetMin;
    const hour=(t%1440)/60;
    const front=signal(s.market.seed,t,660,94);
    const level=offsetMin ? weatherAt(s,t).level : s.rain;
    return Math.round(clamp(9.4+4.8*Math.cos((hour-14.5)*Math.PI/12)
      +8.2*(front-.5)-level*1.2-(s.wind?1.4:0),-2,20));
  }
  function forecast(s,offsetMin=120) { return weatherAt(s,s.t+offsetMin).label; }
  function applyWeather(s,report=true) {
    const w=weatherAt(s,s.t);
    if (report && w.level!==s.rain) {
      D.log(s,w.level===0 ? '雨が上がった。配達員が街に戻り始める。' : w.label+(s.rain?'に変わった。':'が降り始めた。')+'走行時間と手当を確認しよう。',w.level>=2?'warn':'info');
    }
    s.rain=w.level;
    s.weather=w.label;
  }
  function weather(s,levelOrNull) {
    s.market.fixed=levelOrNull==null ? null : clamp(Math.round(levelOrNull),0,3);
    applyWeather(s);
    s.market.rev++;
  }
  // min/max duration and cooldown in minutes. Public listings reveal starts only.
  const eventSpecs={
    rush:{min:35,max:115,cool:120,text:'注文が集中。周辺の店舗にも波及しそうだ。',kind:'good'},
    late:{min:48,max:145,cool:185,text:'深夜便が不足。割増オファーが増えている。',kind:'good'},
    promo:{min:155,max:290,cool:500,text:'大口キャンペーン開始。広域で特別単価。',kind:'good'},
    slump:{min:45,max:125,cool:165,text:'客足が鈍い。食事時でも空振りに注意。',kind:'warn'},
    supply:{min:60,max:155,cool:210,text:'配達員が流入。案件の取り合いに。',kind:'info'},
    shortage:{min:55,max:130,cool:195,text:'配達員が不足。近隣で報酬が上昇中。',kind:'good'},
    works:{min:65,max:200,cool:260,text:'道路工事。周辺の移動に遅れが出ている。',kind:'warn'},
    accident:{min:19,max:65,cool:420,closes:true,text:'事故で一部通行止め。迂回路も混雑。',kind:'warn'},
    // day is the slot in a repeating ten-day city calendar. Jobs after dispersal spill into adjacent zones.
    live:{title:'音楽ライブ',day:0,zones:[3,6],hour:18,min:90,max:143,cool:1800,crowd:57,orders:.24,supply:.48,traffic:.31},
    sale:{title:'大型セール',day:2,zones:[6,8,5],hour:11,min:210,max:345,cool:1440,crowd:42,orders:.76,supply:.73,traffic:.26},
    festival:{title:'花火大会',day:4,zones:[2,8],hour:19,min:60,max:104,cool:4320,crowd:74,orders:.64,supply:.33,traffic:.55,closes:true},
    soccer:{title:'サッカー公式戦',day:5,zones:[0,3,6],hour:15,min:98,max:142,cool:2880,crowd:62,orders:.41,supply:.19,traffic:.44,closes:true},
    campus:{title:'学園祭',day:8,zones:[1,2,4],hour:10,min:240,max:355,cool:4320,crowd:48,orders:.57,supply:.34,traffic:.32}
  };
  function refreshCalendar(s) {
    const m=s.market;
    m.agenda=[];
    for(let d=s.day; d<s.day+7; d++) {
      for(const [type,spec] of Object.entries(eventSpecs)){
        if(d%10!==spec.day) continue;
        const t=d*1440+spec.hour*60+15*Math.floor(noise(m.seed,d,332)*4);
        const z=spec.zones[Math.floor(noise(m.seed,d,333)*spec.zones.length)];
        if(t>s.t) m.agenda.push({type,title:spec.title,t,z});
      }
    }
  }
  function schedule(s) {
    return s.market.agenda.filter(a=>a.t>s.t).map(({title,t,z})=>({title,t,z}));
  }
  function begin(s,type,z,lead=0) {
    const m=s.market, spec=eventSpecs[type];
    const start=s.t+lead, clear=start+rnd(m,spec.min,spec.max);
    const event={type,z,start,clear,end:clear+(spec.crowd||0),power:.86+.32*D.rand(m)};
    m.waves.push(event);
    m.cooldown[type]=start+spec.cool;
    m.rev++;
    const prefix=type==='promo'?'全市':D.zones[z].name;
    if (lead>0) D.log(s,prefix+'で予約が急増。店頭が慌ただしくなってきた。','info');
    else if(spec.title) D.log(s,prefix+'で'+spec.title+'が開幕。'+(spec.closes?'一部区間は通行止め。':'会場周辺で混雑。'),'info');
    else D.log(s,prefix+'で'+spec.text,spec.kind);
  }
  function force(s,type,z) {
    if (!Object.hasOwn(eventSpecs,type) || !regions[z]) return;
    // Scenario controls replace the corresponding local disturbance immediately.
    const group=key=>key==='works'||eventSpecs[key].closes;
    s.market.waves=s.market.waves.filter(a=>a.z!==z || !!group(type)!==!!group(a.type));
    begin(s,type,z);
  }
  function init(s) {
    const seed=rnd(s,1,2147483646);
    s.market={seed,rng:seed,fixed:null,waves:[],rev:0,cooldown:{},backlog:regions.map(()=>0),trail:[]};
    s.market.next=s.t+rnd(s.market,25,70);
    refreshCalendar(s);
    applyWeather(s,false);
  }
  function daily(s){
    refreshCalendar(s);
    if(holiday(s.day)) D.log(s,'今日は'+holiday(s.day)+'。休日ダイヤで営業、住宅街の注文が増える。','info');
    for(const v of stores) {
      if(v.debut===s.day && v.debut>0) D.log(s,v.name+' が本日オープン。','good');
      if(v.final===s.day) D.log(s,v.name+' が閉店。','info');
    }
    if(s.day%7===0) {
      const newly=D.zones.filter(z=>regions[z.id][3]===1+s.day/7);
      if(newly.length) D.log(s,'NEX が'+newly.map(z=>z.name).join('・')+'に進出。','good');
      D.log(s,'今週の制度変更　'+policy(s.day).notice,'info');
    }
  }
  function tick(s) {
    const m=s.market;
    // During a shift the HUD posts the weather change together with its alert.
    if(s.t%15===0) applyWeather(s,!s.session);
    if(s.minute===0) daily(s);
    if(s.day%7===6 && s.minute===1080) D.log(s,'来週の予告　'+policy(s.day+1).notice,'info');
    for(const a of m.agenda){
      if(a.t===s.t+75) D.log(s,D.zones[a.z].name+'で'+D.clock(a.t)+'から'+a.title+'。会場に人が集まり始めた。','info');
      if(a.t===s.t) begin(s,a.type,a.z);
    }
    for(let i=m.waves.length-1;i>=0;i--){
      const a=m.waves[i], spec=eventSpecs[a.type];
      if(s.t>=a.end){
        m.waves.splice(i,1);
        if(a.type==='accident') D.log(s,D.zones[a.z].name+'で事故処理が完了。通行止め解除。','info');
      } else if(s.t===a.clear && spec.crowd) {
        D.log(s,D.zones[a.z].name+'の'+spec.title+'が終了。帰宅客が周辺に流れ、注文が増加。','good');
      } else if(s.t===a.start && !spec.title && a.type==='rush' && a.warned) {
        D.log(s,D.zones[a.z].name+'で'+spec.text,spec.kind);
      }
    }
    if(s.t>=m.next){
      const h=s.minute/60, night=h>=22||h<4, meal=h>=10.5&&h<13.5||h>17&&h<21;
      const z=choose(m,night?[2,3,3,5,6,6,8]:[0,1,2,2,3,4,5,5,6,6,7,8]);
      const types=night ? ['late','late','shortage','rush','works','supply','accident'] :
        meal ? ['rush','rush','slump','slump','supply','shortage','works','promo','accident'] :
        ['rush','rush','rush','supply','works','shortage','promo','slump','accident'];
      const pool=types.filter(k=>!(s.t<m.cooldown[k]));
      if(pool.length && !m.waves.some(a=>a.z===z)){
        const type=choose(m,pool), lead=type==='rush' && D.rand(m)<.45?rnd(m,10,24):0;
        begin(s,type,z,lead);
        if(lead) m.waves[m.waves.length-1].warned=true;
      }
      m.next=s.t+rnd(m,meal?64:85,meal?118:157);
    }
    if (s.t%5===0) {
      // An unfulfilled queue can sustain a premium even as new orders taper off.
      const sample=[];
      for(let z=0;z<regions.length;z++){
        const row=read(s,z);
        sample.push([+row.demand.toFixed(3),+row.price.toFixed(3)]);
        m.backlog[z]=clamp(m.backlog[z]*.88 + .15*(row.demand-row.supply),0,1.5);
      }
      // Previous observed market, not a forecast. Compatible with v0.1 saves.
      if(!Array.isArray(m.trail))m.trail=[];
      m.trail.push(sample);
      if(m.trail.length>3)m.trail.shift();
      m.rev++;
    }
  }
  // One meal curve for the clock and market, with weekday/holiday shifts.
  function periodOf(day,minute){
    const h=minute/60;
    if(h>=22||h<5)return '深夜';
    const special=holiday(day),off=special||day%7>=5;
    const [lc,lw,,dc,dw]=special?holidayProfile:week[day%7];
    if(bell(h,off?9.2:8.15,2.2)*(off?.31:.255)>=.10)return '朝ピーク';
    if(bell(h,lc,lw)>=.32)return '昼ピーク';
    if(bell(h,dc,dw)>=.32)return '夜ピーク';
    return h<8?'早朝':h>=19?'夜間':'アイドルタイム';
  }
  const bell=(h,center,width)=>Math.abs(h-center)>width ? 0 : .5+.5*Math.cos((h-center)*Math.PI/width);
  const cache=new WeakMap();
  function read(s,z) {
    const m=s.market;
    const enabled=s.enabled, mask=+enabled[0]|(enabled[1]<<1)|(enabled[2]<<2)|(enabled[3]<<3);
    let record=cache.get(s);
    if(!record || record.t!==s.t || record.m!==m || record.rev!==m.rev || record.rain!==s.rain || record.mask!==mask) {
      cache.set(s,record={t:s.t,m,rev:m.rev,rain:s.rain,mask,rows:[]});
    }
    if(record.rows[z]) return record.rows[z];
    const special=holiday(s.day), off=special||s.day%7>=5, eve=s.day%7===4||s.day%7===5||holiday(s.day+1);
    const h=s.minute/60, [dBase,sBase,tBase]=regions[z], [lc,lw,la,dc,dw,da,staff]=special?holidayProfile:week[s.day%7];
    const local=signal(m.seed,s.t,44,10+z), riders=signal(m.seed,s.t,101,40+z);
    const lunch=bell(h,lc,lw), dinner=bell(h,dc,dw);
    const peak=Math.max(lunch,dinner);
    const late=(h>=22||h<5);
    const fee=rates.tariff;
    const tariff=late?fee.late:fee.base+(fee.lunch-fee.base)*lunch+(fee.dinner-fee.base)*dinner;
    const shift=bell(h,lc+.28,lw*1.28)*.56 + bell(h,dc+.44,dw*1.14)*.62;
    const openStores=locations[z].filter(a=>isOpen(s,a));
    const active=openStores.reduce((n,a)=>n+a.pop,0)/baseline[z];
    const breakfast=bell(h,off?9.2:8.15,2.2)*(off?.31:.255);
    const peakName=periodOf(s.day,s.minute);
    const nightBias=(z===3||z===6?.56:.32)*(eve?1.38:off?1.1:1);
    const daytime=off ? .73 : .62;
    const regionShift=off ? offDayDemand[z] : 1;
    let demand=dBase * ((late?nightBias:daytime)+lunch*la*.91+dinner*da*1.24+breakfast)
      * regionShift * (.79+local*.42) * (.53+.56*active) * rates.rainDemand[s.rain];
    let supply=sBase * staff * ((late?(eve?.44:.36):off?.77:.7)+shift+breakfast*.32)
      * (.69+riders*.62) * rates.rainSupply[s.rain];
    const transit=off ? .44*bell(h,14.3,5.2)+.4*bell(h,18.6,3) : .48*bell(h,8.25,2.6)+.59*bell(h,18,3.1);
    let traffic=tBase*(.49+transit+.28*lunch+.22*local)+s.rain*.064;
    if (z===3 && late) traffic+=eve?.49:.34; // taxi queues
    let works=false, closed=false, restriction='', boost=0, hint='', shock=false, warning=false;
    const drift=conditions(s,z);
    if(drift){
      demand=demand*drift.demand+drift.orders;
      supply*=drift.riders;
      boost=drift.bonus;
      hint=drift.hint;
    }
    for(const a of m.agenda) if(a.z===z && a.t>s.t && a.t<=s.t+75) {
      traffic+=.16; supply+=.15; hint='開場前の混雑';
    }
    for(const e of m.waves){
      const here=e.z===z;
      if (e.end<=s.t) continue;
      if(e.start>s.t) {
        if(here){hint='予約増加の兆し'; warning=true;}
        continue;
      }
      const spill=!here && neighbors[e.z].includes(z) && s.t>=e.start+13;
      const age=s.t-e.start;
      if(!here && !spill && e.type!=='promo') continue;
      const strength=e.power*(here||e.type==='promo'?1:.33);
      const spec=eventSpecs[e.type];
      if(spec.title){
        const after=s.t>=e.clear;
        const impact=after && spill?.71:strength;
        demand+=impact*(after?1.01:spec.orders);
        supply+=strength*spec.supply*(after?.42:1);
        traffic+=impact*spec.traffic*(after?.84:1);
        if(here && !after && spec.closes){closed=true;restriction=spec.title+'の交通規制';}
        hint=after?'帰宅客が集中':here?spec.title:'近隣イベント';
        continue;
      }
      switch(e.type) {
        case 'rush': case 'late':
          demand+=strength*(e.type==='late'?1.48:1.68);
          boost+=strength*.29;
          if(age>32) supply+=strength*.34;
          shock=true; hint=here?(e.type==='late'?'深夜割増':'注文殺到'):'隣街から波及'; break;
        case 'promo':
          demand+=.44*strength; boost+=.21*strength;
          supply+=age>64?.27*strength:0; hint=hint||'広域キャンペーン'; break;
        case 'slump':
          if(here){demand*=.35;hint='注文が失速';} break;
        case 'supply':
          supply+=1.09*strength; hint=hint||'配達員が流入'; break;
        case 'shortage':
          supply*=1-.5*strength; boost+=strength*.16; hint=hint||'配達員不足'; break;
        case 'works':
          if(here){traffic+=.43;works=true;restriction=restriction||'道路工事による徐行';hint='工事渋滞';} break;
        case 'accident':
          traffic+=.48*strength;
          if(here){closed=true;restriction='事故による通行止め';hint='事故渋滞';} break;
      }
    }
    demand=openStores.length ? clamp(demand,0,3) : 0;
    // Quest activity attracts NPC riders even if this player sits it out.
    // A share affects the whole district and the rest the issuing brand.
    const questPressure=D.special?.pressure?.(s,z)??[0,0,0,0];
    supply=clamp(supply+rates.quest.general*questPressure.reduce((a,b)=>a+b,0),.15,3);
    const ratio=clamp(demand/supply,0,3);
    // Bundles reflect current order density. Price reacts to rider scarcity, independent
    // platform subsidies and unfinished orders. They need not move together.
    const backlog=m.backlog[z];
    const subsidy=(signal(m.seed,s.t,82,385+z)-.5)*.43;
    const pressure=drift ? clamp((ratio-1)*.26,-.20,.30) : clamp((ratio-1)*.19,-.16,.22);
    const price=clamp((.95+subsidy+pressure+boost+.12*backlog+(drift?.subsidy||0))*rates.regionalRate[z],.67,drift?2.1:1.91);
    const surge=price>=rates.threshold;
    const busy=(peak>.44 && demand>=1.03) || shock || demand>=1.92;
    const multi=rates.double[+busy]+(busy?rates.triple:0);
    const prior=m.trail?.[0]?.[z];
    const direction=(d,threshold)=>d>threshold?'上向き':d< -threshold?'下向き':'横ばい';
    const trend=warning?'予約増加':direction(demand-(prior?.[0]??demand),.12);
    const priceTrend=direction(price-(prior?.[1]??price),.054);
    const row={roadDay:((s.day*7919)^s.market.seed)>>>0,demand,supply,ratio,traffic:clamp(traffic,0,1),surge,hint,open:openStores.length,
      works,closed,restriction,trend,priceTrend,peak,peakName,boost,shock,openStores,backlog,price,busy,multi,tariff,questPressure};
    // Only present conditions enter this row. The schedule and future changes
    // stay private, and consulting the map never advances the offer RNG.
    if(drift){
      row.brandBonus=platforms.map((_,p)=>(p===drift.brand?drift.bonus*.74:0)-(p===drift.weak?drift.lull*.16:0));
      row.dispatch=platforms.map((_,p)=>(p===drift.brand?1+drift.bonus*1.7:1)*(p===drift.weak?1-drift.lull*.87:1));
    }
    const reach=districtFlow(s,z,row)*(drift&&!shock&&!surge ?
      Math.min(1,drift.dispatch*clamp((late?.53:.22)+ratio*.75,.25,1)):1);
    const raw=row.intensities=platforms.map((_,i)=>inputs(s,z,row,i,reach));
    const weights=row.weights=raw.map((v,i)=>enabled[i]?v:0);
    const odds=a=>1-Math.exp(-(a[0]+a[1]+a[2]+a[3]));
    const total=weights.reduce((a,b)=>a+b,0);
    row.multi=total?multi*weights.reduce((n,x,i)=>n+x*platforms[i].bundle,0)/total:0;
    row.frequency=odds(weights);
    row.quiet=odds(raw)<rates.quietOdds;
    if(!hint) row.hint=!openStores.length?'全店休業':row.quiet?'配車が途切れがち':ratio<.69?'競合が多い':surge?'単価上昇':peak>.53?'食事ピーク':trend==='上向き'?'客足が増加':late?'深夜営業':demand<.76?'注文少なめ':'通常営業';
    record.rows[z]=row;
    return row;
  }
  function nexPromo(s) { return noise(s.market.seed,Math.floor(s.t/180),201)>.4; }
  function campaign(s,p) {
    const z=D.traffic?.zone?.(s)??D.nodes[s.loc]?.z??5;
    const row=read(s,z),reach=row.dispatch?.[p]??1;
    const normal=campaignText(s,p);
    if(!row.openStores.some(store=>affiliated(p,store))||p===3&&!hasNex(s,z))return normal;
    const bonus=row.brandBonus?.[p]??0;
    const supply=reach<.55?'配車減少':reach>1.28?'配車増加':'';
    const premium=bonus>.10?'地域割増':'';
    const changes=[supply,premium,row.questPressure[p]>0?'臨時クエストで競合増':''].filter(Boolean).join('・');
    return changes?normal+' ／ '+D.zones[z].name+'で'+changes:normal;
  }
  function campaignText(s,p) {
    const rule=policy(s.day);
    switch (p) {
      case 0: return (s.rain?'雨天手当':'雨天時')+' 1件＋¥'+(rates.rainPay+rule.extraRain);
      case 1: return (read(s,5).peak>.48?'ピーク割増中':'食事時の割増')+' 最大¥'+(rates.peakPay+rule.extraPeak);
      case 2: return rates.longDistance+'km以上で＋¥'+(rates.longPay+rule.extraLong);
      case 3: return (nexPromo(s)?'新規獲得キャンペーン':'エリア限定手当')+' ＋¥'+(nexPromo(s)?rates.nexPay:rates.nexBase);
    }
  }
  const affiliated=(p,store)=>p!==3 || store.nex;
  // District ebbs are shared by all firms; thinner store coverage and stronger rider
  // competition increase the chance a district becomes quiet. No global wait timer.
  function districtFlow(s,z,row){
    const wave=signal(s.market.seed,s.t,rates.wave,440+z);
    const local=rates.reach[z];
    const downturn=clamp(.211+.105*(1-local)+.07*(1-row.ratio)-.12*row.peak,.074,.37);
    const ebb=clamp((wave-downturn+.052)/.23,0,1);
    const burst=clamp((wave-.69)*3.9,0,.94);
    const reach=local*(row.peakName==='深夜'?1.1:1)*(.77+.34*Math.min(1,row.open/4));
    return reach*(row.shock?1.38:(.08+.92*ebb**1.26)+burst);
  }
  function inputs(s,z,row,p,reach) {
    if(!row.open || p===3&&(!hasNex(s,z)||!row.openStores.some(a=>a.nex))) return 0;
    const {demand,ratio,peak,shock}=row;
    // Separate dispatch rhythms mean switching services is a meaningful hedge.
    const pulse=signal(s.market.seed,s.t,rates.pulses[p],514+11*z+p);
    const floor=shock?0:rates.cutoff[p]*(1-.42*peak);
    if(pulse<floor)return 0;
    const rhythm=shock?1:clamp(.27+1.46*pulse,.34,1.69);
    let k=1;
    if(p===1) k=.033+peak**1.24*1.79+(shock?.56:0);
    if(p===2) k=(.9+.23*(row.peakName==='深夜'))*(.89+.25*pulse);
    if(p===3) k=(.21+1.45*signal(s.market.seed,s.t,54,170+z))*(nexPromo(s)?1.42:.70);
    return rates.offer[p]*(row.dispatch?.[p]??1)*k*rates.footprint[p][z]*reach*rhythm*
      Math.min(1.62,demand**.65)*(.38+.62*ratio)/(1+rates.quest.dispatch*row.questPressure[p]);
  }
  const isFar=z=>z===0||z===8;
  const distant=neighbors.map((near,z)=>D.zones.map(r=>r.id).filter(i=>i!==z&&!isFar(i)&&!near.includes(i)));
  const kmTo=(a,b)=>D.traffic?.distance?.(a,b)??Math.hypot(D.nodes[a].x-D.nodes[b].x,D.nodes[a].y-D.nodes[b].y)*D.config.geography.unit;
  function destination(s,z,store,p,previous) {
    const profile=platforms[p],last=D.nodes[previous]?.z;
    const roll=D.rand(s);
    let zone=z;
    // Group a bundle along a corridor. Never send the same batch to both
    // outlying cities, or on a second intercity leg to chase the premium.
    if(last!=null&&(roll<.73||isFar(last)||isFar(z)))zone=last;
    else if(last==null) {
      const row=read(s,z),near=neighbors[z];
      // Edge restaurants serve nearby districts more often. Residents look
      // outside their own district when its merchants get overwhelmed.
      const edge=kmTo(store.node,z*9+4);
      const pull=near.reduce((n,k)=>n+read(s,k).demand,0)/near.length;
      const attraction=clamp(1+(edge-.75)*.115+(pull-row.demand)*.115,.72,1.26);
      let pool;
      if(isFar(z)){
        if(roll<profile.inbound*attraction)pool=roll<profile.inbound*.24?distant[z]:near;
      }else if(roll<profile.far)pool=[0,8];
      else if(roll<profile.far+profile.across*attraction)pool=distant[z];
      else if(roll<Math.min(.97,profile.far+(profile.across+profile.adjacent)*attraction))pool=near;
      if(pool)zone=weighted(s,pool,k=>{
        const demand=read(s,k).demand,km=kmTo(store.node,k*9+4);
        const homeOrders=D.zones[k].type==='res'?1.25:1;
        return homeOrders*(.65+.39*demand)/(profile.range+km)**2;
      });
    }
    let target=zone*9+rnd(s,0,8);
    // Short-hop dispatchers favor addresses on the store side of the district.
    const alternate=zone*9+(target%9+4)%9;
    if(target===store.node||target===previous||
      p===0&&alternate!==store.node&&alternate!==previous&&kmTo(store.node,target)>kmTo(store.node,alternate)+.78)target=alternate;
    if(target===store.node||target===previous)target=zone*9+(target%9+2)%9;
    return target;
  }
  // On long intercity links the next exit may still be many kilometres away.
  // Keep the district's stationary forecast separate from the rider's chance
  // of being selected while en route. Ordinary city blocks incur no penalty.
  function dispatchChance(s,z){
    const chance=read(s,z).frequency,leg=s.leg;
    if(!leg||!(s.mode==='move'||s.mode==='return'))return chance;
    const road=D.adj[leg.from].find(x=>x.to===leg.to)?.e;
    if(!road?.long)return chance;
    const km=leg.km*leg.remaining/leg.total;
    return chance/(1+(km/rates.intercity.pickupRadius)**rates.intercity.falloff);
  }
  function generate(s,z,platformOrNull=null,capacity=3) {
    if (capacity<1 || !regions[z]) return null;
    const addon=platformOrNull!==null;
    const row=read(s,z);
    const busy=row.busy;
    let p;
    if(addon) {
      p=platformOrNull;
      const strength=row.intensities[p];
      if (!strength || D.rand(s)>=rates.add[+busy]*platforms[p].add*clamp(strength/rates.offer[p],.21,1.65)) return null;
    } else {
      if(!row.frequency || D.rand(s)>=dispatchChance(s,z)) return null;
      p=weighted(s,[0,1,2,3],i=>row.weights[i]);
    }
    let n=1;
    if(!addon&&capacity>=2) {
      const roll=D.rand(s)/platforms[p].bundle, triple=busy&&capacity>=3 ? rates.triple : 0;
      n=roll<triple?3:roll<triple+rates.double[+busy]?2:1;
    }
    const pool=row.openStores.filter(a=>affiliated(p,a));
    const orders=[];
    let first;
    for(let i=0;i<n;i++) {
      const same=i>0 && (pool.length===1 || D.rand(s)<.51);
      const store=same?first:weighted(s,pool,a=>a===first?0:a.pop*(.64+.76*signal(s.market.seed,s.t,66,250+a.id)));
      if(!store) return null;
      if(!first) first=store;
      const to=destination(s,z,store,p,i?orders[i-1].to:null);
      const prep=Math.max(1,store.prep+rnd(s,-2,1)+Math.floor(row.demand*store.pop*.9));
      // Some of the prep is complete before dispatch, especially away from meal peaks.
      const off=!!row.peakName&&!['昼ピーク','夜ピーク'].includes(row.peakName)&&!row.busy&&!row.shock&&!(s.market.legacyDemo&&s.day===0);
      const advance=off?Math.min(prep-1,1+Math.floor(3*noise(s.market.seed,s.t,310+store.id))):0;
      orders.push({store:store.id,to,prep,orderedAt:s.t-advance,prepAdvance:advance,off});
    }
    // GO occasionally breaks out of its low floor. High premiums need not
    // coincide with multi-order batches. Preserve each platform's own dispersion.
    const shortage=clamp(row.ratio-rates.shortage.min,0,1);
    const spike=p===0 && D.rand(s)<.012+s.rain*.022+row.peak*.052+shortage*rates.shortage.odds ? .38+.45*D.rand(s) : 0;
    const jitter=rates.fareJitter[p]*(2*D.rand(s)-1);
    const premium=row.surge?Math.min(.18,.34*(row.price-rates.threshold)):0;
    const change=(row.brandBonus?.[p]||0)+(p===0?shortage*rates.shortage.steady:0)-row.questPressure[p]*rates.quest.fare;
    const factor=clamp(row.price+jitter+spike+premium+change,.65,row.brandBonus?2.4:2.18);
    return {p,orders,factor,peak:row.peak,tariff:row.tariff,rain:s.rain,promo:nexPromo(s),day:s.day};
  }
  function pay(s,offer,km,minutes) {
    const {p,orders,factor}=offer, cfg=platforms[p];
    const n=orders.length, rule=policy(offer.day??s.day);
    const base=cfg.base+cfg.km*km+cfg.extra*(n-1)+cfg.minute*Math.min(minutes,km*3.1+n*8);
    const campaignBonus=[
      (offer.rain??s.rain)>0 ? (rates.rainPay+rule.extraRain)*n : 0,
      (rates.peakPay+rule.extraPeak)*(offer.peak??read(s,5).peak),
      km>=rates.longDistance ? rates.longPay+rule.extraLong : 0,
      (offer.promo??nexPromo(s)) ? rates.nexPay : rates.nexBase
    ][p];
    return Math.round(Math.max(185,base*factor*(offer.tariff??read(s,5).tariff))+campaignBonus);
  }

  // Show the plain net rate. The highlight additionally considers the risk
  // of waiting at the final doorstep, without looking ahead in the simulation.
  function value(s,o,trip){
    const km=Math.max(0,trip?.extraKm??o.km??0);
    const minutes=Math.max(1,trip?.extraTime??o.eta??0);
    const net=(o.pay||0)-km*D.life.vehicles[s.vehicle].kmCost;
    const rate=Math.round(60*net/minutes);
    const end=trip?.steps?.at(-1)?.node??o.orders?.at(-1)?.to;
    const destination=D.nodes[end]?.z;
    const continuation=destination==null?null:read(s,destination).frequency;
    const c=rates.connection;
    const risk=continuation==null?0:Math.max(0,1-continuation/c.quiet)*(c.minutes+(isFar(destination)?c.remote:0));
    const hot=(trip?.extraTime??o.eta)>0&&60*net/(minutes+risk)>=cycles.strongRate&&net>=cycles.minNet&&
      (km<rates.longDistance||net>=km*cycles.longFloor);
    return {rate,hot,tag:hot?'高効率':'',destination,continuation};
  }
  // Keep a bounded trail of the local conditions actually visible to the player.
  // Compare only like-for-like idle rates (same apps, session and district).
  function observe(s){
    const m=s.market,t=s.t;
    if(!s.session){if(m.evidence)delete m.evidence;return null;}
    if(s.mode!=='idle'&&s.mode!=='delivery'&&!(s.mode==='move'&&s.moveOnline)&&!(s.mode==='return'&&s.homeOnline&&!s.session.forced))return null;
    const z=D.traffic?.zone?.(s)??D.nodes[s.loc].z,mask=s.enabled.reduce((n,b,i)=>n|b<<i,0);
    let book=m.evidence;
    if(book?.start!==s.session.start||book?.mask!==mask||
        !Number.isFinite(book?.cool)||!Number.isFinite(book?.surge)){
      m.evidence=book={start:s.session.start,mask,cool:-999,surge:-999};
    }
    if(!mask)return null;
    const row=read(s,z);
    // Old saves may have no local history. Discard malformed or obsolete
    // observations without touching the underlying market, offers or clock.
    if(!Array.isArray(book[z]?.samples))book[z]={samples:[],coolUntil:0,peakUntil:0};
    const e=book[z];
    e.samples=e.samples.filter(x=>x?.t>=t-cycles.window&&x.t<=t&&
      Number.isFinite(x.t)&&Number.isFinite(x.price)&&Number.isFinite(x.f));
    const last=e.samples.at(-1);
    if(last&&last.t===t)return null;
    const now={t,price:row.price,f:row.frequency};
    if(!last||t-last.t>=cycles.sample)e.samples.push(now);
    const area=D.zones[z].name;
    const pct=f=>Math.round(f*100)+'%';
    const previous=e.samples.filter(x=>x.t<=t-8);
    const wait=s.mode==='idle'?s.idleMin:0;
    const weakening=previous.find(x=>x.f>=.18&&x.price>=1&&
      now.f<=x.f*.55&&(now.price<=x.price-.14||wait>=9));
    if(weakening&&t-book.cool>=cycles.alertGap){
      const prior=weakening;
      const quote=wait>=9?'未受信 '+wait+'分':'単価 ×'+prior.price.toFixed(2)+'→×'+now.price.toFixed(2);
      book.cool=t;e.coolUntil=t+cycles.alertGap;e.peakUntil=0;
      // A single collapse should never produce several different warnings.
      e.samples=[now];
      return {key:'cool',z,text:area+'の市況が鈍化気味。'+(t-prior.t)+'分前から待機時の受信率 '+pct(prior.f)+'→'+pct(now.f)+'。'+quote+'。'};
    }
    if(row.surge&&now.f>=.15&&t-book.surge>=cycles.alertGap&&
        (!last||e.coolUntil>t||previous.some(x=>now.price-x.price>=.16))){
      const rebound=e.coolUntil>t;
      book.surge=t;e.peakUntil=t+cycles.alertGap;e.coolUntil=0;
      return {key:'surge',z,text:area+(rebound?'で単価が再上昇。':'で高単価。')+
        '現在 ×'+now.price.toFixed(2)+'、待機時の受信率 '+pct(now.f)+'。'};
    }
    return null;
  }
  D.market={prepare,badge,loadAt,crowds,prepRates,periodOf,init,tick,read,dispatchChance,observe,value,generate,pay,stores,isOpen,quests,platforms,campaign,force,weather,forecast,temperature,hasNex,holiday,schedule,policy,
    balance:{regions,week,rates,eventSpecs,holidays,holidayProfile,policies,cycles}};
})();
