/* Plans describe a preferred day. Only player actions move the clock, spend money,
 * start a session or put it to bed. All continuous effects share life.tick. */
(() => {
  'use strict';
  const D=globalThis.DT;
  const wrap=m=>((m%1440)+1440)%1440;
  const keys=['wake','start','pause','resume','end','bed'];
  const scheduleOf=values=>Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
  const preset=(id,name,desc,pros,cons,quest,schedule,goal)=>({
    id,name,desc,pros,cons,quest,schedule:scheduleOf(schedule),goals:[goal,goal*5,goal*20]
  });
  const styles=[
    preset(0,'朝型','朝の注文から昼の山まで働く。','午後を自由に使える','朝は営業店が少なめ',
      'GO ライトで短距離を積み重ねる',[360,420,600,630,840,1320],10000),
    preset(1,'昼夜ピーク集中型','昼と夜の間は自宅で回復。','注文の多い時間に集中','往復の時間と燃料が必要',
      'GO スタンダードか食事時の臨時枠',[540,660,840,1050,1290,60],13000),
    {...preset(2,'通し稼働型','昼から夜まで走り、途中でひと息。','件数と総売上を稼ぎやすい','長時間の負担が翌日に残る',
      '短距離中心なら GO チャレンジも視野に',[510,630,900,930,1290,30],15000),goals:[15000,90000,360000]},
    preset(3,'夕方・夜型','昼は自由に過ごし、夕方から出発。','夕食の高需要を狙える','夜の不発を挽回しにくい',
      'GO ライトと夕方の臨時枠を併用',[630,990,1170,1190,1380,135],10000),
    preset(4,'深夜攻略型','夜から日付をまたいで稼働。','競合が減る都心に好機','深夜の郊外は注文が途切れやすい',
      'GO ライトを軸に夜の地区指定を確認',[780,1200,1410,0,210,300],11500),
    preset(5,'生活優先型','夕食の時間を狙い、日中は趣味や休養に。','心身に余力を残せる','固定費に対して売上が少なめ',
      '週の件数を追わず、ライトか不参加',[510,1035,0,0,1305,1410],6000),
    {...preset(6,'自由設定','毎日の相場と体調で予定を決める。','急な高騰に合わせやすい','長時間稼働を自分で管理',
      '見込める稼働日数と件数で選ぶ',[660,660,0,0,660,180],0),goals:D.config.goals.slice()}
  ];
  const cfg={
    startingHunger:30,minimumHunger:15,pressureStart:70,mealAlert:80,
    sleeping:1.25,awake:4.4,working:1.45,late:1.1,effort:.9,mealBreak:65,
    pressureBody:.10,pressureMind:.08,pressureDrive:1.15,
    leisureLimit:180,leisureDecay:75,workDrive:.65,workSat:.035,restSat:.10
  };
  // Body, mind, motivation and drowsiness change per hour. These rates replace
  // the default rest rates. A meal never grants a second set of recovery points.
  const option=(name,desc,minutes,cost,rates,joy=0,food=0)=>({name,desc,minutes,cost,rates,joy,food});
  const options={
    free:option('自由時間','気分転換で意欲と満足度が上がる',60,0,[-3,-9,6,3],.52),
    coffee:option('コーヒー','眠気を抑えて気持ちを切り替える',15,80,[-3,-11,9,-15],.12),
    rest:option('休憩','身体疲労を中心に休める',45,0,[-11,-7.5,5,-5]),
    nap:option('仮眠','眠気と睡眠不足を軽くする',30,0,null),
    bath:option('入浴','心身の緊張を緩めて満足度を上げる',25,70,[-10,-12,4,2],.42),
    prep:option('出発準備','荷物を整えて稼働意欲を高める',15,0,[-1,-4,15,2]),
    snack:option('軽食','短時間で空腹を和らげる',10,180,[-6,-4,2,0],.04,28),
    store:option('コンビニ食','空腹を抑えてひと息つく',20,390,[-10,-6,5,0],.17,52),
    dine:option('外食','ゆっくり座って疲労と空腹を回復',40,780,[-14,-11,7,1],.62,82),
    homeMeal:option('自宅で食事','生活費内で自炊して空腹と疲労を回復',25,0,[-9,-8,5,0],.32,65)
  };
  const road=['snack','store','dine'];
  function init(s){
    Object.assign(s,{style:6,schedule:{...styles[6].schedule},ended:false,hunger:cfg.startingHunger,
      lastMeal:0,meals:0,activity:null,activityAt:0,homeCare:0});
  }
  function first(s){
    // Rebase only the unplayed first morning. Later edits are advice, not a time warp.
    const t=s.schedule.wake;
    if(s.day!==0||s.sessions.length||s.session)return;
    const slept=wrap(t-s.schedule.bed)||480;
    const shortage=Math.max(0,D.life.cfg.sleepHours*60-slept);
    s.lastSleep=s.rhythmSpan=slept;
    s.lastNap=false;s.sleepDeficit=Math.min(D.life.cfg.debtMax,shortage/60);
    s.sleepQuality=Math.round(D.clamp(96-shortage/14,55,96));
    s.body=8+shortage/23;s.mind=14+shortage/34;s.sleepy=9+shortage/8;
    s.hunger=D.clamp(cfg.startingHunger+Math.round((slept-480)/80),cfg.minimumHunger,35);
    s.t=s.minute=s.lastWake=s.rhythm=t;
    for(const row of s.logs)row.t=t;
    s.flow=[];s.flowSeq=0;
    s.rng=s.seed; // Identical seed, calendar and weather across starting styles.
    D.market.init(s);s.market.openingWaves=true;
    D.special?.init(s);
  }
  function validSchedule(v){
    if(!v||typeof v!=='object'||Array.isArray(v)||keys.some(k=>!Number.isInteger(v[k])||v[k]<0||v[k]>=1440))return false;
    if(v.start===v.end||v.pause===v.resume)return true;
    const [a,b,c]=[v.pause,v.resume,v.end].map(t=>wrap(t-v.start));
    return a>0&&a<b&&b<c;
  }
  function valid(s){
    if(s.history.some(h=>h.once!==undefined&&h.once!=='休養'&&!validSchedule(h.once)))return false;
    if(!Number.isInteger(s.style)||!styles[s.style]||!validSchedule(s.schedule)||
        typeof s.ended!=='boolean'||(s.ended&&s.session)||
        !Number.isFinite(s.hunger)||s.hunger<0||s.hunger>100||
        !Number.isSafeInteger(s.lastMeal)||s.lastMeal<0||s.lastMeal>s.t||
        !Number.isSafeInteger(s.meals)||s.meals<0||
        !Number.isSafeInteger(s.homeCare)||s.homeCare<0)return false;
    if(s.activity===null)return s.activityAt===0;
    if(typeof s.activity!=='string'||!Object.hasOwn(options,s.activity)||
        !Number.isInteger(s.activityAt)||s.activityAt<0||s.activityAt>s.t||s.until<=s.t)return false;
    const span=s.until-s.activityAt;
    if(s.activity==='homeMeal'?span>30:span!==options[s.activity].minutes)return false;
    return s.session?s.mode==='break'&&road.includes(s.activity)&&s.breakStyle===-1:
      s.mode===(s.activity==='nap'?'sleep':'rest');
  }
  function migrate(s){
    // Previous versions have no meal history. Preserve outstanding paid food breaks.
    init(s);
  }
  function actions(s){
    const ids=s.session?road:Object.keys(options);
    const busy=!s.ready||s.mode!==(s.session?'idle':'home')||!!(s.job||s.offer||s.prompt);
    return ids.map(id=>{
      const {name,desc,minutes,cost,food}=options[id];
      const disabled=busy||cost>0&&s.cash<cost||food>0&&s.hunger<cfg.minimumHunger;
      return {id,name,desc,minutes,cost,food,disabled};
    });
  }
  function startActivity(s,id){
    const o=actions(s).find(x=>x.id===id);
    if(!o||o.disabled)return false;
    const mode=s.session?'break':id==='nap'?'sleep':'rest';
    if(!D.life.action(s,mode))return false;
    if(o.cost){
      D.expense(s,o.cost,'living');
      if(s.session){
        for(const book of [s.session,s.history[s.day]])book.breakCost=(book.breakCost||0)+o.cost;
      }
    }
    s.activity=id;s.activityAt=s.t;s.breakStyle=-1;s.mode=mode;s.until=s.t+o.minutes;
    if(s.session){s.advice=null;s.nextAdvice=s.until+75}
    D.log(s,o.name+'　'+o.minutes+'分'+(o.cost?'　¥'+o.cost:''));
    return true;
  }
  function act(s,a,v){
    if(a==='todayPlan'){
      const h=s.history[s.day];
      if(v==='reset')delete h.once;
      else if(v==='rest')h.once='休養';
      else if(validSchedule(v)&&v.start!==v.end)h.once=scheduleOf(keys.map(k=>v[k]));
      else return false;
      D.log(s,v==='reset'?'本日分を基本予定に戻しました。':'今日の予定だけ変更しました。明日の基本予定はそのままです。');
      return true;
    }
    if(a==='style'){
      if(!Number.isInteger(v)||!styles[v])return false;
      const style=styles[v];
      s.style=v;s.schedule={...style.schedule};
      if(!s.ready)s.goals=style.goals.slice();
      else D.log(s,'基本の予定を「'+style.name+'」に変更。売上目標はそのままです。');
      return true;
    }
    if(a==='schedule'){
      if(!validSchedule(v))return false;
      s.schedule=scheduleOf(keys.map(k=>v[k]));
      return true;
    }
    if(a==='endDay'){
      if(!s.ready||s.mode!=='home'||s.session||s.prompt)return false;
      s.ended=!s.ended;
      D.log(s,s.ended?'今日の稼働を終了。寝るまでは自由時間。気が変わったら再出発できます。':'稼働終了を取り消しました。','good');
      return true;
    }
    if(a==='living')return startActivity(s,v);
    return null;
  }
  function depart(s){s.ended=false}
  function wake(s){s.ended=false;s.homeCare=0;if(s.receipt)s.receipt.rested=true}
  function supper(s,time){
    if(time>0&&s.hunger>=cfg.minimumHunger){
      s.activity='homeMeal';s.activityAt=s.t;
    }
  }
  function stop(s){
    const id=s.activity;
    const mealBreak=s.mode==='break'&&s.breakStyle===2;
    const minutes=mealBreak?D.life.breaks[2].minutes:options[id]?.minutes;
    const start=mealBreak?s.until-minutes:s.activityAt;
    // Only time actually spent eating counts. Interruptions keep their partial
    // hunger relief, but a single bite does not reset the whole meal clock.
    if((mealBreak||options[id]?.food)&&s.t-start>=minutes/2){
      s.meals++;s.lastMeal=Math.min(s.t,start+minutes);
    }
    s.activity=null;s.activityAt=0;
    return id;
  }

  // Plans are anchored to the departure day. A break ending at midnight
  // belongs to yesterday's night shift, even if today's plan is a day off.
  const custom={朝:[420,840],昼:[660,840],夜:[1020,1320],深夜:[1200,1650],昼夜:[660,840,1050,1290]};
  const planOf=(s,d=s.day)=>s.history[d]?.once?(s.history[d].once==='休養'?'休養':'自由'):s.plan[d%7];
  const timesOf=(s,d=s.day)=>typeof s.history[d]?.once==='object'?s.history[d].once:s.schedule;
  function windows(s,d){
    if(d<0)return [];
    const plan=planOf(s,d),p=timesOf(s,d),b=d*1440;
    if(plan==='休養')return [];
    const span=t=>p.start+wrap(t-p.start);
    const a=custom[plan]??(p.start===p.end?[]:p.pause===p.resume?[p.start,span(p.end)]:[p.start,span(p.pause),span(p.resume),span(p.end)]);
    const out=[];
    for(let i=0;i<a.length;i+=2)out.push({from:b+a[i],to:b+a[i+1],resume:i>0,day:d});
    return out;
  }
  function windowAt(s){
    const p=timesOf(s),m=s.minute,plan=planOf(s);
    if(plan==='自由'&&p.start!==p.end&&p.end>p.start){
      const part=slot(p,m);
      if(m>=p.start||s.day===0||planOf(s,s.day-1)!=='深夜'&&!s.history[s.day-1]?.once)return {fixed:true,planned:part.work};
    }
    const planned=[...windows(s,s.day-1),...windows(s,s.day)].some(w=>s.t>=w.from&&s.t<w.to);
    return {planned,fixed:planned||plan!=='自由'||p.start!==p.end};
  }
  function agenda(s){
    const all=[];
    for(let i=-1;i<=7;i++)all.push(...windows(s,s.day+i));
    const active=all.find(w=>w.from<=s.t&&s.t<w.to);
    const next=all.find(w=>w.from>s.t);
    const paused=!!(next?.resume&&all.some(w=>w.day===next.day&&w.to<=s.t));
    return {active,next,paused,free:timesOf(s).start===timesOf(s).end&&planOf(s)==='自由'};
  }
  function slot(p,m){
    const elapsed=wrap(m-p.start),split=p.start!==p.end&&p.pause!==p.resume;
    const inside=elapsed<wrap(p.end-p.start);
    const pause=inside&&split&&elapsed>=wrap(p.pause-p.start)&&elapsed<wrap(p.resume-p.start);
    return {split,inside,pause,work:inside&&!pause};
  }
  // Hunger has one work penalty, used by both actual movement and the fatigue
  // forecast. It cannot force a break, change the clock or produce a refusal.
  function strain(s){
    return s.hunger>cfg.pressureStart?(s.hunger-cfg.pressureStart)/(100-cfg.pressureStart):0;
  }
  function tick(s,{km=0,slope=0}={}){
    if(!s.schedule)return null;
    const sleeping=s.mode==='nap'||s.mode==='sleep',working=!!s.session&&!sleeping&&s.mode!=='break';
    const mealBreak=s.mode==='break'&&s.breakStyle===2;
    const item=options[s.activity];
    const food=mealBreak?cfg.mealBreak/D.life.breaks[2].minutes:
      item?.food&&s.t-s.activityAt<item.minutes?item.food/item.minutes:0;
    const last=s.meals?s.t-s.lastMeal:s.vigil;
    const late=D.clamp((last-330)/300,0,1);
    const awake=D.clamp((s.vigil-480)/480,0,1);
    const effort=km>0?D.clamp(D.life.vehicles[s.vehicle].effort/9+slope*.35,0,1.6):0;
    const cost=sleeping?cfg.sleeping:cfg.awake+cfg.late*(late+.45*awake)+(working?cfg.working+effort*cfg.effort:0);
    s.hunger=D.clamp(s.hunger+(food?-food:cost/60),0,100);

    // The schedule rewards a sustainable rhythm in small increments. Repeated
    // style switches and starting/cancelling an activity give no instant boost.
    const {work,pause}=slot(timesOf(s),s.minute);
    let drive=0,joy=0,scale=1;
    if(working&&work&&s.mode!=='return'&&s.dutyMin<=540){
      drive=cfg.workDrive*D.clamp((88-s.motivation)/30,0,1);
      joy=cfg.workSat;
    }
    if(!working&&!sleeping){
      const care=!s.session&&(item||s.mode==='hobby'||s.mode==='rest');
      if(care)s.homeCare++;
      if(care)scale=Math.exp(-Math.max(0,s.homeCare-cfg.leisureLimit)/cfg.leisureDecay);
      if(item)joy+=item.joy*scale;
      if((care||s.session)&&pause)joy+=cfg.restSat*scale;
      if(care&&s.style===5&&!work)joy+=.14*scale;
    }
    return {rates:item?.rates,drive,joy,scale};
  }

  // Search peak boundaries once per civil day. This reads the actual weekday
  // and holiday curves, and never draws an event or reveals a surge ending.
  const peaks=new Map();
  function findPeak(s){
    if(!peaks.has(s.day)){
      const starts=[];
      let old='';
      for(let i=0;i<2880;i++){
        const label=D.market.periodOf(s.day+Math.floor(i/1440),i%1440);
        if(old!==label&&label.endsWith('ピーク'))starts.push({nextPeak:s.day*1440+i,peakName:label});
        old=label;
      }
      if(peaks.size>8)peaks.clear();
      peaks.set(s.day,starts);
    }
    return peaks.get(s.day).find(p=>p.nextPeak>s.t);
  }
  function advice(s){
    if(!s.schedule||s.mode!=='idle'||s.streakMin<40)return null;
    const p=s.schedule,part=slot(p,s.minute);
    const remaining=wrap(p.resume-s.minute);
    if(part.pause&&remaining>=15&&s.style===1){
      return {kind:'home',text:'昼の予定はここまで。'+D.clock(p.resume)+' の再出発に備えて、自宅で食事や仮眠を取ろうか。'};
    }
    if(s.hunger>=cfg.mealAlert)return {kind:'rest',text:'お腹が空いてきた。次の依頼の前に、食事を取ってひと息つこう。'};
    if(part.pause&&remaining>=15)return {kind:'rest',text:'予定していた休憩の時間だ。次の稼働に備えて少し休もうか。'};
    if(p.start!==p.end&&!part.inside&&wrap(s.minute-p.end)<45&&s.session.work>=90){
      return {kind:'home',text:'帰宅を予定していた時間だ。明日の体調も考えて切り上げようか。'};
    }
    return null;
  }
  function note(s,travel){
    const {active,paused,free}=agenda(s),r=s.history[s.day],q=D.special?.summary(s),row=D.market.read(s,D.game.zone(s));
    const need=s.goals[0]-r.gross,remaining=s.goals[1]-D.game.period(s,7);
    const why=s.rain&&q?.active?'雨の募集を確認':row.surge?'この地区は割増中':row.frequency>.35?'受信の見込みあり':remaining>s.goals[1]*(7-s.day%7)/7?'週間目標に遅れ':'出発は自由';
    if(!active)return free?'':(paused?'予定は休憩中':'予定外の稼働')+' ・ '+why;
    const left=active.to-s.t;
    if(left>Math.max(35,travel+15))return '';
    const condition=Math.max(s.body,s.sleepy,s.mind)>=70||left<=travel?'帰路に余裕を':need<=0&&s.goals[0]?'目標達成、ここで一区切り':row.surge?'割増中、短距離も候補':row.quiet?'今は静か、早めの帰宅も':'短い案件を優先';
    return D.clock(active.to)+' 区切り ・ 帰路'+Math.ceil(travel)+'分 ・ '+condition;
  }
  function hint(s){
    const p=timesOf(s),m=s.minute,a=agenda(s),part={work:!!a.active,inside:!!a.active||a.paused,pause:a.paused,split:a.paused},flex=a.free;
    const {nextPeak,peakName}=findPeak(s);
    const after=x=>s.t+(wrap(x-m)||1440);
    const nextStart=a.next?.from??nextPeak;
    const lead=part.pause?Math.min(35,Math.floor(wrap(p.resume-p.pause)/3)):35;
    const soon=!part.work&&nextStart-s.t<=lead;
    const passed=wrap(p.bed-p.wake)>0&&wrap(m-p.wake)>=wrap(p.bed-p.wake);
    const late=(m>=1290||m<300)&&!part.inside&&!soon&&wrap(m-p.wake)>120;
    const night=s.ended||(s.t-s.lastWake>120&&!part.inside&&!soon&&(late||passed||wrap(p.bed-m)<=75));
    const bed=passed||s.sleepy>=93?m:p.bed;
    const wake=wrap(p.wake-bed)<180?wrap(bed+450):p.wake;
    const phase=s.ended?'稼働終了':part.pause?'休憩予定':part.work?'稼働予定':night?'就寝準備':soon?'出発前':D.market.periodOf(s.day,m);
    const answer=(kind,text)=>({kind,text,night,nextStart,nextPeak,peakName,bed,wake,phase,agenda:a});
    const working=!!s.session,go=working?'work':'depart';
    const zone=D.game.zone(s),market=D.market.read(s,zone);
    const today=s.history[s.day],week=D.game.period(s,7),weekly=s.goals[1];
    const met=s.goals[0]>0&&today.gross>=s.goals[0];
    const behind=weekly&&week<weekly*(s.day%7+(s.day%7===6?1:0))/7;
    const special=D.special?.summary(s);
    const hot=market.surge&&!market.quiet;
    const wet=s.rain&&!s.gear.includes(1)&&D.life.vehicles[s.vehicle].shelter<.6;
    const tired=Math.max(s.mind,s.body,s.sleepy)>=75;
    if(!working&&!s.ended&&part.work&&s.t===a.active.from&&!tired&&s.hunger<cfg.mealAlert)return answer('depart',a.active.resume?'再出発の時間。夜の相場と体調を確認しよう。':'出発予定の時刻。待機する地区とアプリを選ぼう。');
    if(!working&&s.ended)return answer(s.hunger>=55?'meal':tired||passed?'sleep':'free',s.hunger>=55?'お疲れさま。まずは食事を取ろう。':tired?'身体を休めてから、次の起床時刻を決めよう。':'好きなことをして過ごそう。再出発もできます。');
    if(!working&&s.receipt&&!s.receipt.rested&&!met){
      if(s.hunger>=42)return answer('meal',part.pause&&s.style===1?'食事を取って夜ピークに備えよう。売上は次の出発に引き継ぎます。':'食事を取ってひと休み。今日の売上は次の出発に引き継ぎます。');
      if(tired||night||s.motivation<30)return answer('rest','無理せず休もう。目標が残っていても、今日はここで終えられます。');
      if(!soon&&!part.work&&!flex)return answer('rest',D.clock(nextStart)+' の再出発まで、休憩や自由時間に使えます。');
      return answer('depart','休憩のあとはいつでも再出発できます。');
    }
    if(tired)return answer(working?'home':night?'sleep':'rest',working?
      '疲労が強い。帰りの余力を残して自宅へ戻ろう。':
      night?'疲れが残りそう。今夜は早めに眠ろう。':'疲労が強い。仮眠か長めの休憩を取ってから判断しよう。');
    if(night)return answer(working?'home':'sleep',working?'帰り道を考えるとそろそろ帰宅の時間。':
      '今日はここで区切って、就寝と起床の時刻を決めよう。まだ出発もできます。');
    if(s.hunger>=cfg.mealAlert)return answer('meal',working?
      '空腹で疲れが出やすい。次の依頼の前に軽食を取ろう。':'出発前に自宅で食事を。空腹を抑えると長く走りやすい。');
    if(!working&&!flex&&!part.work&&!part.pause&&!soon&&!night&&!hot&&!special?.unread&&a.next&&planOf(s)!=='休養')return answer('wait','今は自由時間。予定まで進めても食事・睡眠は自動で取りません。');
    if(hot&&!wet)return answer(go,D.zones[zone].name+'で単価が上向き。予定を変えて短い案件を狙う手もある。');
    if(part.pause&&!soon){
      if(s.style===1)return answer(working?'home':'rest',working?
        '昼の予定はここまで。帰宅して夜ピークに備えよう。':
        D.clock(p.resume)+' まで自宅で食事や仮眠を。夜ピークに備えよう。');
      return answer('rest',s.style===2?'午後は短く休み、夜ピークに向けて体力を温存しよう。':
        D.clock(p.resume)+' からの稼働を前に、ひと息つこう。');
    }
    if(soon&&s.style===1&&part.pause)return answer(go,'夜ピークが近い。体調に余裕があれば再出発しよう。');
    if(special?.unread&&special.title&&(special.active||special.upcoming))return answer('wait',special.title+'の新着あり。条件を見てから予定を調整しよう。');
    if(met&&!behind)return answer(working?'home':'rest','今日の目標を達成。余った時間を休養や趣味に使える。');
    if(wet)return answer('wait',hot?'雨で単価が上向き。雨具と帰宅の余力を確認してから判断しよう。':
      '雨で心身を消耗しやすい。雨具を用意するか、天気の回復を待とう。');
    if(planOf(s)==='休養')return answer('rest','今日は休養の予定。自由時間や趣味を楽しもう。');
    if(behind&&!market.quiet&&s.style!==5)return answer(go,'今週の売上は目標より遅れ気味。短時間だけ追加で走る選択もある。');
    if(market.quiet&&part.work)return answer('wait','この地区は注文が途切れがち。出発先やオンラインのアプリを見直そう。');
    if(soon||part.work)return answer(go,s.style===4?'深夜は営業店の多い地区を選ぼう。帰りの距離にも注意。':
      soon?'出発予定が近い。待機する地区と装備を選ぼう。':working?'この時間は稼働の予定。無理せず相場を見て選ぼう。':'稼働予定の時間。出発先を決めて走り出そう。');
    if(!flex&&wrap(m-p.end)<wrap(m-p.wake))return answer('rest','予定の稼働時間は終了。自由時間を楽しんでも、もう少し走ってもいい。');
    if(flex&&market.peakName.endsWith('ピーク'))return answer(go,market.peakName+'の時間。受信率と単価を見て、待機先を選ぼう。');
    if(flex)return answer(go,'体調と相場を確認。出発するか、'+D.clock(nextPeak)+' の'+peakName+'を待とう。');
    return answer('wait',D.clock(nextStart)+' の出発まで、食事や自由時間で気持ちを整えよう。');
  }

  D.living={timesOf,planOf,note,agenda,windows,windowAt,styles,cfg,init,first,migrate,valid,validSchedule,actions,act,hint,advice,depart,wake,supper,stop,tick,strain};
})();
