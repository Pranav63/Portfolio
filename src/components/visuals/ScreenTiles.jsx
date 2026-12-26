import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const { smoothstep } = THREE.MathUtils;

// Between two projects the screen comes apart into tiles, which build something
// that belongs to the next project and then settle back as its screen:
// cloth for Mirraya, pages for Munaqasa, a globe for Taiyaar, a chart for MarketLens.
// Every shape fits a unit sphere, and gives each tile a place, a way to face and a size.
const SHAPES = [
  ({ u, v }) => {
    const fold = (a, b) => Math.sin(a * 17 + Math.sin(b * 3) * 0.9) * 0.05 * (0.5 + (1 - b) * 1.9) + Math.sin(a * 6.2) * 0.14;
    const flare = 1 + (1 - v) * 0.26, e = 0.004;
    const slope = (fold(u + e, v) - fold(u - e, v)) / (2 * e * 2.1 * flare);
    return { position: [(u - 0.5) * 2.1 * flare, (v - 0.5) * 1.5 + 0.02 * Math.sin(u * 17), fold(u, v)], turn: [0, -Math.atan(slope), 0], size: [2.1 * flare * Math.hypot(1, slope), 1.5, 0.006] };
  },
  ({ u, v }) => {
    // Eight sheets held like a hand of papers, each curling a little.
    const column = Math.min(3, Math.floor(u * 4)), page = column * 2 + (v < 0.5 ? 1 : 0), at = page - 3.5;
    const x = u * 4 - column - 0.5, y = (v * 2) % 1 - 0.5, w = 0.86, h = 1.16, tilt = -at * 0.165;
    const px = x * w, py = y * h + 1.6, bend = 0.5;
    return { position: [Math.cos(tilt) * px - Math.sin(tilt) * py, Math.sin(tilt) * px + Math.cos(tilt) * py - 1.45, at * 0.1 - x * x * w * bend], turn: [0, x * bend * 2, tilt], size: [w * 4, h * 2, 0.006] };
  },
  ({ u, v }) => {
    const longitude = (u - 0.5) * Math.PI * 2, latitude = (v - 0.5) * Math.PI, r = 0.86;
    const ring = Math.cos(latitude) * r;
    return { position: [Math.sin(longitude) * ring, Math.sin(latitude) * r, Math.cos(longitude) * ring], turn: [-latitude, longitude, 0], size: [Math.PI * 2 * ring * 0.86, Math.PI * r * 0.86, 0.02] };
  },
  ({ u, v, columns }) => {
    const bars = columns / 4, column = Math.floor(u * columns), bar = Math.floor(column / 4), corner = column % 4, at = bar / (bars - 1);
    const height = 0.3 + at * 0.85 + Math.sin(bar * 1.9) * 0.15 + Math.sin(bar * 0.8 + 1) * 0.1, width = 1.62 / bars;
    const x = (at - 0.5) * 2 + ((corner % 2) - 0.5) * width / 2, z = (corner > 1 ? 0.5 : -0.5) * width / 2 - (at - 0.5) ** 2 * 0.5;
    return { position: [x, -0.72 + v * height, z], turn: [0, 0, 0], size: [width / 2 * columns, height * 0.8, width / 2] };
  },
];

