/* 피트 · "Lights Out" — 포뮬러 레이싱카의 운전석. 키보드가 곧 스티어링 휠이다
   키보드: 휠의 부품을 3D로 렌더한 그림. 은은한 카본 판과 고무 그립 → 판, 얇은 검은 테를 두른 푸시 버튼 → 글자 키
          (양 끝의 버튼만 색이 있다), 숫자를 인쇄한 회전 다이얼 → 기능키, 금속 틀에 끼운 DRS 버튼 → 스페이스,
          색띠를 두른 노란 허브 → 리턴
   표시창: 추천 단어 줄은 휠의 화면이고, 그 위에 변속 LED 열다섯 개가 있다. 맨 아래에는 금속 토글 스위치 세 개
   소리: 낮게 이어지는 V10 엔진. 빠르게 칠수록 기어를 올려 가며 계속 가속하고, 멈추면 잦아든다
   효과: 키에서 키로 붉은 빛줄기가 지나간다. 쉬지 않고 칠수록 LED가 초록 → 빨강 → 파랑으로 차오르고, 끝까지 차면 변속하라고 깜박인다 */
(function () {
const BOARD = KKThemes.asset('racing-car', 'racing-car-board.webp'), KEYS = KKThemes.asset('racing-car', 'racing-car-keys.webp');
if (typeof Image !== 'undefined') for (const src of [BOARD, KEYS]) new Image().src = src; // 첫 화면 전에 미리 읽는다

// ---------- 키 부품: 한 줄로 늘어놓은 그림에서 자기 부품만 보여 준다 (원본은 tools/mascot/racing-car-keys.html의 PARTS, 순서와 폭이 같아야 한다) ----------
const PARTS = [...['black', 'green', 'orange', 'white', 'yellow', 'blue', 'red'].map((k) => [k, 33.3]),
  ['shift', 42], ['shiftOn', 42], ['del', 42], ['num', 42], ['emoji', 42], ['space', 201], ['spaceEn', 191], ['ret', 84], ['retEn', 92], ['wide', 92], ['sym', 49.26]];
const GAP = 8, HIGH = 50, AT = {};
let end = 4;
for (const [k, w] of PARTS) { AT[k] = { x: end, w }; end += w + GAP; }
const SHEET = end - 4, pc = (v) => `${Math.round(v * 1e4) / 100}%`;
// 부품은 키의 폭과 높이에 꼭 맞게 늘인다
const part = (sel, k) => `:theme ${sel} { background-size: ${pc(SHEET / AT[k].w)} ${pc(HIGH / 42)}; background-position: ${pc(AT[k].x / (SHEET - AT[k].w))} 50%; }`;
const row = (n) => `.kk-row:nth-child(${n})`, INK = '#0b0b0c';
// 색이 있는 버튼: 휠처럼 양 끝에만 둔다. [자리, 색, 글자색]
const COLORED = [[`${row(1)} .letter:first-child`, 'green', INK], [`${row(1)} .letter:last-child`, 'orange', INK], [`${row(2)} .letter:first-child`, 'white', INK], [`${row(2)} .letter:last-child`, 'yellow', INK],
  [`${row(3)} .letter:first-child`, 'blue', '#ffffff'], [`${row(3)} .letter:last-child`, 'white', INK]];
const GLOW = { green: '#3dff78', orange: '#ff7a2e', white: '#ffffff', yellow: '#ffd91f', blue: '#4b9bff', space: '#3dff78', shift: '#d25cf0', delete: '#ff3b30' };
// DRS 버튼에 인쇄한 초록 화살표의 자리. 누르면 이 자리에 불이 들어온다
const ARROWS = [[-58, 40], [-49, 49], [-40, 58]];
const arrow = (pair) => `<svg viewBox="-100.5 -21 201 42" preserveAspectRatio="none" style="filter:drop-shadow(0 0 3px ${GLOW.space})"><path d="${pair.map((c) => `M${c - 2.6}-5.4l5.2 5.4-5.2 5.4`).join('')}" fill="none" stroke="#c9ffd8" stroke-width="2.8"/></svg>`;
const SHADOW = 'drop-shadow(0 2px 2px #000000d9)';

KKThemes.register({
  id: 'racing-car',
  released: '2026-12-30',
  legends: { space: 'DRS' }, // 스페이스에 적는 글자
  noPress: true, // 누른 키의 빛은 부품 모양대로 직접 그린다
  style: { '--kk-board-image': `url("${BOARD}")` },
  extraCss: [
    ':theme { background-size: 100% 336px; background-repeat: no-repeat; }',
    // 상점의 미리보기에는 추천 단어 줄이 없다. 아래에서 잘리는 토글 스위치 받침은 가린다
    `.shop-kb :theme { background-image: linear-gradient(#0e0f1000, #0e0f10 50%), url("${BOARD}"); background-size: 100% 13px, 100% 336px; background-position: 0 100%, 0 -44px; }`,
    // 표시창의 글자
    ':theme .kk-sug { font-size: 16px; font-weight: 700; font-style: italic; }',
    // 모양과 두께는 그림에 들어 있다. CSS는 판에 지는 그림자만 맡는다
    `:theme .kk-key { background-color: transparent; background-image: url("${KEYS}"); background-repeat: no-repeat; box-shadow: none; filter: ${SHADOW}; font-weight: 700; }`,
    `:theme .kk-key.is-down { filter: ${SHADOW} brightness(1.18); z-index: 5; }`,
    ':theme .kk-key.letter { font-size: 21px; border-radius: 15px; }',
    ':theme .kk-key.mod { color: #ffffff; font-size: 10.5px; border-radius: 21px; }',
    ':theme .kk-key.mod svg { scale: .74; }',
    ':theme .kk-key.w-emoji { font-size: 15px; }',
    ':theme .kk-key.space { font-size: 19px; font-weight: 900; font-style: italic; letter-spacing: .06em; border-radius: 9px; }',
    ':theme .kk-key.ret { font-size: 14px; border-radius: 21px; }',
    ':theme .kk-key.ret svg { scale: .92; stroke-width: 2.4; }',
    part('.letter', 'black'),
    part('.letter.w-sym', 'sym'), // 기호 자판의 셋째 줄은 키가 넓다
    ...COLORED.flatMap(([at, k, ink]) => [part(`${at}:not(.w-sym)`, k), `:theme ${at}:not(.w-sym) { color: ${ink}; }`]),
    part('.mod[data-k="shift"]', 'shift'), part('.mod[data-k="shift"].is-on', 'shiftOn'), // 시프트를 켜면 다이얼이 돌아가 있다
    part('.mod[data-k="symbols"]', 'shift'), part('.mod[data-k="numbers"]', 'shiftOn'),
    part('.mod[data-k="delete"]', 'del'),
    part('.mod[data-k="layer"]', 'wide'), part('.space', 'spaceEn'), part('.ret', 'retEn'), // 영문 자판의 맨 아랫줄
    part(`${row(4)}:has(.w-emoji) .mod[data-k="layer"]`, 'num'), part('.mod.w-emoji', 'emoji'),
    part(`${row(4)}:has(.w-emoji) .space`, 'space'), part(`${row(4)}:has(.w-emoji) .ret`, 'ret'),
    ':theme .kk-pop { background: linear-gradient(180deg, #2a2b2e 0%, #17181a 34%, #0d0e0f 100%); color: #ffffff; font-weight: 700; }',
  ].join('\n'),

  fx: ({ spawn, nudgeKey, streak, rectOf, keys, kk, pal, n: { leds, tap, word, send } }) => {
    const LINEAR = 'linear', EASE = 'cubic-bezier(.3,.1,.3,1)';
    const wide = () => kk.offsetWidth / 393; // 판 그림은 폭에 맞춰 줄어든다
    // 지연 시간 동안 첫 장면이 미리 보이지 않게 투명하게 시작한다
    const delayed = (frames) => [{ ...frames[0], opacity: 0 }, { ...frames[0], offset: 0.02 }, ...frames.slice(1)];
    // 변속 LED: from번째부터 to번째 앞까지 켠다. 색은 다섯 개씩 초록, 빨강, 파랑
    let lamps = []; // 지금 켜져 있는 회전수 LED
    const COLORS = [pal.go, pal.red, pal.blue];
    function light(from, to, frames, o, color) {
      if (!kk.querySelector('.kk-bar').offsetHeight) return; // 표시창이 없는 상점의 미리보기
      const s = wide(), p = leds.pitch * s;
      for (let g = 0; g < 3; g++) {
        const a = Math.max(from, g * 5), b = Math.min(to, g * 5 + 5), c = color || COLORS[g];
        if (b <= a) continue;
        const n = spawn(kk.offsetWidth / 2 + ((a + b) / 2 - 7.5) * p, leds.y, { w: (b - a) * p, h: 22, style: `background:radial-gradient(${3.6 * s}px 1.9px at 50% 50%,#ffffff 0 45%,${c} 100%,transparent),radial-gradient(${7.5 * s}px 8px at 50% 50%,color-mix(in srgb,${c} 75%,transparent),transparent);background-size:${p}px 100%` }, frames, o);
        if (n) lamps.push(n);
      }
    }
    // 새로 켜기 전에 앞의 불을 치운다. 빠르게 쳐도 조각이 쌓이지 않는다
    const dark = () => { for (const n of lamps) n.remove(); lamps = []; };
    const partOf = (node) => {
      if (node.classList.contains('letter')) return Object.keys(AT).find((k) => k in GLOW && COLORED.some(([at, c]) => c === k && node.matches(`${at}:not(.w-sym)`)));
      return node.dataset.k;
    };
    const LETTER = '15px', corner = (q) => (Math.abs(q.w - q.h) < 2 ? '50%' : q.w < 60 ? LETTER : q.h > q.w / 3 ? '21px' : '9px');
    // 부품 둘레가 안쪽에서 켜진 듯 빛난다
    function halo(q, color, dur, delay = 0, peak = 1) {
      spawn(q.cx, q.cy, { w: q.w, h: q.h, style: `border-radius:${corner(q)};box-shadow:inset 0 0 0 1.6px ${color},inset 0 0 7px ${color},0 0 13px 2px color-mix(in srgb,${color} 70%,transparent)` },
        [{ opacity: 0 }, { opacity: peak, offset: 0.14 }, { opacity: 0 }], { duration: dur, delay, easing: LINEAR });
    }

    // 머리(오른쪽)는 희고 꼬리는 붉게 사라지는 가는 빛과, 그 둘레의 옅은 번짐
    const hair = (w, h, glow) => ({ w, h: glow, style: `background:linear-gradient(90deg,transparent,${pal.red} 60%,${pal.white} 94%) 50%/100% ${h}px no-repeat,radial-gradient(50% 50% at 74% 50%,${pal.halo},transparent)` });

    return {
      tap3(r, prev, node) {
        nudgeKey(node);
        // 에이펙스 라인: 앞에 누른 키에서 지금 키까지 붉은 빛이 지나간다
        const dx = prev ? r.cx - prev.x : 0, dy = prev ? r.cy - prev.y : 0, d = Math.hypot(dx, dy);
        const linked = d > 8 && d <= tap.maxJump, len = linked ? d + 12 : tap.solo, at = `rotate(${linked ? Math.atan2(dy, dx) : 0}rad)`;
        spawn(linked ? prev.x + dx / 2 : r.cx, linked ? prev.y + dy / 2 : r.y + r.h - 1, hair(len, tap.lineH, tap.glowH), [
          { transform: `${at} translateX(${-len / 2}px) scaleX(0)`, opacity: 1 },
          { transform: `${at} translateX(0) scaleX(1)`, opacity: 1, offset: 0.45 },
          { transform: `${at} translateX(${len / 2}px) scaleX(0)`, opacity: 0 },
        ], { duration: tap.lineDur, easing: 'cubic-bezier(.3,.2,.4,1)' });
        const k = partOf(node), color = GLOW[k] || pal.white;
        halo(r, k === 'return' ? pal.yellow : color, tap.haloDur);
        if (node.classList.contains('mod')) {
          // 다이얼: 둘레를 따라 빛이 한 칸 돌아간다
          spawn(r.cx, r.cy, { w: 42, h: 42, style: 'border-radius:50%;background:conic-gradient(from -40deg,transparent,#ffffffd9 40deg,transparent 44deg);-webkit-mask:radial-gradient(closest-side,transparent 64%,#000 66%);mask:radial-gradient(closest-side,transparent 64%,#000 66%)' },
            [{ transform: 'rotate(-60deg)', opacity: 1 }, { transform: `rotate(${tap.turn}deg)`, opacity: 1, offset: 0.6 }, { transform: `rotate(${tap.turn}deg)`, opacity: 0 }], { duration: tap.turnDur, easing: EASE });
        } else if (k === 'space') {
          // DRS가 열린다: 초록 화살표가 왼쪽부터 차례로 켜진다
          ARROWS.forEach((pair, i) => spawn(r.cx, r.cy, { cls: 'ico', html: arrow(pair), w: r.w, h: r.h },
            [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: tap.arrowDur, delay: i * tap.arrowStep, easing: LINEAR }));
        } else if (node.classList.contains('letter')) {
          // 푸시 버튼: 테두리에서 얇은 고리가 퍼진다
          spawn(r.cx, r.cy, { w: r.w, h: r.h, style: `border-radius:${LETTER};box-shadow:0 0 0 1.4px ${color}` },
            [{ transform: 'scale(1)', opacity: 0.9 }, { transform: `scale(${tap.ring})`, opacity: 0 }], { duration: tap.ringDur, easing: EASE });
        }
        // 회전수: 이어서 칠수록 왼쪽부터 켜지고, 끝까지 차면 모두 파랗게 깜박인다
        dark();
        const lit = Math.min(15, Math.ceil(streak() / tap.revStep));
        if (lit < 15) light(0, lit, [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: tap.revDur, easing: LINEAR });
        else light(0, 15, [{ opacity: 1 }, { opacity: 1, offset: 0.24 }, { opacity: 0.1, offset: 0.26 }, { opacity: 0.1, offset: 0.48 }, { opacity: 1, offset: 0.5 }, { opacity: 1, offset: 0.74 }, { opacity: 0 }], { duration: tap.revDur, easing: LINEAR }, pal.blue);
      },
      // 단어: DRS 버튼에 빛이 스치고, LED가 양 끝에서 가운데로 꺼져 들어온다
      word(r) {
        dark();
        // 버튼 아래 모서리를 따라 붉은 빛 한 줄기가 미끄러지고, 잔광이 뒤따른다
        for (const [w, delay, o] of [[word.lineW, 0, 1], [word.lineW * 0.6, word.echoDelay, 0.5]]) {
          const go = r.w - w * 0.5;
          spawn(r.x + w * 0.25, r.y + r.h - 1.5, hair(w, word.lineH, word.glowH), delayed([
            { transform: 'translateX(0) scaleX(.1)', opacity: o },
            { transform: `translateX(${go * 0.5}px) scaleX(1)`, opacity: o, offset: 0.5 },
            { transform: `translateX(${go}px) scaleX(.1)`, opacity: 0 },
          ]), { duration: word.lineDur, delay, easing: 'cubic-bezier(.35,.1,.25,1)' });
        }
        const g = word.gleamW;
        spawn(r.cx, r.cy, { w: r.w - 4, h: r.h - 5, style: 'border-radius:8px;overflow:hidden', html: `<b style="position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffffb3 50%,transparent 70%) 50%/${g}px 100% no-repeat"></b>` },
          [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: word.flashDur, easing: LINEAR });
        for (const dir of [-1, 1]) {
          const go = r.w / 2 - g / 2 - 2;
          spawn(r.cx, r.cy, { w: g, h: r.h - 6, style: 'background:linear-gradient(90deg,transparent,#ffffff8c,transparent)' },
            [{ transform: 'translateX(0)', opacity: 0.9 }, { transform: `translateX(${dir * go}px)`, opacity: 0 }], { duration: word.gleamDur, easing: EASE });
        }
        for (let i = 0; i < 7; i++) for (const at of [i, 14 - i]) light(at, at + 1, [{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: word.ledHold + i * word.ledStep, easing: LINEAR });
        light(7, 8, [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: word.ledHold + 8 * word.ledStep, easing: LINEAR });
      },
      // 보내기: LED가 단숨에 끝까지 차고, 파랗게 터지는 순간 빛이 휠 위를 왼쪽에서 오른쪽으로 스쳐 지나간다
      send(b) {
        dark();
        const h = b.keysBottom - b.keysTop, pass = send.pass;
        for (let i = 0; i < 15; i++) {
          const delay = i * send.ledStep, life = pass - delay;
          light(i, i + 1, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.96 }, { opacity: 0 }], { duration: life, delay, easing: LINEAR });
        }
        light(0, 15, [{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0, offset: 0.22 }, { opacity: 0, offset: 0.4 }, { opacity: 1, offset: 0.42 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }].map((f, i) => (i ? f : { opacity: 0 })), { duration: send.flashDur, delay: pass, easing: LINEAR }, pal.blue);
        // 속도: 흰빛과 붉은빛의 긴 줄기가 지나간다
        const tints = [pal.white, pal.red, pal.white, pal.yellow, pal.red, pal.blue];
        for (let i = 0; i < send.trails; i++) {
          const w = send.trailW, y = b.keysTop + h * ((i + 0.5) / send.trails) + (Math.random() - 0.5) * 10, thick = send.trailH;
          spawn(-w / 2, y, { w, h: thick, style: `border-radius:${thick}px;background:linear-gradient(90deg,transparent,${tints[i % tints.length]} 70%,#ffffff 96%);box-shadow:0 0 8px color-mix(in srgb,${tints[i % tints.length]} 45%,transparent)` },
            delayed([{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${b.w + w}px)`, opacity: 0.85 }]), { duration: send.trailDur, delay: send.trailDelay, easing: 'cubic-bezier(.5,.05,.6,.95)' });
        }
        // 지나간 자리의 부품이 저마다의 색으로 켜졌다 꺼진다
        for (const node of keys()) {
          const q = rectOf(node), k = partOf(node);
          if (q.w && q.y >= b.keysTop - 1) halo(q, k === 'return' ? pal.yellow : GLOW[k] || pal.white, send.haloDur, pass - 70 + (q.cx / b.w) * send.sweep, 0.95);
        }
        // 허브의 색띠를 따라 빛이 한 바퀴 돈다
        const ret = kk.querySelector('[data-k="return"]');
        if (ret) { const q = rectOf(ret); halo(q, pal.white, send.hubDur, 0, 0.9); }
      },
    };
  },
});

// ---------- 타이핑 소리: 이어지는 V10 엔진 (루프의 원본은 tools/sound/racing-car-engine.mjs) ----------
// 키 하나가 액셀을 한 번 밟는 것이다. 빠르게 칠수록 speed(0~1)가 계속 오르고, 회전수는 기어마다 끝까지 올랐다가 변속하며 떨어진다.
// 손을 멈추면 액셀을 놓은 엔진처럼 잦아들다가 꺼진다
const LAYERS = [3000, 3600, 4300, 5200, 6200, 7400, 8800, 10500].map((at) => ({ src: KKThemes.asset('racing-car', `racing-car-engine-${at}.wav`), at }));
const theme = KKThemes.get('racing-car'), base = theme.sound;
theme.sound = theme._own.sound = (s) => {
  const set = base(s);
  if (!s.loop) return set; // 길이를 재는 도구에는 없다
  for (const l of LAYERS) s.load(l.src);
  let speed = 0, pace = 0, gear = 0, last = -99;
  function press() {
    const e = KKThemes.valuesOf('racing-car').sounds.engine, now = s.now(), gap = now - last, [slow, fast] = e.keysPerSec, rest = (e.hold + e.coast) / 1000;
    if (gap < 0 || gap > rest) speed = pace = gear = 0;
    else {
      pace += (1 / Math.max(gap, 0.05) - pace) * 0.35;                              // 요즘 1초에 몇 글자를 치는지
      const goal = Math.max(0, Math.min(1, (pace - slow) / (fast - slow)));
      speed += (goal - speed) * (goal > speed ? e.gain : 1 - Math.exp(-gap / e.loss));
    }
    last = now;
    const was = gear;
    while (gear < e.gears.length - 1 && speed >= e.shiftAt[gear + 1]) gear++;
    while (gear > 0 && speed < e.shiftAt[gear] - 0.05) gear--;
    const lo = e.shiftAt[gear], hi = e.shiftAt[gear + 1] ?? 1, [a, b] = e.gears[gear], rpm = a + (b - a) * Math.max(0, Math.min(1, (speed - lo) / (hi - lo)));
    const cut = 1500 + 2600 * speed, vol = e.vol, up = gear > was ? 0.07 : 0;          // 변속하는 순간에는 힘이 잠깐 빠진다
    s.loop({ layers: LAYERS, from: e.idle, end: rest + 1.9, steps: [
      ...(up ? [{ t: 0, at: rpm, vol: vol * 0.6, cut: cut * 0.6, tc: 0.03 }] : []),
      // 글자마다 음높이가 튀면 출렁거린다. 밟는 느낌은 밝기로 내고, 회전수는 무거운 엔진처럼 천천히 따라간다
      { t: up, at: rpm, vol: vol * 1.08, cut: cut * 1.45, tc: up ? 0.05 : e.inertia / 1000 },
      { t: up + 0.12, at: rpm, vol, cut, tc: e.inertia / 1000 },
      { t: e.hold / 1000, at: e.idle, vol: vol * 0.55, cut: 850, tc: 0.6 },
      { t: rest, at: e.idle * 0.8, vol: 0, cut: 500, tc: 0.32 },
    ] });
  }
  const drive = (kind) => (key) => { set[kind](key); press(); };
  return { ...set, letter: drive('letter'), space: drive('space'), delete: drive('delete'), return(key) {
    set.return(key); // 차가 스쳐 지나가는 동안 엔진은 물러난다
    s.loop({ layers: LAYERS, from: 0, end: 1, steps: [{ t: 0, at: KKThemes.valuesOf('racing-car').sounds.engine.idle, vol: 0, cut: 600, tc: 0.14 }] });
    last = -99;
  } };
};
})();
