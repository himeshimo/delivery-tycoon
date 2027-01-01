"""Orthographic base-material checks. Load a copy of the display .blend in memory.
No changes are saved to the asset library. Each render uses one CPU thread.

python preview.py ../build/interior.blend ../build/product
"""
import argparse
from pathlib import Path
import sys

import bpy
from mathutils import Vector


# label -> orthographic width in metres, eye shift from the bounding centre.
LAYOUT = {
    'chair': (1.43, (1.60,-2.50,.96)),
    'reader': (1.82, (-1.86,-2.50,1.32)),
    'counter': (2.48, (1.60,-2.50,1.18)),
    'baggage': (1.91, (1.68,-2.50,1.85)),
    'case': (1.12, (-1.72,-2.50,.83)),
    'stanchion': (1.30, (1.60,-2.50,.96)),
    'column': (5.57, (1.60,-2.50,.65)),
    'strip': (5.05, (1.22,-1.34,-.84)),
}


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z','Y').to_euler()


def area(location, power, color, diameter):
    bpy.ops.object.light_add(type='AREA', location=location)
    lamp = bpy.context.object
    lamp.data.shape = 'DISK'
    lamp.data.size = diameter
    lamp.data.energy = power
    lamp.data.color = color
    aim(lamp, (0,0,.55))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('blend', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('labels', nargs='*')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
    if not bpy.app.background or bpy.data.filepath:
        raise SystemExit('Run with bpy or Blender in background mode in a fresh process.')
    args.output = args.output.resolve()
    args.output.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(args.blend.resolve()), use_scripts=False)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 16
    scene.cycles.seed = 19
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.denoising_use_gpu = False
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 800
    scene.render.resolution_y = 688
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 1
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 97
    scene.world = bpy.data.worlds.new('Studio sky')
    scene.world.color = (.52,.56,.61)
    parts = {o.name.split('.')[0]:o for o in scene.objects if o.type == 'MESH'}
    assert set(parts) == LAYOUT.keys()
    for obj in parts.values():
        obj.location = (0,0,0)
        obj.hide_render = True
    area((-2.9,-1.5,4.),235,(1,.905,.841),3.)
    area((.83,2.47,2.39),265,(.89,.94,1),2.1)
    area((3.2,-1.5,1.99),95,(.81,.90,1),2.2)
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    scene.camera = cam
    cam.data.type = 'ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=90)
    floor = bpy.context.object
    floor.location.z = -.0007
    mat = bpy.data.materials.new('Preview sweep')
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.41,.45,.5,1.)
    floor.data.materials.append(mat)
    for label in args.labels or LAYOUT:
        obj = parts[label]
        obj.hide_render = False
        floor.hide_render = label == 'strip'
        centre = sum([Vector(p) for p in obj.bound_box],Vector((0,0,0))) / 8
        width, eye = LAYOUT[label]
        cam.location = centre + Vector(eye)
        aim(cam, centre)
        cam.data.ortho_scale = width
        scene.render.filepath = str(args.output/(label+'.jpg'))
        bpy.ops.render.render(write_still=True)
        obj.hide_render = True


if __name__ == '__main__':
    main()
