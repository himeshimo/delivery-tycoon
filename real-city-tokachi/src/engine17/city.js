// Himeyama/nambu-simulator @ f55cace443171e3b6fa390d719c99397c9f08187 / app/city.js
// Native distance selection, drop and near-first dispatch. Local, indexed
// content replaces the network reader. Retain the old LOD until upload.
class City17 {
  constructor(world, map) {
    Object.assign(this, { world, map, tiles: new Map(), jobs: [], names: null });
  }
  load(cells, tile) {
    this.head = {tile};
    this.index = new Map();
    this.names = [];
    let order=0;
    for(const [name,data] of cells){
      data.order17=order++;
      this.index.set(name,{name,x:data.x,z:data.z,data});
    }
    this.stats={slices:0,yields:0,cancelled:0,commits:0,peakPending:0};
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
    const start=performance.now();
    this.map.visit(here);
    // Same circular cut and insertion order as Nambu, but fetch only the
    // grid enclosing the disc. Retire distant tiles on jumps as well.
    const size=this.head.tile,r=sight+size*.75;
    this.names.length=0;
    for(const entry of this.tiles.values()){
      const q=this.index.get(entry.name);
      if(Math.hypot(q.x-eye.x,q.z-eye.z)>=r)this.#drop(entry);
    }
    for(let u=floor((eye.x-r)/size);u<=floor((eye.x+r)/size);u++)
    for(let v=floor((eye.z-r)/size);v<=floor((eye.z+r)/size);v++){
      const q=this.index.get(u*2000+v);
      if(q)this.names.push(q);
    }
    this.names.sort((a,b)=>a.data.order17-b.data.order17);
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
    else this.drain(jumped ? 18 : 10,null,start);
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
    this.stats.peakPending=max(this.stats.peakPending,this.jobs.length);
    for (const job of pending.values()) if (job.group) {
      job.batch.release17();
      dispose(job.group);
      this.stats.cancelled++;
    }
  }

  // One frame deadline includes cell discovery. Geometry stays off scene
  // until a complete replacement exists; an abandoned batch can be recycled.
  #advance(job,until) {
    const {c,lod}=job;
    if(!job.group){
      job.group=new T.Group();
      job.i=0;
      job.batch=new Batch(true);
      job.base=cellBase17(job.batch,c,lod);
    }
    if(job.base){
      if(job.saved!==undefined)seed=job.saved;
      while(!job.base.next().done){
        if(performance.now()>=until){job.saved=seed;return}
      }
      job.base=null;
      if(performance.now()>=until)return;
    }
    while(job.i<c.b.length){
      const b=c.b[job.i++];
      seed=(b[0]*5017+b[1]*14969)|0;
      building(job.batch,...b,lod);
      if(job.batch.p.length>100000&&job.i<c.b.length){
        job.group.add(job.batch.finish(lod===0));
        job.batch=new Batch(true);
      }
      if(performance.now()>=until)return;
    }
    job.group.add(job.batch.finish(lod===0));
    return job.group;
  }

  drain(n,ring=null,start=performance.now()){
    if(!this.jobs.length)return;
    const sync=ring!==null,fast=S.drive&&S.run&&S.rate>=4;
    const until=start+(fast?2.6:S.drive&&S.run||abs(S.v)>.2?1.6:3.45);
    // Kawasaki native032r/performance.py: cap new far tile uploads at
    // two during travel. Never delay near replacements or forced refresh.
    // Limit GPU admissions independently from time-sliced CPU generation.
    // The current/nearest tile and synchronous photographic captures bypass it.
    let farBudget=2,uploads=0;
    this.stats.slices++;
    while(n--&&this.jobs.length){
      const job=this.jobs[0],{k,c,lod}=job;
      if(sync&&job.dist>ring)break;
      if(!sync&&lod===2&&!this.tiles.has(k)&&farBudget--<=0)break;
      const id=k*3+lod,cached=recent16.get(id);
      const immediate=sync||(!this.tiles.has(k)&&job.dist<160);
      if(!immediate&&!cached&&uploads>=(fast?3:2)){
        this.stats.uploadYields=(this.stats.uploadYields||0)+1;break
      }
      if(!immediate&&performance.now()>=until)break;
      let mesh;
      if(cached){
        recent16.delete(id);cache16.bytes-=cached.bytes;
        cache16.hits++;mesh=cached.mesh;
      }else if(job.group||!immediate){
        mesh=this.#advance(job,immediate?Infinity:until);
        if(!mesh){this.stats.yields++;return}
      }else mesh=this.map.build(c,lod);
      if(!cached)uploads++;
      this.jobs.shift();
      if(this.tiles.has(k))this.map.park(k,this.tiles.get(k));
      this.tiles.set(k,{mesh,lod,name:k});this.world.add(mesh);dirty=true;
      this.stats.commits++;
      if(!lod){fullRender=true;parkingDirty13=true}
      if(!sync&&performance.now()>=until)break;
    }
  }
}
