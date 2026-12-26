import * as THREE from 'three';

export function roundedRect(w, h, r) {
  const x = w / 2, y = h / 2, shape = new THREE.Shape();
  shape.moveTo(-x + r, -y); shape.lineTo(x - r, -y); shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x, y - r); shape.absarc(x - r, y - r, r, 0, Math.PI / 2);
  shape.lineTo(-x + r, y); shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + r); shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}

// A slab lying flat, its underside at y = 0.
export function slab(w, d, h, r, bevel) {
  const geometry = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, d - bevel * 2, r - bevel), {
    depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 20,
  });
  return geometry.rotateX(-Math.PI / 2).translate(0, bevel, 0);
}
