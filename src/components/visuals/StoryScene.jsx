'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { onTheme } from '@/lib/theme';
import { boardTexture, phoneLayers, wallpaperTexture } from './storyTextures';
import { roundedRect, slab } from './shapes';
import { DIE, PACKAGE, chipHeight, renderChip } from './wafer';

const { smoothstep, damp, lerp, degToRad } = THREE.MathUtils;

// One unit is the height of the chip the hero ends on. The chip lies at the origin,
// in the right-hand socket of an open server, which slides back into its rack.
// The small display on the server's front is the phone, waiting at that size.
const MID = -4, WIDE = 16.6, DEEP = 24, SLIDE = 24, UNIT = 2;
const PHONE = { w: 0.72, h: 1.5, r: 0.115, screenW: 0.68, screenH: 1.46 };
const PANEL = [3.4, 0.45, DEEP / 2 - SLIDE + 0.03];
const FOV = 28, TAN = Math.tan(degToRad(FOV / 2));

// The camera's stops: when, what it looks at, turn and height in degrees, how much of
// the world fits (width, height), and where on screen the target sits. It rests
// between two stops that share a view, drifting a little so nothing looks frozen.
const STOPS = compact => [
  { at: 0 },
  { at: 0.03 },
  { at: 0.17, look: [0, 0.1, 0], turn: -24, up: 56, fit: compact ? [6.4, 6] : [11.5, 6.6], put: compact ? [0, 0.17] : [0.19, 0.02] },
  { at: 0.31, look: [0, 0.1, 0], turn: -14, up: 50, fit: compact ? [6.9, 6.4] : [12.2, 7], put: compact ? [0, 0.17] : [0.19, 0.02] },
  { at: 0.46, look: [MID, 0, -2], turn: 28, up: 33, fit: compact ? [25, 28] : [48, 25], put: compact ? [0, 0.17] : [-0.23, 0.02] },
  { at: 0.61, look: [MID, 0, -2], turn: 19, up: 29, fit: compact ? [25, 28] : [46, 24], put: compact ? [0, 0.17] : [-0.23, 0.02] },
  { at: 0.7, look: [MID + 2, 0.4, PANEL[2]], turn: 6, up: 7, fit: [17, 13], put: [0, 0] },
  { at: 0.77, look: PANEL, turn: 0, up: 0, cover: 1, put: [0, 0] },
  { at: 0.79, look: PANEL, turn: 0, up: 0, cover: 0.94, put: [0, 0] },
  { at: 0.9, look: PANEL, turn: -22, up: 4, fit: compact ? [1.2, 3.25] : [3.1, 1.92], put: compact ? [0, 0.18] : [0.2, -0.025] },
  { at: 1, look: PANEL, turn: -13, up: 2, fit: compact ? [1.18, 3.2] : [3, 1.86], put: compact ? [0, 0.18] : [0.2, -0.025] },
];
const SWAP = 0.78; // the display covers the window here, so the server can leave unseen

function view(p, stops, size, out) {
  const aspect = size.width / size.height;
  const read = stop => {
    if (!stop.look) return { look: [0, 0.071, 0], turn: 0, up: 90, d: size.height / chipHeight(size.width, size.height) / 2 / TAN, put: [0, 0] };
    const tall = stop.cover ? Math.min(PHONE.screenW / aspect, PHONE.screenH) * stop.cover * 0.9 : Math.max(stop.fit[0] / aspect, stop.fit[1]);
    return { ...stop, d: tall / 2 / TAN };
  };
  let i = 1;
  while (i < stops.length - 1 && p > stops[i].at) i++;
  const a = read(stops[i - 1]), b = read(stops[i]);
  const t = THREE.MathUtils.clamp((p - stops[i - 1].at) / (stops[i].at - stops[i - 1].at), 0, 1);
  const resting = a.look === b.look || (a.look && b.look && a.look.every((v, k) => v === b.look[k]) && a.d / b.d < 1.4 && a.d / b.d > 0.7);
  const e = resting ? t : t * t * (3 - 2 * t);
  const turn = degToRad(lerp(a.turn, b.turn, e)), up = degToRad(lerp(a.up, b.up, e)), d = a.d ** (1 - e) * b.d ** e;
  out.look.set(...a.look).lerp(out.to.set(...b.look), e);
  out.turn = turn; out.up = up; out.d = d;
  out.x = lerp(a.put[0], b.put[0], e); out.y = lerp(a.put[1], b.put[1], e);
  return out;
}

