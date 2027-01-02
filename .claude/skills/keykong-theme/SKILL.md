---
name: keykong-theme
description: 키콩(KeyKong) 키보드 테마를 새로 만들거나 전체를 검수할 때의 시작점. 작업 순서, 공통 규칙, 테마 파일 형식, 마스코트 기준을 다룬다. "새 테마", "테마 검사", "테마 만들기" 요청에 사용. 키캡·배경·소리·효과·앱 이식은 아래 전용 스킬로 넘긴다.
---

# 키콩 테마 만들기

테마 하나 = 값(`themes/<id>.json`) + 웹 동작 코드(`themes/<id>.js`) + 마스코트 그림 한 장(`assets/<id>/<id>.png`). JSON은 앱도 그대로 읽는다. 여기서 확정한 뒤 KeyKong 앱의 SwiftUI 코드로 옮긴다. Lottie는 선택 사항이다.
`<id>`는 영문 소문자·숫자·하이픈. 시리즈로 묶을 때는 폴더를 나누지 않고 `character.series` 필드를 쓴다.

## 스킬 지도

테마 하나를 만들 때 이 스킬이 순서를 잡고, 부분 작업은 전용 스킬을 따른다.

| 하려는 일 | 스킬 |
|---|---|
| 스튜디오(Supabase)에 있는 테마를 항목별로 고치고 저장·되돌리기 | `kong-studio` |
| 마스코트 그림 | `mascot-design` |
| 마스코트 움직임(숨쉬기·깜빡임·폴짝), 부품 나누기 (선택) | `keykong-mascot-motion` |
| 키 색·재질·모양·글자·리턴 키 | `keykong-keycap` |
| 키보드 배경·판 무늬·상단 바 | `keykong-board` |
| 타건음·삭제음·리턴음 | `keykong-sound` |
| 글자 탭·단어 효과 | `keykong-typing-effect` |
| 엔터(보내기) 효과 | `keykong-enter-effect` |
| SwiftUI 이식·싱크·Lottie·가격·id 연결표 | `keykong-app-port` |

## 순서 (항상 이 순서)

1. `theme.template.json`과 `theme.template.js`를 `themes/<id>.json`, `themes/<id>.js`로 복사한다. JS 파일 맨 위 주석에 컨셉·재질·포인트 소품을 3~5줄로 적는다.
2. 마스코트 그림을 `assets/<id>/<id>.png`로 둔다 (아래 "마스코트 기준").
   키캡 → 배경 → 소리 → 타이핑 효과 → 엔터 효과 순으로 채운다. 각 단계는 위 스킬 지도의 전용 스킬을 따른다. 색과 재질은 마스코트에서 먼저 뽑고, 효과는 마지막에 만든다.
