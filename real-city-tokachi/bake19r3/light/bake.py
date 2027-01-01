"""Gate 3 static direct + indirect light and short-range AO, local metres."""
import base64
import json
from pathlib import Path
import sys
import time
import bpy
import numpy as np
from mathutils import Matrix
from cycles_room import diffuse, emitter, shape, sample

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0,str(ROOT))
from air19r.pack import compile_glb

scratch=Path(sys.argv[1]).resolve()
raw=json.loads((scratch/'scene.json').read_bytes())
start=time.monotonic()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Terminal.Lightfield'
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.render.threads_mode='FIXED'
scene.render.threads=6
scene.cycles.use_denoising=False
scene.cycles.max_bounces=scene.cycles.diffuse_bounces=3
scene.cycles.sample_clamp_indirect=4
scene.cycles.seed=311
scene.world=bpy.data.worlds.new('No direct sun')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=0.0
scene.world.light_settings.distance=1.05
white=diffuse('Chalk',(.69,.68,.64))
walls=diffuse('Warm stone',(.51,.46,.41))
wood=diffuse('Panels',(.32,.19,.1))
dark=diffuse('Upholstery',(.16,.13,.12))
gate=diffuse('Satin porcelain',(.66,.65,.62))
light=emitter('Ceiling batten',18.)
for n in light.node_tree.nodes:
    if n.type=='EMISSION':n.inputs['Color'].default_value=(1.,.94,.84,1.)
lamps=[]
batches={}
def surface(v,material):
    batches.setdefault(material,[]).append(v)
def box(m,mat):
    vertices=np.array([[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]])*.5
    pts=vertices@m[:3,:3].T+m[:3,3]
    for face in [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]:
        surface(pts[face],mat)
def lamp(x,y,z,w,d):
    surface([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],light)
def shell(x,y,z,l,h,d,yaw,col):
    if col in (0xfffee2,0xfffeec,0xfffeeb,0xfffbe8,0xfffee5):
        if l*d>.065:lamp(x,y-h*.5-.001,z,l,d)
        return
    if col==0x62818b or (h<.04 and y<4.72 and z>-34) or max(l*d,h*d,h*l)<.005:
        return
    ca,sa=np.cos(yaw),np.sin(yaw)
    m=np.array([[l*ca,0,-d*sa,x],[0,h,0,y],[l*sa,0,d*ca,z]])
    mat=white if col in (0xf2ebe0,0xdedcd4) else wood if col in (0x5f3c28,0xba855b,0xe0b682) else walls
    box(m,mat)
for part in raw['boxes']:shell(*part)
# Geometry for the fixed gallery, the sloping PBB and the aircraft sill.
for panel in raw['panels']:
    if panel['col']==0xfffee2:surface(panel['p'],light)
    elif panel['col'] in (0xe5e3dc,0xabb5b9,0x9b3034,0x454847):surface(panel['p'],white)
# Keep linked GLB meshes in Blender rather than exploding all 108 seats.
to_blender=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]])
def make(name,p,indices,mat):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(p)@to_blender[:3,:3].T,[],np.asarray(indices).reshape(-1,3).tolist())
    mesh.materials.append(mat);mesh.update()
    return mesh
def add(key,mesh,m):
    obj=bpy.data.objects.new(key,mesh)
    obj.matrix_world=Matrix(to_blender@m@to_blender.T)
    scene.collection.objects.link(obj)
library={}
for key,(v,tri,_) in compile_glb(ROOT/'air19r/studio/interior.glb')['models'].items():
    if key=='strip':continue
    coords=np.frombuffer(base64.b64decode(v),'<i2').reshape(-1,12)[:,:3]/6250.
    faces=np.frombuffer(base64.b64decode(tri),'<u2')
    material=dark if key=='chair' else wood if key=='column' else walls
    library[key]=make('OBO.'+key,coords,faces,material)
