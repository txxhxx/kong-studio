/* 홈 배경. KeyKong 앱의 KeyKong/Screens/HomeScene.swift를 canvas로 옮긴 것.
   멜로지(mello)·모찌(mochi)·피트(racing-car)·바실리스크(basilisk)·퐁이(balloon)는 앱에 아직 없어 여기서 새로 그렸다.
   장면은 393×852로 그려 두고 화면을 채우게 키운다. 시각 t만으로 모든 조각의 자리가 정해진다.
   KKScene.mount(canvas) → { set(id, fallbackColor, focus, home), stop() }
   home은 성형으로 고친 값이고 모두 선택이다. 색은 #rrggbb, 그림은 "<svg …>" 글:
     scene   바탕 장면 (테마 id, 'none'이면 장면 없이 sky만). 없으면 그 테마의 장면
     sky     위에서 아래로 가는 하늘색 1~4개
     tint    장면 전체의 색조. 명암은 그대로 둔다. #rrggbbaa의 aa가 세기
     image   장면 위에 얹는 393×852 그림
     pieces  떠다니는 조각 { image, count, size, speed, move: 'fall'|'rise'|'float' }
     dark    배경이 어두워 흰 글자를 얹을지. 없으면 sky나 장면으로 정한다 */
(function () {
const W = 393, H = 852, TAU = Math.PI * 2;
let c;
const r = (i, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
const wrap = (a, b) => a - b * Math.floor(a / b);
const life = (t, i, dur) => { const v = t / dur + r(i, 9); return [v - Math.floor(v), Math.floor(v)]; };
const fade = (k, a = 0.15, b = 0.25) => Math.max(0, Math.min(1, k / a, (1 - k) / b));
const clamp = (a) => Math.max(0, Math.min(1, a));
const hex = (h, a = 1) => `rgba(${h >> 16 & 255},${h >> 8 & 255},${h & 255},${clamp(a)})`;
const white = (a) => `rgba(255,255,255,${clamp(a)})`;

function at(x, y, rot, s, body, sy = s, alpha = 1) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, sy); c.globalAlpha *= clamp(alpha); body(); c.restore();
}
const ell = (x, y, a, b, color) => { c.beginPath(); c.ellipse(x, y, Math.abs(a), Math.abs(b ?? a), 0, 0, TAU); c.fillStyle = color; c.fill(); };
const box = (x, y, w, h, rad, color) => { c.beginPath(); c.roundRect(x, y, w, h, rad); c.fillStyle = color; c.fill(); };
const path = (pts, close = true) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
const poly = (pts, color) => { path(pts); c.fillStyle = color; c.fill(); };
const stroke = (color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'; c.stroke(); };
const ring = (x, y, rad, color, width, alpha) => {
  if (rad <= 0 || alpha <= 0) return;
  c.save(); c.globalAlpha *= clamp(alpha); c.beginPath(); c.arc(x, y, rad, 0, TAU); stroke(color, width); c.restore();
};
let skyNow = null; // home.sky가 있으면 장면의 하늘색 대신 쓴다
const num = (s) => parseInt(s.slice(1, 7), 16);
function sky(...colors) {
  if (skyNow) colors = skyNow;
  const g = c.createLinearGradient(0, 0, 0, H);
  colors.forEach((h, i) => g.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, hex(h)));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function glow(x, y, rad, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, hex(color, alpha)); g.addColorStop(1, hex(color, 0));
  c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fillStyle = g; c.fill();
}
function ground(color, y, step = 8) {
  const pts = [[0, H]];
  for (let x = 0; x <= W + step; x += step) pts.push([x, y(x)]);
  pts.push([W + step, H]);
  poly(pts, color);
}
const curve = (y, step = 8) => { const pts = []; for (let x = -12; x <= W + 12; x += step) pts.push([x, y(x)]); path(pts, false); };

/* ---------- 폭죽 ---------- */
// 자리 다섯이 번갈아 쏜다. 한 발은 꼬리를 끌며 올라가 구 모양으로 터지고, 공기에 걸려 느려지다 떨어지며 반짝이고 꺼진다.
// top~low는 터지는 높이, floor는 쏘아 올리는 자리. 터질 때의 [x, 색, 밝기] 목록을 돌려준다
function fireworks(t, { top, low, floor, colors }) {
  const PERIOD = 4, RISE = 0.7, LIFE = 2.6, DRAG = 2.5, FALL = 46, lit = [];
  const reach = (k, v) => v * (1 - Math.exp(-DRAG * k)) / DRAG, drop = (k) => FALL / DRAG * (k - (1 - Math.exp(-DRAG * k)) / DRAG);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const turn = t / PERIOD + i / 5 + r(i, 40) * 0.12, n = Math.floor(turn), k = (turn - n) * PERIOD - RISE, id = i * 53 + n * 7;
    // 자리마다 화면을 다섯으로 나눠 맡아 한곳에 몰리지 않는다. 가운데에서는 제목을 가리지 않게 낮게 터진다
    const x = 30 + ([0, 3, 1, 4, 2][i] + 0.15 + r(id, 41) * 0.7) * (W - 60) / 5, high = Math.abs(x - W / 2) < 105 ? low - 22 : top, y = high + r(id, 42) * (low - high), color = colors[Math.floor(r(id, 43) * colors.length)];
    if (k < 0) { // 올라가는 불꽃: 터질 자리에 가까울수록 느려진다
      const pos = (u) => { const e = 1 - (1 - clamp(u)) ** 2; return [x + (1 - e) * (r(id, 44) - 0.5) * 50, floor + (y - floor) * e]; }, u = 1 + k / RISE;
      for (let j = 0; j < 5; j++) { c.beginPath(); c.moveTo(...pos(u - j * 0.035)); c.lineTo(...pos(u - (j + 1) * 0.035)); stroke(hex(0xFFE2A8, 0.75 * (1 - j / 5) * (1 - u * 0.5)), 1.7 - j * 0.25); }
      continue;
    }
    if (k > LIFE) continue;
    const size = 215 + r(id, 45) * 125, willow = r(id, 46) > 0.62, flash = Math.exp(-k * 9), age = k / LIFE;
    if (flash > 0.02) { glow(x, y, 120, color, 0.55 * flash); glow(x, y, 26, 0xFFFFFF, 0.95 * flash); }
    glow(x, y + drop(k), 62, color, 0.13 * (1 - age)); // 연기에 비친 빛
    lit.push([x, color, Math.exp(-k * 3)]);
    // 불꽃을 네 무리로 나눠 저마다 다른 때에 반짝이게 한다. 무리마다 꼬리 세 마디를 한 번에 그린다
    const COUNT = willow ? 84 : 112, tail = willow ? 0.2 : 0.11;
    for (let m = 0; m < 4; m++) {
      const twinkle = age > 0.5 ? 0.45 + 0.55 * Math.sin(t * (17 + m * 5) + m * 2 + i) : 1, power = (1 - age) ** (willow ? 0.75 : 0.95) * clamp(twinkle);
      if (power < 0.02) continue;
      for (let seg = 0; seg < 3; seg++) {
        const a = Math.max(0, k - seg * tail), b = Math.max(0, k - (seg + 1) * tail);
        c.beginPath();
        for (let j = m; j < COUNT; j += 4) {
          // 구의 겉면에 고르게 흩뿌린 방향
          const z = 1 - 2 * (j + 0.5) / COUNT, w = j * 2.39996 + r(id, 47) * TAU, side = Math.sqrt(1 - z * z), v = size * (0.93 + r(j, 48) * 0.14), vx = Math.cos(w) * side * v, vy = z * v;
          c.moveTo(x + reach(a, vx), y + reach(a, vy) + drop(a)); c.lineTo(x + reach(b, vx), y + reach(b, vy) + drop(b));
        }
        if (!seg) stroke(hex(color, power * 0.2), 4.5); // 불꽃 둘레의 번짐
        stroke(hex(seg || k > 0.35 ? color : 0xFFFFFF, power * [1, 0.5, 0.2][seg]), [1.7, 1.25, 0.8][seg]);
      }
    }
  }
  c.restore();
  return lit;
}

