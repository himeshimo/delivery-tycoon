// Offline equivalence check for the pooled mesh writer and shared window ink.
// Both writers receive the same local geometry, DEM and synthetic gradients.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true});
  const faults=[];
  page.on('pageerror',e=>faults.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(process.env.OUT||'test.html')).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{timeout:60000});
  const check=await page.evaluate(()=>{
   const compare=(a,b)=>{
    if(a.length!==b.length)throw Error('writer length');
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw Error('writer value '+[i,a[i],b[i]]);
    return a.length
   };
   const batch=(stream,n)=>{
    const g=new Batch(stream);
    for(let j=0;j<n;j++){
     g.offset=j%3===0?null:j%3===1?()=>44.23:(x,z)=>41.21+(x+2900)*.024-(z+980)*.036;
     g.box(-2980+j*.1,j%11*.25,-980+j*.03,j%7===0?14.8:2.6,1.55,j%13===0?.18:4.14,
       .07*j,0x98a592,[11,12,24,32,-1][j%5]);
    }
    return g.finish().children[0].geometry
   };
   let values=0;
   const sizes=[];
   for(let count of [70,4100]){
    const old=batch(false,count),fresh=batch(true,count);
    // Reuse the same pooled buffers before reading the previous geometry.
    const next=batch(true,320);
    for(const key of ['position','normal','color','level12','uv'])
     values+=compare(old.attributes[key].array,fresh.attributes[key].array);
    values+=compare(old.index.array,fresh.index.array);
    sizes.push(fresh.index.array.BYTES_PER_ELEMENT);
    for(let geo of [old,fresh,next])geo.dispose()
   }
   const tag=w=>label('窓辺A',coal,ivory,w);
   return {values,sizes,pooled:scratch15.length,shared:tag(2)===tag(3.9),orientation:tag(.47)!==tag(2),
     materials:stone15.map(t=>[t.image.width,t.image.height,t.wrapS===T.RepeatWrapping,t.colorSpace])}
  });
  assert.deepEqual(faults,[]);assert.deepEqual(check.sizes,[2,4]);
  assert.ok(check.pooled>0&&check.pooled<=2&&check.shared&&check.orientation);
  assert.equal(check.materials.length,4);
  for(const [i,[w,h,repeats,color]] of check.materials.entries()){
   assert.ok(w>0&&h>0&&repeats);assert.equal(color,i%2?'':'srgb')
  }
  console.log(JSON.stringify(check))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
