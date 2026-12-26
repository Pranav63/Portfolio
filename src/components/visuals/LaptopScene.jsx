'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isDark, onTheme } from '@/lib/theme';
import { useScreenTiles } from './ScreenTiles';
import { roundedRect, slab } from './shapes';

const { smoothstep, damp, lerp } = THREE.MathUtils;
const W = 3.6, D = 2.42, BASE = 0.085, LID = 0.05, OPEN = 1.9;
const SCREEN_W = 3.42, SCREEN_H = SCREEN_W / 1.6;

const SIDES = [0, 1, -1, 1, -1, 1];

// The scroll script, in stage progress. The lid opens once, under the title, then
// each project holds still long enough to read (`holds`, from Projects.jsx). In
// between, the laptop crosses while its screen travels through the air as tiles.
function pose(p, holds) {
  let index = 0, side = 0, turn = 0, t = 0;
  const lid = smoothstep(p, -0.02, holds[1][0] * 0.7);
  for (let i = 1; i < holds.length; i++) {
    const from = holds[i - 1][1], to = holds[i][0];
    if (p <= from) break;
    const done = Math.min(1, (p - from) / (to - from));
    side = lerp(SIDES[i - 1], SIDES[i], smoothstep(done, 0.12, 0.88));
    index = i - 1;
    if (i > 1) { turn = i - 2; t = done; }
  }
  return { index, side, lid, turn, t, travel: Math.sin(t * Math.PI) };
}

function screenGeometry() {
  const geometry = new THREE.ShapeGeometry(roundedRect(SCREEN_W, SCREEN_H, 0.06), 12);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / SCREEN_W + 0.5, position.getY(i) / SCREEN_H + 0.5);
  return geometry;
}

