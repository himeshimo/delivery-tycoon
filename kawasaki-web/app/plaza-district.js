// Local station fixtures are owned by the native station, including their disposal and distance gates.
import * as T from "three";
import {contact, markShape} from "./shade.js?v=90";
import {frontage} from "./rc-plaza-data.js";

export function shops(scene,H) {
  // Match the mean corner elevation used by scenery.realBuildings. Do not average afresh per wall.
  const foundation = ring => {
    let sum=0;
    for(let i=0;i<ring.length;i+=2) sum+=H(ring[i],ring[i+1]);
    return {datum:sum*2/ring.length};
  };
  const block=window.PlazaShops.create({T,scene,H,buildings:frontage,land:{foundation}});
  if(block.counts?.buildings!==3) throw Error("Incomplete Noborito retail frontage");
  block.group.userData.rcCounts=block.counts;
  return block;
}

// The station bus is the Kawasaki-specific model. Regular traffic, including taxis,
// stays in the source Cars system. Reuse its actual fleet meshes and material at the rank.
export function atRank(station,scene,road,fleet) {
  const pitch = (vehicle,u,v,a,b,length,backward) => {
    const p=road.xy(u,v), q=road.xy(u+a,v+b);
    let dx=q[0]-p[0],dy=q[1]-p[1];
    const scale=(backward?-1:1)/Math.hypot(dx,dy);
    dx*=scale;dy*=scale;
    const end=t=>road.grade(p[0]+dx*t,p[1]+dy*t);
    const top=end(length/2), bottom=end(-length/2);
    vehicle.position.set(p[0],(top+bottom)*.5+.006,-p[1]);
    vehicle.rotation.set(-Math.atan2(top-bottom,length),Math.atan2(dx,-dy),0,"YXZ");
    scene.add(vehicle);
  };
  const bus=window.PlazaVehicles.model(T,true);
  bus.name="生田緑地口 / 2番乗り場";
  bus.children[0].castShadow=bus.children[0].receiveShadow=true;
  pitch(bus,1191,855,-.015,1,5.46,true);
  // Shared contact and taxi material must survive station unload.
  bus.add(new T.Mesh(markShape(0,[2.32,9.35]),contact));
  const {levels,size}=fleet.kinds[fleet.index["white-taxi-sedan"]];
  const taxi=new T.Group(), lod=new T.LOD(), paint=new T.Color(0xf2f1e6);
  levels.forEach((geometry,i)=>{
    const model=new T.InstancedMesh(geometry.clone(),fleet.material,1);
    model.setColorAt(0,paint);
    model.castShadow=model.receiveShadow=true;
    lod.addLevel(model,[0,32,130][i]);
  });
  taxi.name="生田緑地口 / タクシー待機列";
  taxi.add(lod,new T.Mesh(markShape(0,[size[0],size[2]]),contact));
  // Like native Shops, use one small physical hull for all LODs.
  const body=new T.Mesh(new T.BoxGeometry(.93*size[0],.92*size[1],.94*size[2]),new T.MeshBasicMaterial());
  body.visible=false;
  body.position.y=size[1]/2;
  taxi.add(body);
  pitch(taxi,1095,497,1,-.25,size[2]*.6,false);
  station.addEventListener("removed",function release(){
    station.removeEventListener("removed",release);
    body.material.dispose();
    for(const {object} of lod.levels) object.dispose();
    for (const o of bus.children) if(o.material!==contact) o.material.dispose();
  });
}
