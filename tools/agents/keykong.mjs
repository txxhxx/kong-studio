// KeyKong 마스코트 10종. 3D agents와 한 시리즈로 보이도록 같은 규칙을 쓴다:
// 폭 약 2.2, 한 덩어리의 통통한 실루엣, 새틴 재질, 작은 타원 눈, 부드러운 AO, 숨쉬기 + 깜빡임
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise, fbm } from './noise.mjs';
import { clamp, mix, smoothstep, smin, ellipsoid, roundBox, gradient, meshSDF, zAt, paint } from './mesher.mjs';
import { col, V, mat, mesh, group, sticker, track, rot, blink, breathe, glasses, lensMat, polySDF, inflate, smile, face } from './kit.mjs';

const EYES = ['EyeL', 'EyeR'];
// Ming과 Brick만 bake.mjs로 표면 질감을 굽는다
const detail = (o, d) => { o.userData.detail = d; return o; };
const tint = (c, k) => c.multiplyScalar(k);
const satin = (name, o) => mat(name, { vertexColors: true, roughness: 0.5, sheen: 0.3, sheenRoughness: 0.5, ...o });
const bead = (name, color = '#2b1a20') => mat(name, { color, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1 });
const union = (...fs) => (x, y, z) => { let d = Infinity; for (const f of fs) d = Math.min(d, f(x, y, z)); return d; };
const fade = (a, b, y0, y1) => (p) => a.clone().lerp(b, smoothstep(y0, y1, p.y));
const solid = (h) => { const c = col(h); return () => c; };
const ball = (rx, ry, rz, a = 48, b = 32) => new THREE.SphereGeometry(1, a, b).scale(rx, ry, rz);
// 둥근 모서리의 원기둥 (y축)
const puck = (cx, cy, cz, r, hy, e) => (x, y, z) => {
  const a = Math.hypot(x - cx, z - cz) - r + e, b = Math.abs(y - cy) - hy + e;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - e;
};
const capsule = (a, b, ra, rb) => (x, y, z) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t) - mix(ra, rb, t);
};

// ── Dot: 데이지 ────────────────────────────────────────────
function dot() {
  const cy = 0.3, n = 7, R = 0.66, rt = 0.335, rr = 0.4, rz = 0.27;
  const core = ellipsoid(0, cy, 0.14, 0.5, 0.5, 0.36);
  const petals = Array.from({ length: n }, (_, i) => Math.PI / 2 + i * Math.PI * 2 / n);
  const petalF = petals.map((a) => { const c = Math.cos(a), s = Math.sin(a), e = ellipsoid(R, 0, 0, rr, rt, rz); return (x, y, z) => e(x * c + (y - cy) * s, -x * s + (y - cy) * c, z); });
  const stemF = capsule(V(0, -0.2, -0.02), V(0, -1.2, 0), 0.125, 0.15), all = union(core, stemF, ...petalF);
  const white = satin('Dot Petal', { sheenColor: col('#fff4ea') }), yellow = satin('Dot Core', { sheenColor: col('#fff0a0') }), green = satin('Dot Stem', { sheenColor: col('#d0ffc0') });
  const pg = mergeGeometries(petals.map((a) => paint(ball(rr, rt, rz).translate(R, 0, 0).rotateZ(a).translate(0, cy, 0), solid('#f8f3ee'), all, 0.55, 0.22).translate(0, -cy, 0)));
  const flower = mesh('Petals', pg, white, V(0, cy, 0));
  const stem = mesh('Stem', paint(meshSDF(stemF, [-0.3, -1.5, -0.3], [0.3, 0.1, 0.3], 0.03), solid('#6cbf62'), all, 0.5, 0.25), green);
  const leaf = mesh('Leaf', paint(ball(0.3, 0.15, 0.085).translate(0.29, 0, 0), solid('#7fcd72'), null), green, V(0.09, -1.0, 0.03)); leaf.rotation.z = 0.5;
  const body = group('Body', flower, mesh('Core', paint(ball(0.5, 0.5, 0.36, 72, 48).translate(0, cy, 0.14), fade(col('#f5b52c'), col('#ffd84a'), cy - 0.45, cy + 0.2), all, 0.3, 0.15), yellow), stem, leaf,
    ...face(core, bead('Dot Eye'), { y: cy + 0.03, gap: 0.2, eye: [0.066, 0.09, 0.04], mouth: -0.12, w: 0.1 }));
  return { root: group('Dot', body), dur: 4, clips: [breathe(4), track('Petals', 'quaternion', 4, (w) => rot(flower, 0, 0, 0.09 * Math.sin(w))), track('Leaf', 'quaternion', 4, (w) => rot(leaf, 0, 0, 0.12 * Math.sin(w - 0.8))), ...blink(EYES, 4, 2.2)] };
}

