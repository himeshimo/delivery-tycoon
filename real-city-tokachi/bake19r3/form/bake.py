"""Cycles bake of concave detail on the production OBO tooling. Dedicated Blender process."""
from pathlib import Path
import hashlib, json, math, sys
import bpy
from mathutils import Matrix
import numpy as np
from PIL import Image

work=Path(sys.argv[-1]).resolve()
dst=Path(__file__).resolve().parent
source=json.loads((work/'parts.json').read_bytes())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=2
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED'
scene.render.threads=5
scene.cycles.device='CPU'
scene.render.bake.margin_type='EXTEND'
scene.view_settings.view_transform='Standard'
scene.render.bake.margin=4
size=2048
ao=bpy.data.images.new('OBO • static cavity',width=size,height=size,alpha=False,float_buffer=False)
ao.colorspace_settings.name='Non-Color'
ao.generated_color=(1,1,1,1)
mat=bpy.data.materials.new('Room • short-range occlusion')
mat.use_nodes=True
nodes=mat.node_tree.nodes
nodes.clear()
texture=nodes.new('ShaderNodeTexImage')
texture.image=ao
texture.location=(-170,-270)
occ=nodes.new('ShaderNodeAmbientOcclusion')
occ.inputs['Distance'].default_value=.255
occ.samples=16
occ.location=(-340,0)
emit=nodes.new('ShaderNodeEmission')
emit.location=(-80,0)
output=nodes.new('ShaderNodeOutputMaterial')
output.location=(160,0)
link=mat.node_tree.links.new
link(occ.outputs['Color'],emit.inputs['Color'])
link(emit.outputs[0],output.inputs['Surface'])
nodes.active=texture

tools={}
r=Matrix.Rotation(math.pi/2,4,'X')
for name,p in source.items():
    v=np.array(p['vertices']).reshape(-1,16)
    ix=np.array(p['faces']).reshape(-1,3)
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(v[:,:3].tolist(),[],ix.tolist())
    geo.update()
    assert len(geo.loops)==len(ix)*3
    geo.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool))
    geo.normals_split_custom_set_from_vertices(v[:,3:6].tolist())
    ob=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(ob)
    ob.matrix_world=r @ Matrix(np.array(p['at']).reshape(4,4).T.tolist())
    geo.materials.append(mat)
    geo.uv_layers.new(name='Repeat').data.foreach_set('uv',v[ix.ravel(),6:8].astype(np.float32).ravel())
    geo.uv_layers.new(name='Light',do_init=False)
    geo.uv_layers.active_index=1
    geo.uv_layers[1].active_render=True
    ob.select_set(True)
    tools[name]=ob
    bpy.context.view_layer.objects.active=ob

bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0022,area_weight=.2,
                        correct_aspect=False,scale_to_bounds=True,margin_method='ADD')
bpy.ops.object.mode_set(mode='OBJECT')
print('UV1 islands',len(tools),flush=True)
for name,o in tools.items():
    uv=np.empty(len(o.data.loops)*2,dtype='f')
    o.data.uv_layers[1].data.foreach_get('uv',uv)
    assert np.isfinite(uv).all() and uv.min()>-.001 and uv.max()<1.001 and np.ptp(uv)>.001
    source[name]['light']=np.rint(uv*65535).astype('uint16').tolist()
(work/'uv.json').write_text(json.dumps(source),encoding='utf8')
# Reference occluders. Only fixed neighbouring housings and seats are included.
# No glass doors, LED state, desk user, sun or other moving shadow is baked.
for name,dx in [('chair',-.64),('chair',.64),('return housings',1.208),('return housings',2.662),('return housings',3.87)]:
    ob=tools[name].copy()
    scene.collection.objects.link(ob)
    ob.location.x+=dx
    ob.select_set(False)
    ob.name='Static neighbour • '+name
bpy.ops.object.bake(type='EMIT',use_clear=False,margin=4,uv_layer='Light')
pix=np.empty(size*size*4,dtype='f')
ao.pixels.foreach_get(pix)
img=Image.fromarray((pix.reshape(size,size,4)[::-1,:,0]*255+.5).clip(0,255).astype('uint8'))
assert np.std(img)>2 and np.mean(img)>70
img.save(dst/'cavity.png',optimize=True)
print('AO',size,float(np.mean(img)),float(np.std(img)),flush=True)
ao.filepath_raw='//cavity.png'
ao.pack()
for name,ob in tools.items():
    ob['metres_per_unit']=1.
    ob['role']='shared static detail, no moving doors'
bpy.ops.wm.save_as_mainfile(filepath=str(work/'fittings.blend'),compress=False,check_existing=False)
