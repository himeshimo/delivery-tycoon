const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 fs.mkdirSync('preview',{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 try{
 let page=await b.newPage({viewport:{width:1360,height:768},offline:true}),errors=[],net=[],p=async f=>page.evaluate(f);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 let t=Date.now();
 await page.goto(require('url').pathToFileURL(path.join(__dirname,process.env.OUT||'test.html')).href,{timeout:90000});
 await page.waitForFunction(()=>window.ready,null,{timeout:30000});
 let results={bootMS:Date.now()-t,edge:b.version(),cpu:require('os').cpus()[0].model,net,errors};
 results.stats=await p(()=>{
  let gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
  let corrected=0,residual=0,maxGrade=0,toe=0,counts={},replacement=0,slope=[],sunk=0,peak=0,n=0,tooLow=[],station=[],hot=[],undef=[];
  for(let [i,[code,f]] of GSI.b.entries()){
   let [x,z,w,d]=bounds(f);if(stationRetired13(i)||skip(x,z,w,d)||extraSkip(x,z,i)){replacement++;continue}
   let q=unpack(f),A=T.ShapeUtils.area(q.map(([x,y])=>new T.Vector2(x,y))),L=0,H=ground(x,z);
   q.forEach((p,j)=>L=max(L,dst(p,q[(j+1)%q.length])));
   let type=inferUse(x,z,abs(A),L,code,i);counts[type]=(counts[type]||0)+1;
   if(!Number.isFinite(H))undef.push(i);
   if(abs(A)>130){let hotel=hotels.find(a=>hypot(x-a[0],z-a[1])<min(17,.34*max(w,d)));if(hotel)hot.push([i,hotel[3]])}
   let r=max(...q.map(p=>ground(...p)-H)),deep=-min(...q.map(p=>ground(...p)-H));
   if(code>=3111)continue;
   let [floorY,bottom,top]=plinth(x,z,q);
   if(floorY-H>.00001)corrected++;
   residual=max(residual,top-floorY);
   for(let k=0;k<q.length;k++){
    let [u,v]=q[k],[U,V]=q[(k+1)%q.length],N=Math.ceil(hypot(u-U,v-V));
    for(let a=0;a<N;a++){
     let y=ground(mix(u,U,a/N),mix(v,V,a/N));
     toe=max(toe,(bottom<floorY-.054?bottom-.35:floorY-.16)-y);
     maxGrade=max(maxGrade,y-floorY)
    }
   }
   slope.push(max(r,deep));peak=max(peak,r,deep);
   if(r>1.15)sunk++;
   if(r>2.3)tooLow.push([i,x,z,r,type]);
   n+=q.length
  }
  slope.sort((a,b)=>a-b);
  for(let i of [0,1,2,3,4,7,8]){let q=stops[i][2];station.push([stops[i][0],ground(q[3],q[5])])}
  return {corrected,residual,maxGrade,toe,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,counts,station,footprints:GSI.b.length,replacement,undef,vertices:n,buildings:slope.length,p95:slope[floor(.95*slope.length)],p99:slope[floor(.99*slope.length)],peak,sunk,tooLow,hot,tracks:ROWIndex.size,shop:storeLog}
 });
 fs.writeFileSync('model.json',JSON.stringify(results.stats));delete results.stats.shop;
 await page.click('#openStores');assert.equal(await page.locator('#shoplist button').count(),168);
 for(let [k,j] of [['バーガーキング',12],['スターバックス',13],['六花亭',null],['マクドナルド',null]]){
  if(!await p(()=>$('directory').open))await page.click('#openStores');
  await page.fill('#query',k);if(j===12)await page.screenshot({path:'preview/finder.jpg'});
  await page.locator('#shoplist button').first().click();
  if(j!==null)assert.equal(await p(()=>S.area),j);
  assert(await p(()=>Number.isFinite(S.x)&&Number.isFinite(S.z)&&S.air))
 }
 results.finder='pass';
 let reports=[];
 for(let low of [false,true]){
  if(low){await page.click('#help');await page.click('#quality')}
  for(let n of [0,1,2,3,4,42,43,39])for(let cab of [false,true]){
   let row=await page.evaluate(async ([n,cab])=>{
    let t=performance.now();S.cab=cab;jump(n,false);fullRender=true;draw();
    const jumpMS=performance.now()-t;
    let stamps=[];
    await new Promise((done,fail)=>{
     function shot(t){
      try{
       S.yaw+=.002;draw();stamps.push(t);
       if(stamps.length<51)requestAnimationFrame(shot);else done()
      }catch(e){fail(e)}
     }requestAnimationFrame(shot)
    });
    stamps=stamps.slice(5);
    let dt=stamps.slice(1).map((t,k)=>t-stamps[k]).sort((a,b)=>a-b);
    let gl=renderer.getContext(),pixel=new Uint8Array(4),syncDraw=[];
    for(let j=0;j<14;j++){
      let start=performance.now();S.yaw+=.003;draw();gl.readPixels(680,380,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      if(j>1)syncDraw.push(performance.now()-start)
    }
    syncDraw.sort((a,b)=>a-b);
    return {cab,drawMedianMS:syncDraw[6],drawMaxMS:syncDraw.at(-1),name:stops[n][0],low,jumpMS,fps:45000/(stamps.at(-1)-stamps[0]),ms95:dt[42],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,signs:signs.size,gl:renderer.getContext().getError()}
   },[n,cab]);reports.push(row);console.log(row.name,cab,low,row.fps.toFixed(1),row.triangles)
  }
 }
 results.reports=reports;
 results.stops=await p(()=>{
  let l=stops.map((a,j)=>{jump(j,true);draw();return [j,a[0],camera.position.y,signs.size]});
  for(let t of retail){stream(t.x,t.z,true)}
  let poses=[];for(let i of [0,1,2,3,4,7,8,11,12,13,14,15,16,18,19,20,21,22])poses.push(stops[i]);
  return {l,poses,total:signs.size,labels:Array.from(signs.keys(),s=>s.split('|')[0])}
 });
 assert.equal(results.stops.l.length,64);
 assert(results.reports.every(r=>r.gl===0&&r.triangles>0)&&!errors.length&&!net.length);
 fs.writeFileSync('bench.json',JSON.stringify(results,null,2));console.log('gpu',results.stats.gpu,'errors',errors,net,results.stops.total);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