// Many boxes, one draw call. Each is [x, y, z, width, height, depth].
function Boxes({ items, geometry, children, meshRef, ...props }) {
  const own = useRef(), ref = meshRef ?? own;
  useEffect(() => {
    const matrix = new THREE.Matrix4();
    items.forEach(([x, y, z, w, h, d], i) => ref.current.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z)));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items, ref]);
  return <instancedMesh ref={ref} args={[geometry, undefined, items.length]} frustumCulled={false} castShadow receiveShadow {...props}>{children}</instancedMesh>;
}

const range = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const both = make => [0, -8].flatMap(make);

// What lies where in the server. Behind the drives: fans, two processors between
// rows of memory, then power supplies and network cards.
const PARTS = {
  steel: [
    [MID, -0.36, 0, WIDE, 0.1, DEEP],
    [MID - WIDE / 2 + 0.06, 0.45, -0.3, 0.12, 1.6, DEEP - 0.6], [MID + WIDE / 2 - 0.06, 0.45, -0.3, 0.12, 1.6, DEEP - 0.6],
    [MID, 0.45, -DEEP / 2 + 0.06, WIDE, 1.6, 0.12],
    [-10.9, 0.45, -8.9, 2.1, 1.42, 5.8], [-8.6, 0.45, -8.9, 2.1, 1.42, 5.8],
    [MID, 1.2, 9.9, WIDE - 0.4, 0.06, 3.3],
  ],
  black: [
    ...range(7, i => [-11 + i * 2.33, 0.42, 7, 2.14, 1.44, 1.7]),
    ...both(x => range(12, i => [x + (i < 6 ? -1 : 1) * (2 + (i % 6) * 0.35), -0.12, 0, 0.25, 0.3, 6.3])),
    [-10.9, 1.17, -8.2, 1.5, 0.02, 2.6], [-8.6, 1.17, -8.2, 1.5, 0.02, 2.6],
    [-4.4, 0.35, -9.2, 4.6, 0.95, 4.6], [1.8, 0.2, -9.4, 3.4, 0.7, 4.2],
    [MID, 0.45, 11.62, WIDE, 1.62, 0.5],
  ],
  grille: range(7, i => i).flatMap(i => range(9, k => [-11 + i * 2.33 - 0.84 + k * 0.21, 1.15, 7, 0.09, 0.05, 1.35])),
  hot: [...range(7, i => [-11 + i * 2.33, 1.17, 7.98, 0.7, 0.1, 0.2]), [-10.9, 0.5, -12.05, 0.8, 0.26, 0.12], [-8.6, 0.5, -12.05, 0.8, 0.26, 0.12]],
  stick: both(x => range(12, i => [x + (i < 6 ? -1 : 1) * (2 + (i % 6) * 0.35), 0.52, 0, 0.07, 1.05, 5.7])),
  memory: both(x => range(12, i => i).flatMap(i => [-1, 1].flatMap(side => range(9, k => [x + (i < 6 ? -1 : 1) * (2 + (i % 6) * 0.35) + side * 0.058, 0.6, -2.42 + k * 0.605, 0.05, 0.62, 0.45])))),
  clip: both(x => range(24, i => [x + (i % 12 < 6 ? -1 : 1) * (2 + (i % 6) * 0.35), 0.2, i < 12 ? 3.06 : -3.06, 0.2, 0.75, 0.16])),
  coil: both(x => range(14, i => [x - 1.62 + (i % 7) * 0.54, 0, i < 7 ? -4 : -4.62, 0.42, 0.34, 0.42])),
  frame: [[0, 0.02, 1.36, 3.24, 0.12, 0.2], [0, 0.02, -1.36, 3.24, 0.12, 0.2], [1.52, 0.02, 0, 0.2, 0.12, 2.52], [-1.52, 0.02, 0, 0.2, 0.12, 2.52]],
  speck: range(44, i => { const long = i < 28, k = long ? i : i - 28, edge = k % 2 ? 1 : -1, n = k >> 1; return long ? [-1.17 + n * 0.18, 0.03, edge * 1.09, 0.05, 0.05, 0.1] : [edge * 1.31, 0.03, -0.63 + n * 0.18, 0.1, 0.05, 0.05]; }),
  fin: [[-8, 0.12, 0, 3.1, 0.3, 3.1], ...range(17, i => [-9.5 + i * 0.1875, 0.75, 0, 0.05, 1, 3.1])],
  can: both(x => range(8, i => [x - 1.6 + i * 0.46, 0.06, 4.1, 0.3, 0.45, 0.3])),
};

