---
name: mascot-design
description: 키콩(KeyKong) 마스코트 캐릭터를 새로 디자인하거나 이미지 생성 프롬프트를 쓰거나 기존 마스코트와의 일관성을 검수할 때 사용. "새 마스코트", "캐릭터 디자인", "마스코트 프롬프트", "마스코트 검수", "데이지 같은 캐릭터" 같은 요청에 사용.
---

# 키콩 마스코트 디자인

기준 마스코트: **데이지**(`assets/daisy/daisy.png`, 풍선 꽃), **밍**(`assets/porcelain-vase/porcelain-vase.png`, 청화백자 화병).
두 마스코트를 분석해 뽑은 규칙이다. 새 마스코트는 이 둘과 한 시리즈로 보여야 한다.
테마 파일·Lottie·키보드 색 작업은 `keykong-theme` 스킬이 맡고, 이 스킬은 **그림(마스코트 이미지)** 만 다룬다.

## 핵심 한 줄

테마 물건 하나가 **진짜 재질 그대로** 작은 생명체가 된다. 얼굴은 구슬 눈 둘과 작은 미소선 하나뿐.

## 규칙

### 1. 정체성
- 몸 전체 = 테마 물건 하나의 한 덩어리 실루엣. 머리와 몸을 나누지 않는다. 몸통이 곧 얼굴이다.
- 팔다리 없음. 물건 자체의 구조(줄기, 잎, 병 목, 굽)만 허용한다.
- 실루엣만 봐도 어떤 물건인지 떠올라야 한다.

### 2. 얼굴
- 눈: 작고 반짝이는 검은 구슬 두 개. 하이라이트 한 점. 한 마스코트에 한 방식(구슬 눈 또는 단추 눈).
- 입: 작은 미소선 하나. 눈 사이 중앙, 눈보다 약간 아래. 두께는 눈 크기와 비슷하게 얇게.
- 눈과 입은 같은 색이다. 순수한 검정이거나, 몸의 포인트 색에 가까운 아주 짙은 색(밍은 짙은 코발트).
- 눈·입 색 고르는 법: 몸이 어두운 색이면 순수한 검정. 몸이 밝은 색이면, 포인트 색을 아주 어둡게 가라앉힌 색(코발트 포인트 → 짙은 코발트, 코랄 포인트 → 버건디 블랙)을 쓴다. 포인트 색이 노랑처럼 어둡게 만들면 탁해지는 색이면 검정을 쓴다(데이지).
- 눈 크기는 몸 폭의 약 2~6%. 눈 사이는 넓게 둔다.
- **얼굴 자리 확보**: 눈 사이 간격 + 여백이 들어갈 매끈한 면이 몸 폭의 **최소 40%** 이상이어야 한다. 원뿔·막대처럼 길쭉하거나 한쪽이 좁은 물건은 짧고 통통하게 비율을 바꿔서 이 폭을 확보한다. 그래도 어렵다면 그 물건은 고르지 않는다.
- 위치: 몸에서 가장 넓고 매끈한 정면의 한가운데. **무늬가 있는 물건은 얼굴 자리를 비워 둔다** (밍의 배).
- 금지: 눈썹, 볼터치, 이빨, 큰 입, 과장된 표정, 사실적인 사람 얼굴.

### 3. 재질
- 몸은 재질 하나. 풍선, 유약 도자기처럼 질감이 분명하게 다른 재질을 고른다.
- 재질 고유의 광택과 곡면 반사는 허용한다(풍선의 말랑한 윤기, 유약의 반짝임). 금지하는 것은 **싸구려 플라스틱·비닐 장난감 느낌**이다.
- 확대해도 결이 살아 있어야 한다(유약의 크랙, 풍선의 매듭 자국 같은 미세 디테일).
- 이 재질이 그대로 키보드 키의 질감이 된다. 재질은 `keykong-theme`의 `character.material`에 적는다.

### 4. 색
- 바탕은 밝은 색(흰색)이 지배하고, 포인트 색은 **딱 하나**(노랑, 코발트 등). 전체 2~3색 안에서 그라데이션.
- 포인트 색은 키보드의 리턴 키·accent 색으로 이어진다. 새 마스코트의 포인트 색은 기존 두 마스코트와 겹치지 않게 고른다.

### 5. 포인트 소품
- 딱 하나. 별도 물건을 얹기보다 **물건 자체의 구조나 무늬**로 표현한다(데이지의 잎, 밍의 푸른 꽃무늬).
- 소품만 몸과 다른 색·재질을 쓸 수 있다.
- 좌우 대칭이 기본이다. 비대칭은 소품 위치(한쪽으로 뻗은 잎 등)로만 준다.

