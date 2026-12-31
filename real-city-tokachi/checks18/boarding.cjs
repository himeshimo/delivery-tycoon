// Hand off to the offline instructions at the real end of the path.
// Only the initial boarding lounge is a bookmark. All motion uses W and mouse turns.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  const dir=process.argv[3],issues=[],marks=[];
  if(dir)fs.mkdirSync(dir,{recursive:true});
  p.on('pageerror',e=>issues.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  await p.evaluate(()=>{
    jump(stops.findIndex(v=>v[0]===Air18.stops()[4][0]),false);
    hideUI(true,false);draw()
  });
  const position=()=>p.evaluate(()=>[...Air18.uv(),S.h,S.yaw-Math.atan2(2448,922.5),S.pitch,$('connectHelp').open]);
  async function approach(x,z,name,pitch=-.07){
    const [u,v,h,a,e,dialog]=await position();
    assert(!dialog);
    const angle=Math.atan2(z-v,x-u)-a;
    const dx=Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))/.004);
    const dy=Math.round((e-pitch)/.003);
    await p.mouse.move(680-dx/2,384-dy/2);
    await p.mouse.down({button:'right'});
    await p.mouse.move(680+dx/2,384+dy/2,{steps:4});
    await p.mouse.up({button:'right'});
    if(dir&&name)await p.screenshot({path:path.join(dir,name+'.jpg'),quality:95});
    await p.keyboard.down('w');
    try{
      if(name==='door')await p.waitForFunction(()=>$('connectHelp').open,null,{timeout:6000});
      else await p.waitForFunction(([x,z])=>{
        const [u,v]=Air18.uv();
        return Math.hypot(u-x,v-z)<.19
      },[x,z],{timeout:27000})
    }finally{await p.keyboard.up('w')}
    await p.waitForFunction(()=>Math.abs(S.v)<.01,null,{timeout:3000});
    const at=await position();marks.push({name,x,z,at});
    assert.equal(at[5],name==='door');assert(Math.hypot(x-at[0],z-at[1])<.31)
  }
  try{
    await approach(42,-29.5,'gate');
    await approach(42,-43,'fixed');
    await approach(42,-53);
    await approach(34,-63.5,'pier',-.11);
    await approach(26,-74,'sill',-.1);
    await approach(24.75,-74,'door',-.25)
  }catch(err){console.error(marks,await position());throw err}
  assert(Math.abs(marks.at(-1).at[2]-4.81)<.05);
  assert.deepEqual(issues,[]);
  console.log(JSON.stringify({edge:b.version(),marks,issues}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
