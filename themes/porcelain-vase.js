/* 도자기콩 · "Blue Willow" — glossy ceramic keys, cobalt legends, willow-wave board */
KKThemes.register({
  id: 'porcelain-vase',
  name: 'Blue Willow',
  fxNames: ['Ink ripple', 'Swallows'],
  character: { name: '도자기콩', en: 'Ming', label: '청자 화병', rarity: '일반', art: 'assets/porcelain-vase.png' },

  style: {
    '--kk-board': '#f2f5fb',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40' viewBox='0 0 80 40'%3E%3Cpath d='M0 30 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.1' stroke-width='1.4'/%3E%3Cpath d='M0 10 q10 -12 20 0 t20 0 t20 0 t20 0' fill='none' stroke='%231f3f8f' stroke-opacity='.05' stroke-width='1.4'/%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #ffffff 0%, #ffffff 40%, #eef2fa 100%)',
    '--kk-key-fg': '#1f3f8f',
    '--kk-key-edge': 'inset 0 0 0 1px #dbe3f4, inset 0 2px 0 #ffffff, 0 1px 1.5px rgba(31, 63, 143, 0.22)',
    '--kk-mod': 'linear-gradient(180deg, #e8edf8, #dde5f5)',
    '--kk-mod-fg': '#1f3f8f',
    '--kk-mod-edge': 'inset 0 0 0 1px #cfd9ef, 0 1px 1.5px rgba(31, 63, 143, 0.22)',
    '--kk-ret': 'linear-gradient(180deg, #2a4fa6, #1f3f8f)',
    '--kk-ret-fg': '#ffffff',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 1px 1.5px rgba(31, 63, 143, 0.35)',
    '--kk-radius': '8px',
    '--kk-pop': '#ffffff',
    '--kk-bar-fg': '#1f3f8f',
    '--kk-bar-div': 'rgba(31, 63, 143, 0.15)',
    '--kk-icon': '#4a64a8',
    '--kk-accent': '#1f3f8f',
  },
  press: '#3b64c8',
  pal: { a: '#1f3f8f', soft: 'rgba(31,63,143,.55)' },
  svg: {
    bird: '<svg viewBox="0 0 32 20" fill="currentColor"><path d="M1 9c5-1 9 0 12 3 2-5 7-9 18-10-6 3-9 7-10 11 3 0 6 1 8 3-4 0-8 0-11 2-3-3-9-6-17-9z"/></svg>',
  },

  fx: ({ spawn, pal, svg }) => ({
    // Lv.2: a cobalt ink ripple spreads from the key
    tap2(r) {
      spawn(r.cx, r.cy, { cls: 'ring', w: 34, h: 34, style: `--c:${pal.soft}` },
        [{ transform: 'scale(0.3)', opacity: 0.9 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 520 });
    },
    tap3(r) {
      this.tap2(r);
      spawn(r.cx, r.cy, { cls: 'ring', w: 34, h: 34, style: `--c:${pal.soft}` },
        [{ transform: 'scale(0.3)', opacity: 0.7 }, { transform: 'scale(2.3)', opacity: 0 }], { duration: 480, delay: 50 });
    },
    // Word: the willow-pattern swallows take off from the space bar
    word(r) {
      [[-1, 0], [1, 70]].forEach(([dir, delay]) => {
        spawn(r.cx + dir * 10, r.y, { cls: 'ico', html: svg.bird, w: 26, h: 16, style: `color:${pal.a}` },
          [{ transform: `translate(0,0) scaleX(${dir}) scale(.5)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dir * 70}px,-60px) scaleX(${dir}) scale(1)`, opacity: 0 }], { duration: 600, delay });
      });
    },
    // Send: a willow wave washes across
    send(b) {
      spawn(-200, b.h * 0.55, { cls: 'wave', w: 200, h: 60 },
        [{ transform: 'translateX(0)', opacity: 0.8 }, { transform: 'translateX(790px)', opacity: 0.8 }], { duration: 820, easing: 'cubic-bezier(.4,0,.2,1)' });
    },
  }),

  // Glassy porcelain "ting" with an inharmonic partial
  sound: ({ tone, jitter }) => ({
    letter: () => { const f = jitter(2400, 0.06); tone({ f, dur: 0.09, vol: 0.4 }); tone({ f: f * 2.76, dur: 0.05, vol: 0.06 }); },
    space: () => { tone({ f: 1600, dur: 0.12, vol: 0.22 }); tone({ f: 1600 * 2.76, dur: 0.06, vol: 0.05 }); },
    delete: () => tone({ f: jitter(1800), dur: 0.06, vol: 0.18 }),
    mod: () => tone({ f: jitter(2000), dur: 0.06, vol: 0.18 }),
    return: () => [1568, 2093, 2637].forEach((f, i) => { tone({ f, t: i * 0.06, dur: 0.5, vol: 0.16 }); tone({ f: f * 2.76, t: i * 0.06, dur: 0.15, vol: 0.04 }); }),
    levelup: () => [1319, 1568, 1976, 2637].forEach((f, i) => tone({ f, t: i * 0.08, dur: 0.6, vol: 0.15 })),
  }),
});
