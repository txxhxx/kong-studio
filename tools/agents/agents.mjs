// 3D agents 5종
import * as THREE from 'three';
import { clamp, mix, smoothstep, smin, ellipsoid, roundBox, gradient, meshSDF, zAt, paint } from './mesher.mjs';
import { col, V, rnd, mat, mesh, group, sticker, track, rot, blink, breathe, glasses, lensMat, outlineOf, polySDF, inflate } from './kit.mjs';

// ── 01 Puff: 털북숭이 별 ───────────────────────────────────
function puff() {
  const tips = [90, 18, -54, -126, 162].map((d, i) => { const a = d * Math.PI / 180, r = i === 0 ? 0.76 : i === 2 || i === 3 ? 0.84 : 0.8; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const f = (x, y, z) => {
    const Z = z / 0.92; let d = ellipsoid(0, 0, 0, 0.5, 0.5, 0.47)(x, y, z);
    for (const [tx, ty] of tips) {
      const t = clamp((x * tx + y * ty) / (tx * tx + ty * ty));
      d = smin(d, Math.hypot(x - tx * t, y - ty * t, Z) - mix(0.42, 0.33, t), 0.16);
    }
    return d;
  };
  const deep = col('#4fa862'), base = col('#86d490'), tip = col('#b9efb4');
  const skin = meshSDF(f, [-1.4, -1.4, -0.8], [1.4, 1.4, 0.8], 0.045);
  const strands = 46000, P = skin.attributes.position, I = skin.index;
  const cum = []; let total = 0; const A = V(), B = V(), C = V();
  for (let i = 0; i < I.count; i += 3) {
    A.fromBufferAttribute(P, I.getX(i)); B.fromBufferAttribute(P, I.getX(i + 1)); C.fromBufferAttribute(P, I.getX(i + 2));
    total += B.clone().sub(A).cross(C.clone().sub(A)).length(); cum.push(total);
  }
  const eyes = [[-0.28, 0], [0.28, 0]];
  const pos = [], nor = [], colr = [], idx = [];
  for (let s = 0; s < strands; s++) {
    const r = rnd() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < r ? (lo = m + 1) : (hi = m); }
    A.fromBufferAttribute(P, I.getX(lo * 3)); B.fromBufferAttribute(P, I.getX(lo * 3 + 1)); C.fromBufferAttribute(P, I.getX(lo * 3 + 2));
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(C.clone().sub(A), v);
    const n = V(...gradient(f, p.x, p.y, p.z)).normalize();
    const nearEye = p.z > 0 ? Math.min(...eyes.map(([x, y]) => Math.hypot((p.x - x) / 0.8, p.y - y))) : 9;
    const len = mix(0.055, 0.115, rnd()) * mix(0.3, 1, smoothstep(0.09, 0.24, nearEye));
    // 결: 바깥(팔 끝) 방향 + 중력 + 뭉침 노이즈
    const clump = V(Math.sin(p.y * 13 + p.z * 7), Math.sin(p.x * 11 - p.z * 9) - 0.5, Math.sin(p.x * 9 + p.y * 12)).multiplyScalar(0.28);
    const comb = V(p.x, p.y, 0).multiplyScalar(0.45).add(clump).add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.9));
    comb.addScaledVector(n, -comb.dot(n));
    const d0 = n.clone().addScaledVector(comb, 0.5).normalize(), d1 = n.clone().multiplyScalar(0.55).add(comb).normalize();
    const side = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(n).normalize().multiplyScalar(0.0068);
    const m = p.clone().addScaledVector(d0, len * 0.55), e = m.clone().addScaledVector(d1, len * 0.5);
    const b = pos.length / 3, tone = mix(0.86, 1.08, rnd());
    const nTip = n.clone().addScaledVector(d1, 0.35).normalize();
    for (const [q, nn, c] of [[p.clone().sub(side), n, deep], [p.clone().add(side), n, deep], [m.clone().addScaledVector(side, -0.75), n, base], [m.clone().addScaledVector(side, 0.75), n, base], [e, nTip, tip]]) {
      pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); colr.push(clamp(c.r * tone), clamp(c.g * tone), clamp(c.b * tone));
    }
    // 양면 재질은 뒷면 법선을 뒤집어 얼룩지므로 앞뒤 면을 직접 넣는다
    for (const [i, j, k] of [[0, 1, 3], [0, 3, 2], [2, 3, 4]]) idx.push(b + i, b + j, b + k, b + i, b + k, b + j);
  }
  const fur = new THREE.BufferGeometry();
  fur.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fur.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  fur.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); fur.setIndex(idx);
  paint(skin, () => deep, null);
  const furMat = mat('Puff Fur', { vertexColors: true, roughness: 0.95 });
  const eyeMat = mat('Puff Eye', { color: '#2b1428', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 });
  const body = group('Body', mesh('Skin', skin, furMat), mesh('Fur', fur, furMat),
    ...eyes.map(([x, y], i) => sticker(i ? 'EyeR' : 'EyeL', f, x, y, [0.085, 0.112, 0.06], eyeMat, 0.03)));
  return { root: group('Puff', body), clips: [breathe(4, 0.022), track('Body', 'quaternion', 4, (w) => rot(body, 0, 0, 0.05 * Math.sin(w))), ...blink(['EyeL', 'EyeR'], 4, 2.6)], dur: 4 };
}

