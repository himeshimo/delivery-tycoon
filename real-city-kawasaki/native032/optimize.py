"""Renderer adaptations applied to the pinned Three.js r170 and licensed runtime."""
from assemble import read,write,patch,here
def integrate(main,page,d):
    app=d/'app'
    write(app/'visibility.js',read(here/'visibility.js'))
    engine=d/'vendor/three.module.js'
    # The pre-existing attributes object owns the GL buffer. Attribute versions
    # remain coherent in WebGLAttributes during cascades, AO and the color pass.
    old='renderer.renderInstances( drawStart, drawCount, object.count );'
    write(engine,patch(read(engine),old,"""// REAL CITY 0.3.2: select instances separately on every pass.
                const visible = this.rcInstances ? this.rcInstances(camera,object,geometry,drawCount,
                  a => attributes.update(a,_gl.ARRAY_BUFFER)) : object.count;
                if (visible) renderer.renderInstances(drawStart,drawCount,visible);"""))
    main='import {visibility as rcVisibility} from "./visibility.js";\n'+main
    main=patch(main,'document.body.prepend(renderer.domElement);','document.body.prepend(renderer.domElement);\nrcVisibility(THREE,renderer);')
    f=app/'light.js'
    s='import {shadowSchedule} from "./visibility.js";\n'+read(f)
    s=patch(s,'  far.autoUpdate = false;', '  const refreshShadows=shadowSchedule(THREE,csm,camera);')
    s=patch(s,'      far.needsUpdate = odd = !odd;','      refreshShadows(seconds,turn);')
    write(f,s)
    # Full local tiles, same distance and native coarse masks farther out.
    f=app/'ground.js'
    s=read(f)
    s=patch(s,'shown = sight > SIGHT, reach = sight + size;', 'shown = sight > 1040, reach = sight + size;')
    s=patch(s,'reach = SIGHT + size;', 'reach = Math.min(SIGHT,1040) + size;')
    write(f,s)
    # No changes to physics, simulation tick, the interaction controls or gate logic.
    # Skip refresh of a hidden train driver desk and limit map repaints only.
    main=patch(main,'  showGauges(dt, crossing);','  if (view==="cab")showGauges(dt, crossing);')
    main=patch(main,'    showMap();','    if(now-rcMapPaint>65){showMap();rcMapPaint=now}')
    main=patch(main,'function frame(now) {','let rcMapPaint=-1000;\nfunction frame(now) {')
    # The walker needs the root transform, and uses live carriage transforms
    # while riding. Rendering then traverses all children after animation.
    main=patch(main,'    world.updateMatrixWorld();\n    turnstiles.update(',
               '    if(walker.ride)world.updateMatrixWorld();else world.updateWorldMatrix(true,false);\n    turnstiles.update(')
    # Retain native asynchronous compilation by default. Compiling on the first
    # walking frame serialized shader preparation on the test D3D11 device.
    main=patch(main,'  await renderer.compileAsync(scene, camera);',
               '  if(!new URLSearchParams(location.search).has("defer"))await renderer.compileAsync(scene, camera);')
    # Prime the actual starting point once, using the complete native loader.
    # The quiet comparison harness starts with no avatar and keeps the cab focus.
    main=patch(main,'async function prepare(start) {','async function prepare(start, opening) {')
    main=patch(main,'at = focus(), reach = sightNow(), behind =','at = opening ?? focus(), reach = sightNow(), behind =')
    main=patch(main,'await prepare(0.58);','''const rcBoot = !new URLSearchParams(location.search).has('test')
if(rcBoot){
  const stop=lines.stations.find(s=>s.name==='登戸'), s=stop.middle+7
  const q=route.at(s), a=route.angle(s)
  const here={x:q.x-24.24*Math.cos(a),z:q.z+24.24*Math.sin(a)}
  await prepare(.58,{here,free:true,s:along(here),ahead:()=>here})
}else await prepare(.58);''')
    main=patch(main,'await standAt(rc031,spec)','await standAt(rc031,spec,initial&&rcBoot)')
    main=patch(main,'async function standAt(r,spec){','async function standAt(r,spec,primed=false){')
    main=patch(main,'||r.current().busy)await r.prepare(0)','||(r.current().busy&&!primed))await r.prepare(0)')
    # Rails and street traffic build the spatial sound lists on the first tick.
    # Execute that tick even without submitting the temporary driver camera.
    main=patch(main,'  post.render();','  if(!rcWarmup)post.render();')
    main=patch(main,'await stage(0.98,','let rcWarmup=rcBoot;\nawait stage(0.98,')
    main=patch(main,'last = performance.now(); frame(last);','last = performance.now(); frame(last); rcWarmup=false;')
    main=patch(main," document.body.dataset.ready='1'"," frame(performance.now())\n document.body.dataset.ready='1'")
    main=patch(main,'\nawait stage(0.56,','\nconst rcAvatar = walker.load(()=>{}).catch(()=>null);\nawait stage(0.56,')
    main=patch(main,'await stage(0.98,','await rcAvatar;\nawait stage(0.98,')
    # Preconnect browser to the local big files without requesting them twice.
    page=patch(page,'</head>','<link rel="modulepreload" href="vendor/three.module.js">\n</head>')
    return main,page
