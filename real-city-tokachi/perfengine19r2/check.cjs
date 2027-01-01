'use strict';
// Offline checks. Includes the opt-test.mjs independent triangle test from
// Kawasaki 0.3.3-R, adapted to Three r160 and Tokachi source road segments.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8');
const report={};
function runtime(){
 // Use only the locally assembled release. A source checkout can run the
 // geometry and instance checks alone before building the HTML.
 const file=path.resolve(__dirname,'../REAL-CITY-TOKACHI-0.1.9-R2.html');
 if(!fs.existsSync(file))return require('../src/vendor/three.min.js');
 const html=fs.readFileSync(file,'utf8'),start=html.indexOf('The MIT License');
 const lib=html.slice(html.lastIndexOf('<script>',start)+8,html.indexOf('</script>',start));
 assert(lib.includes('rcScope.stats.hidden++')&&lib.includes('this.rcRanges('));
 const mod={exports:{}};
 new Function('module','exports',lib)(mod,mod.exports);
 report.assembled=true;
 return mod.exports
}
const T=runtime();
const source=src('engine17/visibility'),api=new Function('location',source+';return Kawasaki17R')({search:''});
assert.equal(T.REVISION,'160');
if(process.argv[2]){
 const original=fs.readFileSync(path.resolve(process.argv[2],'native033r/opt.mjs'),'utf8').replaceAll('\r','');
 assert(source.replaceAll('\r','').includes(original.split('export function install(')[0].replaceAll('export function ','function ')));
 report.original=true
}
function renderer(multi){
 const r={extensions:{has:name=>name==='WEBGL_multi_draw'&&multi}};
 api.visibility(T,r);return r
}
{
 const cam=new T.PerspectiveCamera(66,1,.1,300),r=renderer(false);
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),24);
 for(let i=0;i<24;i++){
  mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,i<12?-40:40));
  mesh.setColorAt(i,new T.Color(i*5000))
 }
 const records=new Map([[mesh.instanceMatrix,{version:0}],[mesh.instanceColor,{version:0}]]);
 let sent=0;
 function send(a){sent++;Object.assign(records.get(a),{version:a.version,first:a.array.slice(0,a.itemSize)})}
 const select=()=>r.rcInstances(cam,mesh,mesh.geometry,2000,send,records);
 assert.equal(select(),12);assert.equal(sent,2);
 assert.equal(select(),12);assert.equal(sent,2);
 assert.equal(records.get(mesh.instanceMatrix).first[14],-40);
 mesh.count=8;assert.equal(select(),8);assert.equal(sent,2);
 mesh.count=24;cam.rotateY(Math.PI);cam.updateMatrixWorld();
 assert.equal(select(),12);assert.equal(sent,4);
 assert.equal(records.get(mesh.instanceMatrix).first[14],40);
 assert.equal(mesh.instanceMatrix.array[14],-40);
 mesh.instanceMatrix.needsUpdate=true;
 assert.equal(select(),12);assert.equal(sent,5);
 records.set(mesh.instanceColor,{version:mesh.instanceColor.version});
 assert.equal(select(),12);assert.equal(sent,6);
 assert.equal(r.rcOpt.skipped,6);
 report.instanced={sent,reused:r.rcOpt.skipped};
 const off={};
 new Function('location',source+';return Kawasaki17R')({search:'?noRanges&noReuse'}).visibility(T,off);
 assert(!off.rcRanges&&!off.rcReuse)
}

if(report.assembled){
 const world=new T.Group(),scene=new T.Scene(),rcScope={world,stats:{hidden:0}};
 scene.add(world);
 const hidden=new T.Group(),page=new T.Mesh(),other=new T.Mesh(),outside=new T.Mesh();
 world.add(hidden,other);hidden.add(page);scene.add(outside);
 page.position.x=5;other.position.x=1;outside.position.x=7;
 hidden.visible=false;outside.visible=false;
 scene.updateMatrixWorld(undefined,rcScope);
 assert.equal(rcScope.stats.hidden,1);
 assert.equal(page.matrixWorld.elements[12],0);
 assert.equal(outside.matrixWorld.elements[12],7);
 scene.updateMatrixWorld(true);
 assert.equal(page.matrixWorld.elements[12],5);
 page.position.x=8;hidden.visible=true;world.position.x=-3;
 scene.updateMatrixWorld(undefined,rcScope);
 assert.equal(page.matrixWorld.elements[12],5);
 assert.equal(other.matrixWorld.elements[12],-2);
 report.hidden=rcScope.stats.hidden
}
const common=src('geometry').split('function materials()')[0];
const world=src('world');
const grid=new Function('THREE','Geography17',common+
 world.split('const roofs=')[0]+world.slice(world.indexOf('function overRoad('),world.indexOf('function landscape('))+
 ';return {cells,TILE,add,split,unpack,overRoad,roadBins19}')(T,require('../geo17/tokachi.json'));
