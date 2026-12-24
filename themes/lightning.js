/* 번개콩 · "Volt Rush" — sunny yellow soft keys on a dusk-violet board, hot-white return
   몸: 말랑하게 부푼 노란 번개 한 덩어리 / 포인트 소품: 주변에서 튀는 작은 전기 불꽃
   효과: 지그재그 번개와 전기 불꽃이 튄다 */
KKThemes.register({
  id: 'lightning',
  name: 'Volt Rush',
  fxNames: ['Zap', 'Thunder run'],
  character: {
    name: '번개콩', en: 'Volt', label: '말랑 번개', rarity: '일반', art: 'assets/lightning.png',
    material: '말랑하게 부푼 반투명 노란 번개 모양 한 덩어리, 포인트 소품은 주변의 작은 전기 불꽃',
    prompt: 'A small cute creature whose whole body is a single lightning bolt, made of soft puffy satin yellow with gentle subsurface glow. One-piece rounded silhouette, slightly asymmetric, no limbs. Two tiny glossy dark brown bead eyes, a tiny simple smile. One small accent: tiny crackling electric sparks around it. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#3b2f6b',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Cg fill='%23ffe24a' fill-opacity='.12'%3E%3Cpath d='M14 6l-6 12h5l-3 10 9-14h-6z'/%3E%3Cpath d='M48 38l-5 10h4l-2 8 7-11h-5z'/%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #fff27a 0%, #ffe03a 100%)',
    '--kk-key-fg': '#3a2c00',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.7), inset 0 -3px 0 #e0b500, 0 1px 2px rgba(20, 10, 60, 0.5)',
    '--kk-mod': 'linear-gradient(180deg, #6a5bb0, #584a9c)',
    '--kk-mod-fg': '#fff6c2',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.2), inset 0 -3px 0 #3c3072, 0 1px 2px rgba(20, 10, 60, 0.5)',
    '--kk-ret': 'linear-gradient(180deg, #ffffff, #fff3b0)',
    '--kk-ret-fg': '#3b2f6b',
    '--kk-ret-edge': 'inset 0 1px 0 #ffffff, inset 0 -3px 0 #f0d040, 0 0 8px rgba(255, 240, 120, 0.55), 0 1px 2px rgba(20, 10, 60, 0.5)',
    '--kk-radius': '12px',
    '--kk-pop': '#fff27a',
    '--kk-bar-fg': '#fff6c2',
    '--kk-bar-div': 'rgba(255, 246, 194, 0.2)',
    '--kk-icon': '#d9cff5',
    '--kk-accent': '#ffd60a',
  },
  press: '#ffe03a',
  pal: { a: '#ffd60a', hot: '#ffffff', violet: '#a78bfa', soft: 'rgba(255,224,58,.8)' },
  svg: {
    bolt: '<svg viewBox="0 0 20 28"><path fill="currentColor" d="M12 0L1 16h7l-3 12L19 10h-8z"/></svg>',
    zig: '<svg viewBox="0 0 24 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 1L6 14l10 4-8 13 4 8"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg }) => ({
    // Lv.2: a small bolt zaps up from the key
    tap2(r) {
      spawn(r.cx + R(-6, 6), r.y, { cls: 'ico', html: svg.bolt, w: 12, h: 17, style: `color:${pal.a};filter:drop-shadow(0 0 4px ${pal.soft})` },
        [{ transform: 'translateY(4px) scale(.5)', opacity: 1 }, { transform: 'translateY(-14px) scale(1.1)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-26px) scale(.8)', opacity: 0 }], { duration: 380 });
      spawn(r.cx, r.cy, { cls: 'dot', w: 4, h: 4, style: `background:${pal.hot};box-shadow:0 0 6px ${pal.a}` },
        arc(R(-22, 22), R(-20, -8), 12, 0, 1, 0.3), { duration: 330 });
    },
    // Lv.3: a zig-zag bolt strikes through the key
    tap3(r) {
      spawn(r.cx, r.cy - 18, { cls: 'ico', html: svg.zig, w: 22, h: 38, style: `color:${pal.hot};filter:drop-shadow(0 0 5px ${pal.a})` },
        [{ transform: 'scaleY(0.2)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.25 }, { transform: 'scaleY(1)', opacity: 0, offset: 0.7 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 440 });
      for (let i = 0; i < 4; i++) {
        spawn(r.cx, r.cy, { cls: 'dot', w: 4, h: 4, style: `background:${pal.a};box-shadow:0 0 6px ${pal.a}` },
          arc(R(-30, 30), R(-24, -6), 14, 0, 1, 0.3), { duration: R(360, 440) });
      }
    },
    // Word: two crossing bolts flash over the space bar
    word(r) {
      [[-1, 0], [1, 80]].forEach(([d, delay]) => spawn(r.cx + d * 30, r.cy - 6, { cls: 'ico', html: svg.zig, w: 24, h: 40, style: `color:${d < 0 ? pal.hot : pal.a};filter:drop-shadow(0 0 6px ${pal.a})` },
        [{ transform: `scale(${d * 0.3},0.3) rotate(${d * 8}deg)`, opacity: 0 }, { transform: `scale(${d},1.1) rotate(${d * 8}deg)`, opacity: 1, offset: 0.25 }, { transform: `scale(${d},1) rotate(${d * 8}deg)`, opacity: 0 }], { duration: 520, delay }));
    },
    // Send: a flash and a rain of bolts across the board
    send(b) {
      spawn(b.w / 2, b.keysTop + (b.keysBottom - b.keysTop) / 2, { cls: 'ring', w: 100, h: 100, style: `--c:${pal.a}` },
        [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(4.4)', opacity: 0 }], { duration: 760 });
      for (let i = 0; i < 8; i++) {
        spawn(R(14, b.w - 14), R(b.keysTop - 10, b.keysTop + 20), { cls: 'ico', html: svg.zig, w: 18, h: 32, style: `color:${i % 2 ? pal.hot : pal.a};filter:drop-shadow(0 0 5px ${pal.a})` },
          [{ transform: 'scaleY(0.2)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.3 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 420, delay: R(0, 480) });
      }
    },
  }),

  // Electric "bzzt": fast downward sawtooth zap
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { tone({ type: 'sawtooth', f: jitter(1400, 0.08), glide: 500, dur: 0.05, vol: 0.18 }); noise({ f: 5200, q: 1, dur: 0.02, vol: 0.18 }); },
    space: () => { tone({ type: 'sawtooth', f: 900, glide: 260, dur: 0.1, vol: 0.2 }); noise({ f: 4000, q: 0.8, dur: 0.06, vol: 0.15 }); },
    delete: () => tone({ type: 'sawtooth', f: jitter(700), glide: 280, dur: 0.05, vol: 0.16 }),
    mod: () => tone({ type: 'square', f: jitter(900), glide: 500, dur: 0.04, vol: 0.12 }),
    return: () => { tone({ type: 'sawtooth', f: 2400, glide: 200, dur: 0.3, vol: 0.2 }); noise({ f: 5000, q: 0.7, dur: 0.18, vol: 0.2 }); tone({ f: 1320, t: 0.12, dur: 0.3, vol: 0.18 }); },
    levelup: () => [660, 880, 1109, 1480].forEach((f, i) => tone({ type: 'square', f, t: i * 0.07, dur: 0.16, vol: 0.14 })),
  }),
});
