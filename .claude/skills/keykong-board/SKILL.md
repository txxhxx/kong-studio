---
name: keykong-board
description: 키콩(KeyKong) 테마의 키보드 배경(판 색·판 무늬·상단 바·아이콘 색)을 만들거나 고칠 때 사용. "키보드 배경", "판 무늬", "board", "배경 색", "pattern" 같은 요청에 사용.
---

# 키콩 키보드 배경

판(board)은 마스코트가 사는 **주변 세계**다. 키캡(`keykong-keycap`)이 몸 재질이라면 판은 그 몸이 놓인 바닥이다. 공통 규칙과 파일 형식은 `keykong-theme`을 먼저 본다.

## 어디에 적나

`themes/<id>.json`:

- `colors`: `board`(판), `pop`(키를 눌렀을 때 떠오르는 말풍선), `bar`(상단 바), `barDivider`, `icon`, `accent`, `press`(누른 키 빛)
- `pattern`: 앱의 판 무늬 이름(`BoardPattern`). 없으면 `"none"`

`themes/<id>.js`:

- `style`: JSON으로 못 적는 토큰만. 판 무늬 `--kk-board-image` 등

## 규칙

- 배경은 키보다 **차분해야** 한다. 키가 먼저 보이고 판은 분위기만 만든다
- 키 윗면과 판의 명도 차이를 확보한다. 키 가장자리가 판에 묻히면 안 된다
- 무늬는 반복 패턴이나 은은한 그라데이션. 글자·로고·큰 그림을 판에 넣지 않는다
- 움직이는 배경(흔들림 등)은 **배경에만** 허용된다. 키와 키 줄은 움직이지 않는다 (`keykong-theme`의 금지 규칙)
- 효과가 판 전체에 깔리는 경우(`underglow` 조각 등)는 `keykong-enter-effect`를 따른다
- 앱에서 새 판 무늬가 필요하면 `BoardPattern`에 추가하고 `KeyboardView.swift`에서 그린다 (`keykong-app-port`)

## 확인

스튜디오 `?theme=<id>`의 밝은 배경·어두운 배경 둘 다에서 키 가장자리, 상단 바 아이콘, 말풍선이 읽히는지 본다. 판 무늬의 모양은 sync가 비교하지 않으므로 앱에서도 눈으로 확인한다.