// The front of one server: eight drives, each with a handle and a light.
const faceDrives = (y, z) => range(8, i => [-11.3 + i * 1.72, y, z, 1.6, 1.36, 0.12]);
const faceHandles = (y, z) => range(8, i => [-11.3 + i * 1.72 - 0.62, y, z + 0.1, 0.1, 1.1, 0.12]);
const faceLights = (y, z) => range(8, i => [-11.3 + i * 1.72 + 0.6, y + 0.52, z + 0.07, 0.12, 0.06, 0.02]);
// The green box from the maker's mark.
const faceMark = (y, z) => [[3.4, y + 0.14, z, 0.9, 0.05, 0.03], [3.4, y - 0.14, z, 0.9, 0.05, 0.03], [2.97, y, z, 0.05, 0.28, 0.03], [3.83, y, z, 0.05, 0.28, 0.03]];

const REAR = DEEP / 2 - SLIDE, LEVEL = 0.45;
const FACE = [faceDrives(LEVEL, 11.88), faceHandles(LEVEL, 11.88), faceLights(LEVEL, 11.88), []];
const NEIGHBOURS = range(25, i => i - 16).filter(i => i).map(i => LEVEL + i * UNIT);
const RACK = {
  bodies: NEIGHBOURS.map(y => [MID, y, REAR - DEEP / 2, WIDE, UNIT - 0.14, DEEP]),
  drives: NEIGHBOURS.flatMap(y => faceDrives(y, REAR + 0.02)),
  handles: NEIGHBOURS.flatMap(y => faceHandles(y, REAR + 0.02)),
  lights: NEIGHBOURS.flatMap(y => faceLights(y, REAR + 0.02)),
  marks: NEIGHBOURS.flatMap(y => faceMark(y, REAR + 0.02)),
  posts: [-1, 1].flatMap(side => [
    [MID + side * (WIDE / 2 + 0.62), LEVEL - 8, REAR - 0.2, 1, 50, 0.7],
    [MID + side * (WIDE / 2 + 1.2), LEVEL - 8, REAR - DEEP / 2, 0.24, 50, DEEP + 1],
  ]),
};

function Server({ gl, chip, board }) {
  const box = useMemo(() => new THREE.BoxGeometry(), []);
  const round = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 20), []);
  const die = useMemo(() => new THREE.PlaneGeometry(DIE[0] / DIE[1], 1).rotateX(-Math.PI / 2), []);
  const cables = useMemo(() => range(3, i => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.6 + i * 0.3, 0.2, 5.9), new THREE.Vector3(-4.4 + i * 0.28, 0.9, 4.6), new THREE.Vector3(-4.15 + i * 0.12, 0.75, 1), new THREE.Vector3(-4.1 + i * 0.12, 0.6, -4), new THREE.Vector3(-3.6 + i * 0.3, 0.6, -7),
  ]), 40, 0.06, 8)), []);
  useEffect(() => () => [box, round, die, ...cables].forEach(part => part.dispose()), [box, round, die, cables]);
  board.anisotropy = gl.capabilities.getMaxAnisotropy();
  return (
    <>
      <Boxes geometry={box} items={PARTS.steel}><meshStandardMaterial color="#aeb3ba" metalness={0.9} roughness={0.42} /></Boxes>
      <mesh position={[MID, -0.2, -2.1]} receiveShadow><boxGeometry args={[16, 0.1, 16.2]} /><meshStandardMaterial map={board} metalness={0.35} roughness={0.5} /></mesh>
      <Boxes geometry={box} items={PARTS.black}><meshStandardMaterial color="#17181c" roughness={0.55} metalness={0.2} /></Boxes>
      <Boxes geometry={box} items={PARTS.grille}><meshStandardMaterial color="#3a3d44" roughness={0.4} metalness={0.6} /></Boxes>
      <Boxes geometry={box} items={PARTS.hot}><meshStandardMaterial color="#b1452c" roughness={0.6} /></Boxes>
      <Boxes geometry={box} items={PARTS.stick}><meshStandardMaterial color="#0d2a20" roughness={0.45} metalness={0.2} /></Boxes>
      <Boxes geometry={box} items={PARTS.memory}><meshStandardMaterial color="#1b1c20" roughness={0.35} metalness={0.1} /></Boxes>
      <Boxes geometry={box} items={PARTS.clip}><meshStandardMaterial color="#8b9098" roughness={0.6} /></Boxes>
      <Boxes geometry={box} items={PARTS.coil}><meshStandardMaterial color="#4a4d54" roughness={0.5} metalness={0.5} /></Boxes>
      <Boxes geometry={round} items={PARTS.can}><meshStandardMaterial color="#c9ccd2" roughness={0.3} metalness={0.9} /></Boxes>
      <Boxes geometry={box} items={PARTS.fin}><meshStandardMaterial color="#c4c8ce" roughness={0.32} metalness={0.95} /></Boxes>
      {cables.map((geometry, i) => <mesh key={i} geometry={geometry} castShadow><meshStandardMaterial color="#1f2126" roughness={0.6} /></mesh>)}
      {/* The chip on its package. Both are unlit: this is the hero's last frame. */}
      <mesh position={[0, -0.02, 0]}><boxGeometry args={[2.84, 0.14, 2.52]} /><meshBasicMaterial color={PACKAGE} toneMapped={false} /></mesh>
      <Boxes geometry={box} items={PARTS.speck} castShadow={false}><meshStandardMaterial color="#b99a62" roughness={0.35} metalness={0.8} /></Boxes>
      <Boxes geometry={box} items={PARTS.frame}><meshStandardMaterial color="#d4d7dc" roughness={0.25} metalness={1} /></Boxes>
      <mesh geometry={die} position={[0, 0.071, 0]}><meshBasicMaterial map={chip} toneMapped={false} /></mesh>
      <Fronts items={FACE} box={box} />
    </>
  );
}

