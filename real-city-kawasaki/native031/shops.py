"""Join Kawasaki's approved undercroft to the native Odakyu Noborito station.
Personal build only. Work from the pinned source on each invocation, never in place in Git.
"""
from pathlib import Path
import json

here = Path(__file__).resolve().parent
rc = here.parent


def read(path):
    return path.read_text(encoding="utf-8-sig")


def write(path, value):
    path.write_text(value, encoding="utf8", newline="\n")


def splice(s, start, end, replacement=""):
    """Keep the end marker. Refuse to guess if upstream sections move/disappear."""
    if s.count(start) != 1:
        raise ValueError(f"shop section not unique: {start}")
    i = s.index(start)
    return s[:i] + replacement + s[s.index(end, i + len(start)):]


def single(s, a, b):
    if s.count(a) != 1:
        raise ValueError(f"shop anchor not unique: {a}")
    return s.replace(a, b)


def passage():
    # Preserve the original store interiors, five doors, six risers and transverse
    # passage. Omit the old map/eye sampler and its duplicate upper station.
    s = read(rc / "passage.js")
    s = splice(s, "window.NoboritoPassage=(()=>{", " const {PI", "export function createPassage(){\n")
    s = splice(s, " // Inverse local", " const clamp=", """
 const street=20.27,E=0,N=0,c=1,s=0,from=(u,v,h)=>[u,v,h];
 const obj={mount};
""")
    s = splice(s, " const stairH=", " function mount(")
    s = single(s, " function mount(", " function* mount(")
    s = splice(s, "  const target=", "  const incline=")
    s = splice(s, "  const floor=", "  obj.doors=")
    s = splice(s, "  const route=", "  obj.update=night")
    s = splice(s, "  // Lap the original terrain", "  for(let i=-10;i<=10;i++)box(f,i,-5.897")
    s = splice(s, "  // Close off the rising shaft", "  box(f,-6.9,-4.11")
    s = splice(s, "  box(f,axis,-3.195", "  decal(leftWall,-1.463")
    s = splice(s, "  // Stair and up escalator,", "  // w32695400")
    s = splice(s, "  // Upper concourse fascia", "  // Warm pools")
    s = single(s, "})();", "}")
    # Keep the west lightbox at the original street position, not inside
    # the station. Extend its approach by the same 7.18 m as the shop offset.
    s = single(s, "mapFrame(-12.65+y,10-x-.102*y,h+1.013)", "mapFrame(-19.83+y,10-x-.102*y,h+retail)")
    s = single(s, "const spine=[[-12.71", "const spine=[[-26.4,10.65],[-19.83,10],[-12.71")
    s = single(s, "const yellowLine=[[-12.71", "const yellowLine=[[-26.4,10.65],[-19.83,10],[-12.71")
    s = s.replace("[18.4,6.52],[24.49,5.90],[32.12,5.12],[35.7,4.78]", "[18.4,6.52],[20.3,6.33]")
    s = s.replace("[19.34,6.36],[22.5,6.1],[24.49,5.90],[32.12,5.12],[35.7,4.78]", "[19.34,6.36],[20.3,6.33]")
    s = splice(s, "   if(u===24){", "  // Longitudinal canopy", "  }\n")
    s = single(s, "16.12,20.4,24,27.71,31.69,35.5", "16.12")
    s = single(s, "axis+1.837,35.58", "axis+1.837,16.5")
    s = single(s, "  // Crossing approach,", """
  // Between the transverse path and the plaza side of the cafe, the old DEM
  // supplied the floor. Bridge the two paving grids at the matching lip here.
  for(let u=11.625;u<17;u+=.375) for(let v=8.6;v<23.1;v+=.5){
    const corner=(a,b)=>from(a,b,flush(a,roomV(b))-.016);
    face(0x99958d,[corner(u,v),corner(u+.375,v),corner(u+.375,v+.5),corner(u,v+.5)],1);
  }
  // Portal extension. End the side walls outside the walking and guide strips.
  box(mapFrame,-14.55,10,3.55,6.73,5.73,.52,0x93938c);
  for(const side of [-1,1])
    box(mapFrame,-14.42,10+side*2.58,-.44,5.74,.23,4.2,0xbabab4);
  for(const x of [-16.2,-13.65]){
    box(mapFrame,x,10,3.48,.42,5.22,.35,0x92918b,1);
    box(mapFrame,x,10,3.44,.164,1.43,.044,0xfff5d5,2);
  }
  // Crossing approach,""")
    # Break the long build between independent detailing passes.
    for anchor in ["  // Illuminated menu", "  // Yoshinoya. Metal", "  // Ground-floor sleeve",
                   "  // Street side of the stairwell", "  // Opposite ③", "  // w32695400"]:
        s = single(s, anchor, "  yield;\n" + anchor)
    return s