// ── Ming: 도자기 화병 ──────────────────────────────────────
function ming() {
  const belly = ellipsoid(0, -0.2, 0, 1, 0.86, 1), neck = puck(0, 0.68, 0, 0.5, 0.3, 0.05), foot = puck(0, -1.02, 0, 0.56, 0.1, 0.06), hole = puck(0, 1.05, 0, 0.4, 0.45, 0.1);
  const torus = (R, r, y0) => (x, y, z) => Math.hypot(Math.hypot(x, z) - R, y - y0) - r;
  const lip = torus(0.54, 0.105, 0.97);
  const f = (x, y, z) => Math.max(smin(smin(belly(x, y, z), neck(x, y, z), 0.28), foot(x, y, z), 0.12), -hole(x, y, z));
  const all = union(f, lip);
  const glaze = satin('Ming Glaze', { roughness: 0.12, sheen: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
  // 청화 붓그림. 값은 안료 농도 0..1, 가장자리에 안료가 고여 짙어진다
  const wash = (d, w, deep = 0.55) => d > 0 ? 0 : deep + (1 - deep) * smoothstep(-w, 0, d);
  const oval = (u, v, cu, cv, a, ru, rv) => { const x = (u - cu) * Math.cos(a) + (v - cv) * Math.sin(a), y = -(u - cu) * Math.sin(a) + (v - cv) * Math.cos(a), t = clamp(x / ru * 0.5 + 0.5), w = rv * Math.sin(Math.PI * t ** 0.75) + 1e-4; return Math.abs(x) > ru ? 0.05 : (Math.abs(y) - w) * 0.8; };
  const peony = (u, v, s) => {
    const r = Math.hypot(u, v) / s, a = Math.atan2(v, u); let k = 0;
    for (const [R, n, o, deep] of [[0.25, 8, 0, 0.42], [0.165, 6, 0.4, 0.5], [0.085, 5, 0.9, 0.7]]) { const e = R * (0.84 + 0.16 * Math.abs(Math.cos((a + o) * n / 2)) ** 0.5), d = r - e; if (d < 0) { k = wash(d, 0.022, deep); k += 0.3 * smoothstep(0.75, 1, Math.abs(Math.sin((a + o) * n / 2))) * smoothstep(-0.09, -0.01, d); k += 0.12 * noise(a * 16, r * 5, n); if (d > -0.011 && R < 0.25) k *= 0.25; } }
    return clamp(k);
  };
  const spray = (u, v) => { // 꽃 양옆으로 휘는 덩굴과 잎 (u는 바깥쪽이 +)
    let k = 0; const c = -0.02 + 0.34 * (u - 0.2) ** 2 * 2.2;
    if (u > 0.2 && u < 0.86) k = smoothstep(0.012, 0.006, Math.abs(v - c)) * 0.9;
    for (const [cu, cv, a, l] of [[0.36, 0.09, 0.95, 0.12], [0.42, -0.07, -0.5, 0.12], [0.58, 0.2, 1.25, 0.12], [0.63, 0.02, -0.25, 0.13], [0.82, 0.18, 0.15, 0.11]]) { const d = oval(u, v, cu, cv, a, l, 0.046); if (d < 0) { const x = (u - cu) * Math.cos(a) + (v - cv) * Math.sin(a), y = -(u - cu) * Math.sin(a) + (v - cv) * Math.cos(a); k = Math.max(k, wash(d, 0.02, 0.45), 0.95 * smoothstep(0.008, 0.003, Math.abs(y))); k += 0.1 * noise(x * 60, y * 20, cu * 9); } }
    return k;
  };
  const ink = (p) => {
    const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z), y = p.y + 0.004 * noise(a * 5, p.y * 4, 0); let k = 0;
    const at = (a0, y0) => { let d = a - a0; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return [d * r, y - y0]; };
    if (y < 0.36 && y > -0.98) {
      for (const a0 of [0, Math.PI]) { const [u, v] = at(a0, -0.62); if (Math.abs(u) < 1) k = Math.max(k, peony(u, v, 1), spray(Math.abs(u), v)); }
      for (const a0 of [-1.12, 1.12, Math.PI - 1.0, 1.0 - Math.PI]) { const [u, v] = at(a0, -0.02); k = Math.max(k, peony(u, v, 0.86)); const s = u * Math.sign(-a0); if (v > 0.12) k = Math.max(k, smoothstep(0.011, 0.005, Math.abs(u * Math.sign(a0) + 0.5 * (v - 0.12) - 0.02)) * 0.85 * smoothstep(0.42, 0.38, v)); for (const [cu, cv, b] of [[0.13, 0.27, 0.7], [-0.13, 0.3, 2.3], [0.2, -0.27, -0.8]]) { const d = oval(s, v, cu, cv, b, 0.1, 0.042); if (d < 0) k = Math.max(k, wash(d, 0.018, 0.45)); } }
    }
    for (const [y0, w] of [[0.41, 0.022], [0.465, 0.008], [0.815, 0.02], [-0.985, 0.03], [-1.055, 0.009]]) k = Math.max(k, smoothstep(w, w - 0.005, Math.abs(y - y0)) * 0.85);
    if (y > 0.47 && y < 0.8) { const n = 14, t = ((a / (2 * Math.PI) * n) % 1 + 1) % 1 - 0.5, u = t * 2 * Math.PI * r / n, d = oval(y, u, 0.635, 0, 0, 0.14, 0.088); k = Math.max(k, wash(d, 0.018, 0.4)); if (d < 0) k = Math.max(k, smoothstep(0.009, 0.004, Math.abs(u)) * 0.95); }
    return clamp(k * (0.88 + 0.32 * fbm(p.x * 7, p.y * 7, p.z * 7, 3)));
  };
  const cobalt = (c, k) => { if (k > 0.01) c.lerp(col('#2f62c9').lerp(col('#0d2478'), smoothstep(0.35, 1, k)), smoothstep(0, 0.5, k) * 0.96); };
  const vase = detail(mesh('Vase', paint(meshSDF(f, [-1.1, -1.2, -1.1], [1.1, 1.1, 1.1], 0.032), solid('#f4f5f3'), all, 0.5, 0.25), glaze), { size: 1536, colorSize: 1536, quality: 70, soft: [0.5, 1],
    height: (p) => 0.0035 * fbm(p.x * 3.5, p.y * 3.5, p.z * 3.5, 2),
    color: (c, p) => { tint(c, 1 + 0.035 * fbm(p.x * 3, p.y * 3, p.z * 3)); cobalt(c, ink(p));}, rough: (p) => 0.13 + 0.05 * noise(p.x * 5, p.y * 5, p.z * 5) });
  const ring = (name, R, r, y) => detail(mesh(name, paint(new THREE.TorusGeometry(R, r, 24, 96).rotateX(Math.PI / 2).translate(0, y, 0), solid('#f4f5f3'), null), glaze), { size: 1024, quality: 70, soft: [0.5, 1], height: (p) => 0.003 * fbm(p.x * 6, p.y * 6, p.z * 6, 2), color: (c, p) => cobalt(c, clamp(0.72 + 0.55 * fbm(p.x * 4, p.y * 9, p.z * 4) + 0.12 * noise(Math.atan2(p.x, p.z) * 6, p.y * 70, 0))), rough: () => 0.13 });
  const body = group('Body', vase, ring('Lip', 0.54, 0.105, 0.97), ...face(f, mat('Ming Eye', { color: '#12266f', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }), { y: 0.02, gap: 0.29 }));
  return { root: group('Ming', body), dur: 4.6, clips: [breathe(4.6, 0.012), track('Body', 'quaternion', 4.6, (w) => rot(body, 0, 0, 0.045 * Math.sin(w))), ...blink(EYES, 4.6, 1.9)] };
}

// ── Gem: 다이아몬드 ────────────────────────────────────────
function gem() {
  const planes = [[0, 1, 0, 0.74]];
  const ringOf = (n, off, ny, d) => { const h = Math.sqrt(1 - ny * ny); for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; planes.push([Math.sin(a) * h, ny, Math.cos(a) * h, d]); } };
  ringOf(8, 0, 0, 1.0); ringOf(8, 0, 0.64, 0.97); ringOf(8, Math.PI / 8, 0.8, 0.94); ringOf(8, Math.PI / 8, -0.6, 0.885); ringOf(8, 0, -0.74, 0.86);
  const f = (x, y, z) => { let m = -Infinity, s = 0; const d = planes.map((p) => x * p[0] + y * p[1] + z * p[2] - p[3]); for (const v of d) m = Math.max(m, v); for (const v of d) s += Math.exp((v - m) * 45); return m + Math.log(s) / 45; };
  const tints = ['#d8f0ff', '#b4dcff', '#cfd6ff', '#bfeefc', '#e8dcff', '#a3d0fb'].map(col);
  const facet = (p) => { let b = 0, m = -Infinity; planes.forEach((q, i) => { const v = p.x * q[0] + p.y * q[1] + p.z * q[2] - q[3]; if (v > m) { m = v; b = i; } }); return b < 2 ? tints[0] : tints[(b * 7 + (b >> 3)) % 6]; };
  const m = satin('Gem Crystal', { roughness: 0.16, sheen: 0, clearcoat: 1, clearcoatRoughness: 0.05, emissive: col('#5f9fe8'), emissiveIntensity: 0.22 });
  const body = group('Body', mesh('Crystal', paint(meshSDF(f, [-1.25, -1.35, -1.25], [1.25, 0.9, 1.25], 0.019), facet, null), m), ...face(f, bead('Gem Eye', '#1c2140'), { y: 0.13, gap: 0.27, eye: [0.08, 0.108, 0.04], mouth: -0.13, w: 0.11 }));
  return { root: group('Gem', body), dur: 5, clips: [track('Body', 'position', 5, (w) => [0, 0.045 * Math.sin(w), 0]), track('Body', 'quaternion', 5, (w) => rot(body, 0, 0.12 * Math.sin(w), 0)), ...blink(EYES, 5, 3.3)] };
}

