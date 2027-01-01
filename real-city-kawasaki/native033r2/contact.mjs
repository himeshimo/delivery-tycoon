// Reuse the native road/bridge fixture without running the scripted traffic cases.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const src=readFileSync('native033r2/nobo-check.mjs','utf8')
const fixture=src.slice(0,src.indexOf('const stub=')).replaceAll("'../native033/", "'"+new URL('../native033/',import.meta.url).href)
const {bridge,terrain}=await import('data:text/javascript;base64,'+Buffer.from(fixture+'\nexport {bridge,terrain}').toString('base64'))
for(const k of process.argv.slice(3)){
 const data=JSON.parse(readFileSync(resolve('work/native033r2/tests',k+'.json')))
 const id=k==='seki'?8:19
 const pts=bridge.chains.find(c=>c.id===id).pts
 const all=data.samples.map(([ms,x,y,z])=>{
    const past=[0,-1].some(j=>{
       const [a,,b]=pts.at(j),[u,,v]=pts.at(j?-2:1)
       return Math.hypot(x-a,z-b)<25 && (x-a)*(u-a)+(z-b)*(v-b)<0
    })
    const top=past?null:bridge.height(id,x,z),g=terrain.roadAt(x,z)
    return {ms,x,y,z,top,g,error:Math.abs(y-(top??g))}
 })
 const worst=all.sort((a,b)=>b.error-a.error)[0]
 console.log(k,'max sample discrepancy',worst.error, 'at',worst.ms,'ms')
 if(!Number.isFinite(worst.error)||worst.error>.04){console.log(worst);process.exitCode=1}
}
