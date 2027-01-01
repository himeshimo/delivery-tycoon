// Run after python assemble.py final. Requires Playwright and Microsoft Edge.
// Optional arguments are another build path and a directory for the local JP(E)Gs.
const assert = require('node:assert/strict');
const path = require('node:path'), fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const build = path.resolve(process.argv[2] || path.join(__dirname,'../REAL-CITY-TOKACHI-0.1.7.html'));
const previews = process.argv[3] && path.resolve(process.argv[3]);

function survey() {
  const w = railwater17, r = w.rails, j = r.junctions;
  const checks = new Set(), samples = [], crossings = [];
  let bytes=0, nonFinite=0, triangles=0, badIndices=0, mains=0, missed=0;
  function audit(mesh) {
    const g = mesh.geometry;
    if (checks.has(g)) return;
    checks.add(g);
    const n = g.attributes.position.count;
    for (const a of Object.values(g.attributes)) {
      bytes += a.array.byteLength;
      if (a.count !== n || a.array.some(v => !Number.isFinite(v))) nonFinite++;
    }
    if (g.index) {
      bytes += g.index.array.byteLength;
      if (g.index.array.some(v => v >= n)) badIndices++;
    }
    triangles += (g.index?.count || n) / 3;
  }
  for (const c of r.cells.values()) c.group.children.forEach(audit);
  for(const c of w.tieCells) {
    audit(c.mesh);
    bytes += c.mesh.instanceMatrix.array.byteLength;
    if (c.mesh.instanceMatrix.array.some(v=>!Number.isFinite(v))) nonFinite++;
  }
  for (const c of w.chunks) {
    c.meshes.forEach(audit);
    const [mark, cut, surface, bank] = c.meshes;
    if (mark.material.stencilWrite && cut.material.stencilWrite && mark.renderOrder < cut.renderOrder &&
        cut.renderOrder < surface.renderOrder && surface.position.y < mark.position.y &&
        surface.material.isMeshStandardMaterial && bank.material.isMeshStandardMaterial) mains++;
  }
  const nearest = (x,z,id) => {
    const y = railElevation(x,z,id);
    const target = j.near(-1,[x,y,z],[1,0],2,1.5).sort((a,b) => a.far-b.far)[0];
    if (!target) return null;
    const p = j.at(target.n,target.t).p;
    return {d:target.far, dy:Math.abs(y-p[1])};
  };
  for (const [id,,flat] of OSM.rails) {
    const q = unpack(flat);
    for (let k=1;k<q.length;k++) {
      const [x,z]=q[k-1], [a,b]=q[k], count=Math.ceil(Math.hypot(x-a,z-b)/2);
      for(let l=k===1?0:1;l<=count;l++) {
        const s=nearest(x+(a-x)*l/count,z+(b-z)*l/count,id);
        if(s) samples.push(s); else missed++;
      }
    }
  }
  const round = n => Math.round(n*10000)/10000;
  function summary(key) {
    const v=samples.map(o=>o[key]).sort((a,b)=>a-b);
    return {p99:round(v[Math.floor(.99*v.length)]),max:round(v.at(-1))};
  }
  for (const [x,z,,,,id] of INFRA.cross) {
    // The Nishi-Obihiro road crosses three tracks. Its panel centre is
    // deliberately offset. Compare with the actual referenced track.
    const q = unpack(OSM.rails.find(row=>row[0]===id)[2]);
    const closest = q.slice(1).map(([a,b],i)=>{
      const [u,v]=q[i], dx=a-u, dz=b-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz || 1)));
      return [u+t*dx, v+t*dz];
    }).sort(([a,b],[u,v])=>Math.hypot(x-a,z-b)-Math.hypot(x-u,z-v))[0];
    const s=nearest(...closest,id);
    crossings.push(s && [round(s.d),round(s.dy)]);
  }
  return { ...w.stats, masts:r.masts.length, railWays:OSM.rails.length, rings:GSI.water.length,
    waterPasses:mains, stationDry:!w.at(200,210), riverTest:w.at(-150,-2030),
    geometryCount:checks.size, bytes, triangles, badIndices, nonFinite, missed,
    samples:samples.length, d:summary('d'), dy:summary('dy'), crossings };
}

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  try {
    if(previews) fs.mkdirSync(previews,{recursive:true});
    const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
    const errors=[];
    p.on('pageerror', e=>{errors.push(e.message); console.error(e.stack)});
    p.on('console', m=>{ if (m.type()==='error') {errors.push(m.text());console.error(m.text().slice(0,400))} });
    p.on('request', r=>{if(/^https?:/.test(r.url())) errors.push(r.url())});
    await p.goto(pathToFileURL(build).href,{timeout:90000});
    await p.waitForFunction(()=>window.ready||document.querySelector('#loadtext')?.innerText.includes('できません'),null,{polling:75,timeout:90000});
    assert(await p.evaluate(()=>window.ready));
    const data = await p.evaluate(survey);
    const report = {edge:browser.version(),offline:true,survey:data,jumps:[]};
    await p.evaluate(()=>hideUI(true,false));
    for (const [spot,air,eye,label] of [
      [15,true,null,'satsunai-bridge'], [16,false,[3456,1.55,627,3479,.42,615],'rail-close'],
      [9,true,null,'tokachi-river'], [0,false,[209,11.2,243,234,9.3,254],'obihiro-platform'],
      [4,false,null,'airport'], [15,true,null,'return']
    ]) {
      report.jumps.push(await p.evaluate(([spot,air,eye])=>{
        jump(spot,air);
        if (eye) {pose(...eye); refresh(true)}
        draw();
        const r=railwater17, gl=renderer.getContext();
        return {spot:stops[spot][0],activeTracks:[...r.rails.cells.values()].filter(c=>c.group.visible).length,
          ties:r.tieCells.filter(c=>c.mesh.visible).reduce((a,c)=>a+c.mesh.count,0),
          waters:r.chunks.filter(c=>c.meshes[2].visible).length,stencil:gl.getContextAttributes().stencil,gl:gl.getError()};
      },[spot,air,eye]));
      if (previews) await p.screenshot({path:path.join(previews,label+'.jpg'),quality:91});
    }
    console.log(JSON.stringify(report,null,2));
    assert.deepEqual(errors,[]);
    assert.equal(data.railWays,data.tracks);
    assert.equal(data.rings,data.polygons);
    assert.equal(data.masts,0);
    assert(data.switches>0 && data.tracks>0 && data.waterGroups>0);
    assert.equal(data.waterPasses,data.waterGroups);
    assert(data.stationDry && data.riverTest);
    assert.equal(data.badIndices+data.nonFinite+data.missed,0);
    assert(data.d.max<.25 && data.dy.max<.17);
    assert(data.crossings.length>0 && data.crossings.every(s=>s && s[0]<.08 && s[1]<.08));
    const [first,,,,airport,last] = report.jumps;
    assert(first.activeTracks>0 && first.waters>0);
    assert.equal(airport.waters+airport.activeTracks+airport.ties,0);
    assert(report.jumps[1].ties>0 && report.jumps[3].ties>0);
    assert.deepEqual(first,last);
    assert(report.jumps.every(q=>q.stencil && !q.gl));
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
