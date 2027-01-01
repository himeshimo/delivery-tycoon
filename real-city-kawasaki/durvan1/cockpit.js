// DURVAN cabin adapter. The Studio hierarchy, pivots and lighting channels
// are the asset contract. All dimensions below are local to the Studio GLB.
import * as T from 'three'

const ranges='PRND'
const part=o=>(o.userData.name||o.name).replace(/_\d+$/,'').replaceAll('_',' ')
function pivot(nodes,name,x,y,z) {
  if(!nodes.length)return null
  const p=new T.Group()
  p.name=name;p.userData.control=true
  nodes[0].parent.add(p)
  p.position.set(x,y,z)
  for(const child of nodes){
    child.position.sub(p.position)
    p.add(child)
  }
  return p
}

// Both display meshes have V=1 at the top. Use their original geometry;
// only their LCD textures change. The canvases persist across vehicle trips.
function lcd(mesh,width,height) {
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.name=mesh.material.name
  mesh.material=new T.MeshBasicMaterial({map,name:map.name,toneMapped:false,side:T.DoubleSide})
  mesh.castShadow=mesh.receiveShadow=false
  const g=canvas.getContext('2d')
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  return {g,map}
}

function rangeStrip(mesh){
  const {g,map}=lcd(mesh,72,432)
  let prev,dim
  return (gear,night)=>{
    if(prev===gear&&dim===night)return
    prev=gear;dim=night
    g.fillStyle='#18181b';g.fillRect(0,0,72,432)
    g.font='bold 49px Arial,sans-serif'
    // Retain Studio's B marking. It is outside the active PRND range.
    for(const [i,c] of [...'PRNDB'].entries()){
      const y=45+86*i
      if(c===gear){
        g.fillStyle=gear==='R'?'#ffbd65':night?'#82c7f3':'#b6e0fa'
        g.fillRect(4,y-35,64,70)
      }
      g.fillStyle=c===gear?'#0c1b2b':c==='B'?'#707378':night?'#91a2b5':'#eef3fb'
      g.fillText(c,36,y)
    }
    map.needsUpdate=true
  }
}

// Crop the existing native north-up street paper instead of re-parsing any
// city data or moving the player's map. In the absence of the game map
// (e.g. test course) show vehicle telemetry, never a fictitious route.
function drawMap(g,map,walker,night){
  const {at,face}=walker,frame=map?.drawn
  if(!frame||!map.paper?.width)return false
  const pixels=map.scale*map.ratio
  let cx=(at.x-frame.x+map.span/2)*pixels,cz=(at.z-frame.z+map.span/2)*pixels
  const r=Math.min(cx,cz,map.paper.width-cx,map.paper.height-cz)
  if(r<20||map.scale<.15)return false
  const half=Math.min(r,pixels*160)
  // The paper includes a spare margin. Centre the car, regardless of gaze.
  g.drawImage(map.paper,cx-half,cz-half,half*2,half*2,242,0,360,360)
  if(night){
    g.fillStyle='rgba(1,19,41,.65)';g.fillRect(242,0,360,360)
  }
  g.save()
  g.beginPath();g.rect(242,0,360,360);g.clip()
  g.font='bold 24px "Yu Gothic UI",sans-serif'
  g.strokeStyle=night?'#152335':'#ffffff'
  g.fillStyle=night?'#c9def0':'#184270'
  g.lineWidth=5
  for(const s of map.data?.stations??[]){
    const x=422+(s.x-at.x)*180*pixels/half,z=180+(s.z-at.z)*180*pixels/half
    if(x<242||x>602||z<0||z>360)continue
    const ty=Math.abs(x-422)<90&&Math.abs(z-180)<35?224:z
    g.strokeText(s.name,x,ty);g.fillText(s.name,x,ty)
  }
  g.fillStyle='#152538';g.beginPath();g.arc(570,32,22,0,2*Math.PI);g.fill()
  g.fillStyle='#ecf7ff';g.fillText('N',570,33)
  g.translate(422,180);g.rotate(Math.PI-face)
  g.strokeStyle='#fff';g.fillStyle=night?'#16b0e9':'#165baf'
  g.beginPath();g.moveTo(0,-31);g.lineTo(23,24);g.lineTo(0,14);g.lineTo(-23,24);g.closePath()
  g.stroke();g.fill();g.restore()
  return true
}

function headUnit(mesh){
  const {g,map}=lcd(mesh,612,360)
  const data=mesh.userData.display={}
  let due=0,prevMap
  return (d,clock,night,dt,w)=>{
    due-=dt
    const {x,z}=w.at
    const change=data.gear!==d.gear||data.running!==d.running||data.night!==night||data.clock!==clock
    if(!change&&due>0&&Math.round(Math.abs(d.speed)*3.6)===data.speed)return
    due=.125
    const speed=Math.round(Math.abs(d.speed)*3.6),rpm=d.running?Math.round(d.rpm/50)*50:0
    const paper=w.rcCockpitMap?.drawn
    if(!change&&speed===data.speed&&rpm===data.rpm&&data.ratio===d.ratio&&prevMap===paper&&
       Math.abs(x-data.x)<.5&&Math.abs(z-data.z)<.5&&Math.abs(w.face-data.face)<.015)return
    prevMap=paper
    const fg=night?'#a7cbe8':'#f3f8ff',accent=night?'#53b8df':'#74def4'
    g.fillStyle=night?'#060e19':'#122335';g.fillRect(0,0,612,360)
    const text=(s,x,y,px,col=fg)=>{
      g.fillStyle=col;g.font='bold '+px+'px Arial,sans-serif';g.fillText(s,x,y)
    }
    text(clock,122,56,62)
    g.fillStyle=night?'#23374e':'#406584';g.fillRect(28,102,184,2)
    text(d.gear,64,169,74,d.gear==='R'?'#ffb657':accent)
    text(speed,166,158,58);text('km/h',166,201,25)
    text(rpm+' rpm',120,310,32,accent)
    for(let i=0;i<15;i++){
      g.fillStyle=rpm>d.spec.sound.red*i/15?(i>12?'#ef7a5a':accent):'#324458'
      g.fillRect(24+13*i,249,10,21)
    }
    const mapped=drawMap(g,w.rcCockpitMap,w,night)
    if(!mapped){
      text('DUR:VAN',422,86,56,accent)
      text(d.running?'READY':'ENGINE OFF',422,177,38)
      text(d.km.toFixed(1)+' km',422,258,36)
    }
    Object.assign(data,{clock,night,x,z,face:w.face,speed,rpm,ratio:d.ratio,gear:d.gear,running:d.running,mapped})
    map.needsUpdate=true
  }
}

