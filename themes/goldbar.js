/* 금괴콩 · "Fine Gold" — satin gold keys on a deep green felt board, bar-top shine on return
   몸: 살짝 긁힌 새틴 순금 한 덩어리 / 포인트 소품: 없음 (눈과 입만)
   효과: 금화가 튀고, 금빛 반짝임이 스친다 */
KKThemes.register({
  id: 'goldbar',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cg fill='%23ffffff' fill-opacity='.05'%3E%3Ccircle cx='4' cy='6' r='.8'/%3E%3Ccircle cx='20' cy='14' r='.8'/%3E%3Ccircle cx='10' cy='26' r='.8'/%3E%3Ccircle cx='28' cy='28' r='.8'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  svg: {
    star: '<svg viewBox="0 0 20 20"><path fill="currentColor" d="M10 0c.8 6.5 3.5 9.2 10 10-6.5.8-9.2 3.5-10 10-.8-6.5-3.5-9.2-10-10 6.5-.8 9.2-3.5 10-10z"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg, n: { tap, word, send } }) => ({
    // tap2 (small tap): a coin hops off the key
    tap2(r) {
      spawn(r.cx + R(-6, 6), r.y + 6, { cls: 'coin', w: 11, h: 11, style: 'border-radius:50%' },
        [{ transform: 'translateY(0) scaleX(1)', opacity: 1 }, { transform: 'translateY(-30px) scaleX(0.2)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-8px) scaleX(1)', opacity: 0 }], { duration: 500 });
    },
    // tap3 (the tap you see): coins with a glint
    tap3(r) {
      for (let i = 0; i < tap.coins; i++) {
        spawn(r.cx, r.y + tap.lift, { cls: 'coin', w: tap.size, h: tap.size, style: 'border-radius:50%' },
          arc(tap.reachX, tap.rise, tap.fall, 0, 1, 0.9), { duration: tap.dur, delay: i * tap.stagger });
      }
      spawn(r.cx, r.cy, { cls: 'ico', html: svg.star, w: tap.glintSize, h: tap.glintSize, style: `color:${pal.hi};filter:drop-shadow(0 0 4px ${pal.a})` },
        [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: tap.glintDur });
    },
    // Word: a glint wipes across the space bar
    word(r) {
      spawn(r.x + word.inset, r.cy, { cls: 'bar', w: word.shineW, h: r.h, style: `background:linear-gradient(90deg, transparent, ${pal.hi}, transparent);transform-origin:center` },
        [{ transform: 'translateX(0) skewX(-20deg)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateX(${r.w - 2 * word.inset}px) skewX(-20deg)`, opacity: 0 }], { duration: word.shineDur });
      spawn(r.cx + r.w * word.glintX, r.cy - word.glintLift, { cls: 'ico', html: svg.star, w: word.glintSize, h: word.glintSize, style: `color:${pal.hi};filter:drop-shadow(0 0 5px ${pal.a})` },
        [{ transform: 'scale(0) rotate(0deg)', opacity: 1 }, { transform: `scale(1) rotate(${word.glintSpin / 2}deg)`, opacity: 1, offset: 0.5 }, { transform: `scale(0) rotate(${word.glintSpin}deg)`, opacity: 0 }], { duration: word.glintDur, delay: word.glintDelay });
    },
    // Send: a shower of coins falls over the board
    send(b) {
      for (let i = 0; i < send.coins; i++) {
        spawn(R(send.inset, b.w - send.inset), send.y, { cls: 'coin', w: send.size, h: send.size, style: 'border-radius:50%' },
          [{ transform: 'translate(0,0) scaleX(1)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: `translate(${send.driftX}px, ${send.drop}px) scaleX(${send.squeeze})`, opacity: 0 }], { duration: send.dur, delay: send.delay, easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),
});
