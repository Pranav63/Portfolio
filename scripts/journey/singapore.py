"""Marina Bay Sands from the bay, with the ArtScience Museum and the Supertrees."""
import math
import numpy as np
from lib import *

H = 19.4


def tower(xc, yc, turn, mats, width=6.4):
    """Two curved slabs that stand apart at the ground and meet two thirds of the way up."""
    frame, pane, band, white = mats
    cos, sin = math.cos(turn), math.sin(turn)
    def place(x, y, z):
        return xc + x * cos - y * sin, yc + x * sin + y * cos, z
    thick = 1.35
    flare = lambda v: np.clip(1 - v / 0.68, 0, 1) ** 1.7
    wide = lambda v: width * (1 + 0.085 * np.clip(1 - v, 0, 1) ** 2)
    front = lambda v: -thick - 1.5 * flare(v)          # leg towards the bay
    back = lambda v: thick + 4.6 * flare(v)            # leg towards the sea leans much further
    def face(y_of, sign):
        def fn(u, v):
            return place((u - 0.5) * wide(v) * sign, y_of(v), v * H)
        return fn
    def end(y0, y1, side):
        def fn(u, v):
            a, b = (y0(v), y1(v)) if side > 0 else (y1(v), y0(v))
            return place(side * wide(v) / 2, a + (b - a) * u, v * H)
        return fn
    inner_f, inner_b = (lambda v: front(v) + thick), (lambda v: back(v) - thick)
    walls = [(face(front, 1), 30), (face(inner_f, -1), 30), (face(back, -1), 30), (face(inner_b, 1), 30)]
    for fn, columns in walls:
        mesh = curtain_wall('mbs', fn, columns, 55, frame=(0.07, 0.13), depth=0.05, fin=0.06)
        obj = add('mbs', mesh)
        for m in (frame, pane, band):
            mesh.materials.append(m)
    # The narrow ends are solid, with a recessed strip of windows down the middle.
    for y0, y1 in ((front, inner_f), (inner_b, back)):
        for side in (-1, 1):
            add('end', grid('end', end(y0, y1, side), 2, 40), white)
            mid = curtain_wall('endglass', (lambda u, v, y0=y0, y1=y1, side=side: place(side * (wide(v) / 2 + 0.012), *( (y0(v) + (y1(v) - y0(v)) * (0.36 + 0.28 * (u if side > 0 else 1 - u))), v * H))), 2, 55, frame=(0.1, 0.2), depth=0.0)
            add('endglass', mid)
            for m in (frame, pane, band):
                mid.materials.append(m)
    # A slim glass spine marks the split in the middle of each face.
    for x in (-0.05, ):
        spine = grid('spine', lambda u, v: place(x + (u - 0.5) * 0.34, front(v) - 0.075, v * H), 2, 30)
        add('spine', spine, white)


def skypark(centres, white, deck, tree, small, water_mat, rail):
    """The long boat on top. It follows the arc of the towers and hangs out past the left one."""
    def axis(t):
        x = -19.5 + 34.5 * t
        return x, 6.2 + 0.0105 * (x + 1) ** 2 * 0.55
    def half(t):
        return 2.05 * np.sin(np.pi * np.clip(t, 0.0, 1) ** 0.74) ** 0.42 + 0.02
    base = H + 0.55
    def hull(u, v):
        x, y = axis(v)
        a = np.pi * (1 + u)
        w = half(v)
        return x, y + np.cos(a) * w, base + 1.25 + np.sin(a) * (0.35 + 0.95 * (w / 2.07))
    add('hull', grid('hull', hull, 36, 160, flip=True), white)
    def top(u, v):
        x, y = axis(v)
        return x, y + (u * 2 - 1) * half(v), 0 * u + base + 1.25
    add('deck', grid('deck', top, 8, 160), deck)
    edge = [(axis(t)[0], axis(t)[1] + s * half(t), base + 1.3) for s, ts in ((-1, np.linspace(0, 1, 120)), (1, np.linspace(1, 0, 120))) for t in ts]
    tube('rim', edge, 0.07, white, cyclic=True)
    tube('rail', [(x, y, z + 0.16) for x, y, z in edge], 0.012, rail, resolution=1, cyclic=True)
    def pool(u, v):
        t = 0.36 + 0.42 * v
        x, y = axis(t)
        return x, y - half(t) + 0.12 + 0.62 * u, 0 * u + base + 1.29
    add('pool', grid('pool', pool, 3, 60), water_mat)
    rng = np.random.default_rng(5)
    spots = []
    for t in np.linspace(0.08, 0.95, 74):
        x, y = axis(t)
        for side in (rng.uniform(-0.1, 0.3), rng.uniform(0.35, 0.85)):
            if rng.random() < 0.86:
                spots.append(((x + rng.uniform(-.2, .2), y + side * half(t), base + 1.25), rng.uniform(0, 6.3), rng.uniform(0.5, 0.95)))
    instances(tree, spots[::2])
    instances(small, spots[1::2])
    for t, w in ((0.30, 1.6), (0.56, 1.9), (0.84, 1.6)):
        x, y = axis(t)
        box('pavilion', (w, 1.5, 0.42), white, (x, y + 0.5, base + 1.5), bevel=0.05)
        box('roof', (w + .5, 1.9, 0.07), white, (x, y + 0.5, base + 1.78), bevel=0.03)
    # Splayed struts carry the boat down onto the three towers.
    for xc, yc in centres:
        struts = [[(xc + dx, yc + dy, H - .05), (xc + dx * 1.25, yc + dy * 1.2, base + 0.6)] for dx in np.linspace(-2.6, 2.6, 7) for dy in (-1, 1)]
        tube('struts', struts, 0.09, white)


