/* 번개콩 · "Static Storm" — 전기를 머금은 유리 뇌운
   컨셉: 먹구름 낀 밤하늘에 뜬 작은 뇌운. 글자를 칠 때마다 전기가 모이고, 보내면 벼락이 친다
   재질: 속에서 빛이 스미는 우윳빛 오팔 유리 → 글자 키. 판은 먹구름색
   포인트 소품: 구름 아래로 꽂히는 볼트색 번개 하나 → 리턴 키와 accent
   효과: 앞에 누른 키에서 지금 키로 전류가 튄다. 쉬지 않고 칠수록 불꽃이 많아진다 */
(function () {
const PAL = KKThemes.valuesOf('lightning').palette, C = (k) => KKThemes.css(PAL[k]);
KKThemes.register({
  id: 'lightning',
  released: '2026-12-24',
  style: {
    // 판 무늬: 멀리서 희미하게 갈라지는 번개
    '--kk-board-image': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='132' height='132' viewBox='0 0 132 132'%3E%3Cg fill='none' stroke='%23d4ff1f' stroke-linejoin='round' stroke-linecap='round'%3E%3Cg stroke-width='1.5' stroke-opacity='.12'%3E%3Cpath d='M34 4l-7 15 9 6-12 19 7 5-9 15'/%3E%3Cpath d='M101 66l-6 14 9 7-11 18 6 6-6 14'/%3E%3C/g%3E%3Cg stroke-width='1' stroke-opacity='.08'%3E%3Cpath d='M36 25l12 7-2 9 9 7'/%3E%3Cpath d='M24 44l-10 4-3 9'/%3E%3Cpath d='M104 87l11 5 0 10'/%3E%3Cpath d='M95 80l-12 4-3 9'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E"), linear-gradient(180deg, #ffffff0f, #00000026)`,
  },
  svg: {
    cloud: `<svg viewBox="0 0 50 34"><path d="M12 31C5.5 31 2 27 2 22.5 2 18 5.5 14.5 10 14.2 10.5 7.5 15.5 3 21.5 3c4.8 0 8.8 2.6 10.7 6.7 1-.5 2.2-.7 3.3-.7 4.3 0 7.5 3.2 7.7 7.3C46.2 17.3 48 20 48 23.3 48 27.8 44.5 31 39.8 31z" fill="${C('cloud')}" stroke="${C('shade')}" stroke-width="1"/><g fill="${C('ink')}"><circle cx="17.5" cy="20.5" r="1.7"/><circle cx="31.5" cy="20.5" r="1.7"/></g><path d="M22.2 22q2.3 2.2 4.6 0" fill="none" stroke="${C('ink')}" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    bolt: `<svg viewBox="0 0 16 34"><path d="M5.5 1H14l-3.5 11.5H15L4.5 33 7 18.5H1.5z" fill="${C('volt')}" stroke="${C('edge')}" stroke-width="1" stroke-linejoin="round"/></svg>`,
  },

  fx: ({ spawn, arc, lightKey, nudgeKey, streak, R, pal, svg, n: { tap, word, send } }) => {
    // 전류 한 줄기. 흰 키 위에서도 보이게 짙은 가장자리 → 볼트색 → 흰 심지 순으로 겹쳐 그린다
    const wire = (w, h, points, thick = 1) => {
      const d = 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
      return `<svg viewBox="0 0 ${w} ${h}" fill="none" stroke-linejoin="round" stroke-linecap="round" style="overflow:visible">` +
        [[pal.halo, 9], [pal.edge, 4.2], [pal.volt, 3], [pal.hot, 1.1]].map(([c, s]) => `<path d="${d}" stroke="${c}" stroke-width="${s * thick}"/>`).join('') + '</svg>';
    };
    // 가로로 w만큼 가는 들쭉날쭉한 길. 부를 때마다 모양이 다르다
    const across = (w, h, step, jag) => {
      const n = Math.max(3, Math.round(w / step));
      let off = 0;   // 가운데로 조금씩 당겨지며 떠돈다. 위아래로 번갈아 꺾으면 톱니처럼 보인다
      return Array.from({ length: n + 1 }, (_, i) => {
        if (!i || i === n) return [(w * i) / n, h / 2];
        off = Math.max(-jag, Math.min(jag, off * 0.35 + R(-1.15, 1.15) * jag));
        return [(w * (i + R(-0.38, 0.38))) / n, h / 2 + off];
      });
    };
    const down = (w, h, step, jag) => across(h, w, step, jag).map(([x, y]) => [y, x]);
    // 깜빡: 번쩍 → 약해짐 → 다시 번쩍 → 사라짐
    const flicker = (at = '') => [
      { transform: at || 'none', opacity: 1 }, { transform: at || 'none', opacity: 0.35, offset: 0.3 },
      { transform: at || 'none', opacity: 1, offset: 0.45 }, { transform: at || 'none', opacity: 0 },
    ];
    const LINEAR = 'linear';
    const bead = (size) => ({ cls: 'dot', w: size, h: size, style: `background:${pal.volt};box-shadow:0 0 0 .75px ${pal.edge},0 0 6px ${pal.volt}` });

    return {
      // 작은 효과: 키 둘레에서 바깥으로 튀는 불꽃. 연타할수록 많아진다
      tap2(r) {
        const count = tap.sparks + Math.min(tap.chargeMax, Math.floor(streak() / tap.chargeEvery));
        const turn = R(0, 360);
        for (let i = 0; i < count; i++) {
          const deg = turn + (360 * i) / count + R(-16, 16), a = (deg * Math.PI) / 180, far = tap.reach;
          const x = Math.cos(a), y = Math.sin(a), at = `rotate(${deg + 90}deg)`;
          spawn(r.cx + x * r.w * 0.5, r.cy + y * r.h * 0.5, { cls: 'bar', w: tap.sparkW, h: tap.sparkH, style: `background:${pal.volt};box-shadow:0 0 0 .75px ${pal.edge},0 0 5px ${pal.volt}` },
            [{ transform: `translate(0,0) ${at} scale(1,.4)`, opacity: 1 }, { transform: `translate(${x * far * 0.7}px,${y * far * 0.7}px) ${at} scale(1,1)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x * far}px,${y * far}px) ${at} scale(.6,.2)`, opacity: 0 }],
            { duration: tap.sparkDur });
        }
      },
      tap3(r, prev, node) {
        nudgeKey(node);
        lightKey(r, pal.volt, 0, tap.light);
        const dx = prev ? r.cx - prev.x : 0, dy = prev ? r.cy - prev.y : 0, d = Math.hypot(dx, dy), h = tap.arcH;
        if (d > 8 && d <= tap.maxJump) {
          // 앞에 누른 키에서 전류가 건너온다. 모양이 다른 두 줄기가 이어서 번쩍인다
          const at = `rotate(${Math.atan2(dy, dx) * 57.296}deg)`;
          const jump = (thick, o) => spawn(prev.x + dx / 2, prev.y + dy / 2, { cls: 'ico', html: wire(d, h, across(d, h, tap.step, tap.jag), thick), w: d, h }, flicker(at), { easing: LINEAR, ...o });
          jump(1, { duration: tap.arcDur });
          jump(0.65, { duration: tap.echoDur, delay: tap.echoDelay });
        } else {
          // 이어질 키가 없으면 위에서 짧게 내리친다
          const w = 22, len = tap.dropH;
          spawn(r.cx, r.y - len / 2 + 2, { cls: 'ico', html: wire(w, len, down(w, len, 9, 6)), w, h: len }, flicker(), { duration: tap.echoDur, easing: LINEAR });
        }
        this.tap2(r);
      },
      // 단어: 꼬마 뇌운이 스페이스 바 위에 떠올라 번개를 꽂고, 전류가 바를 타고 퍼진다
      word(r) {
        const y = r.y - word.lift + word.h / 2;
        spawn(r.cx, y, { cls: 'ico', html: svg.cloud, w: word.w, h: word.h },
          [{ transform: 'translateY(8px) scale(.5)', opacity: 0 }, { transform: 'translateY(0) scale(1.08,.96)', opacity: 1, offset: 0.2 }, { transform: 'translateY(1px) scale(1.1,.88)', opacity: 1, offset: 0.27 }, { transform: 'translateY(-2px) scale(1)', opacity: 1, offset: 0.42 }, { transform: 'translateY(-3px) scale(1)', opacity: 1, offset: 0.78 }, { transform: 'translateY(-9px) scale(.9)', opacity: 0 }],
          { duration: word.cloudDur, easing: LINEAR });
        spawn(r.cx, y + word.h / 2 + word.boltH / 2 - 4, { cls: 'ico', html: svg.bolt, w: word.boltW, h: word.boltH, style: 'transform-origin:50% 0' },
          [{ transform: 'scale(1,.1)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1, offset: 0.12 }, { transform: 'scale(1,1)', opacity: 0.4, offset: 0.35 }, { transform: 'scale(1,1)', opacity: 1, offset: 0.5 }, { transform: 'scale(1,1)', opacity: 0 }],
          { duration: word.boltDur, delay: word.boltDelay, easing: LINEAR });
        const half = r.w / 2, h = 24;
        for (const side of [-1, 1]) {
          spawn(r.cx + (side * half) / 2, r.cy, { cls: 'ico', html: wire(half, h, across(half, h, 13, word.jag), 1.05), w: half, h, style: `transform-origin:${side < 0 ? 100 : 0}% 50%` },
            [{ transform: 'scaleX(.1)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.3 }, { transform: 'scaleX(1)', opacity: 0.4, offset: 0.5 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.62 }, { transform: 'scaleX(1)', opacity: 0 }],
            { duration: word.wireDur, delay: word.wireDelay, easing: LINEAR });
        }
        for (let i = 0; i < word.sparks; i++) spawn(r.cx, r.cy, bead(word.sparkSize), delayed(arc(word.reachX, -word.rise, word.fall, 0, 1, 0.5)), { duration: word.sparkDur, delay: word.wireDelay });
      },
      // 보내기: 리턴 키에 벼락이 꽂히고, 전류가 아랫줄부터 차례로 키보드를 훑는다
      send(b) {
        const tall = b.keysBottom - 24, x = b.w - 49, w = send.boltW;
        spawn(b.w / 2, b.h / 2, { cls: 'bar', w: b.w, h: b.h, style: `background:${pal.hot}` },
          [{ opacity: send.flash }, { opacity: 0 }], { duration: send.flashDur, easing: 'ease-out' });
        spawn(x, tall / 2, { cls: 'ico', html: wire(w, tall, down(w, tall, 24, w * 0.24), 1.7), w, h: tall }, flicker(), { duration: send.boltDur, easing: LINEAR });
        for (let i = 0; i < send.forks; i++) {
          const len = tall * R(0.45, 0.75), fx = b.w * ((i + R(0.3, 0.7)) / (send.forks + 0.6));
          spawn(fx, len / 2, { cls: 'ico', html: wire(60, len, down(60, len, 19, 13), 0.9), w: 60, h: len, style: 'transform-origin:50% 0' },
            delayed(flicker()), { duration: send.forkDur, delay: send.forkDelay, easing: LINEAR });
        }
        const row = (b.keysBottom - b.keysTop) / 4;
        for (let i = 0; i < 4; i++) {
          spawn(b.w / 2, b.keysBottom - row * (i + 0.5), { cls: 'ico', html: wire(b.w, 30, across(b.w, 30, 20, send.jag), 0.8), w: b.w, h: 30, style: 'transform-origin:100% 50%' },
            [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.35 }, { transform: 'scaleX(1)', opacity: 0.35, offset: 0.55 }, { transform: 'scaleX(1)', opacity: 0.9, offset: 0.66 }, { transform: 'scaleX(1)', opacity: 0 }],
            { duration: send.wireDur, delay: send.wireDelay + i * send.wireStagger, easing: LINEAR });
        }
        for (let i = 0; i < send.sparks; i++) spawn(x, tall, bead(send.sparkSize), delayed(arc(send.reachX, -send.rise, send.fall, 0, 1, 0.4)), { duration: send.sparkDur, delay: send.sparkDelay });
      },
    };
    // 지연 시간 동안 첫 장면이 미리 보이지 않게 투명하게 시작한다
    function delayed(frames) { return [{ ...frames[0], opacity: 0 }, { ...frames[0], offset: 0.02 }, ...frames.slice(1)]; }
  },
});
})();
