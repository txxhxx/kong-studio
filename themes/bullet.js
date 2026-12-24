/* 총알콩 · "Brass Rounds" — brushed brass keys on a warm gunmetal board, copper return
   몸: 솔질한 황동 탄피 / 포인트 소품: 구리빛 탄두
   효과: 빠르게 날아가는 줄무늬(탄도)와 튀는 탄피 조각 */
KKThemes.register({
  id: 'bullet',
  name: 'Brass Rounds',
  fxNames: ['Tracer', 'Rapid fire'],
  character: {
    name: '총알콩', en: 'Slug', label: '황동 탄피', rarity: '일반', art: 'assets/bullet.png',
    material: '솔질한 황동 탄피 한 덩어리, 포인트 소품은 구리빛 탄두',
    prompt: 'A small cute creature whose whole body is a single brass cartridge casing, made of brushed polished brass with fine micro scratches. One-piece rounded silhouette, slightly asymmetric, body and face are the same shape, no separate head. Two tiny glossy black bead eyes, a tiny simple smile. Tiny stubby fin-like arms. One small accent: a smooth copper bullet tip. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, three-quarter view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#d8d3c8',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cpath d='M0 40L40 0M-10 10L10 -10M30 50L50 30' stroke='%23000' stroke-opacity='.05' stroke-width='6'/%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #f1d67f 0%, #d7b24c 100%)',
    '--kk-key-fg': '#3b2a06',
    '--kk-key-edge': 'inset 0 1px 0 rgba(255,255,255,.55), inset 0 -3px 0 #a9822a, 0 1px 2px rgba(60, 40, 0, 0.4)',
    '--kk-mod': 'linear-gradient(180deg, #b9b2a4, #a39c8d)',
    '--kk-mod-fg': '#2b2619',
    '--kk-mod-edge': 'inset 0 1px 0 rgba(255,255,255,.4), inset 0 -3px 0 #837c6d, 0 1px 2px rgba(40, 30, 10, 0.4)',
    '--kk-ret': 'linear-gradient(180deg, #e09a7a, #c0673f)',
    '--kk-ret-fg': '#2d1206',
    '--kk-ret-edge': 'inset 0 1px 0 rgba(255,255,255,.4), inset 0 -3px 0 #8f4524, 0 1px 2px rgba(60, 20, 0, 0.45)',
    '--kk-radius': '7px',
    '--kk-pop': '#f1d67f',
    '--kk-bar-fg': '#3b2a06',
    '--kk-bar-div': 'rgba(59, 42, 6, 0.18)',
    '--kk-icon': '#7a6431',
    '--kk-accent': '#c0673f',
  },
  press: '#e8a24a',
  pal: { a: '#c0673f', brass: '#e2bd5c', soft: 'rgba(226,189,92,.8)' },
  svg: {},

  fx: ({ spawn, arc, R, pal }) => ({
    // Lv.2: a tracer streak flies up and a bit of brass chips off
    tap2(r) {
      spawn(r.cx, r.y + 6, { cls: 'bar', w: 3, h: 22, style: `background:linear-gradient(180deg, ${pal.brass}, transparent)` },
        [{ transform: 'translateY(0) scaleY(0.4)', opacity: 1 }, { transform: 'translateY(-44px) scaleY(1)', opacity: 0 }], { duration: 300 });
      spawn(r.cx, r.cy, { cls: 'chip', w: 6, h: 9, style: `background:${pal.brass}` }, arc(R(10, 26) * (Math.random() < 0.5 ? -1 : 1), -22, 22, R(-200, 200)), { duration: 480 });
    },
    // Lv.3: a three-round burst
    tap3(r) {
      [-9, 0, 9].forEach((dx, i) => {
        spawn(r.cx + dx, r.y + 6, { cls: 'bar', w: 3, h: 24, style: `background:linear-gradient(180deg, ${i === 1 ? pal.a : pal.brass}, transparent)` },
          [{ transform: 'translateY(0) scaleY(0.4)', opacity: 1 }, { transform: 'translateY(-56px) scaleY(1)', opacity: 0 }], { duration: 300, delay: i * 50 });
      });
      spawn(r.cx, r.cy, { cls: 'chip', w: 6, h: 9, style: `background:${pal.brass}` }, arc(R(14, 30), -26, 24, 240), { duration: 500 });
    },
    // Word: a ring of brass shell bits pops off the space bar
    word(r) {
      for (let i = 0; i < 5; i++) {
        spawn(r.cx + R(-60, 60), r.cy, { cls: 'chip', w: 6, h: 10, style: `background:${i % 2 ? pal.brass : pal.a}` },
          arc(R(-30, 30), R(-50, -28), 36, R(-300, 300)), { duration: R(540, 600), delay: i * 20 });
      }
    },
    // Send: a tracer shoots across the board
    send(b) {
      const y = b.keysTop + (b.keysBottom - b.keysTop) * 0.45;
      spawn(-60, y, { cls: 'bar', w: 120, h: 4, style: `background:linear-gradient(90deg, transparent, ${pal.brass} 60%, ${pal.a})` },
        [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${b.w + 160}px)`, opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.5,0,.8,.6)' });
      spawn(b.w - 20, y, { cls: 'ring', w: 70, h: 70, style: `--c:${pal.brass}` },
        [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(0.4)', opacity: 1, offset: 0.1 }, { transform: 'scale(2)', opacity: 0 }], { duration: 330, delay: 580 });
    },
  }),

  // Crisp metallic "tick", casing ring on return
  sound: ({ tone, noise, jitter }) => ({
    letter: () => { noise({ f: jitter(5200), q: 2, dur: 0.02, vol: 0.4 }); tone({ f: jitter(1500), glide: 1100, dur: 0.05, vol: 0.25 }); },
    space: () => { noise({ f: 3000, q: 1, dur: 0.04, vol: 0.4 }); tone({ f: 900, glide: 700, dur: 0.08, vol: 0.3 }); },
    delete: () => noise({ f: jitter(2400), q: 1.5, dur: 0.03, vol: 0.35 }),
    mod: () => noise({ f: jitter(3400), q: 1.5, dur: 0.025, vol: 0.3 }),
    return: () => { noise({ f: 4500, q: 1.2, dur: 0.05, vol: 0.5 }); tone({ f: 2640, dur: 0.4, vol: 0.2 }); tone({ f: 2640 * 2.4, dur: 0.15, vol: 0.06 }); },
    levelup: () => [1175, 1480, 1760, 2349].forEach((f, i) => tone({ f, t: i * 0.07, dur: 0.3, vol: 0.18 })),
  }),
});
