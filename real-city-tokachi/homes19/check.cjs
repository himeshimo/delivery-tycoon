/* Edge + Playwright from the module root. Only aggregated test results are written. */
const assert=require('node:assert/strict');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const views=[
 [3014.44,1.72,351.97,3028,2.13,363.05],
 [3020.2,1.65,414,3034,2.65,404],
 [3021,1.69,433,3006,2.24,440],
 [3024,1.70,470,3008,2.9,457],
 [3022.28,1.58,438,3044,3.08,422],
 [3025,1.75,453,3042,3.83,460]
];
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.9.html')).href,{timeout:120000});
  await page.waitForFunction(()=>window.ready,null,{timeout:120000});
  for(let i=0;i<views.length;i++){
   await page.evaluate(({v,cab})=>{
    S.air=false;S.cab=cab;pose(...v);hideUI(true,false);refresh(true);draw()
   },{v:views[i],cab:i===4});
   if(process.argv[3])await page.screenshot({path:resolve(process.argv[3],'homes-'+i+'.jpg'),quality:92})
  }
  const result=await page.evaluate(()=>{
   const stats={footprints:GSI.b.length,rendered:0,porch:0,veranda:0,garage:0,tank:0,sideYards:0,gables:0,nonFinite:0,roadHits:0,roofDefects:0,midGables:0};
   const before=seed,original={...homes19};
   for(const k of ['porch','veranda','garage','tank'])homes19[k]=(...args)=>{stats[k]++;return original[k](...args)};
   homes19.garden=(g,...args)=>{
    const first=g.p.length;
    original.garden(g,...args);
    if(g.p.length>first){
     stats.sideYards++;
     for(let i=first;i<g.p.length;i+=3){
      if(overRoad(g.p.buf[i],g.p.buf[i+2],0,0))stats.roadHits++
     }
    }
   };
   homes19.gable=(g,q,...params)=>{
    // Check plan-area coverage of both slopes and matching geometry in LOD 1.
    const measure=points=>{
     let s=0;
     for(let i=0;i<points.length;i++){
      const p=points[i],v=points[(i+1)%points.length];
      s+=p[0]*v[1]-v[0]*p[1];
     }
     return Math.abs(s)*.5
    };
    const active=original.gable(g,q,...params);
    if(active){
     stats.gables++;
     let area=0;
     const sampler={face(q,c,tex){if(tex===10)area+=measure(q.map(p=>[p[0],p[2]]))}};
     if(original.gable(sampler,q,...params.slice(0,-1),1))stats.midGables++;
     if(Math.abs(area-measure(q))>1e-4)stats.roofDefects++;
    }
    return active
   };
   try{
    for(const cell of cells.values())for(const b of cell.b){
     const [x,z]=b;
     if(!(x>2500&&x<3360&&z>50&&z<673))continue;
     const g=new Batch(true);
     seed=(x*5017+z*14969)|0;
     building(g,...b,0);
     if(g.p.length)stats.rendered++;
     for(let i=0;i<g.p.length;i++)if(!Number.isFinite(g.p.buf[i]))stats.nonFinite++;
     g.release17()
    }
   }finally{Object.assign(homes19,original);seed=before}
   return stats
  });
  console.log(JSON.stringify({browser:browser.version(),views:views.length,...result,errors},null,2));
  assert.equal(result.footprints,111303);
  for(const k of ['porch','veranda','garage','tank','sideYards','gables'])assert(result[k]>0,k);
  assert.equal(result.gables,result.midGables);
  assert.equal(result.roadHits+result.roofDefects+result.nonFinite,0);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
