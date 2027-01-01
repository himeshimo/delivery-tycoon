"""Reopen sanitized masters and both glTF files in a fresh Python process."""
import bpy, sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root))
assert bpy.app.background and not bpy.data.filepath
from bake19r3.masters import inspect
for n in ['terminal','fittings','palette']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p=(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'Blender')/(n+'.blend')
    print(n,inspect(p),flush=True)
for name,n in [('surface/palette',1),('form/fittings',11)]:
    p=root/'bake19r3'/(name+'.glb')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(p))=={'FINISHED'}
    meshes=[o.data for o in bpy.data.objects if o.type=='MESH']
    print(name,len(meshes),sum(len(o.polygons) for o in meshes),len(bpy.data.images),[len(m.uv_layers) for m in meshes])
    assert len(meshes)==n and all(len(m.uv_layers)>=2 for m in meshes)
    for m in meshes:
        assert not m.validate(verbose=True)
