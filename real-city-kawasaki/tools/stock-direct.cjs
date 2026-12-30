// Run the local Nambu/REAL CITY binding in a network-disabled browser.
// Pass the built local Nambu script(s), in load order, on the command line.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'work/rail03');
const bundle=process.argv.length>2?process.argv.slice(2):[path.join(root,'work/direct/bundle.js')];
assert.ok(bundle.length,'Usage: node tools/stock-direct.cjs [local bundle.js ...]');
const scripts=[path.join(root,'vendor/three.min.js'),...bundle,
 path.join(root,'engine/stock-direct.js'),path.join(root,'engine/rail03.js')];
for(const file of scripts)assert.ok(fs.existsSync(file),file);
fs.mkdirSync(dir,{recursive:true});
const href=p=>pathToFileURL(path.resolve(p)).href;
const file=path.join(dir,'direct-stock.html');
fs.writeFileSync(file,'<!doctype html><meta charset=utf-8><style>body{margin:0}</style>'+
 scripts.map(p=>'<script src="'+href(p)+'"></script>').join('')+'<body></body>');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1100,height:680}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1600))});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,200))});
  await page.goto(href(file));
  assert.deepEqual(errors,[]);
  await page.evaluate(async()=>{
   const T=THREE;
   await StockDirect03.prepare(T,NambuRail);
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(1100,680);
   document.body.appendChild(renderer.domElement);
   const cam=new T.PerspectiveCamera(48,1100/680,.1,1800),scene=new T.Scene();
   const sun=new T.DirectionalLight(0xffecd4,2.5);
   sun.position.set(-2,3,-4);
   scene.add(sun,new T.HemisphereLight(0xd4e8ff,0xecd3b8,1.75));
   scene.background=new T.Color(0xb3c8d3);
   const group=new T.Group();
   scene.add(group);
   const trains=[6,10].map((n,i)=>({
    cars:Array.from({length:n},()=>({m:new T.Object3D()})),trucks:{visible:true},wheels:{visible:true},
    carCount:n,d:230,doors:{side:i?-1:1,open:0},station:i?'小田急登戸':'JR登戸',wait:10,next:2,
    stops:[{name:i?'向ヶ丘遊園':'宿河原',d:100},{name:i?'小田急登戸':'JR登戸',d:230}],
    spec:{speed:i?19:16},path:{distance:480,at(d){return {x:i?6:0,y:d,h:0}}}
   }));
   const rail={trains,group,status:()=>({seconds:36})};
   const detail=Rail03.attach(T,rail,undefined,renderer);
   const sets=group.getObjectByName('Rail03').children;
   const stock=sets.map(s=>{
    const cars=[];
    s.traverse(c=>{if(/^Car\d$/.test(c.name))cars.push(c)});
    return cars;
   });
   const start=stock.map(set=>set.map(o=>o.children.length));
   // Inspect the real uniforms bound by tuneTrain's wear and cabinLight shaders.
   const uniforms=[];
   for(const set of sets){
    let steel;
    set.traverse(m=>{if(m.isMesh&&m.material.name==='stainless')steel=m});
    if(!steel?.geometry.attributes.spot||!steel.material.envMap)throw Error('missing stock material');
    const shader={uniforms:{},vertexShader:'',fragmentShader:''};
    steel.material.onBeforeCompile(shader);
    uniforms.push(shader.uniforms);
   }
   window.stockLoaded=()=>uniforms.every(u=>u.train_.value.image?.height===2688&&
    u.cabin_.value.image.data.some(x=>x!==150));
   window.check=({open,i,enabled=true,full=true,night=false})=>{
    for(const t of trains)t.doors.open=open;
    cam.position.set(i?12:-6,2,-236);
    cam.lookAt(i?6:0,1.9,-225);
    detail.update(cam,{enabled,full,night,clock:'12:01'});
    renderer.render(scene,cam);
    const info=detail.stats().map((s,k)=>{
     const set=stock[k],t=trains[k];
     const moving=set.filter((c,j)=>{
      const leaves=c.children.slice(start[k][j]).filter(m=>m.visible);
      return leaves.length>0&&leaves.every(leaf=>{
       const p=new T.Vector3().fromBufferAttribute(leaf.geometry.attributes.position,0);
       const x=leaf.localToWorld(p).x-(k?6:0);
       return k?x>1.2:x< -1.2;
      });
     });
     const lead=set.at(-1),tail=set.at(0);
     return {...s,moving:moving.length,leadZ:lead.position.z,tailZ:tail.position.z,
      legacy:t.cars.some(c=>c.m.visible)||t.trucks.visible||t.wheels.visible,
      visible:sets[k].visible,headlight:lead.children.some(o=>o.material?.name==='headlight'),
      taillight:tail.children.some(o=>o.material?.name==='taillight_on')};
    });
    return {info,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
   };
   window.endStock=()=>{detail.dispose();renderer.dispose();return !group.getObjectByName('Rail03')};
  });
  await page.waitForFunction(()=>window.stockLoaded(),null,{timeout:15000}).catch(e=>{
   if(errors.length)throw Error(errors.join('\n'));
   throw e;
  });
  const frames=[];
  for(const [label,args] of [
    ['jr',{open:0,i:0}],['jr-half',{open:.5,i:0}],['od',{open:1,i:1}],
    ['od-closed',{open:0,i:1,full:false,night:true}],['hidden',{open:0,i:0,enabled:false}]
   ]){
   const frame=await page.evaluate(o=>window.check(o),args);
   assert.deepEqual(errors,[]);
   const visible=args.enabled!==false;
   for(const [i,set] of frame.info.entries()){
    const n=i?10:6;
    assert.equal(set.consist,n);
    assert.equal(set.count,visible?n:0);
    assert.equal(set.visible,visible);
    assert.equal(set.cabinScreens,i?0:2);
    assert.equal(set.moving,args.open===.5?n:0);
    assert.equal(set.leadZ,-220);assert.equal(set.tailZ,-240+n*20);
    assert.ok(set.headlight&&set.taillight&&!set.legacy);
   }
   if(visible){
    assert.ok(frame.triangles>10000);
    await page.screenshot({path:path.join(dir,'direct-'+label+'.jpg'),quality:90});
   }
   frames.push({label,...frame});
  }
  assert.equal(await page.evaluate(()=>window.endStock()),true);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dir,'direct-stock.json'),JSON.stringify({edge:browser.version(),frames},null,2)+'\n');
  console.log('Edge',browser.version(),'offline. JR 6 cars, Odakyu 10 cars, both sides, textures, lights, culling and disposal OK.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
