const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict');
const dir='evidence/entry';fs.mkdirSync('work',{recursive:true});fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const errors=[],p=await b.newPage({offline:true,viewport:{width:1440,height:900}});p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 const views=[
 [-7.46,10.49,22.62,-1.75,5.94,22.72,68],
 [-1.31,10.42,22.70,3.39,5.55,22.95,66],
 [1.08,10.23,22.68,1.46,5.55,22.90,65],
 [5.41,9.54,22.66,7.52,5.55,22.91,66],
 [16.33,-3.96,22.70,11.68,-1.18,22.87,66],
 [-3.52,9.63,22.69,-3.44,3.23,21.92,69],
 [-4.82,.28,21.91,-1.69,-2.28,21.94,66],
 [-4.49,-3.79,21.91,-1.69,-2.37,22.0,66,true],
 [-4.53,-4.31,21.91,-6.55,-1.75,22.55,71],
 [9.63,9.1,22.65,3.59,5.55,23.11,68,true]
 ];
 const sources=[['after','REAL-CITY-0.2.3-Layout2-Play.html'],['before',process.argv[2]]];
 for(let [k,file] of sources){
 if(!file)continue;
 const src=fs.readFileSync(file,'utf8').replace('window.CityDemo={','window.pose=q=>{nobEnd();clearTour();setRoad();change(1,false);[x,y,yaw,pitch,eye]=q;cam.fov=q[6];cam.updateProjectionMatrix();if(!!q[5]!==night)document.getElementById("day").click()};window.CityDemo={');
 const loc='work/'+k+'.html';fs.writeFileSync(loc,src);
 await p.goto(url.pathToFileURL(path.resolve(loc)).href);await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
 await p.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint{display:none!important}'});
 for(let [i,row] of views.entries()){
 await p.evaluate(([x,y,z,u,v,h,fov,night])=>{let a=NoboritoPassage.from(x,y,z),c=NoboritoPassage.from(u,v,h);window.pose([a[0],a[1],Math.atan2(c[0]-a[0],c[1]-a[1]),Math.atan2(h-z,Math.hypot(u-x,v-y)),z,night,fov])},row);await p.waitForTimeout(i===0?1050:370);await p.screenshot({path:dir+'/'+k+i+'.jpg',quality:94});
 }
 }
 assert(!errors.length);fs.writeFileSync(dir+'/views.json',JSON.stringify({views,errors,version:b.version()},null,2));console.log('views OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
