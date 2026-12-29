/* 불릿 · "Heavy Metal" — 통쇠를 깎아 만든 묵직한 은빛 라이플
   컨셉: 키를 겨누고 쏜다. 한 타 = 단발, 스페이스 = 소음기 3점사, 리턴 = 저격총 한 발과 볼트 장전
   재질: 솔질한 은 → 글자 키, 건메탈 → 판과 기능키
   포인트 소품: 탄창 바닥의 붉은 받침 하나 → 리턴 키와 accent
   효과: 예광탄이 꽂히며 쇳조각이 튀고, 조준선이 벌어졌다 모인다. 쉬지 않고 칠수록 반동으로 더 크게 벌어진다
   박자는 bullet.json의 effects.space.gap·send.boltDelay와 sounds의 space·return이 맞춰져 있으니 같이 고친다 */
(function () {
const PAL = KKThemes.valuesOf('bullet').palette, C = (k) => KKThemes.css(PAL[k]);
KKThemes.register({
  id: 'bullet',
  released: '2026-12-24',
  style: {
    // 판 무늬: 비스듬히 꺾이는 외장판 이음매와 작은 붉은 눈금
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='112' height='112' viewBox='0 0 112 112'%3E%3Cg fill='none' stroke='%23fff' stroke-opacity='.08' stroke-width='1.2'%3E%3Cpath d='M0 38H34L62 66H84L112 38'/%3E%3Cpath d='M62 66V112M62 0V14L50 26V54'/%3E%3C/g%3E%3Cpath d='M66 72h12l-3 3h-12zM81 72h5l-3 3h-5z' fill='%23ff3b3b' fill-opacity='.45'/%3E%3C/svg%3E"), linear-gradient(180deg, #ffffff0a, #00000033)`,
  },
  svg: {
    // 총구 화염: 길이가 다른 여덟 갈래
    muzzle: `<svg viewBox="-50 -50 100 100"><path d="M0-50L8-15 31-29 17-7 48 0 17 7 27 29 8 15 0 42-8 15-31 27-17 7-44 0-17-7-27-31-8-15Z" fill="${C('fire')}"/><path d="M0-27L5-8 16-15 9-4 27 0 9 4 14 15 5 8 0 23-5 8-16 14-9 4-24 0-9-4-14-16-5-8Z" fill="${C('hot')}"/></svg>`,
    shard: `<svg viewBox="0 0 10 18"><path d="M5 0L10 13 4 18 0 11Z" fill="${C('silver')}"/><path d="M5 0L4 18 0 11Z" fill="${C('steel')}"/></svg>`,
    casing: `<svg viewBox="0 0 12 26"><path d="M3.5 0H8.5V5L10.5 8.5V21H1.5V8.5L3.5 5Z" fill="${C('brass')}"/><path d="M4.4 1V5.4L3 9V20.5H5.4V1Z" fill="${C('hot')}"/><path d="M1 22.4H11V26H1Z" fill="${C('brass')}"/><path d="M1.5 21H10.5V22.4H1.5Z" fill="${C('brassDark')}"/></svg>`,
    // 명중 배지: 깎아 만든 은빛 판에 새긴 탄두
    badge: `<svg viewBox="-24 -24 48 48"><path d="M0-24L24 0 0 24-24 0Z" fill="${C('silver')}"/><path d="M0-24L24 0 0 24Z" fill="${C('steel')}"/><path d="M0-19L19 0 0 19-19 0Z" fill="${C('ink')}"/><path d="M0-12L4-5V4H-4V-5Z" fill="${C('silver')}"/><path d="M0-12L4-5V4H0Z" fill="${C('steel')}"/><path d="M-4 6H4V10H-4Z" fill="${C('red')}"/></svg>`,
  },

  fx: ({ spawn, arc, nudgeKey, streak, R, pal, svg, n: { tap, space, word, send } }) => {
    const LINEAR = 'linear';
    const bar = (w, h, color, extra = '') => ({ cls: 'chip', w, h, style: `background:${color};${extra}` });
    // 지연 시간 동안 첫 장면이 미리 보이지 않게 투명하게 시작한다
    const late = (frames) => [{ ...frames[0], opacity: 0 }, { ...frames[0], offset: 0.001 }, ...frames.slice(1)];
    const casing = (x, y, delay, dur) =>
      spawn(x, y, { cls: 'ico', html: svg.casing, w: tap.casingW, h: tap.casingH }, late(arc(tap.throwX, -tap.throwY, tap.fall, tap.spin, 1, 1)), { duration: dur, delay });
    // 한 발: 예광탄이 비스듬히 꽂히고, 불꽃이 튀고, 파편이 탄이 날아온 반대쪽으로 흩어진다
    const shot = (x, y, delay, shards, n) => {
      const deg = tap.angle, a = (deg * Math.PI) / 180, fx = -Math.sin(a) * tap.tracerFrom, fy = Math.cos(a) * tap.tracerFrom;
      spawn(x, y, bar(tap.tracerW, tap.tracerH, `linear-gradient(${pal.hot},${pal.fire} 35%,transparent)`),
        late([{ transform: `translate(${fx}px,${fy}px) rotate(${deg}deg)`, opacity: 1 }, { transform: `translate(0px,0px) rotate(${deg}deg)`, opacity: 1 }]), { duration: tap.tracerDur, delay, easing: LINEAR });
      const turn = R(0, 90), hit = delay + tap.impact;
      spawn(x, y, { cls: 'ico', html: svg.muzzle, w: tap.flash, h: tap.flash },
        late([{ transform: `rotate(${turn}deg) scale(.4)`, opacity: 1 }, { transform: `rotate(${turn}deg) scale(1)`, opacity: 1, offset: 0.25 }, { transform: `rotate(${turn}deg) scale(.7)`, opacity: 0 }]), { duration: tap.flashDur, delay: hit, easing: LINEAR });
      spawn(x, y, { cls: 'ring', w: tap.shock, h: tap.shock, style: `--c:${pal.silver}` }, late([{ transform: 'scale(.3)', opacity: 0.9 }, { transform: 'scale(1.5)', opacity: 0 }]), { duration: tap.shockDur, delay: hit });
      for (let i = 0; i < shards; i++) {
        const d = deg + tap.spread, b = (d * Math.PI) / 180, far = tap.reach, dx = Math.sin(b) * far, dy = -Math.cos(b) * far;
        spawn(x, y, { cls: 'ico', html: svg.shard, w: tap.shardW, h: tap.shardH },
          late([{ transform: `translate(0,0) rotate(${d}deg) scale(1)`, opacity: 1 }, { transform: `translate(${dx * 0.75}px,${dy * 0.75}px) rotate(${d}deg) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) rotate(${d}deg) scale(.3)`, opacity: 0 }]),
          { duration: n.shardDur, delay: hit });
      }
    };

    return {
      // 작은 효과: 조준선. 쏘는 순간 벌어졌다가 다시 모인다
      tap2(r) {
        const open = tap.bloom + Math.min(tap.bloomMax, streak() * tap.bloomStep);
        for (let i = 0; i < 4; i++) {
          const at = (d) => `translate(${[0, d, 0, -d][i]}px,${[-d, 0, d, 0][i]}px) rotate(${i * 90}deg)`;
          spawn(r.cx, r.cy, bar(tap.lineW, tap.lineH, pal.red, `box-shadow:0 0 0 .75px ${pal.ink}66`),
            [{ transform: at(tap.gap), opacity: 1 }, { transform: at(open), opacity: 1, offset: 0.18 }, { transform: at(tap.gap + 2), opacity: 1, offset: 0.7 }, { transform: at(tap.gap), opacity: 0 }],
            { duration: tap.crossDur, easing: LINEAR });
        }
      },
      tap3(r, prev, node) {
        nudgeKey(node);
        const k = node && node.dataset.k;
        if (k === 'return') return;   // 리턴은 send가 맡는다
        if (k === 'space') {          // 단어 뒤가 아니어도 스페이스는 항상 3점사
          for (let i = 0; i < space.shots; i++) {
            const x = r.cx + (i - (space.shots - 1) / 2) * space.step, t = i * space.gap;
            shot(x, r.cy + space.wobble, t, space.shards, space);
            casing(x, r.cy, t, space.casingDur);
          }
          return;
        }
        shot(r.cx, r.cy, 0, tap.shards, tap);
        this.tap2(r);
        casing(r.cx + r.w * 0.3, r.y + 6, 0, tap.casingDur);
      },
      // 단어: 3점사가 끝나는 순간 명중 배지가 박히고 양옆으로 날개 줄이 펴진다
      word(r) {
        const y = r.y - word.lift + word.size / 2;
        for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
          const at = (x, s) => `translate(${side * x}px,0px) scale(${side * s},1)`, row = i * word.wingStep;
          spawn(r.cx, y - word.wingStep / 2 + row, { cls: 'ico', w: word.wingW - i * 8, h: word.wingH, html: `<svg viewBox="0 0 26 9" preserveAspectRatio="none"><path d="M0 0H26L18 9H6Z" fill="${i ? pal.silver : pal.red}"/></svg>` },
            late([{ transform: at(word.wingFrom - row / 2, 0.2), opacity: 1 }, { transform: at(word.wingTo - row / 2, 1), opacity: 1, offset: 0.4 }, { transform: at(word.wingTo - row / 2, 1), opacity: 1, offset: 0.75 }, { transform: at(word.wingTo + word.wingGap, 0.4), opacity: 0 }]),
            { duration: word.wingDur, delay: word.wingDelay });
        }
        spawn(r.cx, y, { cls: 'ico', html: svg.badge, w: word.size, h: word.size },
          late([{ transform: `scale(${word.from})`, opacity: 0.2 }, { transform: 'scale(.92)', opacity: 1, offset: 0.16 }, { transform: 'scale(1)', opacity: 1, offset: 0.26 }, { transform: 'scale(1)', opacity: 1, offset: 0.78 }, { transform: 'scale(1.12)', opacity: 0 }]),
          { duration: word.dur, delay: word.delay, easing: LINEAR });
      },
      // 보내기: 리턴 키에서 저격탄 한 줄기가 판을 가로지르고, 잠시 뒤 볼트를 당겨 큰 탄피가 튀어나온다
      send(b) {
        const x = b.w - 49, y = b.keysBottom - 24, ex = -30, ey = b.keysTop + 16;
        const len = Math.hypot(x - ex, y - ey), deg = (Math.atan2(y - ey, x - ex) * 180) / Math.PI, mx = (x + ex) / 2, my = (y + ey) / 2;
        spawn(b.w / 2, b.h / 2, bar(b.w, b.h, pal.hot), [{ opacity: send.flash }, { opacity: 0 }], { duration: send.flashDur, easing: 'ease-out' });
        for (let i = 0; i < send.slashes; i++) {
          const w = send.slashW, sx = b.w - 60 - i * 110;
          spawn(sx, b.h / 2, { cls: 'ico', w: w + b.h * 0.4, h: b.h, html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M65 0H100L35 100H0Z" fill="${i === 1 ? pal.silver : pal.red}"/></svg>` },
            late([{ transform: 'translateX(70px) scale(.1,1)', opacity: send.slashO }, { transform: 'translateX(0px) scale(1,1)', opacity: send.slashO, offset: 0.35 }, { transform: 'translateX(-60px) scale(.05,1)', opacity: 0 }]),
            { duration: send.slashDur, delay: i * send.slashGap });
        }
        spawn(mx, my, bar(len, send.smokeH, `linear-gradient(90deg,transparent,${pal.silver})`),
          [{ transform: `rotate(${deg}deg) scale(1,.6)`, opacity: 0.8 }, { transform: `translateY(-10px) rotate(${deg}deg) scale(1,2.2)`, opacity: 0 }], { duration: send.smokeDur, easing: LINEAR });
        spawn(mx, my, bar(len, send.beamH, `linear-gradient(${pal.fire} 24%,${pal.hot} 24% 76%,${pal.fire} 76%)`),
          [{ transform: `rotate(${deg}deg) scale(1,1)`, opacity: 1 }, { transform: `rotate(${deg}deg) scale(1,.7)`, opacity: 1, offset: 0.25 }, { transform: `rotate(${deg}deg) scale(1,.05)`, opacity: 0 }], { duration: send.beamDur, easing: LINEAR });
        spawn(x, y, { cls: 'ring', w: send.ring, h: send.ring, style: `--c:${pal.silver}` }, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: send.ringDur });
        spawn(x, y, { cls: 'ico', html: svg.muzzle, w: send.muzzle, h: send.muzzle },
          [{ transform: 'rotate(20deg) scale(.5)', opacity: 1 }, { transform: 'rotate(20deg) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'rotate(20deg) scale(.6)', opacity: 0 }], { duration: send.muzzleDur, easing: LINEAR });
        for (let i = 0; i < send.shards; i++) {
          const dx = send.reachX, dy = send.reachY, a = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          spawn(x, y, { cls: 'ico', html: svg.shard, w: send.shardW, h: send.shardH },
            [{ transform: `translate(0,0) rotate(${a}deg) scale(1)`, opacity: 1 }, { transform: `translate(${dx * 0.8}px,${dy * 0.8}px) rotate(${a}deg) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) rotate(${a}deg) scale(.3)`, opacity: 0 }], { duration: send.shardDur });
        }
        spawn(x, y - 20, { cls: 'ico', html: svg.casing, w: send.casingW, h: send.casingH }, late(arc(send.throwX, -send.throwY, send.fall, send.spin, 1, 1)), { duration: send.casingDur, delay: send.boltDelay });
      },
    };
  },
});
})();
