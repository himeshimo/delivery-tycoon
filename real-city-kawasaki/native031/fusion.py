"""Native scene extension. The supplied upstream file tree stays intact outside staging."""
import re
from pathlib import Path
from build import base, patch, read, write
def integrate(main,page,d):
    page=re.sub(r'<meta (name="(description|twitter:card)"|property="og:[^"]+")[^\n]*\n','',page)
    page=page.replace('<strong>鉄道シミュレーター</strong>', '<strong>REAL CITY <small>川崎</small></strong>')
    page=re.sub(r'<span>南武線・京浜東北線[^<]+</span>','<span>NOBORITO　/　KAWASAKI　　 0.3.1</span>',page)
    page=patch(page,'</head>','<link rel="stylesheet" href="city.css">\n</head>')
    page=patch(page,'</body>',read(base/'shell.html')+'\n</body>')
    write(d/'city.css',read(base/'city.css'))
    # E must not teleport a walker to another floor. Retain the actual train's alighting check.
    start=main.index('  const near = closest()',main.index('async function passGate()'))
    main=main[:start]+'  return say("階段から改札へ進み、開いた扉に向かって歩いてください");'+main[main.index('\n}',start):]
    main=main.replace('まもなく発車します','登戸駅前を仕上げています')
    main=main.replace('登戸発、川崎行きです。Z で加速、Q でブレーキです','登戸駅前を準備しています')
    # The normal scene keeps its native CSM, HDR, GI and exposure. Night changes the sky and direct/ambient sources.
    f=d/'app/light.js'
    light=patch(read(f),'sun: { value: SUN },','sun: { value: SUN }, rcSky: { value: 1 },')
    light=patch(light,'uniform vec3 sun, haze, zenith, ground;', 'uniform float rcSky; uniform vec3 sun, haze, zenith, ground;')
    for key in ['c','sky']:
        light=patch(light,'gl_FragColor = vec4('+key+', 1.0);','gl_FragColor = vec4('+key+' * mix(vec3(.008,.019,.045),vec3(1.),rcSky), 1.0);')
    write(f,light)
    # The native placement test assumes one level of meshes. RC groups nest signage,
    # gardens and interiors. Walk the local hierarchy (exclude renderer's floating origin).
    people=d/'app/people.js'
    write(people,patch(read(people),"""  group.updateMatrix();
  for (const mesh of group.children) {
    const { position } = mesh.geometry.attributes, index = mesh.geometry.index?.array;
    mesh.updateMatrix();
    matrix.multiplyMatrices(group.matrix, mesh.matrix);""","""  function* rcParts(node, parent){
    if(node.matrixAutoUpdate)node.updateMatrix();
    const local=parent.clone().multiply(node.matrix);
    if(node.isMesh)yield [node,local];
    for(const child of node.children)yield* rcParts(child,local);
  }
  for (const [mesh,local] of rcParts(group,matrix.clone().identity())) {
    const { position } = mesh.geometry.attributes, index = mesh.geometry.index?.array;
    matrix.copy(local);"""))
    init='const light = setupLight(renderer, scene, camera, townLight.uniforms);'
    main=patch(main,init,init+"""
window.rcAdopt = root => root.traverse(node => {
  if (node.material?.isMeshStandardMaterial) {
    light.adopt(node.material);
    node.receiveShadow = true;
    if (!node.material.transparent && !node.material.alphaTest) node.castShadow = true;
  }
});
""")
    import signs, shops, north
    for adapter in (signs,shops,north):
        main,page=adapter.integrate(main,page,d)
    main+='\n'+read(base/'position.js')+'\nconst rcSpots='+read(base/'spots.json')+';\n'+read(base/'city.js')+'\n'
    return main,page
