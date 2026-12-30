// Data shared by polygon generation, traffic graph and F/G test drives.
const Geo=require('./prepare'),o=require('../data/osm.json'),d=require('../data/dem.json'),pl=require('../data/plateau.json'),T=require('../vendor/three.min');
const bundle=Geo.prepare(o,d,pl),buildings=pl.buildings,fix=require('../integrity').prepare(bundle,buildings),w=fix.width;
if(!fix.stats.active) throw Error("Check editions before regenerating roads");
const land=require('../landscape').prepare(o,d,w,Geo),{H}=land;
const f=require('../railway').create({T,scene:new T.Scene,osm:o,H,w,buildings}).crossingRoute;
const g=require('./roads-route').find(bundle.core,pl);
// Only explicitly reviewed short canal decks may be used on demo drives.
const deck='w46251369',street=o.roads.find(q=>q.id==='w1081323168');
const j=require('./roads-route').find({...bundle.core,stations:[{x:g.p.at(-2),y:g.p.at(-1)},{x:1106.71,y:-137.37}]},pl,{radius:1.55,limit:1,avoidCrossings:true,decks:new Set([deck])});
if(!j||j.p[0]!==g.p.at(-2)||j.p[1]!==g.p.at(-1))throw Error('Station connection missing');
const k=street.p.slice(0,-2).reduce((a,v,i,p)=>i%2?a:[v,p[i+1],...a],[]);
let edges=[],vertices=[],byPos=new Map;
function key(x,y){let k=x+','+y;if(!byPos.has(k)){byPos.set(k,vertices.length);vertices.push([x,y,+H(x,y).toFixed(3)])}return byPos.get(k)}
const roads=o.roads.map((r,j)=>{
 const main=Geo.drivable(r),width=w(r),p=r.p;
 if(main||r.id===deck) for(let i=2;i<p.length;i+=2){
  const a=key(p[i-2],p[i-1]),b=key(p[i],p[i+1]);if(a===b)continue;
  if(r.oneway!=='-1')edges.push([a,b,j]);
  if(!['yes','true','1'].includes(r.oneway))edges.push([b,a,j])
 }
 return {main,width,deck:r.id===deck}
});
function trip(p){
 let arr=[];for(let i=0;i<p.length;i+=2)arr.push(byPos.get(p.slice(i,i+2).join(',')));
 const invalid=arr.slice(1).filter((b,i)=>!edges.some(e=>e[0]===arr[i]&&e[1]===b)).length;
 return {p,vertices:arr,invalid}
}
process.stdout.write(JSON.stringify({roads,vertices,edges,G:trip(g.p),F:trip(f.p),J:trip(j.p),K:trip(k),stop:f.stop,bridge:deck,clearanceJ:j.minimumClearance}));
