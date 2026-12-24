/* 블록콩 · "Brick Party" — glossy primary-colour brick keys on a studded baseplate board, red return
   몸: 빨강·파랑·노랑·흰색 조립 블록 한 덩어리 / 포인트 소품: 없음 (흰 얼굴 블록)
   효과: 작은 블록 조각이 튀어 올라 맞춰진다
   ※ assets/lego.png 의 스터드에 브랜드 글자가 새겨져 있음 — 그림 교체 권장 */
KKThemes.register({
  id: 'lego',
  name: 'Brick Party',
  fxNames: ['Snap', 'Build up'],
  character: {
    name: '블록콩', en: 'Brick', label: '조립 블록', rarity: '일반', art: 'assets/lego.png',
    material: '매끈한 ABS 조립 블록(빨강·파랑·노랑·흰색), 포인트 소품 없음',
    prompt: 'A small cute creature whose whole body is a single cube built from interlocking toy bricks in red, blue, yellow and white, made of smooth satin ABS plastic with crisp edges. One-piece cube silhouette, slightly asymmetric, a white brick plate as the face, no limbs. Two tiny glossy dark brown bead eyes, a tiny simple smile. Plain studs with no lettering. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, three-quarter view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#2d6cc0',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30'%3E%3Ccircle cx='15' cy='15' r='8' fill='%23ffffff' fill-opacity='.12'/%3E%3Ccircle cx='15' cy='15' r='8' fill='none' stroke='%23000' stroke-opacity='.12' stroke-width='1'/%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #ffffff 0%, #f1f1ee 100%)',
    '--kk-key-fg': '#1f2a44',
    '--kk-key-edge': 'inset 0 1px 0 #ffffff, inset 0 -3px 0 #c9c9c4, 0 1px 2px rgba(0, 20, 60, 0.4)',
    '--kk-mod': 'linear-gradient(180deg, #ffd93a, #f2c200)',
    '--kk-mod-fg': '#3a2e00',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.5), inset 0 -3px 0 #c29a00, 0 1px 2px rgba(0, 20, 60, 0.4)',
    '--kk-ret': 'linear-gradient(180deg, #ff4a3d, #d9261a)',
    '--kk-ret-fg': '#ffffff',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.4), inset 0 -3px 0 #9c1710, 0 1px 3px rgba(0, 20, 60, 0.45)',
    '--kk-radius': '5px',
    '--kk-pop': '#ffffff',
    '--kk-bar-fg': '#ffffff',
    '--kk-bar-div': 'rgba(255, 255, 255, 0.28)',
    '--kk-icon': '#dbe8fa',
    '--kk-accent': '#e63a2e',
  },
  press: '#ffd93a',
  pal: { red: '#e63a2e', blue: '#2d6cc0', yellow: '#f2c200', white: '#ffffff' },
  svg: {},

  fx: ({ spawn, arc, R, pal, pick }) => {
    const cols = ['#e63a2e', '#f2c200', '#ffffff', '#5aa0ee'];
    const brick = (c) => `background:${c};border-radius:2px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.18)`;
    return {
      // Lv.2: a small brick pops up and falls back
      tap2(r) {
        spawn(r.cx + R(-8, 8), r.y + 4, { cls: 'chip', w: 9, h: 9, style: brick(pick(cols)) },
          arc(R(-22, 22), R(-30, -18), 22, R(-120, 120), 0.7, 1), { duration: 480 });
      },
      // Lv.3: three bricks of different colours
      tap3(r) {
        [-1, 0, 1].forEach((d, i) => spawn(r.cx, r.y + 4, { cls: 'chip', w: 10, h: 10, style: brick(cols[i]) },
          arc(d * 26 + R(-6, 6), R(-36, -22), 24, d * 140, 0.7, 1), { duration: R(440, 500), delay: i * 20 }));
      },
      // Word: a stud-shaped ring snaps onto the space bar
      word(r) {
        ['#e63a2e', '#f2c200', '#2d6cc0'].forEach((c, i) => spawn(r.cx + (i - 1) * 26, r.cy, { cls: 'dot', w: 16, h: 16, style: `background:${c};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.2)` },
          [{ transform: 'translateY(-34px) scale(1.2)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translateY(6px) scale(.8)', opacity: 0 }], { duration: 640, delay: i * 30 }));
      },
      // Send: bricks rain down and stack across the board
      send(b) {
        for (let i = 0; i < 16; i++) {
          spawn(R(10, b.w - 10), R(-12, 20), { cls: 'chip', w: 11, h: 11, style: brick(pick(cols)) },
            [{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(${R(-14, 14)}px, ${R(190, 250)}px) rotate(${R(-200, 200)}deg)`, opacity: 0 }], { duration: R(660, 780), delay: R(0, 160), easing: 'cubic-bezier(.3,.1,.6,1)' });
        }
      },
    };
  },

  // Dry plastic "click-clack" of bricks snapping together
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { noise({ f: jitter(2600, 0.08), q: 1.2, dur: 0.025, vol: 0.5 }); tone({ f: jitter(420), glide: 300, dur: 0.04, vol: 0.28 }); },
    space: () => { noise({ f: 1800, q: 0.9, dur: 0.05, vol: 0.5 }); tone({ f: 260, glide: 180, dur: 0.07, vol: 0.35 }); },
    delete: () => noise({ f: jitter(1600), q: 1, dur: 0.03, vol: 0.4 }),
    mod: () => noise({ f: jitter(2100), q: 1, dur: 0.025, vol: 0.38 }),
    return: () => { noise({ f: 2200, q: 1, dur: 0.04, vol: 0.5 }); [523, 659, 784].forEach((f, i) => tone({ f, t: 0.04 + i * 0.05, dur: 0.12, vol: 0.2, type: 'square' })); },
    levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: i * 0.07, dur: 0.14, vol: 0.18, type: 'square' })),
  }),
});
