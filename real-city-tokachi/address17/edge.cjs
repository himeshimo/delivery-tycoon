const {chromium}=require('playwright'),path=require('node:path'),url=require('node:url');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
  const entry=path.resolve(__dirname,'..',process.argv[2]||'REAL-CITY-TOKACHI-0.1.7.html');
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  const errors=[],remote=[],checks=[];
  try {
    const p=await b.newPage({viewport:{width:1360,height:820},offline:true});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',req=>{if(/^https?:/.test(req.url()))remote.push(req.url().split('?')[0])});
    await p.goto(url.pathToFileURL(entry).href,{timeout:90000});
    await p.waitForFunction(()=>window.ready,null,{timeout:65000});
    async function check(action,expected){
      const s=await p.evaluate(()=>{
        const el=document.getElementById('address'),box=el.getBoundingClientRect();
        const [x,z]=focus();
        return {label:el.textContent,title:el.title,air:S.air,drive:S.drive,running:S.run,
          place:stops[S.area][0],distance:S.drive?Math.round(S.s):null,
          visible:box.width>0&&box.height>0&&box.left>=0&&box.top>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&
              el.scrollWidth<=el.clientWidth+1&&getComputedStyle(el).visibility==='visible',
          expected:Address17.lookup(x,z)};
      });
      console.log(action,s.place,s.label,s.distance??'');
      assert(s.visible,action+' clipped');
      assert.equal(s.label,s.expected,action+' stale');
      assert(s.title.includes(s.air?'注視点':'現在地'),action+' title');
      assert(s.label && s.label!=='住所データ外',action+' invalid');
      if(expected)assert.equal(s.label,expected,action);
      delete s.expected; checks.push({action,...s});return s;
    }
    const press=k=>p.keyboard.press(k);
    const click=id=>p.locator('#'+id).click({timeout:15000});
    const seek=async m=>{
      await p.locator('#seek').fill(String(m));
      await p.locator('#seek').dispatchEvent('change');
    };
    await click('air');assert((await check('駅前・俯瞰','帯広市 西2条南12丁目')).air);
    await click('road');assert(!(await check('駅前・地上','帯広市 西2条南12丁目')).air);
    await press('2');await check('札内ジャンプ','幕別町 札内北栄町');
    await press('3');await check('柏林台・地上','帯広市 西17条南1丁目');
    await click('air');await check('柏林台・俯瞰','帯広市 西17条北1丁目');
    await press('4');await check('フレスポ・俯瞰','帯広市 稲田町');
    await click('openStores');assert.equal(await p.locator('#found').textContent(),'168 件');
    await p.locator('#query').fill('バーガーキング');
    await p.locator('#shoplist button').first().click();
    const shop=await check('検索→店舗へ移動','帯広市 西5条南34丁目');
    assert(shop.place.includes('バーガーキング'));
    await click('go');
    const start=await check('空港へ自動走行開始');
    assert(start.drive&&start.running);
    await click('rate');
    await p.waitForFunction(previous=>S.drive&&S.run&&document.getElementById('address').textContent!==previous,start.label,{timeout:30000});
    const moving=await check('走行中の町丁目変更');assert(moving.distance>0&&moving.running);
    await seek(16800);await check('郊外の走行位置');
    await p.setViewportSize({width:800,height:640});await check('小画面の走行位置');
    await seek(24772);await check('空港終点','帯広市 泉町');
    await click('exit');await click('air');await press('5');
    await check('空港・俯瞰','帯広市 泉町');
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
    const report={browser:'Edge '+b.version(),offline:true,remote,errors,checks};
    if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
    console.log(report.browser,checks.length,'checks OK');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
