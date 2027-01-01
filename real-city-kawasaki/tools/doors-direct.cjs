// Measure the sliding GLB meshes against the actual local Gates instance rows.
// Instrument only a scratch copy of the linked offline build, never the release.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/rail03');
const input=process.argv[2]||path.join(root,'work/dist/REAL-CITY-0.3-Rail-Play.html');
fs.mkdirSync(dir,{recursive:true});
let html=fs.readFileSync(input,'utf8');
function inject(before,after){
 const i=html.indexOf(before);
 assert.ok(i!==-1&&i===html.lastIndexOf(before),'Check instrumentation point: '+before);
 html=html.slice(0,i)+after+html.slice(i+before.length);
}
inject('var centers = (middle, cars','var centers = window.testCenters = (middle, cars');
inject('const boards=new Set(),views=new Map();',
 '(window.testSites??=[]).push({id,cityName,train,site,stop,gates,route,lines,update});const boards=new Set(),views=new Map();');
inject('window.CityDemo={','window.testRail={rail,railDetail};window.CityDemo={');
const copy=path.join(dir,'doors-offline.html');
fs.writeFileSync(copy,html);html=null;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1120,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,460))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,180))});
  await page.goto(pathToFileURL(copy).href,{timeout:60000});
  await page.waitForFunction(()=>window.testRail||document.body.innerText.includes('表示を開始できません'),null,{timeout:30000});
  assert.deepEqual(errors.slice(0,4),[]);
  const data=await page.evaluate(()=>{
   const T=THREE,{rail,railDetail}=testRail;
   const stock=rail.group.getObjectByName('Rail03').children;
   const V=T.Vector3, round=x=>+x.toFixed(6);
   const results=[];
   for(const {cityName,site,train,stop,route,lines,update,gates} of testSites){
    const k=rail.trains.indexOf(train),index=train.stops.indexOf(stop);
    const set=gates.sets.find(s=>s.track==='down'),cars=[];
    stock[k].traverse(o=>{if(/^Car\d$/.test(o.name))cars.push(o)});
    const center=train.path.at(stop.center),cam={position:new V(center.x,center.h+2,-center.y)};
    const place=elapsed=>{
     train.journey.approach(index,-elapsed);
     railDetail.update(cam,{enabled:true,clock:'12:00'});
     update(cam,3,null);
     stock[k].updateWorldMatrix(true,true);
    };
    // Isolate the exact meshes switched on during the opening, independently
    // of the locations listed in stock.js and gates.js.
    place(-1);
    const closed=new Set(cars.flatMap(c=>c.children.filter(o=>o.visible)));
    place(2);
    if(Math.abs(train.doors.open-.5)>1e-4)throw Error(cityName+' not half open');
    const openings=[];
    for(const [car,node] of cars.entries()){
     const points=[];
     for(const leaf of node.children){
      if(!leaf.isMesh||!leaf.visible||closed.has(leaf))continue;
      const attr=leaf.geometry.attributes.position;
      for(let i=0;i<attr.count;i++)points.push(new V().fromBufferAttribute(attr,i));
     }
     points.sort((a,b)=>a.z-b.z);
     const boxes=[];
     for(let i=0;i<points.length;i++){
      if(!i||points[i].z-points[i-1].z>1.5)boxes.push(new T.Box3());
      boxes.at(-1).expandByPoint(points[i]);
     }
     if(boxes.length!==4)throw Error(cityName+' door count '+boxes.length+' on '+car);
     for(const box of boxes){
      const point=box.getCenter(new V());point.y=box.min.y;
      point.applyMatrix4(node.matrixWorld);
      const d=train.path.project(point.x,-point.z).d;
      openings.push({car:car+1,d,point,width:box.max.z-box.min.z});
     }
    }
    openings.sort((a,b)=>b.d-a.d);
    place(5);
    const motion=(d)=>{
     const a=train.path.at(d-3),b=train.path.at(d+3);
     return new V(b.x-a.x,b.h-a.h,a.y-b.y).normalize();
    };
    const heading=motion(train.d-10),lead=cars.at(-1).getWorldDirection(new V());
    const offsets=testCenters(site.down,lines.cars,lines.stock);
    const edge=site.platforms.flatMap(p=>[p.left,p.right]).find(spec=>spec[0]==='down');
    if(!edge||offsets.length!==openings.length)throw Error(cityName+' station reference mismatch');
    const doorData=openings.map(({point,d,width,car},i)=>{
     const z=offsets[i],s=site.middle+z,a=route.angle(s),c=Math.cos(a),sn=Math.sin(a);
     const chain=stop.center+site.down-z,p=train.path.at(chain);
     const f=set?.leaves[2*i]??{x:p.x,z:-p.y,y:p.h+1.1};
     const x=point.x-f.x,y=point.z-f.z;
     const along=x*sn+y*c;
     // The slide distance is measured from the actual open pair, with
     // projected left and right tips taken from its instance matrices.
     let half=null;
     if(set){
      const mesh=set.meshes[0],matrix=new T.Matrix4(),pos=new V();
      const ends=[0,1].map(j=>{
       mesh.getMatrixAt(2*i+j,matrix);pos.setFromMatrixPosition(matrix);
       return (pos.x-f.x)*sn+(pos.z-f.z)*c;
      });
      half=(ends[1]-ends[0])/2;
     }
     const side=(point.x-p.x)*c+(point.z+p.y)*-sn;
     const edgeSide=lines.edge(edge,s)-lines.downAt(s);
     const gateSide=set?(f.x-p.x)*c+(f.z+p.y)*-sn:null;
     return {car,chainage:round(d),axis:round(chain),bodySide:round(side),
      edgeSide:round(edgeSide),edgeGap:round(Math.abs(edgeSide)-Math.abs(side)),
      gateSide:set?round(gateSide):null,width:round(width),along:round(along),
      vertical:round(point.y-f.y),gap:set?round(Math.abs(gateSide)-Math.abs(side)):null,
      spare:set?round(half-Math.abs(along)-width/2):null};
    });
    const max=field=>Math.max(...doorData.map(row=>Math.abs(row[field])));
    const min=field=>Math.min(...doorData.map(row=>row[field]));
    const summary={name:cityName,carCount:cars.length,doors:openings.length,
     type:site.doors??null,pairs:(set?.leaves.length??0)/2,open:set?.open??null,side:train.doors.side,
     facing:round(lead.dot(heading)),heading:round((Math.atan2(heading.x,-heading.z)*180/Math.PI+360)%360),
     sameSide:doorData.every(row=>Math.sign(row.bodySide)===-train.doors.side&&
       Math.sign(row.edgeSide)===Math.sign(row.bodySide)&&
       (!set||Math.sign(row.gateSide)===Math.sign(row.bodySide))),
     offset:max('along'),sill:max('vertical'),minEdge:min('edgeGap'),
     maxEdge:max('edgeGap'),minMargin:set?min('spare'):null};
    place(33);
    summary.closed=train.doors.open===0&&(!set||set.open===0);
    results.push({summary,doorData});
   }
   return results;
  });
  const summary=data.map(row=>row.summary);
  console.table(summary);
  fs.writeFileSync(path.join(dir,'direct-doors.json'),JSON.stringify({edge:browser.version(),data},null,2)+'\n');
  assert.deepEqual(errors.slice(0,4),[]);
  assert.equal(data.length,4);
  for(const row of summary){
   assert.ok(row.sameSide&&row.facing>.99&&row.closed&&row.minEdge>0,row.name);
   assert.equal(row.side,row.carCount===6?1:-1);
   assert.equal(row.doors,4*row.carCount);
   if(row.type){
    assert.equal(row.pairs,row.doors);assert.equal(row.open,1);
    assert.ok(row.minMargin>0,row.name);
   }else assert.equal(row.name,'向ヶ丘遊園');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
