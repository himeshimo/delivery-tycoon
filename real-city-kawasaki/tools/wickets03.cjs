// Windows/Mac: node tools/wickets03.cjs
// Use the same Three.js as the player. Canvas and audio spies test calls,
// not raster output or the sound of a specific device.
'use strict';
const assert=require('node:assert/strict');
const THREE=require('../vendor/three.min.js');
global.window=global;
const labels=[];
const g = new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  createRadialGradient:()=>({addColorStop(){}}),
  fillText:text=>labels.push(text)
},{get:(o,k)=>o[k]??(()=>{})});
global.document={createElement:()=>({getContext:()=>g})};
require('../engine/wickets03.js');
const kit=window.Wickets03(THREE);

const tones=[];
global.AudioContext=class {
  state='suspended';
  currentTime=10;
  async resume(){this.state='running'}
  async close(){this.state='closed'}
  createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}
  createOscillator(){return {frequency:{},connect(bus){return bus},start(t){tones.push([this.frequency.value,t])},stop(){}}}
};
function audit(unit){
  const size = new THREE.Box3().setFromObject(unit.group).getSize(new THREE.Vector3()).toArray();
  for (let i=0;i<3;i++) assert.ok(Math.abs(size[i]-unit.size[i])<(i===2?.014:.001));
  unit.group.traverse(m=>{
    if (!m.isMesh) return;
    const {position,normal,color,uv}=m.geometry.attributes;
    assert.equal(position.count%3,0);
    assert.equal(position.count,normal.count);
    if(m.material.vertexColors) assert.equal(position.count,color.count);
    if(m.material.map) assert.equal(position.count,uv.count);
    for (const attr of Object.values(m.geometry.attributes))
      assert.ok(attr.array.every(Number.isFinite),m.name+' has invalid geometry');
  });
}
function walk(gate,side,valid,hz=60,volume=0){
  const events=[];
  let z=side*2,peak=0,blocked=false,slow=false,pad=null,last;
  for(let i=0;i<Math.ceil(1.45*hz);i++){
    const s=gate.update(1/hz,{x:0,z,valid,volume});
    z=s.z-side*3/hz;
    last=s;
    if(s.event) events.push(s.event);
    blocked ||= s.blocked;
    slow ||= s.slow;
    pad ||= s.tap;
    peak=Math.max(peak,s.turn);
  }
  return {events,peak,blocked,slow,pad,last};
}
async function main(){
  assert.equal(await kit.unlock(),true);
  let checks=0;
  for(const operator of ['jr','odakyu']) for(const wide of [true,false]) for(const direction of [0,1,-1]){
    const gate=kit.gate({operator,wide,direction,cards:!wide,number:3});
    audit(gate);
    assert.equal(gate.stats().leaves,2);
    const leaf=gate.group.getObjectByName('flap').geometry.attributes.position, original=leaf.array.slice();
    for(const hz of [20,60,120]) for(const side of [-1,1]) for(const valid of [true,false]){
      gate.update(.25);
      const pass=valid && (direction===0 || side===direction);
      const before=gate.stats().passed,trace=walk(gate,side,valid,hz);
      assert.deepEqual(trace.events,pass?['accepted','passed']:['denied']);
      assert.equal(trace.last.passed-before,Number(pass));
      assert.equal(trace.peak,Number(pass));
      assert.equal(trace.blocked,!pass);
      assert.ok(trace.slow);
      assert.ok(trace.pad.x*side>0 && trace.pad.z*side>0);
      if(!pass) assert.ok(trace.last.z*side>=.8);
      gate.update(.25);
      assert.equal(gate.stats().turn,0);
      assert.ok(original.every((v,i)=>Math.abs(v-leaf.array[i])<.00001));
      checks++;
    }
    const outside=gate.update(.03,{x:gate.size[0]/2+.001,z:0});
    assert.equal(outside.z,0);
    assert.equal(outside.blocked,false);
    const collision=gate.update(.03,{x:gate.size[0]/2-.08,z:.77});
    assert.ok(collision.blocked&&collision.z>.8);
    const holder=new THREE.Group();
    holder.add(gate.group);
    gate.dispose();
    assert.equal(holder.children.length,0);
  }
  assert.equal(tones.length,0);
  const g=kit.gate({direction:1});
  walk(g,-1,true,60,.5);
  assert.deepEqual(tones.map(t=>t[0]),[392,784,1176]);
  g.update(.25);
  walk(g,1,true,60,.5);
  assert.equal(tones.length,7);
  // Hold in the middle of the lane. The leaves must stay open, and
  // an aborted entry must not count as a passage.
  for(let i=40;i>=0;i--) g.update(1/60,{x:0,z:i*.05});
  assert.equal(g.stats().turn,1);
  const p=g.group.getObjectByName('flap').geometry.attributes.position;
  for(let i=0;i<p.count;i++) assert.ok(Math.abs(p.getX(i))>.395);
  const hold=g.update(5,{x:.6,z:0});
  assert.ok(hold.open&&hold.blocked&&hold.x<.45);
  for(let i=0;i<=40;i++) g.update(1/60,{x:0,z:i*.05});
  g.update(.25);
  assert.equal(g.stats().passed,1);
  assert.equal(g.stats().turn,0);
  // Reversal immediately outside a one-way gate cannot re-enter it.
  for(let i=40;i>=-17;i--) g.update(1/60,{x:0,z:i*.05});
  let z=-.85;
  for(let i=0;i<30;i++) z=g.update(1/60,{x:0,z:z+.05}).z;
  assert.ok(z<=-.8);
  assert.equal(g.stats().passed,2);
  assert.equal(g.stats().denied,2);

  // Readout animation changes only this unit's UVs, even though gate
  // textures are shared. Reversals may also be legal on a two-way model.
  const two=kit.gate({operator:'odakyu',number:12});
  const uv=unit=>unit.group.getObjectByName('wicket').geometry.attributes.uv.array;
  const before=uv(two).slice(), beside=uv(g).slice();
  for(let i=40;i>=20;i--) two.update(1/60,{x:0,z:i*.05});
  assert.notDeepEqual(uv(two),before);
  assert.deepEqual(uv(g),beside);
  for(let i=19;i>=-17;i--) two.update(1/60,{x:0,z:i*.05});
  for(let i=-16;i<=40;i++) two.update(1/60,{x:0,z:i*.05});
  assert.equal(two.stats().accepted,2);
  assert.equal(two.stats().passed,2);
  two.update(1.25);
  assert.deepEqual(uv(two),before);
  two.dispose();
  for(const operator of ['jr','odakyu']) for(const kind of ['ticket','fare']){
    const a=kit.machine({operator,kind}), b=kit.machine({operator,kind});
    audit(a);
    const screen=a.group.getObjectByName('seller-'+operator+'-'+kind);
    assert.equal(screen.material,b.group.getObjectByName(screen.name).material);
    assert.equal(a.use({volume:.5}),true);
    assert.equal(a.use(),false);
    assert.ok(a.update(.6).dispensed);
    assert.equal(b.update(.6).dispensed,false);
    assert.equal(a.update(2).busy,false);
    assert.equal(a.stats().uses,1);
    a.dispose();
    assert.ok(b.use());
  }
  for(const title of ['定期券・Suica','小田急線','自動精算機','PASMO']) assert.ok(labels.includes(title));
  assert.equal(tones.length,27);
  kit.dispose();
  assert.equal(g.group.children.length,0);
  assert.throws(()=>kit.gate(),/Disposed/);
  console.log('Wickets03 OK, '+checks+' walks, 4 operator/device combinations, paired leaves, reverse, disposal and synthetic tones.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
