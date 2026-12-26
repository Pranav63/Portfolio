import * as THREE from 'three';

const sheet = (width, height) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  return [canvas, canvas.getContext('2d')];
};
const picture = canvas => Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });

// One 8 by 8.1 unit patch of circuit board with a socket in its middle, printed
// twice across and twice down. Wires fan out from the socket to the memory slots.
export function boardTexture() {
  const S = 2048, U = S / 8, [canvas, c] = sheet(S, S);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const at = v => S / 2 + v * U;
  c.fillStyle = '#0c1a18'; c.fillRect(0, 0, S, S);
  c.lineJoin = 'round'; c.lineWidth = 3.2;
  for (const side of [-1, 1]) for (let i = 0; i < 64; i++) {
    const y = -1.25 + i * 0.04, far = y * 2.3, x0 = 1.45, x1 = 1.55 + Math.abs(y) * 0.32, bend = Math.abs(far - y);
    c.strokeStyle = i % 9 === 0 ? '#2f5a50' : '#1f3f39';
    c.beginPath(); c.moveTo(at(side * x0), at(y)); c.lineTo(at(side * x1), at(y)); c.lineTo(at(side * (x1 + bend * 0.5)), at(far));
    // Shorter wires snake, so that every signal arrives together.
    let x = x1 + bend * 0.5 + 0.1;
    for (let k = 0; k < 5 - Math.floor(Math.abs(y) * 3); k++) { c.lineTo(at(side * x), at(far)); c.lineTo(at(side * x), at(far + 0.028)); x += 0.05; c.lineTo(at(side * x), at(far + 0.028)); c.lineTo(at(side * x), at(far)); x += 0.05; }
    c.lineTo(at(side * 4), at(far)); c.stroke();
  }
  for (const side of [-1, 1]) for (let i = 0; i < 46; i++) {
    const x = -1.35 + i * 0.06;
    c.strokeStyle = i % 7 === 0 ? '#2f5a50' : '#1f3f39';
    c.beginPath(); c.moveTo(at(x), at(side * 1.4)); c.lineTo(at(x), at(side * (1.9 + (i % 5) * 0.06))); c.lineTo(at(x + (x > 0 ? 0.3 : -0.3)), at(side * (2.3 + (i % 5) * 0.06))); c.lineTo(at(x + (x > 0 ? 0.3 : -0.3)), at(side * 4)); c.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const x = random() * S, y = random() * S;
    c.fillStyle = '#a98b55'; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill();
    c.fillStyle = '#0a1312'; c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill();
  }
  for (let i = 0; i < 150; i++) { // small parts, each on two solder pads
    const x = at(-1.5 + random() * 3), y = at((random() > 0.5 ? 1 : -1) * (1.75 + random() * 1.4)), flat = random() > 0.5;
    c.fillStyle = '#b9bcc0'; c.fillRect(x, y, flat ? 26 : 13, flat ? 13 : 26);
    c.fillStyle = random() > 0.5 ? '#5b4630' : '#15171a'; c.fillRect(x + (flat ? 6 : 0), y + (flat ? 0 : 6), flat ? 14 : 13, flat ? 13 : 14);
  }
  c.strokeStyle = c.fillStyle = 'rgb(222 230 226 / .72)'; c.lineWidth = 4;
  c.strokeRect(at(-1.78), at(-1.62), U * 3.56, U * 3.24);
  c.font = '500 34px ui-monospace, monospace';
  c.fillText('CPU 1', at(-1.76), at(-1.7)); 
  const texture = picture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // Slides the print so a socket lands under each processor.
  texture.repeat.set(2, 2); texture.offset.set(0, 0.24);
  return texture;
}

export function wallpaperTexture() {
  const [canvas, c] = sheet(512, 1100);
  const glow = (x, y, r, colour) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, colour); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, 512, 1100); };
  c.fillStyle = '#062b2a'; c.fillRect(0, 0, 512, 1100);
  glow(420, 180, 620, 'rgb(20 150 120 / .9)'); glow(40, 620, 560, 'rgb(12 86 110 / .85)'); glow(380, 1080, 560, 'rgb(8 60 90 / .9)');
  return picture(canvas);
}

