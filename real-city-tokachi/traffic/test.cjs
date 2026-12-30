// node traffic/test.cjs PATH_TO_OFFLINE_HTML [output-directory]
// Local Edge + Playwright. No network or map source access during this run.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1184,height:666},offline:true}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,300))});
  await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2])).href,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:90000});
  const placements=await p.evaluate(()=>traffic14.locate().map(q=>{
   let g=new Batch();traffic14.fill(g,cells.get(key(q.x,q.z)));
   return {...q,present:g.signals13?.guides14?.some(k=>k.index===q.index)??false}
  }));
  console.log(placements);
  if(process.argv[3])for(let i of [0,4,6,7,8]){
   const stats=await p.evaluate(i=>{
    hideUI(true,false);S.air=S.drive=S.run=S.cab=false;
    let {x,z,a}=traffic14.locate()[i===8?0:i],v=i===8?-29:20;
    pose(x-v*sin(a),1.62,z+v*cos(a),x-(v-33)*sin(a),6.4,z+(v-33)*cos(a));refresh(true);draw();
    return [renderer.info.render.triangles,[...signs.keys()].filter(k=>k.includes('@plate14'))]
   },i);console.log(i,stats);
   await p.screenshot({path:path.join(process.argv[3],'tr'+i+'.jpg'),quality:94})
  }
  assert.deepEqual(errors,[]);assert.equal(placements.length,8);
  for(let q of placements)assert.ok(q.present,'missing direction sign '+q.index)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
