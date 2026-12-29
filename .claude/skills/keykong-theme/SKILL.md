---
name: keykong-theme
description: 키콩(KeyKong) 키보드 테마와 마스코트를 새로 만들거나 수정·검수할 때 사용. "새 테마", "마스코트", "테마 검사", "효과/소리 수정", "테마를 앱(SwiftUI)으로 옮기기" 같은 요청에 사용.
---

# 키콩 테마 만들기

테마 하나 = 값(`themes/<id>.json`) + 웹 동작 코드(`themes/<id>.js`) + 마스코트 그림 한 장(`assets/<id>.png`). JSON은 앱도 그대로 읽는다. 여기서 확정한 뒤 KeyKong 앱의 SwiftUI 코드로 옮긴다. Lottie는 선택 사항이다.
`<id>`는 영문 소문자·숫자·하이픈. 시리즈로 묶을 때는 폴더를 나누지 않고 `character.series` 필드를 쓴다.

## 순서 (항상 이 순서)

1. `theme.template.json`과 `theme.template.js`를 `themes/<id>.json`, `themes/<id>.js`로 복사한다. JS 파일 맨 위 주석에 컨셉·재질·포인트 소품을 3~5줄로 적는다.
2. 마스코트 그림을 `assets/<id>.png`로 둔다 (아래 "마스코트 기준").
3. 검사한다: `node server.mjs`로 "콩 스튜디오"를 열고(http://localhost:5173) `?theme=<id>`에서 "이 테마 자동 검사"를 누른다. 테마 목록은 `themes/*.js`에서 자동으로 만들어진다. **위반이 없어야 완료.** 단, 팝팝의 탭 효과 800ms는 의도한 예외라 "위반"으로 나와도 줄이지 않는다.
4. 효과가 확정되면 앱으로 옮긴다 (아래 "SwiftUI로 옮기기").
5. 실기기의 키보드 확장에서 확인한다 (아래 "앱에서 확인").

Lottie는 기본 순서에 없다. 필요한 경우만 아래 "Lottie (선택)"를 따른다.

엔진 파일(`studio/` 안의 `fx.js`, `sound.js`, `keyboard.js`, `keyboard.css`, `_core.js`)은 테마 작업 중에는 수정하지 않는다.

## 공통 규칙

수치의 원본은 `studio/_core.js`의 `RULES`다. 아래와 다르면 `_core.js`를 따른다.

| 규칙 | 값 |
|---|---|
| 키 배치 | 항상 고정. iOS 기본 키보드와 같은 크기·간격·위치 |
| 키 움직임 | 누른 키만 96%(최소 94%)로 작아지고 ≤1px 내려갔다가 80ms 안에 제자리. 반드시 `kit.nudgeKey` 사용 |
| 금지 | 옆 이동, 기울기, 100% 초과 확대, 옆 키 밀기, 키 줄 전체 흔들기. 흔들림은 배경에만 |
| 탭 효과 (tap3) | 모든 조각의 delay+duration ≤ 550ms |
| 단어 효과 (word) | ≤ 700ms |
| 보내기 (send) | ≤ 950ms |
| 동시에 떠 있는 조각 | ≤ 90 (탭 한 번에 20개 이하 권장) |
| 글자 소리 | ≤ 90ms 권장, vol 0.2~0.6 |
| 글자와 키 바탕의 명암비 | 글자 키 3:1 이상, 기능키·스페이스·리턴 4.5:1 이상 권장 (미달은 "주의") |

움직임은 `transform`과 `opacity`만 쓴다. 키의 위치·크기를 바꾸는 `style` 속성(width, margin, transform 등)은 금지.

## 테마 파일 형식

이름·색·소리·효과 수치는 `themes/<id>.json`에, 웹에서만 쓰는 그림과 동작은 `themes/<id>.js`에 적는다. 수치를 JS에 다시 적지 않는다.

**`<id>.json`** (앱과 공용. 시간은 ms, 거리는 pt, 색은 `#rrggbb` 또는 `#rrggbbaa`, 수치 자리에 `[최소, 최대]`를 적으면 쓸 때마다 난수)

- `id, name`, `fxNames`: `[작은 효과 이름, 탭 효과 이름]`. 화면과 Key Visual에는 두 번째 이름만 나온다
- `character`: `name, en, label, rarity, art('assets/<id>.png'), material, prompt` (`material`·`prompt`는 마스코트 재현용). `name`은 한국어, `en`은 영어 이름이고 다른 언어는 선택 항목 `names`(`ja, zh-Hans, zh-Hant, es, fr, de, pt-BR`)에 적는다. 스튜디오의 "이름 편집"에서 고칠 수 있다
- `pattern`: 앱의 판 무늬 이름(`BoardPattern`). `radius`: 키 모서리. `legendShift`: 글자를 올리는 정도(없으면 0)
- `colors`: `board, pop, bar, barDivider, icon, accent, press`. 키보드는 마스코트의 색과 재질을 이어받는다 (판=주변 세계, 키=몸 재질, 리턴·accent=포인트 소품). `press`는 누른 키 빛 색
- `keys`: `key`, `mod`, `ret`마다 `fill`(위→아래 색 목록 또는 `[{color, at}]`), `text`, `shine`(윗면 빛), `stroke`(1px 테두리), `lip {color, height}`(아래 두께), `glow {color, blur}`, `shadow {color, y, blur}`
- `palette`: 효과용 색 묶음. `effects`: `tap, word, send`의 개수·크기·거리·시간. 항목 이름은 테마마다 자유롭게 짓고, 양쪽 코드가 같은 이름으로 읽는다
- `sounds`: `letter, space, delete, mod, return`마다 음의 목록. 음 하나는 `wave`(sine, triangle, square, sawtooth) 또는 `noise`(bandpass, lowpass, highpass)에 `f, dur, vol`과 선택 항목 `to`(끝 음높이), `t`(지연), `q`, `attack`, `jitter`(음높이를 ±비율만큼 흔듦). 여러 번 쓰는 음은 `parts`에 이름을 붙여 두고 `{ "use": 이름, t, pitch, jitter, gain, note }`로 부른다. `note: true`는 키마다 다른 음, 음의 `fixed: ["f"]`는 `pitch`를 받지 않는 값
- `overrides.ios`: 앱만 다르게 쓰는 값. 같은 구조로 다른 것만 적고, 목록은 통째로 바뀌고 `null`은 지운다

**`<id>.js`** — `KKThemes.register({...})`를 한 번만 부른다. 필수 항목은 `id`와 `fx`. JSON의 값은 엔진이 합쳐 준다.

- `style`: JSON으로 적을 수 없는 토큰만 (판 무늬 `--kk-board-image`, 특수한 키 바탕). `svg`: 효과용 그림
- `fx(kit)`: `{ tap3(r, prev, node, ch), word(r), send(b) }`. 레벨은 없고 탭은 항상 `tap3`다. `tap2`는 `tap3`가 `this.tap2(r)`로 불러 쓰는 작은 효과이며 선택 사항이다. kit: `spawn, arc, lightKey, nudgeKey, R, pick, rectOf, rowIndex, keys, streak, pal, svg, n`
  - `n`은 JSON의 `effects`. 범위 수치는 읽을 때마다 새로 뽑히므로 두 번 쓸 값은 변수에 담는다
  - `r`={x,y,w,h,cx,cy}, `b`={w,h,keysTop,keysBottom}. 조각 모양(`cls`): ico, petal, dot, bar, glyph, eye, confetti, ribbon, px, coin, scan, ring, wave, chip, splat, tag, underglow
- `released`: 출시일 `'YYYY-MM-DD'`. 테마 목록의 출시순 정렬에 쓴다. 웹에서만 쓰므로 JSON이 아니라 여기에 적는다 (없으면 가장 최근으로 본다)
- 맨 위 상수에서 JSON의 값이 필요하면 `KKThemes.valuesOf('<id>')`

완성된 예시: `themes/daisy.json`+`daisy.js`, `themes/porcelain-vase.json`+`porcelain-vase.js`.

## SwiftUI로 옮기기

앱 저장소는 `/Users/abx/Developer/KeyKong`. **`themes/<id>.json`이 원본**이고, 앱의 `Shared/Themes/<id>.json`은 똑같은 사본이다. 값은 스튜디오에서만 고치고 `node tools/sync.mjs --push <id>`로 보낸다. 앱만 달라야 하는 값은 `overrides.ios`에 적는다. 효과가 움직이는 방식은 JS와 Swift에 따로 있으므로 JS를 먼저 고치고 앱에 반영한다. **커밋한 버전만** 앱으로 옮긴다.

**예외: 밤(`bomb`)은 앱이 원본이다.** `themes/bomb.js`는 앱의 색·효과·소리를 옮긴 것이라 스튜디오의 시간 한도를 넘는다. 고칠 때는 앱을 먼저 고치고 스튜디오에 반영하며, `themes/bomb.js`로 앱을 덮어쓰지 않는다.

**스튜디오에 없는 테마**도 앱이 원본이다: 키캡, 브릭, 테이프, 블랙캣, 바이트, 프리즘. 앱이 원본인 7종은 색·소리·효과 JSON을 만들지 않고, 값은 앱의 Swift 코드에 있다. `themes/bomb.json`은 스튜디오의 "이름 편집"이 쓰는 `id`와 `character`만 담는다. `app-map.json`에 `"source": "app"`으로 표시한다.

### id 연결표

`themes/app-map.json`에 앱의 키콩 16종이 어느 테마와 상품에 이어지는지 적혀 있다. 앱의 `Shared/Kong.swift`가 바뀌면 같이 고친다.

| 항목 | 뜻 |
|---|---|
| `theme` | 테마 `<id>`. 앱의 `Kong.art`, 스티커 이름과 같다 |
| `kongId` | 앱의 `Kong.id`. 구매·사용 기록과 이어져 있어 바꾸지 않는다 |
| `product` | RevenueCat 상품이자 entitlement ID (`kong_` + `kongId`, `-`는 `_`로). 무료면 `null` |
| `source` | 원본이 있는 곳: `studio` 또는 `app` |

`theme`과 `kongId`가 다른 것은 둘뿐이다: 블록 `lego` → `tulip`, 밤 `bomb` → `key-cat`. 이름이 비슷한 브릭(`brick`)과 블록(`lego`)을 헷갈리지 않는다.

### 싱크 비교

`node tools/sync.mjs`가 앱이 JSON대로 움직이는지 확인한다. 기준은 `themes/<id>.json`(+ `overrides.ios`)이고, 실제 값은 앱 코드를 컴파일해 얻는다.

- `node tools/sync.mjs`: 16종 요약. `node tools/sync.mjs <id>`: 다른 점을 "JSON → 앱" 순서로. `--json`: 전체 결과
- `node tools/sync.mjs --push [id]`: JSON을 앱으로 복사한 뒤 비교. 앱 저장소에 쓰는 것은 이때뿐이다
- 비교하는 것: JSON 사본, 이름·설명·등급, 키 색과 모양, 소리의 음, 효과 조각의 개수·크기·시작점·이동·시간, id 연결표
- **비교하지 않는 것**: 효과 조각의 그림·색·회전·투명도와 중간 장면, 판 무늬의 모양, 스티커 그림, 진동. "같음"이 나와도 이것들은 눈으로 확인한다
- "일부러 다름"은 `overrides.ios`의 항목 수다. 불릿과 팝팝은 `effects: null`이라 효과를 비교하지 않는다 (앱 코드의 전용 효과)
- 커밋하지 않은 변경도 비교에 들어간다. 결과 맨 위의 "커밋 안 됨"을 확인한다
- "빠르기 곡선이 다름"은 양쪽 코드의 이징 차이다. 고치기 전에 사용자에게 확인한다

### 고칠 곳

| 파일 | 할 일 |
|---|---|
| `Shared/Kong.swift` | `Kong.all`에 한 줄 추가. `art`는 테마 `<id>`와 같게. 이미 있는 키콩의 `id`는 상품과 이어져 있으니 바꾸지 않는다. `themes/app-map.json`에도 한 줄 추가 |
| `Shared/Themes/<id>.json` | `--push`로 복사한다. 색·모양과 소리는 이것만으로 적용된다 |
| `Shared/Keyboard/KeyTheme.swift` | `tint`에 대표색 추가. 판 무늬가 새로우면 `BoardPattern`에 추가하고 `KeyboardView.swift`에서 그린다 |
| `Shared/Keyboard/KongEffects.swift` | `tap`, `word`, `send`에 `case "<id>"` 추가. 수치는 JSON의 값을 `n.dur.ms`처럼 읽는다. `burst`(홈에서 고를 때)는 JS에 없으니 `send`의 모양과 색으로 새로 만든다 |
| `Shared/Keyboard/FXLayer.swift` | 새 모양이 필요할 때만 `FXShape`에 추가하고 `FXDraw`에서 그린다. 있는 모양을 먼저 쓴다 |
| `Shared/Keyboard/SoundEngine.swift` | `voices`에 `.intro`만 추가. JSON에 없으니 테마 소리에 맞춰 앱에서 새로 만든다 |
| `Shared/Keyboard/Haptics.swift` | 묵직하거나 단단한 재질이면 `feel`에 추가. 없으면 말랑한 진동 |
| `KeyKong/Stickers.xcassets` | `<id>.imageset`에 스티커. `assets/<id>.png`를 앱의 `Tools/make-sticker.swift`로 바꿔 만든다 (여백 제거, 홀로그램 테두리, 긴 변 640px). 명령은 그 파일 맨 위 주석 |

유료 키콩은 RevenueCat 상품도 필요하다. 상품은 사용자가 직접 만들도록 안내한다.

### 효과 대응표

| Studio (JS) | 앱 (Swift) |
|---|---|
| `spawn(x, y, {cls, w, h}, frames, {duration, delay})` | `Particle(at:shape:w:h:color:poses:dur:delay:)`. 시간은 ms가 아니라 초 |
| `offset`, `translate`, `rotate`, `scale`, `opacity` | `Pose(t, x:, y:, rot:, s:/sx:/sy:, o:)` |
| 기본 이징 `OUT` | 기본값 `UnitCurve.kong`. 둘 다 효과 전체에 한 번 적용하므로 구간마다 나누지 않는다 |
| `R(a, b)` | `r(a, b)`. 난수는 고정값으로 굳히지 않는다 |
| `prev`, `streak`, `ch` | `previous`, `streak`, `char` |
| `box-shadow`, `drop-shadow` | `glow:` |

- `tap3`를 `tap`으로 옮기고, `tap2`는 `tap3`가 불러 쓰는 부분만 옮긴다
- **`arc()`는 이름만 같다.** JS는 키프레임 3개(0·45·100%), Swift는 4개(0·40·78·100%)이고 `s0` 기본값도 다르다(0.6 / 0.4). 궤적을 똑같이 맞추려면 `arc` 대신 `Pose` 3개를 직접 쓴다
- `Pose`는 이동 → 회전 → 크기 순서로 적용된다. JS의 `transform` 순서가 다르면 결과를 보고 맞춘다
- 매 프레임 블러를 걸지 않는다. 빛은 `glow:`로 주면 `FXSprite`가 한 번만 그려 두고 다시 쓴다
- 시간 한도와 조각 90개 제한은 앱에서도 같다. `uncapped`로 제한을 피하지 않는다
- 동작 줄이기가 켜져 있으면 키보드는 효과를 띄우지 않는다. `KeyboardModel`이 처리하므로 테마에서 따로 할 일은 없다

### 앱에서 확인

- [ ] 앱과 키보드 확장이 모두 빌드된다
- [ ] `node tools/sync.mjs <id>`가 "같음"이거나, 남은 차이가 의도한 것이다
- [ ] Studio와 나란히 놓고 탭, 단어, 보내기, 소리를 비교했다
- [ ] 실기기에서 빠르게 연타해도 끊기거나 키보드가 꺼지지 않는다 (확장은 메모리가 빠듯하고, 웹과 시뮬레이터로는 알 수 없다)
- [ ] 진동이 재질과 어울린다

실기기 확인을 못 했으면 완료라고 하지 말고, 남은 항목을 사용자에게 알린다.

## Lottie (선택)

기본으로는 만들지 않는다. 앱에 Lottie 라이브러리가 없어 만들어도 SwiftUI로 다시 그려야 한다. 아래 경우에만 만든다.

- 레이어가 많고 타이핑과 상관없이 늘 똑같이 재생되는 큰 연출을 미리 잡아볼 때 (예: 앱의 `BombDrawing.swift`에 있는 `Kaboom`)
- 사용자가 Lottie 파일을 달라고 했을 때

필요한 효과만 `lottie/<id>/{tap2,tap3,word,send}.json`으로 만들고, 4개를 다 채우지 않아도 된다. **코드 효과가 원본**이고, Lottie가 있는 효과를 고치면 Lottie도 같이 고친다.

- 프레임 60fps, 길이는 공통 규칙의 효과별 한도(탭 550 / 단어 700 / 보내기 950ms)와 같다. 한도는 **지연(delay)을 포함해** 센다
- 캔버스와 원점:

  | 효과 | 캔버스 | 원점 |
  |---|---|---|
  | tap2, tap3 | 160×120 | 캔버스 가운데 = 코드의 효과 시작점 (데이지는 누른 키 윗변, 도자기는 키 중심) |
  | word | 200×160 | 가운데 = 스페이스 바 중심 |
  | send | 393×260 | 왼쪽 위 = 키보드 판의 왼쪽 위 (코드의 board 좌표와 같음) |

- 조각 하나 = 레이어 하나, `transform`(위치·크기·회전)과 `opacity`만 움직인다. 이미지·마스크·이펙트·표현식은 쓰지 않는다 (iOS Lottie와 저사양 기기 호환)
- 코드의 난수(`R`)는 고정값으로 굳힌다. 코드 `arc()`는 0%·45%·100% 세 키프레임이므로 Lottie도 같은 모양으로 옮긴다. 코드의 이징은 효과 전체에 한 번 걸리므로, 키프레임 구간마다 이징을 넣으면 중간에 멈칫한다

## 마스코트 기준

> 마스코트 그림을 새로 디자인하거나 검수할 때는 `mascot-design` 스킬을 먼저 따른다. 아래는 요약이며, 다르면 `mascot-design`이 우선한다.

테마 속 물건 하나가 진짜 재질 그대로 작은 생명체가 된 것처럼, 3D로 직접 모델링해 스튜디오에서 렌더한 높은 퀄리티.

- **형태**: 몸 전체가 테마 물건 하나의 한 덩어리 실루엣. 머리·몸 구분 없음. 팔다리는 작고 단순하게 또는 없음. 포인트 소품은 딱 하나. 살짝 비대칭
- **얼굴**: 작고 반짝이는 검은 구슬 눈 두 개(또는 단추 눈, 한 테마에 한 방식). 입은 없거나 작은 선 하나. 과장된 표정 금지
- **재질**: 실제 재질의 결이 확대해도 살아 있게. 몸은 재질 하나, 소품만 다른 재질. 싸구려 플라스틱 장난감 느낌 금지. 색은 2~3가지 안에서 그라데이션
- **렌더**: 크고 부드러운 키 라이트 + 은은한 림 라이트. 정면 또는 3/4 정면, 전신, 피사계 심도 없음
- **파일**: 배경 투명 PNG, 정사각형 1024×1024 이상, 캐릭터가 화면의 약 80%를 차지하고 가운데. 글자·로고·워터마크·테두리 없음. 새 마스코트에는 무지개 반짝이 스티커 테두리를 쓰지 않는다 (기존 일부 테마만 해당)
- **금지**: 실존 캐릭터·브랜드 마스코트를 닮게 만들기, 2D·카툰 외곽선·셀 셰이딩·로우폴리·픽셀 아트, 사실적인 사람 얼굴·이빨·큰 입, 장식 과다

그림 생성 프롬프트 틀:

```
A small cute creature whose whole body is a single [THEME OBJECT], made of [MATERIAL with texture detail].
One-piece rounded silhouette, slightly asymmetric, body and face are the same shape, no separate head.
Two tiny glossy black bead eyes[, a tiny simple smile]. [Short stubby legs / tiny arms / no limbs].
One small accent: [ACCENT].
Hand-sculpted high-end 3D character, physically based materials, visible micro texture,
soft studio lighting with large softbox and gentle rim light, front or three-quarter view, full body, centered,
isolated on a transparent background, no text, no logo, no border.
```

제외: `plastic toy, glossy vinyl, cartoon outline, 2D, cel shading, low poly, pixel art, text, logo, watermark, sticker border, rainbow glitter, realistic human face, teeth, multiple accessories, dramatic shadows, busy background`

## 눈으로 보는 검수

자동 검사는 그림이 열리는지, 배경 투명, 크기, 화면 점유율을 본다. 아래는 직접 확인한다.

- [ ] 실루엣만 봐도 테마 물건이 떠오르는가
- [ ] 재질이 확대해도 진짜 같은가, 번들거리지 않는가
- [ ] 얼굴이 구슬 눈 + (선택) 작은 입뿐인가, 포인트 소품이 하나뿐인가
- [ ] 기존 캐릭터·브랜드와 닮지 않았는가
- [ ] 키보드 색과 재질이 마스코트와 한 세트로 보이는가