/* ---------- 작은 그림 ---------- */
function petal(color = '#fff') {
  c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-8, 3, -6, -9, 0, -9); c.bezierCurveTo(6, -9, 8, 3, 0, 9); c.fillStyle = color; c.fill();
}
function flower() {
  for (let i = 0; i < 8; i++) at(0, 0, i * Math.PI / 4, 1, () => ell(0, -10, 4.6, 8, '#fff'));
  ell(0, 0, 5.5, null, hex(0xFFC21A)); ell(-1, -1.4, 3, 2.4, hex(0xFFD75A));
}
function spark(color) {
  c.beginPath(); c.moveTo(0, -12);
  for (const [x, y, cx, cy] of [[12, 0, 1.6, -1.6], [0, 12, 1.6, 1.6], [-12, 0, -1.6, 1.6], [0, -12, -1.6, -1.6]]) c.quadraticCurveTo(cx, cy, x, y);
  c.fillStyle = color; c.fill();
}
const bolt = (color) => poly([[3, -20], [-9, 3], [-1, 3], [-4, 20], [9, -5], [1, -5]], color);
function cloud(color) {
  c.beginPath();
  for (const [x, y, a, b] of [[0, 0, 46, 16], [-18, -10, 20, 17], [10, -15, 26, 22]]) { c.moveTo(x + a, y); c.ellipse(x, y, a, b, 0, 0, TAU); }
  c.fillStyle = color; c.fill(); // 한 번에 칠해 겹친 곳이 진해지지 않는다
}
const BRICKS = [['#d8392f', '#a32a23', '#f2766d'], ['#f5c518', '#c29a0e', '#ffe27a'], ['#f2f2f2', '#c4c4c4', '#ffffff'], ['#3fa34d', '#2d7a39', '#7ccf87']];
function block([top, shade, hi]) {
  box(-15, -8, 30, 20, 2, shade); box(-15, -10, 30, 17, 2, top);
  for (const x of [-7.5, 7.5]) { box(x - 5, -15, 10, 6, 2, top); box(x - 5, -15, 10, 2.4, 1.2, hi); }
  box(-15, -10, 30, 2, 1, hi);
}
function coin() {
  ell(0, 1.6, 12, null, hex(0x9A6D08)); ell(0, 0, 12, null, hex(0xF2C230)); ell(0, 0, 9, null, hex(0xFFE48A)); ell(0, 0.8, 8, null, hex(0xF2C230));
}
function drop(s) {
  ell(0, s * 0.16, s, s * 1.12, hex(0x5FAEC2, 0.33)); ell(0, 0, s * 0.94, s * 1.05, white(0.4));
  ell(s * 0.18, s * 0.4, s * 0.6, s * 0.5, white(0.47)); ell(-s * 0.34, -s * 0.42, s * 0.22, s * 0.28, '#fff');
}
function casing() {
  box(-5.5, -12, 11, 24, 2, hex(0xB98A3A)); box(-4, -12, 3, 24, 1, hex(0xF1D690)); box(-6, 9, 12, 3, 1, hex(0x8A6425));
}
function bird(flap) {
  const ink = hex(0x1F3F8F);
  c.fillStyle = ink;
  c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -5, 14, -1); c.quadraticCurveTo(4, 6, -14, 0); c.fill();
  c.beginPath(); c.moveTo(-3, -1); c.quadraticCurveTo(-6, -14 * flap, -13, -17 * flap); c.quadraticCurveTo(3, -12 * flap, 5, 0); c.fill();
  poly([[-12, 0], [-24, -5], [-20, 1], [-24, 5]], ink);
}

const BLOSSOM = ['#ffd3df', '#ffffff'];
const PRISM = ['#7aa7ff', '#8fe3d1', '#ff9fc4'];
const FUSE = [0xFF9A3C, 0xFFE28A];

