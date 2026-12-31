'use strict';
// Four perpendicular extensions and a skewed second crossing. Measure the
// exact area emitted by the Nambu ribbons; all LODs must cover the same union.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../src/engine17/roads.js','utf8');
function trial(angle){
 const degrees=[];
 for(const t of [0,Math.PI,angle,angle+Math.PI]){
  const a=[0,0],b=[40*Math.cos(t),40*Math.sin(t)];
  degrees.push([a,b,[30+degrees.length,4,8,2]])
 }
 const scope={ground:()=>0,INFRA:{rows:[]},cells:[{r:degrees}],degree:new Map([[0,4]]),
  pk:(x,z)=>Math.round(x*10)*1e6+Math.round(z*10),abs:Math.abs,
  Joints18:{hub:()=>false},Cuts18:{replace:()=>false},
  dst:(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),mix:(a,b,t)=>a+(b-a)*t};
 const pave=vm.runInNewContext(code+'\npave17',scope);pave.junctions();
 const totals=[];
 for(const material of [-1,18]){
  let sum=0;
  const batch={face(q){
   for(let j=2;j<q.length;j++){
    const [a,b,c]=[q[0],q[j-1],q[j]];
    const signed=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    assert(Number.isFinite(signed)&&signed>0);
    sum+=signed/2
   }
  }};
  for(const [a,b] of degrees)pave(batch,-b[0]*.003,-b[1]*.003,b[0]*1.003,b[1]*1.003,8,.082,0x676e76,material,a);
  const expected=4*40.12*8-64/Math.sin(angle);
  assert(Math.abs(sum-expected)<1e-6,JSON.stringify({angle,expected,sum}));
  totals.push(sum)
 }
 return {angle,totals}
}
console.log(JSON.stringify([45,60,85,90,112,136].map(a=>trial(a*Math.PI/180))))
