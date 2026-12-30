/* Recreate the paired local gallery with the preserved 0.1.6 and the station edition. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const digest=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const current=process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-station.html',old=process.argv[2]||'REAL-CITY-TOKACHI-0.1.6.html';
const dest=process.argv[3]||'preview/gates';
const views=['北改札','南改札','発車案内','改札内','高架ホーム'];
(async()=>{
 assert.equal(digest(old),'eb66dbe7d0fa8faa3be0d2f1e731d43a60979c314b2b2d8a7ff22061d716f0ca');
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
    const pose=await p.evaluate(([i,before])=>{
     if(!before){
      if(i===0){Hall16.enter();Hall16.key('KeyH')}
      else $('south boardView switchPanel platformView'.split(' ')[i-1]).click();
      Led16.update(0)
     }else{
      hideUI(true,false);
      Object.assign(S,before.state)
     }
     refresh(true);draw();
     return {state:{...S},camera:[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov],gl:renderer.getContext().getError()}
    },[i,poses[i]||null]);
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
 <title>帯広駅　駅設備の比較 ｜ REAL CITY — TOKACHI</title>
 <style>
 *{box-sizing:border-box}body{margin:0 auto;padding:4vh 4vw;max-width:1850px;background:#0e1d24;color:#edf4f3;font:15px "Yu Gothic UI",sans-serif}
 a,small{color:#96ebc7}small{letter-spacing:.15em;font-weight:700}h1{font-size:clamp(20px,2.4vw,36px);margin:10px 0 20px}
 header,nav,article{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}button{padding:10px 20px;border-radius:8px;border:1px solid #42606a;background:none;color:inherit;font:inherit;cursor:pointer}
 [aria-pressed=true]{background:#a3efd0;color:#0e2326;font-weight:bold}article{align-items:flex-start;gap:16px}figure{flex:1 1 410px;margin:16px 0}
 img{width:100%;display:block;border-radius:6px}figcaption{padding:9px 0;color:#abc5c6}figure+figure figcaption{color:#9eecce}
 p{margin:8px 0;line-height:1.8;color:#b9cbce}strong{color:white}
 </style>
 <header><small>REAL CITY　/　TOKACHI　　K31</small><a href="REAL-CITY-TOKACHI-0.1.6-station.html#gate=north">帯広駅で改札を試す →</a></header>
 <h1>帯広駅　改札と発車案内</h1><nav></nav><article><figure><figcaption>0.1.6　改修前</figcaption><img alt="改修前"></figure>
 <figure><figcaption>0.1.6　駅設備版</figcaption><img alt="駅設備版"></figure></article>
 <p>左右は同じ視点で撮影しました。<strong>試遊中は G で駅に移動し、W で通過します。</strong> R で入場と出場を切り替え、Esc で元の場所に戻れます。<br>行先と発車時刻はゲーム内の表示例です。機器の配置や外観には推定が含まれます。</p>
 <script>
 const photos=`+JSON.stringify(shots)+`,titles=`+JSON.stringify(views)+`;
 const images=document.images,bar=document.querySelector('nav');
 titles.forEach((v,i)=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>{
  [...bar.children].forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
  images[0].src=photos[i].before;images[1].src=photos[i].after;
 };bar.append(b)});bar.firstChild.click()
 </script></html>`;
 const gallery=path.join(dest,'駅設備比較.html');
 fs.writeFileSync(gallery,html);
 fs.writeFileSync(path.join(dest,'angles.json'),JSON.stringify({old:digest(old),current:digest(current),poses:poses.map(p=>p.camera),issues},null,2)+'\n');
 console.log('Five camera pairs match',issues)
})().catch(e=>{console.error(e.message,e.stack?.slice(0,320));process.exitCode=1})
