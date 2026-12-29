/* 폭탄콩 · "Short Fuse" — 검게 그을린 강철 키, 판 아래의 옅은 잿불, 붉은 기폭 버튼
   몸: 거친 결의 무쇠 구체 / 포인트 소품: 불붙은 삼베 도화선
   효과: 친 키가 하얗게 달아올랐다 식고, 불덩이가 터지며 열이 옆 키로 번진다. 리턴은 기폭 장치다
   원본은 앱이다(Shared/Keyboard의 BombFX·Kaboom, KeyTheme·SoundEngine의 bomb). 여기 수치는 앱에서 옮긴 것이라
   스튜디오의 시간 한도(KKThemes.RULES)를 넘는다. 고칠 때는 앱을 먼저 고친다 */
{
// CSS의 cubic-bezier를 canvas에서 쓰려고 푼 것 (x로 t를 찾아 y를 돌려준다)
const bezier = (x1, y1, x2, y2) => (x) => {
  const at = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (at(mid, x1, x2) < x) lo = mid; else hi = mid; }
  return at(lo, y1, y2);
};
const EASE = bezier(0.16, 0, 1, 1), FADE = bezier(0.42, 0, 0.58, 1), BURN = bezier(0.4, 0, 0.8, 1), SPARK = bezier(0.1, 0.7, 0.3, 1);
// 키프레임 [프레임, 값] 사이를 이징으로 잇는다
const key = (f, curve, ...k) => {
  const i = k.findIndex(([at]) => at > f);
  if (i < 0) return k[k.length - 1][1];
  if (i === 0) return k[0][1];
  const [a, b] = [k[i - 1], k[i]];
  return a[1] + (b[1] - a[1]) * curve((f - a[0]) / (b[0] - a[0]));
};

// 불덩이 (400×400 좌표, 24프레임)
const STREAKS = [
  [218, 198.7, 349.6, 189.5], [215.6, 209, 345.6, 283.9], [213.6, 211.8, 340.4, 322], [204.7, 217.4, 241.3, 353.5],
  [201.3, 218, 212.4, 376.6], [191, 215.6, 125.1, 330], [188.2, 213.6, 89.8, 326.8], [182.6, 204.7, 20.4, 248.3],
  [182, 201.3, 41.4, 211.1], [184.4, 191, 46.6, 111.6], [186.4, 188.2, 86.8, 101.6], [195.3, 182.6, 156.4, 37.8],
  [198.7, 182, 187, 14.5], [209, 184.4, 279.4, 62.2], [211.8, 186.4, 316.1, 66.4], [217.4, 195.3, 344.9, 161],
];
const FIREBALL = [[0, 'rgb(255,246,220)'], [0.25, 'rgba(255,210,122,.938)'], [0.55, 'rgba(255,138,42,.862)'], [0.6, 'rgba(247,122,39,.85)'],
  [0.8, 'rgba(217,56,26,.45)'], [0.85, 'rgba(193,47,21,.35)'], [1, 'rgba(122,20,8,0)']];
const CORE = [[0, 'rgb(255,255,255)'], [0.55, 'rgba(255,247,221,.9)'], [1, 'rgba(255,241,194,0)']];