const {cells,TILE,add,split,unpack,overRoad,roadBins19}=grid;
const OSM=require('../src/osm.json'),GSI=require('../src/gsi.json');
for(const r of OSM.roads)split(unpack(r[7]),(a,b)=>add((a[0]+b[0])/2,(a[1]+b[1])/2,'r',[a,b,r]));
for(const f of GSI.paths)split(unpack(f),(a,b)=>add(...a,'r',[a,b,[0,0,1.8]]));
const probes=[];
for(const cell of cells.values()){
 for(let i=0;i<cell.r.length;i+=3){
  const [a,b,r]=cell.r[i],margin=[-.25,0,.3,2,8,11][(i/3)%6];
  probes.push([(a[0]+b[0])*.5+r[2]*.5,(a[1]+b[1])*.5,margin,(i/3)%4])
 }
 for(let i=-3;i<=3;i++)probes.push([cell.x+i*TILE/6,cell.z-i*TILE/6,2.35,i&1])
}
// Compare against the complete nine-cell search regardless of lane count,
// tile boundaries, or whether a segment is indexed at its midpoint or start.
let checks=0,hits=0,fullCandidates=0,localCandidates=0;
function brute(x,z,margin,rank){
 const u=Math.floor(x/TILE),v=Math.floor(z/TILE);
 let hit=false;
 for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
  const cell=cells.get(i*2000+j);if(!cell)continue;
  fullCandidates+=cell.r.length;
  if(margin>8)localCandidates+=cell.r.length;
  if(hit)continue;
  for(const [a,b,r] of cell.r){
   if(r[1]<rank)continue;
   const dx=b[0]-a[0],dz=b[1]-a[1];
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
   if((x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<(margin+r[2]/2)**2){hit=true;break}
  }
 }
 return hit
}
for(const [x,z,margin,rank] of probes){
 const hit=overRoad(x,z,margin,rank);
 assert.equal(hit,brute(x,z,margin,rank));
 assert(roadBins19.size<=192);
 if(margin<=8){
  const i=Math.floor(x/TILE),j=Math.floor(z/TILE);
  const slot=(x,i)=>Math.max(0,Math.min(5,Math.floor((x-i*TILE)*(6/TILE))));
  localCandidates+=roadBins19.get(i*2000+j)[slot(x,i)+6*slot(z,j)]?.length||0
 }
 if(hit)hits++;
 checks++
}
assert(localCandidates<fullCandidates);
assert(!overRoad(0,85000));add(0,85000,'r',[[-4,85000],[4,85000],[0,2,5]]);
assert(overRoad(0,85000));
report.roads={checks,hits,fullCandidates,localCandidates};

// Topology and material type from the release Batch. Use a constant datum
// here to isolate clip selection from surface and DEM generation.
const Batch=new Function('THREE',common+
 'const ground=()=>0,mat=new THREE.MeshStandardMaterial();\n'+
 src('geometry').slice(src('geometry').indexOf('const coal='))+';return Batch')(T);