// ── Boomi: 폭탄 ────────────────────────────────────────────
const burst = (n, R, r, off) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } const d = polySDF(p); return (x, y) => d(x, y) - off; };
function boomi() {
  const cy = -0.18, bodyF = ellipsoid(0, cy, 0, 0.96, 0.93, 0.96), capF = puck(0, 0.77, 0, 0.36, 0.14, 0.05), all = union(bodyF, capF);
  const iron = satin('Boomi Iron', { roughness: 0.46, sheenColor: col('#8f9ad0') });
  // 세 가닥을 꼰 도화선
  const c = new THREE.CatmullRomCurve3([V(0, 0.85, 0), V(0.02, 1.08, 0), V(0.16, 1.27, 0), V(0.38, 1.33, 0)]), N = 60, fr = c.computeFrenetFrames(N);
  const rope = [0, 1, 2].map((k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => { const a = k * Math.PI * 2 / 3 + i / N * 11; return c.getPointAt(i / N).addScaledVector(fr.normals[i], Math.cos(a) * 0.042).addScaledVector(fr.binormals[i], Math.sin(a) * 0.042); })), 90, 0.05, 10));
  const star = (R, r, off, t) => meshSDF(inflate(burst(6, R, r, off), 0.42, t), [-0.42, -0.42, -0.25], [0.42, 0.42, 0.25], 0.016, 0.01);
  const spark = group('Spark', mesh('SparkOuter', star(0.27, 0.13, 0.035, 0.1), mat('Spark Orange', { color: '#ff8a3c', roughness: 0.5, emissive: col('#ff5a14'), emissiveIntensity: 0.55 })),
    mesh('SparkInner', star(0.13, 0.065, 0.025, 0.15), mat('Spark Yellow', { color: '#ffe27a', roughness: 0.5, emissive: col('#ffc02e'), emissiveIntensity: 0.6 })));
  spark.position.set(0.47, 1.35, 0.02);
  const white = mat('Boomi Eye', { color: '#f6f4f0', roughness: 0.4, emissive: col('#ffffff'), emissiveIntensity: 0.25 });
  const body = group('Body', mesh('Bomb', paint(ball(0.96, 0.93, 0.96, 96, 64).translate(0, cy, 0), fade(col('#3a3e4c'), col('#596072'), -0.9, 0.7), all, 0.6, 0.25), iron),
    mesh('Cap', paint(meshSDF(capF, [-0.45, 0.55, -0.45], [0.45, 1, 0.45], 0.022), solid('#8d95a6'), all, 0.5, 0.15), iron), mesh('Fuse', mergeGeometries(rope), mat('Boomi Fuse', { color: '#e0bd8a', roughness: 0.8 })), spark, ...face(bodyF, white, { y: -0.12, gap: 0.31 }));
  return { root: group('Boomi', body), dur: 4, clips: [breathe(4, 0.022), track('Spark', 'scale', 4, (w) => { const s = 1 + 0.1 * Math.sin(w * 5) + 0.06 * Math.sin(w * 8); return [s, s, s]; }, 80), track('Spark', 'quaternion', 4, (w) => rot(spark, 0, 0, 0.3 * Math.sin(w * 2)), 64), ...blink(EYES, 4, 2.9)] };
}

