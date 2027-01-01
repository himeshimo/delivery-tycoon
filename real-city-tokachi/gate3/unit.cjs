// Geometry and event checks in the production airport coordinate frame.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync('src/air18/'+f+'.js','utf8');
const S={cab:false,drive:false,air:false,h:6.29};
const sounds=[],vis=[null,null],audio={unlock(){},play(id){sounds.push(id)}};
const [A,B,P]=new Function('S','BoardingAudio',
  ['pier','boarding','main'].map(source).join('\n')+'\nreturn [Air18,Boarding3,Pier18R]')(S,audio);
B.mount({update(i,t,id){vis[i]=[+t.toFixed(5),id]}});
function put(x,z){[S.x,S.z]=A.point(x,z)}
function walk(x,z){
 const [a,b]=[S.x,S.z];put(x,z);A.resolve(a,b,.025);B.update(.025)
}
function tick(n){while(n-->0)B.update(.01)}
function face(i){return i?43.28:40.72}
const x0=40.72;
put(42,-30.6);B.interact();B.interact();assert.deepEqual(sounds,['error']);
assert.equal(vis[0][1],'error');
put(43.28,-30.6);B.interact();
assert.equal(vis[0][1],'ready');assert.equal(vis[1][1],'ok');
A.resetTrip();
for(let i=0;i<2;i++){
  const x=face(i);
  put(x,-30.6);
  // A whole jump in one frame must not tunnel through glass.
  walk(x,-35);assert(A.uv()[1]>-32);assert(!P.armed());
  walk(42,A.uv()[1]);assert(Math.abs(A.uv()[0]-x)<.31);
  put(x,-30.6);sounds.length=0;
  assert(B.interact());B.interact();assert.deepEqual(sounds,['ok']);tick(6);
  assert.equal(vis[i][0],0);tick(23);
  assert(vis[i][0]>0&&vis[i][0]<1);assert.equal(vis[1-i][0],0);
  assert.equal(A.walk(x,-32.44,4.68),null);tick(33);
  assert.equal(vis[i][0],1);assert.equal(A.walk(x,-32.44,4.68),4.68);
  assert(!A.canTransfer());
  walk(x,-32.54);tick(850);
  assert.equal(vis[i][0],1);assert(!P.armed()); // occupied, never pinch
  walk(x,-33.43);assert(P.armed());assert.equal(vis[i][1],'passing');
  walk(x,-34.35);tick(60);assert.equal(vis[i][0],0);
  assert(!A.canTransfer());assert.deepEqual(sounds,['ok','open','close']);
  assert(B.interact());tick(57);walk(x,-30.7);tick(60);
  assert.equal(vis[i][0],0);assert(!P.armed());
  // The timer closes an abandoned read; a retreat before crossing grants no access.
  B.interact();tick(835);assert.equal(vis[i][0],0);
  B.interact();tick(70);walk(x,-32.69);walk(x,-30.57);tick(900);assert(!P.armed());
  B.interact();tick(60);A.resetTrip();
  assert.equal(vis[i][0],0);assert(!P.armed());
}
for(const h of [1.81,13.16]){S.h=h;put(40.72,-30.6);assert.equal(B.interact(),false)}
S.h=6.29;S.cab=true;assert(!B.interact());S.cab=false;
for(let n=0;n<160;n++){
 const x=38+n*.05;
 assert.equal(A.walk(x,-32.44,4.68)===null||Math.abs(x-42)>2.64,true)
}
P.step(40.72,-33.1,40.72,-33.4,4.68,false);
assert(!P.armed());assert.equal(P.take(),false);
console.log('PASS dual-lane clearance, no tunnelling, partial stroke, occupancy, timeout, retreat, two-way, other-lane reset, duplicate, floor, cab, no transfer.');