function instruments(K){
  // Studio.apply also invokes this callback, using its own flash phase.
  // Defer it to the post-physics pass so indicators and audio stay in sync.
  const paint=K.setSpeed
  K.setSpeed=()=>{}
  const dial=K.dial,map=dial.map,g=map.image.getContext('2d'),info={}
  let lastSpeed,mask
  return (d,clock,night,warning)=>{
    const speed=Math.round(Math.abs(d.speed)*3.6)
    const turn=d.flash?d.turn:'off',odo=Math.floor(d.km)
    if(speed===lastSpeed&&turn===mask&&info.clock===clock&&info.night===night&&info.gear===d.gear&&
       info.warning===warning&&info.highBeam===d.beam&&info.odometer===odo)return
    lastSpeed=speed;mask=turn
    Object.assign(info,{clock,night,gear:d.gear,warning,highBeam:d.beam,odometer:odo})
    paint(speed,night,d.turn,d.flash,info)
    // Reserved space between the Studio turn indicators, in its 780x276
    // logical coordinate system. The original resolution is not changed.
    g.save()
    g.fillStyle=night?'#c7e0ff':'#f8fbff'
    g.font='bold 40px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle'
    g.fillText(clock,393,48)
    g.restore()
    dial.userData.readout.warning=warning
  }
}

// Call once between VehicleLibrary.fromGLB and VehicleLibrary.combine.
// update() follows studio.apply, which retains the original steering,
// four-wheel rotation, wiper sweep/park and dashboard lighting mechanisms.
export function createCockpit(studio){
  const {model,K}=studio
  const levers=[],gas=[],brake=[]
  let nav,selector,hazard,reverse
  model.traverse(o=>{
    if(!o.isMesh)return
    const n=part(o)
    if(n==='Navigation map')nav=o
    if(n==='PRNDB')selector=o
    if(n==='Mirror'||n==='Interior mirror')o.userData.control=true
    if(n==='Gear lever'||n==='Gear grip'||n==='Shift release')levers.push(o)
    if(n==='Pedal'||n==='Pedal grip'||n==='Pedal shaft')(o.position.x>.4?gas:brake).push(o)
    if(n==='Triangle'&&part(o.parent)==='Navigation'){
      hazard??=o.material.clone()
      o.material=hazard
    }
    // Lower, clear optic only. Its chrome was shared with bodywork.
    if(n==='Rear optic'&&o.material.name==='Machined aluminium'){
      reverse??=o.material.clone()
      o.material=reverse
      reverse.emissive.setHex(0xffffff)
    }
  })
  if(!nav||!selector||!gas.length||!brake.length||!levers.length)
    throw new Error('DURVAN: detailed Studio cabin controls required before batching')
  const accelerator=pivot(gas,'Accelerator',.477,.81,-1.122)
  const pedal=pivot(brake,'FootBrake',.358,.81,-1.122)
  const lever=pivot(levers,'ATSelector',.091,-.038,.131)
  const display=headUnit(nav),strip=rangeStrip(selector),cluster=instruments(K)
  const controls={accelerator,pedal,lever,nav,selector,hazard,reverse}
  const update=({drive:d,clock,night,dt,walker})=>{
    accelerator.rotation.x=.18*d.gas
    pedal.rotation.x=.24*d.brake
    // Move down the slotted guide in ~20 mm detents, easing on changes.
    const target=-.009-.020*ranges.indexOf(d.gear)
    lever.position.y+=(target-lever.position.y)*(-Math.expm1(-25*dt))
    const flashing=d.flash&&d.turn==='hazard'
    K.setLight('left',flashing||(d.flash&&d.turn==='left'))
    K.setLight('right',flashing||(d.flash&&d.turn==='right'))
    K.setLight('drl',d.running)
    K.setLight('head',night||d.beam)
    K.setLight('tail',night||d.beam||d.braking)
    K.setLight('brake',d.braking)
    for(const m of K.lights.head??[])if(d.beam)m.emissiveIntensity=m.userData.strength*1.45
    for(const m of K.lights.cabin??[])m.emissiveIntensity=night?.12:0
    for(const m of K.lights.display??[])m.emissiveIntensity=m.userData.strength*(night?.68:.18)
    if(hazard)hazard.emissiveIntensity=flashing?2:night?.24:.06
    if(reverse)reverse.emissiveIntensity=d.gear==='R'&&d.running?2.7:0
    cluster(d,clock,night,!d.running||d.gear==='P'||!!d.warning)
    strip(d.gear,night)
    display(d,clock,night,dt,walker)
  }
  update.controls=controls
  return update
}