// ── Slug: 총알 ─────────────────────────────────────────────
function slug() {
  const casing = puck(0, -0.28, 0, 0.77, 0.75, 0.07), rim = puck(0, -1.02, 0, 0.86, 0.12, 0.07);
  const shell = (x, y, z) => smin(casing(x, y, z), rim(x, y, z), 0.05);
  const tipF = (x, y, z) => { const e = ellipsoid(0, 0.38, 0, 0.7, 0.86, 0.7)(x, y, z); return Math.max(e, 0.3 - y); };
  const all = union(shell, tipF);
  const brass = mat('Slug Brass', { vertexColors: true, metalness: 1, roughness: 0.32 }), copper = mat('Slug Copper', { vertexColors: true, metalness: 1, roughness: 0.3 });
  const tip = mesh('Tip', paint(meshSDF(tipF, [-0.8, 0.2, -0.8], [0.8, 1.35, 0.8], 0.03), solid('#f0a184'), all, 0.5, 0.15), copper);
  const body = group('Body', mesh('Casing', paint(meshSDF(shell, [-1, -1.25, -1], [1, 0.6, 1], 0.03), solid('#f0cd78'), all, 0.5, 0.15), brass), tip, ...face(shell, bead('Slug Eye'), { y: -0.12, gap: 0.27 }));
  body.rotation.z = -0.14;
  return { root: group('Slug', body), dur: 4.2, clips: [breathe(4.2, 0.016), track('Body', 'quaternion', 4.2, (w) => rot(body, 0, 0, 0.06 * Math.sin(w))), track('Tip', 'position', 4.2, (w) => [0, 0.035 * Math.max(0, Math.sin(w)) ** 4, 0]), ...blink(EYES, 4.2, 1.3)] };
}

