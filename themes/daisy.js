/* 데이지콩 · "Sunny Meadow" — puffy white pillow keys, butter board, sunflower return */
KKThemes.register({
  id: 'daisy',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg opacity='.75'%3E%3Cg transform='translate(16 18)'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cy='-4.2' r='2.6'/%3E%3Ccircle cx='4' cy='-1.3' r='2.6'/%3E%3Ccircle cx='2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-4' cy='-1.3' r='2.6'/%3E%3C/g%3E%3Ccircle r='1.9' fill='%23ffc21a'/%3E%3C/g%3E%3Cg transform='translate(54 52) scale(.8)'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cy='-4.2' r='2.6'/%3E%3Ccircle cx='4' cy='-1.3' r='2.6'/%3E%3Ccircle cx='2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-2.5' cy='3.4' r='2.6'/%3E%3Ccircle cx='-4' cy='-1.3' r='2.6'/%3E%3C/g%3E%3Ccircle r='1.9' fill='%23ffc21a'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
  },
  svg: {
    daisy: '<svg viewBox="0 0 40 40"><g fill="#fff" stroke="#f0dfa8" stroke-width=".8">' +
      [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<ellipse cx="20" cy="9" rx="4.2" ry="8.4" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="5.6" fill="#ffc21a"/><circle cx="18.4" cy="18.6" r="1.6" fill="#ffe27a"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg, n: { tap, word, send } }) => ({
    tap2(r) {
      for (let i = 0; i < 4; i++) {
        const dx = R(-26, 26);
        spawn(r.cx, r.y + 4, { cls: 'petal', w: 9, h: 14 }, arc(dx, R(-30, -16), 26, R(-140, 140)), { duration: R(440, 540) });
      }
    },
    tap3(r) {
      for (let i = 0; i < tap.petals; i++) {
        const a = (i / tap.petals) * Math.PI * 2 + tap.turn;
        spawn(r.cx, r.y + tap.lift, { cls: 'petal', w: tap.w, h: tap.h }, arc(Math.cos(a) * tap.reachX, Math.sin(a) * tap.reachY - tap.rise, tap.fall, a * 57), { duration: tap.dur });
      }
      spawn(r.cx, r.y + tap.lift, { cls: 'dot', w: tap.seedSize, h: tap.seedSize, style: `background:${pal.seed}` },
        [{ transform: 'scale(0)' }, { transform: `scale(${tap.seedGrow})`, offset: 0.3 }, { transform: 'scale(0)', opacity: 0 }], { duration: tap.seedDur });
    },
    // Word: a daisy blooms on the space bar
    word(r) {
      spawn(r.cx, r.cy - word.lift, { cls: 'ico', html: svg.daisy, w: word.size, h: word.size },
        [{ transform: 'scale(0.2) rotate(-60deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.05) rotate(8deg)', opacity: 0 }], { duration: word.dur });
    },
    // Send: petals drift down over the whole board
    send() {
      for (let i = 0; i < send.petals; i++) {
        spawn(send.x, send.y, { cls: 'petal', w: send.w, h: send.h },
          [{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${send.driftX}px, ${send.drop}px) rotate(${send.spin}deg)`, opacity: 0 }],
          { duration: send.dur, delay: send.delay, easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),
});
