---
name: keykong-typing-effect
description: 키콩(KeyKong) 테마의 타이핑 효과(글자를 누를 때의 탭 효과 tap3/tap2, 단어를 완성할 때의 word 효과)를 만들거나 고칠 때 사용. "타이핑 이펙트", "탭 효과", "tap3", "단어 효과", "word", "fx" 같은 요청에 사용.
---

# 키콩 타이핑 이펙트

글자 키를 누를 때(`tap3`)와 단어가 끝날 때(`word`)의 효과. 공통 규칙과 파일 형식은 `keykong-theme`을 먼저 본다. 엔터(보내기)는 `keykong-enter-effect`.

## 어디에 적나

- 수치: `themes/<id>.json`의 `effects.tap`, `effects.word`, `palette`. 항목 이름은 테마마다 자유, JS가 같은 이름으로 읽는다. 수치를 JS에 다시 적지 않는다
- 동작: `themes/<id>.js`의 `fx(kit)`
  - `tap3(r, prev, node, ch)`: 항상 이것. `tap2`는 `tap3`가 `this.tap2(r)`로 불러 쓰는 작은 효과(선택)
  - `word(r)`: `r`={x,y,w,h,cx,cy}. 원점은 스페이스 바 중심
- kit: `spawn, arc, lightKey, nudgeKey, R, pick, rectOf, rowIndex, keys, streak, pal, svg, n`
  - `n`은 JSON의 `effects`. 범위 수치 `[최소, 최대]`는 읽을 때마다 새로 뽑히므로 두 번 쓸 값은 변수에 담는다
  - 조각 모양(`cls`): ico, petal, dot, bar, glyph, eye, confetti, ribbon, px, coin, scan, ring, wave, chip, splat, tag, underglow

## 규칙

| 규칙 | 값 |
|---|---|
| 탭 효과 (tap3) | 모든 조각의 delay+duration ≤ 550ms |
| 단어 효과 (word) | ≤ 700ms |
| 동시에 떠 있는 조각 | ≤ 90 (탭 한 번에 20개 이하 권장) |
| 키 움직임 | 누른 키만 96%(최소 94%)로 작아지고 ≤1px 내려갔다가 80ms 안에 제자리. 반드시 `kit.nudgeKey` |
| 금지 | 옆 이동, 기울기, 100% 초과 확대, 옆 키 밀기, 키 줄 전체 흔들기 |

- 움직임은 `transform`과 `opacity`만. 매 프레임 블러 금지
- 효과는 누른 키 **주변**에서 생기고 사라진다. 다음 키 입력을 가리지 않게 작고 빠르게
- 연타해도 보기 좋도록 `R`(난수)로 매번 조금씩 다르게. 이전 키(`prev`)·연속 입력(`streak`)을 쓰면 리듬이 생긴다
- 예외: 팝팝의 탭 효과 800ms는 의도한 예외라 "위반"이 나와도 줄이지 않는다
- Lottie가 있는 효과를 고치면 Lottie도 같이 고친다 (`keykong-app-port`)

## 확인

스튜디오 `?theme=<id>`에서 "이 테마 자동 검사"로 위반이 없는지 확인하고, 빠르게 연타해서 조각이 쌓여 키를 가리지 않는지 눈으로 본다. 앱으로 옮길 때 `arc()`가 JS와 Swift에서 다르게 움직이는 점에 주의 (`keykong-app-port`의 효과 대응표).