// ── Dew: 유리 물방울 ───────────────────────────────────────
function dew() {
  const drop = ellipsoid(0, -0.28, 0, 0.92, 0.86, 0.88), path = [[0, 0.1, 0.62], [0, 0.55, 0.36], [0.04, 0.86, 0.19], [0.15, 1.08, 0.105], [0.31, 1.13, 0.075]];
  const segs = path.slice(1).map((b, i) => { const a = path[i]; return capsule(V(a[0], a[1], 0), V(b[0], b[1], 0), a[2], b[2]); });
  const f = (x, y, z) => { let d = drop(x, y, z); for (const s of segs) d = smin(d, s(x, y, z), 0.2); return d; };
  const glass = satin('Dew Glass', { roughness: 0.16, sheen: 0, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.3, iridescenceIOR: 1.35 });
  // 유리의 투명함 대신 아래로 갈수록 맑아지는 색으로 물방울 느낌을 낸다
  const a = col('#4fb6d6'), b = col('#b4ecf2');
  const shade = (p, n) => a.clone().lerp(b, smoothstep(0.9, -0.9, p.y) * 0.75 + 0.25 * clamp(n.z));
  const pink = mat('Dew Flower', { color: '#f59ab0', roughness: 0.45 });
  const flower = group('Flower', mesh('FlowerPetals', mergeGeometries(Array.from({ length: 5 }, (_, i) => ball(0.105, 0.08, 0.05, 24, 16).translate(0.115, 0, 0).rotateZ(Math.PI / 2 + i * Math.PI * 0.4))), pink), mesh('FlowerCore', ball(0.062, 0.062, 0.055, 24, 16).translate(0, 0, 0.035), mat('Dew Pistil', { color: '#ffd766', roughness: 0.5 })));
  flower.position.set(-0.36, 0.55, 0.36); flower.quaternion.setFromUnitVectors(V(0, 0, 1), V(-0.45, 0.35, 0.82).normalize());
  const z = zAt(f, -0.36, 0.55), n = V(...gradient(f, -0.36, 0.55, z)).normalize(); flower.position.z = z; flower.position.addScaledVector(n, 0.03); flower.quaternion.setFromUnitVectors(V(0, 0, 1), n);
  const bubble = mat('Dew Bubble', { color: '#e6fbff', roughness: 0.12, clearcoat: 1 });
  const body = group('Body', mesh('Drop', paint(meshSDF(f, [-1.05, -1.25, -1], [1.05, 1.35, 1], 0.03), shade, null), glass), flower,
    ...[[0.5, -0.62, 0.06], [0.62, -0.42, 0.035], [-0.52, -0.7, 0.042]].map(([x, y, r], i) => sticker(`Bubble${i}`, f, x, y, [r, r, r * 0.6], bubble)), ...face(f, bead('Dew Eye', '#17283c'), { y: -0.2 }));
  return { root: group('Dew', body), dur: 4, clips: [breathe(4, 0.03), track('Flower', 'quaternion', 4, (w) => rot(flower, 0, 0, 0.25 * Math.sin(w))), ...blink(EYES, 4, 3.0)] };
}

