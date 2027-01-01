// Shared map coordinates come directly from app/minimap.js. The baked map remains local.
const bounds=[-16200,-9400,5400,6600]
const colors=['#246a7c','#0c8cb0','#784d93','#355ec3','#b44242']
export function createAtlas(r,set,address){
  const $=id=>document.getElementById(id), dialog=$('rc-atlas'), canvas=$('rc-map')
  const ctx=canvas.getContext('2d'), image=new Image(), w=r.walker
  const {clamp}=r.THREE.MathUtils
  const [left,top,right,bottom]=bounds
  const lines=[r,...r.rides]
  const pins=Object.entries(r.spots).map(([key,[name,station,id,u,v]])=>{
    if(id==='road')return {key,name,x:u,z:v}
    const line=id==='odakyu'?r.rides.find(o=>o.id===id):r
    const s=line.lines.stations.find(t=>t.name===station).middle+v
    const p=line.route.at(s),a=line.route.angle(s)
    return {key,name,x:p.x+Math.cos(a)*u,z:p.z-Math.sin(a)*u}
  })
  const stations=lines.flatMap(({lines,route,name},i)=>lines.stations.map(t=>{
    const {x,z}=route.at(t.middle)
    return {name:t.name+'駅',x,z,line:name||'南武線',color:colors[i]}
  }))
  const origin={x:0,z:0}
  let center={x:0,z:0}, scale=.2, width=0,height=0,ratio=1, active=null, drag=null, follow=true, last=0, dirty=true
  let hits=[]
  const project=p=>[width/2+(p.x-center.x)*scale,height/2+(p.z-center.z)*scale]
  const unproject=(x,z)=>({x:center.x+(x-width/2)/scale,z:center.z+(z-height/2)/scale})
  const contains=(x,z)=>x>=left&&x<=right&&z>=top&&z<=bottom
  // Use native road centre lines, excluding raised suburban viaducts. Never guess a building entrance.
  function roadAt(x,z) {
    const mini=r.getMap()
    if(!mini)return null
    let best=null, limit=200
    for(const list of [mini.roads,mini.data.streets.roads]){
      if(!list)continue
      for(const road of list){
        const {box:b,points}=road
        if(road.y || road.width<2 || b[0]>x+limit || b[1]>z+limit || b[2]<x-limit || b[3]<z-limit)continue
        for(let i=1;i<points.length;i++){
          const [a,c]=points[i-1], dx=points[i][0]-a,dz=points[i][1]-c
          const f=clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1),0,1)
          const px=a+dx*f,pz=c+dz*f, d=Math.hypot(px-x,pz-z)
          if(d>=limit)continue
          best={x:px,z:pz,yaw:Math.atan2(dx,dz),distance:d};limit=d
        }
      }
    }
    const bridge=r.streetcars.overpasses.chains.find(c=>c.rcFlare)
    if(bridge)for(let i=1;i<bridge.pts.length;i++){
      const [a,h,b]=bridge.pts[i-1],[u,k,v]=bridge.pts[i],dx=u-a,dz=v-b
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
      const px=a+t*dx,pz=b+t*dz,d=Math.hypot(x-px,z-pz)
      if(d<limit||d<bridge.half&&best?.bridge!==true){
        limit=d
        best={x:px,z:pz,distance:d,yaw:Math.atan2(dx,dz),bridge:true,
              lift:h+t*(k-h)-r.terrain.at(px,pz)+.1}
      }
    }
    return best
  }
  function pick(x,z,pin=null) {
    if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('Expected local map coordinates')
    const point=pin?.key?null:roadAt(x,z)
    const detail=pin?.name||address({x,z}), street=point?address(point):null
    active={key:pin?.key||null,x,z,label:detail,address:address({x,z}),road:point}
    $('rc-picked').textContent=detail
    $('rc-pick-info').textContent=active.key?active.address:point?
      street+'・道路まで約'+Math.round(point.distance)+'m':'200m以内に移動先の道路がありません'
    for(const b of dialog.querySelectorAll('[data-arrival]'))b.disabled=!point&&!active.key
    for(const b of $('rc-spots').children)b.setAttribute('aria-pressed',String(b.dataset.spot===active.key))
    dirty=true
    return structuredClone(active)
  }
  function recenter(p,zoom=false){
    follow=false;center={x:p.x,z:p.z}
    if(zoom)scale=Math.max(scale,.4)
    pick(p.x,p.z,p)
  }
  function list(root,items) {
    root.replaceChildren()
    for(const p of items){
      const button=document.createElement('button')
      button.type='button';button.textContent=p.name
      if(p.key)button.dataset.spot=p.key
      if(p.line){
        button.style.setProperty('--line',p.color)
        const note=document.createElement('span');note.textContent=p.line;button.append(note)
      }
      button.onclick=()=>recenter(p,true)
      root.append(button)
    }
    if(!items.length)root.textContent='該当する駅がありません'
  }
  list($('rc-spots'),pins);list($('rc-stations'),stations)
  $('rc-search').oninput=e=>{
    const q=e.currentTarget.value.trim()
    list($('rc-stations'),stations.filter(t=>(t.name+t.line+address(t)).includes(q)))
  }
  const minimum=()=>Math.min(width/(right-left),height/(bottom-top))
  function zoom(factor,x=width/2,z=height/2){
    const ground=unproject(x,z)
    scale=clamp(scale*factor,minimum(),1.8)
    if(!follow){center.x=ground.x-(x-width/2)/scale;center.z=ground.z-(z-height/2)/scale}
    dirty=true
  }
  $('rc-fit').onclick=()=>{
    center={x:(left+right)/2,z:(top+bottom)/2};scale=minimum();follow=false;dirty=true
  }
  $('rc-here').onclick=()=>{follow=true;scale=.21;dirty=true}
  $('rc-plus').onclick=()=>zoom(1.55)
  $('rc-minus').onclick=()=>zoom(1/1.55)
  const pixel=e=>{
    const rect=canvas.getBoundingClientRect()
    return [e.clientX-rect.left,e.clientY-rect.top]
  }
  canvas.addEventListener('pointerdown',e=>{
    const [x,z]=pixel(e)
    canvas.setPointerCapture(e.pointerId);drag={x,z,p:{...center},moved:false}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return
    const [x,z]=pixel(e), dx=x-drag.x,dz=z-drag.z
    if(!drag.moved&&Math.hypot(dx,dz)<4)return
    drag.moved=true;follow=false
    center={x:clamp(drag.p.x-dx/scale,left,right),z:clamp(drag.p.z-dz/scale,top,bottom)}
    dirty=true
  })
  canvas.addEventListener('pointercancel',()=>{drag=null})
  canvas.addEventListener('pointerup',e=>{
    if(drag&&!drag.moved){
      const [x,z]=pixel(e)
      const match=hits.find(h=>x>h.x0 && x<h.x1 && z>h.z0 && z<h.z1)
      if(match)recenter(match.pin)
      else {const p=unproject(x,z);if(contains(p.x,p.z)){follow=false;pick(p.x,p.z)}}
    }
    drag=null
  })
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();follow=false;zoom(Math.exp(-clamp(e.deltaY,-300,300)*.002),...pixel(e))
  },{passive:false})
  function resize(){
    if(!dialog.open)return
    width=canvas.clientWidth;height=canvas.clientHeight;ratio=Math.min(2,devicePixelRatio)
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
    dirty=true
  }
  new ResizeObserver(resize).observe(canvas)
  function badge(x,z,text,fill,ink,font='600 12px system-ui'){
    ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center'
    const wide=ctx.measureText(text).width+14
    ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x-wide/2,z-11,wide,22,6);ctx.fill()
    ctx.fillStyle=ink;ctx.fillText(text,x,z+.3)
  }
  function draw(){
    if(!width||!height)return
    if(follow)center={x:w.at.x,z:w.at.z}
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.fillStyle='#dbe3e3';ctx.fillRect(0,0,width,height)
    const [x0,z0]=project({x:left,z:top})
    if(image.naturalWidth)ctx.drawImage(image,x0,z0,(right-left)*scale,(bottom-top)*scale)
    ctx.lineJoin='round';ctx.lineCap='round'
    for(let i=0;i<lines.length;i++){
      const {route}=lines[i]
      ctx.beginPath()
      for(let s=0;s<route.end;s+=Math.max(8,1.5/scale)){
        const [x,z]=project(route.at(s))
        if(!s)ctx.moveTo(x,z);else ctx.lineTo(x,z)
      }
      ctx.strokeStyle='#ffffffbf';ctx.lineWidth=4;ctx.stroke()
      ctx.strokeStyle=colors[i];ctx.lineWidth=2;ctx.stroke()
    }
    const [px,pz]=project(w.at)
    hits=[]
    function pin(p,primary){
      const [x,z]=project(p)
      if(x<0||z<0||x>width||z>height)return
      const color=p.color||'#0c6158'
      ctx.fillStyle=color;ctx.strokeStyle='#fff';ctx.lineWidth=2
      ctx.beginPath();ctx.arc(x,z,primary?5:3,0,Math.PI*2);ctx.fill();ctx.stroke()
      ctx.font='600 12px system-ui'
      const half=ctx.measureText(p.name).width/2+8
      for(const distance of [-19,19,-43,43]){
        const box={pin:p,x0:x-half,x1:x+half,z0:z+distance-12,z1:z+distance+12}
        if(box.x0<0||box.x1>width||box.z0<0||box.z1>height)continue
        if(Math.abs(x-px)<half+12 && Math.abs(z+distance-pz)<25)continue
        if(hits.some(a=>a.x1>box.x0&&a.x0<box.x1&&a.z1>box.z0&&a.z0<box.z1))continue
        badge(x,z+distance,p.name,primary?color:'#ffffffee',primary?'#ffffff':color)
        hits.push(box);break
      }
      hits.push({pin:p,x0:x-7,x1:x+7,z0:z-7,z1:z+7})
    }
    pins.forEach(p=>pin(p,true));stations.forEach(p=>pin(p,false))
    if(active){
      const [x,z]=project(active)
      ctx.strokeStyle='#cc5422';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,z,11,0,Math.PI*2);ctx.stroke()
      if(active.road){
        const [a,b]=project(active.road)
        ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(a,b);ctx.stroke()
      }
    }
    ctx.save();ctx.translate(px,pz);ctx.rotate(Math.PI-w.yaw)
    ctx.fillStyle='#0c67d8';ctx.strokeStyle='#fff';ctx.lineWidth=2.5
    ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9,10);ctx.lineTo(0,6);ctx.lineTo(-9,10);ctx.closePath()
    ctx.fill();ctx.stroke();ctx.restore()
    const step=[10,20,50,100,200,500,1000,2000,5000].find(m=>m*scale>=48)||5000
    const length=step*scale
    ctx.fillStyle='#17344a';ctx.fillRect(16,height-17,length,3)
    badge(16+length/2,height-31,step>=1000?step/1000+' km':step+' m','#ffffffef','#183747')
    badge(32,28,'↑ N','#112332f5','#def8ef')
    if(follow)badge(width/2,28,address(w.at),'#112332f5','#def8ef')
    origin.x=w.at.x;origin.z=w.at.z;origin.yaw=w.yaw
  }
  image.onload=()=>{dirty=true}
  image.src=new URL('data/map.png?v=1',import.meta.url).href
  function update(now){
    if(!dialog.open)return
    if(!dirty && (now-last<120 || (origin.x===w.at.x&&origin.z===w.at.z&&origin.yaw===w.yaw)))return
    draw();dirty=false;last=now
  }
  function open(){
    if(dialog.open)return
    w.keys.clear();dialog.showModal();resize()
    follow=true;scale=.18;center={x:w.at.x,z:w.at.z}
    const near=pins.find(p=>Math.hypot(p.x-w.at.x,p.z-w.at.z)<10)
    if(near)pick(near.x,near.z,near)
    else pick(w.at.x,w.at.z)
    draw()
  }
  const close=()=>{if(dialog.open)dialog.close()}
  $('rc-map-close').onclick=close
  async function visit(key=null,mode='ground'){
    if(r.current().busy)return false
    let id=key||active?.key
    if(!id && active?.road){
      const {x,z,yaw}=active.road
      id='picked'
      r.spots[id]=['地図で選択','登戸','road',x,z,yaw,.1,active.road.lift??-.42]
      const menu=$('jump')
      if(!menu.querySelector('option[value="picked"]'))menu.add(new Option('地図で選択',id))
    }
    if(!id||!Object.hasOwn(r.spots,id))return false
    close()
    if(!w.on)await r.startWalk()
    if(!w.on || !await r.visit(id))return false
    return set(mode)
  }
  for(const b of dialog.querySelectorAll('[data-arrival]'))b.onclick=()=>visit(null,b.dataset.arrival)
  return {open,close,update,pick,visit,state:()=>({mapOpen:dialog.open,selected:active?structuredClone(active):null,
    mapCenter:{...center},mapScale:scale,cell:r.places.cell,stationCount:stations.length})}
}
