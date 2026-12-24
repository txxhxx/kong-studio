/* 금괴콩 · "Fine Gold" — satin gold keys on a deep green felt board, bar-top shine on return
   몸: 살짝 긁힌 새틴 순금 한 덩어리 / 포인트 소품: 없음 (눈과 입만)
   효과: 금화가 튀고, 금빛 반짝임이 스친다 */
KKThemes.register({
  id: 'goldbar',
  name: 'Fine Gold',
  fxNames: ['Coin toss', 'Gold rush'],
  character: {
    name: '금괴콩', en: 'Bullion', label: '순금 골드바', rarity: '일반', art: 'assets/goldbar.png',
    material: '살짝 긁힌 새틴 순금 한 덩어리, 포인트 소품 없음',
    prompt: 'A small cute creature whose whole body is a single gold bar ingot, made of satin polished gold with fine micro scratches. One-piece trapezoid silhouette, body and face are the same shape, no limbs. Two tiny glossy black bead eyes, a tiny simple smile. No engraving, no text. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#1f4a36',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cg fill='%23ffffff' fill-opacity='.05'%3E%3Ccircle cx='4' cy='6' r='.8'/%3E%3Ccircle cx='20' cy='14' r='.8'/%3E%3Ccircle cx='10' cy='26' r='.8'/%3E%3Ccircle cx='28' cy='28' r='.8'/%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #ffe48a 0%, #e9bf45 100%)',
    '--kk-key-fg': '#3f2c00',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.6), inset 0 -3px 0 #b8860b, 0 1px 2px rgba(0, 0, 0, 0.45)',
    '--kk-mod': 'linear-gradient(180deg, #c99a2e, #b4841f)',
    '--kk-mod-fg': '#2d1f00',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -3px 0 #8a6210, 0 1px 2px rgba(0, 0, 0, 0.45)',
    '--kk-ret': 'linear-gradient(180deg, #fff0b3, #ffd75a)',
    '--kk-ret-fg': '#3f2c00',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.8), inset 0 -3px 0 #cf9a1d, 0 1px 3px rgba(0, 0, 0, 0.45)',
    '--kk-radius': '6px',
    '--kk-pop': '#ffe48a',
    '--kk-bar-fg': '#f6e7b4',
    '--kk-bar-div': 'rgba(246, 231, 180, 0.2)',
    '--kk-icon': '#e6cf86',
    '--kk-accent': '#f2c230',
  },
  press: '#ffd75a',
  pal: { a: '#f2c230', hi: '#fff3b8', soft: 'rgba(255,215,90,.8)' },
  svg: {
    star: '<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6.5 3.5 9.2 10 10-6.5.8-9.2 3.5-10 10-.8-6.5-3.5-9.2-10-10 6.5-.8 9.2-3.5 10-10z"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg }) => ({
    // Lv.2: a coin hops off the key
    tap2(r) {
      spawn(r.cx + R(-6, 6), r.y + 6, { cls: 'coin', w: 11, h: 11, style: 'border-radius:50%' },
        [{ transform: 'translateY(0) scaleX(1)', opacity: 1 }, { transform: 'translateY(-30px) scaleX(0.2)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-8px) scaleX(1)', opacity: 0 }], { duration: 500 });
    },
    // Lv.3: three coins with a glint
    tap3(r) {
      for (let i = 0; i < 2; i++) {
        spawn(r.cx, r.y + 6, { cls: 'coin', w: 11, h: 11, style: 'border-radius:50%' },
          arc(R(-30, 30), R(-34, -22), 22, 0, 1, 0.9), { duration: R(440, 500), delay: i * 20 });
      }
      spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: 22, h: 22, style: `color:${pal.hi};filter:drop-shadow(0 0 4px ${pal.a})` },
        [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: 380 });
    },
    // Word: a glint wipes across the space bar
    word(r) {
      spawn(r.x + 10, r.cy, { cls: 'bar', w: 14, h: r.h, style: `background:linear-gradient(90deg, transparent, ${pal.hi}, transparent);transform-origin:center` },
        [{ transform: 'translateX(0) skewX(-20deg)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateX(${r.w - 20}px) skewX(-20deg)`, opacity: 0 }], { duration: 520 });
      spawn(r.cx + r.w * 0.3, r.cy - 4, { cls: 'ico', html: svg.star, w: 26, h: 26, style: `color:${pal.hi};filter:drop-shadow(0 0 5px ${pal.a})` },
        [{ transform: 'scale(0) rotate(0deg)', opacity: 1 }, { transform: 'scale(1) rotate(45deg)', opacity: 1, offset: 0.5 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }], { duration: 480, delay: 160 });
    },
    // Send: a shower of coins falls over the board
    send(b) {
      for (let i = 0; i < 12; i++) {
        spawn(R(10, b.w - 10), R(-14, 24), { cls: 'coin', w: 11, h: 11, style: 'border-radius:50%' },
          [{ transform: 'translate(0,0) scaleX(1)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(${R(-20, 20)}px, ${R(190, 250)}px) scaleX(${R(0.3, 1)})`, opacity: 0 }], { duration: R(680, 800), delay: R(0, 150), easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),

  // Metallic "chink" with a coin-ring tail
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { const f = jitter(2200, 0.05); tone({ f, dur: 0.07, vol: 0.3 }); tone({ f: f * 1.5, dur: 0.05, vol: 0.12 }); noise({ f: 6500, q: 2, dur: 0.012, vol: 0.2 }); },
    space: () => { tone({ f: 1500, dur: 0.12, vol: 0.25 }); noise({ f: 5000, q: 1.5, dur: 0.02, vol: 0.2 }); },
    delete: () => tone({ f: jitter(1300), dur: 0.06, vol: 0.2 }),
    mod: () => tone({ f: jitter(1700), dur: 0.05, vol: 0.2 }),
    return: () => { [1976, 2637, 3136].forEach((f, i) => tone({ f, t: i * 0.06, dur: 0.4, vol: 0.16 })); noise({ f: 6000, q: 1.5, dur: 0.05, vol: 0.25 }); },
    levelup: () => [1319, 1568, 1976, 2637].forEach((f, i) => tone({ f, t: i * 0.07, dur: 0.4, vol: 0.16 })),
  }),
});
