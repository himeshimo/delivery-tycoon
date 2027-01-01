// The moving-traffic subset has no Ikuta streets. Use the actual rendered road lines.
module.exports=async function ikuta(){
 const {terrain:g,walker:w,world}=RC031
 const {roads}=await (await fetch('./app/data/roads.json')).json()
 const q=[]
 for(const [id,line] of roads.entries()){
  if(line[1]<35)continue
  let x=0,z=0
  for(let i=6;i<line.length;i+=2){
   const a=x+line[i]/10,c=z+line[i+1]/10,len=Math.hypot(a-x,c-z)
   if(i>6&&len>=23){
    const addr=RideKit.places.at((x+a)/2,(z+c)/2)
    if(/多摩区(東|西|南)?生田/.test(addr)){
     const dx=(a-x)/len,dz=(c-z)/len
     for(const reverse of [false,true]){
      const X=(reverse?a:x)+(reverse?-3:3)*dx,Z=(reverse?c:z)+(reverse?-3:3)*dz
      const yaw=Math.atan2(dx,dz)+(reverse?Math.PI:0)
      const H=s=>{
       const u=X+Math.sin(yaw)*s,v=Z+Math.cos(yaw)*s
       return g.roadAt(u,v)??g.at(u,v)
      }
      const rise=H(16)-H(0)
      if(rise>0&&rise<2.15)q.push({id,x:X,z:Z,h:H(0),yaw,rise,addr,len})
     }
    }
   }
   x=a;z=c
  }
 }
 const u=q.sort((a,b)=>b.rise-a.rise)[0]
 if(!u)throw Error('No Ikuta road surface')
 w.place(u.x,u.h+.09,u.z,u.yaw)
 world.updateMatrixWorld(true)
 return u
}
