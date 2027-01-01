// Run from any directory. Arguments are the studio root and the folder for local QA captures.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

function setupInspector() {
  const unitByLod = [false,true].map(low => TransitModels.bus(low));
  const renderer = new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(880,470);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new THREE.Scene(), sky = TransitLighting(renderer,scene);
  const sun = new THREE.DirectionalLight(0xffe7c5,2.3);
  sun.position.set(-8,12,-8);
  const hemi = new THREE.HemisphereLight(0xf3f8ff,0x998d79,.84);
  scene.add(sun,hemi);
  const camera = new THREE.PerspectiveCamera(42,880/470,.04,250);
  const cameraViews = {
    front:[[.27,2.68,-8.43],[0,2.67,-5.62],30],
    side:[[-4.14,2.37,1.88],[-1.21,2.22,2.26],30],
    rear:[[.59,2.43,7.94],[0,2.357,5.559],30],
    monitor:[[-.17,1.91,-2.73],[-.15,2.33,-4.12],42],
    button:[[-.63,1.30,.86],[.994,1.18,.813],16]
  };
  window.inspectBus = function inspectBus(index) {
    const unit=unitByLod[index], root=unit.root;
    const find = name => root.getObjectByName(name);
    const names=['Front_Destination','Side_Destination','Rear_Destination','Cabin_Information','Cabin_Stop_Indicator'];
    const versions=()=>names.map(n=>find(n).children.find(o=>o.material?.name===n+'_Face').material.map.version);
    function check(ok,hint){if(!ok)throw new Error(`${index?'lite':'high'}: ${hint}`);}
    const service={routeNumber:'07',via:['南口','地域センター','高校前','図書館前'],destination:'駅東口',destinationEn:'EAST GATE',
      currentStop:'中央',nextStop:'高校前',nextStopEn:'HIGH SCHOOL',fare:220};
    const state={busService:service,time:0,stopRequested:true,pressedStopButton:'Stop_Request_02'};
    const original=versions();unit.update(state);const changed=versions();
    check(changed.every((v,i)=>v>original[i]),'all four screens and the request lamp must change');
    for(let i=0;i<12;i++)unit.update(state);
    check(versions().every((v,i)=>v===changed[i]),'unchanged pixels must not upload again');
    for(const n of names.slice(0,3)){
      const fields=find(n).userData.content;
      check(fields.routeNumber==='07'&&fields.destination==='駅東口',n+' route fields');
    }
    check(find('Cabin_Information').userData.content.nextStop==='高校前','next-stop field');
    check(find('Cabin_Stop_Indicator').userData.active,'request lamp on');
    check(find('Stop_Request_02_Key').position.z<find('Stop_Request_03_Key').position.z,'selected key travel');
    unit.update({...state,busService:{...service,nextStop:'図書館前'}});
    const next=versions();check(next[3]>changed[3]&&[0,1,2,4].every(i=>next[i]===changed[i]),'next stop changes only the saloon display');
    unit.update({...state,time:5.1});
    check(find('Side_Destination').userData.content.via[0]==='図書館前','additional via page');
    unit.update({...state,stopRequested:false,pressedStopButton:''});
    check(!find('Cabin_Stop_Indicator').userData.active,'request lamp reset');
    check(find('Stop_Request_02_Key').position.z===find('Stop_Request_03_Key').position.z,'key released');
    const controls=[];root.updateMatrixWorld(true);
    root.traverse(o=>{if(o.userData.role==='stopRequest')controls.push(o);});
    check(controls.length===9&&unit.meta.stopButtons.length===9,'physical control count');
    check(find('Stop_Request_01').userData.accessible,'wheelchair bay button');
    const ray=new THREE.Raycaster();
    for(const node of controls){
      const eye=node.localToWorld(new THREE.Vector3(0,-.014,.20));
      const target=node.localToWorld(new THREE.Vector3(0,-.014,.050));
      ray.set(eye,target.sub(eye).normalize());
      const hit=ray.intersectObject(root,true)[0];let part=hit?.object;
      while(part&&part!==node)part=part.parent;
      check(part===node,node.name+' has unobstructed hit geometry');
    }
    return {lod:index?'lite':'high',arbitraryRoute:service,screenUploads:{original,changed,next},unchangedFrames:12,
      fourthVia:'図書館前',buttons:controls.map(n=>n.name).sort(),wheelchairControl:'Stop_Request_01',
      raycastHits:controls.length,selectedKeyTravel:true,requestLampLatchedAndReset:true,sideMount:find('Side_Destination').position.toArray()};
  };
  window.busSignFrame = function frame({index,night,view}) {
    const vehicle=unitByLod[index];scene.remove(...unitByLod.map(u=>u.root));scene.add(vehicle.root);
    sky.apply(night);sun.intensity=night?.13:2.3;hemi.intensity=night?.25:.84;
    vehicle.update({stopRequested:night,lights:night,busService:{routeNumber:'60',via:['幸福','愛国'],destination:'帯広駅',
      destinationEn:'OBIHIRO ST.',nextStop:'幸福',nextStopEn:'KOFUKU',fares:[{ticket:1,amount:300},{ticket:2,amount:250},{ticket:3,amount:200}]}});
    const [eye,target,fov]=cameraViews[view];camera.position.fromArray(eye);camera.lookAt(...target);
    camera.fov=fov;camera.updateProjectionMatrix();renderer.render(scene,camera);
    return renderer.domElement.toDataURL('image/png').split(',')[1];
  };
  return cameraViews;
}

async function main(){
  const [source,out]=process.argv.slice(2);
  if(!source||!out)throw new Error('Usage: node bus-signs-test.cjs <studio-folder> <output-folder>');
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.VS_BROWSER_CHANNEL||'msedge',headless:true});
  const log={browser:browser.version(),offline:true,viewport:[880,470],models:[],images:{},requests:[],errors:[]};
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1100,height:660},deviceScaleFactor:1});
    page.on('request',r=>{if(/^https?:/i.test(r.url()))log.requests.push(r.url());});
    page.on('pageerror',e=>log.errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(source,'Library.html')).href);
    await page.waitForFunction(()=>typeof TransitStudio==='object');
    log.views=await page.evaluate(setupInspector);
    for(const index of [0,1]){
      log.models.push(await page.evaluate(i=>inspectBus(i),index));
      for(const night of [false,true])for(const view of Object.keys(log.views)){
        const raw=await page.evaluate(args=>busSignFrame(args),{index,night,view});
        const bytes=Buffer.from(raw,'base64'),name=`${index?'lite':'high'}-${night?'night':'day'}-${view}.png`;
        fs.writeFileSync(path.join(out,name),bytes);
        log.images[name]=createHash('sha256').update(bytes).digest('hex');
      }
    }
    if(log.errors.length||log.requests.length)throw new Error(JSON.stringify({errors:log.errors,requests:log.requests}));
    fs.writeFileSync(path.join(out,'bus-signs.json'),JSON.stringify(log,null,2)+'\n');
    console.log(`${log.models.length} LODs, ${Object.keys(log.images).length} views, offline checks passed.`);
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
