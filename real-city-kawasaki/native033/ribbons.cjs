// Run the pinned, local renderer's own corner rounding, miter and UV setup.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../work/native033')
const data=JSON.parse(fs.readFileSync(path.join(dir,'corrected.json')))
const code=fs.readFileSync(path.join(dir,'../native032u/fused/app/ground.js'),'utf8')
const source=code.slice(code.indexOf('const CORNER ='),code.indexOf('const CELL =')).replace(/export /g,'')
const Ribbons=Function('const GROUND=-.6;'+source+';return Ribbons')()
const sink=fs.openSync(path.join(dir,'segments.bin'),'w')
let n=0,ends=new Map()
function out(row){
 assert.equal(row.length,18)
 fs.writeSync(sink,Buffer.from(Float64Array.from(row).buffer))
 n++
}
const down={cell:5,at:()=>0,normal:()=>[0,1,0]}
function ribbon(points,width,road,trim,id,walk){
 const r=new Ribbons(down)
 r.add(points,width,road,trim)
 const row=[...r.blocks.values()][0],p=row.position,u=row.along
 for(let j=0;j<p.length-6;j+=6){
  if(u[j/3*2+5]-u[j/3*2+1]<.001)continue
  const corners=[0,3,9,6].flatMap(k=>[p[k+j],p[k+j+2]])
  out([...corners,u[j/3*2+1],u[j/3*2+5],...road,...row.ends.slice(0,3),walk?-id:id])
 }
 if(walk)return
 for(const [key,j] of [[points[0].join(','),0],[points.at(-1).join(','),p.length-6]]){
  const a=j===0?j:j+3,b=j===0?j+3:j
  if(!ends.has(key))ends.set(key,[])
  ends.get(key).push([[p[a],p[a+2]],[p[b],p[b+2]],width,id])
 }
}
for(const [i,[kind,w,lanes,one,a,b,points]] of data.pieces.entries()){
 const width=w/10
 if(!kind||kind===2)ribbon(points,width+(kind?4.8:0),[kind?width/2:0,0,0,0],[0,0],i+1,true)
 if(kind)ribbon(points,width,[width/2,lanes,kind===2?.45:width>=4.5?.7:0,one],[a/10,b/10],i+1,false)
}
// Fill outside wedges between real, shared endpoints only. Lower priority than all carriageways.
let fills=0
for(const [key,sides] of ends){
 if(sides.length<2)continue
 const [x,z]=key.split(',').map(Number),angle=p=>Math.atan2(p[1]-z,p[0]-x)
 sides.sort((a,b)=>angle(a[0])-angle(b[0]))
 for(let i=0;i<sides.length;i++){
  const [,a,w,id]=sides[i], [b,,v]=sides[(i+1)%sides.length]
  const gap=(angle(b)-angle(a)+2*Math.PI)%(2*Math.PI)
  if(gap<.01||gap>1.75||Math.max(w,v)>2*Math.min(w,v))continue
  const ab=Math.hypot(a[0]-b[0],a[1]-b[1])
  if(ab>5||ab<.018)continue
  out([x,z,...a,...b,...b,0,ab,Math.min(w,v)/2,0,0,0,ab,ab,ab,id])
  fills++
 }
}
fs.closeSync(sink)
console.log({sections:n,fills})
