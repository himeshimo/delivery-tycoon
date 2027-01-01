// Node-only CPU check. No DOM, network, GPU or data downloads.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const path=require('node:path');
const source=path.resolve(__dirname,'../src');
const T=require(path.join(source,'vendor/three.min.js'));
class LocalTextureLoader{load(){return new T.Texture()}}
const ctx={
  T:{...T,TextureLoader:LocalTextureLoader},MOBILITY_CONTACT17:'',keys:new Set(),
  performance,window:{},ground:()=>0,roadElevation:()=>0,
  GSI:{water:[]},USE:{},Hall16:{active:false,turnstiles:{slow:false}},S:{},
  activeForAO12:()=>[[2.5,0,1,5,3101,[20,-25,30,-25,30,25,20,25],-1]],
  unpack:f=>[0,2,4,6].map(i=>[f[i]/10,f[i+1]/10])
};
const m=vm.runInNewContext(fs.readFileSync(path.join(source,'mobility17/motion.js'),'utf8')+'\nMobility17',ctx);
for(const cab of [false,true]){
  ctx.S={x:0,z:0,v:0,h:1.8,yaw:0,cab};
  m.stop();m.key('KeyW',true);
  for(let i=0;i<240;i++)m.move(1/60);
  m.key('KeyW',false);
  const {x,v}=ctx.S;
  console.log({cab,x,v});
  assert.ok(Math.abs(x-(cab?1.16:1.73))<1e-4);
  assert.ok(Math.abs(v)<.001);
  assert.equal(m.stats().triangles,8);
  assert.equal(m.eyeOffset(),0);
  m.key('KeyS',true);
  for(let i=0;i<30;i++)m.move(1/60);
  m.key('KeyS',false);
  assert.ok(ctx.S.x<x-.18);
}
console.log("PASS");
