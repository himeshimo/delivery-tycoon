"""Import the three high-detail transit models, pack resources and verify through a fresh read."""
from pathlib import Path
import json
import sys
import bpy

root = Path(__file__).resolve().parents[1]
assets = root / "assets" / "transit"
results = []
for mode in ("bus", "rail", "rail-old", "air"):
    if "--bus-only" in sys.argv and mode != "bus":
        bpy.ops.wm.open_mainfile(filepath=str(assets / (mode + ".blend")), load_ui=False, use_scripts=False)
        objects = bpy.context.scene.objects
        images = [im for im in bpy.data.images if im.type == "IMAGE" and im.source == "FILE"]
        assert len(objects) and all(im.packed_file for im in images)
        results.append(dict(mode=mode, meshes=sum(o.type == "MESH" for o in objects), objects=len(objects),
                            packedImages=len(images), actions=len(bpy.data.actions), version=bpy.app.version_string, reopened=True))
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(assets / (mode + "-high.glb")), import_pack_images=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene["source_asset"] = mode + "-high.glb"
    objects = len(scene.objects)
    meshes = sum(obj.type == "MESH" for obj in scene.objects)
    assert meshes > 0
    for obj in scene.objects:
        if obj.type == "EMPTY":
            obj.empty_display_size = 0.12
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    out = assets / (mode + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(out), load_ui=False, use_scripts=False)
    assert len(bpy.context.scene.objects) == objects
    assert sum(obj.type == "MESH" for obj in bpy.context.scene.objects) == meshes
    images = [im for im in bpy.data.images if im.type == "IMAGE" and im.source == "FILE"]
    assert all(im.packed_file for im in images)
    results.append(dict(mode=mode, meshes=meshes, objects=objects, packedImages=len(images),
                        actions=len(bpy.data.actions), version=bpy.app.version_string, reopened=True))
(root / "evidence" / "transit-blender.json").write_text(json.dumps(results, indent=2)+"\n", encoding="utf8")
