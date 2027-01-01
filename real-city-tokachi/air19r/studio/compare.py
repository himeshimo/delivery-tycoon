"""Compare factory and portable .blend scene data in a fresh bpy process."""
from pathlib import Path
import sys
import bpy


def inspect(filename):
    bpy.ops.wm.open_mainfile(filepath=str(Path(filename).resolve()), load_ui=False, use_scripts=False)
    assert not bpy.data.libraries and not bpy.data.texts
    assert all(not image.filepath for image in bpy.data.images)
    assert len(bpy.data.objects) == 8 and len(bpy.data.materials) == 19
    result = {}
    for obj in bpy.data.objects:
        g = obj.data
        result[obj.name] = (
            tuple(tuple(row) for row in obj.matrix_world),
            [tuple(v.co) for v in g.vertices],
            [(tuple(f.vertices), f.material_index, f.use_smooth) for f in g.polygons],
            [tuple(uv.uv) for uv in g.uv_layers.active.data],
            [(m.name,tuple(m.diffuse_color),m.roughness,m.metallic) for m in g.materials])
    return result


first, second = map(inspect, sys.argv[1:3])
assert first == second
print('Blender comparison', bpy.app.version_string, sorted(first), 'matched')
