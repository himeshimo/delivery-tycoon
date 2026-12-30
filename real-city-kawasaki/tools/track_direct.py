"""Join the upstream branching track renderer to the existing Kawasaki bridges."""
from __future__ import annotations


def bridge(source: str) -> str:
    """Read app/rails.js locally and emit app/track-adapter.js."""
    source = source.replace("\r\n", "\n")

    def part(start: str, end: str) -> str:
        if source.count(start) != 1:
            raise ValueError(f"Unexpected rails.js section {start}. Check the track bridge.")
        a = source.index(start)
        return source[a:source.index(end, a)]

    def adjust(text: str, before: str, after: str) -> str:
        if text.count(before) != 1:
            raise ValueError(f"Unexpected rails.js expression {before}. Check the track bridge.")
        return text.replace(before, after)

    body = part("export class Rails {", "          along(b, pts, 2.15, -2.15")
    # Ground in the legacy terrain is only 20 cm below the rail head.
    body = adjust(body, "-0.2 - under", "-0.155 - under")
    ballast = part("          const sides = high", "    // 高架の柱")
    ballast = adjust(ballast, "-0.25, 0,", "-0.18, 0,")
    poles = part("    this.junctions = junctions;", "    for (const p of portals)")
    poles = adjust(poles, "top + 6.7", "top + 7")
    return "\n".join((
        '''import { Builder } from "./scenery.js";
import { Catenary, mast, beam } from "./catenary.js";
import { Clearance } from "./clear.js";
import { BROAD, Junctions } from "./turnouts.js";
import { DEEP } from "./water.js";
''',
        part("const GROUND =", "function besides("),
        part("function corbel(", "function portal("),
        body,
        "        } else {",
        ballast,
        part("    // ガードレールと転てつ機", "    for (const hall of platforms)"),
        poles,
        '''    // The map supplies pairs of outer posts. Keep the original truss in
    // the local track frame, then bend it onto the endpoints that passed clearance.
    const placed = new Map(this.masts.map(p => [p.x + "," + p.z, p]));
    for (let i = 0; i < poles.length; i += 2) {
      const pair = poles.slice(i, i + 2).map(([x,,z]) => placed.get(x + "," + z));
      const [a,b] = pair;
      if (!a || !b) continue;
      const dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz);
      const local = new Builder();
      beam(local, {left:length, right:0, arms:[]}, 0);
      const frame = {at:() => ({x:a.x, z:a.z, h:(a.y+b.y)/2, g:a.y}), angle:() => Math.atan2(-dz,dx)};
      cell(a.x,a.z).take(local.bend(frame,0,{x:0,z:0},true));
    }''',
        part("    for (const c of this.cells.values()) {", "    // 走る列車"),
        '''  }
  update({x,z},sight) {''',
        part("    for (const c of this.cells.values()) c.group.visible =", "    for (const k of this.kinds.values())"),
        '''  }
}

export function bindTrack(world, tracks, level, poles, terrain, tile = null) {
  // All OSM ways are real 3-D centre lines. Feed them together through the
  // arbitrary-track branch of Clearance and Catenary, including the JR line.
  const route = {end:-3}, lines = {sidings:[], settle(){}};
  const clear = new Clearance(route,lines,tracks);
  // Use upstream's standard-gauge index for every broad track in a regional tile.
  const rides = tile ? {keikyu:{sides:tile.broad}} : {};
  const rails = new Rails(world,{tracks,level,poles,paths:[],rides},clear,{at:()=>false},terrain);
  if (tile) return rails.steps;
  for (const step of rails.steps) { /* this local extract fits into the startup pass */ }
  const wire = new Catenary(world,{route,lines},rails);
  return {rails,wire};
}
''',
    ))
