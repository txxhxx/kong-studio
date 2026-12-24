/* <캐릭터 이름> · "<테마 이름>" — 컨셉 한 줄 / 재질 / 포인트 소품 (3~5줄 이내로) */
KKThemes.register({
  id: 'my-theme',                         // 영문 소문자·숫자·하이픈. 파일명, assets/<id>.png와 같아야 함
  name: 'Theme Name',
  fxNames: ['Lv.2 effect', 'Lv.3 effect'],
  character: {
    name: '이름콩', en: 'Name', label: '한 줄 설명', rarity: '일반', art: 'assets/my-theme.png',
    material: '몸 재질, 포인트 소품 한 개',
    prompt: 'A small cute creature whose whole body is a single ...',
  },

  style: {
    '--kk-board': '#f4f4f6',
    '--kk-key': '#ffffff', '--kk-key-fg': '#1c1c1e', '--kk-key-edge': 'inset 0 -2px 0 #d0d0d4',
    '--kk-mod': '#d9d9de', '--kk-mod-fg': '#1c1c1e', '--kk-mod-edge': 'inset 0 -2px 0 #b8b8be',
    '--kk-ret': '#2f8ae6', '--kk-ret-fg': '#ffffff', '--kk-ret-edge': 'inset 0 -2px 0 #1f6bb8',
    '--kk-radius': '8px',
    '--kk-accent': '#2f8ae6',
  },
  press: '#2f8ae6',
  pal: { a: '#2f8ae6' },
  svg: {},

  fx: ({ spawn, arc, R }) => ({
    tap2(r) { spawn(r.cx, r.y + 4, { cls: 'dot', w: 8, h: 8, style: 'background:#2f8ae6' }, arc(R(-20, 20), -20, 20, 0), { duration: 450 }); },
    tap3(r) { this.tap2(r); },
    word(r) { spawn(r.cx, r.cy, { cls: 'ring', w: 40, h: 40 }, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 600 }); },
    send(b) { spawn(b.w / 2, b.keysTop, { cls: 'ring', w: 80, h: 80 }, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(2)', opacity: 0 }], { duration: 900 }); },
  }),

  sound: ({ tone, jitter }) => ({
    letter: () => tone({ f: jitter(900), dur: 0.05, vol: 0.4 }),
    space: () => tone({ f: jitter(600), dur: 0.07, vol: 0.4 }),
    delete: () => tone({ f: jitter(500), dur: 0.05, vol: 0.4 }),
    mod: () => tone({ f: jitter(600), dur: 0.05, vol: 0.4 }),
    return: () => tone({ f: 1318, dur: 0.3, vol: 0.28 }),
    levelup: () => [880, 1109, 1318, 1760].forEach((f, i) => tone({ f, t: i * 0.08, dur: 0.3, vol: 0.25 })),
  }),
});
