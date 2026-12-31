/* 키콩 마스코트 움직임 계산식. 시각 t와 h는 ms이고, 모두 시각만 받는 순수 함수다.
   wave와 flow는 rossark-motion-skill의 Motion.swift를 JS로 옮긴 것이다 (MIT, LICENSE-rossark.txt) */

// -1에서 1 사이를 부드럽게 오간다. phase(0~1)로 부품마다 시차를 준다
export const wave = (t, period, phase = 0) => Math.sin((t / period + phase) * Math.PI * 2);

// 자세 [[ms, 값], …]를 멈추지 않고 잇는다. 값을 넘어서지 않으며, 같은 값을 두 번 적으면 그동안 머문다
export function flow(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (keys[i + 1][0] < t) i++;
  const span = (j) => keys[j + 1][0] - keys[j][0];
  const slope = (j) => (keys[j + 1][1] - keys[j][1]) / span(j);
  const tangent = (j) => {
    if (j < 1 || j > n - 2) return 0;
    const a = slope(j - 1), b = slope(j);
    if (a * b <= 0) return 0;
    const w0 = 2 * span(j) + span(j - 1), w1 = span(j) + 2 * span(j - 1);
    return (w0 + w1) / (w0 / a + w1 / b);
  };
  const h = span(i), s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * tangent(i)
    + (3 * s2 - 2 * s3) * keys[i + 1][1] + (s3 - s2) * h * tangent(i + 1);
}

export const LOOP = 8000;
const inLoop = (t) => ((t % LOOP) + LOOP) % LOOP;

// 고개 기울임(도). 소품은 lean(t - 140) - lean(t)을 더해 늦게 따라오게 한다
const LEAN = [[0, 0], [1300, -3.2], [2900, -2.6], [4300, 3.4], [6200, 2.6], [LOOP, 0]];
export const lean = (t) => flow(inLoop(t), LEAN);

// 눈 감김 0(뜸)~1(감음). 눈의 세로 크기는 1 - 0.76 * blink(t)
const BLINKS = [1350, 3300, 5900, 6260];
export function blink(t) {
  for (const start of BLINKS) {
    const d = inLoop(t) - start;
    if (d >= 0 && d < 350) return d < 110 ? d / 110 : d < 150 ? 1 : 1 - ((d - 150) / 200) ** 0.6;
  }
  return 0;
}

// 숨쉬기와 폴짝의 높이 배율에 맞춰 너비를 구한다 (부피 유지)
export const widthFor = (sy) => 1 / sy ** 0.6;

// 폴짝. h는 누른 뒤 지난 시간. lift: 뛴 높이 0~1, sy: 높이 배율, lid: 착지할 때 눈 감김
export const HOP_MS = 1250;
const HOP_SY = [[0, 1], [150, 0.88], [270, 1.09], [560, 1.05], [660, 0.83], [850, 1.05], [1050, 0.985], [HOP_MS, 1]];
const HOP_LID = [[0, 0], [530, 0], [640, 1], [720, 1], [930, 0]];
export function hop(h) {
  const p = (h - 190) / 440;
  return { lift: p > 0 && p < 1 ? 4 * p * (1 - p) : 0, sy: flow(h, HOP_SY), lid: flow(h, HOP_LID) };
}