const SCENES = {
  daisy(t) {
    sky(0xFFD964, 0xFFE9A3, 0xFFF4D0);
    glow(320, 90, 210, 0xFFFFFF, 0.6 + 0.08 * Math.sin(t));
    ground(hex(0xCFE08A), (x) => 425 + 16 * Math.sin(x / 95 + 1));
    for (let i = 0; i < 15; i++) {
      const x = i * 28 + r(i) * 10, y = 418 + 16 * Math.sin(x / 95 + 1) + r(i, 1) * 14;
      at(x, y, Math.sin(t * 1.3 + i) * 0.14, 0.5, flower);
    }
    ground(hex(0xB4D06E), (x) => 476 + 13 * Math.sin(x / 95 + 3.4));
    for (let i = 0; i < 26; i++) {
      const x = (i % 13) * 32 + r(i, 2) * 14, y = 482 + (i > 12 ? 42 : 0) + r(i, 3) * 20;
      at(x, y, Math.sin(t * 1.5 + i) * 0.2, 0.62 + r(i, 4) * 0.4, flower);
    }
    for (let i = 0; i < 14; i++) at((i % 7) * 66 + 6, 590 + (i > 6 ? 200 : 0) + r(i, 5) * 40, Math.sin(t + i) * 0.2, 0.9, flower);
    for (let i = 0; i < 24; i++) {
      const y = wrap(r(i, 1) * 900 + t * (26 + r(i) * 26), 900) - 24;
      const x = wrap(r(i, 2) * W + t * 12 + Math.sin(t * 0.9 + i) * 26, W + 40) - 20, s = 0.7 + r(i, 4) * 0.6;
      at(x, y, t * (r(i, 3) - 0.5) * 2 + i, s, () => petal(i % 5 === 0 ? hex(0xFFE9A8) : '#fff'), s * (0.55 + 0.45 * Math.sin(t * 1.6 + i)));
    }
  },
  'porcelain-vase'(t) {
    sky(0xC9D9F6, 0xEDF2FC, 0xF8FAFF);
    ell(296, 176, 52, null, white(0.87));
    for (let i = 0; i < 5; i++) at(wrap(r(i) * 520 + t * (5 + i * 2), 560) - 80, 150 + i * 62, 0, 0.8 + r(i, 2) * 0.5, () => cloud(white(0.7)));
    ground(hex(0xA9BFEA), (x) => 430 - 90 * Math.abs(Math.sin(x / 88 + 1)) - 9 * Math.sin(x / 19), 6);
    ground(hex(0x7E9BDA), (x) => 462 - 62 * Math.abs(Math.sin(x / 60 + 1)) - 9 * Math.sin(x / 19), 6);
    for (let row = 0; row < 14; row++) { // 비늘 물결
      const odd = row % 2 === 1, y = 494 + row * 30 + 2 * Math.sin(t * 1.4 + row), shift = wrap(t * (odd ? 9 : -9), 48);
      for (let k = 4; k > 0; k--) {
        c.beginPath();
        for (let col = -1; col <= 9; col++) {
          const x = col * 48 + shift + (odd ? 24 : 0), rad = k * 6.6;
          c.moveTo(x - rad, y); c.arc(x, y, rad, Math.PI, TAU);
        }
        c.fillStyle = hex(k % 2 === 1 ? 0xF5F8FF : 0x5B7CC8); c.fill();
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = wrap(r(i, 1) * 520 + t * (26 + r(i) * 20), 520) - 60, y = 130 + r(i, 3) * 230 + Math.sin(t * 0.8 + i) * 14;
      at(x, y, -0.08, 0.7 + r(i, 2) * 0.6, () => bird(Math.sin(t * 6 + i * 2)));
    }
    for (let i = 0; i < 4; i++) {
      const [k, n] = life(t, i, 3.4), x = r(i, n) * W, y = 500 + r(i, n + 5) * 320;
      for (const d of [0, 0.18]) if (k > d) ring(x, y, (k - d) * 70, hex(0x1F3F8F), 1.6, (1 - k) * 0.5);
    }
  },
  lego(t) {
    sky(0x2C7FD6);
    for (let y = 14; y < H; y += 28) for (let x = 14; x < W + 10; x += 28) {
      ell(x + 1, y + 3, 9.4, null, hex(0x0A4A97, 0.5)); ell(x, y, 9, null, hex(0x3D8BE6)); ell(x, y - 0.8, 7.4, 7.2, hex(0x4C98EE));
    }
    for (let i = 0; i < 7; i++) for (let j = 0; j <= Math.floor(r(i, 3) * 3); j++) at(28 + i * 56, 560 - j * 30, 0, 1.86, () => block(BRICKS[(i * 2 + j) % 4]));
    for (let i = 0; i < 17; i++) {
      const y = wrap(r(i, 1) * 920 + t * (70 + r(i) * 60), 920) - 34;
      at(r(i, 2) * W, y, t * (r(i, 3) - 0.5) * 2.6 + i, 0.85 + r(i, 4) * 0.75, () => block(BRICKS[i % 4]));
    }
  },
  bomb(t) {
    sky(0x17151C, 0x241A1C, 0x5A2212);
    glow(196, 600, 380, 0xFF501E, 0.4 + 0.1 * Math.sin(t * 2.3));
    glow(60, 480, 170, 0xFF7A1A, 0.2 + 0.12 * Math.sin(t * 1.7));
    for (let i = 0; i < 6; i++) at(wrap(r(i) * 500 + t * (6 + i * 2), 560) - 80, 120 + i * 62, 0, 1.3, () => cloud(hex(0x0E0D11, 0.3)));
    for (let i = 0; i < 3; i++) {
      const [k, n] = life(t, i, 3.3), u = k * 2;
      if (u >= 1) continue;
      const x = 40 + r(i, n) * 313, y = 130 + r(i, n + 6) * 310, e = 1 - Math.pow(1 - u, 3);
      glow(x, y, 20 + e * 70, 0xFFB21F, (1 - u) * 0.75);
      ring(x, y, e * 78, hex(0xFF9A3C), 6 * (1 - u) + 0.5, 1 - u);
      for (let j = 0; j < 14; j++) {
        const a = j / 14 * TAU + i, d = e * (58 + r(j, n) * 46);
        ell(x + Math.cos(a) * d, y + Math.sin(a) * d + u * u * 26, 3.4 * (1 - u), null, hex(FUSE[j % 2]));
      }
    }
    const rope = (x) => 118 + 13 * Math.sin(x / 34), tip = 400 - wrap(t * 38, 440);
    if (tip > -10) {
      const pts = []; for (let x = -10; x <= tip; x += 5) pts.push([x, rope(x)]);
      path(pts, false); stroke(hex(0x8A7A66), 5);
      glow(tip, rope(tip), 36, 0xFFD36B, 1);
      const flick = Math.floor(t * 14);
      for (let j = 0; j < 12; j++) {
        const a = r(j, flick) * TAU, d = 8 + r(j, flick + 1) * 20;
        path([[tip, rope(tip)], [tip + Math.cos(a) * d, rope(tip) + Math.sin(a) * d]], false); stroke(hex(FUSE[j % 2]), 2);
      }
      ell(tip, rope(tip), 4, null, '#fff');
    }
    for (let i = 0; i < 44; i++) {
      const [k, n] = life(t, i, 3 + r(i, 7) * 2.5);
      ell(r(i, n) * W + Math.sin(k * 9 + i) * 16, 860 - k * 800, (1 + r(i, 2) * 2.4) * (1.1 - k * 0.6), null, hex(FUSE[i % 3 === 0 ? 1 : 0], fade(k, 0.1, 0.5)));
    }
  },
  'bubble-wrap'(t) {
    sky(0xBFDDF2, 0xDCECF8);
    const cell = (fn) => { let i = 0; for (let row = 0; row <= 20; row++) for (let col = 0; col <= 8; col++) fn(col * 48 + (row % 2 === 1 ? 24 : 0), 8 + row * 42, ++i); };
    cell((x, y, i) => {
      const k = life(t, i, 9)[0];
      if (k < 0.3) {
        ell(x, y, 20, null, hex(0xA9CDE8)); ell(x, y + 1.5, 17, 16.5, hex(0xC6E0F2));
        c.beginPath(); c.moveTo(x - 9, y - 4); c.quadraticCurveTo(x, y + 5, x + 10, y - 1); c.moveTo(x - 4, y + 9); c.lineTo(x + 5, y + 4); stroke(hex(0x8FBADB), 1.6);
      } else {
        const s = Math.min(1, (k - 0.3) * 9);
        ell(x + 1, y + 3, 20 * s, null, hex(0x7FB1D6, 0.5)); ell(x, y, 20 * s, null, hex(0xE9F5FD)); ell(x + 2, y + 4, 15 * s, 13 * s, hex(0xCFE5F5));
        ell(x - 7, y - 8, 5.4 * s, 4 * s, '#fff'); ell(x + 8, y + 9, 2.4 * s, 2 * s, '#fff');
      }
    });
    cell((x, y, i) => { const u = life(t, i, 9)[0] / 0.055; if (u < 1) ring(x, y, 18 + u * 20, i % 3 === 0 ? hex(0xFFA9BC) : '#fff', 3.5 * (1 - u) + 0.3, 1 - u * 0.6); });
    for (let i = 0; i < 12; i++) {
      const [k, n] = life(t, i, 5), s = 9 + r(i, 3) * 15, x = r(i, n) * W + Math.sin(k * 8 + i) * 14, y = 880 - k * 860, a = fade(k, 0.1, 0.12), pink = i % 4 === 0;
      ell(x, y, s, null, pink ? hex(0xFFC5D0, 0.45 * a) : white(0.45 * a));
      ring(x, y, s, pink ? hex(0xF7A3B5) : '#fff', 1.8, a);
      ell(x - s * 0.35, y - s * 0.4, s * 0.2, null, white(a));
    }
  },
  bullet(t) {
    sky(0x2B2F36, 0x0C0E11);
    const red = (a) => hex(0xFF3B3B, a), silver = (a) => hex(0xDFE3E8, a);
    for (let i = 0; i < 5; i++) {
      const x = wrap(i * 190 + t * 9, 950) - 330, w = 60 + r(i, 1) * 70;
      poly([[x + 300, -20], [x + 300 + w, -20], [x + w, 880], [x, 880]], i === 2 ? red(0.16) : silver(0.035 + r(i, 2) * 0.03));
    }
    for (let i = 0; i < 9; i++) {
      const x = 24 + r(i, 3) * 330, y = 50 + i * 92;
      path([[x, y], [x + 34, y], [x + 52, y + 18]], false); stroke(silver(0.12), 1.4);
      poly([[x + 4, y + 6], [x + 16, y + 6], [x + 13, y + 9], [x + 1, y + 9]], red(0.5));
    }
    for (let i = 0; i < 4; i++) {
      const [k, n] = life(t, i, 2.6 + r(i, 6)), x = 50 + r(i, n) * 293, y = 110 + r(i, n + 5) * 560, a = fade(k, 0.12, 0.2);
      const since = k - 0.4, kick = since > 0 ? Math.exp(-since * 9) : 0, gap = 13 + 22 * kick;
      for (let q = 0; q < 4; q++) at(x, y, q * Math.PI / 2, 1, () => box(-1.6, -gap - 14, 3.2, 14, 1, red(a)));
      ell(x, y, 2, null, red(a));
      const fly = (k - 0.35) / 0.05;
      if (fly > 0 && fly < 1) { const d = (1 - fly) * 420; path([[x - d * 0.5, y + d], [x - (d + 90) * 0.5, y + d + 90]], false); stroke(hex(0xFFF4D8), 3.5); }
      if (since > 0 && since < 0.07) {
        const s = 26 * (1 - since / 0.07) + 10;
        glow(x, y, s * 2.4, 0xFF8A1F, 0.7);
        at(x, y, 0.4, s / 12, () => spark(hex(0xFFE9A8)));
      }
    }
    for (let i = 0; i < 13; i++) {
      const y = wrap(r(i, 1) * 920 + t * (75 + r(i) * 70), 920) - 30;
      at(r(i, 2) * W, y, t * (r(i, 3) - 0.5) * 6 + i, 0.8 + r(i, 4) * 0.7, casing);
    }
  },
  diamond(t) {
    sky(0xDCE4F2);
    const tones = [0xBFD3FF, 0xF3CFE2, 0xCDEFE6, 0xDDE6F6, 0xC9D5EC], s = 74;
    const corner = (a, b) => [a * s + (b % 2) * s / 2 + (r(a * 7 + b, 2) - 0.5) * 26 - 40, b * s * 0.8 + (r(a * 7 + b, 3) - 0.5) * 24 - 24];
    let i = 0;
    for (let b = 0; b < 16; b++) for (let a = 0; a < 7; a++) {
      const odd = b % 2, p = corner(a, b), q = corner(a + 1, b), u = corner(a + odd, b + 1), v = corner(a + 1 + odd, b + 1);
      for (const face of [[p, q, u], [q, v, u]]) {
        const tone = tones[++i * 3 % 5], light = Math.max(0, Math.sin(t * 1.3 + (face[0][0] + face[0][1]) / 95)) * 0.8;
        const lit = (sh) => { const x = tone >> sh & 255; return Math.round(x + (255 - x) * light); };
        poly(face, `rgb(${lit(16)},${lit(8)},${lit(0)})`);
      }
    }
    const x = wrap(t * 120, 1000) - 300, g = c.createLinearGradient(x, 0, x + 170, 60);
    [[0x7AA7FF, 0], [0x7AA7FF, 0.4], [0x8FE3D1, 0.47], [0xFFE9A8, 0.47], [0xFF9FC4, 0.4], [0xFF9FC4, 0]].forEach(([h, a], n) => g.addColorStop(n / 5, hex(h, a)));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let j = 0; j < 24; j++) {
      const [k, n] = life(t, j, 1.8 + r(j, 7) * 1.6), px = r(j, n) * W, py = 90 + r(j, n + 3) * 740, z = Math.sin(k * Math.PI) * (0.7 + r(j, 5) * 1.5);
      glow(px, py, 20 * z + 1, j % 3 === 0 ? 0x7AA7FF : 0xFFFFFF, 0.7);
      at(px, py, k * 1.4, z, () => spark(j % 4 === 0 ? PRISM[j / 4 % 3] : '#fff'));
    }
  },
  glass(t) {
    sky(0xA5D8E3, 0xCDE9EE, 0xEAF2EE);
    glow(80, 200, 190, 0xFFC2D2, 0.58); glow(330, 420, 200, 0xFFFFFF, 0.58); glow(300, 140, 120, 0x8FD3B8, 0.46);
    for (let i = 0; i < 70; i++) at(r(i) * W, r(i, 1) * H, 0, 1, () => drop(2 + r(i, 2) * 7));
    for (let i = 0; i < 11; i++) {
      const [k, n] = life(t, i, 5 + r(i, 7) * 4), x = 12 + r(i, n) * 369, y = -30 + k * k * (3 - 2 * k) * 920 + Math.sin(k * 20 + i) * 10, s = 9 + r(i, 3) * 8;
      const g = c.createLinearGradient(0, y - 130, 0, y); g.addColorStop(0, white(0)); g.addColorStop(1, white(0.53));
      box(x - s / 2, y - 130, s, 130, s / 2, g);
      at(x, y, 0, 1, () => drop(s));
    }
    for (let i = 0; i < 13; i++) {
      const y = wrap(r(i, 1) * 900 + t * (24 + r(i) * 22), 900) - 20, x = wrap(r(i, 2) * W - t * 9 + Math.sin(t + i) * 22, W + 40) - 20, s = 0.8 + r(i, 4) * 0.6;
      at(x, y, t * 0.7 + i, s, () => petal(BLOSSOM[i % 2]), s * (0.6 + 0.4 * Math.sin(t * 1.4 + i)));
    }
    for (let i = 0; i < 3; i++) {
      const [k, n] = life(t, i, 3);
      for (const d of [0, 0.2]) if (k > d) ring(r(i, n) * W, 130 + r(i, n + 4) * 380, (k - d) * 80, '#fff', 2.4, (1 - k) * 0.9);
    }
  },
  goldbar(t) {
    sky(0x2C6A4C, 0x1F4A36, 0x163627);
    glow(196, 290, 300, 0x7CC08B, 0.36);
    for (let row = 0; row < 20; row++) for (let x = row % 2 === 1 ? 22 : 0; x < W + 20; x += 44) {
      const y = row * 44; poly([[x, y - 9], [x + 6, y], [x, y + 9], [x - 6, y]], hex(0xFFE48A, 0.12));
    }
    at(196, 285, t * 0.12, 1, () => { for (let i = 0; i < 12; i++) at(0, 0, i * Math.PI / 6, 1, () => poly([[0, 0], [-48, -620], [48, -620]], hex(0xFFE48A, 0.09))); });
    const bar = (x, y) => {
      poly([[x - 34, y + 16], [x + 34, y + 16], [x + 26, y - 14], [x - 26, y - 14]], hex(0xD9A421));
      poly([[x - 26, y - 14], [x + 26, y - 14], [x + 21, y - 20], [x - 21, y - 20]], hex(0xFFF0B3));
      poly([[x - 25, y + 10], [x + 25, y + 10], [x + 20, y - 8], [x - 20, y - 8]], hex(0xF2C230));
    };
    [4, 3, 2].forEach((count, row) => { for (let i = 0; i < count; i++) { const x = i * 70 + row * 35 - 34, y = 548 - row * 34; bar(x, y); bar(W - x, y); } });
    for (let i = 0; i < 22; i++) {
      const y = wrap(r(i, 1) * 920 + t * (80 + r(i) * 70), 920) - 30, s = 0.8 + r(i, 4) * 0.6;
      at(r(i, 2) * W, y, 0.2, s * (0.14 + 0.86 * Math.abs(Math.cos(t * 3 + i))), coin, s);
    }
    for (let i = 0; i < 12; i++) { const [k, n] = life(t, i, 2); at(r(i, n) * W, 100 + r(i, n + 3) * 450, k, Math.sin(k * Math.PI) * 1.2, () => spark(hex(0xFFF6D2))); }
  },
  lightning(t) {
    sky(0x2B2157, 0x4A3B8C, 0x6A56B8);
    for (let i = 0; i < 3; i++) {
      const [k, n] = life(t, i, 2.9), x = 40 + r(i, n) * 313;
      if (k >= 0.3) continue;
      const a = k < 0.05 ? k / 0.05 : 1 - (k - 0.05) / 0.25; // 번쩍임은 줄기 둘레에만. 화면 전체를 깜빡이지 않는다
      glow(x, 210, 210, 0xFFE97A, a * 0.37);
      const pts = [[x, 150]];
      for (let j = 1; j < 9; j++) pts.push([x + (r(j, n + i) - 0.5) * 58, 150 + j * 42]);
      const f = pts[4];
      for (const [width, color] of [[11, hex(0xFFD60A, 0.4 * a)], [4, hex(0xFFF9D6, a)]]) {
        path(pts, false); stroke(color, width);
        path([f, [f[0] + 34, f[1] + 34], [f[0] + 28, f[1] + 76]], false); stroke(color, width);
      }
    }
    for (let i = 0; i < 7; i++) at(wrap(r(i) * 560 + t * (7 + i * 2), 580) - 90, 112 + (i % 4) * 26, 0, 1.25 + r(i, 2) * 0.5, () => cloud(hex([0x8C7BD6, 0x7767C4, 0xA596E6][i % 3])));
    for (let i = 0; i < 6; i++) at(wrap(r(i, 5) * 560 - t * (6 + i * 2), 580) - 90, 520 + (i % 3) * 26, 0, 1.5, () => cloud(hex(i % 2 === 0 ? 0x8675D0 : 0x9788DE)));
    for (let i = 0; i < 19; i++) {
      const y = wrap(r(i, 1) * 900 + t * (46 + r(i) * 44), 900) - 26;
      at(r(i, 2) * W + Math.sin(t + i) * 12, y, 0.2 + Math.sin(t * 2 + i) * 0.3, 0.5 + r(i, 4) * 0.55, () => bolt(hex(i % 4 === 0 ? 0xFFF6C2 : 0xFFD60A)));
    }
    for (let i = 0; i < 18; i++) { const [k, n] = life(t, i, 1.4); ell(r(i, n) * W, 150 + r(i, n + 2) * 400 + k * 22, 2.4 * (1 - k) + 0.4, null, hex(0xFFF27A, 1 - k)); }
  },
  // 멜로지 — 라벤더 하늘에 말랑한 미니 키캡이 둥실 떠오른다 (앱에는 아직 없는 장면)
  mello(t) {
    sky(0xD9CBF2, 0xEBDFF6, 0xF8F1FB);
    glow(310, 130, 200, 0xFFFFFF, 0.7);
    ground(hex(0xD5C3EE), (x) => 450 + 18 * Math.sin(x / 70 + 1));
    ground(hex(0xC7B0E8), (x) => 505 + 14 * Math.sin(x / 60 + 3));
    for (let i = 0; i < 5; i++) at(wrap(r(i) * 520 + t * (6 + i * 2), 560) - 80, 140 + i * 66, 0, 0.8 + r(i, 2) * 0.5, () => cloud(white(0.75)));
    const flavors = [['#d9c6fa', '#a98ad9'], ['#ffd0dc', '#e38aa4'], ['#c9e6fb', '#7fb4da'], ['#fff0b8', '#ddbd55']];
    for (let i = 0; i < 18; i++) {
      const y = 880 - wrap(r(i, 1) * 920 + t * (18 + r(i) * 22), 920), x = r(i, 2) * W + Math.sin(t * 0.9 + i) * 14, [top, deep] = flavors[i % 4];
      const squash = 1 + 0.08 * Math.sin(t * 2.4 + i), s = 0.6 + r(i, 4) * 0.6;
      at(x, y, Math.sin(t * 0.7 + i) * 0.3, s * squash, () => { box(-17, -12, 34, 30, 11, deep); box(-17, -17, 34, 29, 11, top); box(-11, -14, 22, 17, 8, white(0.65)); }, s / squash);
    }
  },
  // 모찌 — 쌀가루가 흩날리는 따뜻한 부엌, 딸기 찹쌀떡이 내려앉는다 (앱에는 아직 없는 장면)
  mochi(t) {
    sky(0xFFD9DF, 0xFFEDE8, 0xFFF9F3);
    glow(80, 120, 220, 0xFFFFFF, 0.7);
    ground(hex(0xFBE4DF), (x) => 455 + 20 * Math.sin(x / 80));
    ground(hex(0xFFFBF7), (x) => 515 + 12 * Math.sin(x / 55 + 2));
    for (let i = 0; i < 9; i++) {
      const x = i * 50 - 6 + r(i) * 18, y = 540 + (i % 2) * 40, s = 1 + r(i, 2) * 0.4, b = 1 + 0.05 * Math.sin(t * 2 + i);
      at(x, y, 0, s * b, () => { ell(0, 6, 24, 9, hex(0xE9C9C4, 0.5)); ell(0, -12, 7, 9, hex(0xD5303F)); ell(0, 0, 23, 14, '#fff'); ell(-8, -5, 8, 4, hex(0xFFF1EE)); }, s / b);
    }
    for (let i = 0; i < 60; i++) {
      const y = wrap(r(i, 1) * 900 + t * (12 + r(i) * 20), 900) - 20, x = wrap(r(i, 2) * W + Math.sin(t * 0.6 + i) * 24, W);
      ell(x, y, 1.2 + r(i, 3) * 2.8, null, white(0.55 + 0.4 * r(i, 4)));
    }
  },
  // 피트 — 결승을 마친 밤의 서킷. 하늘에는 폭죽이 터지고, 노면에는 후미등과 전조등의 잔광이 흐른다 (앱에는 아직 없는 장면)
  'racing-car'(t) {
    const HY = 392; // 노면이 시작되는 높이
    sky(0x08090B, 0x121317, 0x0A0B0D);
    // 천장에서 떨어지는 긴 조명 하나
    glow(196, 40, 330, 0xDCE3EE, 0.16);
    const lit = fireworks(t, { top: 56, low: 168, floor: HY, colors: [0xFFC24A, 0xFF3B3B, 0xFFD98A, 0xEAF0FF, 0x5AA2FF, 0xFFC24A, 0xB06BFF, 0x4FE07A] });
    const g = c.createLinearGradient(0, HY - 60, 0, H);
    g.addColorStop(0, hex(0x0B0C0E, 0)); g.addColorStop(0.16, hex(0x17191D)); g.addColorStop(1, hex(0x060708));
    c.fillStyle = g; c.fillRect(0, HY - 60, W, H - HY + 60);
    glow(330, HY, 210, 0xE10A17, 0.2);
    for (const [x, color, a] of lit) glow(x, HY + 30, 150, color, 0.16 * a); // 노면에 비친 폭죽
    // 장노출 잔광: 오른쪽 소실점에서 왼쪽 앞으로 휘어 나오는 가는 선 다발
    const trail = (i, side) => {
      const u = r(i, side), sway = Math.sin(t * 0.25 + i) * 3, x1 = side ? 60 + u * 420 : -330 + u * 300, y1 = H + 30;
      c.beginPath(); c.moveTo(332, HY); c.bezierCurveTo(250 - u * 40, HY + 6 + u * 10, side ? 190 + u * 80 : 40 - u * 60, HY + 70 + u * 60 + sway, x1, y1);
      return u;
    };
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const side = i % 2, u = trail(i, side), color = side ? 0xE8EBF0 : 0xFF1A26;
      c.setLineDash([]); stroke(hex(color, 0.05 + u * 0.09), 0.7 + u * 0.8);
      // 선 위를 미끄러지는 밝은 구간
      c.setLineDash([120 + u * 160, 900]); c.lineDashOffset = side ? wrap(t * (150 + u * 120) + i * 137, 1020) : 1020 - wrap(t * (170 + u * 120) + i * 137, 1020);
      stroke(hex(color, 0.16), 5); stroke(hex(color, 0.75), 1 + u * 0.7);
    }
    c.setLineDash([]); c.restore();
    // 지평선의 가는 빛
    const l = c.createLinearGradient(0, 0, W, 0);
    l.addColorStop(0, white(0)); l.addColorStop(0.84, white(0.5)); l.addColorStop(1, white(0.05));
    c.fillStyle = l; c.fillRect(0, HY - 0.5, W, 1);
  },
  // 바실리스크 — 물 밑의 석실. 아치 창으로 초록빛이 내려오고, 거대한 뱀의 몸통이 천천히 미끄러져 간다 (앱에는 아직 없는 장면)
  basilisk(t) {
    sky(0x0A2B1D, 0x0C3524, 0x051710);
    // 아치 창 셋과 그 사이의 돌기둥
    for (let i = 0; i < 3; i++) {
      const x = 196 + (i - 1) * 138, g = c.createLinearGradient(0, 60, 0, 440);
      g.addColorStop(0, hex(0x58C895, 0.42 + 0.05 * Math.sin(t * 0.6 + i))); g.addColorStop(1, hex(0x1B6B47, 0.1));
      c.beginPath(); c.moveTo(x - 46, 440); c.lineTo(x - 46, 170); c.quadraticCurveTo(x - 44, 98, x, 62); c.quadraticCurveTo(x + 44, 98, x + 46, 170); c.lineTo(x + 46, 440); c.closePath();
      c.fillStyle = g; c.fill(); stroke(hex(0xC9D6CF, 0.2), 2);
      path([[x, 62], [x, 440]], false); stroke(hex(0x051710, 0.45), 3);
      path([[x - 46, 236], [x + 46, 236]], false); stroke(hex(0x051710, 0.45), 3);
    }
    // 창에서 비스듬히 내려오는 물결빛
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = 20 + i * 92 + Math.sin(t * 0.3 + i * 2) * 16, w = 22 + r(i) * 26;
      poly([[x, -10], [x + w, -10], [x + w - 70, 620], [x - 130, 620]], hex(0x6FE0AC, 0.05 + 0.025 * Math.sin(t * 0.8 + i * 1.7)));
    }
    c.restore();
    // 몸통: 앞에 있을수록 굵고 밝다. 비늘이 몸을 따라 흐른다
    [[452, 27, 0.55, 1, 0.5], [548, 36, 0.75, -1, 2.4], [672, 48, 1, 1, 4.1]].forEach(([base, R0, lum, dir, ph]) => {
      const y = (x) => base + 20 * Math.sin(x / 62 + ph + t * 0.35 * dir);
      c.lineCap = 'round';
      curve((x) => y(x) + 5); stroke(hex(0x020A06, 0.75), R0 * 2 + 8);
      curve(y); stroke(hex(0x0A3A24), R0 * 2);
      curve((x) => y(x) - R0 * 0.28); stroke(hex(0x14593A, 0.8 * lum), R0 * 1.2);
      const step = R0 * 0.4, n = Math.ceil((W + 60) / step), move = wrap(t * 11 * dir, step * 2);
      for (let j = -4; j <= 3; j++) for (let i = -1; i <= n; i += 2) {
        const x = i * step + (j & 1 ? step : 0) + move - 30, lift = Math.sin(j * 0.34), slope = Math.atan(20 / 62 * Math.cos(x / 62 + ph + t * 0.35 * dir)), h = step * 0.84 * Math.cos(j * 0.34);
        at(x, y(x) + lift * R0 * 0.98, slope, 1, () => { path([[0, -h], [step * 0.86, 0], [0, h], [-step * 0.86, 0]]); c.fillStyle = hex(0x2A8F5E, lum * (0.42 - j * 0.09)); c.fill(); stroke(hex(0xD5E2DB, 0.13 * lum), 0.8); });
      }
    });
    // 떠오르는 초록 먼지
    for (let i = 0; i < 34; i++) {
      const y = H + 10 - wrap(r(i, 1) * 900 + t * (9 + r(i) * 16), 880), x = r(i, 2) * W + Math.sin(t * 0.5 + i) * 14, s = 0.8 + r(i, 3) * 1.7, a = 0.35 + 0.35 * Math.sin(t * 1.3 + i * 2);
      glow(x, y, s * 6, 0x7DFFB8, a * 0.4); ell(x, y, s, null, hex(0xCFFFE5, a));
    }
  },
  // 퐁이 — 뭉게구름이 흐르는 맑은 하늘로 풍선이 둥실 떠오른다 (앱에는 아직 없는 장면)
  balloon(t) {
    sky(0x9FD2FA, 0xD6ECFD, 0xF6FAFF);
    glow(320, 90, 200, 0xFFFFFF, 0.8);
    for (let i = 0; i < 6; i++) {
      const x = wrap(r(i, 1) * 560 + t * (5 + r(i) * 8), 560) - 80, y = 70 + i * 112 + r(i, 2) * 40, s = 0.7 + r(i, 3) * 0.7;
      at(x, y, 0, s, () => { ell(0, 0, 46, 18, white(0.8)); ell(-18, -10, 24, 19, white(0.8)); ell(12, -16, 27, 23, white(0.8)); });
    }
    const colors = [0xE8232A, 0xFFCC14, 0x1FAE4B, 0x1763D6, 0xFFFFFF];
    for (let i = 0; i < 14; i++) {
      const y = 940 - wrap(r(i, 4) * 1000 + t * (16 + r(i, 5) * 22), 1000), x = r(i, 6) * W + Math.sin(t * 0.8 + i) * 14;
      at(x, y, Math.sin(t * 0.9 + i) * 0.1, 0.6 + r(i, 7) * 0.6, () => {
        path([[0, 27], [-5, 36], [4, 45], [-2, 56]], false); stroke(hex(0x1763D6, 0.6), 1.4); ell(0, 0, 19, 23, hex(colors[i % 5])); poly([[-4, 21], [4, 21], [6, 28], [-6, 28]], hex(colors[i % 5])); ell(-7, -9, 4, 8, white(0.6));
      });
    }
  },
};