### 6. 렌더와 구도
- 손으로 빚은 듯한 고퀄리티 3D 렌더. 물리 기반 재질.
- 크고 부드러운 키 라이트(소프트박스) + 은은한 림 라이트. 극적인 그림자 금지.
- 정면 또는 3/4 정면, 전신, 가운데 정렬, 피사계 심도 없음.

### 7. 파일
- 배경 투명 PNG. 글자·로고·워터마크 없음.
- 긴 변 1024px 이상. 세로형 가능(기존 두 마스코트는 약 535×640, 새로 만들 때는 이보다 크게).
- 캐릭터가 캔버스의 약 85~95%를 차지하고 가운데에 놓인다.
- **스티커 테두리**: 기존 두 마스코트만 흰 윤곽선 + 무지개 반짝이 테두리가 있다. **새 마스코트에는 쓰지 않는다.**
- 저장 위치: `assets/<id>/<id>.png` (`<id>`는 영문 소문자·숫자·하이픈).

### 8. 금지
- 실존 캐릭터·브랜드 마스코트를 닮게 만들기
- 2D, 카툰 외곽선, 셀 셰이딩, 로우폴리, 픽셀 아트
- 장식 과다, 소품 둘 이상, 배경 장식

## 새 마스코트 만드는 순서

1. **물건 고르기**: 재질이 분명하고 실루엣이 한눈에 읽히는 물건. 기존 마스코트와 재질·포인트 색이 겹치지 않을 것. 얼굴 자리(몸 폭 40% 이상)가 나오는 형태인지 먼저 따져 본다.
2. **한 줄 설계**: `물건 / 재질 / 바탕색 / 포인트 색 / 포인트 소품 / 얼굴 자리` 여섯 칸을 먼저 적는다.
3. **프롬프트 작성** (아래 틀).
4. **검수** (아래 체크리스트). 통과하면 `keykong-theme` 스킬로 넘어가 테마를 만든다.
5. (선택) 마스코트를 움직이려면 `keykong-mascot-motion` 스킬을 따른다. 깜빡임이나 소품 움직임이 필요하면 그림을 부품으로도 받는다.

## 그림 생성 프롬프트 틀

```
A small cute creature whose whole body is a single [THEME OBJECT], made of [MATERIAL with texture detail].
One-piece rounded silhouette, body and face are the same shape, no separate head, no limbs.
Two small glossy black bead eyes[ in dark cobalt] and one tiny simple smile line, placed on the [smooth empty face area].
Mostly [BASE COLOR] with a single accent color [ACCENT COLOR]. One small accent: [ACCENT, part of the object itself].
Hand-sculpted high-end 3D character, physically based materials, visible micro texture, natural material sheen,
soft studio lighting with large softbox and gentle rim light, front or three-quarter view, full body, centered,
isolated on a transparent background, no text, no logo, no border.
```

제외 프롬프트:

```
cheap plastic toy, vinyl toy look, cartoon outline, 2D, cel shading, low poly, pixel art, text, logo, watermark,
sticker border, rainbow glitter, realistic human face, eyebrows, blush, teeth, big mouth, multiple accessories,
dramatic shadows, busy background
```

## 검수 체크리스트

기존 두 마스코트와 나란히 놓고 본다.

- [ ] 실루엣만 봐도 물건이 떠오르는가
- [ ] 머리·몸 구분과 팔다리가 없는가
- [ ] 얼굴이 구슬 눈 둘 + 미소선 하나뿐인가, 눈과 입 색이 같은가
- [ ] 얼굴이 몸 정면 한가운데 비어 있는 면에 있는가, 그 면이 몸 폭의 40% 이상인가
- [ ] 눈·입 색이 규칙(검정 또는 포인트 색을 어둡게 가라앉힌 색)에 맞는가
- [ ] 재질의 결이 살아 있고 플라스틱 장난감처럼 보이지 않는가
- [ ] 바탕색 + 포인트 색 하나, 전체 2~3색인가
- [ ] 포인트 소품이 하나뿐인가
- [ ] 투명 PNG, 긴 변 1024px 이상, 점유율 85~95%, 글자·테두리 없는가
- [ ] 기존 두 마스코트와 같은 시리즈로 보이는가 (조명, 광택 수준, 눈 크기)
- [ ] 실존 캐릭터·브랜드와 닮지 않았는가