// ── Bullion: 금괴 ──────────────────────────────────────────
function bullion() {
  const box = roundBox(0, 0, 0, 1.1, 0.7, 0.62, 0.2, 0.15);
  const f = (x, y, z) => { const s = 1 - 0.17 * clamp((y + 0.66) / 1.32, -0.1, 1.1); const b = 1 + 0.2 * Math.max(0, 1 - (x / 1.15) ** 2) * Math.max(0, 1 - (y / 0.72) ** 2); return box(x / s, y, z / s / b) * 0.75; };
  const gold = mat('Bullion Gold', { vertexColors: true, metalness: 0.85, roughness: 0.33 });
  const o = [], hw = 0.27, hh = 0.175, r = 0.085;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 8; k++) { const a = (a0 + k * 11.25) * Math.PI / 180; o.push([0.345 + sx * (hw - r) + r * Math.cos(a), sy * (hh - r) + r * Math.sin(a)]); }
  const gy = 0.13;
  const g = glasses(o, (x, y) => zAt(f, x, gy + y) + 0.045, 0.02, lensMat('Bullion Lens'), mat('Bullion Frame', { color: '#0d0e13', roughness: 0.25, metalness: 0.4, clearcoat: 1 }), [[-0.08, 0.04], [-0.04, 0.06], [0.04, 0.06], [0.08, 0.04]]);
  g.position.y = gy;
  const body = group('Body', mesh('Bar', paint(meshSDF(f, [-1.25, -0.8, -0.8], [1.25, 0.8, 0.85], 0.03), solid('#ffd678'), null), gold), g, smile('Smile', f, 0, -0.24, bead('Bullion Smile'), { w: 0.14 }));
  return { root: group('Bullion', body), dur: 5, clips: [breathe(5, 0.016), track('Glasses', 'position', 5, (w) => [0, gy + 0.03 * Math.max(0, Math.sin(w)) ** 6, 0])] };
}

