// Driver views on existing inbound one-way carriageways, paired with a bird's eye view.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),sharp=require('sharp');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const errors=[],layers=[],w=808,h=454;
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  await p.goto(pathToFileURL(path.resolve('REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html')).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
   const [name,base,diff]=await p.evaluate(([i,j])=>{
    const [x,z,y,w,r,a,name]=Joints18.nodes[i],id=[177181946,1371940175,463809468,1371944229][i];
    const q=unpack(OSM.roads.find(o=>o[0]===id)[7]);
    let u,v;
    for(let k=q.length-1;k>0;k--){
     const [A,B]=q[k],[C,D]=q[k-1];
     if(hypot(C-x,D-z)<33)continue;
     const t=clamp((33-hypot(A-x,B-z))/hypot(A-C,B-D),0,1);
     u=mix(A,C,t);v=mix(B,D,t);break
    }
    const X=roadElevation(u,v,id),H=roadElevation(u,v);
    if(j)pose(x-cos(a)*56,82,z-sin(a)*56,x,1,z);
    else pose(u,1.36,v,x,1.8+y-X,z);
    S.air=!!j;S.cab=!j;refresh(true);hideUI(true,false);draw();
    return [name,H,abs(X-H)]
   },[i,j]);
   assert(Number.isFinite(base)&&diff<.1,name+' road height '+diff);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))));
   const shot=await p.locator('#world').screenshot({type:'jpeg',quality:94});
   const top=i*(h+48),left=j*w;
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="808" height="48"><text x="20" y="32" fill="#ecf7f2" font-family="Meiryo" font-size="21">'+name+'　 /　'+(j?'俯瞰':'運転席')+'</text></svg>';
   layers.push({input:Buffer.from(svg),left,top},{input:await sharp(shot).resize(w,h).png().toBuffer(),top:top+48,left});
   console.log(i,j,name,base,diff)
  }
  assert.deepEqual(errors,[]);
  await sharp({create:{width:w*2,height:(h+48)*4,channels:3,background:'#13272d'}}).composite(layers).jpeg({quality:93}).toFile('橋詰検証.jpg')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
