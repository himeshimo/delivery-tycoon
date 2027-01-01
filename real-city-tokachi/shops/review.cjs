const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
try{
 let page=await b.newPage({viewport:{width:1250,height:735},offline:true});
 page.on('pageerror',e=>console.error(e.stack));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,1000))});
 await page.goto(require('url').pathToFileURL(path.join(__dirname,process.env.OUT||'../test.html')).href,{timeout:90000});
 await page.waitForFunction(()=>window.ready,null,{polling:50,timeout:28000});
 console.log('steps',await page.evaluate(()=>stops.map((t,i)=>i+'='+t[0]).slice(25)));
 let shots=process.argv.slice(2);
 for(let id of shots){
  let result=await page.evaluate(id=>{
    if(typeof hideUI==='function')hideUI(true);
    if(id.startsWith('s')){
      let num=+id[1];
      jump(stops.findIndex(s=>s[0]===districtStops12()[num][0]),id.endsWith('a'))
    }else jump(parseInt(id),id.endsWith('a'));
    if(!S.air)mode12(id.endsWith('c'));
    fullRender=true;draw();if(typeof hud==='function')hud(true);
    return [renderer.info.render.triangles,signs.size,active.size,S.x,S.z];
  },id);
  await page.screenshot({path:path.join(__dirname,'preview/'+(process.env.PRE||'')+id+'.jpg'),quality:94,timeout:90000});
  console.log(id,result)
 }
 let cuts=await page.evaluate(()=>{
 let list=[]; for(let e of links){
   let [a,b,r]=e;if(r[1]!==1||!retiredAisles12.has(r[0]))continue;
   if(cutAisle12(a,b,r))list.push(e)
  }
 let total=[];for(let c of cells.values())for(let [a,b,r] of c.r){
    if(!retiredAisles12.has(r[0]))continue;
    let p=cutAisle12(a,b,r); if(p)total.push([r[0],+dst(a,b).toFixed(2),+p.reduce((s,t)=>s+dst(...t),0).toFixed(2)])
 }
 let cars=[],hits=[],columns=[],inLot=false;
 const row=parkingRow;
 parkingRow=(...args)=>{inLot=true;try{return row(...args)}finally{inLot=false}};
 for(let i of [kashi,frespo,hokuei,...retail.filter(t=>[53,54,139].includes(t.j)).map(t=>g=>store(g,t))]){
   let batch=new Batch();
   const park=batch.car.bind(batch),pole=batch.pole.bind(batch),box=batch.box.bind(batch);
   batch.car=(x,z,a)=>{if(inLot){cars.push([x,z,a]);if(overRoad(x,z,.75))hits.push([x,z])}park(x,z,a)};
   batch.pole=(x,z,y,h,r,...args)=>{if(h>2.22&&y<1.32)columns.push([x,z,r]);pole(x,z,y,h,r,...args)};
   batch.box=(x,y,z,w,h,d,...args)=>{if(h>2.22&&y-h*.5<1.32&&w<2&&d<2)columns.push([x,z,.5*Math.max(w,d)]);box(x,y,z,w,h,d,...args)};
   seed=17;i(batch)
 }
 parkingRow=row;
 let obstruction=[];
 for(let [x,z,a] of cars)for(let [X,Z,r] of columns){
  let i=abs((X-x)*cos(a)+(Z-z)*sin(a)),j=abs((Z-z)*cos(a)-(X-x)*sin(a));
  if(i<.89+r&&j<2.15+r)obstruction.push([x,z,X,Z])
 }
 const carport=new Batch(),cornerCars=[];
 carport.car=(x,z,a)=>cornerCars.push([x,z,a]);
 cornerGarden13(carport);
 const cornerRoadHits=cornerCars.filter(([x,z,a])=>{
   let L=local(null,x,z,a);
   return [-1.55,1.55].some(u=>[-2.92,2.92].some(v=>overRoad(...L.point(u,v),.16)))
 });
 return {total,residual:list.length,cars:cars.length,hits,obstruction,cornerCars:cornerCars.length,cornerRoadHits}
 });
 console.log(JSON.stringify(cuts));fs.writeFileSync(path.join(__dirname,'review.json'),JSON.stringify(cuts,null,2)+'\n');
 if(cuts.cornerCars!==1||cuts.cornerRoadHits.length)throw Error('Check Hokuei corner lot');
 if(cuts.cars<1||cuts.total.length!==18||cuts.residual||cuts.hits.length||cuts.obstruction.length)throw Error('Check parking clearance and aisle changes')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
