// Device-neutral layout. The host supplies its existing panel factory and ink sources.
// A sign occupies one face on the original support, never a second coplanar mesh.
export function makeSigns(operators, imageFor) {
  const lookup = id => {
    if (!Object.hasOwn(operators,id)) throw new Error('No railway profile: '+id)
    return operators[id]
  }
  function badge(g, theme, code, x, y, h) {
    const w=h*theme.ratio
    const image=imageFor(theme.sheet)
    const [u,v,du,dv]=theme.crop
    g.drawImage(image,u*image.width,v*image.height,du*image.width,dv*image.height,x,y,w,h)
    let end=x+w
    if (code) {
      const size=h*1.10, left=end+22, top=y-h*.05
      const plate=(pad,colour)=>{
        g.fillStyle=colour
        g.beginPath()
        g.roundRect(left+pad,top+pad,size-pad*2,size-pad*2,theme.radius*size)
        g.fill()
      }
      plate(0,theme.line)
      plate(size*.092,'#fff')
      g.fillStyle=theme.ink
      g.textAlign='center'
      g.font='bold '+(size*.296)+'px Arial,sans-serif'
      g.fillText(theme.mark,left+size/2,top+size*.318,size*.72)
      g.font='bold '+(size*.45)+'px Arial,sans-serif'
      g.fillText(code,left+size/2,top+size*.68,size*.78)
      end=left+size
    }
    return end
  }

  function board(panel, spec, width, height) {
    const {operator,role,cells} = spec
    const style=lookup(operator)
    const H=200, W=Math.round(H*width/height)
    const scale=Math.min(1,2560/W)
    const material=panel(Math.round(W*scale),Math.round(H*scale),(g,w,h)=>{
      g.save()
      g.scale(w/W,h/H)
      g.textBaseline='middle'
      const total=cells.reduce((n,c)=>n+(c.span??1),0)
      let at=0
      for (const cell of cells) {
        const right=at+W*(cell.span??1)/total
        const [bg,fg]=style.colors[cell.tone || role]
        g.fillStyle=bg
        g.fillRect(at,0,right-at+1,H)
        const stripe = cell.stripe && lookup(cell.stripe)
        if(stripe) {
          g.fillStyle=stripe.line
          g.fillRect(at,H-13,right-at+1,13)
        }
        if (at) {
          g.fillStyle='#131b2955'
          g.fillRect(at,16,3,H-32)
        }
        let x=at+24
        if (cell.arrow) {
          g.save()
          g.translate(x+48,96)
          g.rotate(({up:0,left:-1,right:1,down:2})[cell.arrow]*Math.PI/2)
          g.strokeStyle=fg
          g.lineWidth=18
          g.beginPath()
          g.moveTo(0,52);g.lineTo(0,-47)
          g.moveTo(-42,-6);g.lineTo(0,-48);g.lineTo(42,-6)
          g.stroke()
          g.restore()
          x+=132
        }
        if (cell.brand) {
          const brand=lookup(cell.brand)
          const end=x+brand.ratio*104+(cell.number?136.4:0)
          g.fillStyle='#fff'
          g.fillRect(x-6,26,end-x+22,140)
          x=badge(g,brand,cell.number,x+4,44,104)+38
        }
        const span=right-x-24
        if (span<=0) throw new Error('Railway sign too narrow: '+role)
        const centred=cell.centre===true
        g.fillStyle=fg
        g.textAlign=centred?'center':'left'
        g.font='bold '+(cell.size||82)+'px '+style.font
        g.fillText(cell.ja,centred?x+span/2:x,68,span)
        g.font='600 42px '+style.latin
        g.fillText(cell.en,centred?x+span/2:x,149,span)
        at=right
      }
      const trim=g.createLinearGradient(0,0,0,H)
      trim.addColorStop(0,'#080c1333');trim.addColorStop(.07,'#ffffff14')
      trim.addColorStop(.2,'#ffffff00');trim.addColorStop(.91,'#080c1300');trim.addColorStop(1,'#080c1326')
      g.fillStyle=trim
      g.fillRect(0,0,W,H)
      g.restore()
    })
    material.userData.railSign={operator,role,station:spec.station}
    return material
  }

  // Original station-specific design, glyphs, multilingual names and direction.
  function platform(profile, native, station, left, right, direction, look, names) {
    const material=native(station,left,right,direction,look)
    if (profile && names?.[station]) {
      const style=lookup(profile)
      const [number,kana,roman]=names[station]
      material.userData.railSign={operator:profile,role:'platform',station,number:style.mark+number,kana,roman,direction}
    }
    return material
  }
  return {board,platform}
}
