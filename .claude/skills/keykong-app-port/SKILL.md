---
name: keykong-app-port
description: 키콩(KeyKong) 테마를 앱(SwiftUI)으로 옮기거나 스튜디오와 앱의 싱크를 맞출 때, Lottie 효과를 만들 때 사용. "앱으로 옮기기", "sync", "싱크 비교", "SwiftUI", "Lottie", "id 연결표", "가격" 같은 요청에 사용.
---

# 키콩 테마를 앱으로 옮기기

> 테마 파일 형식과 공통 규칙은 `keykong-theme` 스킬을 먼저 본다.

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

### 가격

`themes/prices.json`에 테마별 가격(`{ krw, usd, sale? }` 또는 `{ free: true }`)이 있고, 로컬 스튜디오의 상점 탭에서 고친다. 적지 않은 테마는 앱의 등급별 정가로 보인다. 앱으로는 보내지 않는다: 실제 결제 가격은 App Store Connect, 할인 표시의 기준이 되는 정가는 앱 `Shared/Kong.swift`의 `Rarity`에 있다.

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
| `KeyKong/Stickers.xcassets` | `<id>.imageset`에 스티커. `assets/<id>/<id>.png`를 앱의 `Tools/make-sticker.swift`로 바꿔 만든다 (여백 제거, 홀로그램 테두리, 긴 변 640px). 명령은 그 파일 맨 위 주석 |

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
