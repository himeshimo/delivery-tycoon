"""Rejoin the east-side PLATEAU facades and the approved station traffic plan to 031."""
from pathlib import Path
import json
import shutil

here = Path(__file__).resolve().parent
rc = here.parent


def read(path):
    return path.read_text(encoding="utf-8-sig")


def write(path, value):
    path.write_text(value, encoding="utf8", newline="\n")


def replace(text, needle, value):
    if text.count(needle) != 1:
        raise ValueError("Unexpected Noborito plaza anchor " + needle[:72])
    return text.replace(needle, value)


def integrate(main, page, d):
    app = d / "app"
    buildings = json.loads(read(rc / "data/plateau.json"))["buildings"]
    rings = {i: buildings[i][:2] for i in (7009, 7051, 5880)}
    data = replace(read(here / "plaza-data.js"), "/*RC_PLAZA_FOOTPRINTS*/{}",
                   json.dumps(rings, separators=(',', ':')))
    write(app / "rc-plaza-data.js", data)
    shutil.copyfile(here / "plaza-district.js", app / "plaza-district.js")

    # The coordinate system is shared with all surrounding code. Keep original chunk indexes,
    # heights, track clearance, ground, LOD and road graph topology.
    path = app / "route.js"
    route = replace(read(path), "  return { route: new Route({ ...route, g: head.g }), buildings,",
                    """  const axis = new Route({ ...route, g: head.g });
  alignPlaza(axis,buildings,roads,traffic);
  return { route: axis, buildings,""")
    write(path, 'import {alignPlaza} from "./rc-plaza-data.js";\n' + route)
    path = app / "cars.js"
    cars = replace(read(path), "lane.deck = deck;", "lane.deck = deck; lane.rcApron = edges[id].rcApron;")
    write(path, replace(cars, "this.terrain.at(...p) + GROUND, nose = level(f)",
                        "this.terrain.at(...p) + GROUND + (lane.rcApron?.(p) ?? 0), nose = level(f)"))
    path = app / "scenery.js"
    write(path, replace(read(path), "faces: facing(ring, look.kind), front });",
                        "faces: facing(ring, look.kind), front: list[index].rcFacade ? null : front });"))

    # Use the existing commercial sign atlas, facade meshes and above-shop equipment.
    # Their common datum is sampled from native Terrain, not from a second ground mesh.
    facade = replace(read(rc / "plaza-shops.js"), "solid=new T.MeshLambertMaterial()",
                     "solid=new T.MeshStandardMaterial({roughness:.76,metalness:.06})")
    facade = replace(facade, "body.castShadow=false;body.receiveShadow=false;",
                     "body.castShadow=true;body.receiveShadow=true;")
    write(app / "plaza-shops.js", facade)
    vehicle = read(rc / "plaza-vehicles.js").split(" function create({T,scene,plaza})")[0]
    vehicle = replace(vehicle, "new T.MeshLambertMaterial(opts)",
                      "new T.MeshStandardMaterial({...opts,roughness:.59,metalness:.13})")
    write(app / "plaza-vehicles.js", vehicle+" return {model};\n})();\n")
    page = replace(page, '</head>', '<script src="app/plaza-shops.js"></script>\n'
                   '<script src="app/plaza-vehicles.js"></script>\n</head>')

    # The native 031 island arrangement is retained. Leaves and the low planters receive
    # the same sunlight as the rest of the street, rather than the old unlit colour.
    path = app / "plaza-garden.js"
    garden = replace(read(path), "new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})];",
                     "new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})];")
    garden = replace(garden, "m.castShadow=k===0;m.receiveShadow=k===0;",
                     "m.castShadow=m.receiveShadow=k===0||k===3;")
    write(path, garden)

    main = replace(main, "const lots = await stage(0.17,", "land.rcFleet=fleet;\nconst lots = await stage(0.17,")
    path = app / "signs-native.js"
    location = replace(read(path),
                       "  lifetime(station,scene,night=>garden.update(night,true,{position:{x:125,z:-484}}));",
                       """  const shops = district.shops(scene,H);
  lifetime(station,scene,night=>{
    garden.update(night,true,{position:{x:125,z:-484}});
    shops.update(night,true);
  });
  // Keep the taxi's shared material out of the station-local disposal list.
  district.atRank(station,scene,road,land.rcFleet);""")
    write(path, 'import * as district from "./plaza-district.js";\n' + location)
    return main, page
