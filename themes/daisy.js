/* 데이지콩 · "Sunny Meadow" — puffy white pillow keys, butter board, sunflower return */
KKThemes.register({
  id: 'daisy',
  name: 'Sunny Meadow',
  fxNames: ['Petal pop', 'Full bloom'],
  character: {
    name: '데이지콩', en: 'Dot', label: '데이지 꽃밭', rarity: '일반', art: 'assets/daisy.png',
    material: '매끈하고 통통한 새틴 광택의 흰 꽃잎 일곱 장과 노란 꽃 얼굴, 초록 줄기. 포인트 소품은 줄기에 달린 초록 잎 한 장',
    prompt: 'A small cute creature whose whole body is a single daisy flower, made of smooth, puffy, softly inflated material with a satin sheen. Seven plump rounded white petals around a domed sunny yellow center that is the face, standing on one short thick green stem, slightly asymmetric, no arms or legs. Two tiny glossy dark brown bead eyes, a tiny simple smile. One small accent: a single green leaf on the right side of the stem. Hand-sculpted high-end 3D character, physically based materials, soft studio lighting with large softbox and gentle rim light, front view, full body, centered, isolated on a transparent background, no text, no logo, no border.',
  },

  style: {
    '--kk-board': '#fff1c2',
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg opacity='.75'%3E%3Cg transform='translate(16 18)'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cy='-4.2' r='2.6'/%3E%3Ccircle cx='4' cy='-1.3' r='2.6'/%3E%3Ccircle cx='2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-4' cy='-1.3' r='2.6'/%3E%3C/g%3E%3Ccircle r='1.9' fill='%23ffc21a'/%3E%3C/g%3E%3Cg transform='translate(54 52) scale(.8)'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cy='-4.2' r='2.6'/%3E%3Ccircle cx='4' cy='-1.3' r='2.6'/%3E%3Ccircle cx='2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-4' cy='-1.3' r='2.6'/%3E%3C/g%3E%3Ccircle r='1.9' fill='%23ffc21a'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
    '--kk-key': 'linear-gradient(180deg, #ffffff 0%, #fbf8ef 100%)',
    '--kk-key-fg': '#3f3310',
    '--kk-key-edge': 'inset 0 -3px 0 #ecdfba, 0 1px 2px rgba(122, 94, 0, 0.28)',
    '--kk-legend-shift': '2px',
    '--kk-mod': 'linear-gradient(180deg, #ffe99e, #ffdc72)',
    '--kk-mod-fg': '#3f3310',
    '--kk-mod-edge': 'inset 0 -3px 0 #f0c24a, 0 1px 2px rgba(122, 94, 0, 0.28)',
    '--kk-ret': 'linear-gradient(180deg, #ffc83a, #f6b300)',
    '--kk-ret-fg': '#2b2000',
    '--kk-ret-edge': 'inset 0 -3px 0 #d99a00, 0 1px 2px rgba(122, 94, 0, 0.3)',
    '--kk-radius': '9px',
    '--kk-pop': '#ffffff',
    '--kk-bar-fg': '#4a3c12',
    '--kk-bar-div': 'rgba(74, 60, 18, 0.16)',
    '--kk-icon': '#7a6630',
    '--kk-accent': '#f2a900',
  },
  press: '#f6b300',
  pal: { a: '#f6b300', soft: 'rgba(255,255,255,.95)' },
  svg: {
    daisy: '<svg viewBox="0 0 40 40"><g fill="#fff" stroke="#f0dfa8" stroke-width=".8">' +
      [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<ellipse cx="20" cy="9" rx="4.2" ry="8.4" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="5.6" fill="#ffc21a"/><circle cx="18.4" cy="18.6" r="1.6" fill="#ffe27a"/></svg>',
  },

  fx: ({ spawn, arc, R, svg }) => ({
    tap2(r) {
      for (let i = 0; i < 4; i++) {
        const dx = R(-26, 26);
        spawn(r.cx, r.y + 4, { cls: 'petal', w: 9, h: 14 }, arc(dx, R(-30, -16), 26, R(-140, 140)), { duration: R(440, 540) });
      }
    },
    tap3(r) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + R(-0.3, 0.3);
        spawn(r.cx, r.y + 4, { cls: 'petal', w: 9, h: 14 }, arc(Math.cos(a) * 30, Math.sin(a) * 20 - 18, 22, a * 57), { duration: R(460, 550) });
      }
      spawn(r.cx, r.y + 4, { cls: 'dot', w: 9, h: 9, style: 'background:#ffc21a' },
        [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.3 }, { transform: 'scale(0)', opacity: 0 }], { duration: 360 });
    },
    // Word: a daisy blooms on the space bar
    word(r) {
      spawn(r.cx, r.cy - 2, { cls: 'ico', html: svg.daisy, w: 40, h: 40 },
        [{ transform: 'scale(0.2) rotate(-60deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.05) rotate(8deg)', opacity: 0 }], { duration: 700 });
    },
    // Send: petals drift down over the whole board
    send() {
      for (let i = 0; i < 16; i++) {
        spawn(R(10, 383), R(-10, 40), { cls: 'petal', w: 8, h: 13 },
          [{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${R(-30, 30)}px, ${R(180, 260)}px) rotate(${R(-260, 260)}deg)`, opacity: 0 }],
          { duration: R(700, 790), delay: R(0, 160), easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),

  // Bubbly "pop" like a bloom opening, a bell on return
  sound: ({ tone, jitter }) => ({
    letter: () => tone({ f: jitter(980, 0.08), glide: 420, dur: 0.05, vol: 0.45 }),
    space: () => tone({ f: jitter(700), glide: 300, dur: 0.07, vol: 0.5 }),
    delete: () => tone({ f: jitter(520), glide: 360, dur: 0.05, vol: 0.4 }),
    mod: () => tone({ f: jitter(620), glide: 380, dur: 0.05, vol: 0.4 }),
    return: () => { tone({ f: 1318, dur: 0.35, vol: 0.28 }); tone({ f: 1976, t: 0.07, dur: 0.4, vol: 0.2 }); },
    levelup: () => [880, 1109, 1318, 1760].forEach((f, i) => tone({ f, t: i * 0.08, dur: 0.3, vol: 0.25 })),
  }),
});
