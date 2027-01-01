// Offline same-pose comparisons. Only disposable HTML copies receive camera controls.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const viewport={width:1440,height:900};
const samples=[
 {id:'jr',label:'宿河原',title:'南武線の先頭車',note:'立川行きの前面表示、ワイパーとスカート、先頭台車の見え方を比較します。',area:3,train:0,side:4,forward:5.2},
 {id:'oda',label:'小田急登戸',title:'小田急線のホーム',note:'新宿行きの貫通扉、ライト、側面の帯とホーム端の間隔に注目してください。',area:0,train:1,side:4,forward:5.2},
 {id:'jrplatform',label:'宿河原',title:'跨線橋と南武線の編成',note:'反対側から、停車中の6両と線路、上屋、跨線橋の位置を確認します。',area:3,train:0,side:7.2,forward:6,h:2.7,aim:-5},
 {id:'deck',label:'登戸',title:'デッキから見た駅前広場',note:'乗降場、植栽帯、広場に面する商業ビルの位置を比較します。',area:0,nob:2,fov:64},
 {id:'rotary',label:'登戸',title:'交通広場の全景',note:'駅舎と連絡通路、導流帯や乗降場のつながりを見渡します。',area:0,nob:0,fov:57},
 {id:'passage',label:'登戸',title:'高架下の店舗前',note:'右手前のスターバックスとその先の吉野家、床の誘導ブロックを見比べます。',area:0,nob:10,fov:68},
 {id:'exit',label:'登戸',title:'③から通路へ',note:'駅から出て左がロータリー側、右が踏切側です。正面の扉と左手の案内板が目印です。',area:0,nob:4,fov:66},
 {id:'hidaka',label:'登戸',title:'小下がりと階段',note:'夜の小下がりから、日高屋と吉野家、通路へ上がる階段を確認します。',area:0,nob:5,fov:66,night:true},
 {id:'south',label:'向ヶ丘遊園',title:'南口の黒い駅名文字',note:'庇の上の切り文字と、時計のある妻面の位置を比べます。',area:2,board:0},
 {id:'southnight',label:'向ヶ丘遊園',title:'夜の南口',note:'暖白色に点灯した日本語・英字と、黒のままのロゴを比較します。',area:2,board:0,night:true},
 {id:'north',label:'向ヶ丘遊園',title:'夜の北口',note:'文字そのものを発光させず、従来の投光で壁面を照らします。',area:2,board:5,night:true},
 {id:'shuku',label:'宿河原',title:'改札正面と駅名看板',note:'南武線の帯と桜をあしらった三角形の看板、その下の改札口を比べます。',area:3,board:4}
];
const aerial=[
 [0,'登戸','小田急とJRのホーム上屋と連絡部、再整備前の広場'],
 [2,'向ヶ丘遊園','線路と上屋の向き、南北の駅前空間'],
 [3,'宿河原','跨線橋・ホームの位置、駅前道路との接続']
];
const code=`
const pairStep=rail.update;
rail.update=(dt,...rest)=>pairStep(0,...rest);
window.pairPose=({board,nob,train,night:atNight,side,forward,h=2.1,aim=-3,fov=54})=>{
 clearTour();setRoad();change(1,false);
 $('buildings').checked=$('rails').checked=$('roads').checked=$('enhance').checked=true;
 quality();
 if(board!=null)goto(views.filter(o=>o.board)[board]);
 if(nob!=null)goNob(nob);
 if(train!=null){
  rail.cue(train?'odakyu':'shuku');
  pairStep(5,cam,{enabled:true,full:true,night:false,volume:0});
  const t=rail.trains[train],a=t.path.at(t.d+forward),q=t.path.at(t.d+aim);
  x=a.x+cos(a.yaw)*side;y=a.y-sin(a.yaw)*side;eye=a.h+h;
  yaw=Math.atan2(q.x-x,q.y-y);pitch=Math.atan2(q.h+2.18-eye,hypot(q.x-x,q.y-y))
 }
 light(atNight?'night':'day');cam.fov=fov;cam.updateProjectionMatrix()
};
window.pairRead=({train})=>{
 const c=CityDemo.noboritoInfo(),t=rail.trains[train];
 const detail=scene.getObjectByName('Rail03');
 return {eye:c.eye,sight:c.sight,fov:c.fov,night:c.night,
  train:t&&{station:t.station,d:t.d,v:t.v,consist:t.carCount},
  detailed:detail?detail.children.filter(m=>m.visible&&m.name.endsWith('/ skin')&&/cab|middle/.test(m.name)).map(m=>({name:m.name,count:m.count})):null,
  triangles:c.triangles,calls:c.drawCalls}
};window.CityDemo={`;
async function capture(browser,src,dir,version,samples){
 const temp=path.join(dir,'.'+version+'-'+process.pid+'-pose.html'),target='window.CityDemo={';
 const html=fs.readFileSync(src,'utf8');
 assert(html.includes(target),'Missing CityDemo API');
 fs.writeFileSync(temp,html.replace(target,()=>code));
 const page=await browser.newPage({offline:true,viewport}),errors=[],records=[];
 try{
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.error(errors.at(-1))}});
  await page.goto(pathToFileURL(path.resolve(temp)).href,{timeout:90000});
  await page.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:90000});
  await page.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint,#drive,#live,#plateBar{display:none!important}'});
  for(const s of samples){
   await page.evaluate(s=>window.pairPose(s),s);
   await page.waitForTimeout(700);
   await page.waitForFunction(()=>!(CityDemo.fusion()?.core?.pending>0),null,{timeout:30000});
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   const state=await page.evaluate(s=>window.pairRead(s),s);
   const image=version+'-'+s.id+'.jpg';
   await page.screenshot({path:path.join(dir,image),quality:93});
   records.push({id:s.id,image,...state});
   console.log(version,s.id,state.train||'');
  }
  assert.deepEqual(errors,[]);
  return records
 }finally{await page.close();fs.unlinkSync(temp)}
}
const readJPG=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
function report(pairs,dir){
 const photos=aerial.filter(([i])=>fs.existsSync('work/fusion/air'+i+'.jpg')).map(([i,name,note])=>
  `<figure id="area-${i}"><img src="${readJPG('work/fusion/air'+i+'.jpg')}" alt="${name}駅付近の空中写真"><figcaption><b>${name}</b>${note}</figcaption></figure>`).join('');
 const entries=pairs.map(({view:s,old:a,new:b},i)=>{
  const no=String(i+1).padStart(2,'0'),info=a.train? (' · 停車中 '+a.train.consist+'両'):'';
  return `<section id="scene-${i}"><h2><small>${no}　${s.label}　·　${a.night?'夜':'昼'}</small>${s.title}</h2>
  <p>${s.note}</p>
  <div class="pair">
   <figure><img src="${readJPG(path.join(dir,a.image))}" alt="${s.title} 旧版"><figcaption>0.2.4　SouthLight</figcaption></figure>
   <figure><img src="${readJPG(path.join(dir,b.image))}" alt="${s.title} 新版"><figcaption>0.3</figcaption></figure>
   <input aria-label="${s.title}の境界を動かす" type="range" min="0" max="100" value="50">
  </div>
  <div class="details"><span>画角 ${a.fov}°${info}　·　撮影位置と向きが一致</span>${photos.includes('id="area-'+s.area+'"')?'<a href="#area-'+s.area+'">駅周辺の空中写真 ↓</a>':''}</div>
  </section>`
 }).join('');
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>REAL CITY 川崎 ｜ 鉄道と駅の新旧比較</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#10191d;color:#eff4f3;font:16px/1.7 system-ui,"Yu Gothic UI",sans-serif}
 main,nav{max-width:1720px;margin:auto;padding:0 4vw}header{padding:44px 0 22px}h1,h2,h3,p,figure{margin:0}
 small{display:block;color:#8ae6c7;font:600 13px/2 system-ui;letter-spacing:.09em}h1{font-size:clamp(26px,4vw,52px);letter-spacing:-.02em}
 h2{font-size:clamp(22px,2.6vw,34px);line-height:1.5}p{color:#bdcdd0;margin:7px 0 20px;max-width:54em}
 nav{display:flex;align-items:center;gap:6px;position:sticky;top:0;background:#10191de8;backdrop-filter:blur(12px);padding-block:10px;z-index:4;overflow-x:auto;border-bottom:1px solid #385259}
 button,select{font:inherit;font-size:14px;border:1px solid #486468;color:#e3edeb;background:#1c3036;border-radius:6px;padding:7px 13px;cursor:pointer}select{min-width:130px;max-width:45vw}
 button{white-space:nowrap}button[aria-pressed=true]{background:#8ae6c7;color:#10232b;border-color:transparent}
 section,footer{padding:36px 0;border-bottom:1px solid #385259}section,figure{scroll-margin-top:75px}
 .pair,.air{display:grid;grid-template-columns:1fr 1fr;gap:10px;position:relative}
 figure{position:relative}img{display:block;width:100%;border-radius:5px}
 .pair img{aspect-ratio:8/5}.pair figcaption{position:absolute;top:10px;left:10px;padding:3px 10px;border-radius:4px;background:#121b20de;color:#fff;font-weight:650;font-size:13px}
 .pair figure+figure figcaption{left:auto;right:10px;background:#8ae6c7;color:#142323}
 input{display:none}.wipe .pair{display:block;--split:50%;--edge:calc(var(--split) - 1px)}
 .wipe .pair figure+figure{position:absolute;inset:0;clip-path:inset(0 0 0 var(--split))}
 .wipe .pair:after{content:"";position:absolute;inset-block:0;left:var(--edge);width:2px;background:white;pointer-events:none;box-shadow:0 0 7px #000a}
 .wipe input{display:block;position:absolute;margin:0;inset:0;width:100%;height:100%;cursor:ew-resize;appearance:none;background:transparent;z-index:2}
 input::-webkit-slider-thumb{appearance:none;border-radius:50%;width:32px;height:32px;background:#fff;border:9px solid #408b78;box-shadow:0 0 8px #0009}
 .details{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:11px;color:#99afb4;font-size:13px}a{color:#93d7c4;text-underline-offset:.25em}
 .air{grid-template-columns:repeat(3,1fr);gap:16px}.air figure{color:#acc2c4;font-size:15px}.air b{display:block;color:white;font-size:20px;margin:10px 0 3px}
 footer{font-size:14px;line-height:2;color:#acc2c4}
 @media(max-width:780px){.pair,.air{grid-template-columns:1fr}nav{gap:4px}button,select{font-size:13px;padding:8px 7px}.details{font-size:12px}section{padding:25px 0}}
 </style></head><body>
 <main><header><small>REAL CITY　/　KAWASAKI　　0.2.4 → 0.3</small><h1>鉄道と駅の新旧比較</h1>
 <p>宿河原・登戸・向ヶ丘遊園の${pairs.length}景を同じ視点から撮影しました。「重ねる」を選ぶと、境界線を左右に動かして細部を比べられます。</p></header></main>
 <nav><select aria-label="地点を選ぶ"><option value="">地点を選ぶ</option>${pairs.map(({view:s},i)=>'<option value="scene-'+i+'">'+(i+1)+'　'+s.label+'　'+s.title+'</option>').join('')}${photos?'<option value="aerial">空中写真</option>':''}</select>
 <button aria-pressed="true" id="side">並べる</button><button aria-pressed="false" id="wipe">重ねる</button></nav>
 <main>${entries}
 ${photos?`<section id="aerial"><small>国土地理院　/　2019年度</small><h2>空中写真で見る駅と周辺道路</h2>
 <p>出典は国土地理院「<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>」の年度別空中写真です。2019年6～11月撮影の画像を接合し、比較用に切り出しました。上が北です。線路や駅の位置照合に使えます。撮影後の整備状況、車両や駅正面、高架下の細部は確認できません。</p>
 <div class="air">${photos}</div></section>`:''}
 <footer>撮影環境　Windows · Microsoft Edge · 1440 × 900 · オフライン · 詳細表示<br>
 車両　<a href="https://github.com/Himeyama/nambu-simulator">Himeyama / 南武線シミュレーター</a> の車両形状と描画処理を改変。個人試遊と開発検証用です。<br>
 地図　© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>（ODbL） · 国土交通省 Project PLATEAU 川崎市 3D都市モデル加工（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>） · 国土地理院 標高タイル加工
 </footer></main>
 <script>
 const buttons=document.querySelectorAll('button');
 for(const button of buttons)button.onclick=()=>{
  const mark=[...document.querySelectorAll('section')].find(s=>s.getBoundingClientRect().bottom>85);
  const top=mark?.getBoundingClientRect().top;
  document.body.classList.toggle('wipe',button.id==='wipe');
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
  if(mark)scrollBy(0,mark.getBoundingClientRect().top-top)
 };
 for(const input of document.querySelectorAll('input'))input.oninput=()=>input.parentElement.style.setProperty('--split',input.value+'%');
 document.querySelector('select').onchange=e=>{document.getElementById(e.target.value)?.scrollIntoView();e.target.value=''};
 </script></body></html>`
}
const oldFile='../../../../outputs/REAL-CITY-0.2.4-SouthLight-Play.html';
const newFile='REAL-CITY-0.3-Play.html';
async function main(){
 const [, ,old=oldFile,latest=newFile,out='work/v03']=process.argv;
 const dir=path.join(out,'pairs');
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const scenes=[];
  const a=await capture(browser,old,dir,'old',samples),b=await capture(browser,latest,dir,'new',samples);
  for(let i=0;i<samples.length;i++){
   const s=samples[i],x=a[i],y=b[i];
   for(const key of ['eye','sight'])assert(x[key].every((v,k)=>Math.abs(v-y[key][k])<1e-6),s.id+' '+key);
   for(const key of ['fov','night','train'])assert.deepEqual(y[key],x[key]);
   assert.equal(y.night,!!s.night);
   if(s.train!=null){
    assert.equal(y.train.station,s.train?'小田急登戸':'宿河原');
    assert.equal(y.train.v,0);assert.equal(y.train.consist,s.train?10:6);
    const bodies=y.detailed.filter(m=>m.name.startsWith(s.train?'Odakyu 4000':'E233 Nambu'));
    assert.equal(bodies.reduce((n,m)=>n+m.count,0),y.train.consist);
    assert.equal(x.detailed,null)
   }
   scenes.push({view:s,old:x,new:y})
  }
  const photos=aerial.filter(([i])=>fs.existsSync('work/fusion/air'+i+'.jpg')).map(([i])=>i);
  fs.writeFileSync(path.join(out,'pairs.json'),JSON.stringify({viewport,edge:browser.version(),photos,scenes},null,2)+'\n');
  const html=path.join(out,'REAL-CITY-0.3-Compare.html');
  fs.writeFileSync(html,report(scenes,dir));
  const p=await browser.newPage({offline:true,viewport});
  await p.goto(pathToFileURL(path.resolve(html)).href);
  assert.equal(await p.locator('.pair').count(),samples.length);
  await p.locator('#wipe').click();
  const loaded=await p.evaluate(async()=>{
   await Promise.race([Promise.all([...document.images].map(img=>img.decode())),new Promise((_,bad)=>setTimeout(()=>bad(Error('image timeout')),8000))]);
   const slider=document.querySelector('input');
   slider.value=35;slider.dispatchEvent(new Event('input'));
   return getComputedStyle(document.querySelector('.pair figure+figure')).clipPath
  });
  assert(loaded.includes('35%'),loaded);
  await p.locator('#side').click();
  assert.equal(await p.locator('body').getAttribute('class')||'','');
  console.log({html,pairs:scenes.length,photos,loaded})
 }finally{await browser.close()}
}
module.exports={samples,code,oldFile,newFile};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
