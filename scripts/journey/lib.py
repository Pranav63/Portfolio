"""Shared helpers for the Singapore to Dubai film: meshes, materials, sky and rendering.

One unit is ten metres. X runs right, Y runs away from the camera, Z is up.
"""
import math
import os
import bpy
import numpy as np
from mathutils import Matrix, Vector

RNG = np.random.default_rng(63)


# ---------- meshes ----------
def add(name, mesh, material=None, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1)):
    obj = bpy.data.objects.new(name, mesh)
    obj.location, obj.rotation_euler, obj.scale = location, rotation, scale
    if material:
        mesh.materials.append(material)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_from(name, verts, faces, smooth=False, slots=None, rnd=None):
    """verts (n,3); faces (m,4) or (m,3) index arrays; slots: material index per face; rnd: (m,3) random per face."""
    verts, faces = np.asarray(verts, dtype=np.float32), np.asarray(faces, dtype=np.int32)
    mesh = bpy.data.meshes.new(name)
    size = faces.shape[1]
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set('co', verts.ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index', faces.ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start', np.arange(0, faces.size, size, dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth', np.full(len(faces), smooth))
    if slots is not None:
        mesh.polygons.foreach_set('material_index', np.asarray(slots, dtype=np.int32))
    if rnd is not None:
        layer = mesh.attributes.new('rnd', 'FLOAT_VECTOR', 'FACE')
        layer.data.foreach_set('vector', np.asarray(rnd, dtype=np.float32).ravel())
    mesh.update(calc_edges=True)
    mesh.validate()
    return mesh


def quads(name, q, slots=None, rnd=None):
    q = np.asarray(q, dtype=np.float32)
    return mesh_from(name, q.reshape(-1, 3), np.arange(len(q) * 4).reshape(-1, 4), slots=slots, rnd=rnd)


def grid(name, fn, nu, nv, close_u=False, close_v=False, flip=False):
    """Smooth surface from fn(u, v) with u, v in 0..1 (numpy arrays in, (..., 3) out)."""
    u = np.linspace(0, 1, nu, endpoint=not close_u)
    v = np.linspace(0, 1, nv, endpoint=not close_v)
    uu, vv = np.meshgrid(u, v)
    pts = np.stack(fn(uu, vv), -1).reshape(-1, 3)
    faces = []
    for j in range(nv if close_v else nv - 1):
        for i in range(nu if close_u else nu - 1):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            c, d = ((j + 1) % nv) * nu + (i + 1) % nu, ((j + 1) % nv) * nu + i
            faces.append((d, c, b, a) if flip else (a, b, c, d))
    return mesh_from(name, pts, faces, smooth=True)


def lathe(name, profile, segments=64):
    """Turn (radius, height) points around Z."""
    p = np.asarray(profile, dtype=float)
    t = np.linspace(0, 1, len(p))
    return grid(name, lambda u, v: (np.interp(v, t, p[:, 0]) * np.cos(u * 2 * np.pi), np.interp(v, t, p[:, 0]) * np.sin(u * 2 * np.pi), np.interp(v, t, p[:, 1])), segments, len(p), close_u=True)


def box(name, size, material, location=(0, 0, 0), rotation=(0, 0, 0), bevel=0.0):
    x, y, z = (s / 2 for s in size)
    v = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    obj = add(name, mesh_from(name, v, f), material, location, rotation)
    if bevel:
        mod = obj.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments = bevel, 3
    return obj


def tube(name, points, radius, material, resolution=4, cyclic=False, radii=None):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', radius, resolution, True
    for line in (points if isinstance(points[0][0], (tuple, list, np.ndarray)) else [points]):
        spline = curve.splines.new('POLY')
        spline.points.add(len(line) - 1)
        for i, (point, co) in enumerate(zip(spline.points, line)):
            point.co = (*co, 1)
            if radii is not None:
                point.radius = radii[i]
        spline.use_cyclic_u = cyclic
    curve.materials.append(material)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def plate(name, outlines, thickness, material, location=(0, 0, 0), rotation=(0, 0, 0), bevel=0.0):
    """Flat 2D outlines (the later ones cut holes in the first), given a thickness."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.fill_mode, curve.extrude, curve.bevel_depth = '2D', 'BOTH', thickness / 2, bevel
    for line in outlines:
        spline = curve.splines.new('POLY')
        spline.points.add(len(line) - 1)
        for point, co in zip(spline.points, line):
            point.co = (co[0], co[1], 0, 1)
        spline.use_cyclic_u = True
    curve.materials.append(material)
    obj = bpy.data.objects.new(name, curve)
    obj.location, obj.rotation_euler = location, rotation
    bpy.context.scene.collection.objects.link(obj)
    return obj


def instances(source, transforms):
    """Copies that share one mesh. transforms: (location, z rotation, scale)."""
    for location, turn, scale in transforms:
        obj = bpy.data.objects.new(source.name, source.data)
        obj.location, obj.rotation_euler = location, (0, 0, turn)
        obj.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
        for mod in source.modifiers:
            new = obj.modifiers.new(mod.name, mod.type)
            for key in ('width', 'segments'):
                if hasattr(mod, key):
                    setattr(new, key, getattr(mod, key))
        bpy.context.scene.collection.objects.link(obj)


def curtain_wall(name, surface, nu, nv, frame=(0.12, 0.2), depth=0.05, fin=0.0):
    """A facade with real panes: glass set back behind mullions and floor edges.

    surface(u, v) -> points; the outward normal is taken from the surface itself.
    Material slot 0 is frame, slot 1 is glass, slot 2 the floor band.
    """
    u, v = np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)
    uu, vv = np.meshgrid(u, v)
    p = np.stack(surface(uu, vv), -1)
    a, b, c, d = p[:-1, :-1].reshape(-1, 3), p[:-1, 1:].reshape(-1, 3), p[1:, 1:].reshape(-1, 3), p[1:, :-1].reshape(-1, 3)
    n = np.cross(b - a, d - a)
    length = np.linalg.norm(n, axis=1, keepdims=True)
    keep = length[:, 0] > 1e-7
    a, b, c, d, n = a[keep], b[keep], c[keep], d[keep], (n / np.maximum(length, 1e-9))[keep]
    fu, fv = frame[0] / 2, frame[1]
    def at(s, t):
        return (a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t
    i0, i1, i2, i3 = at(fu, fv), at(1 - fu, fv), at(1 - fu, 0.98), at(fu, 0.98)
    g = [x - n * depth for x in (i0, i1, i2, i3)]
    out = n * fin
    band0, band1 = at(0, 0) + out, at(1, 0) + out
    band2, band3 = i1 * 0 + at(1, fv) + out, at(0, fv) + out
    k = len(a)
    parts = [
        (np.stack([band0, band1, band2, band3], 1), 2),
        (np.stack([band3, band2, at(1, fv), at(0, fv)], 1), 2),
        (np.stack([at(0, 0), at(1, 0), band1, band0], 1), 2),
        (np.stack([at(0, fv), i0, i3, at(0, 1)], 1), 0),
        (np.stack([i1, at(1, fv), at(1, 1), i2], 1), 0),
        (np.stack([i0, g[0], g[3], i3], 1), 0),
        (np.stack([g[1], i1, i2, g[2]], 1), 0),
        (np.stack([i0, i1, g[1], g[0]], 1), 2),
        (np.stack(g, 1), 1),
    ]
    q = np.concatenate([part for part, _ in parts])
    slots = np.concatenate([np.full(k, slot) for _, slot in parts])
    rnd = np.tile(RNG.random((k, 3)), (len(parts), 1))
    return quads(name, q, slots, rnd)


# ---------- materials ----------
HAZE = {'color': (0.62, 0.74, 0.88), 'density': 0.0016}


class Graph:
    def __init__(self, tree):
        self.tree, self.nodes, self.links = tree, tree.nodes, tree.links

    def node(self, kind, inputs=None, **props):
        node = self.nodes.new(kind)
        for key, value in props.items():
            setattr(node, key, value)
        for key, value in (inputs or {}).items():
            socket = node.inputs[key]
            if isinstance(value, bpy.types.NodeSocket):
                self.links.new(value, socket)
            else:
                socket.default_value = value
        return node

    def math(self, op, a, b=0.0, clamp=False):
        return self.node('ShaderNodeMath', {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]

    def vec(self, op, a, b=(0, 0, 0), scale=None):
        node = self.node('ShaderNodeVectorMath', {0: a, 1: b}, operation=op)
        if scale is not None:
            node.inputs['Scale'].default_value = scale if not isinstance(scale, bpy.types.NodeSocket) else 1
            if isinstance(scale, bpy.types.NodeSocket):
                self.links.new(scale, node.inputs['Scale'])
        return node.outputs['Value' if op in ('LENGTH', 'DOT_PRODUCT') else 'Vector']

    def mix(self, fac, a, b):
        node = self.node('ShaderNodeMix', data_type='RGBA')
        for index, value in ((0, fac), (6, a), (7, b)):
            if isinstance(value, bpy.types.NodeSocket):
                self.links.new(value, node.inputs[index])
            else:
                node.inputs[index].default_value = value if index == 0 else (*value, 1)[:4]
        return node.outputs[2]

    def ramp(self, value, low, high, a=0.0, b=1.0):
        node = self.node('ShaderNodeMapRange', {0: value, 1: low, 2: high, 3: a, 4: b}, interpolation_type='SMOOTHSTEP')
        return node.outputs[0]

    def noise(self, vector, scale, detail=6.0, rough=0.55, w=None):
        node = self.node('ShaderNodeTexNoise', {'Scale': scale, 'Detail': detail, 'Roughness': rough}, noise_dimensions='4D' if w is not None else '3D')
        self.links.new(vector, node.inputs['Vector'])
        if w is not None:
            node.inputs['W'].default_value = w
        return node.outputs[0]


def material(name, build):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    g = Graph(mat.node_tree)
    g.nodes.clear()
    shader = build(g)
    out = g.node('ShaderNodeOutputMaterial')
    # Distance haze: far things pick up the colour of the horizon.
    view = g.node('ShaderNodeCameraData').outputs['View Distance']
    path = g.node('ShaderNodeLightPath').outputs['Is Camera Ray']
    amount = g.math('SUBTRACT', 1.0, g.math('EXPONENT', g.math('MULTIPLY', view, -HAZE['density'])))
    haze = g.node('ShaderNodeEmission', {'Color': (*HAZE['color'], 1), 'Strength': HAZE.get('strength', 1.0)}, label='haze')
    final = g.node('ShaderNodeMixShader', {0: g.math('MULTIPLY', amount, path), 1: shader, 2: haze.outputs[0]})
    g.links.new(final.outputs[0], out.inputs[0])
    return mat


def paint(name, color, rough=0.5, metal=0.0, bump=0.0, scale=6.0, vary=0.0, coat=0.0, glow=None):
    def build(g):
        inputs = {'Base Color': (*color, 1), 'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': 0.05}
        if bump or vary:
            position = g.node('ShaderNodeNewGeometry').outputs['Position']
            noise = g.noise(position, scale)
            if vary:
                inputs['Base Color'] = g.mix(g.ramp(noise, 0.3, 0.7), tuple(c * (1 - vary) for c in color), color)
            if bump:
                inputs['Normal'] = g.node('ShaderNodeBump', {'Height': noise, 'Strength': bump, 'Distance': 0.02}).outputs[0]
        if glow:
            inputs['Emission Color'], inputs['Emission Strength'] = (*glow[0], 1), glow[1]
        return g.node('ShaderNodeBsdfPrincipled', inputs).outputs[0]
    return material(name, build)


def glass(name, tint=(0.30, 0.42, 0.48), dark=(0.012, 0.02, 0.026), lit=0.0, strength=6.0, mirror=0.55, wobble=0.012, warm=(1.0, 0.62, 0.28)):
    """Curtain-wall glass. Each pane is tilted and tinted a little differently, and some are lit from inside."""
    def build(g):
        rnd = g.node('ShaderNodeAttribute', attribute_name='rnd').outputs['Vector']
        parts = g.node('ShaderNodeSeparateXYZ', {0: rnd}).outputs
        normal = g.node('ShaderNodeNewGeometry').outputs['Normal']
        tilt = g.vec('SCALE', g.vec('SUBTRACT', rnd, (0.5, 0.5, 0.5)), scale=wobble)
        normal = g.vec('NORMALIZE', g.vec('ADD', normal, tilt))
        base = g.mix(mirror, g.mix(g.ramp(parts[0], 0.55, 1.0), dark, tuple(min(1, c * 5) for c in dark)), tint)
        on = g.math('MULTIPLY', g.math('LESS_THAN', parts[1], lit), g.math('ADD', 0.25, parts[2]))
        light = g.mix(parts[2], warm, (1.0, 0.86, 0.66))
        return g.node('ShaderNodeBsdfPrincipled', {'Base Color': base, 'Metallic': mirror, 'Roughness': 0.035, 'IOR': 1.7, 'Normal': normal, 'Emission Color': light, 'Emission Strength': g.math('MULTIPLY', on, strength)}).outputs[0]
    return material(name, build)


def leaves(name, color, tip):
    def build(g):
        info = g.node('ShaderNodeObjectInfo').outputs['Random']
        rnd = g.node('ShaderNodeSeparateXYZ', {0: g.node('ShaderNodeAttribute', attribute_name='rnd').outputs['Vector']}).outputs[0]
        tone = g.mix(g.math('MULTIPLY', g.math('ADD', info, rnd), 0.5), color, tip)
        diffuse = g.node('ShaderNodeBsdfPrincipled', {'Base Color': tone, 'Roughness': 0.45, 'Specular IOR Level': 0.35}).outputs[0]
        through = g.node('ShaderNodeBsdfTranslucent', {'Color': tone}).outputs[0]
        return g.node('ShaderNodeMixShader', {0: 0.32, 1: diffuse, 2: through}).outputs[0]
    return material(name, build)


def water(name='water', deep=(0.004, 0.022, 0.028), ripple=1.0, rough=0.03, phase=0.0, scale=1.0):
    def build(g):
        position = g.node('ShaderNodeNewGeometry').outputs['Position']
        view = g.node('ShaderNodeCameraData').outputs['View Distance']
        long = g.node('ShaderNodeMapping', {'Vector': position, 'Scale': (0.55, 1.5, 1)}).outputs[0]
        small = g.noise(long, 5.0 * scale, 5, 0.6, w=phase)
        large = g.noise(long, 0.7 * scale, 3, 0.5, w=phase * 0.4)
        height = g.math('ADD', g.math('MULTIPLY', small, 0.35), large)
        # Ripples too small to see far away become roughness instead of sparkle.
        fade = g.math('DIVIDE', 1.0, g.math('ADD', 1.0, g.math('MULTIPLY', view, 0.012)))
        bump = g.node('ShaderNodeBump', {'Height': height, 'Strength': g.math('MULTIPLY', fade, 0.42 * ripple), 'Distance': 0.12}, label='ripple').outputs[0]
        roughness = g.math('ADD', rough, g.math('MULTIPLY', g.math('SUBTRACT', 1.0, fade), 0.14))
        return g.node('ShaderNodeBsdfPrincipled', {'Base Color': (*deep, 1), 'Roughness': roughness, 'IOR': 1.333, 'Specular IOR Level': 0.6, 'Normal': bump}).outputs[0]
    return material(name, build)


def set_phase(mat, value):
    for node in mat.node_tree.nodes:
        if node.type == 'TEX_NOISE' and node.noise_dimensions == '4D':
            node.inputs['W'].default_value = value * (1 if node.inputs['Scale'].default_value > 2 else 0.4)


# ---------- plants ----------
def broadleaf(name, leaf, bark, height=1.4, spread=0.75, count=2600, seed=1):
    rng = np.random.default_rng(seed)
    blobs = [(rng.normal(0, spread * 0.42), rng.normal(0, spread * 0.42), height * rng.uniform(0.55, 0.95), spread * rng.uniform(0.34, 0.6)) for _ in range(9)]
    q = []
    for _ in range(count):
        x, y, z, r = blobs[rng.integers(len(blobs))]
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        centre = np.array([x, y, z]) + d * r * rng.uniform(0.72, 1.05) * np.array([1, 1, 0.72])
        side = np.cross(d, rng.normal(size=3))
        side /= np.linalg.norm(side)
        up = np.cross(d, side) + d * rng.uniform(-0.5, 0.5)
        s = rng.uniform(0.028, 0.055) * (height / 1.4)
        q.append([centre - side * s - up * s, centre + side * s - up * s, centre + side * s * 0.5 + up * s, centre - side * s * 0.5 + up * s])
    crown = quads(name, q, slots=np.zeros(count, int), rnd=np.repeat(rng.random((count, 1)), 3, 1))
    trunk = []
    for k in range(6):
        a, b = k * math.pi / 3, (k + 1) * math.pi / 3
        r = 0.035 * height
        trunk.append([(r * math.cos(a), r * math.sin(a), 0), (r * math.cos(b), r * math.sin(b), 0), (r * .6 * math.cos(b), r * .6 * math.sin(b), height * .7), (r * .6 * math.cos(a), r * .6 * math.sin(a), height * .7)])
    return join(name, [(crown, leaf), (quads(name + 't', trunk), bark)])


def palm(name, leaf, bark, height=1.1, frond=0.55, seed=3):
    rng = np.random.default_rng(seed)
    q, bend = [], rng.uniform(-0.12, 0.12, 2)
    top = np.array([bend[0], bend[1], height])
    fronds = 22
    for f in range(fronds):
        angle, lift = f * 2.39996, rng.uniform(0.15, 1.05)
        out = np.array([math.cos(angle), math.sin(angle), 0])
        side = np.array([-out[1], out[0], 0])
        steps = 16
        for s in range(1, steps):
            t = s / steps
            spine = top + out * frond * t * (0.55 + 0.45 * math.cos(lift * .7)) + np.array([0, 0, frond * (lift * t - 1.25 * t * t)])
            width = frond * 0.30 * math.sin(math.pi * (0.12 + 0.86 * t)) * rng.uniform(.85, 1.1)
            for sign in (-1, 1):
                tipp = spine + side * sign * width + out * width * 0.55 - np.array([0, 0, width * 0.5])
                w = out * frond * 0.016
                q.append([spine - w, spine + w, tipp + w * .2, tipp - w * .2])
    crown = quads(name, q, rnd=np.repeat(rng.random((len(q), 1)), 3, 1))
    trunk = []
    for h in range(8):
        for k in range(7):
            a, b = k * 2 * math.pi / 7, (k + 1) * 2 * math.pi / 7
            def ring(ang, lv):
                t = lv / 8
                r = 0.034 * height * (1.25 - 0.5 * t) * (1.06 if lv == h else 0.97)
                return (bend[0] * t * t + r * math.cos(ang), bend[1] * t * t + r * math.sin(ang), height * t)
            trunk.append([ring(a, h), ring(b, h), ring(b, h + 1), ring(a, h + 1)])
    return join(name, [(crown, leaf), (quads(name + 't', trunk), bark)])


def join(name, parts):
    """Merge meshes into one object, one material slot each."""
    verts, faces, slots, rnds, offset = [], [], [], [], 0
    for index, (mesh, _) in enumerate(parts):
        co = np.empty(len(mesh.vertices) * 3, np.float32)
        mesh.vertices.foreach_get('co', co)
        loops = np.empty(len(mesh.loops), np.int32)
        mesh.loops.foreach_get('vertex_index', loops)
        count = len(mesh.polygons)
        rnd = np.zeros(count * 3, np.float32)
        if 'rnd' in mesh.attributes:
            mesh.attributes['rnd'].data.foreach_get('vector', rnd)
        verts.append(co.reshape(-1, 3)); faces.append(loops.reshape(count, -1) + offset)
        slots.append(np.full(count, index)); rnds.append(rnd.reshape(-1, 3))
        offset += len(mesh.vertices)
        bpy.data.meshes.remove(mesh)
    merged = mesh_from(name, np.concatenate(verts), np.concatenate(faces), slots=np.concatenate(slots), rnd=np.concatenate(rnds))
    obj = bpy.data.objects.new(name, merged)
    for _, mat in parts:
        merged.materials.append(mat)
    return obj


# ---------- sky, camera, rendering ----------
def sky(elevation, turn, strength=1.0, cover=0.5, cloud=(1, 1, 1), cloud_strength=1.0, sun=1.0, dust=1.0, scale=0.9, seed=0.0):
    """A physical sky with a sun, and a thin layer of cloud painted over it."""
    world = bpy.data.worlds.new('sky')
    bpy.context.scene.world = world
    world.use_nodes = True
    g = Graph(world.node_tree)
    g.nodes.clear()
    tex = g.node('ShaderNodeTexSky')
    tex.sky_type = 'MULTIPLE_SCATTERING'
    tex.sun_elevation, tex.sun_rotation, tex.sun_intensity = math.radians(elevation), math.radians(turn), sun
    tex.sun_size = math.radians(0.7)
    for key, value in (('aerosol_density', dust), ('air_density', 1.0), ('ozone_density', 1.6)):
        if hasattr(tex, key):
            setattr(tex, key, value)
    ray = g.node('ShaderNodeTexCoord').outputs['Generated']
    xyz = g.node('ShaderNodeSeparateXYZ', {0: ray}).outputs
    height = g.math('ADD', g.math('MAXIMUM', xyz[2], 0.0), 0.09)
    plane = g.node('ShaderNodeCombineXYZ', {0: g.math('DIVIDE', xyz[0], height), 1: g.math('DIVIDE', xyz[1], height), 2: seed}).outputs[0]
    noise = g.noise(plane, scale, 9, 0.6)
    patch = g.noise(plane, scale * 0.28, 3, 0.5)
    amount = g.ramp(g.math('ADD', g.math('MULTIPLY', noise, 0.72), g.math('MULTIPLY', patch, 0.45)), 0.86 - cover * 0.6, 1.12 - cover * 0.55)
    amount = g.math('MULTIPLY', amount, g.ramp(xyz[2], 0.0, 0.16))
    painted = g.mix(g.math('MULTIPLY', amount, 0.86), (0, 0, 0), (1, 1, 1))
    base = g.node('ShaderNodeBackground', {'Color': tex.outputs[0], 'Strength': strength}).outputs[0]
    over = g.node('ShaderNodeBackground', {'Color': (*cloud, 1), 'Strength': cloud_strength}).outputs[0]
    final = g.node('ShaderNodeMixShader', {0: painted, 1: base, 2: over}).outputs[0]
    out = g.node('ShaderNodeOutputWorld')
    g.links.new(final, out.inputs[0])
    return tex


def ground(size=4000, z=0.0, mat=None, name='sea', y=0.0):
    s = size / 2
    return add(name, mesh_from(name, [(-s, -s + y, z), (s, -s + y, z), (s, s + y, z), (-s, s + y, z)], [(0, 1, 2, 3)]), mat)


def reset(samples=96, exposure=0.0, look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'METAL'
    cycles = scene.cycles
    cycles.device, cycles.samples, cycles.use_adaptive_sampling, cycles.adaptive_threshold = 'GPU', samples, True, 0.02
    cycles.use_denoising, cycles.denoiser = True, 'OPENIMAGEDENOISE'
    cycles.max_bounces, cycles.diffuse_bounces, cycles.glossy_bounces, cycles.transmission_bounces = 6, 2, 4, 4
    cycles.sample_clamp_indirect, cycles.caustics_reflective, cycles.caustics_refractive = 4.0, False, False
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = look
    scene.view_settings.exposure = exposure
    scene.render.image_settings.file_format = 'PNG'
    return scene


def camera(eye, target, fov=36, roll=0.0, focus=None, fstop=2.8):
    scene = bpy.context.scene
    if not scene.camera:
        cam = bpy.data.cameras.new('cam')
        scene.camera = bpy.data.objects.new('cam', cam)
        scene.collection.objects.link(scene.camera)
        cam.clip_start, cam.clip_end = 0.05, 20000
        cam.sensor_fit = 'VERTICAL'
    cam = scene.camera
    cam.data.angle_y = math.radians(fov)
    direction = Vector(target) - Vector(eye)
    cam.location = eye
    cam.rotation_euler = (direction.to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(roll, 3, 'Z')).to_euler()
    cam.data.dof.use_dof = focus is not None
    if focus is not None:
        cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = focus, fstop


def ease(t):
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    if isinstance(a, (tuple, list)):
        return tuple(x + (y - x) * t for x, y in zip(a, b))
    return a + (b - a) * t


def render(path, width, height):
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)
