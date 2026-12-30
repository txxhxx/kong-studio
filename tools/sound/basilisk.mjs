// 바실리스크의 소리 다섯 가지를 계산으로 만든다 (녹음이 아니다)
//   node tools/sound/basilisk.mjs assets/basilisk        → assets/basilisk/basilisk-{tick1,tick2,tick3,slide,rush}.wav
// tick  글자: 단단한 비늘이 돌바닥을 치는 짧은 딱 소리. 셋을 돌려 쓴다
// slide 스페이스: 뱀이 바를 가로질러 미끄러지는 비늘 소리와 짧은 쉿
// rush  리턴: 거대한 몸이 돌바닥을 쓸며 눈앞을 지나간다. 비늘 수천 장이 바닥에 걸리는 소리를 하나씩 더하고, 석실의 울림을 입힌다
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2];
if (!dir) { console.error('사용법: node tools/sound/basilisk.mjs <저장할 폴더>'); process.exit(1); }
const SR = 44100, TAU = Math.PI * 2;
let seed = 1;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(TAU * rnd());
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));
const buf = (sec) => new Float64Array(Math.round(sec * SR));

// 주파수를 움직일 수 있는 상태 변수 필터
function svf() {
  let a = 0, b = 0;
  return (x, f, q) => { const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), k = 1 / q, h = (x - (g + k) * a - b) / (1 + g * (g + k)), bp = g * h + a, lp = g * bp + b; a = g * h + bp; b = g * bp + lp; return { lp, bp: bp * k, hp: h }; };
}
// 물체를 한 번 치면 울리는 고유한 음들: [주파수, 크기, 줄어드는 시간(초)]
function ring(out, at, modes, gain) {
  const i0 = Math.round(at * SR);
  for (const [f, a, d] of modes) {
    if (f > 18000) continue;
    const c = 2 * Math.cos(TAU * f / SR) * Math.exp(-1 / (d * SR)), r2 = Math.exp(-2 / (d * SR)), end = Math.min(out.length, i0 + Math.round(d * 7 * SR));
    let y1 = 0, y2 = 0, x = Math.sin(TAU * f / SR) * a * gain;
    for (let i = i0; i < end; i++) { const y = x + c * y1 - r2 * y2; x = 0; y2 = y1; y1 = y; out[i] += y; }
  }
}
// 비늘 한 장. size가 크면 낮고 묵직하다
const plate = (size) => [[2350, 1, 0.0042], [3720, 0.8, 0.0030], [5480, 0.62, 0.0021], [8150, 0.42, 0.0013], [11900, 0.25, 0.0008]].map(([f, a, d]) => [f / size * (1 + gauss() * 0.06), a * (0.7 + rnd() * 0.6), d * size]);

// 뱀의 숨: 좁은 성문을 지나는 거친 바람. 잡음의 세기가 잘게 떨려 "스으"가 아니라 "쉬이이"로 들린다
function hiss(out, env, { low = 3400, high = 7600, gain = 1 }) {
  const a = svf(), b = svf(), c = svf(); let rough = 0, slow = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, e = env(t); if (e < 1e-4) { gauss(); continue; }
    rough += (gauss() * 9 - rough) * 0.012; slow += (gauss() * 30 - slow) * 0.0006;
    const n = gauss(), open = clamp(0.35 + 0.65 * e + 0.12 * slow);
    const v = 1.0 * a(n, low + (high - low) * open * 0.45, 1.5).bp + 0.9 * b(n, high * (0.72 + 0.28 * open), 2.2).bp + 0.35 * c(n, 1250, 1.1).bp;
    out[i] += gain * e * v * clamp(1 + 0.42 * rough, 0.15, 2.2);
  }
}
// 석실의 울림. 왼쪽과 오른쪽을 다르게 만들어 공간이 넓게 들린다
function room(dry, sec, { wet, dark = 3600, seedAt }) {
  seed = seedAt; const taps = Array.from({ length: Math.round(sec * 5200) }, () => { const u = rnd() ** 1.6 * sec; return [Math.round((0.009 + u) * SR), gauss() * Math.exp(-u / (sec * 0.27))]; });
  let e = 0; for (const [, g] of taps) e += g * g; e = wet / Math.sqrt(e);
  const src = new Float64Array(dry.length), out = new Float64Array(dry.length), f = svf(); for (let i = 0; i < dry.length; i++) src[i] = f(dry[i], dark, 0.6).lp;
  for (const [d, g] of taps) { const k = g * e; for (let i = d; i < out.length; i++) out[i] += src[i - d] * k; }
  return out;
}
function save(name, sides, { drive, peak, tail }) {
  for (const s of sides) { const f = svf(); for (let i = 0; i < s.length; i++) s[i] = f(s[i], 38, 0.7).hp; }
  let m = 0; for (const s of sides) for (const v of s) m = Math.max(m, Math.abs(v));
  const n = sides[0].length, ch = sides.length, pcm = Buffer.alloc(n * ch * 2);
  for (let i = 0; i < n; i++) sides.forEach((s, c) => pcm.writeInt16LE(Math.round(clamp(Math.tanh(s[i] / m * drive) / Math.tanh(drive) * peak * (1 - smooth(n / SR - tail, n / SR - 0.001, i / SR)), -1, 1) * 32767), (i * ch + c) * 2));
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  const file = path.join(dir, `basilisk-${name}.wav`); fs.writeFileSync(file, Buffer.concat([h, pcm])); console.log('저장:', file, `${Math.round(n / SR * 1000)}ms`);
}

