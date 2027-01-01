'use strict';
// node tools/refinement-controls.cjs [path-to-evidence.json] from a source checkout.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const here=path.resolve(__dirname,'..');
function inspectGlb(file){
  const raw=fs.readFileSync(path.join(here,'assets/transit',file));
  assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(4),2);assert.equal(raw.readUInt32LE(8),raw.length);
  const j=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
  const nodes=j.nodes.map(n=>n.name||''),materials=j.materials.map(m=>m.name),animations=j.animations.map(a=>a.name);
  const bus=file.startsWith('bus'),air=file.startsWith('air'),old=file.startsWith('rail-old');
  const has=(...names)=>names.forEach(name=>assert(nodes.includes(name),file+' '+name));
  const count=re=>nodes.filter(n=>re.test(n)).length;
  const seats=count(bus?/^Seat_\d+$/:/^Seat_[ABCD]\d+$/);
  const boarding=count(/^(Boarding_|Alighting_)/);
  let pivots;
  if(bus){
    has('Boarding_Middle','Alighting_Front','Camera_driver','Camera_passenger','Door_Middle_Slide','Door_Front_Fore','Door_Front_Aft');
    pivots=count(/^Wheel_[FR][LR]$/);assert.equal(pivots,4);assert.equal(seats,30);assert.equal(boarding,2);
  }else if(air){
    has('Boarding_L1','Boarding_L2','BaggageHold_Fwd','Camera_Deck','NoseHinge','MainLHinge','MainRHinge');
    pivots=count(/^(Main[LR]|Nose)Wheel[LR]$/);assert.equal(pivots,6);assert.equal(seats,0);assert.equal(boarding,2);
  }else{
    has('CouplerFront','CouplerRear','Camera_driver','Camera_passenger','Bogie_Front','Bogie_Rear');
    for(const side of ['Left','Right'])for(const n of [1,2])has('Door_'+side+'_'+n,'Boarding_'+side+'_'+n);
    assert.equal(count(/^(Door_(Left|Right)_[12]|SaloonDoor_(Front|Rear))$/),6);
    pivots=count(/^Wheelset_[FR][12]$/);assert.equal(pivots,4);assert.equal(seats,52);assert.equal(boarding,4);
    assert.equal(materials.includes('Historical_orange_door'),old);assert.equal(materials.includes('Historical_green_panel'),old);
    assert.equal(count(/^Door_(Left|Right)_[12]_Historical_orange_door$/),old?4:0);
    assert.equal(count(/_Historical_green_panel$/),old?1:0);
    assert(materials.includes(old?'Super_Tokachi_Obihiro':'Tokachi_Obihiro'));
  }
  assert.deepEqual(animations,[air?'Gear retract':'Open passenger doors','Rolling']);
  for(const a of j.animations)assert(a.channels.length>0);
  const eraMaterial=j.materials.find(m=>m.name==='Cab_enamel');
  return {file,bytes:raw.length,nodes:nodes.length,seats,boardingOrAlightingAnchors:boarding,
    wheelOrWheelsetPivots:pivots,animations,channels:j.animations.map(a=>a.channels.length),
    ...(eraMaterial?{cabColorLinear:eraMaterial.pbrMetallicRoughness.baseColorFactor,
      orangeDoorMeshes:count(/^Door_(Left|Right)_[12]_Historical_orange_door$/),
      greenPanelMeshes:count(/_Historical_green_panel$/),sign:old?'Super_Tokachi_Obihiro':'Tokachi_Obihiro'}:{})};
}
async function main(){
  const glb=[];
  for(const vehicle of ['bus','rail','rail-old','air'])for(const lod of ['high','lite'])glb.push(inspectGlb(vehicle+'-'+lod+'.glb'));
  for(const lod of ['high','lite']){
    const find=k=>glb.find(s=>s.file===k+'-'+lod+'.glb').cabColorLinear;
    assert(Math.abs(find('rail')[0]-find('rail-old')[0])>.6);
  }
  const staged=execFileSync('git',['diff','--cached','--name-only','-z'],{cwd:here,encoding:'utf8'}).split('\0').filter(Boolean);
  const media=staged.filter(n=>/\.(png|jpe?g|webp|avif|mp4|mov|webm|pdf|zip)$/i.test(n));
  assert.deepEqual(media,[]);
  const browser=await chromium.launch({headless:true,channel:'msedge'});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1200,height:800}});
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(new URL(r.url()).hostname)});
    await page.goto(pathToFileURL(path.join(here,'Library.html')).href);
    await page.waitForFunction(()=>!!window.TransitStudio);
    const browserChecks=await page.evaluate(async()=>{
      const s=TransitStudio,$=id=>document.getElementById(id);
      const click=id=>$(id).click(),frames=()=>new Promise(requestAnimationFrame);
      const select=(id,i)=>{$(id).selectedIndex=i;$(id).dispatchEvent(new Event('change'))};
      const railUnits=()=>s.world.children.filter(n=>n.name==='KiHa261_1200');
      function snap(){
        const seat=new THREE.Vector3().fromArray(s.active.meta.cameras.passenger);
        s.active.root.localToWorld(seat);
        return {...s.state,cameraDistanceFromSeatM:s.camera.position.distanceTo(seat),
          units:railUnits().map(root=>{
            const left=root.getObjectByName('Door_Left_1'),right=root.getObjectByName('Door_Right_1');
            let orange=0;root.traverseVisible(n=>{if(n.isMesh&&n.material.name==='Historical_orange_door')orange++});
            return {orange,x:root.position.x,z:root.position.z,selectedDoorZ:[left.position.z,right.position.z]};
          })};
      }
      const check=(label,lod)=>{const before=snap();select('detail',lod);return {label,before,after:snap()}};
      const rows=[];
      document.querySelector('[data-mode=rail]').click();click('pair');select('paint',1);click('dest');click('light');
      document.querySelector('[data-view=passenger]').click();click('door');
      while(s.state.doors<.99)await frames();
      rows.push(check('rail-stopped-open-high-to-lite',1));
      click('door');click('play');click('seek');click('seek');await frames();
      rows.push(check('rail-moving-night-lite-to-high',0));
      document.querySelector('[data-mode=bus]').click();select('paint',1);
      while($('board').disabled)await frames();click('board');
      await new Promise(r=>setTimeout(r,1400));await frames();
      rows.push(check('bus-boarding-high-to-lite',1));
      await new Promise(r=>setTimeout(r,4900));await frames();
      const seated=snap();
      click('leave');await new Promise(r=>setTimeout(r,1400));await frames();
      rows.push(check('bus-alighting-lite-to-high',0));
      while(s.state.passenger!=='outside')await frames();await frames();
      return {rows,seated,afterAlighting:snap()};
    });
    for(const {label,before,after} of browserChecks.rows){
      assert.notEqual(before.low,after.low);
      for(const k of ['mode','run','phase','view','night','paint','dest','velocity','time','distance','doors'])assert.deepEqual(before[k],after[k],label+' '+k);
      assert.equal(after.paint,1);assert.equal(after.night,true);
      if(label.startsWith('rail')){
        assert.equal(after.dest,1);assert.equal(after.view,'passenger');
        assert.equal(before.units.length,2);assert.equal(after.units.length,2);
        assert.deepEqual(before.units,after.units);assert(after.units.every(u=>u.orange===4));
        if(label.includes('stopped')){assert.equal(after.velocity,0);assert(after.doors>.99)}
        else{assert(after.run&&after.velocity>1&&after.distance>0);assert.equal(after.doors,0)}
      }else{
        assert.equal(after.view,'passenger');assert(after.doors>.50);
        assert(Math.abs(before.cameraDistanceFromSeatM-after.cameraDistanceFromSeatM)<2);
      }
    }
    assert(browserChecks.rows[2].after.cameraDistanceFromSeatM>.3);
    assert(browserChecks.seated.cameraDistanceFromSeatM<.001);
    assert.equal(browserChecks.afterAlighting.view,'platform');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    const result={release:'0.4-R3',browser:browser.version(),offline:true,platform:'Windows / Edge',
      method:'Actual GLB JSON chunks parsed from both levels of detail. Browser samples are taken synchronously immediately before and after changing the ordinary LOD selector.',
      stagedTestMediaAtCheck:media,stagedPathCountAtCheck:staged.length,glb,browserChecks,errors,external};
    const out=process.argv[2]||path.join(here,'evidence/refinement-controls.json');
    fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
    console.log(glb.length+' assets and '+browserChecks.rows.length+' state transitions passed.');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
