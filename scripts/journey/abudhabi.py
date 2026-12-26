"""The Sheikh Zayed Grand Mosque at sunset, with the Etihad Towers far behind it."""
import math
import numpy as np
from lib import *

ONION = [(0, 1.16), (.03, 1.12), (.09, 1.07), (.22, 1.0), (.40, .90), (.60, .74), (.76, .54), (.84, .34), (.85, .16), (.79, .0), (.72, -.10), (.70, -.16)]


def onion(name, radius, mat, segments=72, ribs=0):
    pts = np.array(ONION)[::-1]
    # Resample along the profile so the outline is smooth.
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    fine = np.linspace(0, d[-1], 60)
    k = np.ones(9) / 9
    prof = np.stack([np.interp(fine, d, pts[:, i]) for i in (0, 1)], 1)
    pad = np.pad(prof, ((4, 4), (0, 0)), 'edge')
    prof = np.stack([np.convolve(pad[:, i], k, 'valid') for i in (0, 1)], 1)
    prof[-1, 0] = .004
    return lathe(name, prof * radius / .85, segments)


def finial(radius, gold):
    r = radius
    return lathe('finial', [(.05 * r, 0), (.035 * r, .10 * r), (.095 * r, .18 * r), (.03 * r, .27 * r), (.065 * r, .34 * r), (.02 * r, .41 * r), (.035 * r, .46 * r), (.004 * r, .66 * r)], 20)


def arch(width, height, spring, points=22):
    """A pointed horseshoe opening, from the ground up."""
    w = width / 2
    left = []
    for t in np.linspace(0, 1, points):
        a = math.radians(-18 + 100 * t)
        left.append((-w * 1.10 * math.cos(a) + w * .10 * t, spring + w * 1.28 * math.sin(a) + (height - spring - w * 1.28) * t ** 3))
    left[-1] = (0, height)
    foot = [(-w * .88, 0), (-w * .88, spring - w * .42)]
    half = foot + left
    return half + [(-x, y) for x, y in half[-2::-1]]


