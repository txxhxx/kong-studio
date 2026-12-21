// 캐릭터 공용 부품: 재질, 얼굴, 안경, 애니메이션, 외곽선 부풀리기
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, mix, gradient, zAt } from './mesher.mjs';

export const col = (h) => new THREE.Color(h);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const mat = (name, o) => new THREE.MeshPhysicalMaterial({ name, roughness: 0.5, metalness: 0, ...o });
export const mesh = (name, geo, m, pos) => { const o = new THREE.Mesh(geo, m); o.name = name; if (pos) o.position.copy(pos); return o; };
export const group = (name, ...kids) => { const g = new THREE.Group(); g.name = name; if (kids.length) g.add(...kids); return g; };

// 표면에 붙는 납작한 타원체 (눈, 볼). 원점이 자기 중심이라 깜빡임 스케일이 자연스럽다
export function sticker(name, f, x, y, [rx, ry, rz], m, lift = 0) {
  const z = zAt(f, x, y), n = V(...gradient(f, x, y, z)).normalize();
  const o = mesh(name, new THREE.SphereGeometry(1, 40, 28).scale(rx, ry, rz), m, V(x, y, z).addScaledVector(n, lift));
  o.quaternion.setFromUnitVectors(V(0, 0, 1), n);
  return o;
}

// ── 애니메이션 ─────────────────────────────────────────────
export const times = (dur, n) => Array.from({ length: n + 1 }, (_, i) => dur * i / n);
export const track = (node, prop, dur, fn, n = 32) => {
  const t = times(dur, n), v = t.flatMap((s) => fn(s / dur * Math.PI * 2));
  return prop === 'quaternion' ? new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, t, v) : new THREE.VectorKeyframeTrack(`${node}.${prop}`, t, v);
};
export const rot = (o, x, y, z) => o.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))).toArray();
export const blink = (names, dur, at) => names.map((n) => new THREE.VectorKeyframeTrack(`${n}.scale`,
  [0, at - 0.09, at, at + 0.12, dur], [1, 1, 1, 1, 1, 1, 1.08, 0.08, 1, 1, 1, 1, 1, 1, 1]));
export const breathe = (dur, a = 0.018) => track('Body', 'scale', dur, (w) => [1 - a * Math.sin(w) * 0.6, 1 + a * Math.sin(w), 1 - a * Math.sin(w) * 0.6]);

// ── 안경: 얼굴 곡면을 따라 휘는 렌즈 + 테 ──────────────────
export function glasses(outline, bend, frameR, lensM, frameM, bridge) {
  const parts = [], lenses = [];
  for (const s of [-1, 1]) {
    const pts = outline.map(([x, y]) => [x * s, y]);
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, bend(x, y))), true, 'centripetal');
    parts.push(new THREE.TubeGeometry(curve, 160, frameR, 12, true));
    const N = pts.length, R = 10, pos = [cx, cy, bend(cx, cy) + 0.02], idx = [];
    for (let r = 1; r <= R; r++) for (const [x, y] of pts) { const X = mix(cx, x, r / R), Y = mix(cy, y, r / R); pos.push(X, Y, bend(X, Y) + 0.02 * (1 - (r / R) ** 2)); }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, tri = (a, b, c) => (s > 0 ? idx.push(a, b, c) : idx.push(a, c, b));
      tri(0, 1 + i, 1 + j);
      for (let r = 0; r < R - 1; r++) { const a = 1 + r * N; tri(a + i, a + N + i, a + N + j); tri(a + i, a + N + j, a + j); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); lenses.push(g);
  }
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bridge.map(([x, y]) => V(x, y, bend(x, y) + 0.01))), 32, frameR * 0.9, 10));
  return group('Glasses', mesh('Frame', mergeGeometries(parts), frameM), mesh('Lenses', mergeGeometries(lenses), lensM));
}
export const lensMat = (n) => mat(n, { color: '#05050a', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide });

export function outlineOf(d, scale, ox, oy) {
  const n = d.replace(/[Mcz]/g, ' ').match(/-?(?:\d+\.\d+|\.\d+|\d+)/g).map(Number);
  let [x, y] = n; const out = [];
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [a, b, c, e, g, h] = n.slice(i, i + 6);
    for (let k = 0; k < 20; k++) { const t = k / 20, u = 1 - t; out.push([x + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * g, y + 3 * u * u * t * b + 3 * u * t * t * e + t ** 3 * h]); }
    x += g; y += h;
  }
  return out.map(([X, Y]) => [(X - ox) * scale, -(Y - oy) * scale]);
}
export const polySDF = (poly) => (x, y) => {
  let d = Infinity, s = 1;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)); d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) s = -s;
  }
  return s * Math.sqrt(d);
};
// 외곽선을 풍선처럼 부풀린다: 포아송 방정식 ∇²h = -1 을 풀면 주름 없는 볼록면이 나온다
export function inflate(sd, half, thick) {
  const N = 260, h = 2 * half / (N - 1), D = new Float64Array(N * N), H = new Float64Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) D[i + j * N] = sd(-half + i * h, -half + j * h);
  const nb = [1, -1, N, -N];
  for (let it = 0; it < 1500; it++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const c = i + j * N; if (D[c] >= 0) continue;
    let s = 0, w = 0;
    for (const o of nb) { // 경계는 격자점이 아니라 실제 거리에서 0이 되도록 보간
      if (D[c + o] < 0) { s += H[c + o]; w += 1; } else w += 1 / clamp(D[c] / (D[c] - D[c + o]), 0.1, 1);
    }
    H[c] += 1.85 * ((s + h * h) / w - H[c]);
  }
  let max = 0; for (const v of H) max = Math.max(max, v);
  for (let c = 0; c < N * N; c++) H[c] = D[c] < 0 ? H[c] / max : -D[c] * 1.6;
  const at = (x, y) => {
    const u = clamp((x + half) / h, 0, N - 1.001), v = clamp((y + half) / h, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, c = i + j * N;
    return mix(mix(H[c], H[c + 1], a), mix(H[c + N], H[c + N + 1], a), b);
  };
  const soft = (x, y) => { const e = h * 1.2; return (at(x, y) * 2 + at(x + e, y) + at(x - e, y) + at(x, y + e) + at(x, y - e)) / 6; };
  return (x, y, z) => ((z / thick) ** 2 - soft(x, y)) * 0.3;
}

// ── 공통 얼굴 ──────────────────────────────────────────────
// 표면을 따라 휘는 미소선
export function smile(name, f, x, y, m, { w = 0.13, h = 0.065, r = 0.02 } = {}) {
  const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1, X = x + t * w, Y = y + h * (t * t - 0.5); return V(X, Y, zAt(f, X, Y) + r * 0.35); });
  const c = pts[6].clone(), local = pts.map((p) => p.sub(c));
  const g = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(local), 40, r, 12), ...[local[0], local[12]].map((p) => new THREE.SphereGeometry(r, 16, 12).translate(p.x, p.y, p.z))];
  return mesh(name, mergeGeometries(g), m, c);
}
export function face(f, m, { x = 0, y = 0, gap = 0.31, eye = [0.088, 0.118, 0.045], mouth = -0.14, cheek, w } = {}) {
  const out = [sticker('EyeL', f, x - gap, y, eye, m, 0.008), sticker('EyeR', f, x + gap, y, eye, m, 0.008), smile('Smile', f, x, y + mouth, m, { w })];
  if (cheek) for (const s of [-1, 1]) out.push(sticker(s < 0 ? 'CheekL' : 'CheekR', f, x + s * (gap + 0.1), y - 0.2, [0.1, 0.058, 0.02], cheek));
  return out;
}
