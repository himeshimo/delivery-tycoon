// From real-city-tokachi/, run node signals19/verify.cjs [build.html].
// Offline validation only. Save images outside the repository via SIGNAL_SHOTS.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||process.env.OUT||'REAL-CITY-TOKACHI-0.1.9.html');
const samples=[
 ['西2南9',[181.6,1.72,-174.3,186,5.2,-159],180.6,-152,'plaza',-1],
 ['西2南11',[207,1.7,81,211,4.5,101],206,105.1,'blue',-1],
 ['西2南14',[164,1.71,329,152,5.55,324],148.6,317,'garden',1],
 ['高架北側',[75,1.87,93,78.4,4.2,111],77,117.3,'north',0]
];
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1440,height:810},offline:true});
  const errors=[];
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(file).href,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:90000});
  const results=[];
  for(const [name,point,x,z,style,type] of samples){
   const result=await p.evaluate(({point,x,z})=>{
    hideUI(true,false);
    Object.assign(S,{cab:false,air:false,area:0,drive:false,run:false});
    pose(...point);fullRender=true;refresh(true);engine17.snap();draw();
    const shade={};
    world.traverseVisible(o=>{
     if(!o.name?.startsWith('signal19.'))return;
     const a=o.geometry.attributes.shade;
     shade[o.name]={count:a.count,baked:a.array.some(c=>c<254)};
    });
    const heads=[];
    world.traverseVisible(o=>{for(const h of o.userData.heads17||[])if(h.a===x&&h.b===z)heads.push(h)});
    const plates=[...signs.keys()].filter(k=>k.startsWith('@junction19|')).map(k=>k.split('|')[1].replaceAll(' ','')).sort();
    return {shade,count:heads.length,looks:[...new Set(heads.map(h=>h.style))],type:[...new Set(heads.map(h=>h.type))],
      assigned:heads.every(h=>Number.isInteger(h.signal)&&h.signal>=0),
      plates,gl:renderer.getContext().getError(),noSubstitution:!traffic14.site(3656,220)&&!traffic14.site(206.3,105.1)};
   },{point,x,z});
   assert(result.count>=1&&result.assigned&&result.noSubstitution&&!result.gl,name);
   assert.deepEqual(result.looks,[style]);assert.deepEqual(result.type,[type]);
   if(name.startsWith('西'))assert(result.plates.includes(name),name);
   assert(result.plates.every(s=>samples.slice(0,3).some(([id])=>id===s)));
   const shade=result.shade['signal19.'+style];
   assert(shade.count>0&&shade.baked===(type>=0));
   results.push({name,heads:result.count,style,type,shade});
   if(process.env.SIGNAL_SHOTS){
    fs.mkdirSync(process.env.SIGNAL_SHOTS,{recursive:true});
    await p.screenshot({path:path.join(process.env.SIGNAL_SHOTS,name+'.jpg'),quality:94});
   }
  }
  // Use the real render-side signal bank and advance the guided drive's
  // hidden traffic clock in 1/8 s steps. Do not edit the source or clock.
  const cycle=await p.evaluate(()=>{
   const heads=[];
   world.traverseVisible(o=>{for(const h of o.userData.heads17||[])if(h.a===77&&h.b===117.3)heads.push(h)});
   const a=heads.find(h=>h.axis===0),b=heads.find(h=>h.axis===1);
   if(!a||!b||a.signal!==b.signal)throw Error('signal group mismatch');
   const cars=new Set(),people=new Set();
   const begin=Mobility17.stats().clock;
   Object.assign(S,{drive:true,run:true,air:false});
   for(let n=0;n<448;n++){
    Mobility17.tick(.125);Mobility17.populate();
    const [u,w]=a.colors,[v,t]=b.colors;
    if((u!==2&&v!==2)||(w===0&&v!==0)||(t===0&&u!==0))throw Error('conflicting indication');
    cars.add(u);people.add(w);
   }
   const end=Mobility17.stats().clock;
   S.run=false;Mobility17.tick(.125);Mobility17.populate();
   return {samples:448,seconds:end-begin,paused:end===Mobility17.stats().clock,car:[...cars].sort(),pedestrian:[...people].sort()};
  });
  assert.deepEqual(cycle.car,[0,1,2]);assert.deepEqual(cycle.pedestrian,[0,1,2,3]);
  assert(cycle.paused&&Math.abs(cycle.seconds-56)<1e-6);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:b.version(),results,cycle,errors},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
