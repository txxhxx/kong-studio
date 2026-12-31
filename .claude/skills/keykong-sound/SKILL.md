---
name: keykong-sound
description: 키콩(KeyKong) 테마의 타이핑 사운드(글자·스페이스·삭제·기능키·리턴 소리)를 설계하거나 고칠 때 사용. "소리", "사운드", "타건음", "sounds", "효과음" 같은 요청에 사용.
---

# 키콩 사운드 디자인

소리는 **마스코트 재질의 소리**다. 유리면 맑고 짧게, 말랑한 실리콘이면 낮고 둥글게. 공통 규칙과 파일 형식은 `keykong-theme`을 먼저 본다.

## 어디에 적나

`themes/<id>.json`의 `sounds`. 엔진은 `studio/sound.js`(수정 금지).

- 키 종류마다 음의 목록: `letter, space, delete, mod, return`
- 음 하나: `wave`(sine, triangle, square, sawtooth) 또는 `noise`(bandpass, lowpass, highpass)에 `f, dur, vol`
- 선택 항목: `to`(끝 음높이), `t`(지연), `q`, `attack`, `jitter`(음높이를 ±비율만큼 흔듦)
- `parts`: 여러 번 쓰는 음에 이름을 붙여 두고 `{ "use": 이름, t, pitch, jitter, gain, note }`로 부른다. `note: true`는 키마다 다른 음, 음의 `fixed: ["f"]`는 `pitch`를 받지 않는 값
- 합성으로 어려운 사실적인 소리는 `{ "sample": "assets/<id>/<파일>.wav", vol, t }`. **앱은 아직 읽지 못한다**
- 앱만 다르게 하려면 `overrides.ios`

## 규칙

| 규칙 | 값 |
|---|---|
| 글자 소리 | ≤ 90ms 권장, vol 0.2~0.6 |
| 반복 | 같은 키를 연타해도 거슬리지 않게 `jitter`로 매번 조금씩 다르게 |

- `letter`가 가장 많이 들리는 소리다. 짧고 부드럽게 하고 가장 먼저 다듬는다
- `space`는 `letter`보다 낮고 길게, `delete`는 `letter`보다 약간 낮게, `mod`는 중립, `return`이 가장 눈에 띄게 (길이 ~300ms까지)
- 소리의 재질감(타격 → 울림)은 노이즈 짧은 한 방 + 사인/삼각파 꼬리로 만든다
- 앱의 `SoundEngine.swift`에는 `voices`의 `.intro`만 따로 있다 (JSON에 없음). 나머지는 JSON 그대로 적용된다 (`keykong-app-port`)

## 기준음 만들기 (선택)

재질의 소리가 잘 떠오르지 않을 때만 [earshot](https://github.com/Leonxlnx/earshot)(MIT)으로 기준음을 만들어 듣는다. 로컬 도구이며 없어도 테마를 만들 수 있다.

```bash
pip install "earshot @ git+https://github.com/Leonxlnx/earshot"   # PyPI의 earshot은 다른 프로젝트다
earshot make "a single soft key press on rubber" -o /tmp/kk-ref.wav
```

- 요청은 영어로, 한 번 누르는 소리임이 드러나게 적는다 (`a single …`). `typing`이라고 쓰면 연속 타건음이 나온다
- 결과에 `only the nearest sound`가 있으면 원하는 소리가 아니라 비슷한 소리다. 기준으로 삼지 않는다
- **기준음은 듣고 비교하는 용도다.** 타격의 밝기, 울림의 높이와 길이를 참고해 `wave`·`noise` 값으로 다시 만든다. `sample`로 넣으면 앱에서 소리가 나지 않는다
- 기준음 파일은 저장소에 넣지 않는다. 완성한 소리의 길이는 위 "규칙" 표를 따른다

## 확인

스튜디오에서 모든 키 종류를 번갈아, 그리고 빠르게 연타해 본다. 소리가 겹쳐 뭉개지지 않는지, 글자 소리가 90ms를 넘지 않는지, sync가 "소리의 음"을 같다고 하는지 확인한다. 실제 귀로 듣는 판단은 사용자에게 맡긴다.