// ── Brick: 조립 블록 ───────────────────────────────────────
function brick() {
  const h = 0.415, cy = -0.12, parts = [], P = { r: '#d3231c', b: '#0f5cc4', y: '#f9b90c', w: '#f1efe9' };
  const colors = { '-1,1,1': P.w, '1,1,1': P.b, '-1,-1,1': P.y, '1,-1,1': P.b, '-1,1,-1': P.r, '1,1,-1': P.w, '-1,-1,-1': P.b, '1,-1,-1': P.r };
  for (const [k, c] of Object.entries(colors)) { const [x, y, z] = k.split(',').map(Number); parts.push({ y, c, f: roundBox(x * h, cy + y * h, z * h, h, h, h, 0.075, 0.07), lo: [x * h - 0.5, cy + y * h - 0.5, z * h - 0.5], hi: [x * h + 0.5, cy + y * h + 0.5, z * h + 0.5] });
    if (y > 0) { const sy = cy + 2 * h + 0.08; parts.push({ y, c, f: puck(x * h, sy, z * h, 0.25, 0.15, 0.055), lo: [x * h - 0.33, sy - 0.2, z * h - 0.33], hi: [x * h + 0.33, sy + 0.2, z * h + 0.33] }); } }
  const plate = roundBox(0, cy, 2 * h, 0.55, 0.39, 0.06, 0.13, 0.045), all = union(plate, ...parts.map((p) => p.f)), m = satin('Brick ABS', { roughness: 0.2, sheen: 0, ior: 1.54 });
  // 사출 ABS: 매끈하지만 완전히 평평하지 않은 면
  const abs = (size) => ({ size, height: (p) => 0.0022 * fbm(p.x * 5, p.y * 5, p.z * 5, 2) + 0.0002 * noise(p.x * 60, p.y * 60, p.z * 60),
    color: (c, p) => tint(c, 1 + 0.05 * fbm(p.x * 2, p.y * 2, p.z * 2)), rough: (p) => 0.19 + 0.2 * smoothstep(0, 0.5, fbm(p.x * 3, p.y * 3, p.z * 3, 4, 12)) });
  const geo = (y) => mergeGeometries(parts.filter((p) => p.y === y).map((p) => paint(meshSDF(p.f, p.lo, p.hi, 0.03), solid(p.c), all, 0.55, 0.12)));
  const body = group('Body', detail(mesh('Top', geo(1), m), abs(1536)), detail(mesh('Bottom', geo(-1), m), abs(1024)),
    detail(mesh('Plate', paint(meshSDF(plate, [-0.7, cy - 0.5, 0.8], [0.7, cy + 0.5, 1.05], 0.025), solid('#fbf8f3'), null), m), abs(512)), ...face(plate, bead('Brick Eye'), { y: cy + 0.05, gap: 0.25, mouth: -0.13 }));
  return { root: group('Brick', body), dur: 4, clips: [breathe(4, 0.014), track('Top', 'position', 4, (w) => [0, 0.045 * Math.max(0, Math.sin(w)) ** 3, 0]), ...blink(EYES, 4, 2.5)] };
}

