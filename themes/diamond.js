/* 다이아콩 · "Brilliant Cut" — frosted crystal keys on a cool silver board, ink-black return
   몸: 투명한 브릴리언트 컷 다이아몬드 / 포인트 소품: 없음 (검은 구슬 눈이 유일한 포인트)
   효과: 별빛이 반짝이고 무지개빛 굴절이 번진다 */
KKThemes.register({
  id: 'diamond',
  name: 'Brilliant Cut',
  fxNames: ['Glint', 'Prism'],
  character: {
    name: '다이아콩', en: 'Gem', label: '브릴리언트 다이아', rarity: '일반', art: 'assets/diamond.png',
    material: '맑은 브릴리언트 컷 다이아몬드(면마다 굴절), 포인트 소품 없음',
    prompt: 'A small cute creature whose whole body is a single brilliant-cut diamond, made of clear faceted crystal with rainbow light refraction. One-piece silhouette, body and face are the same shape, no limbs. Two tiny glossy black bead eyes, a tiny simple smile. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#e3e7ee',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 44 44'%3E%3Cpath d='M22 2L42 22L22 42L2 22Z' fill='none' stroke='%238da0bd' stroke-opacity='.18' stroke-width='1.2'/%3E%3Cpath d='M22 12L32 22L22 32L12 22Z' fill='none' stroke='%238da0bd' stroke-opacity='.1' stroke-width='1'/%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #ffffff 0%, #f1f5fb 55%, #e6ecf6 100%)',
    '--kk-key-fg': '#29344a',
    '--kk-key-edge': 'inset 0 1px 0 #ffffff, inset 0 0 0 1px #d6deeb, inset 0 -3px 0 #cfd9ea, 0 1px 2px rgba(41, 52, 74, 0.25)',
    '--kk-mod': 'linear-gradient(180deg, #d6dde9, #c9d2e1)',
    '--kk-mod-fg': '#29344a',
    '--kk-mod-edge': 'inset 0 0 0 1px #bcc7da, inset 0 -3px 0 #aebbd1, 0 1px 2px rgba(41, 52, 74, 0.25)',
    '--kk-ret': 'linear-gradient(180deg, #3a4560, #232b40)',
    '--kk-ret-fg': '#ffffff',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.3), inset 0 -3px 0 #151a29, 0 1px 3px rgba(20, 26, 41, 0.45)',
    '--kk-radius': '9px',
    '--kk-pop': '#ffffff',
    '--kk-bar-fg': '#29344a',
    '--kk-bar-div': 'rgba(41, 52, 74, 0.15)',
    '--kk-icon': '#5d6c8a',
    '--kk-accent': '#7aa7ff',
  },
  press: '#9bbcff',
  pal: { a: '#7aa7ff', pink: '#ff9fc4', mint: '#8fe3d1', soft: 'rgba(160,190,255,.7)' },
  svg: {
    star: '<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6.5 3.5 9.2 10 10-6.5.8-9.2 3.5-10 10-.8-6.5-3.5-9.2-10-10 6.5-.8 9.2-3.5 10-10z"/></svg>',
  },

  fx: ({ spawn, R, pal, svg, pick }) => {
    const cols = ['#7aa7ff', '#ff9fc4', '#8fe3d1'];
    return {
      // Lv.2: a small star glints on the key
      tap2(r) {
        spawn(r.cx + R(-8, 8), r.cy + R(-6, 4), { cls: 'ico', html: svg.star, w: 20, h: 20, style: 'color:#ffffff;filter:drop-shadow(0 0 4px #8fb2ff)' },
          [{ transform: 'scale(0) rotate(0deg)', opacity: 1 }, { transform: 'scale(1.1) rotate(45deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }], { duration: 420 });
      },
      // Lv.3: a ring of prismatic glints
      tap3(r) {
        this.tap2(r);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + R(-0.3, 0.3);
          spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: 12, h: 12, style: `color:${cols[i % 3]}` },
            [{ transform: 'translate(0,0) scale(0.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 30}px, ${Math.sin(a) * 22}px) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${Math.cos(a) * 38}px, ${Math.sin(a) * 28}px) scale(0)`, opacity: 0 }], { duration: 500 });
        }
      },
      // Word: a big sparkle on the space bar
      word(r) {
        spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: 46, h: 46, style: 'color:#ffffff;filter:drop-shadow(0 0 8px #8fb2ff)' },
          [{ transform: 'scale(0) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(0.2) rotate(40deg)', opacity: 0 }], { duration: 660 });
        [-1, 1].forEach((d, i) => spawn(r.cx + d * 44, r.cy + (i ? -8 : 6), { cls: 'ico', html: svg.star, w: 16, h: 16, style: `color:${cols[i + 1]}` },
          [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: 520, delay: 90 }));
      },
      // Send: a prism sweep crosses the board and glints fall
      send(b) {
        spawn(-80, b.keysTop + (b.keysBottom - b.keysTop) / 2, { cls: 'sweep rainbow', w: 120, h: b.keysBottom - b.keysTop },
          [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${b.w + 160}px)`, opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)' });
        for (let i = 0; i < 7; i++) {
          spawn(R(14, b.w - 14), R(b.keysTop, b.keysBottom), { cls: 'ico', html: svg.star, w: 14, h: 14, style: `color:${pick(cols)}` },
            [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: 400, delay: R(0, 480) });
        }
      },
    };
  },

  // Clear high "ting" with glassy overtone
  sound: ({ tone, jitter, noteOf }) => ({
    letter: (k) => { const f = noteOf ? noteOf(k, 1760) : jitter(2600); tone({ f, dur: 0.08, vol: 0.32 }); tone({ f: f * 2.4, dur: 0.04, vol: 0.06 }); },
    space: () => { tone({ f: 1760, dur: 0.12, vol: 0.22 }); tone({ f: 2640, t: 0.02, dur: 0.1, vol: 0.12 }); },
    delete: () => tone({ f: jitter(1400), dur: 0.06, vol: 0.2 }),
    mod: () => tone({ f: jitter(1800), dur: 0.05, vol: 0.18 }),
    return: () => [2093, 2637, 3136, 4186].forEach((f, i) => { tone({ f, t: i * 0.05, dur: 0.5, vol: 0.13 }); tone({ f: f * 2.4, t: i * 0.05, dur: 0.12, vol: 0.03 }); }),
    levelup: () => [1568, 1976, 2349, 3136].forEach((f, i) => tone({ f, t: i * 0.08, dur: 0.5, vol: 0.14 })),
  }),
});
