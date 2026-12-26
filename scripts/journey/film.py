"""Render the journey. Run with Blender's Python module:

    python film.py singapore --at 0,0.5,1 --size 960x540 --samples 48 --out /tmp/test
    python film.py singapore --frames 36 --size 1600x900 --samples 96 --out frames/wide
"""
import argparse
import importlib
import time
import lib

SHOTS = ['singapore', 'flight', 'abudhabi', 'dubai']

parser = argparse.ArgumentParser()
parser.add_argument('shot', choices=SHOTS)
parser.add_argument('--at')
parser.add_argument('--frames', type=int)
parser.add_argument('--first', type=int, default=0)
parser.add_argument('--size', default='960x540')
parser.add_argument('--samples', type=int, default=48)
parser.add_argument('--out', required=True)
args = parser.parse_args()

width, height = map(int, args.size.split('x'))
times = [float(x) for x in args.at.split(',')] if args.at else [i / (args.frames - 1) for i in range(args.frames)]
lib.reset(samples=args.samples)
shot = importlib.import_module(args.shot)
start = time.time()
moving = shot.build()
print('built in', round(time.time() - start, 1), 's', flush=True)
for index, t in enumerate(times):
    if index < args.first:
        continue
    start = time.time()
    shot.shot(t, height > width)
    if moving:
        lib.set_phase(moving, 1 + t * 1.2)
    lib.render(f'{args.out}/{args.shot}-{index:03d}.png', width, height)
    print(args.shot, index, round(time.time() - start, 1), 's', flush=True)
