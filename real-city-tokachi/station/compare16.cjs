const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const digest=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const current=process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-open.html',old=process.argv[2]||'REAL-CITY-TOKACHI-0.1.6-signs.html';
const dest=process.argv[3]||'preview/open';
const views=[
 ['北改札','gate=north'],['南改札','gate=south'],['東通り','gate=east'],['西側から','gate=east'],
 ['改札前の床',56],['改札内',57],['東通りの入口',54],['高架ホーム',58]
];
const links=views.map(([,spot,mode])=>typeof spot==='string'?spot:'place='+spot+'&view='+(mode||'d'));
fs.mkdirSync(dest,{recursive:true});
(async()=>{
 assert.equal(digest(old),'63fecd705e23b5eec642a6decb366f5aea520d2886021eab49a23ef93009553b');
 const b=await chromium.launch({channel:'msedge',headless:true});
 const shots=[],poses=[],issues=[];
 try{
  for(const file of [current,old]){
   const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
   p.on('pageerror',err=>issues.push(err.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
   await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:90000});
   await p.waitForFunction(()=>window.ready,null,{timeout:90000});
   for(let i=0;i<views.length;i++){
    const pose=await p.evaluate(([i,before,spot,mode])=>{
     hideUI(true,false);
     if(before){
      Object.assign(S,before.state)
     }else if(i<4){
      if(!i){Hall16.enter();Hall16.key('KeyH')}
      else $('south hallView switchPanel'.split(' ')[i-1]).click()
     }else{
      if(Hall16.active){Hall16.key('Escape');hideUI(true,false)}
      S.cab=mode==='c';jump(spot,false)
     }
     Led16.update(0);refresh(true);draw();
     return {state:{...S},camera:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov],gl:renderer.getContext().getError()}
    },[i,poses[i]||null,...views[i].slice(1)]);
    assert.equal(pose.gl,0);
    if(file===current)poses.push(pose);else assert.deepEqual(pose.camera,poses[i].camera);
    const tag=file===current?'after':'before';
    const bytes=await p.screenshot({path:path.join(dest,tag+i+'.jpg'),quality:93});
    (shots[i]||={})[tag]='data:image/jpeg;base64,'+bytes.toString('base64');
   }
   await p.close()
  }
 }finally{await b.close()}
 assert.deepEqual(issues,[]);
 const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>帯広駅　改札からホームへ ｜ REAL CITY — TOKACHI</title>
 <style>
 *{box-sizing:border-box}body{margin:0 auto;padding:4vh 4vw;max-width:1850px;background:#0e1d24;color:#edf4f3;font:15px "Yu Gothic UI",sans-serif}
 a,small{color:#96ebc7}small{letter-spacing:.15em;font-weight:700}h1{font-size:clamp(20px,2.4vw,36px);margin:10px 0 20px}
 header,nav,article{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}button{padding:10px 20px;border-radius:8px;border:1px solid #42606a;background:none;color:inherit;font:inherit;cursor:pointer}
 [aria-pressed=true]{background:#a3efd0;color:#0e2326;font-weight:bold}article{align-items:flex-start;gap:16px}figure{flex:1 1 410px;margin:16px 0}
 img{width:100%;display:block;border-radius:6px}figcaption{padding:9px 0;color:#abc5c6}figure+figure figcaption{color:#9eecce}
 p{margin:8px 0;line-height:1.8;color:#b9cbce}strong{color:white}
 </style>
 <header><small>REAL CITY　/　TOKACHI　　0.1.6</small><a href="REAL-CITY-TOKACHI-0.1.6-open.html#gate=east">試遊版でこの場所を開く →</a></header>
 <h1>帯広駅　改札からホームへ</h1><nav></nav><article><figure><figcaption>0.1.6　案内表示修正版</figcaption><img alt="改修前"></figure>
 <figure><figcaption>0.1.6　改札開放版</figcaption><img alt="改札開放版"></figure></article>
 <p>同じ位置と画角で撮影しています。<strong>G で北改札へ、F で東通りへ。</strong> 画面上の「ホーム」で発車案内に近づけます。<br>改札上の方面看板と壁を取り除きました。通路の発車標と番線への誘導は残しています。時刻は試遊用の例です。</p>
 <script>
 const photos=`+JSON.stringify(shots)+`,titles=`+JSON.stringify(views.map(v=>v[0]))+`,links=`+JSON.stringify(links)+`;
 const images=document.images,bar=document.querySelector('nav');
 titles.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>{
  [...bar.children].forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
  const link=document.querySelector('header a');
  link.hash=links[i];
  link.textContent=i===3?'東通りで「西側から見る」を選択 →':'試遊版でこの場所を開く →';
  images[0].src=photos[i].before;images[1].src=photos[i].after;
 };bar.append(b)});bar.firstChild.click()
 </script></html>`;
 const gallery=path.resolve('駅構内比較.html');
 fs.writeFileSync(gallery,html);
 const viewer=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await viewer.newPage({offline:true});
  p.on('pageerror',e=>issues.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  await p.goto(pathToFileURL(gallery).href);
  for(const [i,hash] of links.entries()){
   await p.locator('nav button').nth(i).click();
   const result=await p.evaluate(async()=>{
    const photos=Array.from(document.images);
    await Promise.all(photos.map(el=>el.decode()));
    return [document.querySelector('header a').hash,...photos.map(el=>el.naturalWidth)]
   });
   assert.deepEqual(result,['#'+hash,1366,1366])
  }
  for(const hash of ['gate=north','gate=south','gate=east','place=58&view=d']){
   const test=await viewer.newPage({offline:true});
   test.on('pageerror',e=>issues.push(e.message));
   test.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
   await test.goto(pathToFileURL(path.resolve(current)).href+'#'+hash);
   await test.waitForFunction(()=>window.ready,null,{timeout:90000});
   const result=await test.evaluate(()=>[Hall16.active?(Hall16.status.mode==='hall'?'east':Hall16.status.south?'south':'north'):S.area,renderer.getContext().getError()]);
   assert.deepEqual(result,[hash.startsWith('gate')?hash.slice(5):Number(new URLSearchParams(hash).get('place')),0]);
   await test.close()
  }
  assert.deepEqual(issues,[])
 }finally{await viewer.close()}
 fs.writeFileSync(path.join(dest,'angles.json'),JSON.stringify({old:digest(old),current:digest(current),views,poses:poses.map(p=>p.camera),issues},null,2)+'\n');
 console.log(views.length,'camera pairs match',issues)
})().catch(e=>{console.error(e.message,e.stack?.slice(0,320));process.exitCode=1})
