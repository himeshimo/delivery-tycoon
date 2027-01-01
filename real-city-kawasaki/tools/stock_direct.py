"""Bind an existing local Nambu snapshot to the REAL CITY track coordinates."""
from __future__ import annotations

import re


def bridge(source: str) -> str:
    """Build app/stock-adapter.js from main.js without starting its own application."""
    source = source.replace("\r\n", "\n")

    def original(name: str, calls: tuple[str, ...]) -> str:
        found = re.findall(r"^function " + name + r"\(.*?^\}", source, re.M | re.S)
        if len(found) != 1 or not all(call in found[0] for call in calls):
            raise ValueError(f"Nambu main.js {name} changed. Verify stock bridge before building.")
        return found[0]

    return "\n".join((
        '''import * as THREE from "three";
import { markCars } from "./bake.js";
import { tuneTrain } from "./light.js";
import { JR } from "./stock.js";
import { doorways } from "./gates.js";
import { endLamps, shadow, consist, destination } from "./trains.js";
import { Cabin } from "./cabin.js";
import { DoorHeads } from "./doorheads.js";

export function bindStock({scene, renderer, light, model, id, stock, train, to}) {
  const line = {id, stock, cars: train.carCount};
  const nambu = id === "nambu" ? line : null;
  const way = -1, tilt = new THREE.Euler(0, 0, 0, "YXZ");
  const cabin = new Cabin(scene, [], () => 0);
  let position = train.d;
  function onScreen(distance) {
    const p = train.path.at(distance);
    return new THREE.Vector3(p.x, p.h, -p.y);
  }
''',
        original("tune", ("markCars(", "tuneTrain(", "light.adopt(")),
        original("makeTrain", ("doorways(", "endLamps(", "shadow(", "new DoorHeads(")),
        original("placeCars", ("line.stock", "onScreen(", "node.quaternion")),
        '''
  tune(model, stock);
  let original;
  model.traverse(o => { if (o.isMesh && o.material.name === "display") original = o.material; });
  if (!original) throw new Error(id + " GLB missing display");
  const root = nambu ? model : consist(model, line.cars, material => material);
  makeTrain(line, root, {[way]: destination(original, "各停", to)});
  line.train.turn();
  return {line, way, place(distance) { position = distance; placeCars(); }};
}
''',
    ))