function build(columns, rows) {
  const count = columns * rows;
  const geometry = new THREE.InstancedBufferGeometry();
  const box = new THREE.BoxGeometry(1, 1, 1);
  geometry.index = box.index; geometry.setAttribute('position', box.attributes.position); geometry.setAttribute('normal', box.attributes.normal); geometry.setAttribute('uv', box.attributes.uv);
  geometry.instanceCount = count;
  const cell = new Float32Array(count * 2), chance = new Float32Array(count * 3);
  // A fixed sequence, so the same scroll position always gives the same picture.
  let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shapes = SHAPES.map(() => ({ place: new Float32Array(count * 3), facing: new Float32Array(count * 4), size: new Float32Array(count * 3) }));
  const quaternion = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
  for (let i = 0; i < count; i++) {
    const u = ((i % columns) + 0.5) / columns, v = (Math.floor(i / columns) + 0.5) / rows;
    cell.set([u, v], i * 2); chance.set([random(), random(), random()], i * 3);
    SHAPES.forEach((shape, s) => {
      const { position, turn, size } = shape({ u, v, columns, rows });
      shapes[s].place.set(position, i * 3);
      shapes[s].facing.set(quaternion.setFromEuler(euler.set(...turn)).toArray(), i * 4);
      shapes[s].size.set([size[0] / columns, size[1] / rows, size[2]], i * 3);
    });
  }
  geometry.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2));
  geometry.setAttribute('chance', new THREE.InstancedBufferAttribute(chance, 3));
  const attributes = shapes.map(({ place, facing, size }) => ({ place: new THREE.InstancedBufferAttribute(place, 3), facing: new THREE.InstancedBufferAttribute(facing, 4), size: new THREE.InstancedBufferAttribute(size, 3) }));
  return { geometry, attributes };
}

const vertexShader = /* glsl */`
  attribute vec2 cell; attribute vec3 chance, place, size; attribute vec4 facing;
  uniform vec4 uScreenTurn, uSpin; uniform vec3 uScreenAt, uCentre; uniform vec2 uScreen, uGrid;
  uniform float uT, uScale, uReach, uTime, uWave;
  varying vec2 vUv; varying vec3 vNormal, vView; varying float vLoose, vSwap, vFace;
  vec3 rotate(vec4 q, vec3 p) { return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
  vec4 join(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
  void main() {
    // Leaves in a sweep, waits as the shape, then lands in the same sweep.
    float late = cell.x * .62 + (1. - cell.y) * .3 + chance.x * .08;
    float up = ease((uT / .42 * 1.6) - late * .6), down = ease(((uT - .58) / .42 * 1.6) - late * .6);
    float k = up * (1. - down), air = 4. * k * (1. - k);
    vec4 made = join(uSpin, facing);
    vec3 at = place;
    at.z += uWave * sin(uTime * 1.5 + place.x * 4.2 + place.y * 2.) * .05 * (1.1 - place.y);
    vec3 shaped = uCentre + rotate(uSpin, at) * uReach;
    vec2 local = (cell - .5) * uScreen;
    vec3 flat_ = uScreenAt + rotate(uScreenTurn, vec3(local, 0.)) * uScale;
    vec4 turn = dot(uScreenTurn, made) < 0. ? -made : made;
    turn = normalize(mix(uScreenTurn, turn, k));
    // Tiles tip into the wind as they fly, then turn over once, in a band that
    // crosses the shape, to show the next project.
    float swap = clamp((uT - .37) / .26 * 4.4 - late * 3.4, 0., 1.);
    vec3 axis = normalize(vec3(.35, 1., .1 + chance.y * .25));
    float angle = .55 * air + 6.28318 * swap * swap * (3. - 2. * swap);
    turn = join(turn, vec4(axis * sin(angle * .5), cos(angle * .5)));
    vec3 dims = mix(vec3(uScreen / uGrid, .012) * uScale, size * uReach, k);
    vec3 p = position; p.z -= .5 * (1. - k);
    vec3 world = mix(flat_, shaped, k) + rotate(turn, p * dims);
    world += air * uReach * ((chance - .5) * .16 + vec3(.1 * sin(cell.y * 5.), .3 * sin(cell.x * 3.14159) - .06, .55 + .25 * sin(cell.x * 6. + cell.y * 3.)));
    vUv = (cell * uGrid - .5 + (abs(normal.z) > .5 ? vec2(uv.x, uv.y) : vec2(.5))) / uGrid;
    if (normal.z < -.5) vUv.x = (cell.x * uGrid.x + .5 - uv.x) / uGrid.x;
    vFace = abs(normal.z);
    vNormal = rotate(turn, normal); vView = normalize(cameraPosition - world);
    vLoose = smoothstep(0., .12, k); vSwap = step(.5, swap);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }`;

