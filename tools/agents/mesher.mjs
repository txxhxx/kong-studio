// SDF → 메시 변환 도구: surface nets + 표면 투영 + SDF 기반 AO
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export const ellipsoid = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const X = x - cx, Y = y - cy, Z = z - cz;
  const k0 = Math.hypot(X / rx, Y / ry, Z / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  return k0 * (k0 - 1) / Math.hypot(X / rx ** 2, Y / ry ** 2, Z / rz ** 2);
};
// 모서리 반경 r(정면 모양)과 e(앞뒤 모서리 둥글림)를 따로 갖는 둥근 상자
export const roundBox = (cx, cy, cz, hx, hy, hz, r, e) => (x, y, z) => {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r;
  const d2 = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r + e;
  const dz = Math.abs(z - cz) - hz + e;
  return Math.hypot(Math.max(d2, 0), Math.max(dz, 0)) + Math.min(Math.max(d2, dz), 0) - e;
};

export function gradient(f, x, y, z, e = 0.004) {
  return [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((v) => v / (2 * e));
}

export function meshSDF(f, [x0, y0, z0], [x1, y1, z1], cell, eps = 0.004) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
  const id = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [], nor = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    const c = (a) => val[id(i + (a & 1), j + ((a >> 1) & 1), k + ((a >> 2) & 1))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue;
      const va = c(a), vb = c(a | bit);
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      sx += (a & 1) + (bit === 1 ? t : 0); sy += ((a >> 1) & 1) + (bit === 2 ? t : 0); sz += ((a >> 2) & 1) + (bit === 4 ? t : 0); n++;
    }
    if (!n) continue;
    let x = x0 + (i + sx / n) * cell, y = y0 + (j + sy / n) * cell, z = z0 + (k + sz / n) * cell, g;
    for (let s = 0; s < 4; s++) { // 실제 표면으로 투영
      g = gradient(f, x, y, z, eps);
      const l2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1, d = clamp(f(x, y, z) / l2, -cell / 2, cell / 2) * 0.9;
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    }
    g = gradient(f, x, y, z, eps);
    const l = Math.hypot(...g) || 1;
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(x, y, z); nor.push(g[0] / l, g[1] / l, g[2] / l);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = val[id(i, j, k)] < 0;
    if (v !== (val[id(i + 1, j, k)] < 0)) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !v);
    if (v !== (val[id(i, j + 1, k)] < 0)) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !v);
    if (v !== (val[id(i, j, k + 1)] < 0)) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !v);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

// 정면(+z)에서 본 표면 높이
export function zAt(f, x, y, top = 2) {
  let z = top;
  while (z > -1 && f(x, y, z) > 0) z -= 0.02;
  let a = z, b = z + 0.02;
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; f(x, y, m) > 0 ? (b = m) : (a = m); }
  return a;
}

export function ambient(f, p, n, reach = 0.35) {
  let occ = 0;
  for (let i = 1; i <= 5; i++) { const h = reach * i / 5; occ += Math.max(0, h - f(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h)) / h / 5; }
  return clamp(1 - occ);
}

// 정점 색: colorFn(p, n) → THREE.Color, 여기에 AO를 곱한다
export function paint(geo, colorFn, sdf, strength = 0.6, reach) {
  const P = geo.attributes.position, N = geo.attributes.normal, out = new Float32Array(P.count * 3);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
    const c = colorFn(p, n), ao = sdf ? mix(1, ambient(sdf, p, n, reach), strength) : 1;
    // 가려진 곳은 회색이 아니라 짙은 제 색으로 가라앉게 한다
    out[i * 3] = c.r * ao ** 0.8; out[i * 3 + 1] = c.g * ao ** 1.15; out[i * 3 + 2] = c.b * ao ** 1.05;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return geo;
}
