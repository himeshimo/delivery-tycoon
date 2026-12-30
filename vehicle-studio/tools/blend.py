"""Import the detailed vehicle GLBs into editable, packed Blender projects.
Run as Python with bpy 5.2.6 or blender -b --factory-startup -P tools/blend.py.
"""
from pathlib import Path
import bpy,math,json,time
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
directory=root/'assets'
def pack(name):
 t=time.time()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 scene.unit_settings.system='METRIC'
 scene.unit_settings.scale_length=1
 src=directory/(name+'.glb')
 bpy.ops.import_scene.gltf(filepath=str(src),merge_vertices=False,import_pack_images=True)
 structure={o.name for o in scene.objects}
 required={'WheelF','WheelR','Steer'} if name=='PCX-125' else {'SteerFL','SteerFR','WiperL','WiperR','SteeringWheel','WheelRR'} if name=='DURVAN' else {'Steer','WheelF','WheelRL','WheelRR','Swing','WiperL','WiperR','BladePivot','SpeedNeedle','FuelNeedle','PlateMountR','Odo5'} if name=='GYRO-CANOPY' else {'DeliveryBag'}
 if name=='PCX-125':required.update(['PlateMountR'])
 if name=='DURVAN':required.update(['BadgeFront','BadgeRear','PlateMountR','PlateMountF','BadgeMark'])
 assert required<=structure,required-structure
 meshCount=sum(o.type=='MESH' for o in scene.objects)
 scene['source_asset']=src.name
 scene['metres_per_unit']=1.
 for o in scene.objects:
  if o.type=='EMPTY':o.empty_display_size=.035
 bpy.ops.object.select_all(action='DESELECT')
 sc=1.5 if name=='DURVAN' else 1.24 if name=='GYRO-CANOPY' else 1 if name=='PCX-125' else .35
 for area in bpy.context.screen.areas if bpy.context.screen else []:
  if area.type=='VIEW_3D':
   s=area.spaces.active
   s.overlay.show_extras=False
   s.shading.color_type='MATERIAL'
   s.region_3d.view_distance=3.43*sc
   s.region_3d.view_location=(0,0,.57*sc)
   s.region_3d.view_rotation=Vector((-3,-2,-.89)).to_track_quat('-Z','Y')
 scene.render.engine='CYCLES'
 scene.cycles.samples=16
 bpy.ops.file.pack_all()
 blend=str(directory/(name+'.blend'))
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=blend,compress=True)
 bpy.ops.wm.open_mainfile(filepath=blend)
 assert required<={o.name for o in bpy.context.scene.objects}
 textures=[i for i in bpy.data.images if i.type=='IMAGE' and i.source=='FILE']
 assert all(i.packed_file for i in textures)
 print('EDITABLE',name,meshCount,len(textures),flush=True)
 return {'asset':name,'meshes':meshCount,'packedImages':len(textures),'blender':bpy.app.version_string,'reopened':True,'seconds':time.time()-t}
result=[pack(n) for n in ['PCX-125','DURVAN','GYRO-CANOPY','DeliveryBag']]
(root/'evidence/blender.json').write_text(json.dumps(result,indent=2),encoding='utf8')