def lotus(centre, white, dark):
    """ArtScience Museum: ten fingers of different heights around an open bowl."""
    cx, cy = centre
    heights = [5.6, 5.0, 4.2, 3.4, 2.9, 2.6, 2.9, 3.5, 4.4, 5.2]
    for k, h in enumerate(heights):
        a = k / 10 * 2 * math.pi + 1.9
        reach = 1.5 + h * 0.52
        def petal(u, v, a=a, h=h, reach=reach):
            r = 0.55 + (reach - 0.55) * np.sin(v * np.pi / 2) ** 0.9
            z = 0.5 + h * (1 - np.cos(v * np.pi / 2)) ** 0.86
            half = 0.30 + 0.62 * v ** 0.9
            ang = 2 * np.pi * u
            across, thick = np.cos(ang) * half, np.sin(ang) * (0.30 + 0.12 * v)
            slope = v * np.pi / 2
            out, up = r - thick * np.sin(slope) * .85, z + thick * np.cos(slope) * .85
            return cx + out * np.cos(a) - across * np.sin(a), cy + out * np.sin(a) + across * np.cos(a), up
        add('petal', grid('petal', petal, 36, 40, close_u=True), white)
        end = [petal(np.array(u), np.array(1.0)) for u in np.linspace(0, 1, 36, endpoint=False)]
        c = np.mean(end, axis=0)
        add('skylight', mesh_from('skylight', [*end, c], [(i, (i + 1) % 36, 36) for i in range(36)]), dark)
    add('bowl', lathe('bowl', [(0.1, 0.35), (0.9, 0.42), (1.1, 0.75), (0.7, 1.05), (0.1, 1.1)]), white, (cx, cy, 0))
    add('lilypond', lathe('lilypond', [(0, 0.44), (3.6, 0.44), (3.7, 0.4), (3.7, 0.0)]), dark, (cx, cy, 0))


def supertree(at, height, steel, green, rng):
    x, y = at
    trunk = lathe('trunk', [(0.34 * height / 4, 0), (0.26 * height / 4, height * .3), (0.24 * height / 4, height * .62), (0.36 * height / 4, height * .78)], 40)
    obj = add('trunk', trunk, green, (x, y, 0.4))
    tex = bpy.data.textures.new('plants', 'CLOUDS')
    tex.noise_scale = 0.12
    sub = obj.modifiers.new('sub', 'SUBSURF'); sub.levels = sub.render_levels = 3
    mod = obj.modifiers.new('plants', 'DISPLACE'); mod.texture, mod.strength = tex, 0.16
    crown = height * 0.42
    ribs = []
    for k in range(44):
        a = k / 44 * 2 * math.pi
        line = []
        for s in np.linspace(0, 1, 14):
            r = 0.27 * height / 4 + crown * max(0, (s - .42) / .58) ** 1.7
            z = height * (0.10 + 0.9 * (s if s < .42 else .42 + .58 * math.sin((s - .42) / .58 * math.pi / 2) ** .9))
            tw = a + 0.35 * s * (1 if k % 2 else -1)
            line.append((x + r * math.cos(tw), y + r * math.sin(tw), 0.4 + z))
        ribs.append(line)
    tube('ribs', ribs, 0.022 * height / 4, steel, resolution=1)
    for r, z in ((1.0, 1.0), (.72, .985), (.46, .95)):
        tube('hoop', [(x + crown * r * 1.06 * math.cos(a), y + crown * r * 1.06 * math.sin(a), 0.4 + height * z) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)], 0.02 * height / 4, steel, resolution=1, cyclic=True)


