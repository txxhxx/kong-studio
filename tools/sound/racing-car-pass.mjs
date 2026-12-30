// 피트의 리턴 소리: 포뮬러 레이싱카가 왼쪽에서 오른쪽으로 스쳐 지나간다
//   node tools/sound/racing-car-pass.mjs assets/racing-car/racing-car-pass.wav
// 녹음이 아니라 계산으로 만든다. V10 엔진의 배기 펄스를 실린더마다 만들고, 달리는 차에서 난 소리가 귀에 닿는 시각을
// 샘플마다 풀어서 옮긴다. 음높이가 떨어지는 도플러, 거리에 따른 크기, 좌우 이동은 모두 이 계산에서 저절로 나온다.
import fs from 'node:fs';
const out = process.argv[2];
if (!out) { console.error('사용법: node tools/sound/racing-car-pass.mjs <저장할 wav>'); process.exit(1); }

const SR = 44100, OS = 4, SS = SR * OS;       // 엔진 소리는 4배로 촘촘히 만들어 옮길 때 깨지지 않게 한다
const LEN = 1.1, PASS = 0.3;                  // 파일 길이, 차가 바로 앞을 지나는 때 (화면의 차는 310ms에 가운데를 지난다)
const C = 343, V = 104, SIDE = 4.8;            // 음속, 차의 속도(시속 374km), 귀에서 주행선까지의 거리(m)
const EAR = 1.5, PIPE = 0.55;                 // 귀와 배기구의 높이
let seed = 20261230;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// 두 차수 필터 (RBJ)
function biquad(type, f, q, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, s = Math.sin(w), c = Math.cos(w), al = s / (2 * q), a0 = 1 + al;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  const [b0, b1, b2, a1, a2] = [...b, -2 * c, 1 - al].map((v) => v / a0);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
const run = (a, ...fs_) => { for (const f of fs_) for (let i = 0; i < a.length; i++) a[i] = f(a[i]); return a; };
const level = (a) => { let e = 0; for (const v of a) e += v * v; const k = 1 / Math.sqrt(e / a.length); for (let i = 0; i < a.length; i++) a[i] *= k; return a; };

// ---------- 1. 차에서 나는 소리 (차와 함께 달리며 듣는 소리) ----------
// 차의 시각은 귀의 시각보다 앞선다. 멀리서 난 소리까지 담으려고 앞뒤로 넉넉히 만든다
const T0 = -0.8, T1 = 1.0, N = Math.ceil((T1 - T0) * SS);
const rpm = (t) => 16300 + 520 * (t - T0);    // 직선에서 가속하는 중이라 회전수가 조금씩 오른다
function engine() {
  const banks = [new Float64Array(N), new Float64Array(N)];
  // 실린더 열 개는 배기관 길이와 연소 세기가 저마다 조금씩 다르다. 이 차이가 매끈한 신호음을 거친 엔진음으로 만든다
  const cyl = Array.from({ length: 10 }, () => ({ late: gauss() * 0.10, amp: Math.max(0.35, 1 + gauss() * 0.36), wide: 1 + gauss() * 0.22 }));
  let t = T0, n = 0;
  while (t < T1 - 0.004) {
    const gap = 60 / rpm(t) / 5, k = cyl[n % 10], at = t + gap * (k.late + gauss() * 0.034), amp = k.amp * (1 + gauss() * 0.13);
    const rise = 0.000035 * k.wide, fall = 0.00017 * k.wide, b = banks[n % 2], i0 = Math.max(0, Math.floor((at - T0) * SS));
    // 배기 밸브가 열리며 터져 나오는 압력: 가파르게 솟고, 빠지면서 잠깐 음압이 된다
    for (let i = i0; i < Math.min(N, i0 + 0.0016 * SS); i++) {
      const u = i / SS + T0 - at; if (u < 0) continue;
      b[i] += amp * (1 - Math.exp(-u / rise)) * (Math.exp(-u / fall) - 0.42 * Math.exp(-u / (fall * 2.6)));
    }
    t += gap; n++;
  }
  // 배기관: 좌우 뱅크의 길이가 조금 달라 울림이 겹친다. 끝에서 뒤집혀 되돌아오는 압력파를 되먹임으로 준다
  const sum = new Float64Array(N);
  [[0.00121, 0.46], [0.00134, 0.43]].forEach(([d, fb], j) => {
    const b = banks[j], D = Math.round(d * SS), lp = biquad('lp', 5200, 0.6, SS);
    for (let i = D; i < N; i++) b[i] -= fb * lp(b[i - D]);
    for (let i = 0; i < N; i++) sum[i] += b[i];
  });
  level(run(sum, biquad('hp', 190, 0.7, SS)));
  // 큰 압력은 파면이 가팔라진다
  for (let i = 0; i < N; i++) sum[i] = Math.tanh(sum[i] * 1.9 + 0.22) - 0.216;
  // 배기구 둘레의 울림 세 곳
  const a = biquad('bp', 1700, 0.9, SS), b = biquad('bp', 2700, 1.4, SS), c = biquad('bp', 560, 0.9, SS), top = biquad('lp', 9500, 0.6, SS);
  for (let i = 0; i < N; i++) { const x = sum[i]; sum[i] = top(0.62 * x + 0.12 * a(x) + 0.55 * b(x) + 0.95 * c(x)); }
  // 고온 가스의 거친 숨: 연소에 맞춰 세기가 출렁이는 잡음
  const hiss = new Float64Array(N), h1 = biquad('bp', 3300, 0.6, SS);
  for (let i = 0; i < N; i++) hiss[i] = h1(gauss()) * (0.35 + Math.min(1.6, Math.abs(sum[i])));
  level(hiss); level(sum);
  for (let i = 0; i < N; i++) sum[i] += 0.26 * hiss[i];
  return level(sum);
}
// 기어와 캠이 우는 소리: 앞쪽으로 잘 들린다
function whine() {
  const a = new Float64Array(N); let p = 0, wob = 0;
  for (let i = 0; i < N; i++) {
    const t = T0 + i / SS; p += rpm(t) / 60 / SS; wob += (gauss() - wob) * 0.0008;
    const q = 2 * Math.PI * p; a[i] = Math.sin(q * 8.4 + wob * 9) + 0.55 * Math.sin(q * 11.7 + wob * 14) + 0.3 * Math.sin(q * 16.8);
  }
  return level(a);
}

// ---------- 2. 귀까지 오는 길 ----------
// 귀에 t에 닿은 소리가 차를 떠난 시각 te: te + r(te)/C = t (r은 그때의 거리). 이차식이라 바로 풀린다
const M2 = 1 - (V / C) ** 2;
function path(t, ear, side, dz) {             // ear: 귀의 좌우 위치. t와 te는 차가 바로 앞을 지나는 순간이 0
  const h2 = side * side + dz * dz, u = t - ear / V;
  const te = (u - Math.sqrt(u * u - M2 * (u * u - h2 / (C * C)))) / M2;
  const x = V * te - (0), r = Math.sqrt(x * x + h2);
  return { te: te + ear / V, x, r };
}
const read = (a, te) => { const p = (te - T0) * SS, i = Math.floor(p), f = p - i; if (i < 1 || i > N - 3) return 0;
  const [y0, y1, y2, y3] = [a[i - 1], a[i], a[i + 1], a[i + 2]]; return y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))); };
