"""Import the three high-detail transit models, pack resources and verify through a fresh read."""
from pathlib import Path
import json
import sys
import bpy

root = Path(__file__).resolve().parents[1]
assets = root / "assets" / "transit"
private = "--private-jal" in sys.argv
if private:
    viewer = Path(sys.argv[sys.argv.index("--private-jal")+1]).resolve()
    if viewer.is_relative_to(root.parent) or "window.VehicleLocalMarks={}" not in (viewer/"Library.html").read_text(encoding="utf8"):
        raise ValueError("Select a personal viewer outside the Git worktree")
    assets = viewer/"assets"
results = []
fleet = ["bus-kawasaki","bus-tokyu","bus-odakyu","bus-takushoku","air-jal","air-ana","rail-middle1200","rail-middle1100","rail-green","rail-middle1200-old","rail-middle1100-old","rail-green-old"]
for mode in (["air-jal"] if private else ["bus",*[s for s in fleet if s.startswith("bus-") or s=="air-jal"]] if "--cab-r2" in sys.argv else [s for s in fleet if not s.startswith("rail")] if "--exteriors" in sys.argv else fleet if "--fleet-only" in sys.argv else ["bus","rail","rail-old","air",*fleet]):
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
(assets / "blender-validation.json" if private else root / "evidence" / ("cab-r2-blender.json" if "--cab-r2" in sys.argv else "exterior-blender.json" if "--exteriors" in sys.argv else "fleet-blender.json" if "--fleet-only" in sys.argv else "transit-blender.json")).write_text(json.dumps(results, indent=2)+"\n", encoding="utf8")
