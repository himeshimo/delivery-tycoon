"""Run with Blender Python (bpy 5.2). K31 single tactile module, UV0 along edge."""
from pathlib import Path
import bpy
import numpy as np
out=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=32
s.render.bake.margin=0
s.render.threads_mode='FIXED'
s.render.threads=4
N=128
v,u=np.mgrid[:N+1,:N+1]/N
x=v*364
y=u*300
d=np.hypot(x-17.5-57.5*np.clip(np.round((x-17.5)/57.5),0,4),
           y-35-57.5*np.clip(np.round((y-35)/57.5),0,4))
bar=np.hypot(x-337.5,y-np.clip(y,23.5,276.5))
edge=np.minimum.reduce([x,364-x,y,300-y])
z=5*np.clip(np.maximum(11-d,13.5-bar)/5,0,1)-np.maximum(0,2-edge)
mesh=bpy.data.meshes.new('K31 ceramic relief')
mesh.from_pydata(np.stack([y,x,z],axis=-1).reshape(-1,3)*.001,[],
 [(i,i+1,i+N+2,i+N+1) for i in range(N*(N+1)) if i%(N+1)<N])
ob=bpy.data.objects.new('300 x 364 mm',mesh)
s.collection.objects.link(ob)
ob.select_set(True)
bpy.context.view_layer.objects.active=ob
uv=mesh.uv_layers.new()
for i,l in enumerate(mesh.loops):
 j,k=divmod(l.vertex_index,N+1)
 uv.data[i].uv=(k/N,j/N)
mat=bpy.data.materials.new('Platform')
mat.use_nodes=True
mesh.materials.append(mat)
im=bpy.data.images.new('Baked AO',width=N,height=N,float_buffer=True)
im.colorspace_settings.name='Non-Color'
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
node.image=im
mat.node_tree.nodes.active=node
bpy.ops.object.bake(type='AO')
ao=np.asarray(im.pixels[:],float).reshape(N,N,4)[:,:,0]
assert np.std(ao)>.01 and ao.mean()>.5
print(ao.min(),ao.mean(),ao.max())
(out/'k31.ao').write_bytes(np.round(np.clip(ao,0,1)*255).astype('uint8').tobytes())
im.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'K31.blend'),compress=True)