// The phone's screen, drawn for this page: an idea of a chief of staff app, not the
// product. Each layer arrives on its own. `y` is the layer's middle, in phone units.
export function phoneLayers({ screenW, screenH }) {
  const PX = 1500, face = getComputedStyle(document.body).fontFamily, pad = 0.045, inner = screenW - pad * 2;
  const layer = (id, from, top, h, draw, w = inner) => {
    const [canvas, c] = sheet(Math.round(w * PX), Math.round(h * PX));
    c.scale(PX / 1000, PX / 1000); c.textBaseline = 'alphabetic';
    const text = (value, x, y, size, { weight = 500, colour = '#fff', align = 'left' } = {}) => { c.font = `${weight} ${size}px ${face}`; c.letterSpacing = `${-size * 0.022}px`; c.textAlign = align; c.fillStyle = colour; c.fillText(value, x, y); };
    const card = (x, y, width, height, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, width, height, r); c.fill(); };
    draw({ c, text, card, W: w * 1000, H: h * 1000 });
    return { id, from, w, h, y: screenH / 2 - top - h / 2, texture: picture(canvas) };
  };
  const soft = 'rgb(255 255 255 / .74)';
  return [
    layer('bar', 0.8, 0.018, 0.06, ({ text, card, W }) => { card(W / 2 - 92, 8, 184, 46, 23, '#000'); text('9:41', 62, 41, 27, { weight: 600 }); card(W - 104, 20, 46, 22, 7, 'rgb(255 255 255 / .9)'); }, screenW),
    layer('title', 0.82, 0.13, 0.17, ({ text }) => { text('Good morning', 8, 52, 30, { colour: soft }); text('Three things', 6, 106, 58, { weight: 600 }); text('need you today', 6, 162, 58, { weight: 600 }); }),
    layer('first', 0.85, 0.345, 0.35, ({ text, card, W }) => {
      card(0, 0, W, 350, 40, 'rgb(255 255 255 / .96)');
      text('Decision', 34, 56, 25, { colour: '#0b7a5c', weight: 600 });
      text('Approve the reply to', 34, 108, 38, { weight: 600, colour: '#14171a' }); text('the finance team', 34, 152, 38, { weight: 600, colour: '#14171a' });
      text('Draft is ready. Two sources attached.', 34, 200, 25.5, { colour: '#5a6068' });
      card(34, 242, 262, 74, 37, '#0f1c1a'); text('Approve', 165, 290, 28, { colour: '#fff', weight: 600, align: 'center' });
      card(310, 242, 170, 74, 37, '#e6eae9'); text('Edit', 395, 290, 28, { colour: '#14171a', weight: 600, align: 'center' });
    }),
    layer('second', 0.88, 0.722, 0.2, ({ text, card, W }) => {
      card(0, 0, W, 200, 40, 'rgb(255 255 255 / .16)');
      text('Before your 10:30', 34, 56, 25, { colour: soft, weight: 600 }); text('One-page briefing', 34, 106, 36, { weight: 600 }); text('What changed since last week', 34, 150, 25.5, { colour: soft });
    }),
    layer('third', 0.905, 0.949, 0.2, ({ text, card, W }) => {
      card(0, 0, W, 200, 40, 'rgb(255 255 255 / .16)');
      text('Waiting on others', 34, 56, 25, { colour: soft, weight: 600 }); text('Two replies are late', 34, 106, 36, { weight: 600 }); text('Reminders drafted', 34, 150, 25.5, { colour: soft });
    }),
    layer('ask', 0.93, 1.3, 0.1, ({ c, text, card, W }) => {
      card(0, 0, W, 92, 46, 'rgb(0 0 0 / .34)'); text('Ask anything', 40, 57, 30, { colour: 'rgb(255 255 255 / .86)' });
      c.fillStyle = '#fff'; [18, 34, 50, 30, 16].forEach((h, i) => { c.beginPath(); c.roundRect(W - 108 + i * 14, 46 - h / 2, 6, h, 3); c.fill(); });
    }),
  ];
}
