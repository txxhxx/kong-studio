// 재질의 결을 텍스처로 굽는다: 메시 정리 → 상자 투영 UV → 물체 공간에서 높이·색·광택 계산 → 노멀/ORM/색 이미지
// soft: [높이, 색] 세기. 기존 agents와 어울리게 낮게 둔다
// 메시에 userData.detail = { size, height(p, n), color(c, p, n), rough(p, n), metal(p, n) } 를 달아 두면 된다
import * as THREE from 'three';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;

function simplify(geo, error) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, n = P.count, at = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) at.set([N.getX(i), N.getY(i), N.getZ(i), C ? C.getX(i) : 1, C ? C.getY(i) : 1, C ? C.getZ(i) : 1], i * 6);
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(geo.index.array), new Float32Array(P.array), 3, at, 6, [0.5, 0.5, 0.5, 0.4, 0.4, 0.4], null, 0, error, ['LockBorder']);
  return { idx, P: P.array, at };
}

function unwrap({ idx, P }) {
  const T = idx.length / 3, label = new Int8Array(T), fn = new Float32Array(T * 3), edge = new Map(), nb = Array.from({ length: T }, () => []);
  // 위치가 같은 정점을 이웃으로 본다
  for (let t = 0; t < T; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => idx[t * 3 + k] * 3), e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), f = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    let best = 0; for (let k = 0; k < 3; k++) { fn[t * 3 + k] = n[k] / l; if (Math.abs(n[k]) > Math.abs(n[best])) best = k; }
    label[t] = best * 2 + (n[best] < 0 ? 1 : 0);
    for (let k = 0; k < 3; k++) { const i = idx[t * 3 + k], j = idx[t * 3 + (k + 1) % 3], key = i < j ? i * 4194304 + j : j * 4194304 + i, o = edge.get(key); if (o === undefined) edge.set(key, t); else { nb[t].push(o); nb[o].push(t); } }
  }
  const facing = (t, L) => fn[t * 3 + (L >> 1)] * (L & 1 ? -1 : 1);
  for (let it = 0; it < 8; it++) for (let t = 0; t < T; t++) { const v = nb[t].map((o) => label[o]); for (const L of v) if (L !== label[t] && v.filter((x) => x === L).length >= 2 && facing(t, L) > 0.4) { label[t] = L; break; } }
  const chart = new Int32Array(T).fill(-1), charts = [];
  for (let t = 0; t < T; t++) {
    if (chart[t] >= 0) continue;
    const c = { L: label[t], tris: [], lo: [1e9, 1e9], hi: [-1e9, -1e9] }, st = [t]; chart[t] = charts.length; charts.push(c);
    while (st.length) { const x = st.pop(); c.tris.push(x); for (const o of nb[x]) if (chart[o] < 0 && label[o] === c.L) { chart[o] = chart[t]; st.push(o); } }
    c.ax = [[2, 1], [0, 2], [0, 1]][c.L >> 1];
    for (const x of c.tris) for (let k = 0; k < 3; k++) for (let d = 0; d < 2; d++) { const v = P[idx[x * 3 + k] * 3 + c.ax[d]]; c.lo[d] = Math.min(c.lo[d], v); c.hi[d] = Math.max(c.hi[d], v); }
  }
  return charts;
}
function pack(charts, size, pad) {
  charts.sort((a, b) => (b.hi[1] - b.lo[1]) - (a.hi[1] - a.lo[1]));
  const fit = (s) => { let x = pad, y = pad, row = 0; for (const c of charts) { const w = (c.hi[0] - c.lo[0]) * s + pad * 2, h = (c.hi[1] - c.lo[1]) * s + pad * 2; if (x + w > size) { x = pad; y += row; row = 0; } if (x + w > size || y + h > size) return false; c.x = x; c.y = y; x += w; row = Math.max(row, h); } return true; };
  let a = 1, b = size; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; fit(m) ? (a = m) : (b = m); } fit(a); return a;
}
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));

