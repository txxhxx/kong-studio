/* 뽁뽁이콩 · "Pop Pop" — translucent ice-blue keys with bubble dimples on a pale packing-film board
   몸: 투명한 푸른빛 에어캡 / 포인트 소품: 볼의 연한 분홍 홍조
   효과: 누를 때마다 방울이 뽁 터진다 */
KKThemes.register({
  id: 'bubble-wrap',
  name: 'Pop Pop',
  fxNames: ['Pop pop', 'Bubble burst'],
  character: {
    name: '뽁뽁이콩', en: 'Pop', label: '에어캡 곰', rarity: '일반', art: 'assets/bubble-wrap.png',
    material: '투명한 푸른빛 에어캡 비닐(방울 질감), 포인트 소품은 볼의 연한 분홍 홍조',
    prompt: 'A small cute creature whose whole body is a single bubble-wrap shaped bear figure, made of translucent pale blue air-cushion packing film with visible round bubbles. One-piece rounded silhouette, slightly asymmetric, short stubby arms and legs. Two tiny glossy black bead eyes, a tiny simple smile. One small accent: soft pink blush cheeks. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#e4eff8',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Cg fill='none' stroke='%237fa9cc' stroke-opacity='.22' stroke-width='1.2'%3E%3Ccircle cx='9' cy='9' r='7'/%3E%3Ccircle cx='27' cy='27' r='7'/%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #fbfeff 0%, #eaf4fb 100%)',
    '--kk-key-fg': '#2d5675',
    '--kk-key-edge': 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #cfe2f1, inset 0 -3px 0 #c3dcee, 0 1px 2px rgba(45, 86, 117, 0.25)',
    '--kk-mod': 'linear-gradient(180deg, #d5e7f4, #c8def0)',
    '--kk-mod-fg': '#2d5675',
    '--kk-mod-edge': 'inset 0 0 0 1px #b9d3e8, inset 0 -3px 0 #aac8e0, 0 1px 2px rgba(45, 86, 117, 0.25)',
    '--kk-ret': 'linear-gradient(180deg, #ffc5d0, #f7a3b5)',
    '--kk-ret-fg': '#5a1f30',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.6), inset 0 -3px 0 #e1809a, 0 1px 2px rgba(150, 50, 80, 0.3)',
    '--kk-radius': '12px',
    '--kk-pop': '#fbfeff',
    '--kk-bar-fg': '#2d5675',
    '--kk-bar-div': 'rgba(45, 86, 117, 0.16)',
    '--kk-icon': '#5f86a3',
    '--kk-accent': '#4aa3de',
  },
  press: '#6bb8ea',
  pal: { a: '#6bb8ea', soft: 'rgba(107,184,234,.75)', pink: '#f7a3b5' },
  svg: {},

  fx: ({ spawn, arc, R, pal }) => ({
    // Lv.2: one bubble pops out in a ring
    tap2(r) {
      spawn(r.cx, r.cy, { cls: 'ring', w: 30, h: 30, style: `--c:${pal.soft}` },
        [{ transform: 'scale(0.4)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 300 });
      for (let i = 0; i < 2; i++) {
        spawn(r.cx, r.cy, { cls: 'dot', w: 4, h: 4, style: 'background:rgba(255,255,255,.95);box-shadow:0 0 0 1px rgba(107,184,234,.7)' },
          arc(R(-18, 18), R(-20, -8), 10, 0, 1, 0.6), { duration: R(320, 420), delay: 60 });
      }
    },
    // Lv.3: a double pop with a bigger ring
    tap3(r) {
      this.tap2(r);
      spawn(r.cx, r.cy, { cls: 'ring', w: 30, h: 30, style: `--c:${pal.pink}` },
        [{ transform: 'scale(0.3)', opacity: 0.9 }, { transform: 'scale(2.2)', opacity: 0 }], { duration: 400, delay: 80 });
    },
    // Word: a little cluster of bubbles floats up from the space bar
    word(r) {
      for (let i = 0; i < 4; i++) {
        const s = R(10, 20);
        spawn(r.cx + R(-60, 60), r.cy, { cls: 'ring', w: s, h: s, style: `--c:${pal.soft};background:rgba(255,255,255,.4)` },
          [{ transform: 'translateY(0) scale(0.6)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateY(${R(-70, -40)}px) scale(1.1)`, opacity: 0 }], { duration: R(560, 680), delay: R(0, 20) });
      }
    },
    // Send: a wave of pops runs across the board
    send(b) {
      for (let i = 0; i < 12; i++) {
        const x = 12 + i * ((b.w - 24) / 11);
        spawn(x, b.keysTop + R(20, (b.keysBottom - b.keysTop) - 20), { cls: 'ring', w: 28, h: 28, style: `--c:${i % 3 ? pal.soft : pal.pink}` },
          [{ transform: 'scale(0.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 300, delay: i * 52 });
      }
    },
  }),

  // Short hollow "pop" with a quick downward pitch bend
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { tone({ f: jitter(900, 0.1), glide: 260, dur: 0.045, vol: 0.5 }); noise({ f: 4000, q: 1.5, dur: 0.012, vol: 0.18 }); },
    space: () => tone({ f: jitter(620), glide: 200, dur: 0.07, vol: 0.5 }),
    delete: () => tone({ f: jitter(500), glide: 180, dur: 0.05, vol: 0.4 }),
    mod: () => tone({ f: jitter(560), glide: 220, dur: 0.05, vol: 0.4 }),
    return: () => [1, 1.26, 1.5, 2].forEach((m, i) => tone({ f: 700 * m, glide: 300 * m, t: i * 0.05, dur: 0.07, vol: 0.4 })),
    levelup: () => [880, 1109, 1318, 1760].forEach((f, i) => tone({ f, glide: f * 0.4, t: i * 0.07, dur: 0.1, vol: 0.35 })),
  }),
});
