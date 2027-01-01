// REAL CITY Kawasaki 0.3. Read-only, local integration boundary. No live scene objects escape.
'use strict';
(function(root){
 const clone=value=>JSON.parse(JSON.stringify(value));
 const finite=Number.isFinite;
 const version='0.3';
 // Reuse the 0.2.4 catalogue without registering local placements as common assets.
 const groups=[
  ['set.concourse','改札3通路',[4.1,1.1,1.8],[-1.86,-.62,.62,1.86].map(x=>['rail.gate',x,0])],
  ['set.rest','街路休憩所',[4.8,4.5,1.2],[['road.lamp',-2.18,0],['street.bench',-.62,0],['street.vendor',1.84,0]]],
  ['set.verge','植栽と防護柵',[4,.9,1.6],[['green.shrub',-1,-.31],['green.shrub',1,-.31],['road.barrier',0,.66]]]
 ];
 function originals(){
  if(!root.UrbanLibrary)throw new Error('Load urban/library.js first');
  return root.UrbanLibrary
 }
 function list(){
  const rows=originals().list().map(a=>({...a,conditions:a.license,publicRelease:'review'}));
  for(const [id,label,size,parts] of groups){
   const models=[...new Set(parts.map(([key])=>rows.find(a=>a.id===key)))];
   const join=k=>[...new Set(models.map(a=>a[k]))].join(' / ');
   rows.push({id,label,category:'set',version,size:size.slice(),unit:'m',origin:'底面中央',forward:'+Z',up:'+Y',
    parts:parts.map(([id,x,z])=>({id,x,z})),model:'CityLink03.library.create / '+id,material:join('material'),
    texture:join('texture'),variants:['kawasaki','tokachi'],lod:{nearBelowM:55,far:'component proxies'},
    collision:'local AABB',source:'REAL CITY / engine/link03.js + '+join('source'),license:join('license'),
    conditions:'構成品の条件を全て適用。'+join('license'),publicRelease:'review'})
  }
  return rows
 }
 function assemble(T,id,opts={}){
  const lib=originals(),record=groups.find(a=>a[0]===id);
  if(!record)return lib.create(T,id,opts);
  const group=new T.Group();
  group.name=id;
  for(const [key,x,z] of record[3]){
   const p=lib.create(T,key,opts);
   p.position.set(x,0,z);group.add(p)
  }
  const bb=new T.Box3().setFromObject(group,true);
  group.userData={id,region:opts.region||'kawasaki',lod:group.children[0].userData.lod,
   collision:[bb.min.toArray(),bb.max.toArray()]};
  return group
 }
 const library=Object.freeze({list,create:assemble,dispose:m=>originals().dispose(m)});
 // Min queue for travel time. Multiple entries for a vertex are allowed.
 function push(q,node){
  let i=q.length;
  while(i>0){
   const k=(i-1)>>1;if(q[k][0]<=node[0])break;
   q[i]=q[k];i=k
  }
  q[i]=node
 }
 function pop(q){
  const first=q[0],end=q.pop();
  if(q.length){
   let i=0;
   for(;;){
    let j=i*2+1;if(j>=q.length)break;
    if(j+1<q.length&&q[j+1][0]<q[j][0])j++;
    if(q[j][0]>=end[0])break;
    q[i]=q[j];i=j
   }
   q[i]=end
  }
  return first
 }
 function distance2(x,y,[a,b],[c,d]){
  const u=c-a,v=d-b,h=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
  return (x-a-h*u)**2+(y-b-h*v)**2
 }
 function create({osm={},network={},region={},status=()=>({}),time=()=>null,rail,surface,w,
                  passage=root.NoboritoPassage}={}){
  osm=osm||{};network=network||{};region=region||{};
  const {vertices=[],edges=[],usableEdges=[],ways=[],restrictions=[]}=network;
  const raw=osm.roads||[],gates=rail?.crossings||[];
  let graph,catalogue;
  function facilities(){
   if(catalogue)return catalogue;
   const byId=new Map(),station=[],shop=[];
   function add(row,array){
    if(!finite(row.x)||!finite(row.y)||byId.has(row.id))return;
    byId.set(row.id,row);array.push(row)
   }
   for(const {id,x,y,name,kind,operator,ref} of osm.points||[]){
    if(kind==='station'||kind==='food')add({id,sourceId:id,x,y,name,kind,operator,ref,zone:'core'},kind==='station'?station:shop)
   }
   const entries=[
    ['yoshinoya','吉野家',['yoshinoya','yoshiSide']],
    ['hidakaya','日高屋',['hidakaya']],
    ['starbucks','スターバックス',['starbucks','starbucksPlaza']]
   ];
   if(passage?.doors&&passage.from)for(const [key,name,names] of entries){
    const doors=[];
    for(const k of names)if(passage.doors[k]){
     const [x,y]=passage.from(...passage.doors[k]);
     const door={id:'noborito:door:'+k,x,y,kind:'door',shopId:'noborito:'+key};
     doors.push(door);byId.set(door.id,door)
    }
    if(doors.length)add({id:'noborito:'+key,name,zone:'core',kind:'food',x:doors[0].x,y:doors[0].y,doors},shop)
   }
   for(const category of ['stations','shops']){
    const data=region[category]||[],out=category==='stations'?station:shop;
    data.forEach(({id,x,y,name,kind},i)=>{
     const key='wide:'+category+':'+(id??i);
     const row={id:byId.has(key)?key+'@'+i:key,sourceId:id??null,name,x,y,kind:kind||category.slice(0,-1),zone:'wide'};
     if(out===station){
      // Keep per-company station nodes; flag possible duplicates at the regional seam.
      const matches=station.filter(s=>s.zone==='core'&&s.name===name&&Math.hypot(x-s.x,y-s.y)<40);
      if(matches.length===1)row.nearbyCoreId=matches[0].id
     }
     add(row,out)
    })
   }
   return catalogue={byId,station,shop}
  }
  function page(rows,{offset=0,limit=rows.length,query='',zone}={}){
   const start=Math.max(0,Math.floor(offset));
   const matching=query||zone?rows.filter(a=>(!zone||zone===a.zone)&&String(a.name||'').includes(query)):rows;
   return clone(matching.slice(start,start+Math.max(0,limit)))
  }
  function index(){
   if(graph)return graph;
   const meta=new Map(ways.map(r=>[r.i,r])),seen=new Set(),dups=new Set();
   for(const {id} of raw){if(seen.has(id))dups.add(id);seen.add(id)}
   const links=new Map();
   const rows=raw.map((r,i)=>{
    const a=meta.get(i)||r,sourceId=r.id,id=dups.has(sourceId)?sourceId+'@'+i:sourceId;
    const row={id,sourceId,zone:'core',name:r.name,kind:r.kind,bridge:!!r.bridge,tunnel:!!r.tunnel,
     widthM:w?w(r):a.nominal??r.width??null,widthSource:a.widthSource??null,oneway:a.oneway??null,
     access:a.access??null,motor_vehicle:a.motor_vehicle??null,maxspeed:a.maxspeed??null,
     lanes:a.lanes??null,held:!!a.reviewBeforeRouting,routable:false};
    links.set(id,{row,i});return row
   });
   const out=vertices.map(()=>[]),eligible=[],active=new Set(),gateLinks=new Map();
   // The third element is an index in osm.roads. ways is sparse; usableEdges indexes edges.
   // Absence of usableEdges must never open unreviewed roads.
   for(const i of usableEdges){
    const [a,b,k]=edges[i],r=rows[k],p=vertices[a],q=vertices[b];
    if(!r||!p||!q||r.held||['private','no'].includes(r.motor_vehicle||r.access))continue;
    const e={a,b,i,k,length:Math.hypot(p[0]-q[0],p[1]-q[1]),limit:parseFloat(r.maxspeed)||Infinity,gates:[]};
    out[a].push(e);eligible.push(e);active.add(a);active.add(b);r.routable=true
   }
   // Associate each site with one physical segment, in both travel directions.
   for(const c of gates){
    let min=12*12,best;
    for(const e of eligible)if(rows[e.k].sourceId===c.road?.id){
     const d=distance2(c.x,c.y,vertices[e.a],vertices[e.b]);
     if(d<min){min=d;best=e}
    }
    if(!best)continue;
    gateLinks.set(c.id,rows[best.k].id);
    for(const e of [...out[best.a],...out[best.b]])if(e.k===best.k&&
     ((e.a===best.a&&e.b===best.b)||(e.a===best.b&&e.b===best.a)))e.gates.push(c.id)
   }
   return graph={rows,links,out,eligible,active,gateLinks}
  }
  function wideRoad(record,i,shape=false){
   if(!record)return null;
   const [widthM,p,kind,oneway,lanes,bridge]=record;
   const result={id:'wide:road:'+i,zone:'wide',widthM,kind,oneway,lanes,bridge:!!bridge,routable:false};
   if(shape)result.p=Array.from(p);
   return result
  }
  function roads({zone='core',offset=0,limit,routable=false}={}){
   if(zone==='wide'){
    if(routable)return [];
    const rows=region.roads||[],start=Math.max(0,Math.floor(offset));
    return rows.slice(start,start+Math.max(0,limit??rows.length)).map((r,i)=>wideRoad(r,i+start))
   }
   const {rows}=index();
   return page(routable?rows.filter(r=>r.routable):rows,{offset,limit,zone})
  }
  function road(id){
   if(/^wide:road:\d+$/.test(id)){
    const i=Number(id.slice(10));return wideRoad(region.roads?.[i],i,true)
   }
   const v=index().links.get(id);
   return v?{...v.row,p:Array.from(raw[v.i].p)}:null
  }
  function exportNetwork(){
   const {eligible,rows}=index();
   return {zone:'core',vertices:vertices.map(v=>v.slice()),edges:eligible.map(e=>[e.a,e.b,rows[e.k].id,e.i]),
    restrictions:clone(restrictions),turnCoverage:'unknown'}
  }
  function crossings(){
   const links=index().gateLinks;
   return gates.map(c=>{
    // Railway.remaining is signed distance to the train front, never seconds.
    const tailM=c.remaining+c.t?.len+c.span+.8;
    const wait=c.nativeWait??(c.state==='上昇'?c.gate*2.7:finite(tailM)&&c.t.v>.1?Math.max(0,tailM/c.t.v)+2.7:12);
    return {id:c.id,x:c.x,y:c.y,name:c.name,sourceRoadId:c.road?.id??null,roadId:links.get(c.id)??null,state:c.state,gate:c.gate,
     closed:!!c.closed,signal:!!c.signal,train:!!c.train,waitEstimateSeconds:c.closed?wait:0}
   })
  }
  function nearestRoad(x,y){
   let min=15*15,result=null;
   const {eligible,rows}=index();
   for(const e of eligible){
    const d=distance2(x,y,vertices[e.a],vertices[e.b]);
    if(d<=min){min=d;result=rows[e.k].id}
   }
   return result
  }
  function snapshot(){
   const s=status(),{x,y,mode}=s;
   return clone({version,map:'kawasaki',position:{x,y,elevationM:surface?.(x,y)??null,roadId:nearestRoad(x,y),
    lat:35.616+y/110950,lon:139.5685+x/90596,headingRad:s.headingRad??null},
    view:mode===2?s.driver?'driver':'follow':mode===1?'ground':'overview',
    vehicle:{active:mode===2,modelId:s.modelId??null,speedKmh:mode===2?s.speedKmh??null:null,
     distanceM:mode===2?s.dist??null:null,waitingAtCrossing:mode===2&&!!s.rail?.waiting},
    paused:!!s.paused,choice:s.choice??null,time:time(),trains:s.rail?.trains||[],crossings:crossings()})
  }
  function snap(p,limit){
   if(typeof p==='string')p=facilities().byId.get(p);
   if(!p)return null;
   if(Number.isInteger(p.vertex))return index().active.has(p.vertex)?{vertex:p.vertex,offsetM:0}:null;
   const [x,y]=Array.isArray(p)?p:[p.x,p.y];
   if(!finite(x)||!finite(y))return null;
   let vertex,min=limit*limit;
   for(const i of index().active){
    const v=vertices[i],d=(v[0]-x)**2+(v[1]-y)**2;
    if(d<=min){min=d;vertex=i}
   }
   return vertex==null?null:{vertex,offsetM:Math.sqrt(min)}
  }
  function route(from,to,{avoidClosed=false,speedKmh=32.4,maxSnapM=75}={}){
   if(!finite(speedKmh)||speedKmh<=0||!finite(maxSnapM)||maxSnapM<0||maxSnapM>180)return {ok:false,error:'options'};
   if(restrictions.length)return {ok:false,error:'unsupported-turn-rules'};
   const start=snap(from,maxSnapM),end=snap(to,maxSnapM);
   if(!start||!end)return {ok:false,error:'outside-network',start,end};
   const {rows,out}=index(),spots=new Map(crossings().map(c=>[c.id,c]));
   const best=new Float64Array(vertices.length).fill(Infinity),prev=[],q=[[0,start.vertex]];
   best[start.vertex]=0;
   while(q.length){
    const [t,v]=pop(q);
    if(t!==best[v])continue;
    if(v===end.vertex)break;
    for(const e of out[v]){
     let next=t+3.6*e.length/Math.min(speedKmh,e.limit);
     for(const id of e.gates){
      const c=spots.get(id);
      if(c.closed&&avoidClosed){next=Infinity;break}
      next+=c.waitEstimateSeconds
     }
     if(next>=best[e.b])continue;
     prev[e.b]=e;best[e.b]=next;push(q,[next,e.b])
    }
   }
   const etaSeconds=best[end.vertex];
   if(!finite(etaSeconds))return {ok:false,error:'unreachable',start,end};
   const path=[];
   for(let v=end.vertex;v!==start.vertex;v=prev[v].a)path.push(prev[v]);
   path.reverse();
   const via=[start.vertex,...path.map(e=>e.b)],roadIds=path.map(e=>rows[e.k].id);
   const controls=path.flatMap(e=>e.gates.map(id=>spots.get(id)));
   const waitSeconds=controls.reduce((s,c)=>s+c.waitEstimateSeconds,0);
   return {ok:true,zone:'core',start,end,distanceM:path.reduce((s,e)=>s+e.length,0),etaSeconds,
    waitSeconds,drivingSeconds:etaSeconds-waitSeconds,vertices:via,points:via.map(i=>vertices[i].slice()),
    edgeIds:path.map(e=>e.i),roadIds,crossings:controls,turnCoverage:'unknown',
    restrictions:[...new Set(roadIds)].map(id=>{
     const {oneway,access,motor_vehicle,maxspeed}=index().links.get(id).row;
     return {id,oneway,access,motor_vehicle,maxspeed}
    })}
  }
  return Object.freeze({version,snapshot,roads,road,network:exportNetwork,crossings,route,
   shops:opts=>page(facilities().shop,opts),stations:opts=>page(facilities().station,opts),
   facility:id=>clone(facilities().byId.get(id)||null),assets:list})
 }
 root.CityLink03=Object.freeze({version,create,library})
})(typeof window==='undefined'?globalThis:window);