// ---------- 글자 ----------
[1, 2, 3].forEach((k) => {
  seed = 100 + k; const o = buf(0.085), f = svf(), g = svf();
  ring(o, 0.0004, plate(1.35 + 0.12 * k), 1.5);                            // 발톱처럼 단단한 비늘
  ring(o, 0.0062 + rnd() * 0.003, plate(1.05), 0.42);                   // 옆 비늘이 따라 부딪힌다
  ring(o, 0.0004, [[196 + 9 * k, 1.5, 0.013], [412 + 14 * k, 1.0, 0.008], [905, 0.6, 0.005]], 1); // 돌바닥의 묵직한 울림
  for (let i = 0; i < o.length; i++) { const t = i / SR, n = gauss(); o[i] += 1.5 * Math.exp(-t / 0.0011) * f(n, 5200, 0.8).bp + 0.16 * smooth(0.006, 0.02, t) * Math.exp(-t / 0.021) * g(n, 7000, 1.4).bp; }
  save(`tick${k}`, [o], { drive: 1.6, peak: 0.9, tail: 0.02 });
});

// 미끄러지는 비늘: speed(t)가 빠를수록 자주, 세게 걸린다
function scales(out, from, to, speed, { rate, size, gain, pan }) {
  let t = from;
  while (t < to) {
    const v = Math.max(0.02, speed(t)); t += -Math.log(rnd() + 1e-9) / (rate * v);
    if (t >= to) break;
    const k = size * (0.6 + rnd() * 0.9), g = gain * v ** 1.2 * (0.25 + rnd() ** 3 * 1.6), p = clamp(pan(t) + gauss() * 0.18, -1, 1), modes = plate(k);
    out.forEach((o, c) => ring(o, t + (c ? 1 : -1) * p * 0.00025, modes, g * (1 + (c ? 1 : -1) * p * 0.75)));
  }
}

// ---------- 스페이스 ----------
{
  seed = 210; const o = [buf(0.36), buf(0.36)], sp = (t) => smooth(0, 0.05, t) * (1 - smooth(0.17, 0.30, t)), pan = (t) => -0.7 + 1.4 * smooth(0, 0.28, t);
  scales(o, 0, 0.31, sp, { rate: 1100, size: 1.0, gain: 0.30, pan });
  const air = buf(0.36); hiss(air, (t) => smooth(0.01, 0.07, t) * (1 - smooth(0.12, 0.30, t)), { gain: 0.95 });
  const thud = buf(0.36); ring(thud, 0.0005, [[118, 3.4, 0.030], [203, 2.4, 0.018], [430, 1.6, 0.008]], 1); ring(thud, 0.0005, plate(1.7), 0.8);
  const sides = o.map((s, c) => { for (let i = 0; i < s.length; i++) s[i] = s[i] * 1.1 + air[i] * (1 + (c ? 1 : -1) * 0.5 * pan(i / SR)) + thud[i]; const w = room(s, 0.22, { wet: 0.22, seedAt: 31 + c }); return s.map((v, i) => v + w[i]); });
  save('slide', sides, { drive: 1.7, peak: 0.88, tail: 0.10 });
}

