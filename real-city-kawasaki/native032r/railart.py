"""Bind the prepared station art and existing native station geometry in an R copy."""
from pathlib import Path
import re
import shutil

HERE = Path(__file__).resolve().parent


def replace(source, old, new, count=1):
    if source.count(old) != count:
        raise ValueError(f"Unexpected railway face anchor: {old[:70]}")
    return source.replace(old, new)


def integrate(d):
    app = Path(d) / "app"
    if app.resolve() == (HERE.parent / "work/native032/fused/app").resolve():
        raise ValueError("Build the rail changes in a separate 0.3.2-R output")
    files = {}
    for name in ("station-art.js", "stations.js", "noborito-inside.js", "yuen.js"):
        files[name] = (app / name).read_text(encoding="utf8")

    # The north mask must stay black also when the native night update is applied.
    # Neither south's alternate ink nor its halo is touched.
    art = replace(files["station-art.js"], "return {mount,ready}",
                  "return {mount,ready,logoSource:key=>assets[key].im}")
    files["station-art.js"] = replace(art, "if(key==='odYuen'){",
        "if(key==='odNorth'){m.color.setHex(0);side=0x101010}else if(key==='odYuen'){")

    stations = replace(files["stations.js"], "SIGN, stationSign }", "SIGN, stationSign, NAMES as railNames }")
    for a, b, way in [("before", "next", "right"), ("next", "before", "left")]:
        args = f'station.name, {a}, {b}, "{way}", look'
        stations = replace(stations, f'own(draw({args}))', f'own(stationFace(draw,{args},railNames))')
    files["stations.js"] = 'import {stationFace} from "./rail-kawasaki.mjs";\n' + stations

    inside = files["noborito-inside.js"]
    for anchor, key in [('南武線　改札口', 'jrEntry'), ('生田緑地口　小田急線', 'jrExit')]:
        # Match the existing gate span only. Keep the station's dimension and facing.
        pattern = r'board\(\[\["[a-z]+", "' + anchor + r'"[^\n]*?, w - 1\.2, 0\.74, [^)]*\)'
        inside, found = re.subn(pattern, f'gateFace(panel,"{key}",w - 1.2,0.74)', inside)
        if found != 1:
            raise ValueError(f'Unexpected gate count: {anchor} / {found}')
    inside = replace(inside, "board(parts, w, 0.72, base, ink)",
                    'gateFace(panel,parts===OUTER?"odEntry":"odExit",w,0.72)')
    inside = replace(inside, 'board([["up", `${number}　${to}`, latin]], 3.2, 0.48, BLUE, "#ffffff")',
                    'trackFace(panel,number,to,latin)', 2)
    files["noborito-inside.js"] = 'import {gateFace,trackFace} from "./rail-kawasaki.mjs";\n' + inside

    yuen = files["yuen.js"]
    for exit_name, english, arrow in [('北口','North Exit','left'),('南口','South Exit','right')]:
        yuen = replace(yuen, f'board([["{arrow}", "{exit_name}", "{english}"]], 1.9, 0.4)',
                       f'footbridge(panel,"{exit_name}","{arrow}")')
        yuen = replace(yuen, f'EXIT("up", "{exit_name}")', f'footbridge(panel,"{exit_name}","up")',2)
    files["yuen.js"] = 'import {footbridge} from "./rail-kawasaki.mjs";\n' + yuen

    for name, body in files.items():
        (app / name).write_text(body, encoding="utf8", newline="\n")
    for name in ("rail-signs.mjs", "rail-jre.mjs", "rail-odakyu.mjs", "rail-kawasaki.mjs"):
        shutil.copyfile(HERE / name, app / name)
