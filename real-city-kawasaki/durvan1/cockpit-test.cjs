// Usage: node durvan1/cockpit-test.cjs <city> [DURVAN.glb]
// Use the staged city directory, or a compatible Studio runtime and source
// vehicle file. Local files only. No server, game data or player profile.
const {chromium}=require('playwright'),fs=require('node:fs')
async function verify(){
const [city,glb]=process.argv.slice(2)
if(!city)throw Error('Supply path to city directory')
const a=city+'/app'
const browser=await chromium.launch({headless:true,channel:process.env.DURVAN_BROWSER||'msedge',args:['--disable-background-networking']})
try{
 for(const path of [a+'/vehicle/studio.js',glb||a+'/vehicle/DURVAN.glb'])fs.accessSync(path)
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log(String(e)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 const files={
 '/studio.js':a+'/vehicle/studio.js',
 '/cockpit.js':__dirname+'/cockpit.js',
 '/three.js':a+'/../vendor/three.module.js',
 '/loaders/GLTFLoader.js':a+'/../vendor/jsm/loaders/GLTFLoader.js',
 '/utils/BufferGeometryUtils.js':a+'/../vendor/jsm/utils/BufferGeometryUtils.js',
 '/DURVAN.glb':glb||a+'/vehicle/DURVAN.glb'
 }
 await page.route('**/*',route=>{
    const {pathname:p,host}=new URL(route.request().url())
    if(host!=='durvan.test')return route.abort()
    if(p==='/')return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three.js"}}</script>'})
    if(files[p])return route.fulfill({body:fs.readFileSync(files[p]),contentType:p.endsWith('.js')?'application/javascript':'application/octet-stream'})
    return route.abort()
 })
 await page.goto('http://durvan.test/')
 console.log(await page.evaluate(async()=>{
 const {VehicleLibrary}=await import('/studio.js')
 const {GLTFLoader}=await import('/loaders/GLTFLoader.js')
 const {createCockpit}=await import('/cockpit.js')
 const gltf=await new GLTFLoader().loadAsync('/DURVAN.glb'),studio=VehicleLibrary.fromGLB(gltf)
 const count=()=>{let count=0,tri=0,m=0;studio.model.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index||o.geometry.attributes.position).count/3;if(/mirror/i.test(o.material.name))m++}});return {count,tri,m}}
 const start=count(),update=createCockpit(studio);VehicleLibrary.combine(studio.model)
 const merged=count()
 if(start.tri!==merged.tri||start.m!==merged.m)throw Error('lost geometry')
 const {pedal,lever,accelerator,nav,selector,reverse,hazard}=update.controls
 for(const part of [pedal,lever,accelerator,nav,selector]){
   if(!part.parent||(!part.isMesh&&!part.children.length))throw Error('lost control '+part.name)
 }
 const drive={gas:.8,brake:.6,ratio:1,turn:'hazard',gear:'R',speed:-4,flash:true,running:true,beam:true,spec:{sound:{red:6550}},rpm:2900,km:10.2,wiper:true}
 const paper=document.createElement('canvas');paper.width=paper.height=280
 const walker={at:{x:0,z:0},face:1,rcCockpitMap:{scale:.55,ratio:1,span:500,paper,drawn:{x:0,z:0}}}
 const tick=(d,night,t=.16)=>{
    studio.apply({speed:d.speed*3.6,signal:d.turn,highBeam:d.beam,steer:15,brake:true,night,wiper:d.wiper},t)
    update({drive:d,walker,clock:'16:34',night,dt:t})
    return {read:studio.K.dial.userData.readout,display:{...nav.userData.display},selectorY:lever.position.y,gas:accelerator.rotation.x,brake:pedal.rotation.x,reverse:reverse.emissiveIntensity,hazard:hazard.emissiveIntensity,l:studio.K.lights.left[0].emissiveIntensity,r:studio.K.lights.right[0].emissiveIntensity,steering:studio.axles.SteeringWheel.node.rotation.z,wiper:studio.axles.WiperR.node.rotation.z}
 }
 const first=tick(drive,false)
 if(first.read.speed!==14||!first.read.left||!first.read.right||!first.reverse||!first.l||!first.r||!first.display.mapped||!first.wiper)throw Error('reverse/flash '+JSON.stringify(first))
 const neutral=tick({...drive,gear:'N',turn:'left',speed:0,gas:0,beam:false},false,.3)
 const forward=tick({...drive,gear:'D',turn:'right',speed:15,brake:0,beam:false},false,.3)
 if(!neutral.l||neutral.r||forward.l||!forward.r||forward.reverse||neutral.reverse||
    neutral.selectorY<=forward.selectorY||neutral.selectorY>=first.selectorY||forward.read.speed!==54||
    neutral.gas||forward.brake||!first.gas||!first.brake||!first.hazard||!first.steering||
    !first.read.blue||forward.read.blue||forward.read.clock!=='16:34')throw Error('indicator, speed, pedal or selector')
 const parked={...drive,gas:0,brake:0,running:false,speed:0,gear:'P',flash:false,beam:false,wiper:false,turn:'off'}
 walker.rcCockpitMap=null
 const last=tick(parked,true,1)
 if(last.read.left||last.read.right||!last.read.warning||last.reverse||last.brake||last.gas||last.l||last.r||last.wiper||last.display.mapped||last.selectorY<=first.selectorY)throw Error('park '+JSON.stringify(last))
 const t0=studio.K.dial.map.version,v0=nav.material.map.version
 for(let n=0;n<500;n++)tick(parked,true,.016)
 if(t0!==studio.K.dial.map.version||v0!==nav.material.map.version)throw Error('extra uploads')
 return {start,merged,first,last,ranges:[last,first,neutral,forward].map(row=>[row.read.gear,row.selectorY]),idleSteps:500}
 }))
}finally{await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
