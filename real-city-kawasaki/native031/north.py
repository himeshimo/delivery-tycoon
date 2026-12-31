"""Correct obstructed handrails in the native Mukogaoka-yuen overbridge."""
# yuen.js already cuts a 3.10 m opening for the north landing. Its independent
# wall handrail still spanned x=-23.6 .. -21.6 at z=10.2, crossing the stair.
# Keep the wall, rail meshes and Solid in agreement by using the same openings.
def integrate(main, page, d):
    path = d / 'app' / 'yuen.js'
    source = path.read_text(encoding='utf-8-sig')
    first = source.index('  wall(b, "x", Z0 + 0.08, WEST, EAST,')
    end = source.index('  wall(b, "z", WEST + 0.08, Z0, Z1,', first)
    rails = '  for (const z of [Z0 + 0.2, Z1 - 0.2]) for (const [p, q] of [[WEST + 5, WEST + 7], [-2.5, 0.2], [EAST - 4, EAST - 1.4]]) box(b, p, q, FLOOR + 0.84, FLOOR + 0.89, z - 0.025, z + 0.025, STEEL);'
    if source[first:end].count('holes: [...mouth(') != 2 or source.count(rails) != 1:
        raise ValueError('Yuen overbridge geometry has changed')
    fixed = """  // Fit both rows of handrails only on solid parts of the wall.
  for (const [edge, inward, exit] of [
    [Z0, 1, [north - LANE/2 + 0.1, north + LANE/2 - 0.1]],
    [Z1, -1, [south - LANE/2 + 0.05, EAST - 0.1]],
  ]) {
    const holes = [...mouth(edge), exit], z = edge + inward * 0.2;
    wall(b, "x", edge + inward * 0.08, WEST, EAST, SLAB, TOP, BROWN, { holes, high, glass });
    for (const [a,c] of [[WEST+5,WEST+7],[-2.5,0.2],[EAST-4,EAST-1.4]]) {
      for (const [p,q] of spans(a,c,holes)) box(b,p,q,FLOOR+0.84,FLOOR+0.89,z-0.025,z+0.025,STEEL);
    }
  }
"""
    source = source[:first] + fixed + source[end:]
    if source.count('import { EXIT, box, descend,') != 1:
        raise ValueError('Yuen stair helper import has changed')
    source = source.replace('import { EXIT, box, descend,', 'import { EXIT, box, descend, spans,')
    path.write_text(source.replace(rails+'\n', ''), encoding='utf8', newline='\n')
    return main, page
