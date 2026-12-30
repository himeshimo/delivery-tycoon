const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict');
const dir='evidence/detail';fs.mkdirSync('work',{recursive:true});fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const errors=[],p=await b.newPage({offline:true,viewport:{width:1440,height:900}});p.on('console',msg=>{if(msg.type()==='error'){console.log(msg.text().slice(0,1800));errors.push(msg.text().slice(0,800))}});p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
 const views=[
 [-2.68,12.62,22.06,-2.99,6.32,21.14,64],
 [12.02,9.12,22.63,6.41,12.23,22.44,68],
 [-18.42,11.27,22.72,-12.64,9.96,23.37,56],
 [.43,7.09,22.72,-4.42,11.02,22.78,66],
 [-4.72,13.49,22.02,-1.63,18.18,21.91,72],
 [-4.75,20.61,21.91,-1.69,17.22,22.01,66,true],
 [-3.46,7.3,22.68,-3.49,12.71,21.93,66],
 [-3.47,15.4,21.91,-2.61,10.9,22.2,69],
 [16.33,21.3,22.59,11.68,18.53,22.78,66],
 [-7.8,8.07,22.62,-1.06,11.49,22.88,70],
 [3.01,7.24,22.71,4.77,11.84,22.92,70],
 [-3.49,9.39,22.68,-12.65,10.1,22.74,66],
 [-3.49,9.39,22.68,10.4,8.41,22.74,66],
 [-3.53,19.99,21.91,-1.63,16.1,21.85,65],
 [-4.51,21.61,21.91,-6.71,18.29,22.28,67],
 [12.02,9.12,22.63,6.41,12.23,22.44,68,true],
 [-2.68,12.62,22.06,-2.99,6.32,21.14,64,true],
 [9.98,9.32,22.65,4.62,11.52,22.56,62],
 [-3.29,12.78,22.12,-3.74,6.34,21.9,53],
 [.61,8.1,22.7,-3.67,11.68,22.54,62]
 ];
 const sources=[['after','REAL-CITY-0.2.3-Detail1-Play.html'],['before',process.argv[2]]];
 for(let [k,file] of sources){
 if(!file||file==='none')continue;
 const src=fs.readFileSync(file,'utf8').replace('window.CityDemo={','window.pose=q=>{nobEnd();clearTour();setRoad();change(1,false);[x,y,yaw,pitch,eye]=q;cam.fov=q[6];cam.updateProjectionMatrix();if(!!q[5]!==night)document.getElementById("day").click()};window.CityDemo={');
 const loc='work/'+k+'.html';fs.writeFileSync(loc,src);
 await p.goto(url.pathToFileURL(path.resolve(loc)).href);await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:30000});
 await p.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint{display:none!important}'});
 for(let [i,row] of views.entries()){
 if(process.argv[3]&&!process.argv[3].split(',').includes(String(i)))continue;await p.evaluate(([x,y,z,u,v,h,fov,night])=>{let a=NoboritoPassage.from(x,y,z),c=NoboritoPassage.from(u,v,h);window.pose([a[0],a[1],Math.atan2(c[0]-a[0],c[1]-a[1]),Math.atan2(h-z,Math.hypot(u-x,v-y)),z,night,fov])},row);await p.waitForTimeout(i===0?1050:370);await p.screenshot({path:dir+'/'+k+i+'.jpg',quality:94});
 }
 }
 assert(!errors.length);fs.writeFileSync(dir+'/views.json',JSON.stringify({views,errors,version:b.version()},null,2));console.log('views OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