function Fronts({ items: [drives, handles, lights, marks], box }) {
  const leds = useRef();
  const colour = useMemo(() => new THREE.Color(), []);
  // Drive lights flicker as they work.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 5;
    for (let i = 0; i < lights.length; i++) leds.current.setColorAt(i, colour.set('#38e08c').multiplyScalar(Math.sin(t + i * 7.3) * Math.sin(t * 0.37 + i * 2.1) > -0.25 ? 1 : 0.18));
    leds.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <Boxes geometry={box} items={drives}><meshStandardMaterial color="#2b2e34" roughness={0.45} metalness={0.5} /></Boxes>
      <Boxes geometry={box} items={handles}><meshStandardMaterial color="#8d929a" roughness={0.35} metalness={0.9} /></Boxes>
      {marks.length > 0 && <Boxes geometry={box} items={marks} castShadow={false}><meshBasicMaterial color="#01a982" toneMapped={false} /></Boxes>}
      <Boxes geometry={box} items={lights} meshRef={leds} castShadow={false}><meshBasicMaterial toneMapped={false} /></Boxes>
    </>
  );
}

function Rack() {
  const box = useMemo(() => new THREE.BoxGeometry(), []);
  const fronts = useMemo(() => [RACK.drives, RACK.handles, RACK.lights, RACK.marks], []);
  useEffect(() => () => box.dispose(), [box]);
  return (
    <>
      <Boxes geometry={box} items={RACK.bodies}><meshStandardMaterial color="#17181c" roughness={0.5} metalness={0.3} /></Boxes>
      <Boxes geometry={box} items={RACK.posts}><meshStandardMaterial color="#1d1f24" roughness={0.5} metalness={0.5} /></Boxes>
      <Fronts items={fronts} box={box} />
    </>
  );
}

