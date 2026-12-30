// REAL CITY 0.3. Adapted from Himeyama, nambu-simulator, app/city.js
// City.update / #fetch / #drop and app/streets.js (f55cace). See docs/stream03.md.
// Units are metres, X east/Y north. No renderer, HTTP or binary-format dependency.
'use strict';
(function(root){
 const MOST=8, PACE=6, TINY=.0009, SHADE=900;
 const now=()=>performance.now();

 // The original per-building triangle cutoff. Only opt in when geometry is
 // sorted in decreasing order of size. Never reorder PLATEAU's picking data.
 function trim(mesh,edge){
  const {sizes,ends}=mesh.userData.drawBins,least=edge*TINY;
  let a=0,b=sizes.length;
  while(a<b){
   const m=(a+b)>>1;
   if(sizes[m]>least)a=m+1;
   else b=m
  }
  mesh.geometry.setDrawRange(0,a?ends[a-1]:0)
 }
 function release(group){
  group.traverse?.(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});
  group.removeFromParent?.()
 }
 class Stream {
  constructor({places,size=512,pace=PACE,maxBuild=2,concurrency=MOST,retain=size,
               read,build,drop=release,show,near=420,clock=now,leadSeconds=12,onError}){
   if(!(size>0&&pace>0&&maxBuild>=1&&concurrency>=1)||typeof build!=='function')throw Error('Invalid tile setup');
   Object.assign(this,{size,pace,maxBuild,retain,read,build,drop,show,near,clock,leadSeconds,onError});
   this.most=Math.min(MOST,Math.floor(concurrency));
   this.tiles=new Map();this.wanted=[];this.busy=0;
   this.n={built:0,evictions:0,cancelled:0,errors:0,steps:0,peakStepMs:0,peakFrameMs:0,visible:0,pending:0,prefetched:0};
   this.vx=this.vy=0;
   this.grid=new Map();
   const ids=new Set();
   for(const p of places){
    if(p.id==null||ids.has(p.id)||!Number.isFinite(p.x+p.y))throw Error('Invalid tile: '+p.id);
    ids.add(p.id);
    const i=Math.floor(p.x/size),j=Math.floor(p.y/size);
    if(!this.grid.has(i))this.grid.set(i,new Map());
    const row=this.grid.get(i);
    if(!row.has(j))row.set(j,[]);
    row.get(j).push(p)
   }
  }
  #drop(entry){
   this.tiles.delete(entry.place.id);
   if(entry.group){this.drop(entry.group,entry.place);this.n.evictions++}
   else{
    entry.controller?.abort();entry.work?.return?.();this.n.cancelled++
   }
  }
  #failed(entry,error){
   if(this.tiles.get(entry.place.id)!==entry)return;
   entry.failed=true;entry.work=entry.data=null;this.n.errors++;
   if(this.onError)this.onError(error,entry.place);
   else console.error('Tile '+entry.place.id,error)
  }
  // Nearest-first queue, replenished only on completion of a slot.
  #fetch(){
   while(this.busy<this.most&&this.wanted.length){
    const [,entry]=this.wanted.pop();
    if(entry.controller||this.tiles.get(entry.place.id)!==entry)continue;
    const controller=entry.controller=new AbortController();
    this.busy++;
    Promise.resolve().then(()=>{
     if(!controller.signal.aborted)return this.read(entry.place,controller.signal)
    }).then(data=>{
     if(this.tiles.get(entry.place.id)!==entry)return;
     entry.loaded=true;entry.data=data
    }).catch(error=>this.#failed(entry,error)).finally(()=>{this.busy--;this.#fetch()})
   }
  }
  #display(e){
   const {group,d,place}=e,edge=Math.max(0,d-this.size*.7);
   const visible=d<this.radius,shade=this.full&&edge<SHADE;
   group.visible=visible;
   if(this.show)this.show(group,{visible,near:this.full&&edge<this.near,edge,d,shade},place);
   if(visible&&group.userData?.drawBins)trim(group,edge);
   if(group.visible)this.n.visible++
  }
  #step(e){
   if(!e.work){
    const value=this.build(e.place,e.data);
    if(typeof value?.next==='function')e.work=value;
    else e.group=value
   }
   if(e.work){
    const next=e.work.next();
    if(!next.done)return false;
    e.group=next.value;e.work=null
   }
   if(!e.group||typeof e.group.then==='function')throw Error('Expected a group or generator. Use read for asynchronous input.');
   e.data=null;this.n.built++;
   if(e.d>=this.radius)this.n.prefetched++;
   this.#display(e);
   return true
  }
  update({x,y,radius,full=true,enabled=true,dt=0,pace=this.pace}){
   this.full=full;this.radius=radius;
   this.n.visible=0;this.wanted=[];
   if(!enabled){this.dispose();return []}
   if(!Number.isFinite(x+y+radius)||radius<0)throw Error('Invalid tile focus');
   // Ignore teleports. Project motion rather than camera heading so the
   // driver can look sideways or backwards without shifting the load queue.
   const dx=x-this.x,dy=y-this.y;
   if(dt>0&&dt<.5&&Math.hypot(dx,dy)<dt*80){
    const blend=1-Math.exp(-dt*4);
    this.vx+=(dx/dt-this.vx)*blend;this.vy+=(dy/dt-this.vy)*blend
   }else this.vx=this.vy=0;
   this.x=x;this.y=y;
   const lead=Math.min(this.size*.68,Math.hypot(this.vx,this.vy)*this.leadSeconds);
   const k=lead/Math.max(.0001,Math.hypot(this.vx,this.vy));
   const hereX=x+k*this.vx,hereY=y+k*this.vy;
   this.lead=lead;
   const {size,tiles}=this,extent=radius+lead,ready=[],pending=[];
   const low=Math.floor((y-extent)/size),high=Math.floor((y+extent)/size);
   const stamp=this.stamp=(this.stamp||0)+1;
   for(let i=Math.floor((x-extent)/size);i<=Math.floor((x+extent)/size);i++){
    const row=this.grid.get(i);if(!row)continue;
    for(let j=low;j<=high;j++){
     const cell=row.get(j);if(!cell)continue;
     for(const place of cell){
      const d=Math.hypot(place.x-x,place.y-y),toward=Math.hypot(place.x-hereX,place.y-hereY);
      if(d>=radius&&toward>=radius)continue;
      let entry=tiles.get(place.id);
      if(!entry){
       entry={place,loaded:!this.read};
       tiles.set(place.id,entry)
      }
      entry.d=d;entry.stamp=stamp;
      if(entry.group){this.#display(entry);continue}
      if(entry.failed)continue;
      const priority=.52*d+.48*toward+(d>=radius?2*extent:0)-(entry.work?size*.18:0);
      if(d<radius)pending.push(place.id);
      if(entry.loaded)ready.push([priority,entry]);
      else if(!entry.controller)this.wanted.push([priority,entry])
     }
    }
   }
   for(const e of tiles.values()){
    if(e.stamp===stamp)continue;
    e.d=Math.hypot(e.place.x-x,e.place.y-y);
    if(!e.group||e.d>radius+this.retain)this.#drop(e);
    else this.#display(e)
   }
   ready.sort((p,q)=>p[0]-q[0]);
   const start=this.clock();
   let completed=0;
   while(ready.length&&completed<this.maxBuild){
    const e=ready[0][1],before=this.clock();
    let done;
    try{done=this.#step(e)}
    catch(error){this.#failed(e,error);done=true}
    const elapsed=this.clock()-before;
    this.n.steps++;this.n.peakStepMs=Math.max(this.n.peakStepMs,elapsed);
    if(done){
     completed++;ready.shift();
     const i=pending.indexOf(e.place.id);
     if(i>=0)pending.splice(i,1)
    }
    if(this.clock()-start>=pace)break
   }
   this.n.peakFrameMs=Math.max(this.n.peakFrameMs,this.clock()-start);
   this.wanted.sort((p,q)=>q[0]-p[0]);
   this.#fetch();
   this.n.pending=pending.length;
   return pending
  }
  dispose(){
   this.wanted=[];
   for(const e of this.tiles.values())this.#drop(e);
   this.x=this.y=undefined;this.n.pending=this.n.visible=0;this.lead=0
  }
  stats(){return {...this.n,resident:this.tiles.size,busy:this.busy,queued:this.wanted.length,lead:this.lead||0}}
 }
 function core({bundle,cols,built,construct,scene,renderer}){
  const places=bundle.chunks.map((_,id)=>({id,x:(id%cols)*512-768,y:Math.floor(id/cols)*512-768}));
  let height,full,dirty=false,warm=false;
  const stream=new Stream({places,size:512,retain:530,build:p=>construct(p.id),
   drop(mesh,p){
    scene.remove(mesh);
    mesh.userData.extras.traverse(o=>{o.dispose?.();o.geometry?.dispose();o.material?.dispose()});
    mesh.geometry.dispose();built.delete(p.id);dirty=true
   },
   show(mesh,s){
    // Preserve the existing silhouette until the release threshold.
    mesh.visible=true;
    mesh.userData.extras.visible=full&&s.d<560&&height<215;
    if(mesh.castShadow!==s.shade){mesh.castShadow=s.shade;dirty=true}
   }
  });
  return {
   update(view){
    height=view.height;full=view.full;
    const radius=view.mode===0?Math.min(3400,view.range*1.65+480):1150;
    const before=stream.n.built;
    const pending=stream.update({...view,radius,pace:warm?1.75:PACE});
    if(before!==stream.n.built)dirty=true;
    if(!pending.length){
     warm=true;
     if(dirty){renderer.shadowMap.needsUpdate=true;dirty=false}
    }
    return pending
   },
   stats:()=>stream.stats(),dispose:()=>stream.dispose()
  }
 }
 root.UrbanStream=Object.freeze({create:options=>new Stream(options),core,trim});
})(typeof window!=='undefined'?window:module.exports);