// ── Volt: 번개 ─────────────────────────────────────────────
function volt() {
  const pts = [[-0.42, 0.93], [0.42, 0.95], [0.24, 0.37], [0.76, 0.3], [-0.24, -0.98], [-0.33, -0.18], [-0.78, -0.1]], d = polySDF(pts), off = 0.18;
  // 오목한 모서리도 말랑하게: 거리장을 주변 평균으로 부드럽게 한다
  const sd = (x, y) => { let s = 0; for (let i = 0; i < 8; i++) s += d(x + Math.cos(i * Math.PI / 4) * 0.07, y + Math.sin(i * Math.PI / 4) * 0.07); return s / 8 - off; };
  const f = inflate(sd, 1.3, 0.52), geo = meshSDF(f, [-1.15, -1.3, -0.65], [1.15, 1.3, 0.65], 0.03, 0.014);
  const m = satin('Volt Satin', { sheenColor: col('#fff2a8') });
  const mini = (name, x, y, s, a) => { const o = mesh(name, paint(meshSDF(f, [-1.15, -1.3, -0.65], [1.15, 1.3, 0.65], 0.07, 0.014), solid('#ffd95a'), null).scale(s, s, s), m, V(x, y, 0)); o.rotation.z = a; return o; };
  const L = mini('BoltL', -0.52, 1.42, 0.17, 0.35), R = mini('BoltR', 0.5, 1.45, 0.2, -0.3);
  const body = group('Body', mesh('Bolt', paint(geo, fade(col('#f7a928'), col('#ffd648'), -1.1, 0.3), null), m), L, R, ...face(f, bead('Volt Eye'), { x: -0.03, y: 0.22, gap: 0.29, cheek: mat('Volt Cheek', { color: '#f28c78', roughness: 0.7 }) }));
  return { root: group('Volt', body), dur: 4, clips: [breathe(4, 0.022), track('BoltL', 'position', 4, (w) => [-0.52, 1.42 + 0.04 * Math.sin(w * 2), 0]), track('BoltR', 'position', 4, (w) => [0.5, 1.45 + 0.04 * Math.sin(w * 2 - 1.2), 0]), ...blink(EYES, 4, 1.7)] };
}

// ── Pop: 뽁뽁이 곰 ─────────────────────────────────────────
function pop() {
  const R = [1, 0.88, 0.9], head = ellipsoid(0, 0, 0, ...R), ears = [-1, 1].map((s) => ellipsoid(s * 0.7, 0.72, 0, 0.34, 0.34, 0.25)), all = union(head, ...ears);
  const film = satin('Pop Film', { roughness: 0.26, sheen: 0, clearcoat: 0.8, clearcoatRoughness: 0.14 }), base = col('#8fc3ea'), dome = col('#aed8f6');
  // 둥근 기포를 고르게 깔고 얼굴 자리는 비운다
  const domes = (n, [cx, cy, cz], [rx, ry, rz], r, skip) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963, p = V(Math.cos(a) * q * rx, y * ry, Math.sin(a) * q * rz);
      if (skip(p)) continue;
      const nn = V(p.x / rx ** 2, p.y / ry ** 2, p.z / rz ** 2).normalize();
      out.push(paint(ball(r, r, r * 0.62, 24, 16), () => dome, null).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), nn)).translate(p.x + cx, p.y + cy, p.z + cz));
    }
    return out;
  };
  const headG = mergeGeometries([paint(ball(...R, 80, 56), solid('#9fcdf0'), all, 0.35, 0.2), ...domes(92, [0, 0, 0], R, 0.162, (p) => (p.z > 0 && Math.hypot(p.x / 0.74, (p.y + 0.12) / 0.5) < 1) || ears.some((e) => e(p.x, p.y, p.z) < 0.02))]);
  const ear = (s) => mesh(s < 0 ? 'EarL' : 'EarR', mergeGeometries([paint(ball(0.34, 0.34, 0.25), () => base, null), ...domes(20, [0, 0, 0], [0.34, 0.34, 0.25], 0.112, (p) => head(p.x + s * 0.7, p.y + 0.72, p.z) < 0.03)]), film, V(s * 0.7, 0.72, 0));
  const L = ear(-1), E = ear(1);
  const body = group('Body', mesh('Head', headG, film), L, E, ...face(head, bead('Pop Eye'), { y: -0.08, gap: 0.33, cheek: mat('Pop Cheek', { color: '#f09aa6', roughness: 0.7 }) }));
  return { root: group('Pop', body), dur: 4.4, clips: [breathe(4.4, 0.022), track('EarL', 'quaternion', 4.4, (w) => rot(L, 0, 0, 0.09 * Math.sin(w * 2))), track('EarR', 'quaternion', 4.4, (w) => rot(E, 0, 0, -0.09 * Math.sin(w * 2))), ...blink(EYES, 4.4, 2.0)] };
}

export default { dot, ming, gem, boomi, slug, dew, bullion, brick, volt, pop };
