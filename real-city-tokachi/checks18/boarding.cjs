// The offline help requires an explicit choice at the end of the path.
// Start at the lounge bookmark. Walk with W and mouse turns, scan with E.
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
  const position=()=>p.evaluate(()=>[...Air18.uv(),S.h,S.yaw-Math.atan2(2448,922.5),S.pitch,$('transferChoice').open]);
  const dialog=p.getByRole('dialog',{name:'川崎へ移動しますか？'});
  const stillHere=async()=>{
   assert(await p.evaluate(()=>!modal()&&$('transferScreen').hidden&&location.protocol==='file:'&&Air18.inside()&&!S.cab&&!S.drive))
  };
  async function approach(x,z,name,pitch=-.07,scan=false){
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
    if(scan){
      await p.keyboard.press('e');
      await p.waitForTimeout(800);
      await stillHere();
    }
    await p.keyboard.down('w');
    try{
      if(name==='door')await p.waitForFunction(()=>$('transferChoice').open,null,{timeout:6000});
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
    // Face the left-hand reader before scanning, then clear the flaps before turning.
    await approach(40.72,-29.5,'gate');
    await approach(40.72,-30.6,'reader',-.24);
    await approach(40.72,-34.9,'lane',-.24,true);
    assert(await p.evaluate(()=>Pier18R.armed()&&!Air18.canTransfer()));
    await approach(42,-43,'fixed');
    await approach(42,-53);
    await approach(34,-63.5,'pier',-.11);
    await approach(26,-74,'sill',-.1);
    await approach(24.75,-74,'door',-.25)
  }catch(err){console.error(marks,await position());throw err}
  assert(Math.abs(marks.at(-1).at[2]-4.435)<.05);
  assert(await dialog.isVisible());
  assert.equal(await p.evaluate(()=>document.activeElement.id),'transferStay');
  if(dir)await p.screenshot({path:path.join(dir,'confirm.jpg'),quality:95});
  const atDoor=await position();
  await p.keyboard.press('m');await p.keyboard.press('c');
  await p.keyboard.down('s');await p.waitForTimeout(450);await p.keyboard.up('s');
  assert.deepEqual(await position(),atDoor);
  await dialog.getByRole('button',{name:'キャンセル'}).click();
  await stillHere();
  // Continued pressure at the front wall must not issue a second invitation.
  await p.keyboard.down('w');await p.waitForTimeout(620);await p.keyboard.up('w');
  await stillHere();assert(await p.evaluate(()=>Air18.canTransfer()&&Pier18R.waiting()));
  for(const action of ['Escape','move']){
    await p.keyboard.down('s');
    try{await p.waitForFunction(()=>Air18.uv()[0]>25.5,null,{timeout:6000})}
    finally{await p.keyboard.up('s')}
    await p.waitForFunction(()=>Math.abs(S.v)<.01,null,{timeout:3000});
    await stillHere();
    await approach(24.75,-74,'door',-.25);
    if(action==='Escape'){
      await p.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await stillHere()
    }
  }
  await dialog.getByRole('button',{name:'移動する'}).click();
  assert(await p.evaluate(()=>$('connectHelp').open&&!$('transferChoice').open&&$('transferScreen').hidden));
  await p.locator('#connectHelp .close').click();
  await stillHere();
  assert.deepEqual(issues,[]);
  console.log(JSON.stringify({edge:b.version(),marks,issues,cancel:true,escape:true,holdSuppressed:true,offlineHelp:true}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
