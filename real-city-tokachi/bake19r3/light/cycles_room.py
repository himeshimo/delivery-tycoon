# Himeyama/nambu-simulator af340cc3f68aa757d06a76080041c7ba3a898880
# scripts/bake_room.py. Creator permission. See README.md.
import bpy
import numpy as np


def diffuse(name, albedo):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    out, face = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeBsdfDiffuse")
    face.inputs["Color"].default_value = (*albedo, 1)
    links.new(face.outputs[0], out.inputs["Surface"])
    return m


def emitter(name, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    tree = m.node_tree
    tree.nodes.clear()
    light, out = tree.nodes.new("ShaderNodeEmission"), tree.nodes.new("ShaderNodeOutputMaterial")
    light.inputs["Strength"].default_value = strength
    tree.links.new(light.outputs[0], out.inputs["Surface"])
    return m


def shape(points, sides, material, uv=None, colors=None):
    points = points.reshape(-1, 3)
    count = len(points) // sides
    mesh = bpy.data.meshes.new("shape")
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", np.stack([points[:, 0], -points[:, 2], points[:, 1]], -1).astype(np.float32).ravel())
    mesh.loops.add(len(points))
    mesh.loops.foreach_set("vertex_index", np.arange(len(points), dtype=np.int32))
    mesh.polygons.add(count)
    mesh.polygons.foreach_set("loop_start", np.arange(count, dtype=np.int32) * sides)
    if uv is not None:
        mesh.uv_layers.new(name="uv").data.foreach_set("uv", uv.astype(np.float32).ravel())
    if colors is not None:
        full = np.repeat(np.concatenate([colors, np.ones((count, 1), np.float32)], 1), sides, 0)
        mesh.color_attributes.new("tint", "FLOAT_COLOR", "CORNER").data.foreach_set("color", full.astype(np.float32).ravel())
    mesh.materials.append(material)
    mesh.update(calc_edges=True)
    o = bpy.data.objects.new("shape", mesh)
    bpy.context.collection.objects.link(o)
    return o


def smooth(light, tight, c):
    """計算の粒を、面ごとにならす。埋まっている点は使わない。細かい陰りは tight が持つので、ぼけない。"""
    out = light.copy()
    kernel = np.exp(-(np.arange(-5, 6) ** 2) / (2 * 2.2**2))
    for x, y, nx, ny in c[:, 14:].astype(int):
        if nx < 3:
            continue
        cut = np.s_[y : y + ny, x : x + nx]
        weight = np.where(tight[cut] > 0.04, 1.0, 1e-4)
        value = np.minimum(light[cut], 6 * np.median(light[cut][light[cut] > 0.0001]) + 0.02) * weight
        for axis in (0, 1):
            if weight.shape[axis] > 1:
                value, weight = (sum(k * np.take(v, np.clip(np.arange(v.shape[axis]) + d, 0, v.shape[axis] - 1), axis) for d, k in zip(range(-5, 6), kernel, strict=True)) for v in (value, weight))
        out[cut] = value / weight
    return out



def sample(scene, points, uvs, wide, high, kind, spp):
    probe = diffuse("probe", (0.8, 0.8, 0.8))
    node = probe.node_tree.nodes.new("ShaderNodeTexImage")
    probe.node_tree.nodes.active = node
    image = node.image = bpy.data.images.new("room", wide, high, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    target = shape(points, 4, probe, uv=uvs)
    for name in ("diffuse", "glossy", "transmission", "volume_scatter", "shadow"):
        setattr(target, f"visible_{name}", False)

    def bake(kind, samples):
        scene.cycles.samples = samples
        bpy.ops.object.select_all(action="DESELECT")
        target.select_set(True)
        bpy.context.view_layer.objects.active = target
        more = {"pass_filter": {"DIRECT", "INDIRECT"}} if kind == "DIFFUSE" else {}
        bpy.ops.object.bake(type=kind, margin=0, use_clear=True, **more)
        flat = np.empty(wide * high * 4, np.float32)
        image.pixels.foreach_get(flat)
        print("baked", kind, flush=True)
        return flat.reshape(high, wide, 4)[..., :3].mean(-1)
    value = bake(kind, spp)
    bpy.data.objects.remove(target, do_unlink=True)
    bpy.data.images.remove(image)
    return value