for key,values in raw['parts']:
    m=np.array(values).reshape(4,4).T
    if key=='strip':
        x,y,z=m[:3,3]
        lamp(x,y-.104,z,4.47,.161)
    elif key in library:add('OBO.'+key,library[key],m)
    elif key not in ('lip','bezel','cove','spot'):
        box(m,wood if key=='oak' else walls)
for i,g in enumerate(raw['gate']):
    key=['Gate.Casing','Gate.Sensor','Gate.Optics','Gate.Service'][i]
    mesh=make(key,g['p'],g['indices'],gate)
    for values in g['matrices']:add(key,mesh,np.array(values).reshape(4,4).T)
for mat,faces in batches.items():
    obj=shape(np.array(faces),4,mat)
    obj.name='OBO.'+mat.name
    if mat==light:lamps.append(obj)

# Directional probes just above the floor and under the local ceilings.
# World area plots are converted to normalized UVs; increasing V runs towards
# the curb. The raw pixels' low row becomes the top row in the final PNG.
def charts(both=False):
    points=[];uvs=[]
    for ceiling in ([False, True] if both else [False]):
        sign=-1 if ceiling else 1
        def probe(xz,y,slot):
            p=np.column_stack((xz[:,0],np.broadcast_to(y,(4,))+sign*(.14 if ceiling else .027),xz[:,1]))
            if slot==2:q=(xz+[-22,78])/[24,44]*[1,.25]+[0,.75]
            else:q=(xz+[36,36])/[96,40]*[1,.375]+[0,slot*.375]
            if both:q[:,1]=(q[:,1]+int(ceiling))*.5
            if np.cross(p[1]-p[0],p[2]-p[0])[1]*sign<0:p=p[::-1];q=q[::-1]
            points.append(p);uvs.append(q)
        def flat(a,b,c,d,y,slot):
            probe(np.array([[a,c],[b,c],[b,d],[a,d]]),y,slot)
        flat(-34,55.8,-33.5,1.3,4.34 if ceiling else .2,1)
        if not ceiling:flat(-34,55.8,-33.5,1.3,4.68,0)
        else:
            flat(-34,36,-33.5,1.3,9.97,0)
            flat(48,55.8,-33.5,1.3,9.97,0)
            flat(36,48,-25.5,1.3,9.97,0)
            flat(36,48,-33.5,-25.5,8.23,0)
        # A half metre shared by the terminal and glass gallery for filtering.
        flat(39.5,44.5,-35.64,-33.5,7.65 if ceiling else 4.68,0)
        flat(39.5,44.5,-53.,-33.36,7.65 if ceiling else 4.68,2)
        flat(24.39,26.,-75.08,-72.93,5.45 if ceiling else 3.2,2)
        for quad in raw['panels'][:5]:
            p=np.array(quad['p'])
            assert quad['col']==0xe5e3dc
            probe(p[:,[0,2]],p[:,1]-(0 if ceiling else 2.42),2)
    return np.array(points),np.array(uvs)

# UV2 receiver plane only; hidden in the editable project for clean inspection.
p,q=charts(True)
receiver=shape(p,4,white,uv=q)
receiver.name='OBO.ProbeSheet'
receiver.hide_render=True
receiver.hide_set(True)
bpy.context.preferences.filepaths.save_version=0
print('prepared',len(scene.objects),'objects',len(library),'assets',time.monotonic()-start,flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(scratch/'terminal.blend'),compress=False)
for o in lamps:o.visible_diffuse=True
n=int(sys.argv[2]) if len(sys.argv)>2 else 1024
gi=sample(scene,p,q,n,2*n,'DIFFUSE',16)
np.save(scratch/'gi.npy',gi)
print('DIFFUSE elapsed',time.monotonic()-start, np.percentile(gi,[35,60,95]),flush=True)
for o in lamps:o.visible_diffuse=o.visible_shadow=False
ao=sample(scene,*charts(),2*n,2*n,'AO',12)
np.save(scratch/'ao.npy',ao)
print('AO elapsed',time.monotonic()-start,np.percentile(ao,[35,60,95]),flush=True)