const layers=[];
for(const cell of cells.values()){
 if(Math.abs(cell.x)>590||Math.abs(cell.z)>590)continue;
 const b=new Batch(true,true);
 for(const [a,c,r] of cell.r)b.line(...a,...c,r[2],.07,0x777b80);
 const mesh=b.finish().children[0];
 if(mesh&&mesh.geometry.index.count>=1536)layers.push(mesh)
}
assert(layers.length);
const cam=new T.PerspectiveCamera(67,16/9,.12,950),sun=new T.OrthographicCamera(-142,142,142,-142,.1,1000);
cam.position.set(199,1.7,188);
sun.position.copy(cam.position).add(new T.Vector3(310,420,210));
sun.lookAt(cam.position);sun.updateMatrixWorld();
const v=new T.Vector3(),fr=new T.Frustum(),proj=new T.Matrix4();
for(const multi of [false,true]){
 const r=renderer(multi),choose=r.rcRanges,stats=r.rcOpt;
 let omitted=0,batches=0;
 for(let pass=0;pass<9;pass++){
  const camera=pass===8?sun:cam;
  cam.rotation.set(.1,.851+pass*Math.PI*.25,0,'YXZ');
  cam.updateMatrixWorld();
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  fr.setFromProjectionMatrix(proj);
  for(const o of layers){
   if(!fr.intersectsObject(o))continue;
   const g=o.geometry,a=g.index.array,p=g.attributes.position;
   choose.reset();
   const seg=choose(camera,o,g,o.material,null);
   if(!seg)continue;
   if(seg.length>1){assert(multi);batches++}
   let prev=0;
   for(let j=0;j<=seg.length;j++){
    const end=j<seg.length?seg.starts[j]/seg.unit:a.length;
    assert(end>=prev&&end<=a.length&&end%3===0);
    for(let k=prev;k<end;k+=3){
     let beyond=false;
     for(const plane of fr.planes){
      if(plane.distanceToPoint(v.fromBufferAttribute(p,a[k]))<0&&
         plane.distanceToPoint(v.fromBufferAttribute(p,a[k+1]))<0&&
         plane.distanceToPoint(v.fromBufferAttribute(p,a[k+2]))<0){beyond=true;break}
     }
     assert(beyond);
     omitted++
    }
    if(j<seg.length)prev=end+seg.counts[j]
   }
  }
 }
 assert.equal(omitted,stats.trimmed);
 assert(omitted>0&&stats.omitted>0);
 const {tested,trimmed}=stats;
 report[multi?'multi':'single']={layers:layers.length,tested,trimmed,batches,omitted:stats.omitted};
 const o=layers[0],g=o.geometry;
 choose.reset();choose(cam,o,g,o.material,null);
 const initial=stats.built;
 g.attributes.position.needsUpdate=true;
 choose(cam,o,g,o.material,null);assert.equal(stats.built,initial+1);
 g.index.needsUpdate=true;
 choose(cam,o,g,o.material,null);assert.equal(stats.built,initial+2);
 g.setAttribute('move',g.attributes.position);
 assert.equal(choose(cam,o,g,o.material,null),null);
 g.deleteAttribute('move');
 assert.equal(choose(cam,o,g,new T.ShaderMaterial(),null),null);
}
// Force two disjoint visible runs with exact byte offsets under 8/16/32-bit
// address units. The real road strips can be too short to hit this branch.
let cases=0;
for(const multi of [false,true])for(const unit of [1,2,4]){
 const count=4*768,g=new T.BufferGeometry(),a=new Float32Array(3*count);
 const xyz=[0,0,-20,0,1,-20,1,0,-20];
 for(let i=0;i<count;i+=3){
  a.set(xyz,i*3);
  if(i>=768&&i<2304)for(let j=0;j<3;j++)a[(i+j)*3+2]=20
 }
 g.setAttribute('position',new T.BufferAttribute(a,3));
 if(unit>1){
  const Index=unit===2?Uint16Array:Uint32Array;
  g.setIndex(new T.BufferAttribute(Index.from({length:count},(_,i)=>i),1))
 }
 g.setDrawRange(3,count-6);
 const camera=new T.PerspectiveCamera(65,1,.1,100),o=new T.Mesh(g,new T.MeshStandardMaterial());
 const r=renderer(multi),check=()=>r.rcRanges(camera,o,g,o.material,null);
 const range=check();
 if(multi){
  assert.equal(range.length,2);assert.equal(range.unit,unit);
  assert.deepEqual(Array.from(range.starts.slice(0,2)),[3*unit,2304*unit]);
  assert.deepEqual(Array.from(range.counts.slice(0,2)),[765,765]);
 }else assert.equal(range,null);
 camera.rotateY(Math.PI);camera.updateMatrixWorld();
 const opposite=check();
 assert.equal(opposite.length,1);
 assert.equal(opposite.starts[0],768*unit);assert.equal(opposite.counts[0],1536);
 assert.deepEqual(g.drawRange,{start:3,count:count-6});cases++
}
report.disjoint=cases;
console.log(JSON.stringify(report));
