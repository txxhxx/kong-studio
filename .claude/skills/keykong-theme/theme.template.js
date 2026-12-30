/* <캐릭터 이름> · "<테마 이름>" — 컨셉 한 줄 / 재질 / 포인트 소품 (3~5줄 이내로)
   이름·색·소리·효과 수치는 my-theme.json에 있다. 여기에는 웹에서만 쓰는 그림과 효과 동작만 둔다 */
KKThemes.register({
  id: 'my-theme',                         // 영문 소문자·숫자·하이픈. 두 파일 이름, assets/<id>/<id>.png와 같아야 함
  style: {
    '--kk-board-image': 'none',           // 판 무늬 (SVG나 그라데이션). JSON으로 못 적는 토큰만 여기에
  },
  svg: {},

  // n = JSON의 effects. [최소, 최대]로 적은 수치는 읽을 때마다 새 난수가 나온다 (두 번 쓸 값은 변수에 담는다)
  fx: ({ spawn, arc, pal, n: { tap, word, send } }) => ({
    tap3(r) {
      for (let i = 0; i < tap.dots; i++) {
        spawn(r.cx, r.y + tap.lift, { cls: 'dot', w: tap.size, h: tap.size, style: `background:${pal.a}` }, arc(tap.reachX, tap.rise, tap.fall, 0), { duration: tap.dur });
      }
    },
    word(r) { spawn(r.cx, r.cy, { cls: 'ring', w: word.size, h: word.size }, [{ transform: 'scale(.3)', opacity: 1 }, { transform: `scale(${word.grow})`, opacity: 0 }], { duration: word.dur }); },
    send(b) { spawn(b.w / 2, b.keysTop, { cls: 'ring', w: send.size, h: send.size }, [{ transform: 'scale(.3)', opacity: 1 }, { transform: `scale(${send.grow})`, opacity: 0 }], { duration: send.dur }); },
  }),
});