def native_street(s):
    # Ascending towards Odawara in RC, away from Odawara in the source.
    # Keep the original flight length, rise, width and generator. Reverse
    # the opening, rail, studs and signs together. Land outside the paid area.
    s = splice(s, "const STALLS =", "const SLAB =")
    s = single(s, "foot: 72.6, head: 58.8", "foot: 55.89, head: 69.69")
    s = single(s, "[DOWN.head, 65.9, -17.42, -13.78]", "[62.59, DOWN.head, -17.42, -13.78]")
    s = splice(s, "  /** 1階。改札の外の広間", "  function* street()", "  // REAL CITY · 小田急マルシェと同じ階段下へ接続\n")
    s = splice(s, "cx = x(), [Z0, Z1]", "    climb(b, { ...DOWN", "cx = x();\n")
    s = splice(s, "    // 穴のまわりの腰壁。下りる口は新宿", "    const [z0, z1, x0, x1] = PIT")
    s = splice(s, "    rail(x1, x1 + 0.12", "    for (const u of [-1, 1]) b.box(cx + u * (half", """
    rail(x1, x1 + 0.12, z0, z1); rail(x0, x1, z0 - 0.12, z0);
    rail(x0 - 0.12, x0, z0, z1);
    dots(cx - half, cx + half, head + 0.3, head + 0.6, LOW);
    guideX(head + 0.75, cx, -11.2, LOW);
""")
    s = single(s, "head + 0.12, 0.05, TOP - LOW - 2.5", "head - 0.12, 0.05, TOP - LOW - 2.5")
    s = single(s, "head + 0.12, [0, -1]);", "head - 0.12, [0, 1]);")
    s = single(s, "foot - 0.4, [0, 1]);", "foot + 0.4, [0, -1]);")
    s = single(s, "foot - 0.4, 0.04, SOLE", "foot + 0.4, 0.04, SOLE")
    s = splice(s, "    // 通路の床。まわりの地面", "  const seam = (z) => 1.41", """
    (town.crowd ??= []).push([-13.07, STREET, 58.3, 0.2], [-12.8, STREET, 54.65, 1.2]);
  }
""")
    # The RC sleeve has its own columns. Retain the others outside its walls.
    s = single(s, "if (!onRoad(x, z) && !(x === -18.2 && z > 64))",
               "if (!onRoad(x, z) && !(x === -18.2 && z > 64) && !(z >= 52 && z <= 70 && (x > -21 || z === 62)))")
    s = single(s, "if (!onRoad(1.6, z)) town.box", "if (z > 70 && !onRoad(1.6, z)) town.box")
    return s


def integrate(main, page, d):
    app = Path(d) / "app"
    detail = read(here / "shops.js")
    kit = read(rc / "stations.js")
    def part(start, end):
        return kit[kit.index(start):kit.index(end, kit.index(start))]
    helpers = (part("  function frame(", "  function start(") +
               part("  function finish(", "  function roundColumn(") +
               part("  function panel(", "  function sign("))
    detail = single(detail, "  // RC_STATION_HELPERS", helpers)
    # Local lettering. Only the Yoshinoya wordmark from the existing atlas is needed.
    lettering = read(rc / "signage.js")
    raw = lettering.split("const source=", 1)[1].split(";", 1)[0]
    lettering = single(lettering, raw, json.dumps({"yoshi": json.loads(raw)["yoshi"]}))
    write(app / "rc-shops.js", detail + "\n" + lettering + "\n" + passage())
    write(app / "noborito-inside.js", native_street(read(app / "noborito-inside.js")))
    path = app / "shops.js"
    loop = "    for (const [kind, x10, z10, a, w, d, n] of data.items) {"
    write(path, single(read(path), loop, loop + """
      if ((kind === "yoshinoya" && x10 === -91462.1 && z10 === -72810.2) ||
          (kind === "starbucks" && x10 === -91406.5 && z10 === -72771)) continue;
"""))
    path = app / "stations.js"
    stations = single(read(path), "      if (done) return;", """      if (done) {
        if (station.around === "登戸 小田急") yield* noboritoArcade(THREE, group, route, middle, origin);
        return;
      }""")
    write(path, 'import { noboritoArcade } from "./rc-shops.js";\n' + stations)
    return main, page
