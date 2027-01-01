// Direct factory test. Canvas drawing is stubbed. All meshes, motion,
// anchor transforms, camera coordinates and boarding floor are real.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const T=require('../../src/vendor/three.min.js');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const source=read('vehicle20/studio/air.js'),air=read('src/v20/air.js');
assert(air.includes(source.slice(source.indexOf('  function add(name,length'),source.indexOf("  add('駐機',0"))));
assert(air.includes(source.slice(source.indexOf('  function flight(seconds)'),source.indexOf('  window.TransitFlight=')).replace('roll=-.36','roll=.36')));
const win={},ctx=new Proxy({},{get(o,k){return o[k]??(()=>ctx)}});
const document={createElement:()=>({getContext:()=>ctx})};
new Function('window','Path2D',read('vehicle20/studio/airline-marks.js'))(win,class {});
new Function('THREE','window','document','Path2D','TransitAirMarks',source)(T,win,document,class {},win.TransitAirMarks);
const S={x:0,z:0},units=[];
const Studio20={enabled:true,make(key,lite,variant){
  const m=win.TransitModels[key](lite,variant);new T.Group().add(m.root);units.push(m);return m
},sound(){}};
const body=['pier','boarding','main'].map(f=>read('src/air18/'+f+'.js')).join('\n');
const [A,B,flight,P]=new Function('T','S','Studio20','ground',`
let dirty=false;
let freeMoved=false;
function pose(x,h,z){Object.assign(S,{x,h,z,yaw:0,pitch:0})}
function refresh(){}
${body}
${air.replace('return {step,visit,leave,choices,status,blocked,', 'return {flight,step,visit,leave,choices,status,blocked,')}
return [Air20,Air18,Air20.flight,Pier18R]`)(T,S,Studio20,()=>148.34);
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a}, expected ${b}`);
A.step(.016,1);assert.equal(units.length,0);
let tick=1;
for(const [id] of A.choices){
  assert(A.visit(id));for(let i=0;i<30;i++)A.step(1/60,tick+=1/60);
  assert(Number.isFinite(S.x+S.z+S.pitch+S.yaw));
  const q=A.status();
  if(['air','airDoor','airStudio','airJal','airAna'].includes(id)){
    assert(q.stand);if(id!=='airDoor')assert(q.paint.includes(({air:'AIRDO',airStudio:'スタジオ',airJal:'JAL',airAna:'ANA'})[id]));
    q.anchor.forEach((n,i)=>near(n,[24.53,P.sill,-74][i]));
    const m=units.find(u=>u.root.visible&&u.root.userData.lod==='detail');assert.equal(m.meta.length,['ANA','JAL'].includes(q.operator)?39.5:33.6);
    const v=m.root.getObjectByName('Boarding_L1').getWorldPosition(new T.Vector3());
    const [x,z]=B.uv(v.x,v.z);
    near(x,24.53);near(z,-74);near(v.y-148.34,P.floor(24.6,-74));
    assert.equal(B.walk(22.7,-78,.2),null);
  }else{
    assert(q.flight);assert.equal(q.preview,id);
    assert.equal(q.phase,{airTaxi:'地上滑走',airPush:'プッシュバック',airReturn:'帰着',airDeck:'上昇',airLounge:'着陸滑走',airRise:'離陸滑走',airLand:'最終進入'}[id]);
    S.yaw+=.1;A.step(.016,tick+=.016);assert(!A.status().preview)
  }
}
assert.equal(units.length,6);
// Check all near-surface samples against the original local pavement
// centreline segments, including turn entries and exits.
const surfaces=JSON.parse(read('src/airport.js').match(/const surfaces=(.+);/)[1]);
const segments=surfaces.flatMap(([type,ref,pts])=>type==='taxiway'?
  pts.slice(1).map(([u,v],i)=>[...pts[i],u,v]):[]);
function pavementDistance(x,z){
  let best=Math.hypot(x-Math.max(-1252.8,Math.min(1247.2,x)),z+427.5);
  for(const [a,b,c,d] of segments){
    const dx=c-a,dz=d-b;
    if(Math.abs(x-a)>Math.abs(dx)+12||Math.abs(z-b)>Math.abs(dz)+12)continue;
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
let maxError=0;
let prev=flight(0),maxHeight=0,maxDelta=0,tests=0;
for(let t=.05;t<flight.duration+.05;t+=.05){
  const m=flight(t);
  maxDelta=Math.max(maxDelta,Math.hypot(m.x-prev.x,m.z-prev.z,m.y-prev.y));
  maxHeight=Math.max(maxHeight,m.y);
  if(m.z> -243.49){
    assert(m.x>=-49&&m.x<=-9&&m.z<=-94);
    assert(Math.hypot(m.x-22.7,m.z+89)>40);
  }else if(m.y<.2)maxError=Math.max(maxError,pavementDistance(m.x,m.z));
  assert(m.gear>=0&&m.gear<=1&&m.y>=0);
  if(m.phase==='離陸滑走'||m.phase==='着陸滑走'){
    near(m.z,-427.5);assert(Math.abs(m.x+2.8)<1250);near(m.gear,1)
  }
  if(m.phase==='ダウンウィンド')near(m.gear,0);
  if(m.phase==='誘導路走行')near(m.z,-243.5);
  prev=m;tests++
}
near(maxHeight,105);assert(maxDelta<3.9);assert(maxError<3.1);
assert.equal(units[0].contact.material.map,units[1].contact.material.map);
S.z=0;A.step(.016,tick+=.016);assert(units.every(m=>!m.root.visible&&!m.contact.visible));
console.log(JSON.stringify({tests,maxDelta,maxHeight,maxError,seconds:flight.duration,anchor:A.status().anchor,models:units.map(m=>m.root.userData.lod)}));