const fragmentShader = /* glsl */`
  uniform sampler2D uFrom, uTo; uniform vec2 uCrop; uniform float uDim;
  varying vec2 vUv; varying vec3 vNormal, vView; varying float vLoose, vSwap, vFace;
  void main() {
    vec3 a = texture2D(uFrom, vec2(vUv.x, 1. - (1. - vUv.y) * uCrop.x)).rgb, b = texture2D(uTo, vec2(vUv.x, 1. - (1. - vUv.y) * uCrop.y)).rgb;
    vec3 colour = mix(a, b, vSwap);
    vec3 n = normalize(vNormal), v = normalize(vView), light = normalize(vec3(-.45, .75, .6));
    float facing = abs(dot(n, v)), lit = .46 + .62 * max(dot(n, light), 0.) + .12 * n.y;
    float glint = pow(max(dot(n, normalize(light + v)), 0.), 38.);
    // The colours a wafer throws back when it tilts, as in the opening picture.
    vec3 film = .5 + .5 * cos(6.28318 * (facing * 1.7 + vUv.x * .5 + vec3(0., .33, .67)));
    vec3 loose = colour * lit * mix(.62, 1., vFace) + film * (.015 + .3 * pow(1. - facing, 2.)) + glint * (.35 + .5 * film);
    gl_FragColor = vec4(mix(colour, loose * uDim, vLoose), 1.);
    #include <colorspace_fragment>
  }`;

export function useScreenTiles({ compact, textures, width, height }) {
  const mesh = useRef();
  const grid = compact ? [48, 30] : [72, 40];
  const { geometry, attributes } = useMemo(() => build(...grid), [compact]); // eslint-disable-line react-hooks/exhaustive-deps
  const uniforms = useMemo(() => ({
    uFrom: { value: null }, uTo: { value: null }, uCrop: { value: new THREE.Vector2(1, 1) }, uDim: { value: 1 },
    uScreenTurn: { value: new THREE.Quaternion() }, uSpin: { value: new THREE.Quaternion() }, uScreenAt: { value: new THREE.Vector3() }, uCentre: { value: new THREE.Vector3() },
    uScreen: { value: new THREE.Vector2(width, height) }, uGrid: { value: new THREE.Vector2(...grid) },
    uT: { value: 0 }, uScale: { value: 1 }, uReach: { value: 1 }, uTime: { value: 0 }, uWave: { value: 0 },
  }), [compact]); // eslint-disable-line react-hooks/exhaustive-deps
  // Built by hand: a <shaderMaterial> would copy the uniforms and miss the updates.
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, toneMapped: false }), [uniforms]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  // `turn` counts the changeover (0 to 3) and `t` is how far through it we are.
  const update = ({ turn, t, panel, scale, reach, centre, time, dim }) => {
    const active = t > 0 && t < 1;
    mesh.current.visible = active;
    if (!active) return;
    const { place, facing, size } = attributes[turn];
    if (geometry.attributes.place !== place) { geometry.setAttribute('place', place); geometry.setAttribute('facing', facing); geometry.setAttribute('size', size); }
    panel.updateWorldMatrix(true, false);
    const u = uniforms;
    panel.getWorldPosition(u.uScreenAt.value); panel.getWorldQuaternion(u.uScreenTurn.value);
    u.uSpin.value.setFromEuler(new THREE.Euler(turn === 2 ? 0.3 : 0.06, (t - 0.5) * [1.5, 1.1, 4.4, 1.5][turn] + (turn === 3 ? -0.3 : 0), 0));
    u.uFrom.value = textures[turn]; u.uTo.value = textures[turn + 1];
    u.uCrop.value.set(textures[turn].repeat.y, textures[turn + 1].repeat.y);
    u.uCentre.value.copy(centre); u.uReach.value = reach * (0.94 + 0.12 * smoothstep(t, 0.3, 0.7)); u.uScale.value = scale;
    u.uT.value = t; u.uTime.value = time; u.uWave.value = turn === 0 ? 1 : turn === 1 ? 0.5 : 0; u.uDim.value = dim;
  };

  const element = <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} visible={false} />;
  return { element, update };
}
