---
name: keykong-enter-effect
description: 키콩(KeyKong) 테마의 엔터(리턴·보내기) 효과 send와 리턴 키 연출을 만들거나 고칠 때 사용. "엔터 이펙트", "보내기 효과", "send", "리턴 효과" 같은 요청에 사용.
---

# 키콩 엔터 이펙트

리턴(보내기)을 눌렀을 때 키보드 판 전체에 퍼지는 가장 큰 효과(`send`). 공통 규칙과 파일 형식은 `keykong-theme`을 먼저 본다. 글자·단어 효과는 `keykong-typing-effect`.

## 어디에 적나

- 수치: `themes/<id>.json`의 `effects.send`(개수·크기·거리·시간), `palette`
- 동작: `themes/<id>.js`의 `fx(kit).send(b)`
  - `b`={w, h, keysTop, keysBottom}. 원점은 키보드 판의 왼쪽 위
  - 조각은 `kit.spawn`으로 만들고 `cls`는 `keykong-typing-effect`의 목록과 같다
- 리턴 키 모양(색·두께)은 `keykong-keycap`의 `keys.ret`, 보내기 소리는 `keykong-sound`의 `sounds.return`

## 규칙

| 규칙 | 값 |
|---|---|
| 보내기 (send) | ≤ 950ms (지연 포함) |
| 동시에 떠 있는 조각 | ≤ 90 |
| 키 | 키와 키 줄은 움직이지 않는다. 흔들림은 배경에만 |
| 움직임 | `transform`과 `opacity`만 |

- 엔터는 **한 번의 마무리 연출**이다. 가장 화려해도 되지만 950ms 안에 끝나고, 보낸 뒤 바로 다음 입력을 막으면 안 된다
- 마스코트의 포인트 소품과 재질을 가장 크게 보여 주는 순간이다. 탭·단어 효과와 같은 재료로 크기만 키운다
- 앱에서는 홈에서 테마를 고를 때 나오는 `burst`가 JS에 없다. `send`의 모양과 색으로 새로 만든다 (`keykong-app-port`)
- Lottie `send`: 캔버스 393×260, 왼쪽 위 = 키보드 판 왼쪽 위 (`keykong-app-port`의 Lottie 절)

## 확인

스튜디오 `?theme=<id>`에서 "이 테마 자동 검사"로 시간·조각 수 위반이 없는지 확인한다. 눈으로는 판 전체에서 읽히는지, 끝난 뒤 잔상이 남지 않는지, 연속으로 엔터를 쳐도 조각이 90개를 넘지 않는지.
