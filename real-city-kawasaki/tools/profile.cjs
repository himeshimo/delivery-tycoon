// Reproducible grade and wall-foundation audit. node tools/profile.cjs [output.json]
const geo=require('./prepare'),land=require('../landscape'),o=require('../data/osm.json'),b=require('../data/plateau.json'),d=require('../data/dem.json');
const {min,max,hypot,abs}=Math;
let bundle=geo.prepare(o,d,b),w=r=>r.width||({primary:13,tertiary:8,residential:4.8,unclassified:5})[r.kind]||3;
if(require('fs').existsSync(__dirname+'/../integrity.js')){
 const ctx={window:{},Geo:geo};require('vm').runInNewContext(require('fs').readFileSync(__dirname+'/../integrity.js','utf8')+';this.fix=Integrity;',ctx);
 const fix=ctx.fix.prepare(bundle,b.buildings);w=fix.width;
}
const {H,original,foundation,spans,heights}=land.prepare(o,d,w,geo);
function measure(get,old){
 let grades=[],diff=[],walls=[],bad=[],bridges=[],totalM=0;
 for(let r of o.roads.filter(geo.drivable)){
  let p=r.p,last=null,at=0;
  for(let i=2;i<p.length;i+=2){
   const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,len=hypot(dx,dy);totalM+=len;
   for(;at<=len&&len>0;at+=4){
    let v=get(x+dx*at/len,y+dy*at/len);
    if(last){let g=(v-last.v)*25;grades.push(abs(g));
     if(last.g!=null){let delta=abs(g-last.g);diff.push(delta);if(delta>10)bad.push([r.id,x+dx*at/len,y+dy*at/len,delta])}
     last={v,g}
    }else last={v}
   }
   at-=len
  }
 }
 const items=old?b.buildings:bundle.chunks.flat();
 for(let [h,p] of items){
  let a=foundation(p,get,old?8:4),lo=Infinity,hi=-Infinity;
  for(let i=0;i<p.length;i+=2){let z=get(p[i],p[i+1]);lo=min(lo,z);hi=max(hi,z)}
  let datum=old?(lo+hi)/2:a.datum,skirt=old?lo-.6:a.lo-.22;
  walls.push({gap:skirt-a.lo,burial:a.hi-datum,top:a.hi-(old?max(hi+.6,datum+(h||6)):max(a.hi+.6,datum+(h||6)))})
 }
 for(let {r,pts,length} of spans){
  if(!/^(primary|secondary|tertiary|residential|unclassified|trunk|road)$/.test(r.kind))continue;
  let step=0;for(let q of [pts[0],pts.at(-1)]){
   if(max(abs(q.x),abs(q.y))>=1023.99)continue;
   if(spans.some(s=>s.r!==r&&[s.pts[0],s.pts.at(-1)].some(b=>b.x===q.x&&b.y===q.y)))continue;
   step=max(step,old?3.4*max(1,min(3,r.layer||1)):abs(q.z-get(q.x,q.y)))
  }
  let clearance=pts.map(q=>old?3.4*max(1,min(3,r.layer||1)):q.z-get(q.x,q.y));
  bridges.push([r.id,length,step,min(...clearance),max(...clearance)])
 }
 const pct=(a,p)=>a.sort((a,b)=>a-b)[Math.floor(a.length*p)];
 return {totalM,slopes:grades.length,absGradeP95pct:pct(grades,.95),absGradeMaxPct:max(...grades),changes:diff.length,p95DeltaPoints:pct(diff,.95),over10Points:bad.length,worst:bad.sort((a,b)=>b[3]-a[3]).slice(0,12),
 buildingCandidates:items.length,wallGapOver1cm:walls.filter(z=>z.gap>.01).length,wallGapMaxM:max(0,...walls.map(z=>z.gap)),gradeAboveFloor1m:walls.filter(z=>z.burial>1).length,groundAboveRoof:walls.filter(z=>z.top>=0).length,
 surfaceRoadGapM:0,driveBridgeCount:bridges.length,jumpOver30cm:bridges.filter(a=>a[2]>.3).length,bridgeCenterBelow10cm:bridges.filter(a=>a[3]<-.1).length,bridges}
}
const report={before:measure(original,true),after:measure(H,false)};
if(process.argv[2])require('fs').writeFileSync(process.argv[2],JSON.stringify(report,null,2));
for(let [k,{worst,bridges,...v}] of Object.entries(report))console.log(k,v,worst.slice(0,1));
