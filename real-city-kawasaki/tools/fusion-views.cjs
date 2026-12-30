// Fixed geodetic viewpoints injected in disposable test copies only.
const fs=require('fs'),{chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const out='work/fusion',set=process.argv[2]||'after';
const samples=[
 [0],[2],['trip',1,.36],
 ['top',70,528,1.94,146],[10],['cab',42,535,2.2],
 ['top',-357,149,2.2,160],['walk',-347.5,191,2.694,.12],['cab',-349,190,2.694],
 ['top',1022,-94,.52,144],['walk',987.7,-96.4,.015,.11],['cab',985,-146,.05],
 ['top',516,-671,2.62,163],['walk',516.22,-671.08,2.633073,.119],['cab',516,-671,2.63],
 ['top',-385,54,-2.7,155],['walk',-389,62,-2.8,.10],['cab',36,608,.6],
 [3],[4],[11],[5],[8],[12],['walk',154,489,-.13,.216],['board',0],['board',5]
];
const code=`window.pose=([key,a,b,d,z])=>{
 if(typeof key==='number')return goNob(key);
 if(key==='trip'){goNob(a);paused=true;dist=b*steps.at(-1);let p=sample(dist),q=sample(dist+2.1);yaw=Math.atan2(q[0]-p[0],q[1]-p[1]);return}
 if(key==='board'){clearTour();setRoad();let sign=views.filter(o=>o.board)[a];if(sign)goto(sign);return}
 if(night)$('day').click();clearTour();setRoad();change(key==='top'?0:1,false);
 x=a;y=b;yaw=d;pitch=.02;cam.fov=59;cam.updateProjectionMatrix();
 if(key==='top'){range=z;angle=.82;return}
 if(key==='walk'){pitch=z;eye=H(x,y)+1.69;return}
 const r=Geo.nearest(osm.roads,x,y,Geo.drivable);x=r.x;y=r.y;yaw=r.angle+(cos(r.angle-d)<0?PI:0);eye=H(x,y)+1.68;pitch=Math.atan(land.grade(x,y,yaw,5.2))-.065
};window.CityDemo={`;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const f=out+'/'+set+'.html';
 fs.writeFileSync(f,fs.readFileSync(process.argv[3]||'REAL-CITY-0.2.4-Play.html','utf8').replace('window.CityDemo={',code));
 const b=await chromium.launch({channel:'msedge',headless:true}),errors=[],shots={};
 try{
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1800));errors.push(m.text().slice(0,200))}});
 await p.goto(pathToFileURL(path.resolve(f)).href);
 await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:50000});
 await p.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint{display:none!important}'});
 for(const [i,s] of samples.entries()){
  if(process.argv[4]&&!process.argv[4].split(',').includes(String(i)))continue;
  await p.evaluate(s=>pose(s),s);
  await p.waitForTimeout(710);
  const a=await p.evaluate(()=>{let c=CityDemo.noboritoInfo();return {eye:c.eye,sight:c.sight,fov:c.fov,night:c.night,stats:CityDemo.fusion?.()}});
  shots[i]=a;
  await p.screenshot({path:out+'/'+set+i+'.jpg',quality:94});
 }
 if(set==='after'){
  for(let t of ['morning','evening','night','day']){
   await p.evaluate(t=>{pose(['walk',154,489,-.13,.216]);CityDemo.light(t)},t);
   await p.waitForTimeout(900);
   await p.screenshot({path:out+'/'+t+'.jpg',quality:93})
  }
 }
 fs.writeFileSync(out+'/'+set+'.json',JSON.stringify({errors,samples,shots},null,2));
 assert.deepEqual(errors,[]);console.log(set,Object.keys(shots).length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