def dome(at, size, ribs, pane):
    """The cooled conservatories: a glass shell under steel arches."""
    x, y = at
    sx, sy, sz = size
    def shell(u, v):
        a, b = np.pi * u, np.pi * (v - .5)
        k = np.cos(b) ** .8
        return x + sx * np.sin(b), y - np.cos(a) * sy * k, .3 + np.sin(a) * sz * k * (1 - .25 * np.sin(b))
    mesh = curtain_wall('dome', shell, 26, 34, frame=(.07, .06), depth=.02)
    add('dome', mesh)
    for m in (ribs, pane, ribs):
        mesh.materials.append(m)
    arches = []
    for v in np.linspace(.07, .93, 13):
        pts = shell(np.linspace(0, 1, 30), np.full(30, v))
        arches.append([(px, y + (py - y) * 1.06, pz * 1.07) for px, py, pz in zip(*pts)])
    tube('arches', arches, .055, ribs)


def build():
    HAZE.update(color=(0.62, 0.70, 0.82), density=0.0014, strength=0.55)
    white = paint('white', (0.78, 0.79, 0.78), 0.38, bump=.02, scale=3, vary=.05, coat=.2)
    concrete = paint('concrete', (0.55, 0.53, 0.49), 0.8, bump=.15, scale=9, vary=.18)
    stone = paint('stone', (0.62, 0.59, 0.54), 0.6, bump=.05, scale=14, vary=.1)
    steel = paint('steel', (0.60, 0.62, 0.64), 0.28, metal=1)
    plum = paint('plum', (0.36, 0.10, 0.19), 0.42, metal=.35, vary=.15)
    deck = paint('timber', (0.34, 0.22, 0.14), 0.6, vary=.3, scale=20)
    dark = paint('dark', (0.03, 0.045, 0.05), 0.08, coat=1)
    pane = glass('pane', (0.26, 0.40, 0.50), dark=(.006, .014, .02), lit=0.05, strength=.5, mirror=.62, wobble=.02)
    clear = glass('clear', (0.62, 0.74, 0.78), dark=(.02, .035, .03), mirror=.5)
    green = leaves('green', (0.028, 0.085, 0.016), (0.11, 0.20, 0.035))
    planted = paint('planted', (0.10, 0.17, 0.055), .85, bump=1, scale=22, vary=.75)
    lawn = paint('lawn', (0.075, 0.14, 0.035), .9, bump=.6, scale=30, vary=.35)
    bark = paint('bark', (0.16, 0.12, 0.09), .9)
    pool = paint('pool', (0.03, 0.30, 0.36), .05, coat=1)
    sea = water(deep=(0.006, 0.042, 0.05), ripple=1.15)

    ground(mat=sea)
    # Land behind the promenade.
    box('land', (520, 190, .8), lawn, (40, 97, 0))
    box('quay', (260, 3.4, .62), stone, (40, 2.5, .1), bevel=.03)
    for k in range(4):
        box('step', (150, .3, .5 - k * .1), stone, (30, .75 - k * .3, .1 - k * .02))
    trees = [broadleaf('rain' + str(i), green, bark, height=h, spread=s, seed=i, count=3400) for i, (h, s) in enumerate(((1.3, .8), (1.05, .62), (1.55, 1.0)))]
    palms = [palm('palm' + str(i), green, bark, height=h, seed=i + 2) for i, h in enumerate((1.15, .95, 1.35))]

    centres = [(-8.8, 6.9), (0.1, 6.25), (9.0, 6.85)]
    mats = (steel, pane, white, white)
    for (x, y), turn in zip(centres, (.075, 0, -.075)):
        tower(x, y, turn, mats)
    skypark(centres, white, deck, palms[1], trees[1], pool, steel)

    # The Shoppes: a long glass hall under curved roofs, along the water.
    def hall(u, v):
        x = -11.5 + 27.5 * u
        return x, 3.35 - 0.0 * v - .25 * np.sin(np.pi * u), .4 + 1.65 * v
    mesh = curtain_wall('shoppes', hall, 64, 3, frame=(.09, .08), depth=.05, fin=.03)
    add('shoppes', mesh)
    for m in (steel, clear, white):
        mesh.materials.append(m)
    for k in range(9):
        xc = -10 + k * 3.05
        def roof(u, v, xc=xc):
            return xc + (u - .5) * 3.0, 2.7 + 3.0 * v, 1.95 + .95 * np.sin(np.pi * np.clip(v * .92 + .04, 0, 1)) ** .6 * (.86 + .14 * np.sin(np.pi * u))
        obj = add('roof', grid('roof', roof, 10, 22), white)
        solid = obj.modifiers.new('solid', 'SOLIDIFY'); solid.thickness = .09
    lotus((-15.6, 3.2), white, dark)
    # Glass pavilion standing in the water.
    pts = [(-2.2, -3.6), (-.2, -4.3), (1.5, -3.5), (1.2, -2.2), (-1.5, -2.0)]
    tops = [(-1.8, -3.3, 1.5), (-.1, -3.9, 2.0), (1.1, -3.3, 1.35), (.9, -2.5, 1.75), (-1.2, -2.3, 1.2)]
    crystal = []
    for i in range(5):
        j = (i + 1) % 5
        crystal.append([(*pts[i], .3), (*pts[j], .3), tops[j], tops[i]])
    crystal += [[tops[0], tops[1], tops[2], tops[2]], [tops[0], tops[2], tops[3], tops[4]]]
    for q in crystal:
        q = np.array(q, float)
        mesh = curtain_wall('crystal', lambda u, v, q=q: tuple(((q[0] * (1 - u[..., None]) + q[1] * u[..., None]) * (1 - v[..., None]) + (q[3] * (1 - u[..., None]) + q[2] * u[..., None]) * v[..., None])[..., i] for i in range(3)), 9, 6, frame=(.06, .06), depth=.01)
        add('crystal', mesh)
        for m in (steel, clear, steel):
            mesh.materials.append(m)
    box('crystalbase', (5.2, 3.6, .22), stone, (-.3, -3.2, .16), bevel=.03)

    # Gardens by the Bay, to the right.
    rng = np.random.default_rng(11)
    for at, h in (((18.4, 6.2), 5.6), ((22.4, 8.6), 7.2), ((26.6, 6.0), 5.2), ((23.4, 14.8), 6.2), ((30.2, 10.4), 6.6), ((18.2, 13.4), 5.0)):
        supertree(at, h, plum, planted, rng)
    tube('skyway', [(18.4 + 8.2 * t, 6.2 + 2.4 * math.sin(t * math.pi), 3.6) for t in np.linspace(0, 1, 24)], .07, paint('skyway', (.75, .5, .08), .4))
    dome((43, 12), (8.5, 4.2, 3.6), white, clear)
    dome((58, 17), (6.0, 4.4, 5.6), white, clear)

    # Planting along the quay and through the gardens.
    spots, tall = [], []
    for x in np.arange(-60, 100, 1.05):
        if not -19.5 < x < -11.5:
            tall.append(((x + rng.uniform(-.15, .15), 2.0, .4), rng.uniform(0, 6.3), rng.uniform(.75, 1.1)))
    for _ in range(5200):
        x, y = rng.uniform(-150, 170), 5 + 150 * rng.random() ** 1.5
        if -14 < x < 15 and y < 14: continue
        if -21 < x < -10 and y < 9: continue
        if 14 < x < 68 and 3 < y < 19 and rng.random() < .75: continue
        spots.append(((x, y, .4), rng.uniform(0, 6.3), rng.uniform(.8, 1.9)))
    instances(palms[0], tall[::2]); instances(palms[2], tall[1::2])
    for i, tree in enumerate(trees):
        instances(tree, spots[i::3])

    # City blocks further back, half lost in the haze.
    block = glass('block', (.36, .46, .54), lit=.06, strength=.4, mirror=.45)
    for _ in range(110):
        x, y = rng.uniform(-190, 210), rng.uniform(75, 185)
        w, d, h = rng.uniform(2.5, 5), rng.uniform(2.5, 5), rng.uniform(5, 17)
        for (ox, oy, sx, sy) in ((0, -d / 2, w, 0), (w / 2, 0, 0, d), (-w / 2, 0, 0, -d)):
            mesh = curtain_wall('block', lambda u, v, ox=ox, oy=oy, sx=sx, sy=sy: (x + ox + (u - .5) * sx, y + oy + (u - .5) * sy, v * h), 12, int(h * 2.4), frame=(.2, .32), depth=.03)
            add('block', mesh)
            for m in (concrete, block, concrete):
                mesh.materials.append(m)
        box('top', (w, d, .3), concrete, (x, y, h))
    # Ships waiting in the strait.
    hullm = paint('ship', (.18, .05, .04), .6)
    for x, y, s in ((-46, 210, 1.0), (92, 240, 1.3), (-88, 260, 1.5)):
        box('ship', (9 * s, 1.4 * s, .9 * s), hullm, (x, y, .5)); box('bridge', (1.1 * s, 1.2 * s, 1.5 * s), white, (x + 3.5 * s, y, 1.4 * s))

    sky(27, 238, strength=.105, cover=.56, cloud=(1, .95, .90), cloud_strength=.95, sun=1.0, scale=.62, seed=3.1)
    bpy.context.scene.view_settings.look = 'AgX - High Contrast'
    bpy.context.scene.view_settings.exposure = -.35
    return sea


def shot(t, tall):
    """t 0..1 through the shot; tall is a portrait screen."""
    k = ease(t)
    eye, look, fov = lerp((-34, -40, 2.6), (-20, -36, 16.5), k), lerp((-11.5, 5, 9.6), (-8.0, 6, 12.6), k), 37
    if tall:
        eye, look, fov = lerp((-34, -52, 3), (-22, -50, 17), k), lerp((-1.5, 5, 17.5), (0, 6, 20.5), k), 46
    camera(eye, look, fov)
