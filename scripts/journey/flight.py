"""A long-haul airliner above the clouds, flying west into the evening."""
import math
import numpy as np
from lib import *

L = 6.7
S = np.array([0, .006, .02, .05, .10, .17, .25, .62, .72, .82, .90, .96, 1.0])
R = np.array([.012, .075, .135, .20, .255, .292, .30, .30, .288, .232, .150, .080, .030])
Z = np.array([-.075, -.072, -.062, -.042, -.018, -.004, 0, 0, .012, .062, .128, .178, .200])


def smooth_interp(x, xs, ys):
    """Catmull-Rom through the section table, so highlights run clean along the body."""
    x = np.asarray(x, float)
    i = np.clip(np.searchsorted(xs, x, side='right') - 1, 0, len(xs) - 2)
    m = np.gradient(ys, xs)
    h = xs[i + 1] - xs[i]
    t = (x - xs[i]) / h
    return (2*t**3 - 3*t**2 + 1) * ys[i] + (t**3 - 2*t**2 + t) * h * m[i] + (-2*t**3 + 3*t**2) * ys[i+1] + (t**3 - t**2) * h * m[i+1]


def body(angle, s, lift=0.0):
    """Point on the fuselage. angle 0 is the top, positive towards the left wing (+Y)."""
    r = smooth_interp(s, S, R) + lift
    return -s * L, r * np.sin(angle), smooth_interp(s, S, Z) + r * np.cos(angle) * 1.04


def patch(name, a0, a1, s0, s1, mat, lift=.0016, corner=.35, steps=6):
    """A panel that follows the skin, with rounded corners. Used for windows and doors."""
    ca, cs, ha, hs = (a0 + a1) / 2, (s0 + s1) / 2, (a1 - a0) / 2, (s1 - s0) / 2
    pts = []
    for qx, qy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        for k in range(steps):
            t = k / (steps - 1) * math.pi / 2 + {(1, 1): 0, (-1, 1): 1, (-1, -1): 2, (1, -1): 3}[(qx, qy)] * math.pi / 2
            pts.append((qx * (1 - corner) + corner * math.cos(t), qy * (1 - corner) + corner * math.sin(t)))
    verts = [body(np.array(ca + x * ha), np.array(cs + y * hs), lift) for x, y in pts]
    centre = body(np.array(ca), np.array(cs), lift)
    n = len(pts)
    faces = [(i, (i + 1) % n, n) for i in range(n)]
    return add(name, mesh_from(name, [*verts, centre], faces, smooth=True), mat)


def wing(name, root, tip, chords, sweep, thick, mat, bend=None, segments=60, sign=1, vertical=False):
    """root/tip: span positions; chords: at root, kink and tip; sweep: leading edge offset per span."""
    span = tip - root
    def fn(u, v):
        t = v ** .92
        y = root + span * t
        chord = np.interp(t, (0, .34, .95, 1), chords)
        lead = sweep * (y - root) + (0 if vertical else np.where(t > .93, (t - .93) * 6.5 * chords[2], 0))
        a = 2 * np.pi * u
        x = .5 * (1 + np.cos(a))
        half = 5 * thick * (.2969 * np.sqrt(np.maximum(x, 0)) - .126 * x - .3516 * x**2 + .2843 * x**3 - .1036 * x**4)
        camber = .018 * np.sin(np.pi * x) * (0 if vertical else 1)
        z = (camber + np.sign(np.sin(a)) * half) * chord
        up = bend(t) if bend else 0
        if vertical:
            return -(lead + x * chord), z, y
        return -(lead + x * chord), sign * y, z + up
    return add(name, grid(name, fn, segments, 70, close_u=True, flip=(sign > 0) != vertical), mat)


def engine(x, y, z, white, chrome, dark, metal, blade):
    turn = (0, -math.pi / 2, 0)
    parts = [
        ([(.186, 0), (.2, .012), (.206, .03)], chrome), ([(.206, .03), (.222, .16), (.226, .36), (.212, .58), (.176, .78)], white),
        ([(.186, 0), (.176, .02), (.172, .10), (.172, .17)], chrome), ([(.176, .78), (.168, .775), (.15, .6)], dark),
        ([(.13, .62), (.112, .86), (.082, 1.0)], metal), ([(.06, .84), (.045, 1.02), (.004, 1.16)], metal),
        ([(.172, .17), (.172, .24), (.02, .24)], dark),
        ([(.001, .085), (.02, .1), (.042, .135), (.052, .17)], dark),
    ]
    for profile, mat in parts:
        add('engine', lathe('engine', profile, 96), mat, (x, y, z), turn)
    q = []
    for k in range(20):
        a = k / 20 * 2 * math.pi
        for j in range(7):
            r0, r1 = .05 + .121 * j / 7, .05 + .121 * (j + 1) / 7
            def pt(r, side):
                t = (r - .05) / .121
                aa = a + side * (.16 - .02 * t) + .28 * t * t
                return (r * math.cos(aa), r * math.sin(aa), .175 + side * (.018 + .034 * t))
            q.append([pt(r0, -1), pt(r0, 1), pt(r1, 1), pt(r1, -1)])
    add('fan', quads('fan', q), blade, (x, y, z), turn)
    # Pylon.
    add('pylon', grid('pylon', lambda u, v: (x - .10 - .78 * v, y + .035 * np.sin(2 * np.pi * u) * np.sin(np.pi * (v * .9 + .05)), z + .2 + .07 * v + .09 * np.cos(2 * np.pi * u)), 24, 20, close_u=True), white)