// Five full rows of keys and a bottom row with a space bar.
function keyLayout() {
  const keys = [], pitch = 0.212, key = 0.182;
  for (let row = 0; row < 5; row++) for (let col = 0; col < 14; col++) keys.push([(col - 6.5) * pitch, row * pitch, key, row ? key : key * 0.62]);
  const z = 5 * pitch;
  for (const col of [0, 1, 2, 3, 10, 11, 12, 13]) keys.push([(col - 6.5) * pitch, z, key, key]);
  keys.push([0, z, pitch * 6 - 0.03, key]);
  return keys;
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(24,28,38,.62)'); gradient.addColorStop(0.45, 'rgba(24,28,38,.3)'); gradient.addColorStop(1, 'rgba(24,28,38,0)');
  context.fillStyle = gradient; context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function Laptop({ progress, holds, compact, screens, corners }) {
  const rig = useRef(), lid = useRef(), keys = useRef(), shadow = useRef(), panel = useRef(), screenMaterial = useRef();
  const smoothed = useRef(progress.current);
  const pointer = useRef([0, 0, 0, 0]);
  const { camera, gl, scene, size } = useThree();
  const textures = useLoader(THREE.TextureLoader, screens);
  const tiles = useScreenTiles({ compact, textures, width: SCREEN_W, height: SCREEN_H });
  const centre = useMemo(() => new THREE.Vector3(), []);

  const parts = useMemo(() => ({
    base: slab(W, D, BASE, 0.15, 0.022),
    lid: slab(W, D, LID, 0.15, 0.018),
    well: slab(3.06, 1.3, 0.012, 0.05, 0.004),
    trackpad: slab(1.3, 0.78, 0.008, 0.05, 0.003),
    bezel: new THREE.ShapeGeometry(roundedRect(W - 0.05, D - 0.05, 0.13), 16),
    screen: screenGeometry(),
    key: slab(1, 1, 1, 0.14, 0.05),
    shadow: shadowTexture(),
  }), []);
  const layout = useMemo(keyLayout, []);

  // Before the first frame: a texture drawn without its colour space stays pale.
  useLayoutEffect(() => {
    textures.forEach(texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      // Taller screenshots are cropped from the bottom, keeping the app header.
      const aspect = texture.image.width / texture.image.height;
      texture.repeat.set(1, Math.min(1, aspect / 1.6));
      texture.offset.set(0, 1 - texture.repeat.y);
      gl.initTexture(texture);
    });
    const generator = new THREE.PMREMGenerator(gl);
    const environment = generator.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = environment;
    const dim = () => { scene.environmentIntensity = isDark() ? 0.5 : 1; };
    dim();
    const stop = onTheme(dim);
    generator.dispose();
    const matrix = new THREE.Matrix4();
    layout.forEach(([x, z, w, d], i) => keys.current.setMatrixAt(i, matrix.makeScale(w, 0.02, d).setPosition(x, BASE + 0.008, z - 0.92)));
    keys.current.instanceMatrix.needsUpdate = true;
    return () => { stop(); environment.dispose(); Object.values(parts).forEach(part => part.dispose?.()); };
  }, [gl, scene, textures, layout, parts]);

  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return undefined;
    const move = event => { pointer.current[0] = event.clientX / innerWidth - 0.5; pointer.current[1] = event.clientY / innerHeight - 0.5; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  // Lets the page find the screen on demand, to hand it over to the next page.
  useEffect(() => {
    corners.current = () => {
      const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
        const point = panel.current.localToWorld(new THREE.Vector3(x * SCREEN_W / 2, y * SCREEN_H / 2, 0)).project(camera);
        return [(point.x + 1) / 2 * size.width, (1 - point.y) / 2 * size.height];
      });
      const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
      return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    };
  }, [camera, corners, size]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    smoothed.current = damp(smoothed.current, progress.current, 9, dt);
    const { index, side, lid: open, turn, t, travel } = pose(smoothed.current, holds);
    const point = pointer.current;
    point[2] = damp(point[2], point[0], 4, dt); point[3] = damp(point[3], point[1], 4, dt);

    // Fit the laptop to its half of the screen whatever the window shape.
    const view = 2 * 11 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const width = view * size.width / size.height;
    const scale = compact ? Math.min(width * 0.84 / W, view * 0.3 / 2.1) : Math.min(width * 0.465 / W, view * 0.6 / 2.2) * lerp(0.94, 1, Math.abs(side));
    rig.current.scale.setScalar(scale);
    rig.current.position.set(compact ? 0 : side * width * 0.2, compact ? view * (lerp(-0.1, 0.035, Math.abs(side)) - travel * 0.16) : lerp(-1.95, -1.35, Math.abs(side)) - travel * 0.35, -travel * 1.2);
    rig.current.rotation.set(lerp(0.32, 0.17, open) + point[3] * 0.08, -side * (compact ? 0.2 : 0.34) + point[2] * 0.16, 0);

    lid.current.rotation.x = -OPEN * open;
    const texture = textures[index];
    if (screenMaterial.current.map !== texture) { screenMaterial.current.map = texture; screenMaterial.current.needsUpdate = true; }
    // While the tiles are away the screen is dark glass.
    screenMaterial.current.color.setScalar(t > 0 && t < 1 ? 0 : smoothstep(open, 0.22, 0.75));
    shadow.current.material.opacity = 0.9 - travel * 0.2;
    centre.set(0, compact ? view * (0.07 - travel * 0.07) : 0.35, 1.2);
    tiles.update({ turn, t, panel: panel.current, scale, reach: Math.min(view * 0.36, width * (compact ? 0.33 : 0.36)), centre, time: clock.elapsedTime, dim: isDark() ? 0.9 : 1 });
  });

  const aluminium = <meshStandardMaterial color="#d3d5d9" metalness={1} roughness={0.34} envMapIntensity={1.15} />;
  return (
    <>
    {tiles.element}
    <group ref={rig}>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0.12]} scale={[5.1, 3.7, 1]} renderOrder={-1}>
        <planeGeometry /><meshBasicMaterial map={parts.shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={parts.base}>{aluminium}</mesh>
      <mesh geometry={parts.well} position={[0, BASE - 0.004, -0.36]}><meshStandardMaterial color="#1b1c1f" roughness={0.8} /></mesh>
      <instancedMesh ref={keys} args={[parts.key, undefined, layout.length]} frustumCulled={false}><meshStandardMaterial color="#26272b" roughness={0.62} /></instancedMesh>
      <mesh geometry={parts.trackpad} position={[0, BASE - 0.004, 0.76]}><meshStandardMaterial color="#c6c8cd" metalness={0.9} roughness={0.42} /></mesh>
      <group ref={lid} position={[0, BASE, -D / 2 + 0.03]}>
        <mesh geometry={parts.lid} position={[0, 0.004, D / 2 - 0.03]}>{aluminium}</mesh>
        <mesh geometry={parts.bezel} position={[0, 0.001, D / 2 - 0.03]} rotation={[Math.PI / 2, 0, 0]}><meshStandardMaterial color="#08080a" roughness={0.35} /></mesh>
        <mesh ref={panel} geometry={parts.screen} position={[0, -0.003, D / 2 - 0.005]} rotation={[Math.PI / 2, 0, 0]}><meshBasicMaterial ref={screenMaterial} toneMapped={false} /></mesh>
      </group>
    </group>
    </>
  );
}

export default function LaptopScene({ visible, onFailure, ...props }) {
  return (
    <Canvas
      dpr={[1, props.compact ? 1.75 : 2]}
      camera={{ position: [0, 1.1, 11], fov: 28, near: 1, far: 40 }}
      frameloop={visible ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.1, 0);
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); onFailure(); }, { once: true });
      }}
    >
      <directionalLight position={[-4, 8, 6]} intensity={1.6} />
      <Suspense fallback={null}><Laptop {...props} /></Suspense>
    </Canvas>
  );
}