def arcade(start, end, bays, mats, height=1.95, depth=.7, domes=True, column=None, small=None, tip=None, base=0.0):
    """A run of arches with paired columns in front, a cornice, merlons and little domes."""
    marble, gold, shade = mats
    (x0, y0), (x1, y1) = start, end
    length = math.hypot(x1 - x0, y1 - y0)
    turn = math.atan2(y1 - y0, x1 - x0)
    bay = length / bays
    holes = [[(x + bay * (i + .5), y) for x, y in arch(bay * .70, height * .74, height * .42)] for i in range(bays)]
    wall = [(0, 0), (length, 0), (length, height), (0, height)]
    for offset, mat in ((-depth / 2, marble),):
        nx, ny = -math.sin(turn), math.cos(turn)
        plate('arcade', [wall, *holes], .20, mat, (x0 + nx * offset, y0 + ny * offset, base), (math.pi / 2, 0, turn), bevel=.012)
    nx, ny = -math.sin(turn), math.cos(turn)
    def at(s, off, z):
        return x0 + math.cos(turn) * s + nx * off, y0 + math.sin(turn) * s + ny * off, base + z
    mid = length / 2
    box('back', (length, .12, height), shade, at(mid, depth / 2, height / 2), (0, 0, turn))
    box('roof', (length + .1, depth + .3, .14), marble, at(mid, 0, height + .07), (0, 0, turn), bevel=.03)
    box('cornice', (length + .2, depth + .46, .07), marble, at(mid, 0, height + .17), (0, 0, turn), bevel=.02)
    box('floor', (length + .2, depth + .5, .1), marble, at(mid, 0, -.02), (0, 0, turn))
    cols = []
    for i in range(bays + 1):
        for ds in (-.075, .075):
            cols.append((at(np.clip(i * bay + ds, 0, length), -depth / 2 - .17, 0), 0, (1, 1, height * .56 / 1.0)))
    instances(column, cols)
    merlons = []
    n = int(length / .22)
    for i in range(n):
        merlons.append((at((i + .5) * length / n, -depth / 2 - .14, height + .27), turn, 1))
    instances(MERLON, merlons)
    if domes:
        spots = [(at((i + .5) * bay * 2, 0, height + .36), 0, 1) for i in range(bays // 2)]
        instances(small, spots); instances(DRUM, [((x, y, z - .16), 0, 1) for (x, y, z), _, _ in spots])
        instances(tip, [((x, y, z + .50), 0, 1) for (x, y, z), _, _ in spots])


MERLON = DRUM = None


def minaret(x, y, mats, height=10.7):
    marble, gold, shade = mats
    h = height
    box('minaret', (1.05, 1.05, h * .36), marble, (x, y, h * .18), bevel=.02)
    for k, (w, z) in enumerate(((1.28, .36), (1.02, .60), (.80, .79))):
        z *= h
        seg = (4, 8, 32)[k]
        obj = add('balcony', lathe('balcony', [(w * .52, -.42), (w * .56, -.30), (w * .70, -.12), (w * .78, 0), (w * .78, .05), (w * .60, .05)], seg if seg > 4 else 4), marble, (x, y, z), (0, 0, math.pi / 4 if seg == 4 else 0))
        rail = lathe('rail', [(w * .77, .05), (w * .77, .20), (w * .74, .20), (w * .74, .05)], seg)
        add('rail', rail, marble, (x, y, z), (0, 0, math.pi / 4 if seg == 4 else 0))
    for w, z0, z1, seg in ((.46, .36, .60, 8), (.33, .60, .79, 32)):
        mesh = lathe('shaft', [(w, z0 * h), (w * .97, z1 * h)], seg)
        add('shaft', mesh, marble, (x, y, 0), (0, 0, math.pi / 8 if seg == 8 else 0))
        # Tall blind niches, darker than the marble around them.
        for i in range(8):
            a = i * math.pi / 4
            r = w * (.925 if seg == 8 else 1.0)
            plate('niche', [arch(w * .42, (z1 - z0) * h * .66, (z1 - z0) * h * .52)], .02, shade, (x + math.cos(a) * r, y + math.sin(a) * r, z0 * h + .3), (math.pi / 2, 0, a + math.pi / 2))
    for i in range(8):
        a = i * math.pi / 4
        tube('lantern', [(x + .24 * math.cos(a), y + .24 * math.sin(a), .79 * h), (x + .24 * math.cos(a), y + .24 * math.sin(a), .90 * h)], .035, marble)
    add('lanterntop', lathe('lanterntop', [(.20, .895 * h), (.36, .90 * h), (.36, .912 * h), (.24, .92 * h)], 32), marble, (x, y, 0))
    add('goldcap', onion('goldcap', .27, gold, 40), gold, (x, y, .935 * h))
    add('tip', finial(.8, gold), gold, (x, y, .965 * h))
    for face in range(4):
        a = face * math.pi / 2
        plate('door', [arch(.5, 2.4, 1.75)], .03, shade, (x + math.cos(a) * .525, y + math.sin(a) * .525, .6), (math.pi / 2, 0, a + math.pi / 2))


def build():
    global MERLON, DRUM
    HAZE.update(color=(.95, .52, .34), density=.0017, strength=.33)
    def stone(g):
        position = g.node('ShaderNodeNewGeometry').outputs['Position']
        warp = g.vec('ADD', position, g.vec('SCALE', position, scale=0.0))
        veins = g.math('ABSOLUTE', g.math('SUBTRACT', g.noise(warp, 1.6, 9, .62), .5))
        tone = g.mix(g.ramp(veins, 0, .07), (.735, .725, .715), (.80, .79, .77))
        return g.node('ShaderNodeBsdfPrincipled', {'Base Color': tone, 'Roughness': .28, 'Coat Weight': .25, 'Coat Roughness': .12}).outputs[0]
    marble = material('marble', stone)
    gold = paint('gold', (.95, .60, .20), .22, metal=1)
    shade = paint('shade', (.44, .36, .29), .6, glow=((1, .52, .22), .55))
    capital = gold
    tile = paint('tile', (.012, .075, .14), .3)
    paving = paint('paving', (.52, .50, .47), .22, coat=.4, vary=.08, scale=2)
    lawn = paint('lawn', (.045, .09, .03), .95, bump=.6, scale=30, vary=.4)
    sand = paint('sand', (.34, .25, .17), .9, bump=.2, scale=3, vary=.25)
    green = leaves('green', (.020, .06, .014), (.075, .13, .03))
    bark = paint('bark', (.15, .11, .08), .9)
    basin = water(deep=(.003, .024, .045), ripple=.22, rough=.012, scale=1.8)
    mats = (marble, gold, shade)

    ground(9000, -.32, sand, 'desert')
    # The mosque stands in a ring of shallow blue pools.
    ground(200, -.12, basin, 'pool')
    box('terrace', (33, 42, .3), paving, (0, 23, -.05), bevel=.03)
    for x0, x1, y0, y1 in ((-60, 60, -9.6, -8.8), (-60, 60, -19, -17.8), (-21, -20.2, -8.8, 50), (20.2, 21, -8.8, 50)):
        box('walk', (x1 - x0, y1 - y0, .2), paving, ((x0 + x1) / 2, (y0 + y1) / 2, -.05), bevel=.03)

    MERLON = add('merlon', quads('merlon', [[(-.07, -.03, -.05), (.07, -.03, -.05), (.05, -.03, .05), (-.05, -.03, .05)], [(-.05, -.03, .05), (.05, -.03, .05), (.012, -.03, .14), (-.012, -.03, .14)], [(.07, .03, -.05), (-.07, .03, -.05), (-.05, .03, .05), (.05, .03, .05)], [(.05, .03, .05), (-.05, .03, .05), (-.012, .03, .14), (.012, .03, .14)], [(.07, -.03, -.05), (.07, .03, -.05), (.05, .03, .05), (.05, -.03, .05)], [(-.07, .03, -.05), (-.07, -.03, -.05), (-.05, -.03, .05), (-.05, .03, .05)], [(.05, -.03, .05), (.05, .03, .05), (.012, .03, .14), (.012, -.03, .14)], [(-.05, .03, .05), (-.05, -.03, .05), (-.012, -.03, .14), (-.012, .03, .14)]]), marble, (0, 0, -20))
    DRUM = add('drum', lathe('drum', [(.42, 0), (.42, .22), (.46, .24)], 32), marble, (0, 0, -20))
    small = add('small', onion('small', .46, marble, 48), marble, (0, 0, -20))
    tip = add('tipsmall', finial(.62, gold), gold, (0, 0, -20))
    column = join('column', [(lathe('shaft', [(.075, 0), (.075, .05), (.05, .07), (.046, .84)], 16), marble), (lathe('cap', [(.046, .84), (.06, .87), (.085, .93), (.115, .99), (.10, 1.0)], 16), gold)])
    common = dict(column=column, small=small, tip=tip)

    # Courtyard: the arcaded front, the two sides, and the hall behind.
    arcade((-14.5, 4), (-2.6, 4), 14, mats, **common)
    arcade((2.6, 4), (14.5, 4), 14, mats, **common)
    arcade((-14.6, 32), (-14.6, 5), 30, mats, **common)
    arcade((14.6, 5), (14.6, 32), 30, mats, **common)
    # Front gate, taller, with its own dome.
    arcade((-2.6, 3.4), (2.6, 3.4), 5, mats, height=2.9, domes=False, **common)
    box('gate', (5.4, 2.6, 3.1), marble, (0, 5.0, 1.55), bevel=.03)
    for x, r in ((0, 1.35), (-1.9, .72), (1.9, .72)):
        add('drum', lathe('drum', [(r * .86, 0), (r * .86, r * .5), (r * .95, r * .55)], 48), marble, (x, 4.8, 3.1))
        add('dome', onion('dome', r, marble), marble, (x, 4.8, 3.1 + r * .72)); add('tip', finial(r * 1.25, gold), gold, (x, 4.8, 3.1 + r * 1.98))
    for x in (-14.6, 14.6):
        for y in (4.4, 33):
            box('corner', (2.1, 2.1, 2.7), marble, (x, y, 1.35), bevel=.03)
            add('cdrum', lathe('cdrum', [(.82, 0), (.82, .42), (.9, .46)], 40), marble, (x, y, 2.7))
            add('cdome', onion('cdome', .92, marble), marble, (x, y, 3.32)); add('ctip', finial(1.2, gold), gold, (x, y, 4.42))
    # The prayer hall and its three great domes.
    box('hall', (26, 13, 3.6), marble, (0, 38, 1.8), bevel=.04)
    arcade((-13, 31.2), (13, 31.2), 22, mats, height=3.2, **common)
    for x, r, base in ((0, 2.35, 3.6), (-7.2, 1.75, 3.6), (7.2, 1.75, 3.6)):
        box('plinth', (r * 2.5, r * 2.5, .9), marble, (x, 37.5, base + .45), bevel=.04)
        add('drum', lathe('drum', [(r * .98, 0), (r * .98, .18), (r * .9, .2), (r * .9, r * .56), (r * .99, r * .60), (r * .99, r * .66)], 72), marble, (x, 37.5, base + .9))
        for i in range(20):
            a = i / 20 * 2 * math.pi
            plate('window', [arch(r * .15, r * .40, r * .27)], .03, shade, (x + math.cos(a) * r * .905, 37.5 + math.sin(a) * r * .905, base + .9 + r * .10), (math.pi / 2, 0, a + math.pi / 2))
        add('dome', onion('dome', r, marble, 120), marble, (x, 37.5, base + .9 + r * .83)); add('tip', finial(r * 1.25, gold), gold, (x, 37.5, base + .9 + r * 2.10))
        for sx in (-1, 1):
            for sy in (-1, 1):
                add('turret', onion('turret', r * .22, marble, 32), marble, (x + sx * r * 1.12, 37.5 + sy * r * 1.12, base + 1.0 + r * .1))
    for x in (-14.6, 14.6):
        for y in (1.6, 35.8):
            minaret(x, y, mats)

    # Warm light inside the arcades, cool floodlight on the domes.
    def lamp(kind, at, energy, color, size, aim=None, spot=None):
        data = bpy.data.lights.new('lamp', kind)
        data.energy, data.color = energy, color
        if kind == 'AREA': data.size = size
        else: data.shadow_soft_size = size
        if spot: data.spot_size, data.spot_blend = math.radians(spot), .8
        obj = bpy.data.objects.new('lamp', data)
        obj.location = at
        if aim is not None: obj.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.collection.objects.link(obj)
    warm, cool = (1, .56, .25), (.70, .82, 1)
    for x in np.r_[np.arange(-13.6, -2, 1.7), np.arange(3.4, 15, 1.7)]:
        lamp('POINT', (x, 4.0, 1.25), 22, warm, .12)
    for y in np.arange(6, 32, 1.8):
        for x in (-14.6, 14.6): lamp('POINT', (x, y, 1.25), 22, warm, .12)
    for x in (-7.2, 0, 7.2):
        lamp('SPOT', (x - 2, 22, 3.4), 5200, cool, .6, (x, 37.5, 7.5), 34)
    for x in (-14.6, 14.6):
        for y in (1.6, 35.8): lamp('SPOT', (x * .96 - 4.0, y - 7.0, .4), 2100, warm, .3, (x, y, 7.0), 40)
    lamp('SPOT', (-3, -7.5, .3), 1500, warm, .3, (0, 4, 4), 50)

    # Date palms in rows beside the pools.
    palms = [palm('palm' + str(i), green, bark, height=h, frond=.62, seed=i + 5) for i, h in enumerate((1.15, 1.35, .98))]
    rng = np.random.default_rng(4)
    rows = [((x, -13.2, -.1), rng.uniform(0, 6.3), rng.uniform(.9, 1.15)) for x in np.arange(-58, -20, 2.0)]
    rows += [((x, y, -.1), rng.uniform(0, 6.3), rng.uniform(.9, 1.2)) for x in (-24.5, 24.5) for y in np.arange(-6, 48, 1.7)]
    rows += [((rng.uniform(-90, 110), rng.uniform(52, 90), -.3), rng.uniform(0, 6.3), rng.uniform(.9, 1.5)) for _ in range(420)]
    for i, p in enumerate(palms): instances(p, rows[i::3])
    for x0 in (-24.5, 24.5): box('bed', (2.2, 56, .24), lawn, (x0, 21, -.06), bevel=.05)
    box('bed', (40, 2.2, .24), lawn, (-39, -13.2, -.06), bevel=.05)

    # The city, a few kilometres off.
    steel = paint('steel', (.30, .31, .33), .35, metal=.8)
    pane = glass('pane', (.38, .36, .38), dark=(.012, .014, .02), lit=.12, strength=1.1, mirror=.62)
    def dress(mesh):
        for m in (steel, pane, steel): mesh.materials.append(m)
        return mesh
    for x, y, h, w, turn in ((-66, 168, 30.5, 3.5, .2), (-58, 160, 26, 3.2, -.3), (-73, 158, 23.4, 3.1, .5), (-50, 170, 21.8, 3.1, -.1), (-80, 170, 21.7, 3.0, .3)):
        def skin(u, v, x=x, y=y, h=h, w=w, turn=turn):
            a = 2 * np.pi * u
            r = 1 - .16 * v ** 2 + .05 * np.sin(np.pi * v)
            ex, ey = w * r * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .8, w * .62 * r * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .8
            top = h * (1 - .11 * (.5 - .5 * np.cos(a - .6)) * v)
            return x + ex * math.cos(turn) - ey * math.sin(turn), y + ex * math.sin(turn) + ey * math.cos(turn), v * top
        add('etihad', dress(curtain_wall('etihad', skin, 40, 70, frame=(.12, .2), depth=.03)))
    for _ in range(120):
        x, y = rng.uniform(-190, 170), rng.uniform(135, 230)
        w, d, h = rng.uniform(2.2, 4.6), rng.uniform(2.2, 4.6), 4 + 15 * rng.random() ** 2.2
        for ox, oy, sx, sy in ((0, -d / 2, w, 0), (w / 2, 0, 0, d), (-w / 2, 0, 0, -d)):
            add('block', dress(curtain_wall('block', lambda u, v: (x + ox + (u - .5) * sx, y + oy + (u - .5) * sy, v * h), 10, int(h * 2.2), frame=(.24, .34), depth=.03)))
        box('top', (w, d, .2), steel, (x, y, h))

    sky(2.6, -28, strength=.20, cover=.50, cloud=(1.0, .42, .26), cloud_strength=.42, sun=.55, dust=2.2, scale=.42, seed=5.4)
    bpy.context.scene.view_settings.look = 'AgX - Medium High Contrast'
    bpy.context.scene.view_settings.exposure = .1
    return basin


def shot(t, tall):
    k = ease(t)
    eye, look = lerp((-23, -36, 1.4), (-9.5, -30, 4.6), k), lerp((-9.4, 14, 4.9), (-6.2, 14, 4.4), k)
    fov = 28
    if tall: eye, look, fov = lerp((-20, -44, 1.6), (-8, -40, 5), k), lerp((-1, 14, 9.0), (0, 14, 8.6), k), 38
    camera(eye, look, fov)