function disc(g, radius, scale, alpha, stops) {
  if (alpha <= 0) return;
  g.save(); g.globalAlpha = alpha; g.scale(scale, scale);
  const fill = g.createRadialGradient(0, 0, 0, 0, 0, radius);
  stops.forEach(([at, c]) => fill.addColorStop(at, c));
  g.fillStyle = fill; g.beginPath(); g.arc(0, 0, radius, 0, Math.PI * 2); g.fill(); g.restore();
}
function kaboomFrame(g, f) {
  for (const [from, width, scale, color] of [[3, 3, 2.8, 'rgb(255,179,90)'], [1, 5, 3.3, '#fff']]) {
    const s = key(f, EASE, [from, 0.2], [from + 12, scale]);
    g.save(); g.globalAlpha = key(f, FADE, [0, 0], [from, 0.9], [from + 12, 0]); g.scale(s, s);
    g.strokeStyle = color; g.lineWidth = key(f, EASE, [from, width], [from + 12, 0.5]);
    g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  disc(g, 120, key(f, EASE, [0, 0.1], [6, 0.92], [23, 1.18]), key(f, BURN, [0, 1], [5, 1], [21, 0]), FIREBALL);
  disc(g, 60, key(f, EASE, [0, 0.15], [3, 1.3], [8, 0.7]), key(f, FADE, [0, 1], [3, 1], [9, 0]), CORE);
  for (let i = STREAKS.length - 1; i >= 0; i--) {
    const [x0, y0, x1, y1] = STREAKS[i], late = i % 3;
    const tail = key(f, EASE, [1 + late * 0.5, 0], [13 + late, 1]), head = key(f, EASE, [0, 0], [8 + late, 1]);
    if (head <= tail) continue;
    g.strokeStyle = i % 2 === 0 ? 'rgb(255,195,90)' : 'rgb(255,244,214)';
    g.lineWidth = key(f, EASE, [0, i % 2 === 0 ? 3 : 4], [12, 1]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0 + (x1 - x0) * tail - 200, y0 + (y1 - y0) * tail - 200); g.lineTo(x0 + (x1 - x0) * head - 200, y0 + (y1 - y0) * head - 200); g.stroke();
  }
}

KKThemes.register({
  id: 'bomb',
  released: '2026-12-24',
  name: 'Short Fuse',
  fxNames: ['Mini blasts', 'Chain reaction'],
  character: {
    name: '폭탄콩', en: 'Boomi', label: '도화선 폭탄', rarity: '일반', art: 'assets/bomb.png',
    material: '결이 거친 무쇠 구체, 포인트 소품은 불붙은 삼베 도화선 하나',
    prompt: 'A small cute creature whose whole body is a single round cast-iron bomb, made of matte dark iron with fine pitted texture. One-piece rounded silhouette, slightly asymmetric, no separate head. Two tiny glossy dark brown bead eyes, a tiny simple smile. No limbs. One small accent: a lit twisted hemp fuse with a tiny spark. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#121116',
    '--kk-board-image': 'radial-gradient(120% 70% at 50% 115%, rgba(255, 98, 36, 0.16), rgba(255, 98, 36, 0) 60%), linear-gradient(180deg, #17161c, #100f13)',
    '--kk-key': 'linear-gradient(180deg, #2c2b33 0%, #24232a 100%)',
    '--kk-key-fg': '#ece6e0',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.07), inset 0 -1px 0 rgba(0,0,0,.4), 0 1px 0 #050506, 0 2px 4px rgba(0,0,0,.35)',
    '--kk-mod': 'linear-gradient(180deg, #3a3942, #313038)',
    '--kk-mod-fg': '#d9d2cb',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.08), 0 1px 0 #050506, 0 2px 4px rgba(0,0,0,.35)',
    '--kk-ret': 'radial-gradient(90% 120% at 50% 0%, #ce3c00 0%, #d43116 55%, #a8230f 100%)',
    '--kk-ret-fg': '#fff6ef',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,210,180,.45), inset 0 -2px 0 rgba(90,14,4,.55), 0 1px 0 #050506, 0 0 14px rgba(255,80,30,.28)',
    '--kk-radius': '7px',
    '--kk-pop': '#2f2e36',
    '--kk-bar-fg': '#ece6e0',
    '--kk-bar-div': 'rgba(236, 230, 224, 0.12)',
    '--kk-icon': '#a39b94',
    '--kk-accent': '#ff7a2f',
  },
  callout: '#ff9a3c',
  press: '#ffb21f',
  noPress: true, // 달아오른 키가 누른 키의 빛을 대신한다
  // 빛은 덧칠하지 않고 더한다
  extraCss: `:theme .kk-key.ret { font-weight: 600; }
:theme .kk-fx { mix-blend-mode: plus-lighter; }
:theme .kk-fx canvas { display: block; width: 100%; height: 100%; }
:theme .kk-fx .heat { border-radius: var(--kk-radius); background: radial-gradient(75% 95% at 50% 55%, rgba(255,190,110,.75) 0%, rgba(255,110,40,.5) 45%, rgba(200,40,10,.18) 80%, rgba(200,40,10,0) 100%); box-shadow: 0 0 14px 1px rgba(255,96,30,.45), inset 0 0 0 1px rgba(255,150,80,.35); }
:theme .kk-fx .heat b { position: absolute; inset: 2px; border-radius: var(--kk-radius); background: radial-gradient(60% 70% at 50% 55%, rgba(255,252,240,.95) 0%, rgba(255,220,150,.6) 45%, rgba(255,180,90,0) 100%); }
:theme .kk-fx .streak { border-radius: 1px; background: linear-gradient(90deg, rgba(255,190,100,0), rgba(255,190,100,.9) 55%, #fffbe8); box-shadow: 0 0 4px rgba(255,150,60,.8); }
:theme .kk-fx .ember { border-radius: 50%; background: #ffd18a; box-shadow: 0 0 4px 1px rgba(255,120,40,.9); }
:theme .kk-fx .hotflash { background: radial-gradient(90% 70% at 80% 90%, rgba(255,236,200,.55), rgba(255,120,40,.12) 60%, rgba(255,120,40,0) 100%); }`,

  fx: ({ spawn, R, rectOf, keys, kk }) => {
    // 한 조각 안의 canvas에 시간에 따라 그린다. 조각이 지워지면 멈춘다
    function draw(x, y, w, h, ms, paint, uncapped = false) {
      const n = spawn(x, y, { w, h, html: '<canvas></canvas>', uncapped }, [{ opacity: 1 }, { opacity: 1 }], { duration: ms, easing: 'linear' });
      if (!n) return false;
      const c = n.firstChild, d = window.devicePixelRatio || 1;
      c.width = w * d; c.height = h * d;
      const g = c.getContext('2d'), start = performance.now();
      const step = () => {
        if (!n.isConnected) return;
        g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
        g.translate(w / 2, h / 2);
        paint(g, Math.min(1, (performance.now() - start) / ms));
        requestAnimationFrame(step);
      };
      step();
      return true;
    }
    // 떠 있는 불덩이는 동시에 4개까지
    let kabooms = [];
    function kaboom(x, y, size) {
      const now = performance.now();
      kabooms = kabooms.filter((end) => end > now);
      if (kabooms.length >= 4) return;
      if (draw(x, y, size, size, 800, (g, p) => { g.scale(size / 400, size / 400); kaboomFrame(g, p * 24); }, true)) kabooms.push(now + 800);
    }
    // 충격파 고리: 늘어나도 선 두께는 1.5 그대로
    function hotRing(x, y, size, [sx0, sy0], [sx1, sy1], ms) {
      draw(x, y, size * sx1 + 28, size * sy1 + 28, ms, (g, p) => {
        const e = SPARK(p);
        g.globalAlpha = 1 - e;
        g.shadowColor = 'rgba(255,130,50,.8)'; g.shadowBlur = 10;
        g.strokeStyle = 'rgba(255,236,210,.9)'; g.lineWidth = 1.5;
        g.beginPath(); g.ellipse(0, 0, (size / 2) * (sx0 + (sx1 - sx0) * e), (size / 2) * (sy0 + (sy1 - sy0) * e), 0, 0, Math.PI * 2); g.stroke();
      });
    }
    // 하얗게 달아올랐다가 호박색, 잿불로 식는 키. 하얀 심은 0.2초 만에 사라진다
    function heat(q, s = 1, delay = 0) {
      const n = spawn(q.cx, q.cy, { cls: 'heat', w: q.w + 2, h: q.h + 2, html: '<b></b>' },
        [{ opacity: 0.9 * s }, { opacity: 0.75 * s, offset: 0.25 }, { opacity: 0 }], { duration: 760, delay, easing: 'cubic-bezier(.2,.6,.3,1)' });
      if (n) n.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay, easing: 'ease-out', fill: 'both' });
    }
    // 제 방향으로 뻗는 가는 불줄기
    function sparks(q, n, reach, from = 0, to = Math.PI * 2) {
      for (let i = 0; i < n; i++) {
        const a = from + (to - from) * ((i + R(0.1, 0.9)) / n), d = R(reach * 0.6, reach);
        spawn(q.cx, q.cy, { cls: 'streak', w: Math.floor(R(8, 16)), h: 2, style: `rotate:${a}rad` },
          [{ transform: 'translateX(0) scaleX(.3)', opacity: 1 }, { transform: `translateX(${d * 0.7}px) scaleX(1)`, opacity: 1, offset: 0.45 }, { transform: `translateX(${d}px) scaleX(.2)`, opacity: 0 }],
          { duration: R(280, 380), easing: 'cubic-bezier(.1,.7,.3,1)' });
      }
    }
    // 열을 타고 오르다 꺼지는 잿불
    function embers(q, n, delay = 0) {
      for (let i = 0; i < n; i++) {
        const size = R(2, 3.5), x = R(-10, 10), y = R(-34, -18), early = 0.15 / 0.7;
        spawn(q.cx + R(-q.w * 0.4, q.w * 0.4), q.cy + R(-4, 6), { cls: 'ember', w: size, h: size },
          [{ transform: 'translate(0,0)', opacity: 0 }, { transform: `translate(${x * early}px, ${y * early}px)`, opacity: 1, offset: 0.15 },
            { transform: `translate(${x}px, ${y}px)`, opacity: 0.8, offset: 0.7 }, { transform: `translate(${R(-14, 14)}px, ${R(-48, -30)}px)`, opacity: 0 }],
          { duration: R(650, 900), delay: delay + R(40, 160), easing: 'ease-out' });
      }
    }

    return {
      // 모든 타건
      tap3(r, prev, node) {
        heat(r);
        kaboom(r.cx, r.cy, 96);
        sparks(r, 9, 44);
        embers(r, 2);
        // 열이 옆 키로 조금 늦게, 덜 뜨겁게 번진다 (키는 움직이지 않는다)
        keys().forEach((n) => {
          if (n === node) return;
          const q = rectOf(n), d = Math.hypot(q.cx - r.cx, q.cy - r.cy);
          if (d <= 62) heat(q, 0.45, 40 + d * 1.4);
        });
      },
      // 단어: 납작한 충격파와 위로 솟는 불똥
      word(r) {
        heat(r);
        hotRing(r.cx, r.cy, 40, [0.4, 0.3], [6, 1.4], 420);
        sparks(r, 12, 64, -Math.PI * 0.92, -Math.PI * 0.08);
        embers(r, 5);
      },
      // 리턴: 섬광, 큰 불덩이, 판 전체를 차례로 달구는 충격파
      send(b) {
        const e = rectOf(kk.querySelector('.kk-key[data-k="return"]'));
        spawn(b.w / 2, b.h / 2, { cls: 'hotflash', w: b.w, h: b.h }, [{ opacity: 0.9 }, { opacity: 0 }], { duration: 180, easing: 'ease-out' });
        kaboom(e.cx, e.cy, 300);
        hotRing(e.cx, e.cy, 60, [0.3, 0.3], [14, 14], 620);
        keys().forEach((n) => {
          const q = rectOf(n), d = Math.max(Math.hypot(q.cx - e.cx, q.cy - e.cy), 1);
          heat(q, Math.max(0.15, 1 - d / 420), d * 1.1);
        });
        sparks(e, 18, 140, Math.PI * 0.6, Math.PI * 1.55);
        for (let i = 0; i < 4; i++) embers({ cx: R(40, b.w - 40), cy: R(b.keysTop + 20, b.keysBottom - 20), w: 60 }, 3, i * 90);
      },
    };
  },

  // 날카로운 균열 뒤에 낮게 꺼지는 쾅. 큰 키일수록 크게 터진다
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { noise({ filter: 'highpass', f: 3000, dur: 0.008, vol: 0.5 }); noise({ filter: 'lowpass', f: jitter(2400), sweep: 260, dur: 0.11, vol: 0.95 }); tone({ f: jitter(150), glide: 42, dur: 0.13, vol: 0.75 }); },
    space: () => { noise({ filter: 'highpass', f: 2600, dur: 0.01, vol: 0.6 }); noise({ filter: 'lowpass', f: 1800, sweep: 110, dur: 0.26, vol: 1.1, loop: true }); tone({ f: 110, glide: 32, dur: 0.28, vol: 0.9 }); },
    delete: () => { noise({ filter: 'highpass', f: 5000, sweep: 1500, dur: 0.09, vol: 0.35, attack: 0.01 }); tone({ f: 240, glide: 90, dur: 0.06, vol: 0.3 }); },
    mod: () => { noise({ filter: 'lowpass', f: 1600, sweep: 300, dur: 0.06, vol: 0.7 }); tone({ f: 170, glide: 70, dur: 0.07, vol: 0.5 }); },
    return: () => { noise({ filter: 'highpass', f: 2200, dur: 0.012, vol: 0.8 }); noise({ filter: 'lowpass', f: 3200, sweep: 70, dur: 0.6, vol: 1.3, attack: 0.003, loop: true }); tone({ f: 92, glide: 26, dur: 0.55, vol: 1 }); },
  }),
});
}