const SAMPLES = Math.round(LEN * SR), exhaust = engine(), gear = whine();

function ear(pos, pan) {
  const o = new Float64Array(SAMPLES), far = new Float64Array(SAMPLES);
  let l1 = 0, l2 = 0, g1 = 0, w1 = 0, q = 0, sway = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / SR - PASS;
    const d = path(t, pos, SIDE, EAR - PIPE), m = path(t, pos, SIDE, EAR + PIPE), w = path(t, pos, SIDE + 15, 1);
    const from = d.x / d.r;                                           // -1 다가옴, +1 멀어짐
    const loud = (p) => (SIDE / p.r) ** 1.1, lr = 1 + pan * 0.42 * from;
    const back = 0.72 + 0.42 * smooth(-0.6, 0.8, from), front = 1 - 0.75 * smooth(-0.5, 0.6, from);
    const s = read(exhaust, d.te) * back + 0.10 * front * read(gear, d.te);
    // 노면에 튕긴 소리는 조금 늦게 닿는다. 거리가 바뀌며 두 소리가 겹치고 어긋나 쓸고 지나가는 느낌이 난다
    g1 += 0.55 * (read(exhaust, m.te) * back - g1);
    // 멀수록 공기가 높은 소리를 먹는다
    const k = 1 - Math.exp(-2 * Math.PI * clamp(15500 * (9 / (d.r + 3)) ** 0.62, 1500, 15500) / SR);
    // 멀어질수록 공기의 흔들림을 타고 소리가 일렁인다
    q += (gauss() * 11 - q) * 0.0012; sway += (q - sway) * 0.0012;
    const x = clamp(1 + sway * 0.9 * smooth(8, 45, d.r), 0.3, 1.8) * lr * (loud(d) * s + 0.62 * loud(m) * g1);
    l1 += k * (x - l1); l2 += k * (l1 - l2); o[i] = l2;
    // 건너편 벽에 맞고 돌아온 소리
    w1 += 0.30 * (read(exhaust, w.te) * back - w1); far[i] = w1 * loud(w);
  }
  return { o, far };
}

