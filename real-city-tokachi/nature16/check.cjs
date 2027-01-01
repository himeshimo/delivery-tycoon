// Run from the module with node nature16/check.cjs PATH_TO_HTML.
// Existing local Edge and Playwright are sufficient. No remote data or artifacts.
const {chromium} = require('playwright');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

(async()=>{
  const browser = await chromium.launch({channel:'msedge',headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({offline:true,viewport:{width:1080,height:608}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(pathToFileURL(path.resolve(process.argv[2])).href,{timeout:90000});
    await page.waitForFunction(()=>window.ready,null,{timeout:90000});
    const summary = await page.evaluate(()=>{
      const saved=seed;
      const near={}, far={}, expected=()=>{
        seed=saved;
        for(let i=0;i<16;i++)rnd();
        return seed;
      };
      canopy12(near,3000,325,6);
      const stable=seed===saved;
      canopy12(far,3000,325,6,undefined,1);
      const compatible=stable && seed===expected();
      seed=saved;
      const same=near.grove16.trunk[0].every((v,i)=>v===far.grove16.lump[0][i]);
      return {compatible,same};
    });
    assert.ok(summary.compatible && summary.same);
    for(const i of [0,45,1,37,3,0]){
      const stats=await page.evaluate(i=>{
        S.cab=i===45||i===3;
        jump(i,false);
        draw();
        const tally={};
        scene.traverseVisible(obj=>{
          if(!obj.name.startsWith('nature16/'))return;
          const k=obj.name.slice(9);
          tally[k]=(tally[k]||0)+obj.count;
          if(!obj.geometry.userData.shared13 || !obj.instanceMatrix.array.every(Number.isFinite))throw Error(k);
        });
        return {area:stops[i][0],tally};
      },i);
      console.log(stats);
      const {leaf1=0,leaf2=0,leaf3=0,trunk,grass}=stats.tally;
      assert.ok(trunk>0 && trunk===leaf1+leaf2+leaf3);
      if(i===1||i===45)assert.ok(grass>0);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
