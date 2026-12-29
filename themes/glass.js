/* 글라스 · "Dew Drop" — clear aqua glass keys on a misty board, blossom-pink return
   몸: 맑은 유리 물방울(무지갯빛 반사) / 포인트 소품: 머리 위에서 피어난 분홍 꽃 한 송이
   효과: 물방울이 번지고 꽃잎이 흩날린다 */
KKThemes.register({
  id: 'glass',
  released: '2026-12-24',
  style: {
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Cg fill='none' stroke='%2373a9b8' stroke-opacity='.2' stroke-width='1.2'%3E%3Ccircle cx='14' cy='16' r='5'/%3E%3Ccircle cx='44' cy='40' r='3.5'/%3E%3Ccircle cx='50' cy='10' r='2'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  svg: {
    petal: '<svg viewBox="0 0 20 24"><path fill="currentColor" d="M10 0c7 5 10 12 5 19-2 3-8 3-10 0C0 12 3 5 10 0z"/></svg>',
  },

  fx: ({ spawn, arc, R, pal, svg, n: { tap, word, send } }) => ({
    // tap2 (small tap): a drop lands and a ripple spreads
    tap2(r) {
      spawn(r.cx, r.cy, { cls: 'ring', w: tap.ringW, h: tap.ringH, style: `--c:${pal.soft}` },
        [{ transform: `scale(${tap.ringFrom})`, opacity: 0.9 }, { transform: `scale(${tap.ringTo})`, opacity: 0 }], { duration: tap.ringDur });
      spawn(r.cx, r.y - tap.dropLift, { cls: 'dot', w: tap.dropW, h: tap.dropH, style: `background:${pal.drop};border-radius:50% 50% 50% 50% / 60% 60% 40% 40%;box-shadow:0 0 0 1px ${pal.soft}` },
        [{ transform: `translateY(${tap.dropFrom}px) scale(1)`, opacity: 1 }, { transform: `translateY(${tap.dropTo}px) scale(.7)`, opacity: 0 }], { duration: tap.dropDur });
    },
    // tap3 (the tap you see): ripple plus a few blossom petals
    tap3(r) {
      this.tap2(r);
      for (let i = 0; i < tap.petals; i++) {
        spawn(r.cx, r.cy, { cls: 'ico', html: svg.petal, w: tap.petalW, h: tap.petalH, style: `color:${i === 1 ? pal.blush : pal.pink}` },
          arc(tap.reachX, tap.rise, tap.fall, tap.spin), { duration: tap.petalDur, delay: tap.petalDelay });
      }
    },
    // Word: a little blossom opens above the space bar
    word(r) {
      for (let i = 0; i < word.petals; i++) {
        const a = (i / word.petals) * Math.PI * 2 - Math.PI / 2;
        spawn(r.cx, r.cy - word.lift, { cls: 'ico', html: svg.petal, w: word.w, h: word.h, style: `color:${pal.pink}` },
          [{ transform: 'translate(0,0) rotate(0deg) scale(.2)', opacity: 0 }, { transform: `translate(${Math.cos(a) * word.open}px, ${Math.sin(a) * word.open}px) rotate(${a * 57 + 90}deg) scale(1)`, opacity: 1, offset: 0.4 }, { transform: `translate(${Math.cos(a) * word.end}px, ${Math.sin(a) * word.end - word.endLift}px) rotate(${a * 57 + 130}deg) scale(.8)`, opacity: 0 }], { duration: word.dur });
      }
      spawn(r.cx, r.cy - word.lift, { cls: 'dot', w: word.seedSize, h: word.seedSize, style: `background:${pal.seed}` },
        [{ transform: 'scale(0)', opacity: 1 }, { transform: `scale(${word.seedGrow})`, opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], { duration: word.seedDur });
    },
    // Send: dew drops and petals fall across the board
    send(b) {
      for (let i = 0; i < send.count; i++) {
        const petal = i % 2;
        spawn(R(send.inset, b.w - send.inset), send.y, petal ? { cls: 'ico', html: svg.petal, w: send.petalW, h: send.petalH, style: `color:${pal.pink}` } : { cls: 'dot', w: send.dropW, h: send.dropH, style: `background:${pal.drop};box-shadow:0 0 0 1px ${pal.soft};border-radius:50% 50% 50% 50% / 60% 60% 40% 40%` },
          [{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${send.driftX}px, ${send.drop}px) rotate(${petal ? send.spin : 0}deg)`, opacity: 0 }], { duration: send.dur, delay: send.delay, easing: 'cubic-bezier(.3,.1,.6,1)' });
      }
    },
  }),
});
