function setupFinder(){
 const list=$('shoplist'),query=$('query'),area=$('filter'),panel=$('directory');
 for(let s of new Set(SHOPS.map(m=>m.area)))area.add(new Option(s,s));
 let select=j=>{
  let t=SHOPS[j],target=t.host?SHOPS.findIndex(m=>m.name===t.host):j;
  if(target<0)target=j;
  let u=SHOPS[target],r=storeLog[target],x=r[4],z=r[5],f=HOSTS[target],a=u.angle??f[5];
  let n=({'バーガーキング':12,'スターバックス':13,'エスタ帯広':18,'フレスポスズランプラザ':21})[u.name.split(' ')[0]];
  panel.close();
  if(n!==undefined){selectSpot(n,true);return}
  let d=clamp(max(f[3],f[4])*1.14,39,139),h=max(d*.83,57),index=stops.findIndex(v=>v[1]==='STORE  /  TOKACHI');
  let [A,B]=closest(x,z)||[x-sin(a)*d,z+cos(a)*d];
  if(index===-1)index=stops.length;
  stops[index]=[u.name,'STORE  /  TOKACHI',[x-sin(a)*d+cos(a)*d*.22,h,z+cos(a)*d+sin(a)*d*.22,x,2,z],[A,1.9,B,x,3.6,z]];
  selectSpot(index,true)
 };
 function populate(){
  let q=query.value.trim().normalize('NFKC').toLowerCase(),items=SHOPS.map((s,j)=>[s,j]).filter(([s])=>(!area.value||area.value===s.area)&&[s.name,s.host,s.area,s.kind,legend(s)].join(' ').normalize('NFKC').toLowerCase().includes(q));
  $('found').textContent=items.length+' 件';list.replaceChildren();
  for(let [s,j] of items){
   let b=document.createElement('button'),label=document.createElement('strong'),d=document.createElement('small'),arrow=document.createElement('span');
   label.textContent=s.name;d.textContent=s.area+'　/　'+(s.host?'館内・同一棟　'+s.host:s.kind);arrow.textContent='↗';
   b.append(label,d,arrow);b.onclick=()=>select(j);list.append(b)
  }
  list.scrollTop=0
 }
 query.oninput=area.onchange=populate;
 $('openStores').onclick=()=>{$('places').hidden=true;populate();panel.showModal();query.focus()}
}
