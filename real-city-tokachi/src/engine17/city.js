// Himeyama/nambu-simulator @ f55cace443171e3b6fa390d719c99397c9f08187 / app/city.js
// Native distance selection, drop and near-first dispatch. Local, indexed
// content replaces the network reader. Retain the old LOD until upload.
class City17 {
  constructor(world, map) {
    Object.assign(this, { world, map, tiles: new Map(), jobs: [], names: null });
  }
  load(cells, tile) {
    this.head = {tile};
    this.names = Array.from(cells, ([name, data]) => ({name, x:data.x, z:data.z, data}));
  }
  #drop(entry) {
    this.map.park(entry.name, entry);
    this.tiles.delete(entry.name);
  }
  /** eye（カメラの地図の上の点）から sight (m) までの区画を、here（見ている所）に近い順にそろえる。shade は、近くの建物の影を落とすか。 */
  update(eye, here, sight, shade, force, progressive, jumped) {
    if (!this.names) return;
    if (!force && this.last && Math.hypot(this.last.x-here.x, this.last.z-here.z) < 43) {
      this.drain(10);
      return;
    }
    this.last = here;
    this.map.visit(here);
    const reach = sight + this.head.tile * 0.75, wanted = [], ready = [];
    for (const place of this.names) {
      const d = Math.hypot(place.x - eye.x, place.z - eye.z), entry = this.tiles.get(place.name);
      if (!entry) { if (d < reach) wanted.push([Math.hypot(place.x - here.x, place.z - here.z), place]); continue; }

      if (d >= reach) { this.#drop(entry); continue; }
      const lod = this.map.detail(d, shade, force ? undefined : entry.lod);
      if (entry.lod !== lod) ready.push([d,place,lod]);
    }
    this.wanted = wanted.sort((p, q) => q[0] - p[0]);
    this.#fetch(ready, shade);
    if (force) this.drain(Infinity, progressive ? this.map.ring() : Infinity);
    else this.drain(jumped ? 18 : 10);
  }

  #fetch(ready, shade) {
    while (this.wanted.length) {
      const [d, place] = this.wanted.pop();
      ready.push([d,place,this.map.detail(d,shade)]);
    }
    ready.sort((p, q) => p[0] - q[0]);
    const pending = new Map(this.jobs.map(job => [job.k*3+job.lod,job]));
    this.jobs.length = 0;
    for (const [dist, {name:k,data:c}, lod] of ready) {
      const id = k*3+lod;
      const job = pending.get(id) || {k,c,lod};
      pending.delete(id);
      job.dist = dist;
      this.jobs.push(job);
    }
    for (const job of pending.values()) if (job.group) dispose(job.group);
  }

  drain(n,ring=null){
   const sync=ring!==null,fast=S.drive&&S.run&&S.rate>=4;
   const deadline=performance.now()+(fast?5:2.45);
   while(n--&&this.jobs.length){
    let job=this.jobs[0],{k,c,lod}=job,mesh;
    if(sync&&job.dist>ring)break;
    const id=k*3+lod,cached=recent16.get(id),immediate=sync||fast&&job.dist<285;
    if(cached){
     recent16.delete(id);cache16.bytes-=cached.bytes;cache16.hits++;mesh=cached.mesh
    }else if(job.group||!immediate&&lod<2&&c.b.length>12){
     if(!job.group){job.group=new T.Group();job.i=0;job.batch=this.map.build(c,lod,true)}
     while(job.i<c.b.length){
      let b=c.b[job.i++];seed=(b[0]*5017+b[1]*14969)|0;building(job.batch,...b,lod);
      if(job.batch.p.length>100000&&job.i<c.b.length){
       job.group.add(job.batch.finish(lod===0));job.batch=new Batch(true)
      }
      if(!immediate&&performance.now()>deadline)return
     }
     job.group.add(job.batch.finish(lod===0));mesh=job.group
    }else mesh=this.map.build(c,lod);
    this.jobs.shift();if(this.tiles.has(k))this.map.park(k,this.tiles.get(k));
    this.tiles.set(k,{mesh,lod,name:k});this.world.add(mesh);dirty=true;
    if(!lod){fullRender=true;parkingDirty13=true}
    if(!sync&&performance.now()>=deadline)break
   }
  }
}
