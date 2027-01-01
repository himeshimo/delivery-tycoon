// Adapt the host's road and sidewalk materials to a depth-writing bridge.
// No region, coordinate or railway identifiers appear here.
export function deckMaterial(surface, type) {
  const mat = surface(type);
  mat.depthWrite = true;
  mat.defines = { ...mat.defines, DECK: 1 };
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -8;
  mat.name = 'rc-deck-' + type;
  if (type === 'road') {
    // Preserve solid centre lines and the original bridge dash pitch.
    // Do not stamp simulated manholes or excavation scars on elevated spans.
    const compile = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => 'rc-bridge-road-033';
    mat.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader
        .replace(/float dash = center [^;]+;/, 'float dash = center ? 1.0 : step(fract(along.y / 20.0), 0.4);')
        .replace(/float disc = length\(hole\), iron = [^;]+;/, 'float iron = 0.0, disc = length(hole);')
        .replace('bed *= 1.0 - dug *', 'bed *= 1.0 - 0.0 *')
        .replace('road.x * 50.0', 'lanes * 50.0');
    };
  }
  return mat;
}

// Append attributes to Builder batches. Attribute coordinates are metres in
// the same space as the street ribbons, including on tapered approach spans.
export function deckFace(b, kind, corners, half0, half1, inset, lanes, oneWay, run, length, total, dir, slope) {
  const inv = 1 / Math.hypot(1, slope);
  const normal = [-dir[0] * slope * inv, inv, -dir[1] * slope * inv];
  const part = b.part(kind);
  const coords = part.deck ??= { road: [], ends: [] };
  const uv = [];
  for (const k of [0,1,2,0,2,3]) {
    const w = k < 2 ? half0 : half1;
    uv.push([w[k===0||k===3?0:1], k < 2 ? run : run + length]);
    coords.road.push(w[2], lanes, inset, oneWay);
    coords.ends.push(total, 0, 0);
  }
  const [a,b1,c,d] = corners;
  b.face(kind, [a,b1,c,a,c,d], normal, uv, '#ffffff');
}

export function finishDeck(builder, group, materials, FloatAttribute) {
  for (const kind of ['rcRoad','rcWalk']) {
    const part = builder.parts[kind];
    if (!part) continue;
    const geom = group.children.find(m => m.material === materials[kind]).geometry;
    geom.setAttribute('aAlong', geom.getAttribute('uv'));
    geom.setAttribute('aRoad', new FloatAttribute(part.deck.road, 4));
    geom.setAttribute('aEnds', new FloatAttribute(part.deck.ends, 3));
  }
}
