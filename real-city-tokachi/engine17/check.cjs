const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const sharp=require('sharp');
const out=process.argv[2]||'../../t017/pairs';
fs.mkdirSync(out,{recursive:true});
const names=['帯広駅 高架ホーム','札内 軌道近景','十勝大橋 水面','柏林台 国道38号'];
const shots=[[0,false,[209,11.2,243,234,9.3,254]],[16,false,[3456,1.55,627,3479,.42,615]],[9,true,null],[2,false,null]];
const rows=['0.1.6-open','0.1.7'];
async function sheet(file,items){
 const layers=[];
 const width=860,height=484,head=44;
 for(const [i,[src,name]] of items.entries()){
  const left=i%2*width,top=Math.floor(i/2)*(height+head);
  const tag=Buffer.from('<svg width="860" height="44" xmlns="http://www.w3.org/2000/svg"><text font-size="19" font-family="Meiryo" fill="#d2f7e9" x="16" y="29">'+name+'</text></svg>');
  layers.push({input:tag,left,top},{input:await sharp(src).resize(width,height).toBuffer(),left,top:top+head});
 }
 await sharp({create:{width:width*2,height:(height+head)*Math.ceil(items.length/2),channels:3,background:'#16272b'}}).composite(layers).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile(file);
}
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const evidence={version:b.version(),errors:[],requests:[],poses:[],sessions:[]},address=[],pairs=[];
 try{
  for(const version of rows){
   const current=version===rows[1],name='REAL-CITY-TOKACHI-'+version+'.html';
   const p=await b.newPage({offline:true,viewport:{width:1440,height:810}});
   p.on('pageerror',e=>evidence.errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')evidence.errors.push(m.text().slice(0,140))});
   p.on('request',r=>{if(/^https?:/.test(r.url()))evidence.requests.push(r.url())});
   await p.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,origin=proto.blitFramebuffer;
    window.blits={color:0,depth:0,stencil:0};
    proto.blitFramebuffer=function(...a){
     const mask=a[8];
     if(mask&this.COLOR_BUFFER_BIT)blits.color++;
     if(mask&this.DEPTH_BUFFER_BIT)blits.depth++;
     if(mask&this.STENCIL_BUFFER_BIT)blits.stencil++;
     return origin.apply(this,a)
    }
   });
   await p.goto(pathToFileURL(path.resolve(name)).href);
   await p.waitForFunction(()=>window.ready,null,{timeout:90000});
   if(current){
    for(const i of [0,1,2,3,8,4]){
     const label=await p.evaluate(i=>{
      S.cab=i===1||i===2;jump(i,false);draw();hud(true);
      return [stops[i][0],$('address').textContent,$('addressMode').textContent]
     },i);
     assert.equal(label[2],'現在地');
     evidence.sessions.push(label);
     const dest=path.join(out,'address'+i+'.jpg');
     await p.screenshot({path:dest,quality:94});
     address.push([dest,label[0]+'　／　'+label[1]]);
    }
   }
   await p.evaluate(()=>hideUI(true,false));
   for(const [index,shot] of shots.entries()){
    const e=await p.evaluate(([i,air,view])=>{
     S.cab=i===2;jump(i,air);
     if(view){pose(...view);refresh(true)}
     draw();
     return [camera.position.toArray(),camera.quaternion.toArray(),camera.fov,renderer.getContext().getError()]
    },shot);
    if(current)assert.deepEqual(e,evidence.poses[index]);
    else evidence.poses.push(e);
    assert(!e[3]);
    const dest=path.join(out,version+'-'+index+'.jpg');
    await p.screenshot({path:dest,quality:94});
    pairs[index*2+Number(current)]=[dest,version+'　／　'+names[index]];
   }
   if(current){
    evidence.engine=await p.evaluate(()=>({
     frames:engine17.metrics,main:typeof createEngine16,tiles:active.size,names:engine17.city.names.length,
     owns:[engine17.world.parent===scene,engine17.city.tiles===active,engine17.city.jobs===queue,
      [...active.values()].every(v=>v.mesh.parent===world),groundTiles.every(o=>o.parent===world)],
     counts:Geography17.counts,blits,stencil:engine17.post.color.stencilBuffer,msaa:engine17.post.color.samples,
     statistics:railwater17.stats,lost:renderer.getContext().isContextLost()
    }));
    const m=evidence.engine;
    assert(m.frames.rendered>=10&&m.frames.assets&&m.main==='undefined'&&m.tiles>0&&m.names>m.tiles&&m.owns.every(Boolean));
    assert(!m.lost&&m.stencil&&m.msaa===4&&m.blits.depth>0&&!m.blits.stencil);
   }
   await p.close();
  }
 }finally{await b.close()}
 assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.requests,[]);
 await sheet('鉄道と水面.jpg',pairs);await sheet('住所表示.jpg',address);
 fs.writeFileSync('host17.json',JSON.stringify(evidence,null,2)+'\n');
 console.log(evidence.engine)
})().catch(e=>{console.error(e);process.exitCode=1})
