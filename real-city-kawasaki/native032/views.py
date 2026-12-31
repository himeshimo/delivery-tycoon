"""Extend the assembled 0.3.1 site. The upstream walker remains in charge of mobility."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(file):
    return (HERE / file).read_text(encoding="utf-8-sig")


def replace_once(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f"Camera integration point missing or ambiguous: {before}")
    return text.replace(before, after)


def integrate(main, page, d):
    d = Path(d)
    for file in ("views.js", "views-map.js"):
        (d / "app" / file).write_text(read(file), encoding="utf8")
    (d / "views.css").write_text(read("views.css"), encoding="utf8")
    widget, atlas = read("views.html").split("<!-- atlas -->")
    page = replace_once(page, "</head>", '<link rel="stylesheet" href="views.css">\n</head>')
    page = replace_once(page, '<button id="eye"', '<button id="eye" hidden')
    page = replace_once(page, '<div class="spot">', '<button id="rc-atlas-open" title="広域地図（U）" aria-haspopup="dialog">広域地図 <kbd>U</kbd></button><div class="spot">')
    page = replace_once(page, '<footer><span id="travel">', widget + '<footer><span id="travel">')
    page = replace_once(page, '<span class="brief">', '<span id="rc-address"></span><span class="brief">')
    page = replace_once(page, "</body>", atlas + "\n</body>")
    page = replace_once(page, "<dt>H</dt>", """<dt>1 ～ 6</dt><dd>下の列の順に視点を切替</dd>
      <dt>U</dt><dd>広域地図を開く・閉じる</dd>
      <dt>俯瞰</dt><dd>左ドラッグで移動、右で回転・傾斜。ホイールで拡大縮小</dd>
      <dt>自由カメラ</dt><dd>ドラッグで見回し、WASDで移動、Qで下降・Eで上昇</dd>
      <dt>H</dt>""")
    main = 'import { createViews } from "./views.js";\nlet rcViews = null;\n' + main
    main = replace_once(main, 'function focus() {', '''function focus() {
  const target = rcViews?.focus();
  town.rcStandingAt = target && !busy && !walker.ride ? along(walker.at) : null;
  if (target && view === "walk" && !busy) {
    return {s: along(target), here: target, ahead: () => target, free: true};
  }''')
    main = replace_once(main, "    walker.update(dt, now);",
                        "    walker.update(dt, now);\n    rcViews?.film(dt, now);")
    main = replace_once(main, "   const point=await standAt(rc031,spec)",
                        "   rcViews?.reset()\n   const point=await standAt(rc031,spec)")
    main = replace_once(main, "window.RealCity={night:rcSetNight,visit:rcVisit}", """window.RealCity={night:rcSetNight,visit:rcVisit}
rcViews = createViews({...rc031,places,spots:rcSpots,visit:rcVisit,say,rideScooter,getMap:()=>map})
window.RCViews = rcViews.api""")
    main = replace_once(main, "rcBtn('eye',()=>{walker.far=walker.near=walker.far>.6?.35:4.2;rcRefresh()})",
                        "rcBtn('eye',()=>rcViews.toggle())")
    main = replace_once(main, 'if (to) { walker.place(to.x,', 'if (to) { rcViews?.reset(); walker.place(to.x,')
    scenery = d / 'app/scenery.js'
    src = replace_once(scenery.read_text(encoding="utf8"), 'const near = station.at > position - Math.min(back, 1300)',
                       'const near = (this.rcStandingAt != null && Math.abs(station.at-this.rcStandingAt)<180) || station.at > position - Math.min(back, 1300)')
    scenery.write_text(src, encoding="utf8", newline="\n")
    # Preserve the native near plane on foot. At 900 m a 12 cm near plane
    # can quantize lane paint and pavement into the same depth sample.
    main = replace_once(main, 'view === "walk" ? 0.12 : THREE.MathUtils.clamp(',
                        'view === "walk" ? THREE.MathUtils.clamp((rcViews?.altitude()||0)*.01,.12,20) : THREE.MathUtils.clamp(')
    main = replace_once(main, 'view === "walk" ? SIGHT : THREE.MathUtils.clamp(',
                        'view === "walk" ? Math.max(SIGHT,(rcViews?.altitude()||0)*3.4) : THREE.MathUtils.clamp(')
    light = d / 'app/light.js'
    src = replace_once(light.read_text(encoding="utf8"), 'Object.assign(camera, { near: close, far });',
                       'Object.assign(camera, { near: close, far });\n      csm.maxFar = close>4 ? 1580 : 750;')
    src = replace_once(src,'breaks.push(28 / far, 95 / far, 280 / far, 1)',
                       'far>800 ? breaks.push(.2,.46,.72,1) : breaks.push(28 / far, 95 / far, 280 / far, 1)')
    light.write_text(src, encoding="utf8", newline="\n")
    return main, page
