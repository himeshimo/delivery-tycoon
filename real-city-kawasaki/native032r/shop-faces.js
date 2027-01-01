// A facade's projecting cabinet and its fascia are different surfaces.
// The regional registry specifies the host building, wall and floor in metres.
const badges = {
  family: ['famima','#ffffff',.94],
  lawson: ['milk','#ffffff',.90],
  seven: ['seven','#ffffff',.94],
  mcd: ['arches','#c8161d',.91]
}

export function signFaces(registry){
  const audit = {fronts:[],poles:[],blades:[],atlas:'pending',badges:[]}
  const slot = (id,edge,y) => id+'/'+edge+'/'+(4*Math.floor(y/4))
  const owns = (id,edge,y,key) => registry[slot(id,edge,y)] === key
  return {
    audit, owns,
    front(id,edge,y,key) {
      if(!owns(id,edge,y,key))return false
      audit.fronts.push({wall:slot(id,edge,y),key})
      return true
    },
    cabinet(id,edge,key,pole,centre) {
      if(Object.hasOwn(badges,key)) (pole?audit.poles:audit.blades).push({id,edge,key,centre})
    },
    // Copy the original decoded pixels once into existing UV slots. Never wait
    // for an extra resource on startup. Retain each local fallback on failure.
    fill(map,cells,sheet,cellUV) {
      sheet.rcLogoStatus.then(loaded=>{
        const source=sheet.image, canvas=map.image, g=canvas.getContext('2d')
        for (const [brand,[name,bg,fit]] of Object.entries(badges)) {
          if (!loaded.has(name))continue
          const [l,b,r,t] = cells[brand+'Mark']
          const [u0,v0,u1,v1] = cellUV(name)
          const sx=u0*source.width, sy=(1-v1)*source.height
          const sw=(u1-u0)*source.width, sh=(v1-v0)*source.height
          // A square physical sign has a non-square UV cell. Keep artwork
          // proportions in metres, independent of texture padding.
          const x=l*canvas.width,y=(1-t)*canvas.height
          const w=(r-l)*canvas.width,h=(t-b)*canvas.height
          const dw=w*fit,dh=h*fit*sh/sw
          g.save()
          g.fillStyle=bg
          g.fillRect(x-4,y-4,w+8,h+8)
          if(brand==='family'){
            g.fillStyle='#00a13f'
            g.fillRect(x-4,y-4,w+8,h*.30+4)
            g.fillStyle='#0b8fd6'
            g.fillRect(x-4,y+.79*h,w+8,h*.05)
            g.fillRect(x-4,y+.89*h,w+8,h*.05)
          }
          g.drawImage(source,sx,sy,sw,sh,x+(w-dw)/2,y+(h-dh)/2,dw,dh)
          g.restore()
          audit.badges.push(name)
        }
        map.needsUpdate=true
        audit.atlas=audit.badges.length===Object.keys(badges).length?'ready':'fallback'
      })
    }
  }
}