export async function bakeMesh(mesh) {
  const d = mesh.userData.detail, [sh, sc] = d.soft ?? [0.4, 0.5], size = d.size ?? 1024, pad = 5, g = simplify(mesh.geometry, d.error ?? 0.0015), charts = unwrap(g), S = pack(charts, size, pad);
  const pos = [], nor = [], uv = [], out = [], M = size * size, nm = Buffer.alloc(M * 3), orm = Buffer.alloc(M * 3), alb = Buffer.alloc(M * 3), hit = new Uint8Array(M);
  const m = mesh.material, base = m.color.clone(), eps = 0.6 / S, p = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), col = new THREE.Color(), flat = new THREE.Color();
  const V = (a, i) => new THREE.Vector3().fromArray(a, i * 3), X = (a, b) => a.clone().cross(b);
  for (const c of charts) {
    const map = new Map();
    const px = (i) => [c.x + (g.P[i * 3 + c.ax[0]] - c.lo[0]) * S, c.y + (g.P[i * 3 + c.ax[1]] - c.lo[1]) * S];
    for (const t of c.tris) {
      const v = [0, 1, 2].map((k) => g.idx[t * 3 + k]), w = v.map(px);
      for (let k = 0; k < 3; k++) { if (!map.has(v[k])) { map.set(v[k], pos.length / 3); pos.push(...g.P.slice(v[k] * 3, v[k] * 3 + 3)); nor.push(...g.at.slice(v[k] * 6, v[k] * 6 + 3)); uv.push(w[k][0] / size, w[k][1] / size); } out.push(map.get(v[k])); }
      const A = v.map((i) => V(g.P, i)), Nv = v.map((i) => new THREE.Vector3(g.at[i * 6], g.at[i * 6 + 1], g.at[i * 6 + 2]));
      const [e1, e2] = [A[1].clone().sub(A[0]), A[2].clone().sub(A[0])], s0 = [w[1][0] - w[0][0], w[1][1] - w[0][1]], s1 = [w[2][0] - w[0][0], w[2][1] - w[0][1]], det = s0[0] * s1[1] - s1[0] * s0[1];
      if (Math.abs(det) < 1e-9) continue;
      const lo = [0, 1].map((k) => Math.max(0, Math.floor(Math.min(...w.map((z) => z[k])) - 1))), hi = [0, 1].map((k) => Math.min(size - 1, Math.ceil(Math.max(...w.map((z) => z[k])) + 1)));
      for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
        const dx = x + 0.5 - w[0][0], dy = y + 0.5 - w[0][1], b = (dx * s1[1] - dy * s1[0]) / det, cc = (dy * s0[0] - dx * s0[1]) / det, a = 1 - b - cc, o = y * size + x;
        if (hit[o] || a < -1e-4 || b < -1e-4 || cc < -1e-4) continue; hit[o] = 1;
        p.set(0, 0, 0).addScaledVector(A[0], a).addScaledVector(A[1], b).addScaledVector(A[2], cc); n.set(0, 0, 0).addScaledVector(Nv[0], a).addScaledVector(Nv[1], b).addScaledVector(Nv[2], cc).normalize();
        let tx = 0, ty = 0, tz = 1;
        if (d.height) {
          const h = d.height(p, n), gr = new THREE.Vector3(); for (const k of ['x', 'y', 'z']) { q.copy(p); q[k] += eps; gr[k] = (d.height(q, n) - h) / eps; }
          gr.addScaledVector(n, -gr.dot(n)).multiplyScalar(sh); if (gr.length() > 1.6) gr.setLength(1.6);
          const r = n.clone().sub(gr).normalize();
          // three.js가 화면 미분으로 만드는 접선 좌표계와 같은 식
          const q1 = X(e2, n), q0 = X(n, e1), Tn = q1.clone().multiplyScalar(s0[0]).addScaledVector(q0, s1[0]), Bn = q1.multiplyScalar(s0[1]).addScaledVector(q0, s1[1]), k = 1 / Math.sqrt(Math.max(Tn.lengthSq(), Bn.lengthSq())); Tn.multiplyScalar(k); Bn.multiplyScalar(-k);
          const D = Tn.dot(X(Bn, n)); tx = r.dot(X(Bn, n)) / D; ty = Tn.dot(X(r, n)) / D; tz = r.dot(n); const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
        }
        nm[o * 3] = Math.round(tx * 127.5 + 127.5); nm[o * 3 + 1] = Math.round(ty * 127.5 + 127.5); nm[o * 3 + 2] = Math.round(tz * 127.5 + 127.5);
        const Cv = (k) => a * g.at[v[0] * 6 + k] + b * g.at[v[1] * 6 + k] + cc * g.at[v[2] * 6 + k];
        col.setRGB(Cv(3) * base.r, Cv(4) * base.g, Cv(5) * base.b); if (d.color) { flat.copy(col); d.color(col, p, n); col.lerp(flat, 1 - sc); }
        alb[o * 3] = srgb(Math.max(0, col.r)); alb[o * 3 + 1] = srgb(Math.max(0, col.g)); alb[o * 3 + 2] = srgb(Math.max(0, col.b));
        const u8 = (z) => Math.round(255 * Math.min(1, Math.max(0, z)));
        orm[o * 3] = 255; orm[o * 3 + 1] = u8(m.roughness + (d.rough ? (d.rough(p, n) - m.roughness) * 0.5 : 0)); orm[o * 3 + 2] = u8(d.metal ? d.metal(p, n) : m.metalness);
      }
    }
  }
  for (let it = 0; it < pad + 1; it++) { const add = []; for (let o = 0; o < M; o++) { if (hit[o]) continue; for (const k of [o - 1, o + 1, o - size, o + size]) if (hit[k]) { add.push(o, k); break; } } for (let i = 0; i < add.length; i += 2) { hit[add[i]] = 1; for (const B of [nm, orm, alb]) B.copy(B, add[i] * 3, add[i + 1] * 3, add[i + 1] * 3 + 3); } }
  const avg = (B) => { const s = [0, 0, 0]; let c = 0; for (let o = 0; o < M; o += 7) if (hit[o]) { c++; for (let k = 0; k < 3; k++) s[k] += B[o * 3 + k]; } return s.map((z) => Math.round(z / c)); };
  for (const B of [nm, orm, alb]) { const f = B === nm ? [128, 128, 255] : avg(B); for (let o = 0; o < M; o++) if (!hit[o]) for (let k = 0; k < 3; k++) B[o * 3 + k] = f[k]; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(out);
  const mt = m.clone(); mt.name = `${m.name} · ${mesh.name}`; mt.vertexColors = false; mt.color.set('#ffffff'); mt.roughness = 1; mt.metalness = 1;
  mesh.geometry = geo; mesh.material = mt;
  const enc = (B, quality, s = size) => sharp(B, { raw: { width: size, height: size, channels: 3 } }).resize(s).webp({ quality, smartSubsample: true, effort: 6 }).toBuffer();
  return { name: mt.name, normal: d.height && await enc(nm, d.quality ?? 82), orm: await enc(orm, 70, size / 2), color: await enc(alb, 84, d.colorSize ?? size / 2), density: S };
}
export async function bake(root) {
  const list = []; root.traverse((o) => { if (o.isMesh && o.userData.detail) list.push(o); });
  const out = []; for (const o of list) { out.push(await bakeMesh(o)); delete o.userData.detail; } return out;
}