3. 검사한다: 먼저 `npm run check -- <id>`로 파일 형식을 본다 (규격 v1. 위반이 있으면 배포 빌드도 멈춘다). 그다음 항상 켜져 있는 공용 "콩 스튜디오"(http://localhost:5173)를 열고 `?theme=<id>`에서 "이 테마 자동 검사"를 누른다. 테마 목록은 `themes/*.js`에서 자동으로 만들어진다. **위반이 없어야 완료.** 단, 팝팝의 탭 효과 800ms는 의도한 예외라 "위반"으로 나와도 줄이지 않는다.
4. 효과가 확정되면 앱으로 옮긴다 (`keykong-app-port` 스킬).
5. 실기기의 키보드 확장에서 확인한다 (`keykong-app-port`의 "앱에서 확인").

**서버는 5173 하나를 모든 세션이 같이 쓴다.** `node server.mjs`를 직접 실행하거나 다른 포트로 새 서버를 켜지 않고, 공용 서버를 끄지도 않는다. 테마·그림을 고치면 새로고침만 하면 되고, 서버 코드를 고치면 자동으로 재시작된다. 접속이 안 될 때만 `launchctl kickstart gui/$(id -u)/com.abx.kongstudio.dev`로 다시 켜고, 그래도 안 되면 `~/Library/Logs/kongstudio-dev.log`를 확인한다. 예외: 별도 worktree에서 작업할 때는 5173에 원래 폴더의 내용이 보이므로 `PORT=<다른 포트> node server.mjs`로 따로 켜고, 끝나면 끈다.

**다른 사람이 만든 테마**는 협업 스튜디오(`/themes.html`)에서 올리고 검토한다. 제작자에게는 `/guide.html`을 보낸다. 승인된 것은 파일을 직접 옮기지 말고 `node tools/pull-theme.mjs <id>`로 가져온 뒤 3번부터 이어서 한다. 받은 코드는 로컬에서 격리 없이 실행되므로 승인 전에 코드를 읽는다. 자세한 것은 `supabase/README.md`.

Lottie는 기본 순서에 없다. 필요한 경우만 `keykong-app-port`의 Lottie 절을 따른다.

엔진 파일(`studio/` 안의 `fx.js`, `sound.js`, `keyboard.js`, `keyboard.css`, `_core.js`)은 테마 작업 중에는 수정하지 않는다.

## 공통 규칙

수치의 원본은 `studio/_core.js`의 `RULES`다. 아래와 다르면 `_core.js`를 따른다.

| 규칙 | 값 |
|---|---|
| 키 배치 | 항상 고정. iOS 기본 키보드와 같은 크기·간격·위치 |
| 키 움직임 | 누른 키만 96%(최소 94%)로 작아지고 ≤1px 내려갔다가 80ms 안에 제자리. 반드시 `kit.nudgeKey` 사용 |
| 금지 | 옆 이동, 기울기, 100% 초과 확대, 옆 키 밀기, 키 줄 전체 흔들기. 흔들림은 배경에만 |

효과 시간 한도(탭 550 / 단어 700 / 보내기 950ms)와 조각 수(≤90)는 `keykong-typing-effect`·`keykong-enter-effect`, 글자 소리 한도는 `keykong-sound`, 글자 명암비와 스페이스 글자 규칙은 `keykong-keycap`에 있다.

움직임은 `transform`과 `opacity`만 쓴다. 키의 위치·크기를 바꾸는 `style` 속성(width, margin, transform 등)은 금지.

## 테마 파일 형식

규격 v1. 형식의 원본은 `schema/theme.v1.json`(값)과 `server/package.mjs`(파일끼리의 관계, 에셋)이고 `npm run check`가 검사한다. 스키마에 없는 항목은 위반이다.

이름·색·소리·효과 수치는 `themes/<id>.json`에, 웹에서만 쓰는 그림과 동작은 `themes/<id>.js`에 적는다. 수치를 JS에 다시 적지 않는다.

**`<id>.json`** (앱과 공용. 항목별 상세는 해당 전용 스킬. 시간은 ms, 거리는 pt, 색은 `#rrggbb` 또는 `#rrggbbaa`, 수치 자리에 `[최소, 최대]`를 적으면 쓸 때마다 난수)

- `schemaVersion`: 항상 `1`
- `id, name`, `fxNames`: `[작은 효과 이름, 탭 효과 이름]`. 화면과 Key Visual에는 두 번째 이름만 나온다
- `character`: `name, en, label, rarity, art('assets/<id>/<id>.png'), material, prompt` (`material`·`prompt`는 마스코트 재현용). `name`은 한국어, `en`은 영어 이름이고 다른 언어는 선택 항목 `names`(`ja, zh-Hans, zh-Hant, es, fr, de, pt-BR`)에 적는다. 스튜디오의 "이름 편집"에서 고칠 수 있다
- `pattern`: 앱의 판 무늬 이름(`BoardPattern`). `radius`: 키 모서리. `legendShift`: 글자를 올리는 정도(없으면 0)
- `colors`: `board, pop, bar, barDivider, icon, accent, press`. 키보드는 마스코트의 색과 재질을 이어받는다 (판=주변 세계, 키=몸 재질, 리턴·accent=포인트 소품). `press`는 누른 키 빛 색
- `keys`: `key`, `mod`, `ret`마다 `fill`(위→아래 색 목록 또는 `[{color, at}]`), `text`, `shine`(윗면 빛), `stroke`(1px 테두리), `lip {color, height}`(아래 두께), `glow {color, blur}`, `shadow {color, y, blur}`
- `palette`: 효과용 색 묶음. `effects`: `tap, word, send`의 개수·크기·거리·시간. 항목 이름은 테마마다 자유롭게 짓고, 양쪽 코드가 같은 이름으로 읽는다
- `sounds`: `letter, space, delete, mod, return`마다 음의 목록. 음 하나는 `wave`(sine, triangle, square, sawtooth) 또는 `noise`(bandpass, lowpass, highpass)에 `f, dur, vol`과 선택 항목 `to`(끝 음높이), `t`(지연), `q`, `attack`, `jitter`(음높이를 ±비율만큼 흔듦). 여러 번 쓰는 음은 `parts`에 이름을 붙여 두고 `{ "use": 이름, t, pitch, jitter, gain, note }`로 부른다. `note: true`는 키마다 다른 음, 음의 `fixed: ["f"]`는 `pitch`를 받지 않는 값. 합성으로 어려운 사실적인 소리는 `{ "sample": "assets/<id>/<파일>.wav", vol, t }`로 파일을 울린다 (앱은 아직 읽지 못한다)
- `overrides.ios`: 앱만 다르게 쓰는 값. 같은 구조로 다른 것만 적고, 목록은 통째로 바뀌고 `null`은 지운다. 합친 결과도 규격에 맞아야 한다
- `ext`: 이 테마의 JS만 읽는 값. 형식은 자유이고 앱은 읽지 않는다. 새 전용 값은 맨 위에 항목을 만들지 말고 여기에 넣는다 (블록의 `bricks`·`letters`, 바실리스크의 `sounds.ticks`, 레이싱카의 `sounds.engine`은 규격 전부터 있어 그대로 둔 예외)

**`assets/<id>/`** — `<id>.png`(마스코트)는 필수. 그 밖에는 png·jpg·webp(8MB까지)와 wav(1MB까지)만, 이름은 소문자·숫자·하이픈. 40개, 합쳐서 20MB까지. JSON에는 `assets/<id>/<파일>` 경로로, JS에는 `KKThemes.asset('<id>', '<파일>')`로 적는다. JS에 경로를 직접 적으면 위반이다 (저장소 밖에 올린 테마도 열 수 있게)

**`<id>.js`** — `KKThemes.register({...})`를 한 번만 부르고 첫 항목은 `id`다. 필수 항목은 `id`와 `fx`. JSON의 값은 엔진이 합쳐 준다.

- `style`: JSON으로 적을 수 없는 토큰만 (판 무늬 `--kk-board-image`, 특수한 키 바탕). `svg`: 효과용 그림
- `fx(kit)`: `{ tap3(r, prev, node, ch), word(r), send(b) }`. 레벨은 없고 탭은 항상 `tap3`다. `tap2`는 `tap3`가 `this.tap2(r)`로 불러 쓰는 작은 효과이며 선택 사항이다. kit: `spawn, arc, lightKey, nudgeKey, R, pick, rectOf, rowIndex, keys, streak, pal, svg, n`
  - `n`은 JSON의 `effects`. 범위 수치는 읽을 때마다 새로 뽑히므로 두 번 쓸 값은 변수에 담는다
  - `r`={x,y,w,h,cx,cy}, `b`={w,h,keysTop,keysBottom}. 조각 모양(`cls`): ico, petal, dot, bar, glyph, eye, confetti, ribbon, px, coin, scan, ring, wave, chip, splat, tag, underglow
- `released`: 출시일 `'YYYY-MM-DD'`. 테마 목록의 출시순 정렬에 쓴다. 웹에서만 쓰므로 JSON이 아니라 여기에 적는다 (없으면 가장 최근으로 본다)
- 맨 위 상수에서 JSON의 값이 필요하면 `KKThemes.valuesOf('<id>')`

완성된 예시: `themes/daisy.json`+`daisy.js`, `themes/porcelain-vase.json`+`porcelain-vase.js`.

## 마스코트 기준

마스코트 그림을 새로 디자인하거나 프롬프트를 쓰거나 검수할 때는 `mascot-design` 스킬을 따른다. 여기에는 기준을 따로 적지 않는다. 키보드의 색과 재질이 마스코트와 한 세트로 보여야 한다는 점만 이 스킬에서 확인한다 (아래 "눈으로 보는 검수").

## 눈으로 보는 검수

자동 검사는 그림이 열리는지, 배경 투명, 크기, 화면 점유율을 본다. 아래는 직접 확인한다.

- [ ] 실루엣만 봐도 테마 물건이 떠오르는가
- [ ] 재질이 확대해도 진짜 같은가, 번들거리지 않는가
- [ ] 얼굴이 구슬 눈 둘 + 작은 미소선 하나뿐인가, 포인트 소품이 하나뿐인가
- [ ] 기존 캐릭터·브랜드와 닮지 않았는가
- [ ] 키보드 색과 재질이 마스코트와 한 세트로 보이는가
