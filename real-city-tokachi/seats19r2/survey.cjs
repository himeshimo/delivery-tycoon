// Verify each fixed aisle on the real offline build. Synthetic placement on
// the aisle is deliberate. Use check.cjs for real input and readback tests.
'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
(async()=>{
 const [html,output]=process.argv.slice(2);
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true}),errors=[];
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(html)).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const info=await p.evaluate(async()=>{
    const expected={},passed={},blocked=[];
    const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const key=()=>Seats19R2.key({code:'KeyE',preventDefault(){}});
    function trial(id,n,spacing,[x,z],yaw,h,clearance,faces=1){
      expected[id]=n*faces;passed[id]=0;
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(let j=0;j<faces;j++)for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*spacing,v=clearance*(j?-1:1);
        const a=x+u*c-v*s,b=z+u*s+v*c;
        pose(a,h+1.61,b,x,h,z);
        Seats19R2.tick(.02);
        key();
        for(let k=0;k<9;k++)Seats19R2.tick(.075);
        const seat=Seats19R2.status();
        const why=$('msg').textContent;
        if(seat.pose)key();
        for(let k=0;k<9;k++)Seats19R2.tick(.075);
        const shift=Math.hypot(S.x-a,S.z-b);
        if(seat.id!==id||seat.progress!==1||Seats19R2.active||shift>.01||Math.abs(S.h-1.61-h)>.005)
          blocked.push({id,i,j,matched:seat.id,shift,why});
        else passed[id]++;
      }
    }
    async function visit(index){
      selectSpot(index,false);
      for(let i=0;i<260&&(queue.length||i<6);i++)await tick()
    }
    const angle=.553889;
    await visit(140);
    for(const v of [10.1,24.3])for(const j of [-33,0,67,124]){
      trial('k31:'+v+':'+j,5,.596,StationWalk18R.point(j+4.55,v),angle,9.4,1.14,2)
    }
    await visit(19);
    for(const [u,v] of [[72.4,44.76],[68.46,43.82],[66.87,40.86],[70.54,37.78],[77.79,44.64],[80.77,42.7]]){
      trial('south:'+u,3,.61,StationWalk18R.point(u,v),angle+Math.atan2(v-41,u-74.4)+Math.PI/2,.14,.92,2)
    }
    for(const [x,z,a] of [[205.9,204,angle],[171.5,192.5,angle],[225.2,204,angle+1.57],[149,168,1.52],[177,258,angle],[290,178.6,angle],[304.1,188,angle],[311.7,174.5,-.098]]){
      trial('plaza:'+x,5,.6,[x-.12*Math.sin(a),z+.12*Math.cos(a)],a,.16,.92)
    }
    const rot=Math.atan2(2448,922.5);
    await visit(124);
    for(const x of [-23.5,48.4])trial('obo:0:'+x+':-3.53',6,.64,Air18.point(x,-3.53),rot,.20,1.77);
    await visit(141);
    for(const x of [-26,-19,-12,5,12,19,26,33])for(const z of [-25.7,-27.32]){
      trial('obo:1:'+x+':'+z,6,.64,Air18.point(x,z),rot+(z< -26?Math.PI:0),4.68,.88)
    }
    return {expected,passed,blocked,counts:Seats19R2.status()}
  });
  const sha256=createHash('sha256').update(fs.readFileSync(html)).digest('hex');
  fs.writeFileSync(output,JSON.stringify({sha256,errors,...info},null,1)+'\n');
  console.log('Seat approaches',info.counts,info.blocked.length,'unavailable',info.blocked.slice(0,4));
  assert(!errors.length&&info.counts.seats===246&&info.counts.directions===264);
  assert.equal(Object.values(info.expected).reduce((s,n)=>s+n,0),264);
  assert.deepEqual(info.blocked,[])
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,300));process.exitCode=1})
