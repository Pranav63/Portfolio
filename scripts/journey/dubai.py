"""Downtown Dubai after sunset, from across the water."""
import math
import numpy as np
from lib import *


def build():
    HAZE.update(color=(.30, .26, .42), density=.0021, strength=.30)
    steel = paint('steel', (.52, .54, .58), .24, metal=1)
    silver = paint('silver', (.66, .68, .72), .18, metal=1)
    concrete = paint('concrete', (.36, .34, .33), .7, vary=.15)
    quay = paint('quay', (.42, .39, .36), .6, vary=.12)
    burj = glass('burj', (.36, .44, .54), dark=(.012, .016, .024), lit=.10, strength=2.2, mirror=.68)
    panes = [glass('a', (.30, .36, .44), dark=(.012, .016, .022), lit=.15, strength=1.7, mirror=.55),
             glass('b', (.36, .33, .32), dark=(.02, .016, .014), lit=.24, strength=1.5, mirror=.42, warm=(1, .50, .20)),
             glass('c', (.24, .34, .42), dark=(.008, .014, .02), lit=.09, strength=2.0, mirror=.66, warm=(.95, .78, .55))]
    lamp = paint('lamp', (1, 1, 1), .4, glow=((1, .60, .26), 26))
    beacon = paint('beacon', (.4, 0, 0), .4, glow=((1, .08, .04), 30))
    crown = paint('crown', (1, 1, 1), .4, glow=((1, .78, .5), 7))
    green = leaves('green', (.014, .045, .012), (.05, .10, .025))
    bark = paint('bark', (.14, .10, .07), .9)
    sea = water(deep=(.002, .010, .020), ripple=.85, rough=.02)
    rng = np.random.default_rng(21)

    def dress(mesh, frame, pane, band=None):
        for m in (frame, pane, band or frame): mesh.materials.append(m)
        return mesh

    ground(9000, 0, sea, 'sea')
    box('land', (4000, 3000, .5), concrete, (0, 1504, .08))
    box('quay', (4000, 3, .62), quay, (0, 4.2, .1), bevel=.04)

    # Burj Khalifa: three wings of bundled tubes that step back in a spiral.
    bx, by, H = 20, 66, 82.8
    top = 58.5
    for wing in range(3):
        a = math.radians(90 + 120 * wing + 12)
        for j in range(9):
            reach = 1.15 + j * .72
            radius = 1.02 - .035 * j
            step = (8 - j) * 3 + (2 - wing)
            h = top * (.10 + .90 * ((step + 1) / 27) ** .86)
            cx, cy = bx + math.cos(a) * reach, by + math.sin(a) * reach
            def skin(u, v, cx=cx, cy=cy, radius=radius, h=h):
                t = 2 * np.pi * u
                return cx + radius * np.cos(t), cy + radius * np.sin(t), .3 + v * h
            add('burj', dress(curtain_wall('burj', skin, 40, max(8, int(h * 2.9)), frame=(.20, .26), depth=.04, fin=.035), silver, burj))
            add('cap', lathe('cap', [(radius * 1.03, h + .3), (radius * 1.03, h + .55), (radius * .8, h + .62), (.01, h + .66)], 30), silver, (cx, cy, 0))
            # Dark plant floors ring the building at intervals.
            for z in (12, 24, 36.5, 47, 55):
                if z < h - 1:
                    add('plant', lathe('plant', [(radius * 1.045, z), (radius * 1.045, z + .55)], 30), steel, (cx, cy, 0))
    def core(u, v):
        t = 2 * np.pi * u
        return bx + 1.12 * np.cos(t), by + 1.12 * np.sin(t), .3 + v * 63.5
    add('core', dress(curtain_wall('core', core, 34, 190, frame=(.2, .24), depth=.04, fin=.03), silver, burj))
    add('spire', lathe('spire', [(1.14, 63.7), (.98, 63.9), (.96, 66.2), (.74, 66.5), (.72, 69.0), (.50, 69.3), (.46, 72.8), (.30, 73.1), (.24, 77.5), (.12, 78.0), (.07, 81.5), (.02, H)], 40), silver, (bx, by, 0))
    add('light', lathe('light', [(0, H - .1), (.09, H), (0, H + .1)], 12), beacon, (bx, by, 0))

    def tower(x, y, w, d, h, style, turn):
        pane = panes[rng.integers(3)]
        frame = steel if rng.random() < .55 else concrete
        floors = int(h * 2.4)
        cos, sin = math.cos(turn), math.sin(turn)
        def put(px, py, pz):
            return x + px * cos - py * sin, y + px * sin + py * cos, pz
        def prism(w, d, z0, z1, twist=0.0, power=None):
            if power:
                def fn(u, v):
                    a = 2 * np.pi * u + twist * v
                    c, s = np.cos(2 * np.pi * u), np.sin(2 * np.pi * u)
                    px, py = w / 2 * np.sign(c) * np.abs(c) ** power, d / 2 * np.sign(s) * np.abs(s) ** power
                    r = twist * v
                    return put(px * np.cos(r) - py * np.sin(r), px * np.sin(r) + py * np.cos(r), z0 + v * (z1 - z0))
                add('tower', dress(curtain_wall('tower', fn, 60, max(3, int((z1 - z0) * 2.9)), frame=(.16, .26), depth=.03, fin=.02), frame, pane))
                return
            for ox, oy, sx, sy in ((0, -d / 2, w, 0), (w / 2, 0, 0, d), (0, d / 2, -w, 0), (-w / 2, 0, 0, -d)):
                n = max(6, int((abs(sx) + abs(sy)) * 6.5))
                add('tower', dress(curtain_wall('tower', lambda u, v: put(ox + (u - .5) * sx, oy + (u - .5) * sy, z0 + v * (z1 - z0)), n, max(3, int((z1 - z0) * 2.9)), frame=(.2, .28), depth=.04, fin=.02), frame, pane))
            box('roof', (w + .06, d + .06, .22), frame, put(0, 0, z1 + .08), (0, 0, turn))
        if style == 'step':
            prism(w, d, .3, h * .72); prism(w * .76, d * .76, h * .72, h * .90); prism(w * .5, d * .5, h * .90, h)
            tube('mast', [put(0, 0, h), put(0, 0, h * 1.13)], .05, steel); add('b', lathe('b', [(0, -.05), (.07, 0), (0, .05)], 8), beacon, put(0, 0, h * 1.13))
        elif style == 'twist': prism(w, d, .3, h, twist=1.35, power=.35); box('roof', (w * .5, d * .5, .3), frame, put(0, 0, h), (0, 0, turn + 1.35))
        elif style == 'round':
            prism(w, d, .3, h, power=.85)
            add('cap', lathe('cap', [(w * .5, h), (w * .42, h + .5), (w * .2, h + 1.0), (.02, h + 1.2)], 36), frame, (x, y, 0))
        elif style == 'crown':
            prism(w, d, .3, h)
            for sx in (-1, 1): box('blade', (.16, d, h * .12), frame, put(sx * w / 2, 0, h * 1.05), (0, 0, turn))
            box('glow', (w * .8, d * .8, .3), crown, put(0, 0, h + .3), (0, 0, turn))
        else: prism(w, d, .3, h)

    styles = ['plain', 'step', 'round', 'crown', 'plain', 'twist', 'plain']
    # Hand-placed towers near the front, then a scattered city behind.
    for x, y, w, h, style in ((6.5, 42, 3.6, 30.2, 'step'), (-3, 50, 3.4, 21, 'crown'), (34, 40, 3.6, 24, 'round'), (42, 48, 3.8, 33, 'step'), (50, 36, 3.4, 19, 'crown'), (30, 24, 3.0, 13, 'plain'), (-12, 40, 3.4, 17, 'round'), (12, 27, 3.0, 11.5, 'plain'), (58, 52, 3.8, 27, 'twist'), (68, 44, 3.6, 21, 'step'), (-24, 52, 3.5, 23, 'step'), (-36, 44, 3.4, 15, 'plain'), (1.5, 25, 2.8, 9, 'plain'), (44, 24, 3.2, 10, 'plain'), (78, 60, 3.8, 30, 'round'), (-48, 60, 3.6, 25, 'twist'), (-60, 50, 3.4, 18, 'crown')):
        tower(x, y, w, w * rng.uniform(.8, 1.1), h, style, rng.uniform(-.35, .35))
    for _ in range(95):
        x, y = rng.uniform(-170, 200), rng.uniform(78, 210)
        if abs(x - bx) < 9 and abs(y - by) < 16: continue
        tower(x, y, rng.uniform(2.6, 4.4), rng.uniform(2.6, 4.4), 6 + 26 * rng.random() ** 1.7, styles[rng.integers(7)], rng.uniform(-.6, .6))
    for _ in range(120):
        x, y = rng.uniform(-120, 150), rng.choice((15, 27, 45, 51)) + rng.uniform(-2, 2)
        if abs(x - bx) < 10 and y > 48: continue
        tower(x, y, rng.uniform(2.5, 6), rng.uniform(2, 4), rng.uniform(1.2, 3.6), 'plain', rng.uniform(-.2, .2))

    # Boulevards full of headlights and tail lights, with palms between the blocks.
    heads, tails = paint('heads', (1, 1, 1), .4, glow=((1, .86, .66), 9)), paint('tails', (.4, 0, 0), .4, glow=((1, .10, .04), 7))
    asphalt = paint('asphalt', (.05, .05, .055), .35)
    for y, x0, x1 in ((9.0, -120, 160), (21, -120, 160), (33, -120, 160), (57, -120, 160)):
        box('road', (x1 - x0, 2.2, .04), asphalt, ((x0 + x1) / 2, y, .35))
        for lane, mat in ((-.45, heads), (.45, tails)):
            car = box('car', (.16, .07, .05), mat, (0, 0, -20))
            instances(car, [((rng.uniform(x0, x1), y + lane + rng.choice((-.22, .22)), .42), 0, 1) for _ in range(330)])

    # Palms and street lamps along the water.
    palms = [palm('palm' + str(i), green, bark, height=h, seed=i + 5) for i, h in enumerate((1.1, 1.3))]
    spots = [((x + rng.uniform(-.2, .2), 4.2, .4), rng.uniform(0, 6.3), rng.uniform(.8, 1.1)) for x in np.arange(-110, 140, 1.7)]
    instances(palms[0], spots[::2]); instances(palms[1], spots[1::2])
    inland = [((rng.uniform(-110, 140), rng.choice((7.4, 10.6, 19.4, 22.6, 31.4, 34.6)) + rng.uniform(-.2, .2), .33), rng.uniform(0, 6.3), rng.uniform(.8, 1.2)) for _ in range(900)]
    instances(palms[0], inland[::2]); instances(palms[1], inland[1::2])
    bulb = add('bulb', lathe('bulb', [(0, -.05), (.05, 0), (0, .05)], 10), lamp, (0, 0, -20))
    instances(bulb, [((x, 3.0, 1.15), 0, 1) for x in np.arange(-110, 140, 2.4)])
    tube('posts', [[(x, 3.0, .4), (x, 3.0, 1.12)] for x in np.arange(-110, 140, 2.4)], .014, steel, resolution=1)
    instances(bulb, [((rng.uniform(-110, 140), rng.uniform(7, 60), rng.uniform(.5, .9)), 0, rng.uniform(.6, 1.3)) for _ in range(700)])
    # The rest of the city, only visible as lights out to the horizon.
    instances(bulb, [((rng.uniform(-420, 460), 62 + 340 * rng.random() ** 1.3, rng.uniform(.5, 1.6)), 0, rng.uniform(1.2, 2.6)) for _ in range(5200)])

    sky(-3.2, -24, strength=1.9, cover=.42, cloud=(.50, .22, .30), cloud_strength=.20, sun=0, dust=1.8, scale=.5, seed=1.7)
    bpy.context.scene.view_settings.look = 'AgX - Medium High Contrast'
    bpy.context.scene.view_settings.exposure = .35
    return sea


def shot(t, tall):
    k = ease(t)
    eye, look, fov = lerp((-26, -48, 2.6), (-7, -46, 6.2), k), lerp((3, 40, 25.5), (5, 40, 28), k), 45
    if tall: eye, look, fov = lerp((-14, -62, 3.4), (2, -58, 9), k), lerp((14, 40, 34), (16, 40, 38), k), 54
    camera(eye, look, fov)