// ---------- 리턴 ----------
// 화면의 뱀에 맞춘다: 오른쪽에서 튀어나와 왼쪽 → 오른쪽 → 왼쪽으로 세 번 굽이치고 0.86초에 꼬리까지 빠져나간다
{
  seed = 77; const LEN = 1.5, o = [buf(LEN), buf(LEN)];
  const sp = (t) => smooth(0, 0.05, t) * (1 - smooth(0.70, 0.98, t)) * (0.72 + 0.28 * Math.cos(TAU * (t - 0.09) / 0.2)); // 굽이마다 몸이 조이며 느려진다
  const pan = (t) => t < 0.6 ? 0.9 * Math.cos(Math.PI * t / 0.2) : -0.9;
  scales(o, 0, 0.98, sp, { rate: 3000, size: 1.5, gain: 0.17, pan });   // 등과 옆의 비늘
  scales(o, 0, 0.98, sp, { rate: 230, size: 3.3, gain: 0.52, pan });    // 배의 넓은 비늘
  const mid = buf(LEN), sub = buf(LEN), breath = buf(LEN), f1 = svf(), f2 = svf(), f3 = svf(), f4 = svf(); let ph = 0, rough = 0, grind = 0;
  hiss(breath, (t) => 1.15 * smooth(0, 0.035, t) * (1 - smooth(0.10, 0.30, t)) + 0.75 * smooth(0.55, 0.82, t) * (1 - smooth(0.88, 1.25, t)), { low: 2900, high: 7200, gain: 1.5 });
  for (let i = 0; i < mid.length; i++) {
    const t = i / SR, n = gauss(), v = sp(t); rough += (gauss() * 10 - rough) * 0.006; grind += (gauss() * 22 - grind) * 0.0024;
    // 무거운 몸이 돌바닥을 끄는 소리
    mid[i] = v * clamp(1 + 0.6 * grind, 0.1, 2.6) * (1.9 * f1(n, 340 + 260 * v, 1.1).bp + 0.75 * f2(n, 1150 + 500 * v, 0.9).bp);
    // 몸속에서 울리는 낮은 으르렁: 성대처럼 거칠게 떨린다
    const hz = 47 + 17 * bell(t, 0.16, 0.15) - 10 * t; ph += hz * (1 + 0.05 * rough) / SR;
    const saw = 2 * (ph % 1) - 1, g = smooth(0, 0.06, t) * Math.exp(-Math.max(0, t - 0.55) / 0.17) * (0.75 + 0.35 * clamp(rough, -1, 1.5));
    sub[i] = g * (2.7 * f3(Math.tanh(saw * 2), 205, 1.3).lp + 1.3 * f4(saw + 0.3 * n, 520 + 240 * bell(t, 0.18, 0.2), 2.4).bp);
  }
  // 튀어나오는 순간의 충격과, 꼬리가 마지막으로 바닥을 치는 소리
  ring(sub, 0.004, [[41, 36, 0.085], [63, 26, 0.06], [97, 14, 0.035], [180, 6, 0.018]], 1); ring(sub, 0.004, plate(3.2), 7);
  ring(sub, 0.84, [[58, 13, 0.06], [128, 8, 0.03], [290, 4, 0.014]], 1); ring(sub, 0.84, plate(2.0), 9); ring(sub, 0.847, plate(1.4), 6);
  const sides = o.map((s, c) => {
    const sg = c ? 1 : -1;
    for (let i = 0; i < s.length; i++) { const p = pan(i / SR); s[i] = 2.5 * s[i] + mid[i] * 1.0 * (1 + sg * 0.55 * p) + breath[i] * 1.9 * (1 + sg * 0.3 * p) + sub[i] * 0.32; }
    const w = room(s, 0.75, { wet: 0.34, dark: 3200, seedAt: 900 + c }); return s.map((v, i) => v + w[i]);
  });
  save('rush', sides, { drive: 1.9, peak: 0.95, tail: 0.32 });
}
