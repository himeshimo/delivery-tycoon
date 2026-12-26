'use strict';
(() => {
const D=globalThis.DT={};
D.config={
 version:1,home:49,seed:77123,offerMinutes:5,phoneExtension:3,maxOrders:3,
 handoff:2,shortShift:90,delay:60,break:30,hobby:120,rest:60,
 goals:[13000,75000,300000],lateChance:.13,lateMax:9,logLimit:160,
 vehicleSpeed:[1,4,12,40],maxSaveDays:36500
};
D.clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
D.rand=s=>{
 let x=s.rng=(s.rng+0x6D2B79F5)>>>0;
 x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);
 return ((x^x>>>14)>>>0)/4294967296;
};
D.clock=t=>[Math.floor(t/60)%24,t%60].map(x=>String(x).padStart(2,'0')).join(':');
D.date=d=>Math.floor(d/28)+1+'月'+(d%28+1)+'日（'+'月火水木金土日'[d%7]+'）';
D.log=(s,text,kind='info')=>{
 s.logs.unshift({t:s.t,text,kind});
 if(s.logs.length>D.config.logLimit)s.logs.length=D.config.logLimit;
};
D.expense=(s,n,category)=>{
 const r=s.history[s.day];n=Math.max(0,Math.round(n));
 s.cash-=n;r.expenses+=n;r.costs[category]+=n;
};
D.zones=[
 ['遠野市',170,195,'far','郊外の駅前商圏。市内で粘れば帰りの空走を減らせる。'],
 ['青葉台',410,152,'res','丘の上の住宅地。昼は静かで、駅前の店は夜に強い。'],
 ['川見',676,180,'food','飲食店が集まる学生街。回転の良い短距離を狙える。'],
 ['東都心',941,201,'metro','眠らない都心。注文も競合も多く、深夜はタクシーが集まる。'],
 ['生坂',245,410,'hill','坂道と踏切の街。線路を越える経路は遅延に注意。'],
 ['桜町',487,381,'mixed','自宅のある街。団地の間に地元の人気店が点在する。'],
 ['新川中央',756,405,'busy','駅ビルと商店街の激戦区。歩行者で混む夕方が勝負。'],
 ['南野',364,610,'res','静かな住宅街。配達後は桜町への戻りも考えよう。'],
 ['港南市',838,628,'far','海辺の独立した商圏。遠征には往復の時間と燃料が必要。']
].map(([name,x,y,type,desc],id)=>({id,name,x,y,type,desc}));
const nodes=D.nodes=[],edges=D.edges=[],adj=D.adj=[];
function link(a,b,kind='local',cross=false){
 const m=nodes[a],n=nodes[b],out=m.z!==n.z;
 const far=out&&[m.z,n.z].some(z=>D.zones[z].type==='far');
 const km=Math.hypot(m.x-n.x,m.y-n.y)*.011+(far?6.6:0);
 const slope=[m.z,n.z].includes(4)?.92:[m.z,n.z].some(z=>z===1||z===7)?.43:.1;
 const e={a,b,kind,cross,slope,km:+km.toFixed(3)};
 edges.push(e);adj[a].push({to:b,e});adj[b].push({to:a,e});
}
for(const z of D.zones){
 const theta=[-.18,.14,-.25,.06,.17,-.12,.22,.18,-.08][z.id];
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
  const id=nodes.length;
  const dx=61*x+6*y*(z.id%2),dy=52*y;
  nodes.push({id,z:z.id,x:z.x+Math.round(dx*Math.cos(theta)-dy*Math.sin(theta)),y:z.y+Math.round(dy*Math.cos(theta)+dx*Math.sin(theta))});
  adj.push([]);
  if(x>-1)link(id-1,id,y===0?'main':'local',z.id===4&&x===1&&y!==-1);
  if(y>-1)link(id-3,id,x===0?'main':'local');
 }
}
for(const [a,b,k='main'] of [[5,12,'fast'],[7,37,'fast'],[14,21],[17,48],[16,46],[23,30],[25,55],[24,47],[26,33],[34,56],[41,48],[43,63],[38,15],[50,57],[52,65],[53,60],[61,73,'fast'],[35,74,'fast'],[68,75,'fast'],[60,65],[59,33],[44,51],[20,27]])link(a,b,k,a===38);
D.address=node=>D.zones[nodes[node].z].name+['西通り','北口','旭町','本町','駅前','東口','緑ヶ丘','南口','栄町'][node%9];
})();
