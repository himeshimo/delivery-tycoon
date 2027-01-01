"""Bake the Tokachi concourse coating library in a fresh Blender process."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys
import tempfile
import time

import bpy
import numpy as np
from PIL import Image
from fields import fields, SPECS


def node(mat, kind, x,y):
    n = mat.node_tree.nodes.new('ShaderNode'+kind)
    n.location = (x,y)
    return n


def graph(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    return mat


def image_file(name, bitmap, srgb=False):
    """Internal PNG. Keep physical file locations out of the packed library."""
    path = Path(WD)/(name+'.png')
    Image.fromarray(bitmap).save(path)
    image = bpy.data.images.load(str(path),check_existing=False)
    image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    image.pack()
    image.filepath = '//'+name+'.png'
    image.name = name
    return image


def sampler(mat,image,y,x=-840):
    n = node(mat,'TexImage',x,y)
    n.image = image
    return n


def data_source(i):
    """One high-poly, continuously displaced reference per material."""
    name, scale, _, _, _, depth = SPECS[i]
    base, orm, height = fields(i)
    col = image_file(name+'.albedo',np.flipud(base),True)
    mix = image_file(name+'.orm',np.flipud(orm))
    relief = image_file(name+'.relief',np.flipud(height))
    mat = graph('Source / '+name)
    link = mat.node_tree.links.new
    output = node(mat,'OutputMaterial',670,10)
    surface = node(mat,'BsdfPrincipled',270,225)
    color = sampler(mat,col,630)
    packed = sampler(mat,mix,345)
    split = node(mat,'SeparateColor',-448,346)
    link(packed.outputs[0],split.inputs[0])
    link(color.outputs[0],surface.inputs['Base Color'])
    link(split.outputs[1],surface.inputs['Roughness'])
    link(split.outputs[2],surface.inputs['Metallic'])
    bump = node(mat,'Bump',-128,-42)
    bump.inputs['Distance'].default_value = depth*.001
    bump.inputs['Strength'].default_value = .46 if i in (0,1,3,4,6) else .11
    link(sampler(mat,relief,18).outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],surface.inputs['Normal'])
    # Actual short-range Cycles occlusion multiplied by deep cavity mask.
    ao = node(mat,'AmbientOcclusion',-728,-311)
    ao.inputs['Distance'].default_value = min(scale/32,.008)
    ao.samples = 5
    ao.only_local = True
    atten = node(mat,'Math',-438,-277)
    atten.operation = 'MULTIPLY'
    link(ao.outputs['AO'],atten.inputs[0])
    link(split.outputs[0],atten.inputs[1])
    result = node(mat,'CombineColor',-125,-262)
    link(atten.outputs[0],result.inputs[0])
    link(split.outputs[1],result.inputs[1])
    link(split.outputs[2],result.inputs[2])
    emit = node(mat,'Emission',340,-296)
    link(surface.outputs[0],output.inputs[0])

    # Displace across the boundary so the projected edge normals are continuous.
    mesh = bpy.data.meshes.new(name+'.master')
    obj = bpy.data.objects.new(name+'.relief',mesh)
    high.objects.link(obj)
    pad = .03125
    c,r = i%4,i//4
    points = [(a,b) for a,b in ((-pad,-pad),(1+pad,-pad),(1+pad,1+pad),(-pad,1+pad))]
    mesh.from_pydata([(c*1.6+scale*x,-r*1.6+scale*y,0.) for x,y in points],[],[(0,1,2,3)])
    mesh.polygons[0].use_smooth = True
    layer = mesh.uv_layers.new(name='Repeat')
    for k,p in enumerate(points):
        layer.data[k].uv = p
    mesh.materials.append(mat)
    sub = obj.modifiers.new('Bake resolution','SUBSURF')
    sub.subdivision_type = 'SIMPLE'
    sub.levels = sub.render_levels = 8 if not DRAFT else 6
    sub.uv_smooth = 'NONE'
    deform = obj.modifiers.new('Measured in mm','DISPLACE')
    tex = bpy.data.textures.new(name+'.height',type='IMAGE')
    tex.image, tex.extension = relief,'REPEAT'

    deform.texture = tex
    deform.texture_coords = 'UV'
    deform.uv_layer = 'Repeat'
    deform.direction = 'Z'
    deform.strength = depth*.001
    def activate(channel):
        if channel=='normal':
            link(surface.outputs[0],output.inputs[0])
        else:
            link((color if channel=='base' else result).outputs[0],emit.inputs[0])
            link(emit.outputs[0],output.inputs[0])
    return obj, activate


def receiver():
    vertices,faces,primary,light = [],[],[],[]
    for i,(_,s,*rest) in enumerate(SPECS):
        col,row = i%4,i//4
        for x,y in ((0,0),(1,0),(1,1),(0,1)):
            vertices.append((col*1.6+x*s,-row*1.6+y*s,0))
            primary.append(((col+x)/4,(1-row+y)/2))
            # Separately packed charts for a receiver lightmap, including margins.
            light.append(((col+.03+x*.94)/4,(1-row+.03+y*.94)/2))
        faces.append(tuple(range(4*i,4*i+4)))
    mesh = bpy.data.meshes.new('Concourse.receivers')
    mesh.from_pydata(vertices,[],faces)
    obj = bpy.data.objects.new('Concourse.materials',mesh)
    bpy.context.scene.collection.objects.link(obj)
    for name,coords in [('Material',primary),('Lightmap',light)]:
        layer = mesh.uv_layers.new(name=name)
        for k,p in enumerate(coords):
            layer.data[k].uv = p
    mesh.uv_layers.active_index = 0
    mesh.uv_layers[0].active_render = True
    mat = graph('Baking scratch')
    target = node(mat,'TexImage',0,0)
    mat.node_tree.nodes.active = target
    mesh.materials.append(mat)
    return obj,target


def bake():
    c = bpy.context
    scene = c.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 5
    scene.cycles.samples = 1 if DRAFT else 4
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.seed = 1007
    scene.render.bake.target = 'IMAGE_TEXTURES'
    scene.render.bake.normal_space = 'TANGENT'
    masters = [data_source(i) for i in range(8)]
    obj, target = receiver()
    for src,_ in masters:
        src.select_set(True)
    obj.select_set(True)
    c.view_layer.objects.active = obj
    c.view_layer.update()
    polys = sum(len(src.evaluated_get(c.evaluated_depsgraph_get()).data.polygons) for src,_ in masters)
    print('Reference quads',polys,flush=True)
    start = time.monotonic()
    stats = {'engine':'Cycles', 'blender':bpy.app.version_string,'samples':scene.cycles.samples,
             'reference_quads':polys,'receiver_quads':len(obj.data.polygons),'maps':{}}
    for channel in ['base','normal','orm']:
        for _,set_pass in masters:
            set_pass(channel)
        n = 128 if DRAFT else 512
        img = bpy.data.images.new('Target.'+channel,width=4*n,height=2*n,alpha=False,
                                   float_buffer=True,is_data=True)
        target.image = img
        c.view_layer.update()
        print('Baking',channel,round(time.monotonic()-start,2),flush=True)
        status = bpy.ops.object.bake(type='NORMAL' if channel=='normal' else 'EMIT',
            use_selected_to_active=True,margin=0,cage_extrusion=.012,max_ray_distance=.025,
            use_clear=True,uv_layer='Material')
        assert status=={'FINISHED'}
        values = np.empty(4*n*2*n*4,'f')
        img.pixels.foreach_get(values)
        pixels = np.flipud(values.reshape((2*n,4*n,4)))[:,:,:3]
        assert np.isfinite(pixels).all()
        if channel=='base':
            pixels = np.where(pixels<=.0031308,pixels*12.92,1.055*np.maximum(pixels,0)**(1/2.4)-.055)
        tile = np.rint(255*np.clip(pixels,0,1)).astype('uint8')
        if channel=='normal':
            assert np.min(tile[:,:,2])>113
        else:
            assert not np.any(np.max(tile,axis=2)==0)
        path = OUT/(channel+'.png')
        Image.fromarray(tile).save(path,compress_level=7)
        chart = tile.reshape((2,n,4,n,3)).transpose(0,2,1,3,4).reshape((8,n,n,3))
        means = np.round(chart.mean((1,2)),2).tolist()
        stats['maps'][channel] = {'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
                                  'tile_means':means,
                                  'tile_stddev':np.round(chart.std((1,2)),2).tolist()}
        print(channel,means,round(time.monotonic()-start,2),flush=True)
        target.image = None
        bpy.data.images.remove(img)
    for src,set_pass in masters:
        set_pass('normal')
        src.select_set(False)
        src.modifiers[0].levels = 6
    high.hide_render = True
    high.hide_viewport = True
    obj.data.materials.clear()
    stats['tiles'] = [dict(slot=i,name=s[0],width_m=s[1]) for i,s in enumerate(SPECS)]
    (OUT/'palette.json').write_bytes((json.dumps(stats,indent=2)+'\n').encode())
    return obj


def pbr(obj):
    """Surface shader. GLB gets compact preview maps, .blend keeps the original size."""
    mat = graph('Airport / Physical surface palette')
    link = mat.node_tree.links.new
    output = node(mat,'OutputMaterial',620,108)
    shader = node(mat,'BsdfPrincipled',276,108)
    uv = node(mat,'UVMap',-1230,10)
    uv.uv_map = 'Material'
    maps = {}
    for i,key in enumerate(('base','normal','orm')):
        img = Image.open(OUT/(key+'.png')).convert('RGB')
        preview = img.resize((512,256),Image.Resampling.BOX)
        pic = image_file('preview.'+key,np.asarray(preview),key=='base')
        tex = sampler(mat,pic,452-354*i)
        maps[key] = tex
        link(uv.outputs[0],tex.inputs[0])
    link(maps['base'].outputs[0],shader.inputs['Base Color'])
    normal = node(mat,'NormalMap',-197,74)
    normal.uv_map = 'Material'
    link(maps['normal'].outputs[0],normal.inputs['Color'])
    link(normal.outputs[0],shader.inputs['Normal'])
    split = node(mat,'SeparateColor',-445,-256)
    link(maps['orm'].outputs[0],split.inputs[0])
    link(split.outputs[1],shader.inputs['Roughness'])
    link(split.outputs[2],shader.inputs['Metallic'])
    meta = bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
    meta.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    meta.nodes.new('NodeGroupInput')
    sink = node(mat,'Group',-197,-279)
    sink.node_tree = meta
    link(split.outputs[0],sink.inputs['Occlusion'])
    link(shader.outputs[0],output.inputs[0])
    obj.data.materials.append(mat)
    return maps


def export(obj):
    maps = pbr(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    glb = OUT/'palette.glb'
    bpy.ops.export_scene.gltf(
        filepath=str(glb),export_format='GLB',use_selection=True,
        export_yup=True,export_texcoords=True,export_normals=True,
        export_tangents=True,export_animations=False,export_cameras=False,
        export_lights=False,export_materials='EXPORT',export_extras=False)
    raw = glb.read_bytes()
    magic,version,size,count,kind = struct.unpack_from('<4sIII4s',raw)
    assert (magic,version,size,kind)==(b'glTF',2,len(raw),b'JSON')
    doc = json.loads(raw[20:20+count])
    mesh = doc['meshes'][0]['primitives'][0]
    assert {'TEXCOORD_0','TEXCOORD_1','TANGENT','NORMAL','POSITION'} <= mesh['attributes'].keys()
    assert doc['accessors'][mesh['indices']]['count']==48
    slots = doc['materials'][0]
    p = slots['pbrMetallicRoughness']
    assert slots['occlusionTexture']['index']==p['metallicRoughnessTexture']['index']
    assert len({slots['normalTexture']['index'],p['baseColorTexture']['index'],
                slots['occlusionTexture']['index']})==len(doc['images'])==3
    assert all('uri' not in pic for pic in doc['images'])
    print('GLB OK',len(raw),hashlib.sha256(raw).hexdigest(),flush=True)

    for key,n in maps.items():
        preview = n.image
        atlas = np.asarray(Image.open(OUT/(key+'.png')).convert('RGB'))
        n.image = image_file('baked.'+key,atlas,key=='base')
        bpy.data.images.remove(preview)
    for img in bpy.data.images:
        if img.packed_files:
            img.filepath = '//'+img.name+'.png'
            for item in img.packed_files:
                item.filepath = img.filepath
    bpy.context.scene.unit_settings.system = 'METRIC'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.preferences.filepaths.file_preview_type = 'NONE'
    bpy.data.use_autopack = False
    path = WORK/'palette.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(path),relative_remap=False,compress=False)
    print('Blend saved',path.stat().st_size)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('work',type=Path)
    parser.add_argument('--draft',action='store_true')
    parser.add_argument('--export-only',action='store_true')
    args = parser.parse_args()
    OUT,WORK,DRAFT = args.out.resolve(),args.work.resolve(),args.draft
    OUT.mkdir(exist_ok=True,parents=True)
    WORK.mkdir(exist_ok=True,parents=True)
    assert bpy.app.background and not bpy.data.filepath
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory(dir=WORK) as WD:
        high = bpy.data.collections.new('Original relief masters')
        bpy.context.scene.collection.children.link(high)
        if args.export_only:
            for i in range(8):
                src,_ = data_source(i)
                src.modifiers[0].levels = 6
            high.hide_render = high.hide_viewport = True
            receiver_obj,_ = receiver()
            receiver_obj.data.materials.clear()
        else:
            receiver_obj = bake()
        export(receiver_obj)
