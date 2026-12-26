import * as THREE from 'three';
import { sceneTint } from '@/lib/theme';

// A silicon wafer, drawn entirely in one fragment shader so that it stays sharp from
// the whole disc down to the inside of a single chip. Its radius is one unit.
// The colours are diffraction: the fine lines on a chip split light by wavelength,
// so each block shows whichever colour its line spacing sends towards the eye.
export const DIE = [0.12, 0.08];
// What a chip is mounted on. The hero ends on one chip surrounded by this colour.
export const PACKAGE = '#0a0c0f';
// How far in front of the wafer's middle the name stands.
export const STAND = 0.22;
const LABEL = 0.6; // width of the name plate, in chip heights

const fragmentShader = /* glsl */ `
  uniform vec2 size, anchor; uniform float pitch, dist, scale, spin, lift, etch, linear, lone; uniform vec3 tint;
  uniform vec3 light; uniform sampler2D standing, label; uniform vec4 standingBox;
  varying vec2 vUv;
  const vec2 DIE = vec2(${DIE[0]}, ${DIE[1]});
  const float STAND = ${STAND}, THICK = 0.012, HALF = ${(LABEL / 2).toFixed(2)};

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float hash2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec3 bump(vec3 x, vec3 y) { return clamp(1.0 - x * x - y, 0.0, 1.0); }
  // Visible spectrum, 400 to 700 nm (after Alan Zucconi).
  vec3 spectrum(float nm) {
    float x = (nm - 400.0) / 300.0;
    if (x < 0.0 || x > 1.0) return vec3(0.0);
    return bump(vec3(3.545, 2.932, 2.415) * (x - vec3(0.695, 0.492, 0.277)), vec3(0.023, 0.152, 0.525))
         + bump(vec3(3.903, 3.212, 3.966) * (x - vec3(0.117, 0.867, 0.660)), vec3(0.848, 0.884, 0.739));
  }
  vec3 diffract(float shift, float spacing) {
    vec3 sum = vec3(0.0);
    for (float m = 1.0; m < 7.0; m++) sum += spectrum(abs(shift) * spacing / m) / (0.55 + 0.45 * m);
    return sum;
  }
  struct Chip { float spacing, turn, shade, line; vec3 tint; };

  // The layout of one chip. u spans 1.5 x 1; px is the size of a pixel in the same units.
  // Only the middle chip carries the name plate.
  Chip chip(vec2 u, float px, bool named) {
    Chip c; c.spacing = 2400.0; c.turn = 0.45; c.shade = 0.5; c.line = 0.0; c.tint = vec3(0.86, 0.92, 1.0);
    vec2 a = vec2(abs(u.x), u.y);
    float far = smoothstep(0.02, 0.1, px);           // too small to tell blocks apart
    vec2 edge = vec2(0.75, 0.5) - abs(u);
    float rim = min(edge.x, edge.y);
    if (rim < 0.01) { c.shade = mix(0.1, 0.3, far); c.spacing = 0.0; return c; }      // cutting lanes
    if (rim < 0.034) {                                                                // contact pads
      float along = edge.x < edge.y ? u.y : u.x;
      float pad = smoothstep(0.2, 0.28, abs(fract(along * 40.0) - 0.5) * 2.0) * step(0.015, rim) * step(rim, 0.029);
      c.shade = mix(mix(0.12, 1.1, pad), 0.4, smoothstep(0.004, 0.016, px)); c.tint = vec3(1.0, 0.88, 0.7); c.spacing = 0.0; return c;
    }
    vec2 lo = vec2(0.0, -0.462), hi = vec2(0.712, 0.462); float seed = 3.0;
    if (named && abs(u.y) < 0.15) {
      lo.y = -0.15; hi.y = 0.15;
      if (a.x < HALF) { c.shade = 0.09; c.spacing = 0.0; c.line = -1.0; c.tint = vec3(1.0); return c; }
      lo.x = HALF; seed = 11.0;
    } else if (named) { if (u.y > 0.0) { lo.y = 0.15; seed = 5.0; } else hi.y = -0.15; }
    for (int i = 0; i < 5; i++) {
      vec2 s = hi - lo; float cut = mix(0.36, 0.64, hash(seed + 0.7)), side;
      if (i > 1 && hash(seed + 4.1) < 0.36) break;
      if (s.x > s.y) { float x = lo.x + s.x * cut; side = step(x, a.x); if (side > 0.5) lo.x = x; else hi.x = x; }
      else { float y = lo.y + s.y * cut; side = step(y, a.y); if (side > 0.5) lo.y = y; else hi.y = y; }
      seed = seed * 1.31 + side * 7.7 + 1.9;
    }
    vec2 p = a - lo, s = hi - lo;
    float gap = min(min(p.x, s.x - p.x), min(p.y, s.y - p.y));
    float kind = hash(seed + 2.3), tone = hash(seed + 5.9);
    // A handful of line spacings, so neighbouring blocks share one sweep of colour.
    c.spacing = mix(2050.0 + 220.0 * floor(hash(seed + 8.8) * 4.0), 2400.0, far * 0.85);
    c.turn = mix(step(0.55, hash(seed + 6.6)), 0.45, far);
    c.shade = mix(mix(0.4, 0.75, tone), 0.55, far);
    if (kind < 0.55) {                                // memory: banks of identical cells
      vec2 bank = abs(fract(p / vec2(0.034, 0.05)) - 0.5), cell = abs(fract(p / 0.0034) - 0.5);
      float banks = max(smoothstep(0.44, 0.46, bank.x), smoothstep(0.455, 0.47, bank.y)), cells = max(step(0.36, cell.x), step(0.36, cell.y));
      c.shade *= mix(1.0 - 0.6 * banks, 0.9, smoothstep(0.003, 0.01, px));
      c.shade *= mix(1.0 - 0.45 * cells, 0.79, smoothstep(0.0007, 0.0022, px));
    } else if (kind < 0.85) {                         // logic: rows of irregular cells
      float row = floor(p.y / 0.0036), n = hash2(vec2(floor(p.x / mix(0.002, 0.009, hash(row + seed))), row + seed * 9.0));
      c.shade *= mix((0.5 + n) * (1.0 - 0.5 * step(0.38, abs(fract(p.y / 0.0036) - 0.5))), 0.88, smoothstep(0.0008, 0.003, px));
    } else {                                          // wiring: long parallel tracks
      float across = s.x > s.y ? p.y : p.x;
      c.shade *= mix(0.55 + 0.9 * step(0.5, fract(across / 0.0048)), 1.0, smoothstep(0.001, 0.0035, px));
      c.turn = s.x > s.y ? 1.0 : 0.0;
    }
    float lane = (1.0 - smoothstep(0.0016, 0.0016 + max(px, 0.0006), gap)) * (1.0 - far);
    c.shade *= 1.0 - 0.75 * lane;
    c.spacing *= 1.0 - step(0.5, lane);
    return c;
  }

  // The room, seen in the polished surface: dark, with one long softbox.
  float studio(vec3 r) {
    vec2 q = r.xz / max(r.y, 0.08) - vec2(light.x, light.z - 0.5) / light.y;
    float box = smoothstep(1.7, 0.0, abs(q.x * 0.9 + q.y * 0.35)) * smoothstep(3.4, 0.0, abs(q.y));
    return 0.26 + 0.3 * pow(1.0 - r.y, 2.0) + 0.95 * box * box;
  }

  void main() {
    vec2 o = vec2(vUv.x * size.x - anchor.x, anchor.y - (1.0 - vUv.y) * size.y);
    float sp = sin(pitch), cp = cos(pitch);
    vec3 back = vec3(0.0, sp, cp), up = vec3(0.0, cp, -sp), eye = back * dist;
    vec3 ray = normalize(-back * scale * dist + vec3(1.0, 0.0, 0.0) * o.x + up * o.y);
    if (ray.y > -0.001) { gl_FragColor = vec4(0.0); return; }
    vec3 P = eye - ray * eye.y / ray.y;
    float r = length(P.xz), aa = fwidth(r);
    float cs = cos(spin), sn = sin(spin);
    vec2 w = mat2(cs, sn, -sn, cs) * vec2(P.x, -P.z);
    vec2 fw = vec2(length(vec2(dFdx(w.x), dFdy(w.x))), length(vec2(dFdx(w.y), dFdy(w.y))));

    // The rim has a notch, which tells the machines which way round it lies.
    float notch = length(w - vec2(0.0, -1.004)) - 0.022;
    float body = min(1.0 - r, notch);
    float cover = smoothstep(-aa, aa, body) ;
    vec3 col = vec3(0.0);

    if (cover > 0.0) {
      vec3 V = -ray, L = normalize(light - P);
      vec2 d = w / DIE + 0.5, id = floor(d), q = fract(d) - 0.5;
      float printed = step(r, 0.972);
      float px = max(fw.x, fw.y) / DIE.y;
      Chip c;
      c.spacing = 0.0; c.turn = 0.0; c.shade = 0.42; c.line = 0.0; c.tint = vec3(0.88, 0.93, 1.0);
      if (printed > 0.5) c = chip(q * vec2(1.5, 1.0), px, abs(id.x) + abs(id.y) < 0.5);

      // Each chip sits a hair off level, so neighbours catch the light differently.
      vec2 tilt = (vec2(hash2(id + 7.0), hash2(id + 19.0)) - 0.5) * 0.016 * printed;
      vec3 n = normalize(vec3(tilt.x, 1.0, tilt.y)), R = reflect(ray, n);
      float fres = 0.42 + 0.5 * pow(1.0 - max(V.y, 0.0), 4.0);
      // The glass layer on top adds a slow wash of colour, like oil on water.
      float film = 2.6 * R.y + 0.8 * w.x - 0.5 * w.y + c.spacing * 0.0003 + 0.25 * light.x;
      vec3 wash = 0.5 + 0.5 * cos(6.2832 * (film * vec3(0.92, 1.0, 1.14) + vec3(0.0, 0.33, 0.62)));
      vec3 silicon = mix(c.tint, wash * vec3(0.95, 0.9, 1.25) * 1.25, c.spacing > 0.0 ? 0.62 : 0.0);
      col = silicon * c.shade * studio(R) * fres * 2.0;

      // The standing name, mirrored.
      if (P.z > STAND && lift < 1.0) {
        vec3 X = P + R * ((P.z - STAND) / max(-R.z, 0.02));
        float focal = scale * dist;
        vec2 at = vec2(X.x, dot(X, up)) * focal / (dist - dot(X, back));
        at.y += STAND * sp * focal / (dist - STAND * cp);
        at.y -= lift * standingBox.w * 1.5;
        vec2 uv = (at - standingBox.xy) / standingBox.zw;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
          float t = textureLod(standing, uv, uv.y * 4.0).a * pow(1.0 - uv.y, 1.4) * (1.0 - lift);
          col = mix(col, vec3(0.97, 0.98, 1.0) * (0.75 + 0.6 * c.shade), t * 0.75);
        }
      }

      vec2 h = mat2(cs, sn, -sn, cs) * vec2(L.x + V.x, -(L.z + V.z));
      if (c.spacing > 0.0) {
        vec3 rainbow = diffract(h.x, c.spacing) * (1.0 - c.turn) + diffract(h.y, c.spacing) * c.turn;
        col += rainbow * (0.12 + 1.75 * c.shade);
      }
      // Darker behind the letters while they stand there, so they stay easy to read.
      col *= 1.0 - 0.5 * (1.0 - lift) * smoothstep(STAND + 0.02, STAND - 0.12, P.z);
      if (c.line < 0.0) {
        vec2 uv = vec2(q.x * 1.5 / ${LABEL.toFixed(2)} + 0.5, q.y / 0.3 + 0.5);
        float t = texture2D(label, uv).a * etch;
        vec3 metal = vec3(1.9, 1.95, 2.05) + 1.1 * (diffract(h.x + uv.x * 0.3 + 0.2, 1700.0) - 0.4);
        col = mix(col, metal, t);
      }
      // Polished edge.
      float edge = smoothstep(0.982, 0.986, r);
      col = mix(col, (vec3(0.3, 0.32, 0.37) + 0.35 * studio(R)) * (0.55 + 1.1 * pow(0.5 + 0.5 * cos(atan(P.x, P.z) * 2.0 - light.x * 1.5), 3.0)), edge * (1.0 - 0.4 * smoothstep(0.994, 1.0, r)));
    }

    // Its thickness, then the shadow it leaves on the table.
    vec3 Q = eye - ray * (eye.y + THICK) / ray.y;
    float side = smoothstep(-aa, aa, 1.0 - length(Q.xz)) * (1.0 - cover);
    col = mix(vec3(0.12, 0.13, 0.16) + 0.4 * pow(max(0.0, cos(atan(Q.x, Q.z) * 3.0 + light.x)), 6.0), col, cover);
    float solid = max(cover, side);
    vec2 S = Q.xz + vec2(light.x * 0.04, -0.03);
    float away = max(0.0, length(S) - 0.97);
    float shadow = 0.42 * exp(-away * 20.0) + 0.17 * exp(-away * 5.0);
    vec3 done = 1.0 - exp(-col * tint * 1.5);
    if (cover > 0.0) { vec2 cell = abs(w / DIE); done = mix(done, vec3(${new THREE.Color(PACKAGE).convertLinearToSRGB().toArray().map(v => v.toFixed(4))}), lone * step(0.5, max(cell.x, cell.y))); }
    done = mix(done, pow(done, vec3(2.2)), linear);
    // A trace of the colour it throws back across the table.
    float turn = atan(Q.x, -Q.z) + light.x * 0.6;
    vec3 thrown = spectrum(420.0 + fract(turn * 0.42 + 0.5) * 260.0);
    float glint = 0.13 * exp(-away * 2.6) * (0.5 + 0.5 * sin(turn * 5.0 + 1.0)) * smoothstep(0.35, -0.5, Q.z);
    vec4 table = vec4(vec3(0.07, 0.085, 0.13) * shadow, shadow);
    table += (1.0 - table.a) * vec4((0.3 + 0.8 * thrown) * glint, glint);
    gl_FragColor = vec4(done * solid, solid) + (1.0 - solid) * table;
  }`;