// ── 02 Bun: 토끼 ───────────────────────────────────────────
function bun() {
  const f = ellipsoid(0, 0, 0, 1, 0.89, 0.92);
  const skinC = col('#f8cdc0'), low = col('#ee9f97'), inner = col('#e88f98');
  const skin = mat('Bun Skin', { vertexColors: true, roughness: 0.62, sheen: 0.35, sheenRoughness: 0.5, sheenColor: col('#ffd9d0') });
  const shade = (p) => skinC.clone().lerp(low, smoothstep(0.1, -0.95, p.y) * 0.7);
  const head = mesh('Head', paint(new THREE.SphereGeometry(1, 96, 64).scale(1, 0.89, 0.92), shade), skin);
  const ear = (s) => {
    const cap = (r, y0, y1, zc, sz) => (x, y, z) => { const Y = y - clamp(y, y0, y1); return (Math.hypot(x, Y, (z - zc) / sz) - r) * sz; };
    const outer = cap(0.215, 0.12, 0.74, 0, 0.72), pinkF = cap(0.125, 0.17, 0.74, 0.115, 0.62);
    const og = paint(meshSDF(outer, [-0.3, -0.2, -0.3], [0.3, 1.1, 0.3], 0.03), () => skinC, (x, y, z) => Math.min(outer(x, y, z), pinkF(x, y, z)), 0.45, 0.12);
    const pg = paint(meshSDF(pinkF, [-0.2, 0, -0.05], [0.2, 1, 0.3], 0.02), () => inner, null);
    const g = group(s < 0 ? 'EarL' : 'EarR', mesh(s < 0 ? 'EarOuterL' : 'EarOuterR', og, skin), mesh(s < 0 ? 'EarInnerL' : 'EarInnerR', pg, skin));
    g.position.set(0.5 * s, 0.7, 0.05); g.rotation.z = -0.07 * s; return g;
  };
  const eye = mat('Bun Eye', { color: '#4a1a20', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  const cheek = mat('Bun Cheek', { color: '#e27f83', roughness: 0.7 });
  const L = ear(-1), R = ear(1);
  const body = group('Body', head, L, R,
    sticker('EyeL', f, -0.35, -0.14, [0.09, 0.122, 0.035], eye), sticker('EyeR', f, 0.35, -0.14, [0.09, 0.122, 0.035], eye),
    sticker('CheekL', f, -0.42, -0.355, [0.11, 0.063, 0.02], cheek), sticker('CheekR', f, 0.42, -0.355, [0.11, 0.063, 0.02], cheek));
  return { root: group('Bun', body), dur: 4.5, clips: [breathe(4.5),
    track('EarL', 'quaternion', 4.5, (w) => rot(L, 0.05 * Math.sin(w), 0, 0.09 * Math.max(0, Math.sin(w * 2)) ** 2)),
    track('EarR', 'quaternion', 4.5, (w) => rot(R, 0.05 * Math.sin(w), 0, -0.05 * Math.sin(w - 0.6))), ...blink(['EyeL', 'EyeR'], 4.5, 3.1)] };
}

// ── 03 Byte: 모니터 로봇 ───────────────────────────────────
function byte() {
  const front = roundBox(0, 0, 0.22, 0.98, 0.86, 0.26, 0.42, 0.09), back = roundBox(0, 0.0, -0.24, 0.95, 0.83, 0.34, 0.42, 0.2);
  const cut = roundBox(0, 0, 0.6, 0.86, 0.68, 0.2, 0.32, 0.03);
  const shell = (x, y, z) => Math.max(smin(front(x, y, z), back(x, y, z), 0.07), -cut(x, y, z));
  // 살짝 볼록한 화면
  const flat = roundBox(0, 0, 0.36, 0.84, 0.66, 0.1, 0.31, 0.07);
  const screen = (x, y, z) => flat(x, y, z - 0.09 * (1 - (x / 0.9) ** 2 * 0.6 - (y / 0.7) ** 2 * 0.6));
  const all = (x, y, z) => Math.min(shell(x, y, z), screen(x, y, z));
  const grey = col('#83948f');
  const shellM = mat('Byte Shell', { vertexColors: true, roughness: 0.42 });
  const shellG = paint(meshSDF(shell, [-1.1, -1, -0.7], [1.1, 1, 0.6], 0.025, 0.006), () => grey, all, 0.55, 0.15);
  const screenM = mat('Byte Screen', { color: '#141715', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const screenG = meshSDF(screen, [-0.95, -0.8, 0.15], [0.95, 0.8, 0.65], 0.03);
  const glow = mat('Byte Eye', { color: '#f4f6f5', roughness: 0.4, emissive: col('#ffffff'), emissiveIntensity: 0.55 });
  const pill = (name, x) => {
    const g = new THREE.CapsuleGeometry(0.106, 0.165, 12, 32).scale(1, 1, 0.3);
    return mesh(name, g, glow, V(x, 0.02, zAt(screen, x, 0.02) + 0.004));
  };
  const side = (name, s) => mesh(name, paint(new THREE.SphereGeometry(1, 40, 28).scale(0.15, 0.24, 0.24), () => grey.clone().multiplyScalar(0.8)), shellM, V(1.2 * s, -0.12, 0.05));
  const body = group('Body', mesh('Shell', shellG, shellM), mesh('Screen', screenG, screenM), pill('EyeL', -0.31), pill('EyeR', 0.31), side('EarL', -1), side('EarR', 1));
  const ears = ['EarL', 'EarR'].map((n, i) => track(n, 'position', 4, (w) => [1.2 * (i ? 1 : -1), -0.12 + 0.045 * Math.sin(w - 0.9), 0.05]));
  return { root: group('Byte', body), dur: 4, clips: [track('Body', 'position', 4, (w) => [0, 0.03 * Math.sin(w), 0]), ...ears, ...blink(['EyeL', 'EyeR'], 4, 1.5)] };
}

// ── 04 Apple: 금속 사과 ────────────────────────────────────
const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09z';
const LEAF = 'M15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701z';
function apple() {
  const S = 0.12, OX = 11.55, OY = 14.9;
  const f = inflate(polySDF(outlineOf(APPLE, S, OX, OY)), 1.3, 0.56);
  const bodyG = meshSDF(f, [-1.25, -1.25, -0.7], [1.25, 1.25, 0.7], 0.022, 0.014);
  const pivot = [0.18, 1.12];
  const leafPoly = outlineOf(LEAF, S * 1.02, OX, OY).map(([x, y]) => [x - pivot[0], y - pivot[1]]);
  const lsd = polySDF(leafPoly);
  // 가운데 능선이 남는 잎: 거리장 자체를 높이로 쓴다
  const leafF = (x, y, z) => { const d = -lsd(x, y); return Math.sqrt(z * z + 0.0004) - 0.02 - (d > 0 ? 0.62 * d ** 0.82 : d); };
  const lb = [0, 1].map((a) => [Math.min(...leafPoly.map((p) => p[a])) - 0.06, Math.max(...leafPoly.map((p) => p[a])) + 0.06]);
  const leafG = meshSDF(leafF, [lb[0][0], lb[1][0], -0.25], [lb[0][1], lb[1][1], 0.25], 0.014, 0.012);
  const metal = mat('Apple Metal', { color: '#b3b7bc', metalness: 1, roughness: 0.27 });
  const leaf = mesh('Leaf', leafG, metal, V(pivot[0], pivot[1], 0));
  // 둥근 사각 렌즈
  const o = [], hw = 0.305, hh = 0.215, r = 0.1;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let k = 0; k <= 8; k++) { const a = (a0 + k * 11.25) * Math.PI / 180; o.push([0.385 + sx * (hw - r) + r * Math.cos(a), sy * (hh - r) + r * Math.sin(a)]); }
  const gx = -0.13, gy = 0.09;
  const g = glasses(o, (x, y) => zAt(f, gx + x * 0.75, gy + y * 0.6) + 0.045, 0.02, lensMat('Apple Lens'),
    mat('Apple Frame', { color: '#0d0e13', roughness: 0.25, metalness: 0.4, clearcoat: 1 }), [[-0.085, 0.05], [-0.04, 0.075], [0.04, 0.075], [0.085, 0.05]]);
  g.position.set(gx, gy, 0);
  // 미소
  const sh = new THREE.Shape(); sh.moveTo(-0.155, 0.07); sh.bezierCurveTo(-0.1, 0.085, -0.06, 0.035, 0, 0.035); sh.bezierCurveTo(0.06, 0.035, 0.1, 0.085, 0.155, 0.07);
  sh.bezierCurveTo(0.165, -0.04, 0.09, -0.105, 0, -0.105); sh.bezierCurveTo(-0.09, -0.105, -0.165, -0.04, -0.155, 0.07);
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 5, curveSegments: 24 });
  const sy = -0.3, sm = mesh('Smile', sg, mat('Apple Smile', { color: '#f3f1ea', roughness: 0.4 }), V(gx, sy, zAt(f, gx, sy) - 0.012));
  const n = V(...gradient(f, gx, sy, zAt(f, gx, sy), 0.02)).normalize(); sm.quaternion.setFromUnitVectors(V(0, 0, 1), n);
  const body = group('Body', mesh('Apple Body', bodyG, metal), leaf, g, sm);
  return { root: group('Apple', body), dur: 5, clips: [breathe(5, 0.012), track('Leaf', 'quaternion', 5, (w) => rot(leaf, 0, 0.2 * Math.sin(w), 0.07 * Math.sin(w * 2))),
    track('Glasses', 'position', 5, (w) => [gx, gy + 0.03 * Math.max(0, Math.sin(w)) ** 6, 0])] };
}

// ── 05 Inky: 문어 ──────────────────────────────────────────
function inky() {
  const head = ellipsoid(0, 0, 0, 0.88, 0.86, 0.88);
  const legs = Array.from({ length: 8 }, (_, i) => { const a = (22.5 + i * 45) * Math.PI / 180; return [Math.sin(a) * 0.64, -1.0, Math.cos(a) * 0.64]; });
  const legF = legs.map(([x, y, z]) => ellipsoid(x, y, z, 0.315, 0.36, 0.315));
  const all = (x, y, z) => Math.min(head(x, y, z), ...legF.map((l) => l(x, y, z)));
  const top = col('#c95af0'), midC = col('#d755d6'), low = col('#e8609c'), leg = col('#f7909c'), legLow = col('#f0788f');
  const skin = mat('Inky Skin', { vertexColors: true, roughness: 0.5, sheen: 0.3, sheenRoughness: 0.5, sheenColor: col('#ffb0f0') });
  const hg = paint(new THREE.SphereGeometry(1, 96, 64).scale(0.88, 0.86, 0.88), (p) => (p.y > 0 ? midC.clone().lerp(top, smoothstep(0, 0.8, p.y)) : midC.clone().lerp(low, smoothstep(0, -0.65, p.y))), all, 0.55, 0.3);
  const legMeshes = legs.map(([x, y, z], i) => {
    const g = paint(new THREE.SphereGeometry(1, 48, 36).scale(0.315, 0.36, 0.315).translate(x, y, z), (p) => leg.clone().lerp(legLow, smoothstep(-0.95, -1.35, p.y)), all, 0.6, 0.2).translate(-x, -y, -z);
    return mesh(`Leg${i + 1}`, g, skin, V(x, y, z));
  });
  // 가장자리가 치켜 올라간 캣아이 렌즈
  const o = []; const t = 0.2;
  for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = 0.335 * Math.cos(a), y = 0.15 * Math.sin(a) * (1 - 0.12 * Math.cos(a)); o.push([0.385 + x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]); }
  const gy = 0.06;
  const g = glasses(o, (x, y) => zAt(head, x * 0.88, gy + y * 0.8) + 0.05, 0.02, lensMat('Inky Lens'), mat('Inky Frame', { color: '#101014', roughness: 0.22, clearcoat: 1 }),
    [[-0.085, -0.05], [-0.05, 0.005], [0, 0.02], [0.05, 0.005], [0.085, -0.05]]);
  g.position.set(0, gy, 0);
  const body = group('Body', mesh('Head', hg, skin), g, ...legMeshes);
  return { root: group('Inky', body), dur: 4, clips: [breathe(4, 0.02), ...legs.map(([x, y, z], i) => track(`Leg${i + 1}`, 'position', 4, (w) => { const s = 1 + 0.035 * Math.sin(w + i * Math.PI / 2); return [x * s, y + 0.035 * Math.sin(w + i * Math.PI / 2), z * s]; }))] };
}

export default { puff, bun, byte, apple, inky };