// ---------- 3. 바람과 타이어 ----------
// 차가 가른 공기는 지나간 뒤에 한꺼번에 몰려와 소용돌이치며 가라앉는다
function wind(pan) {
  const o = new Float64Array(SAMPLES), hi = biquad('hp', 1500, 0.6, SR), lo = biquad('lp', 190, 0.7, SR), ty = biquad('bp', 1050, 0.9, SR);
  let a = 0, b = 0, gust = 0, g = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / SR - PASS - 0.018, x = V * t, r = Math.hypot(x, SIDE), near = (SIDE / r) ** 1.7, lr = 1 + pan * 0.5 * (x / r), n = gauss();
    const wake = smooth(-0.02, 0.05, t) * Math.exp(-Math.max(0, t) / 0.14);
    g += (gauss() * 14 - g) * 0.0035; gust += (g - gust) * 0.01;      // 소용돌이의 불규칙한 세기
    const cut = 700 + 6200 * near + 1500 * wake, k = 1 - Math.exp(-2 * Math.PI * Math.min(cut, 9000) / SR);
    a += k * (n - a); b += k * (a - b);
    o[i] = lr * (0.95 * near * b + 0.30 * near * hi(n) + 1.5 * near * ty(n) + wake * (1.15 * b + 2.6 * lo(n)) * clamp(1 + 0.8 * gust, 0.25, 1.9));
  }
  return o;
}
// 앞코가 밀고 온 공기가 툭 치고 지나간다
const punch = (t) => { const u = (t - PASS - 0.018) / 0.012; return -u * Math.exp(-u * u / 2) * 1.6; };

// ---------- 4. 섞기 ----------
const sides = [[-0.12, -1], [0.12, 1]].map(([pos, pan]) => {
  const { o, far } = ear(pos, pan), air = wind(pan), mix = new Float64Array(SAMPLES);
  // 서킷의 울림: 벽에서 돌아온 소리가 흩어지며 사라진다
  const R = Math.round(0.42 * SR), ir = new Float64Array(R); let lp = 0;
  for (let i = 900; i < R; i++) { const u = i / SR; lp += (0.42 * Math.exp(-u * 3) + 0.05) * (gauss() - lp); ir[i] = lp * Math.exp(-u / 0.11); }
  let e = 0; for (const v of ir) e += v * v; e = 1 / Math.sqrt(e);
  const wet = new Float64Array(SAMPLES);
  for (let i = 0; i < SAMPLES; i++) { const x = (0.35 * o[i] + 0.9 * far[i]) * e; if (Math.abs(x) > 1e-5) for (let j = 900, end = Math.min(R, SAMPLES - i); j < end; j++) wet[i + j] += x * ir[j]; }
  for (let i = 0; i < SAMPLES; i++) mix[i] = o[i] + 0.20 * far[i] + 0.62 * air[i] + 0.17 * wet[i] + punch(i / SR);
  return run(mix, biquad('hp', 45, 0.7, SR));
});
let peak = 0; for (const s of sides) for (const v of s) peak = Math.max(peak, Math.abs(v));
const drive = 1.7 / peak, pcm = Buffer.alloc(SAMPLES * 4);             // 가장 큰 순간만 부드럽게 눌러 꽉 찬 느낌을 낸다
for (let i = 0; i < SAMPLES; i++) {
  const t = i / SR, fade = smooth(0, 0.03, t) * (1 - smooth(LEN - 0.55, LEN - 0.01, t));
  sides.forEach((s, c) => pcm.writeInt16LE(Math.round(clamp(Math.tanh(s[i] * drive) / Math.tanh(1.7) * fade * 0.93, -1, 1) * 32767), i * 4 + c * 2));
}
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(out, Buffer.concat([head, pcm])); console.log('저장:', out);
