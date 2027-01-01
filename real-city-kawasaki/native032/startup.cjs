// Observe the normal loading UI. This is separate from the FPS run.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
async function run(port,query=''){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1600,height:900}})
  const base='http://127.0.0.1:'+port+'/',errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    if(r.request().url().startsWith(base))return r.continue()
    errors.push('external');return r.abort()
  })
  await p.addInitScript(()=>{
   const log=window.milestones=[]
   let last=''
   new MutationObserver(()=>{
    const label=document.querySelector('#loading p')?.textContent?.trim()
    if(label&&last!==label){
     log.push([Math.round(performance.now()),label])
     last=label
    }
   }).observe(document,{childList:true,subtree:true})
  })
  await p.goto(base+query,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading.error'),null,{timeout:205000})
  const data=await p.evaluate(()=>{
   const now=Math.round(performance.now()),labels=[...milestones,[now,'ready']]
   return {ms:now,ready:document.body.dataset.ready==='1',stages:milestones.map(([at,label],i)=>({label,at,ms:labels[i+1][0]-at}))}
  })
  console.log(port,data.ms,data.stages.slice().sort((a,b)=>b.ms-a.ms).slice(0,4))
  assert(data.ready);assert.deepEqual(errors,[])
  return data
 }finally{await b.close()}
}
;(async()=>{
 const query=process.argv[2]
 if(query&&!['precompile','defer'].includes(query))throw Error('unknown startup mode')
 const labels=query?{preview:await run(9035,'?'+query)}:{base:await run(9031),preview:await run(9035,'?defer')}
 fs.writeFileSync(path.join(__dirname,'../work/native032/tests/startup'+(query?'-'+query:'')+'.json'),JSON.stringify(labels,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
