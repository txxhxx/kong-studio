/* 유리콩 · "Dew Drop" — clear aqua glass keys on a misty board, blossom-pink return
   몸: 맑은 유리 물방울(무지갯빛 반사) / 포인트 소품: 머리 위에서 피어난 분홍 꽃 한 송이
   효과: 물방울이 번지고 꽃잎이 흩날린다 */
KKThemes.register({
  id: 'glass',
  name: 'Dew Drop',
  fxNames: ['Ripple', 'Blossom rain'],
  character: {
    name: '유리콩', en: 'Dew', label: '이슬 방울', rarity: '일반', art: 'assets/glass.png',
    material: '맑은 청록빛 유리 물방울(은은한 무지갯빛 반사), 포인트 소품은 머리 위의 분홍 유리 꽃 한 송이',
    prompt: 'A small cute creature whose whole body is a single water droplet, made of clear aqua glass with subtle iridescent reflections and tiny air bubbles. One-piece teardrop silhouette, slightly asymmetric, short stubby arms and feet. Two tiny glossy black bead eyes, a tiny simple smile. One small accent: a tiny pink glass blossom sprouting from the tip. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#dcebef',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Cg fill='none' stroke='%2373a9b8' stroke-opacity='.2' stroke-width='1.2'%3E%3Ccircle cx='14' cy='16' r='5'/%3E%3Ccircle cx='44' cy='40' r='3.5'/%3E%3Ccircle cx='50' cy='10' r='2'/%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, rgba(255,255,255,.95) 0%, #e9f6f8 100%)',
    '--kk-key-fg': '#1f5461',
    '--kk-key-edge': 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #bfe0e8, inset 0 -3px 0 #a9d3de, 0 1px 2px rgba(31, 84, 97, 0.25)',
    '--kk-mod': 'linear-gradient(180deg, #c3e1e8, #b3d6df)',
    '--kk-mod-fg': '#1f5461',
    '--kk-mod-edge': 'inset 0 0 0 1px #a2cbd6, inset 0 -3px 0 #8dbac7, 0 1px 2px rgba(31, 84, 97, 0.25)',
    '--kk-ret': 'linear-gradient(180deg, #ff9fb8, #ec7a9b)',
    '--kk-ret-fg': '#ffffff',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.45), inset 0 -3px 0 #c75479, 0 1px 2px rgba(150, 40, 80, 0.35)',
    '--kk-radius': '12px',
    '--kk-pop': '#f2fbfc',
    '--kk-bar-fg': '#1f5461',
    '--kk-bar-div': 'rgba(31, 84, 97, 0.15)',
    '--kk-icon': '#4f8896',
    '--kk-accent': '#3fb0c9',
  },
  press: '#5cc6dc',
  pal: { a: '#3fb0c9', soft: 'rgba(92,198,220,.7)', pink: '#ff9fb8', leaf: '#8fd49a' },
  svg: {
    petal: '<svg viewBox="0 0 20 24"><path fill="currentColor" d="M10 0c7 5 10 12 5 19-2 3-8 3-10 0C0 12 3 5 10 0z"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg }) => ({
    // Lv.2: a drop lands and a ripple spreads
    tap2(r) {
      spawn(r.cx, r.cy, { cls: 'ring', w: 30, h: 22, style: `--c:${pal.soft}` },
        [{ transform: 'scale(0.3)', opacity: 0.9 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 500 });
      spawn(r.cx, r.y - 4, { cls: 'dot', w: 7, h: 9, style: `background:rgba(190,235,245,.95);border-radius:50% 50% 50% 50% / 60% 60% 40% 40%;box-shadow:0 0 0 1px ${pal.soft}` },
        [{ transform: 'translateY(-10px) scale(1)', opacity: 1 }, { transform: 'translateY(12px) scale(.7)', opacity: 0 }], { duration: 300 });
    },
    // Lv.3: ripple plus a few blossom petals
    tap3(r) {
      this.tap2(r);
      for (let i = 0; i < 2; i++) {
        spawn(r.cx, r.cy, { cls: 'ico', html: svg.petal, w: 9, h: 11, style: `color:${i === 1 ? '#ffc2d2' : pal.pink}` },
          arc(R(-26, 26), R(-30, -16), 26, R(-160, 160)), { duration: R(430, 500), delay: 40 });
      }
    },
    // Word: a little blossom opens above the space bar
    word(r) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        spawn(r.cx, r.cy - 4, { cls: 'ico', html: svg.petal, w: 12, h: 15, style: `color:${pal.pink}` },
          [{ transform: 'translate(0,0) rotate(0deg) scale(.2)', opacity: 0 }, { transform: `translate(${Math.cos(a) * 16}px, ${Math.sin(a) * 16}px) rotate(${a * 57 + 90}deg) scale(1)`, opacity: 1, offset: 0.4 }, { transform: `translate(${Math.cos(a) * 22}px, ${Math.sin(a) * 22 - 14}px) rotate(${a * 57 + 130}deg) scale(.8)`, opacity: 0 }], { duration: 660 });
      }
      spawn(r.cx, r.cy - 4, { cls: 'dot', w: 8, h: 8, style: 'background:#ffd66b' },
        [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: 640 });
    },
    // Send: dew drops and petals fall across the board
    send(b) {
      for (let i = 0; i < 14; i++) {
        const petal = i % 2;
        spawn(R(10, b.w - 10), R(-10, 30), petal ? { cls: 'ico', html: svg.petal, w: 10, h: 13, style: `color:${pal.pink}` } : { cls: 'dot', w: 7, h: 9, style: `background:rgba(190,235,245,.95);box-shadow:0 0 0 1px ${pal.soft};border-radius:50% 50% 50% 50% / 60% 60% 40% 40%` },
          [{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${R(-24, 24)}px, ${R(190, 250)}px) rotate(${petal ? R(-240, 240) : 0}deg)`, opacity: 0 }], { duration: R(700, 800), delay: R(0, 140), easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),

  // Water-drop "plip": quick falling sine with a soft overtone
  sound: ({ tone, jitter }) => ({
    letter: () => { const f = jitter(1250, 0.08); tone({ f, glide: f * 1.7, dur: 0.06, vol: 0.4 }); },
    space: () => { tone({ f: 800, glide: 1300, dur: 0.09, vol: 0.4 }); tone({ f: 1600, t: 0.05, dur: 0.06, vol: 0.12 }); },
    delete: () => tone({ f: jitter(900), glide: 500, dur: 0.06, vol: 0.35 }),
    mod: () => tone({ f: jitter(1000), glide: 1400, dur: 0.05, vol: 0.3 }),
    return: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone({ f, glide: f * 1.4, t: i * 0.07, dur: 0.18, vol: 0.22 })),
    levelup: () => [988, 1319, 1568, 1976].forEach((f, i) => tone({ f, glide: f * 1.5, t: i * 0.08, dur: 0.22, vol: 0.22 })),
  }),
});
