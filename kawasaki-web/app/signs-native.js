import * as district from "./plaza-district.js";
// Re-use the raised letters, their real ink masks and the garden layout at native station LOD.
import * as T from "three";
import { detail, TERRAIN, ROUGH, PHOTOS } from "./surface.js?v=90";

const {StationArt, PlazaRoad, PlazaGarden} = window;
await StationArt.ready;

function lifetime(station, root, update) {
  window.rcAdopt?.(root);
  const refresh = () => update(Boolean(window.rcNight));
  const materials = new Set(), maps = new Set();
  root.traverse(o => {
    if (!o.material) return;
    materials.add(o.material);
    if (o.material.map) maps.add(o.material.map);
  });
  refresh();
  window.addEventListener("rc-light", refresh);
  station.addEventListener("removed", function release() {
    station.removeEventListener("removed", release);
    window.removeEventListener("rc-light", refresh);
    // Native scenery.dispose handles geometry. The two inks of a switched sign need disposal.
    update(true);
    for (const m of materials) {
      if (m.map) maps.add(m.map);
      m.dispose();
    }
    for (const map of maps) map.dispose();
  });
}

export function rcBoard(station, key, width, height) {
  const root = new T.Group(), sides = new Map();
  root.name = "川崎 / " + key;
  const art = StationArt.mount(T, p=>p, (color, q) => {
    if (!sides.has(color)) sides.set(color, []);
    const p = sides.get(color);
    for (const i of [0,1,2,0,2,3]) p.push(...q[i]);
  });
  const f = (x,v,h) => [x,h,-v];
  const plate = (name,depth=0,edge=0x34353a,shade=0,offset=0) =>
    art.panel(root,f,name,0,-offset,0,width,height,depth,edge,shade);
  switch (key) {
    case "jrWall":
      art.panel(root,f,"stone",0,0,0,width+.62,height+.54);
      plate(key,.088,0x3c3531,.143,.008);
      break;
    case "odGlass": plate(key,.035,0x4c5052,.009); break;
    case "odNorth": plate(key,.042,0x353943,-.057); break;
    case "odYuen": plate(key,.079,0x414857); break;
    case "jrGableBase":
      plate(key);
      plate("jrGableType",.026,0x393d44,-.018,.007);
      break;
    default: throw new Error("Unknown station sign " + key);
  }
  for (const [color,p] of sides) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.59,metalness:.25}));
    mesh.name = "小口 / "+key;
    mesh.castShadow = true;
    root.add(mesh);
  }
  lifetime(station,root,art.update);
  return root;
}

// The surveyed Kawasaki drawing uses east/north coordinates. The native world uses east/south.
// Use the same ellipsoid scale as tools/region03.py. Translation is relative to the station.
export function rcPlaza(station, land, origin, route, middle) {
  const sx = 1/.9992113793544003, sz = 1/.9999930320398419;
  const scene = new T.Group();
  scene.position.set(-9195.494*sx-origin.x,0,-6767.95*sz-origin.z);
  scene.scale.set(sx,1,sz);
  scene.name = "川崎 / 生田緑地口";
  // Blend just the raised walking strip into the JR stair slab, 9 cm above native grade.
  // The underside of the Kawasaki paving overlaps the slab by 14 mm to avoid flicker.
  const angle = route.angle(middle), sin = Math.sin(angle), cos = Math.cos(angle);
  const H = (x,y) => {
    const X = (x-9195.494)*sx, Z = (-6767.95-y)*sz;
    const dx = X-origin.x, dz = Z-origin.z;
    const u = cos*dx-sin*dz, v = sin*dx+cos*dz;
    const grade = land.terrain.at(X,Z)-.6;
    const d = Math.max(0,-27.5-u,u+16,-21-v,v-8.5);
    if (d>=4) return grade;
    const edge = route.at(middle+v).g-.6+.09-.014-.036-.14;
    return edge+(grade-edge)*d/4;
  };
  const road = PlazaRoad.create({T,scene,H});
  const paving = road.group.children[0];
  const geo = paving.geometry;
  geo.setAttribute("foot",new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
  // Use the native photograph/normal sampler within the footprint of the approved circulation
  // diagram. Keep the bright concrete, drop-off markings, islands and tactile paving legible.
  const original = paving.material;
  paving.material = detail(new T.MeshStandardMaterial({map:original.map,roughness:.85,side:T.DoubleSide}),
    "rc-station-apron", {
      pars:TERRAIN, bump:ROUGH, uniforms:PHOTOS,
      paint:"vec3 aggregateRC = tarmac(local.xz, vViewPosition.z); diffuseColor.rgb *= clamp(vec3(0.82)+aggregateRC*1.55,vec3(0.76),vec3(1.24));"
    });
  original.dispose();
  const garden = PlazaGarden.create({T,scene,road,H});
  // Scenery owns the station's draw distance, so no second camera culling in RC coordinates.
  const shops = district.shops(scene,H);
  lifetime(station,scene,night=>{
    garden.update(night,true,{position:{x:125,z:-484}});
    shops.update(night,true);
  });
  // Keep the taxi's shared material out of the station-local disposal list.
  district.atRank(station,scene,road,land.rcFleet);
  station.add(scene);
  return road;
}