def fbm(size, power=2.3, seed=0):
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(size)
    k = np.sqrt(f[:, None] ** 2 + f[None, :] ** 2)
    k[0, 0] = 1
    spectrum = np.fft.fft2(rng.normal(size=(size, size))) / k ** (power / 2)
    spectrum[0, 0] = 0
    field = np.real(np.fft.ifft2(spectrum))
    return (field - field.mean()) / field.std()


TEX = None


def build():
    global TEX
    HAZE.update(color=(.80, .80, .90), density=.0006, strength=.55)
    white = paint('skin', (.80, .81, .82), .22, coat=1)
    grey = paint('wing', (.46, .48, .50), .34, coat=.4)
    blue = paint('tail', (.008, .055, .17), .2, coat=1)
    chrome = paint('chrome', (.78, .78, .80), .09, metal=1)
    metal = paint('exhaust', (.32, .29, .26), .32, metal=1)
    dark = paint('duct', (.02, .02, .022), .45)
    blade = paint('blade', (.16, .17, .19), .25, metal=.9)
    pane = paint('window', (.006, .008, .012), .04, coat=1)
    line = paint('line', (.18, .19, .20), .5)
    red = paint('beacon', (.3, 0, 0), .3, glow=((1, .05, .02), 14))
    lamp = paint('lamp', (1, 1, 1), .3, glow=((1, .95, .85), 60))

    add('fuselage', grid('fuselage', lambda u, v: body(u * 2 * np.pi, v ** 1.0), 128, 260, close_u=True), white)
    for side in (1, -1):
        for i in range(74):
            s = .135 + i * .0098
            if i in (0, 1, 21, 22, 48, 49, 73) or s > .855: continue
            patch('window', side * 1.30, side * 1.46, s, s + .0036, pane, corner=.8)
        for s in (.112, .335, .60, .845):
            ring = [body(np.array(side * a), np.array(x), .0015) for a, x in ((1.02, s), (1.02, s + .015), (1.78, s + .015), (1.78, s))]
            tube('door', ring, .0016, line, resolution=1, cyclic=True)
    # Cockpit glazing: three panes a side.
    for side in (1, -1):
        for a0, a1, s0, s1 in ((.03, .52, .0245, .0385), (.56, .98, .027, .0425), (1.02, 1.32, .032, .0475)):
            patch('cockpit', side * a0, side * a1, s0, s1, pane, lift=.002, corner=.25)

    bend = lambda t: -.12 + .10 * t + .46 * t ** 2.4 + np.where(t > .93, (t - .93) * 1.7, 0)
    for side in (1, -1):
        obj = wing('wing', .10, 3.25, (1.42, .86, .30, .06), .62, .125, grey, bend=bend, sign=side)
        obj.location.x = -.30 * L
        wing('tailplane', .06, 1.02, (.62, .48, .24, .10), .66, .10, white, bend=lambda t: .1 + .12 * t, sign=side).location.x = -.875 * L
        engine(-.262 * L, side * 1.05, -.335, white, chrome, dark, metal, blade)
        for y, size in ((.62, 1.0), (1.55, .85), (2.15, .7)):
            t = (y - .10) / 3.15
            add('fairing', lathe('fairing', [(0, 0), (.022, .06), (.034, .2), (.03, .36), (0, .56)], 24), grey, (-.30 * L - .62 * (y - .1) - .62 * size, side * y, float(bend(np.array(t))) - .075), (0, -math.pi / 2, 0), (size,) * 3)
        tipx = -.30 * L - .62 * 3.15 - .16
        add('nav', lathe('nav', [(0, -.012), (.012, 0), (0, .012)], 12), red if side > 0 else lamp, (tipx, side * 3.25, float(bend(np.array(1.0)))))
        seams = []
        for t0, t1, c in ((.10, .42, .74), (.44, .70, .74), (.72, .93, .76)):
            seams.append([(-.30 * L - (.62 * 3.15 * t + c * np.interp(t, (0, .34, .95, 1), (1.42, .86, .30, .06))), side * (.10 + 3.15 * t), float(bend(np.array(t))) + .052 * np.interp(t, (0, .34, .95, 1), (1.42, .86, .30, .06)) * .8) for t in np.linspace(t0, t1, 14)])
        tube('seam', seams, .0018, line, resolution=1)
    wing('fin', .22, 1.42, (.98, .78, .40, .22), .74, .10, blue, vertical=True).location.x = -.835 * L
    add('belly', grid('belly', lambda u, v: (-(.29 + .27 * v) * L, .34 * np.sin(np.pi * v) ** .5 * np.sin(2 * np.pi * u), -.15 + .20 * np.sin(np.pi * v) ** .5 * np.cos(2 * np.pi * u)), 48, 60, close_u=True), white)

    # Two contrails, thin and see-through.
    def wisp(g):
        position = g.node('ShaderNodeNewGeometry').outputs['Position']
        x = g.node('ShaderNodeSeparateXYZ', {0: position}).outputs[0]
        face = g.node('ShaderNodeLayerWeight', {0: .5}).outputs['Facing']
        body_ = g.math('POWER', g.math('SUBTRACT', 1.0, face), 1.6)
        alpha = g.math('MULTIPLY', g.math('MULTIPLY', body_, g.ramp(g.noise(position, 1.2, 5), .25, .8)), g.ramp(x, -8.5, -16, 0, .55))
        soft = g.node('ShaderNodeBsdfDiffuse', {'Color': (1, .97, .94, 1)}).outputs[0]
        return g.node('ShaderNodeMixShader', {0: alpha, 1: g.node('ShaderNodeBsdfTransparent').outputs[0], 2: soft}).outputs[0]
    trail = material('trail', wisp)
    for side in (1, -1):
        add('trail', grid('trail', lambda u, v, side=side: (-3 - 120 * v, side * (1.05 - .3 * v) + (.10 + 1.1 * v) * np.cos(2 * np.pi * u), -.3 + (.10 + .9 * v) * np.sin(2 * np.pi * u)), 24, 160, close_u=True), trail)

    # The cloud deck is a real volume, so light sinks into it.
    def vapour(g):
        position = g.node('ShaderNodeTexCoord').outputs['Object']
        z = g.node('ShaderNodeSeparateXYZ', {0: position}).outputs[2]
        shape = g.noise(position, .026, 3, .5)
        puffs = g.noise(position, .11, 8, .60)
        value = g.math('ADD', g.math('MULTIPLY', shape, 1.35), g.math('MULTIPLY', puffs, .62))
        # Higher up, only the strongest towers survive.
        floor = g.math('ADD', .86, g.math('MULTIPLY', g.math('ADD', z, 11.0), .0150))
        density = g.math('MULTIPLY', g.ramp(g.math('SUBTRACT', value, floor), 0, .045), 2.6)
        return g.node('ShaderNodeVolumePrincipled', {'Color': (1, 1, 1, 1), 'Density': density, 'Anisotropy': .45}).outputs[0]
    mat = bpy.data.materials.new('cloud')
    mat.use_nodes = True
    g = Graph(mat.node_tree); g.nodes.clear()
    out = g.node('ShaderNodeOutputMaterial')
    g.links.new(vapour(g), out.inputs['Volume'])
    box('cloud', (5200, 5200, 22), mat, (0, 0, -25))
    ground(60000, mat=water(deep=(.006, .045, .10), rough=.25), z=-70)

    scene = bpy.context.scene
    scene.cycles.volume_bounces = 5
    scene.cycles.max_bounces = 8
    for key, value in (('volume_step_rate', 1.0), ('volume_max_steps', 768), ('volume_biased', True)):
        if hasattr(scene.cycles, key): setattr(scene.cycles, key, value)
    TEX = sky(14, 205, strength=.12, cover=.30, cloud=(1, .88, .78), cloud_strength=.9, sun=1.0, dust=.55, scale=.5, seed=8.0)
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.2


def shot(t, tall):
    k = ease(t)
    TEX.sun_elevation = math.radians(lerp(16, 5, k))
    centre = (-.46 * L, 0, 0)
    turn, dist, high = lerp(math.radians(38), math.radians(118), k), lerp(10.4, 11.4, k), lerp(1.2, 2.6, k)
    if tall: dist *= 1.75
    eye = (centre[0] + dist * math.cos(turn), centre[1] - dist * math.sin(turn), high)
    # Keep the aircraft to the right of the words.
    right = (math.sin(turn), math.cos(turn))
    push = 0 if tall else 1.95
    look = (centre[0] - right[0] * -push * -1, centre[1] - right[1] * push, lerp(.25, .1, k) + (2.2 if tall else 0))
    camera(eye, look, 40 if tall else 34, roll=math.radians(lerp(-3, 2, k)))
