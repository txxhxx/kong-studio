/* 폭탄콩 · "Short Fuse" — matte cast-iron keys on a charcoal board, glowing orange return
   몸: 거친 결의 무쇠 구체 / 포인트 소품: 불붙은 삼베 도화선
   효과: 불똥이 튀고, 스페이스에서 불꽃이 피고, 보내기는 주황 섬광이 판을 훑는다 */
KKThemes.register({
  id: 'bomb',
  name: 'Short Fuse',
  fxNames: ['Spark spit', 'Fuse burn'],
  character: {
    name: '폭탄콩', en: 'Boomi', label: '도화선 폭탄', rarity: '일반', art: 'assets/bomb.png',
    material: '결이 거친 무쇠 구체, 포인트 소품은 불붙은 삼베 도화선 하나',
    prompt: 'A small cute creature whose whole body is a single round cast-iron bomb, made of matte dark iron with fine pitted texture. One-piece rounded silhouette, slightly asymmetric, no separate head. Two tiny glossy dark brown bead eyes, a tiny simple smile. No limbs. One small accent: a lit twisted hemp fuse with a tiny spark. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#2b2825',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Cg fill='%23ffffff' fill-opacity='.05'%3E%3Ccircle cx='8' cy='10' r='1.4'/%3E%3Ccircle cx='30' cy='26' r='1.1'/%3E%3Ccircle cx='42' cy='6' r='.9'/%3E%3Ccircle cx='16' cy='40' r='1.2'/%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #55504b 0%, #44403c 100%)',
    '--kk-key-fg': '#f3ece1',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.14), inset 0 -3px 0 #2c2926, 0 1px 2px rgba(0,0,0,.6)',
    '--kk-mod': 'linear-gradient(180deg, #38342f, #2f2c28)',
    '--kk-mod-fg': '#e2d6c4',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.08), inset 0 -3px 0 #1f1d1a, 0 1px 2px rgba(0,0,0,.6)',
    '--kk-ret': 'linear-gradient(180deg, #ff9a3c, #f2670f)',
    '--kk-ret-fg': '#2a1200',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.35), inset 0 -3px 0 #b84a06, 0 1px 3px rgba(0,0,0,.5)',
    '--kk-radius': '10px',
    '--kk-pop': '#55504b',
    '--kk-bar-fg': '#f3ece1',
    '--kk-bar-div': 'rgba(255, 255, 255, 0.14)',
    '--kk-icon': '#d9c9ae',
    '--kk-accent': '#ff7a1a',
  },
  press: '#ff8a2a',
  pal: { a: '#ff7a1a', hot: '#ffd36b', soft: 'rgba(255,138,42,.7)' },
  svg: {
    spark: '<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg }) => ({
    // Lv.2: a few embers spit off the key
    tap2(r) {
      for (let i = 0; i < 3; i++) {
        spawn(r.cx, r.y + 6, { cls: 'dot', w: 5, h: 5, style: `background:${i % 2 ? pal.hot : pal.a};box-shadow:0 0 6px ${pal.a}` },
          arc(R(-24, 24), R(-30, -16), 20, 0, 1, 0.4), { duration: R(380, 480) });
      }
    },
    // Lv.3: embers plus a star flash on the key
    tap3(r) {
      this.tap2(r);
      spawn(r.cx, r.cy, { cls: 'ico', html: svg.spark, w: 26, h: 26, style: `color:${pal.hot}` },
        [{ transform: 'scale(0.2) rotate(0deg)', opacity: 1 }, { transform: 'scale(1.2) rotate(45deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(0.3) rotate(90deg)', opacity: 0 }], { duration: 400 });
    },
    // Word: the fuse sparkles on the space bar
    word(r) {
      spawn(r.cx, r.cy, { cls: 'ico', html: svg.spark, w: 44, h: 44, style: `color:${pal.a}` },
        [{ transform: 'scale(0.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(0.5) rotate(60deg)', opacity: 0 }], { duration: 640 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        spawn(r.cx, r.cy, { cls: 'dot', w: 4, h: 4, style: `background:${pal.hot}` },
          [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 44}px, ${Math.sin(a) * 26}px)`, opacity: 0 }], { duration: 560 });
      }
    },
    // Send: a blast of orange light sweeps the board
    send(b) {
      spawn(b.w / 2, b.keysTop + (b.keysBottom - b.keysTop) / 2, { cls: 'ring', w: 120, h: 120, style: `--c:${pal.a}` },
        [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(4.2)', opacity: 0 }], { duration: 800 });
      for (let i = 0; i < 8; i++) {
        spawn(b.w / 2, b.keysTop + 40, { cls: 'dot', w: 5, h: 5, style: `background:${i % 2 ? pal.hot : pal.a};box-shadow:0 0 6px ${pal.a}` },
          arc(R(-180, 180), R(-90, -20), R(40, 90), 0, 1, 0.5), { duration: R(600, 780), delay: R(0, 120) });
      }
    },
  }),

  // Dull iron thunk, a hissing fuse, a boom on return
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { tone({ f: jitter(190, 0.06), glide: 110, dur: 0.06, vol: 0.5 }); noise({ f: 3000, dur: 0.02, vol: 0.12 }); },
    space: () => { tone({ f: 140, glide: 90, dur: 0.09, vol: 0.5 }); noise({ f: 5000, q: 0.6, dur: 0.07, vol: 0.1 }); },
    delete: () => tone({ f: jitter(260), glide: 150, dur: 0.05, vol: 0.4 }),
    mod: () => tone({ f: jitter(230), glide: 140, dur: 0.05, vol: 0.4 }),
    return: () => { tone({ f: 120, glide: 45, dur: 0.4, vol: 0.55 }); noise({ filter: 'lowpass', f: 1800, sweep: 200, dur: 0.35, vol: 0.4 }); },
    levelup: () => { noise({ f: 6000, q: 0.5, dur: 0.25, vol: 0.12 }); [330, 440, 554, 660].forEach((f, i) => tone({ f, t: 0.1 + i * 0.07, dur: 0.2, vol: 0.2, type: 'triangle' })); },
  }),
});
