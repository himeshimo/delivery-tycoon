// Reproducible offline captures. The comparison copy of Signs6 gets a camera-only
// hook in memory; it is not modified on disk. Supply that local file as argv[2].
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),url=require('node:url'),assert=require('node:assert/strict');
const oldPath=process.argv[2]||'../REAL-CITY-0.2.2-Signs6/REAL-CITY-0.2.2-Signs6-Play.html',channel=process.argv[3]||'msedge';
const dest=process.argv[4]||'evidence/noborito';
fs.mkdirSync(dest,{recursive:true});fs.mkdirSync('work',{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch(channel==='brave'?{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true}:{channel,headless:true});
const res={version:b.version(),channel,os:require('node:os').version(),viewport:[1600,900],time:new Date(),offline:true,errors:[],angles:[],drive:[]};
try{
const page=async()=>{let p=await b.newPage({offline:true,viewport:{width:1600,height:900},deviceScaleFactor:1});p.on('pageerror',e=>{res.errors.push(e.message);console.error(e.message)});p.on('request',r=>{if(/^http/.test(r.url()))res.errors.push(r.url())});return p};
const load=async (p,f)=>{await p.goto(url.pathToFileURL(path.resolve(f)).href,{waitUntil:'commit'});await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:45000})};
const p=await page(),cap=async (q,k,ms=480)=>{await q.mouse.move(3,3);await q.waitForTimeout(ms);await q.screenshot({path:path.join(dest,k+'.jpg'),quality:96})};
const info=()=>p.evaluate(()=>{let q=CityDemo.noboritoInfo(),s=CityDemo.status();return {n:q.nob,walk:q.walkPos,length:q.walkLength,walking:q.walking,night:q.night,pos:q.eye,look:q.sight,fov:q.fov,trip:s.eastTrip,driver:s.driver,dist:s.dist,road:q.steps,paused:s.paused,triangles:q.triangles,calls:q.drawCalls,heap:performance.memory?.usedJSHeapSize}});
let tic=Date.now();await load(p,'REAL-CITY-0.2.3-Detail1-Play.html');res.readyMs=Date.now()-tic;assert.equal((await info()).n,2);
await cap(p,'opening',940);await p.click('#nobClose');await p.click('#nobTour');assert.equal((await info()).n,0);await p.keyboard.press('p');
const seek=async t=>{await p.evaluate(t=>{const e=document.getElementById('progress');e.value=t*+e.max;e.dispatchEvent(new Event('input'))},t);await p.waitForTimeout(880)};
for(let i=0;i<6;i++){
 if(i)await p.keyboard.press('n');
 if(i===1){await p.waitForTimeout(940);assert((await info()).dist>0);await seek(.335)}
 await cap(p,'after-'+i);const q=await info();assert.equal(q.n,i);assert(q.night===(i===5));res.angles.push([...q.pos.slice(0,2),Math.atan2(q.look[0],-q.look[2]),Math.asin(q.look[1]),q.pos[2],q.night,q.fov]);console.log('view',i+1)
}
await p.keyboard.press('p');await p.keyboard.press('Escape');await p.keyboard.press('l');await p.waitForTimeout(300);
assert((await p.locator('#location').evaluate(e=>e.selectedOptions[0].label)).startsWith('駅看板 1'));
await p.keyboard.press('Escape');await p.keyboard.press('n');await p.keyboard.press('Shift+n');assert.equal((await info()).n,12);
for(let idx of [7,1]){
 await p.evaluate(j=>CityDemo.noborito(j),idx);await p.waitForTimeout(740);assert((await info()).driver);assert((await info()).dist>0);
 await p.keyboard.press('p');for(let t of [.15,.32,.46,.525,.69,.88,.985]){await seek(t);let q=await info();assert(Math.abs(q.dist-t*q.road)<.14);res.drive.push(q);if([.32,.525,.69].includes(t))await cap(p,'trip'+idx+'-'+t,90)}
 await seek(.39);await p.keyboard.press('v');assert(!(await info()).driver);await cap(p,'follow'+idx);
 await p.keyboard.press('v');await p.keyboard.press('p');await p.keyboard.press('Space');assert(!(await info()).paused)
}
for(const [i,label] of [[8,'小下がり'],[9,'スタバ広場側'],[10,'① 店舗前'],[11,'③ 駅へ入る'],[12,'駅側の２店']]){
 await p.getByRole('button',{name:label,exact:true}).click();await cap(p,'after-'+i);assert.equal((await info()).n,i);
}
await p.keyboard.press('m');await p.waitForTimeout(540);assert((await info()).walking);
await p.keyboard.press('Space');let a=await info();await p.waitForTimeout(340);assert.equal(a.walk,(await info()).walk);
await p.keyboard.press('Space');await p.keyboard.press('p');console.log('walk',a.length);
res.walk=[];let t=Date.now(),next=0;
while(Date.now()-t<260000){
 const q=await info();res.walk.push(q);if(q.walk>=next){await cap(p,'walk-'+next,25);next+=3}if(!q.walking)break;await p.waitForTimeout(350)
}
assert(!res.walk.at(-1).walking);assert(Math.abs(res.walk.at(-1).walk-a.length)<.1);
await p.keyboard.press('p');await p.keyboard.press('m');await p.keyboard.down('w');await p.waitForTimeout(730);await p.keyboard.up('w');assert(!(await info()).walking);res.wasd=true;await p.keyboard.press('Escape');await p.close();
if(fs.existsSync(oldPath)){
 let s=fs.readFileSync(oldPath,'utf8').replace('window.CityDemo={','window.pose=q=>{nobEnd();clearTour();setRoad();change(1,false);[x,y,yaw,pitch,eye]=q;cam.fov=q[6];cam.updateProjectionMatrix();if(!!q[5]!==night)document.getElementById("day").click()};window.CityDemo={');
 const f='work/old-cameras.html';fs.writeFileSync(f,s);const q=await page();await load(q,f);await q.addStyleTag({content:'header,#tags,#controls,aside,#nobBar,#hint{display:none!important}'});
 for(let i=0;i<6;i++){await q.evaluate(a=>window.pose(a),res.angles[i]);await cap(q,'before-'+i,i===0?1250:660)}
 await q.close();res.pairs=6
}
assert.deepEqual(res.errors,[]);console.log('all ok',res.pairs)
}finally{fs.writeFileSync(path.join(dest,'check.json'),JSON.stringify(res,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