function rounded(w, h, r) {
  const geometry = new THREE.ShapeGeometry(roundedRect(w, h, r), 20), { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return geometry;
}

function Phone({ layers }) {
  const parts = useMemo(() => ({
    body: slab(PHONE.w, PHONE.h, 0.085, PHONE.r, 0.014).rotateX(Math.PI / 2),
    glass: rounded(PHONE.w - 0.012, PHONE.h - 0.012, PHONE.r - 0.006),
    screen: rounded(PHONE.screenW, PHONE.screenH, PHONE.r - 0.02),
    key: slab(0.012, 1, 0.034, 0.005, 0.002).rotateX(Math.PI / 2),
    wallpaper: wallpaperTexture(),
  }), []);
  useEffect(() => () => Object.values(parts).forEach(part => part.dispose()), [parts]);
  const metal = <meshStandardMaterial color="#b9b6b0" metalness={1} roughness={0.3} envMapIntensity={1.3} />;
  return (
    <group position={PANEL}>
      <mesh geometry={parts.body} position={[0, 0, -0.087]}>{metal}</mesh>
      {[[-1, 0.42, 0.07], [-1, 0.24, 0.13], [-1, 0.07, 0.13], [1, 0.2, 0.22]].map(([side, y, length]) => (
        <mesh key={side + '/' + y} geometry={parts.key} position={[side * PHONE.w / 2, y, -0.062]} scale={[1, length, 1]}>{metal}</mesh>
      ))}
      <mesh geometry={parts.glass} position={[0, 0, 0]}><meshStandardMaterial color="#050507" roughness={0.12} /></mesh>
      <mesh geometry={parts.screen} position={[0, 0, 0.0006]}><meshBasicMaterial map={parts.wallpaper} toneMapped={false} /></mesh>
      {layers.map(({ id, mesh, texture, w, h }, i) => (
        <mesh key={id} ref={mesh} position={[0, 0, 0.001 + i * 0.0003]}>
          <planeGeometry args={[w, h]} /><meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Story({ progress, compact, onReady }) {
  const { camera, gl, scene, size } = useThree();
  const tray = useRef(), rack = useRef(), sun = useRef();
  const smoothed = useRef(progress.current);
  const pointer = useRef([0, 0, 0, 0]);
  const slid = useRef(-1);
  const stops = useMemo(() => STOPS(compact), [compact]);
  const seen = useMemo(() => ({ look: new THREE.Vector3(), to: new THREE.Vector3() }), []);
  const board = useMemo(boardTexture, []);
  const chip = useMemo(() => new THREE.WebGLRenderTarget(2560, Math.round(2560 * DIE[1] / DIE[0]), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }), []);
  const layers = useMemo(() => phoneLayers(PHONE).map(layer => ({ ...layer, mesh: { current: null } })), []);

  useEffect(() => {
    chip.texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    const paint = () => renderChip(gl, chip, size.width, size.height);
    paint();
    return onTheme(paint);
  }, [gl, chip, size]);

  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const environment = generator.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = environment; scene.environmentIntensity = 0.85;
    generator.dispose();
    // Only the slide moves anything that casts a shadow.
    gl.shadowMap.autoUpdate = false;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onReady); });
    return () => { cancelAnimationFrame(frame); environment.dispose(); board.dispose(); chip.dispose(); layers.forEach(layer => layer.texture.dispose()); };
  }, [gl, scene, board, chip, layers, onReady]);

  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return undefined;
    const move = event => { pointer.current[0] = event.clientX / innerWidth - 0.5; pointer.current[1] = event.clientY / innerHeight - 0.5; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), point = pointer.current;
    // Close behind the scroll while the hero hands over, looser afterwards.
    const p = smoothed.current = damp(smoothed.current, progress.current, progress.current < 0.05 ? 24 : 9, dt);
    point[2] = damp(point[2], point[0], 4, dt); point[3] = damp(point[3], point[1], 4, dt);

    const { look, turn, up, d, x, y } = view(p, stops, size, seen);
    // The cursor leans the view, except where a picture has to fill the window exactly.
    const free = smoothstep(p, 0.05, 0.15) * (1 - smoothstep(p, 0.64, 0.72) + smoothstep(p, 0.84, 0.9));
    const a = turn - point[2] * 0.14 * free, b = Math.min(Math.PI / 2, up + point[3] * 0.08 * free);
    camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(look);
    camera.rotation.set(-b, a, 0, 'YXZ');
    camera.near = d * 0.05; camera.far = d * 4 + 80;
    camera.setViewOffset(size.width, size.height, -x * size.width, y * size.height, size.width, size.height);

    const slide = smoothstep(p, 0.6, 0.7);
    tray.current.position.z = -SLIDE * slide;
    if (slid.current !== slide) { slid.current = slide; gl.shadowMap.needsUpdate = true; }
    tray.current.visible = rack.current.visible = p < SWAP;
    layers.forEach(({ mesh, y: rest, from }) => {
      const shown = smoothstep(p, from, from + 0.035);
      mesh.current.visible = shown > 0;
      mesh.current.material.opacity = shown;
      mesh.current.position.y = rest - (1 - shown) * 0.05;
    });
  });

  return (
    <>
      <directionalLight
        ref={sun} position={[-18, 34, 20]} intensity={2.4} castShadow shadow-mapSize={compact ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03}
        shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-near={1} shadow-camera-far={90}
      />
      <group ref={tray}><Server gl={gl} chip={chip.texture} board={board} /></group>
      <group ref={rack}><Rack /></group>
      <Phone layers={layers} />
    </>
  );
}

export default function StoryScene({ visible, onFailure, ...props }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: FOV }}
      frameloop={visible ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.debug.onShaderError = onFailure;
        gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); onFailure(); }, { once: true });
      }}
    >
      <Story {...props} />
    </Canvas>
  );
}