const font = (weight, size) => `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;

// The name etched on the middle chip.
function labelTexture() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 });
  const context = canvas.getContext('2d');
  context.font = font(600, 318); context.letterSpacing = '-14px';
  context.textAlign = 'center'; context.textBaseline = 'middle';
  context.fillText('Pranav Arora', 1017, 530);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export function createWafer() {
  const label = labelTexture();
  const material = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    uniforms: {
      size: { value: new THREE.Vector2() }, anchor: { value: new THREE.Vector2() },
      pitch: { value: Math.PI / 2 }, dist: { value: 0.5 }, scale: { value: 1 }, spin: { value: 0 },
      lift: { value: 1 }, etch: { value: 1 }, linear: { value: 0 }, lone: { value: 1 }, tint: { value: new THREE.Vector3(...sceneTint()) },
      light: { value: new THREE.Vector3(...LIGHT) },
      label: { value: label }, standing: { value: label }, standingBox: { value: new THREE.Vector4(0, 0, 1, 1) },
    },
  });
  material.addEventListener('dispose', () => label.dispose());
  return material;
}

export const LIGHT = [-0.35, 1.5, -0.75];
export const END_DISTANCE = 0.16;
// Pixels per unit once the middle chip fills the window. The hero ends here, looking
// straight down, and the story starts here.
export const endScale = (w, h) => Math.min(Math.max(w / DIE[0], h / DIE[1]), w / (LABEL * DIE[1] * 1.25));
export const chipHeight = (w, h) => endScale(w, h) * DIE[1];

// The middle chip alone, exactly as the hero's last frame shows it.
export function renderChip(gl, target, w, h) {
  const material = createWafer(), u = material.uniforms, scale = endScale(w, h);
  u.size.value.set(DIE[0] * scale, DIE[1] * scale);
  u.anchor.value.set(DIE[0] * scale / 2, DIE[1] * scale / 2);
  u.scale.value = scale; u.dist.value = END_DISTANCE; u.linear.value = 1;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), stage = new THREE.Scene().add(quad);
  quad.frustumCulled = false;
  gl.setRenderTarget(target);
  gl.render(stage, new THREE.Camera());
  gl.setRenderTarget(null);
  quad.geometry.dispose(); material.dispose();
}
