'use strict';
(() => {
const D=globalThis.DT={};
D.config={
 version:7,release:'0.7.3b',decisionSec:20,phoneSeconds:5,silence:[10,25,45],home:49,seed:77123,offerMinutes:5,phoneExtension:3,maxOrders:3,
 handoff:2,shortShift:90,delay:60,break:30,hobby:120,rest:60,
 goals:[13000,75000,300000],lateChance:.13,lateMax:9,logLimit:160,
 vehicleSpeed:[1,2],msPerMinute:560,returnBreak:20,nearerKm:.2,maxSaveDays:36500,
 // The schematic map expands the inner ring and compresses the intercity roads.
 // Keys are pairs of district IDs in ascending order. Unlisted pairs use scale 1.
 geography:{
   unit:.011, inner:{12:.75,15:.59,25:.62,26:.68,45:.82,56:.61,57:.68},
   centerAccess:{23:1.1,36:1.35},
   intercity:{fast:12.7,main:12.1,secondary:11.9,local:11.3,alley:11.2}
 }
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
 ['帆見野',170,195,'far','西端の郊外。駅前の飲食店は少数。橋を渡る帰路が長く、中心を離れると次が遠い。'],
 ['風待丘',410,152,'res','北の丘に広がる住宅地。細い坂が多く、昼は次が遠い。夜は駅前に注文が集まりやすい。'],
 ['川見',676,180,'food','大学と飲食店が集まる川沿い。昼は短距離がつながりやすい。橋の混雑に注意。'],
 ['潮路中央',941,201,'metro','東の都心。深夜まで営業する店が多い。競合とタクシーの渋滞が次の一件を左右する。'],
 ['鈴坂',245,410,'hill','西の坂の街。店は線路沿いに点在。踏切の向こうの短距離は待ち時間も考えよう。'],
 ['桜凪町',487,381,'mixed','自宅のある街。団地の合間に人気店が点在。細道を抜けた先でも次の案件を拾えることがある。'],
 ['新川中央',756,405,'busy','駅ビルと商店街の激戦区。夕食の注文が続きやすいが、人通りと混雑で失速することも。'],
 ['夕凪台',364,610,'res','南の静かな住宅地。生活道路が多く店は少ない。配達後は桜凪町への戻りも考えよう。'],
 ['南帆港',838,628,'far','南端の港湾地区。海辺の食堂街の外は次が遠い。幹線道路と帰路の燃料を確認しよう。']
].map(([name,x,y,type,desc],id)=>({id,name,x,y,type,desc}));
// Preserve all 81 original doorsteps and their adjacency, including the two endpoints
// of any segment traversed in a 0.1 save. New, non-deliverable junctions follow them.
const nodes=D.nodes=[],edges=D.edges=[],adj=D.adj=[];
const far=z=>D.zones[z].type==='far';
const waterways=[
 [[-30,298],[126,298],[296,314],[409,290],[497,260],[637,286],[845,299],[971,364],[1121,422]],
 [[834,-10],[802,138],[831,283],[819,301]],
 [[635,280],[606,372],[625,482],[604,564],[618,636],[669,692],[716,759]]
];
function overWater(p,q) {
 const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(const points of waterways){
  for(let i=1;i<points.length;i++){
   const a={x:points[i-1][0],y:points[i-1][1]},b={x:points[i][0],y:points[i][1]};
   if(turn(p,q,a)*turn(p,q,b)<0 && turn(a,b,p)*turn(a,b,q)<0)return true;
  }
 }
 return false;
}
function node(z,x,y,signal=false){
 const id=nodes.length;nodes.push({id,z,x:Math.round(x),y:Math.round(y),signal});adj.push([]);return id;
}
function link(a,b,kind='local',cross=false,grade=null){
 const m=nodes[a],n=nodes[b],out=m.z!==n.z,bridge=overWater(m,n);
 const trunk=kind==='main'||kind==='fast', district=[m.z,n.z];
 const long=out&&district.some(far);
 const geo=D.config.geography,pair=10*Math.min(m.z,n.z)+Math.max(m.z,n.z);
 const km=Math.hypot(m.x-n.x,m.y-n.y)*geo.unit*(geo.inner[pair]??1)
   +(long?geo.intercity[kind]:geo.centerAccess[pair]??0);
 const west=district.includes(4),suburb=district.includes(1)||district.includes(7),urban=district.includes(3)||district.includes(6);
 // A steep cut through a hillside competes with gentler roads along the contour.
 const slope=grade??(bridge?.1:west?(kind==='fast'?.18:kind==='secondary'?.37:kind==='main'?.77:.96)
   :suburb?(trunk?.31:kind==='alley'?.64:.45):kind==='alley'?.17:.08);
 const gate=a<81&&a%9===4&&b===a+1?m.z:null;
 const signal=(m.signal||n.signal)&&kind!=='fast'&&kind!=='alley';
 const e={id:edges.length,a,b,kind,cross,bridge,gate,slope,signal,urban,long,km:+km.toFixed(3)};
 edges.push(e);adj[a].push({to:b,e});adj[b].push({to:a,e});
}
for(const z of D.zones){
 const theta=[-.18,.14,-.25,.06,.17,-.12,.22,.18,-.08][z.id];
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
  const dx=61*x+6*y*(z.id%2),dy=52*y;
  const signal=(x===0&&y===0)||(z.type==='metro'||z.type==='busy')&&(x===0||y===0);
  const id=node(z.id,z.x+dx*Math.cos(theta)-dy*Math.sin(theta),z.y+dx*Math.sin(theta)+dy*Math.cos(theta),signal);
  if(x>-1)link(id-1,id,y===0?'main':z.id===4&&y===-1?'secondary':'local',z.id===4&&x===1&&y!==-1);
  if(y>-1)link(id-3,id,x===0?'main':z.id===4&&x===1?'secondary':'local');
 }
}
for(const [a,b,k='main'] of [[5,12,'fast'],[7,37,'fast'],[14,21],[17,48],[16,46],[23,30],[25,55],[24,47],[26,33],[34,56],[41,48],[43,63],[38,15],[50,57],[52,65],[53,60],[61,73,'fast'],[35,74,'fast'],[68,75,'fast'],[60,65],[59,33],[44,51],[20,27]])link(a,b,k,a===38);
// Through alleys follow each neighborhood's parcel grid. A 4-bit mask identifies
// NW, NE, SW and SE portals. Residential cul-de-sacs favor small vehicles.
const courtyards=[
 [11,9,6,14],[7,14,9,13],[9,7,13,6],[11,6,9,15],[6,9,13,6],
 [13,6,9,7],[15,13,6,9],[9,14,11,13],[7,9,6,11]
];
for(const z of D.zones){
 for(const [j,mask] of courtyards[z.id].entries()){
  const root=z.id*9+[0,1,3,4][j],ul=nodes[root],lr=nodes[root+4];
  const k=node(z.id,(ul.x+lr.x)/2+(root*3%13-6),(ul.y+lr.y)/2+(root*7%11-5));
  for(const [i,offset] of [0,1,3,4].entries())if(mask&(1<<i)){
   const cross=z.id===4&&j===3&&i===1;
   link(root+offset,k,'alley',cross);
   // A station forecourt closure also blocks the east end of a parallel
   // passage. Its remaining entrances stay open from the other side.
   if((j===1&&(mask&12)===12&&i===3)||(j===3&&(mask&3)===3&&i===1))
     edges.at(-1).gate=z.id;
  }
 }
}
// Corridors are authored around the river, station decks, ridge and stadium.
// A shared junction in two lists is a real turn; distinct flyovers don't connect.
const S='secondary',F='fast',A='alley',M='main',L='local';
const ring=(kind,...ids)=>{for(let i=1;i<ids.length;i++)link(ids[i-1],ids[i],kind)};
const j=(z,x,y)=>node(z,x,y,true);
// Northern belt and the side roads along the student quarter.
const wn=node(0,116,104),wt=node(0,155,73),we=j(0,261,116),gn=j(1,323,56),
 gn2=node(1,430,55),stad=node(2,522,55),nt=j(2,630,82),nn=node(2,736,58),
 marina=j(3,846,80),ne=j(3,978,83),ne2=node(3,1043,125),east=node(3,1047,224);
ring(F,0,wn,wt,we,gn,gn2,stad,nt,nn,marina,ne,ne2,east,35);
ring(S,1,wn);ring(L,2,we,9,gn);ring(S,10,gn2,11);ring(S,11,stad);
ring(M,18,nt,19);ring(L,20,nn);ring(S,27,marina,28,ne,29);ring(M,29,ne2,32,east);
const inter01=node(0,280,205), spring=j(1,331,249), westP=node(0,117,215),
 hillEnd=node(0,63,217),northMarket=node(1,401,243), lawn=node(1,535,190),
 stadiumWest=node(1,499,140), foodWest=j(2,585,211), foodQuay=node(2,574,238);
ring(L,3,hillEnd,0);ring(S,hillEnd,6);
ring(L,3,westP,7);ring(S,8,inter01,15);ring(L,inter01,5);ring(A,inter01,spring);
ring(S,8,spring,northMarket,16);ring(L,15,spring);ring(A,northMarket,17);
ring(S,14,stadiumWest,lawn,foodWest,18);ring(L,17,lawn,foodQuay,24);
ring(A,foodQuay,foodWest,21);
const bank=node(2,770,124), ticket=j(3,850,212), market=node(3,945,305);
ring(L,20,bank,23);ring(S,bank,27);ring(M,26,ticket,30);ring(A,ticket,33);
ring(S,33,market,35);ring(L,34,market);
// Western ridge. One at-grade rail crossing or the longer northern overpass.
const wh=j(4,141,352),wr=node(4,107,413),ws=node(4,128,494),wp=node(4,206,526),
 southCut=j(4,315,508),hillTop=node(4,306,350),hillWest=j(4,354,361),
 lowPass=node(4,367,437),crest=node(5,404,457),sakWest=j(5,420,365);
ring(F,6,wh,wr,ws,wp,63);ring(S,wh,36,wr,39,ws,42,wp);ring(L,43,wp);
ring(S,44,southCut,63);ring(A,southCut,64);
ring(S,8,36);ring(M,spring,hillTop,37);ring(S,hillTop,38,hillWest,sakWest,45);
ring(M,41,hillWest);ring(L,38,sakWest,48);ring(S,44,lowPass,48);ring(A,41,lowPass);
ring(L,lowPass,crest,51);ring(M,crest,64);ring(L,45,northMarket);
link(40,38,'secondary',false,.23);link(39,37,'secondary',false,.27);
link(43,southCut,L,true,.74);
// Alternative bridges. Through traffic entering the city center can avoid
// the station entrance by using the northern or southern approach.
const sakNorth=node(5,525,301),sakNE=node(5,566,328),sakEast=j(5,573,396),
 sakSE=node(5,555,473),midN=node(6,660,329),midNE=j(6,805,330),
 midWest=node(6,655,389),midSW=node(6,665,470),midSouth=j(6,694,499),
 midEast=j(6,875,399),midSE=node(6,871,477);
ring(S,17,sakNorth,47);ring(L,46,sakNorth);ring(S,sakNorth,foodQuay);
ring(S,47,sakNE,midN,54,24);ring(L,50,sakNE);ring(M,midN,25);
ring(S,26,midNE,55);ring(L,midNE,56);ring(S,33,midNE);
ring(L,50,sakEast,53,sakSE,52);ring(S,sakEast,midWest,54);
ring(L,midWest,57);ring(S,sakSE,midSW,60);ring(L,midWest,midSW);
ring(S,60,midSouth,61);ring(L,midSouth,midSW);
ring(S,56,midEast,59,midSE,62);ring(L,midSE,midEast);
const metroEast=node(3,1022,328),bayNE=j(6,966,431),docks=j(6,919,482);
ring(F,east,metroEast,bayNE,docks,74);ring(S,market,metroEast);
ring(L,market,midEast,bayNE);ring(M,midSE,docks);ring(S,midSE,73);
ring(L,62,72);ring(L,midSouth,72);
// Southern residential hillside and orbital routes to the harbor.
const valley=j(7,502,513), stream=node(7,562,564),bend=j(7,534,627),
 park=node(7,464,659), south=node(7,383,721),loop=node(7,282,697),
 orchards=j(7,248,603),offramp=node(8,719,580),quay=j(8,744,668),
 port=j(8,907,534),yard=node(8,936,607),pier=node(8,930,673);
ring(S,51,valley,sakSE);ring(L,65,valley,stream,68);ring(A,64,valley);
ring(S,stream,bend,park,71);ring(S,68,park);ring(L,71,south,70);
ring(S,south,loop,orchards,63);ring(A,69,loop);ring(M,66,orchards,wp);
ring(F,park,quay,78);ring(S,bend,offramp,72);ring(L,quay,75,offramp);
ring(S,offramp,midSouth);ring(M,62,port,74);ring(L,port,docks);
ring(S,port,yard,pier,80);ring(L,77,yard);
// At-grade crossings of the west line, coastal line and local feeder.
// The other intersections with the railway use viaducts or underpasses.
for(const [a,b] of [[9,12],[18,19],[24,25],[29,32],[40,43],[47,50],[61,62],[43,63],[lowPass,48]])
 adj[a].find(x=>x.to===b).e.cross=true;
D.address=id=>D.zones[nodes[id].z].name+'・'+(id<81?['西通り','北口','旭町','本町','駅前','東口','緑ヶ丘','南口','栄町'][id%9]:'交差点');
})();
