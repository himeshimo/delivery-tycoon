// No browser time compression in ride.cjs. This separate deterministic test
// integrates four runs to check every exit, wraparound and closed-door motion.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const T=require('../src/vendor/three.min.js'),read=f=>fs.readFileSync(f,'utf8');
const win={},ctx=new Proxy({},{get(o,k){return o[k]??(()=>ctx)}});
const document={createElement:()=>({getContext:()=>ctx})};
const world=new T.Group(),S={};
const units=[],Studio20={make(k,l){
 const v=win.TransitModels[k](l);units.push(v);world.add(v.root);return v
},sound(){},bell(){}};
const script=['bus-layout','bus-signs','bus-ride','bus'].map(f=>read('vehicle20/studio/'+f+'.js')).join('\n');
const code=script+'\n'+String.raw`
const {TransitBusLayout,TransitBusSigns,TransitBusRide}=window;
const {hypot,min,max,sin,cos,atan2,abs,PI:pi}=Math,T=THREE;
const dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),mix=(a,b,t)=>a+(b-a)*t,clamp=T.MathUtils.clamp;
const keys=new Set(),Mobility17={stop(){},canStand(){return true}},Hall16={},Seats19R2={reset(){}};
let dirty,freeMoved;
function jump(){S.air=S.drive=S.cab=false}
function notify(){}function refresh(){}function sync(){}
function pose(x,h,z){Object.assign(S,{x,h,z,yaw:0,pitch:0})}
const roadElevation=(x,z)=>39+x*.005+z*.01;
`+read('src/v20/cabin.js')+'\n'+read('src/v20/bus.js')+'\nreturn Bus20';
const B=new Function('THREE','window','document','Path2D','S','world','Studio20',code)(T,win,document,class{},S,world,Studio20);
let t=0,peak=0,prev=0,exits=[];
function step(){
 B.step(.05,t+=.05);
 const b=B.status();
 if(b.speed>.01)assert(b.front<.01&&b.mid<.01);
 const dx=(b.at-prev+b.length)%b.length;
 peak=Math.max(peak,Math.min(dx,b.length-dx));
 prev=b.at;assert(Number.isFinite(S.x+S.z+S.h));return b
}
function reach(cb){
 for(let i=0;i<1500;i++){const a=step();if(cb(a))return a}
 throw Error(JSON.stringify(B.status()))
}
B.visit('bus');reach(a=>a.near);B.action();reach(a=>a.passenger==='seated');
for(let i=1;i<=4;i++){
 B.request();assert.equal(B.status().requested,i);
 const x=reach(a=>a.ready&&a.front>.96);
 assert(x.stop===i&&x.speed===0);
 B.action();reach(a=>a.passenger==='outside');
 exits.push([x.current,S.x,S.z]);
 if(i!==4){
  // Walk back along the pavement to the middle door.
  const p=units[0].root.localToWorld(new T.Vector3(-2.5,1.6,.59));
  S.x=p.x;S.z=p.z;S.h=1.65;
  reach(a=>a.near);B.action();reach(a=>a.passenger==='seated')
 }
}
assert(peak<.451);
console.log(JSON.stringify({peakStep:peak,length:B.status().length,steps:Math.round(t/.05),exits}));
