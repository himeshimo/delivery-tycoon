for(const n of ['base','market','life','traffic','events','special','living','trips','game','missions','practice','assessment'])require('../src/'+n+'.js');
const D=globalThis.DT,G=D.game,M=D.market,H=D.living;
const act=(s,k,v)=>{if(!G.act(s,k,v))throw Error([s.t,k,v])};
const done={};function show(k,v){if(!done[k]){done[k]=1;console.log(k,v)}}
for(let seed=1;seed<250;seed++){
 const s=G.create(seed,true);act(s,'style',3);act(s,'quest',0);act(s,'start');
 const until=t=>{while(s.t<t)G.tick(s)};
 until(900);
 if(!done.D){
  const p=G.decode(G.encode(s));act(p,'depart');
  for(let i=0;i<30&&!p.offer&&!p.prompt;i++)G.tick(p);
  if(p.offer&&p.offer.orders[0].off){
   const o=p.offer;act(p,'accept',o.id);
   for(let k=0;k<25&&!p.prompt&&!p.offer&&!p.reroute&&!p.job?.orders[0]?.picked;k++)G.tick(p);
   if(p.job?.orders[0]?.picked)show('D',[seed,o.pay,p.t]);
  }
 }
 until(1000);
 if(!done.B){
  const p=G.decode(G.encode(s));act(p,'depart');
  let total=0,first=0,amount=0;
  for(let i=0;i<85;i++){G.tick(p);if(p.offer){total++;amount+=p.offer.pay;first||=i+1;act(p,'reject')}}
  if(first>16&&total<=5&&amount/total<650)show('B',[seed,first,total,amount/total]);
 }
 until(1090);
 if(!done.A){
  const r=M.read(s,5);if(r.price<1.26)continue;
  act(s,'goals',[6000,75000,300000]);act(s,'depart');
  let quotes=[],k=0;
  while(s.t<1250&&G.day(s).gross<6000&&k++<250){
   if(s.offer){const o=s.offer;quotes.push([o.pay,Math.round(60*o.pay/o.eta),s.t,+M.value(s,o).hot]);act(s,o.addon?'reject':'accept',o.id)}
   if(s.prompt)act(s,'resolve',s.prompt==='incident'?'wait':'push');
   if(s.reroute)act(s,'reroute','keep');
   G.tick(s)
  }
  if(G.day(s).gross>=6000&&quotes[0]?.[3]&&quotes[1]?.[3])show('A',[seed,s.t,quotes]);
 }
 if(done.A&&done.B&&done.D)break;
}