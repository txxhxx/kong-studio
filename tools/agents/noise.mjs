// 3차원 절차적 무늬. 물체 공간에서 계산하므로 UV 이음선이 보이지 않는다
import { clamp, mix, smoothstep } from './mesher.mjs';
const hash = (x, y, z, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s + 11, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// -1..1
export function noise(x, y, z = 0, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = q(x - i), v = q(y - j), w = q(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k, s), hash(i + 1, j, k, s), u), L(hash(i, j + 1, k, s), hash(i + 1, j + 1, k, s), u), v), L(L(hash(i, j, k + 1, s), hash(i + 1, j, k + 1, s), u), L(hash(i, j + 1, k + 1, s), hash(i + 1, j + 1, k + 1, s), u), v), w) * 2 - 1;
}
export function fbm(x, y, z, oct = 4, s = 0) { let a = 0.5, r = 0, f = 1; for (let i = 0; i < oct; i++) { r += a * noise(x * f, y * f, z * f, s + i); a *= 0.5; f *= 2.03; } return r; }
export { clamp, mix, smoothstep };
