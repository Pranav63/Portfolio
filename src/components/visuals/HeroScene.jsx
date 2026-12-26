'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import SceneBoundary from './SceneBoundary';
import { onTheme, sceneTint } from '@/lib/theme';
import { createWafer, endScale, END_DISTANCE, LIGHT, STAND } from './wafer';

const { damp, lerp } = THREE.MathUtils;
const START_DISTANCE = 3;

// Draws the name exactly as the page has it, for its reflection, and finds the
// point it stands on. Offsets ignore transforms, so this is safe mid-animation.
function measureName(name) {
  const style = getComputedStyle(name), size = parseFloat(style.fontSize), ratio = Math.min(2, 2048 / name.offsetWidth);
  const canvas = Object.assign(document.createElement('canvas'), { width: name.offsetWidth * ratio, height: name.offsetHeight * ratio });
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio); context.textAlign = 'center';
  context.font = `${style.fontWeight} ${size}px ${style.fontFamily}`; context.letterSpacing = style.letterSpacing;
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText('P');
  let baseline = 0;
  name.querySelectorAll('.hero-word').forEach(word => {
    baseline = word.offsetTop + (parseFloat(style.lineHeight) - up - down) / 2 + up;
    context.fillText(word.textContent, word.offsetLeft + word.offsetWidth / 2, baseline);
  });
  return { canvas, size, left: name.offsetLeft, baseline, foot: name.offsetTop + baseline, width: name.offsetWidth, height: name.offsetHeight };
}

// Where the wafer's middle is on screen, given where the name's feet are.
const middle = (foot, radius, pitch) => foot - STAND * Math.sin(pitch) * radius * START_DISTANCE / (START_DISTANCE - STAND * Math.cos(pitch));

// How far the wafer leans towards us at rest: as much as leaves the copy below it clear.
function restingPitch(name, foot, width, radius, steepest) {
  const stage = name.offsetParent.getBoundingClientRect(), cx = width / 2;
  const corners = [...name.offsetParent.querySelectorAll('.hero-foot p, .hero-actions')].map(element => {
    const box = element.getBoundingClientRect(), left = box.left - stage.left - 24, right = box.right - stage.left + 24;
    // The foot slides up as it arrives; its resting place is measured from the bottom.
    const y = new DOMMatrix(getComputedStyle(element).transform).m42;
    return [Math.min(right, Math.max(left, cx)) - cx, box.top - stage.top - y - 22];
  });
  // Follows the sight line through each corner down to the table, as the shader does.
  const clear = pitch => corners.every(([x, y]) => {
    const sin = Math.sin(pitch), cos = Math.cos(pitch), up = (middle(foot, radius, pitch) - y) / radius / START_DISTANCE;
    const t = START_DISTANCE * sin / (sin - up * cos);
    return Math.hypot(x / radius / START_DISTANCE * t, START_DISTANCE * cos - t * (cos + up * sin)) > 1.02;
  });
  let pitch = steepest;
  while (pitch > 0.24 && !clear(pitch)) pitch -= 0.01;
  return pitch;
}

function Wafer({ name, state, onReady }) {
  const { size, gl } = useThree();
  const material = useMemo(createWafer, []);
  const aim = useRef([0, 0, 0, 0]);
  const born = useRef(0);
  const layout = useRef(null);

  useEffect(() => {
    const found = measureName(name.current), u = material.uniforms;
    const texture = new THREE.CanvasTexture(found.canvas);
    texture.anisotropy = 4;
    u.standing.value = texture;
    u.standingBox.value.set(found.left - size.width / 2, found.baseline - found.height, found.width, found.height);
    const [ems, steepest] = size.width < size.height ? [3.45, 0.7] : [3.35, 0.5]; // wafer radius in name heights
    const radius = found.size * ems;
    layout.current = { foot: found.foot, radius, pitch: restingPitch(name.current, found.foot, size.width, radius, steepest) };
    return () => texture.dispose();
  }, [material, name, size]);

  useEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onReady); });
    return () => { cancelAnimationFrame(frame); material.dispose(); };
  }, [material, onReady]);

  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return undefined;
    const move = event => { aim.current[0] = event.clientX / innerWidth - 0.5; aim.current[1] = event.clientY / innerHeight - 0.5; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), u = material.uniforms, at = aim.current, { foot, radius, pitch } = layout.current;
    const { zoom, tilt, alive, lift } = state;
    born.current += dt;
    at[2] = damp(at[2], at[0], 3, dt); at[3] = damp(at[3], at[1], 3, dt);
    const t = born.current, sweep = t < 4 ? Math.sin(t / 4 * Math.PI) ** 2 * 2.2 : 0; // one pass of light as the page opens
    u.size.value.set(size.width, size.height);
    u.anchor.value.set(size.width / 2, lerp(middle(foot, radius, pitch), size.height / 2, tilt));
    u.pitch.value = lerp(pitch + at[3] * 0.06 * alive, Math.PI / 2, tilt);
    u.scale.value = radius ** (1 - zoom) * endScale(size.width, size.height) ** zoom;
    u.dist.value = START_DISTANCE ** (1 - zoom) * END_DISTANCE ** zoom;
    u.spin.value = at[2] * 0.08 * alive;
    u.lift.value = lift;
    u.etch.value = THREE.MathUtils.smoothstep(zoom, 0.5, 0.72);
    u.lone.value = THREE.MathUtils.smoothstep(zoom, 0.8, 1);
    // The cursor carries the light. Left alone, it drifts, and the colours with it.
    u.light.value.set(
      LIGHT[0] + (at[2] * 2.6 + Math.sin(t * 0.23) * 0.4 - sweep) * alive,
      LIGHT[1],
      LIGHT[2] + at[3] * 1.4 * alive,
    );
  });

  useEffect(() => { gl.setClearAlpha(0); }, [gl]);
  useEffect(() => onTheme(() => material.uniforms.tint.value.set(...sceneTint())), [material]);
  return <mesh material={material} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>;
}

export default function HeroScene({ visible, onFailure, ...props }) {
  return (
    <SceneBoundary onFailure={onFailure}>
      <Canvas
        flat linear
        dpr={[1, 1.75]}
        frameloop={visible ? 'always' : 'never'}
        gl={{ alpha: true, antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.debug.onShaderError = onFailure;
          gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); onFailure(); }, { once: true });
        }}
      >
        <Wafer {...props} />
      </Canvas>
    </SceneBoundary>
  );
}
