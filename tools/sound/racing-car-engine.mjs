// 피트의 타이핑 소리: 이어지는 V10 엔진. 회전수가 다른 루프 여덟 개를 이어 쓴다 (themes/racing-car.js가 회전수를 움직인다)
//   node tools/sound/racing-car-engine.mjs assets/racing-car        → racing-car-engine-<회전수>.wav
// racing-car-pass.mjs와 같은 엔진(배기 펄스를 실린더마다 만든다)이지만, 운전석에서 듣는 낮고 묵직한 소리다.
// 모든 루프가 같은 엔진(같은 실린더, 같은 순간에 시작)이라 이웃한 둘을 섞어도 한 대로 들린다. 연소는 매번 조금씩 달라 전자음처럼 똑같이 되풀이되지 않는다
// 한쪽 뱅크를 약하게 해 한 옥타브 아래의 으르렁거림을 살린다. 펄스 열을 같은 길이로 두 번 흘려 뒤쪽만 쓰므로 이음매가 없다
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2];
if (!dir) { console.error('사용법: node tools/sound/racing-car-engine.mjs <저장할 폴더>'); process.exit(1); }
const SR = 44100, OS = 4, SS = SR * OS;
let seed = 1;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
function biquad(type, f, q, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, s = Math.sin(w), c = Math.cos(w), al = s / (2 * q), a0 = 1 + al;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  const [b0, b1, b2, a1, a2] = [...b, -2 * c, 1 - al].map((v) => v / a0);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const level = (a) => { let e = 0; for (const v of a) e += v * v; const k = 1 / Math.sqrt(e / a.length); for (let i = 0; i < a.length; i++) a[i] *= k; return a; };

const cyl = Array.from({ length: 10 }, (_, i) => ({ late: gauss() * 0.06, amp: (i % 2 ? 0.66 : 1) * Math.max(0.5, 1 + gauss() * 0.2), wide: 1 + gauss() * 0.16 }));
function loop(want) {
  // 한 바퀴(크랭크 두 번)의 정수배가 샘플 수와 꼭 맞도록 회전수를 아주 조금 옮긴다
  const turns = Math.round(1.2 * want / 120), size = Math.round(turns * 120 / want * SR), P = size * OS, gap = P / (turns * 10);
  const banks = [new Float64Array(P), new Float64Array(P)];
  let mood = 0;                                                                  // 몇 바퀴에 걸쳐 천천히 출렁이는 힘
  for (let n = 0; n < turns * 10; n++) {
    mood += (gauss() * 0.55 - mood) * 0.06;
    const k = cyl[n % 10], at = gap * (n + k.late + gauss() * 0.045), amp = k.amp * Math.max(0.2, 1 + gauss() * 0.30 + mood), rise = 0.00006 * k.wide, fall = 0.00042 * k.wide, b = banks[n % 2];
    for (let i = Math.ceil(at), end = at + 0.0045 * SS; i < end; i++) { const u = (i - at) / SS; b[((i % P) + P) % P] += amp * (1 - Math.exp(-u / rise)) * (Math.exp(-u / fall) - 0.42 * Math.exp(-u / (fall * 2.6))); }
  }
  const twice = (a, f) => { const o = new Float64Array(P); for (let r = 0; r < 2; r++) for (let i = 0; i < P; i++) o[i] = f(a[i]); return o; };   // 두 바퀴째는 처음과 끝이 이어진다
  const sum = new Float64Array(P);
  [[0.0021, 0.42], [0.0024, 0.38]].forEach(([d, fb], j) => {                     // 배기관: 길수록 낮게 울린다
    const b = banks[j], D = Math.round(d * SS), lp = biquad('lp', 3200, 0.6, SS), o = new Float64Array(P);
    for (let r = 0; r < 4; r++) for (let i = 0; i < P; i++) o[i] = b[i] - fb * lp(o[(i - D + P) % P]);
    for (let i = 0; i < P; i++) sum[i] += o[i];
  });
  let x = level(twice(sum, biquad('hp', 55, 0.7, SS)));
  for (let i = 0; i < P; i++) x[i] = Math.tanh(x[i] * 1.1 + 0.2) - 0.197;       // 큰 압력은 파면이 가팔라진다
  const lows = twice(x, biquad('bp', 150, 0.5, SS)), body = twice(x, biquad('bp', 330, 0.5, SS)), bark = twice(x, biquad('bp', 1050, 0.6, SS));
  const air = twice(Float64Array.from({ length: P }, gauss), biquad('bp', 1300, 0.4, SS));
  const mix = Float64Array.from(x, (v, i) => 0.50 * v + 1.05 * lows[i] + 0.80 * body[i] + 0.45 * bark[i] + 0.55 * air[i] * (0.25 + Math.abs(v)));
  const out = twice(twice(twice(mix, biquad('hp', 60, 0.7, SS)), biquad('lp', 5200, 0.54, SS)), biquad('lp', 5200, 1.31, SS));
  return level(Float64Array.from({ length: size }, (_, i) => out[i * OS]));
}
for (const rpm of [3000, 3600, 4300, 5200, 6200, 7400, 8800, 10500]) {
  seed = 20261230;
  const s = loop(rpm), pcm = Buffer.alloc(s.length * 2);
  s.forEach((x, k) => pcm.writeInt16LE(Math.round(Math.tanh(x * 0.32) * 0.95 * 32767), k * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(dir, `racing-car-engine-${rpm}.wav`), Buffer.concat([head, pcm]));
  let jump = 0; for (let i = 1; i < s.length; i++) jump = Math.max(jump, Math.abs(s[i] - s[i - 1]));
  console.log(`저장: ${rpm}rpm ${(s.length / SR).toFixed(2)}초, 이음매 ${Math.abs(s[0] - s[s.length - 1]).toFixed(3)} (안쪽 최대 ${jump.toFixed(3)})`);
}