// 배경이 어두워 위에 흰 글자를 얹어야 하는 장면
const DARK = ['lego', 'bomb', 'goldbar', 'lightning', 'bullet', 'racing-car', 'basilisk'];

// SVG 글을 한 번만 그려 두고 다시 쓴다. 다 읽기 전에는 null
const SPRITES = new Map();
function sprite(svg, w, h) {
  const key = `${w}x${h}${svg}`;
  if (!SPRITES.has(key)) {
    if (SPRITES.size > 20) SPRITES.delete(SPRITES.keys().next().value);
    SPRITES.set(key, null);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
      const k = Math.min(cv.width / (img.naturalWidth || w), cv.height / (img.naturalHeight || h)), iw = (img.naturalWidth || w) * k, ih = (img.naturalHeight || h) * k;
      cv.getContext('2d').drawImage(img, (cv.width - iw) / 2, (cv.height - ih) / 2, iw, ih);
      SPRITES.set(key, cv);
    };
    img.src = 'data:image/svg+xml,' + encodeURIComponent(/\sxmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
  }
  return SPRITES.get(key);
}
function decorate(home, t) {
  if (home.tint) {
    c.save(); c.globalCompositeOperation = 'color'; c.globalAlpha = home.tint.length > 7 ? parseInt(home.tint.slice(7), 16) / 255 : 1;
    c.fillStyle = home.tint.slice(0, 7); c.fillRect(0, 0, W, H); c.restore();
  }
  const back = home.image && sprite(home.image, W, H);
  if (back) c.drawImage(back, 0, 0, W, H);
  const p = home.pieces;
  if (!p?.image) return;
  const size = p.size ?? 36, speed = p.speed ?? 30, art = sprite(p.image, Math.round(size), Math.round(size));
  if (!art) return;
  const span = H + size * 4;
  for (let i = 0; i < (p.count ?? 16); i++) {
    const go = p.move === 'float' ? 0 : t * speed * (0.7 + r(i) * 0.6), way = wrap(r(i, 1) * span + go, span) - size * 2;
    const y = (p.move === 'rise' ? H - way : way) + (p.move === 'float' ? Math.sin(t * 0.8 + i) * 12 : 0);
    at(r(i, 2) * W + Math.sin(t * 0.9 + i) * 14, y, Math.sin(t * 0.7 + i) * 0.35, 0.65 + r(i, 4) * 0.7, () => c.drawImage(art, -size / 2, -size / 2, size, size));
  }
}
const sceneOf = (id, home) => home?.scene || id;
// 위에 흰 글자를 얹어야 하는 배경인지. 정할 근거가 없으면 null
function isDark(id, home) {
  if (typeof home?.dark === 'boolean') return home.dark;
  if (home?.sky) return home.sky.reduce((sum, s) => { const n = num(s); return sum + (n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; }, 0) / home.sky.length < 120;
  return SCENES[sceneOf(id, home)] ? DARK.includes(sceneOf(id, home)) : null;
}

function mount(canvas) {
  const g = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let now, prev, focus, reveal = 1, time = 6, last = 0, drawn = 0, raf = 0;
  const paint = ({ id, color, home }, scale, left) => { // now·prev는 { key, id, color, home }
    const name = sceneOf(id, home), t = still.matches ? 8.2 : time;
    g.save(); g.translate(left, 0); g.scale(scale, scale); c = g;
    skyNow = home?.sky?.map(num) || null;
    if (SCENES[name]) SCENES[name](t);
    else if (skyNow) sky();
    else { g.fillStyle = color || '#f9f9f9'; g.fillRect(0, 0, W, H); }
    skyNow = null;
    if (home) decorate(home, t);
    g.restore();
  };
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    if (document.hidden || ms - drawn < 33) return; // 30fps면 떠다니는 조각에 충분하다
    drawn = ms;
    const dt = Math.min(Math.max((ms - last) / 1000, 0), 0.1); last = ms;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !now) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!still.matches) { time += dt; reveal = Math.min(1, reveal + dt / 0.75); } else reveal = 1;
    const scale = Math.max(w / W, h / H), left = (w - W * scale) / 2;
    const fx = focus?.x ?? w / 2, fy = focus?.y ?? h * 0.3;
    if (reveal < 1) {
      paint(prev, scale, left);
      const rad = (1 - Math.pow(1 - reveal, 3)) * Math.hypot(Math.max(fx, w - fx), Math.max(fy, h - fy));
      g.save(); g.beginPath(); g.arc(fx, fy, rad, 0, TAU); g.clip(); paint(now, scale, left); g.restore();
      g.beginPath(); g.arc(fx, fy, rad, 0, TAU); g.strokeStyle = white(0.8 * (1 - reveal)); g.lineWidth = 1 + 7 * (1 - reveal); g.stroke();
    } else paint(now, scale, left);
    // 마스코트 뒤를 밝혀 배경에 묻히지 않게 한다
    c = g; glow(fx, fy, 150, 0xFFFFFF, isDark(now.id, now.home) ? 0.22 : 0.5);
  }
  raf = requestAnimationFrame(frame);
  return {
    set(id, color, nextFocus, home) {
      focus = nextFocus || focus;
      const text = home ? JSON.stringify(home) : '', key = id + text;
      if (now?.key === key) { now.color = color; return; }
      if (now) { prev = now; reveal = 0; }
      now = { key, id, color, home: text ? JSON.parse(text) : null }; // 테마의 값은 제자리에서 바뀌므로 복사해 둔다
    },
    stop() { cancelAnimationFrame(raf); },
  };
}

// 정한 시각의 배경 한 장을 그린다 (영상 만들기: film.js). 밝은 자리는 (fx, fy)
function draw(g, { id, color, home }, t, w, h, fx, fy) {
  const scale = Math.max(w / W, h / H);
  g.save(); g.translate((w - W * scale) / 2, 0); g.scale(scale, scale); c = g;
  const name = sceneOf(id, home);
  skyNow = home?.sky?.map(num) || null;
  if (SCENES[name]) SCENES[name](t);
  else if (skyNow) sky();
  else { g.fillStyle = color || '#f9f9f9'; g.fillRect(0, 0, W, H); }
  skyNow = null;
  if (home) decorate(home, t);
  g.restore();
  c = g; glow(fx, fy, 150, 0xFFFFFF, isDark(id, home) ? 0.22 : 0.5);
}

window.KKScene = { mount, draw, has: (id) => !!SCENES[id], isDark };
})();
