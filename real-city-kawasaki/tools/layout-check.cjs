const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict');
const dir='evidence/layout';fs.mkdirSync('work',{recursive:true});fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const errors=[],p=await b.newPage({offline:true,viewport:{width:1440,height:900}});p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 const views=[[-21.54,11.28,22.93,-12.51,10,23.95,56],[-8.78,9.48,22.94,-2.98,6.45,22.66,68],[-3.36,7.07,22.91,-3.46,1,21.49,68],[.83,-4.08,21.91,-4.28,.27,21.96,66],[-.83,-3.87,21.91,-.4,1.23,22.02,75],[-2.46,-.27,21.9,4.56,-2.27,21.99,66,true],[18.21,-4.26,22.77,11.68,-.44,24.35,64],[-3.14,.3,21.91,-3.35,5.6,22.16,66],[-1.55,-.76,21.91,-5.19,-2.49,21.83,63],[.62,4.64,23.61,1,-4,21.75,64]];
 const sources=[['after','REAL-CITY-0.2.3-Layout-Play.html'],['before',process.argv[2]]];
 for(let [k,file] of sources){
 if(!file)continue;
 const src=fs.readFileSync(file,'utf8').replace('window.CityDemo={','window.pose=q=>{nobEnd();clearTour();setRoad();change(1,false);[x,y,yaw,pitch,eye]=q;cam.fov=q[6];cam.updateProjectionMatrix();if(!!q[5]!==night)document.getElementById("day").click()};window.CityDemo={');
 const loc='work/'+k+'.html';fs.writeFileSync(loc,src);
 await p.goto(url.pathToFileURL(path.resolve(loc)).href);await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
 await p.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint{display:none!important}'});
 for(let [i,row] of views.entries()){
 await p.evaluate(([x,y,z,u,v,h,fov,night])=>{let a=NoboritoPassage.from(x,y,z),c=NoboritoPassage.from(u,v,h);window.pose([a[0],a[1],Math.atan2(c[0]-a[0],c[1]-a[1]),Math.atan2(h-z,Math.hypot(u-x,v-y)),z,night,fov])},k==='before'&&[3,4,5,7,8,9].includes(i)?row.map((n,j)=>j===2||j===5?n+1.03:n):row);
 await p.waitForTimeout(i===0?1050:370);await p.screenshot({path:dir+'/'+k+i+'.jpg',quality:94});
 }
 }
 assert(!errors.length);fs.writeFileSync(dir+'/views.json',JSON.stringify({views,errors,version:b.version()},null,2));console.log('views OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

