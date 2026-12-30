// 밍의 엔터 효과에 쓰는 청화 산수화(Blue Willow)를 그린다: node tools/mural/porcelain-vase.mjs [저장할 jpg]
// 글자판 전체를 덮는 한 폭이고, 효과가 키마다 자기 자리만큼 잘라 쓴다. 좌표는 393×205pt의 3배.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const ROOT = new URL('../../', import.meta.url).pathname;
const out = process.argv[2] || ROOT + 'assets/porcelain-vase/porcelain-vase-mural.jpg';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1179, H = 615;
const { flower, leaves } = JSON.parse(fs.readFileSync(new URL('./peony.json', import.meta.url)));
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const R = (a, b) => a + rnd() * (b - a);
const f = (v) => v.toFixed(1);
const INK = '#17398f', DEEP = '#1f4aa8', MID = '#3c6bc6', SOFT = '#7fa0dd', PALE = '#b9cbee';
const line = (d, w = 2, c = INK, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const shape = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;

/* 먼 산: 위가 진하고 아래로 안개에 묻힌다 */
function mountain(pts, base, grad, o) {
  let d = `M${pts[0][0]} ${base}L${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x, y] = pts[i], m = (x0 + x) / 2; d += `C${f(m)} ${y0} ${f(m)} ${y} ${x} ${y}`; }
  let ridges = '';
  for (let i = 1; i < pts.length - 1; i++) if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1])
    for (let k = 0; k < 5; k++) { const x = pts[i][0] + (k - 2) * 13, y = pts[i][1] + 10 + Math.abs(k - 2) * 12; ridges += line(`M${x} ${y}q${(k - 2) * 7} ${R(20, 34)} ${(k - 2) * 15} ${R(48, 76)}`, 2, DEEP, 0.32); }
  return `<g opacity="${o}">${shape(`${d}L${pts.at(-1)[0]} ${base}Z`, `url(#${grad})`)}${ridges}</g>`;
}
/* 구름: 여의두 모양의 말린 선 */
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${shape('M-70 14C-84 14 -86 -4 -70 -6C-70 -24 -44 -28 -36 -14C-28 -36 6 -36 12 -12C24 -24 46 -16 44 0C62 -4 70 14 54 16Z', '#fff', 0.9)}` +
  line('M-92 18L-66 14C-86 14 -88 -6 -70 -6C-70 -26 -42 -28 -36 -12C-34 -2 -48 2 -52 -6M-36 -14C-28 -38 8 -36 12 -10C12 4 -8 6 -8 -8M12 -12C24 -26 48 -16 44 0C40 8 28 4 32 -4M44 0C64 -4 72 14 54 16L100 18', 2.6, MID, 0.8) + '</g>';
/* 누각 한 층: 처마 끝이 들린 기와지붕과 창살 */
function tier(cx, y, w, h, roof) {
  const e = w / 2 + 34, r = w / 2 - 6, b = y + roof;
  let s = shape(`M${cx - w / 2} ${b}H${cx + w / 2}V${b + h}H${cx - w / 2}Z`, '#f4f7fd');
  s += shape(`M${cx - w / 2} ${b}H${cx + w / 2}V${b + 9}H${cx - w / 2}Z`, SOFT, 0.8);
  const n = Math.max(3, Math.round(w / 32));
  for (let i = 0; i <= n; i++) { const x = cx - w / 2 + (w * i) / n; s += line(`M${f(x)} ${b}V${b + h}`, 4.5, INK); }
  for (let i = 0; i < n; i++) { const x = cx - w / 2 + (w * (i + 0.5)) / n, k = w / n / 2 - 6; if (i === (n - 1) / 2) s += shape(`M${f(x - k)} ${b + h}V${b + 20}Q${f(x)} ${b + 8} ${f(x + k)} ${b + 20}V${b + h}Z`, DEEP); else s += line(`M${f(x - k)} ${b + 18}H${f(x + k)}M${f(x - k)} ${b + 28}H${f(x + k)}M${f(x)} ${b + 12}V${b + h - 12}`, 1.8, MID) + shape(`M${f(x - k - 3)} ${b + h - 11}h${f(2 * k + 6)}v11h${f(-2 * k - 6)}Z`, SOFT, 0.7); }
  s += shape(`M${cx - r} ${y}C${cx - r - 8} ${y + roof * 0.6} ${cx - e + 22} ${b - 2} ${cx - e - 8} ${b - 13}C${cx - e + 2} ${b + 5} ${cx - e + 22} ${b + 7} ${cx - e + 36} ${b + 6}H${cx + e - 36}C${cx + e - 22} ${b + 7} ${cx + e - 2} ${b + 5} ${cx + e + 8} ${b - 13}C${cx + e - 22} ${b - 2} ${cx + r + 8} ${y + roof * 0.6} ${cx + r} ${y}Z`, 'url(#roof)');
  for (let i = -5; i <= 5; i++) s += line(`M${f(cx + (r * i) / 6)} ${y + 5}Q${f(cx + ((r + 4) * i) / 5.6)} ${f(y + roof * 0.6)} ${f(cx + ((e - 14) * i) / 5.4)} ${b + 1}`, 1.7, '#dfe8fa', 0.75);
  return s + line(`M${cx - r - 5} ${y}H${cx + r + 5}`, 6, INK) + line(`M${cx - e - 8} ${b - 13}C${cx - e + 2} ${b + 5} ${cx - e + 22} ${b + 7} ${cx - e + 36} ${b + 6}H${cx + e - 36}C${cx + e - 22} ${b + 7} ${cx + e - 2} ${b + 5} ${cx + e + 8} ${b - 13}`, 3.4, INK);
}
/* 태호석 같은 바위섬 */
function rock(x, y, w, h) {
  const n = 9, top = []; for (let i = 0; i <= n; i++) top.push([x + (w * i) / n, y - h * Math.sin((Math.PI * i) / n) ** 0.7 * R(0.72, 1.05)]);
  let d = `M${x} ${y}`; for (let i = 1; i <= n; i++) { const [a, b] = top[i - 1], [c, e] = top[i]; d += `C${f(a + w / n * 0.1)} ${f(b - 14)} ${f(c - w / n * 0.4)} ${f(e - 12)} ${f(c)} ${f(e)}`; }
  let s = shape(d + 'Z', 'url(#rock)') + line(d, 3, INK);
  for (let i = 1; i < n; i++) { const [a, b] = top[i]; s += line(`M${f(a)} ${f(b + 4)}q${f(R(-10, 4))} ${f(h * 0.3)} ${f(R(-16, 12))} ${f((y - b) * R(0.5, 0.85))}`, 2.2, INK, 0.6); }
  for (let i = 0; i < w / 9; i++) s += `<ellipse cx="${f(R(x + 12, x + w - 12))}" cy="${f(y - R(2, h * 0.5))}" rx="4" ry="2.4" fill="${INK}" opacity=".45"/>`;
  return s;
}
/* 버드나무: 굽은 줄기에서 가지가 늘어지고 가지마다 잎이 달린다 */
function willow(x, y) {
  let s = shape(`M${x - 24} ${y}C${x - 6} ${y - 70} ${x - 42} ${y - 130} ${x - 14} ${y - 200}C${x + 2} ${y - 246} ${x + 30} ${y - 270} ${x + 62} ${y - 292}L${x + 70} ${y - 284}C${x + 40} ${y - 256} ${x + 20} ${y - 226} ${x + 14} ${y - 186}C${x - 4} ${y - 128} ${x + 34} ${y - 70} ${x + 26} ${y}Z`, 'url(#trunk)');
  s += shape(`M${x - 14} ${y - 196}C${x - 30} ${y - 240} ${x - 66} ${y - 262} ${x - 104} ${y - 274}L${x - 104} ${y - 266}C${x - 62} ${y - 248} ${x - 34} ${y - 218} ${x - 18} ${y - 168}Z`, INK);
  for (let i = 0; i < 9; i++) s += line(`M${x - 8 + R(-6, 8)} ${y - 16 - i * 20}q${f(R(4, 12))} -8 ${f(R(6, 14))} -${f(R(14, 22))}`, 1.8, '#dfe8fa', 0.55);
  const strands = [];
  for (let i = 0; i < 66; i++) { const t = i / 65, sx = x - 128 + t * 250 + R(-8, 8), sy = y - 262 - Math.sin(t * Math.PI) * 46 + R(-10, 12); strands.push([sx, sy, (t - 0.5) * 95 + R(-14, 14), R(100, 215) * (0.72 + 0.5 * Math.abs(t - 0.5) * 2)]); }
  for (const [sx, sy, dx, len] of strands) {
    const P = [[sx, sy], [sx + dx * 0.7, sy - 26], [sx + dx, sy + len * 0.35], [sx + dx * 1.05 + R(-5, 5), sy + len]], c = rnd() < 0.55 ? DEEP : rnd() < 0.5 ? MID : INK;
    s += line(`M${P.map((p) => p.map(f).join(' ')).join(' ').replace(' ', ' ').replace(/^(\S+ \S+) /, '$1C')}`, 1.5, c, 0.85);
    const n = Math.round(len / 10);
    for (let k = 2; k <= n; k++) {
      const t = k / n, m = 1 - t, q = [0, 1].map((j) => m ** 3 * P[0][j] + 3 * m * m * t * P[1][j] + 3 * m * t * t * P[2][j] + t ** 3 * P[3][j]), side = k % 2 ? 1 : -1, l = R(11, 17) * (1 - 0.35 * t);
      s += `<path d="M0 0C${f(l * 0.3)} -3 ${f(l * 0.8)} -2.600 ${f(l)} 0C${f(l * 0.7)} 2.6 ${f(l * 0.3)} 2.4 0 0Z" fill="${c}" transform="translate(${f(q[0])} ${f(q[1])}) rotate(${f(90 - side * R(24, 44))})"/>`;
    }
  }
  return s;
}
/* 무지개다리와 건너는 세 사람 */
function bridge(x0, x1, y, rise) {
  const at = (t) => [x0 + (x1 - x0) * t, y - rise * Math.sin(Math.PI * t)];
  const arc = (lift, a = 0, b = 1) => Array.from({ length: 25 }, (_, i) => { const [x, yy] = at(a + ((b - a) * i) / 24); return `${f(x)} ${f(yy - lift)}`; }).join('L');
  let s = `<path d="M${arc(0)}L${x1} ${y + 20}`;
  const span = (x1 - x0) / 3; for (let i = 2; i >= 0; i--) { const a = x0 + span * i + 12, b = a + span - 24, r = span / 2 - 12, k = i === 1 ? rise * 0.72 : rise * 0.4; s += `L${f(b)} ${y + 20}C${f(b)} ${f(y - k * 1.2)} ${f(a)} ${f(y - k * 1.2)} ${f(a)} ${y + 20}`; }
  s += `L${x0} ${y + 20}Z" fill="url(#stone)" stroke="${INK}" stroke-width="3"/>`;
  s += line(`M${arc(24)}`, 3.4, INK) + line(`M${arc(13)}`, 1.8, DEEP);
  for (let i = 0; i <= 14; i++) { const [x, yy] = at(i / 14); s += line(`M${f(x)} ${f(yy)}v-27`, 2.6, INK); }
  for (const [t, k] of [[0.3, 1], [0.47, 1.08], [0.64, 1]]) {
    const [x, yy] = at(t);
    s += `<g transform="translate(${f(x)} ${f(yy - 14)}) scale(${k})">${shape('M-10 6C-9 -14 -6 -26 0 -28C7 -26 11 -12 12 6Z', DEEP)}${shape('M4 -22C14 -20 18 -12 20 -6L14 -4C12 -10 8 -14 3 -14Z', MID)}<circle cx="1" cy="-34" r="6.5" fill="#f4f7fd" stroke="${INK}" stroke-width="2"/>${shape('M-8 -37C-6 -46 8 -46 10 -37C4 -40 -2 -40 -8 -37Z', INK)}</g>`;
  }
  return s;
}
function boat(x, y, k) {
  return `<g transform="translate(${x} ${y}) scale(${k})">${shape('M-104 -12C-70 8 60 10 112 -20C96 14 66 26 0 26C-60 26 -88 14 -104 -12Z', 'url(#roof)')}${line('M-104 -12C-70 8 60 10 112 -20', 3, INK)}` +
    `${shape('M-46 0C-44 -40 34 -42 38 0Z', '#eef3fc')}${line('M-46 0C-44 -40 34 -42 38 0M-30 -2C-28 -34 -20 -34 -12 -36M-8 0C-8 -34 2 -34 4 -34M18 0C20 -28 16 -32 14 -34', 2.4, INK)}${line('M-46 -4C-20 -10 20 -10 38 -4', 1.6, MID)}` +
    `${shape('M58 -4C58 -26 62 -36 68 -38C76 -36 80 -22 82 -8Z', DEEP)}<circle cx="68" cy="-44" r="6.500" fill="#f4f7fd" stroke="${INK}" stroke-width="2"/>${shape('M54 -46L68 -56L83 -46Z', INK)}${line('M92 -62L52 34', 3, INK)}</g>`;
}
function water(y0, y1) {
  let s = '';
  for (let y = y0; y < y1; y += 15) for (let x = R(-40, 0); x < W; x += R(70, 150)) { const n = 2 + Math.floor(R(0, 3)); s += line(`M${f(x)} ${f(y + R(-3, 3))}${'q9 -7 18 0t18 0'.repeat(n)}`, R(1.4, 2.4), rnd() < 0.5 ? MID : SOFT, R(0.35, 0.8)); }
  return s;
}
/* 테두리: 뇌문(回) 띠 */
function border(y, h) {
  let s = shape(`M0 ${y}H${W}V${y + h}H0Z`, DEEP), u = h - 10;
  for (let x = 6; x < W; x += u + 7) s += line(`M${x} ${y + h - 5}V${y + 5}H${x + u}V${y + h - 5}H${x + u * 0.36}V${y + 5 + u * 0.36}H${x + u * 0.68}V${y + 5 + u * 0.68}`, 2.2, '#eef3fc', 0.95);
  return s;
}
const put = (art, x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const peony = (x, y, s, r) => put(`<g transform="translate(-78.7 -51)">${flower}</g>`, x, y, s, r);
const leaf = (i, x, y, s, r) => put(`<g transform="translate(${-leaves[i].w / 2} ${-leaves[i].h})">${leaves[i].art}</g>`, x, y, s, r);
const spray = (x, y, k, m) => `<g transform="translate(${x} ${y}) scale(${m * k} ${k})">` +
  [[1, -30, 20, 2, -62], [0, -40, -10, 2, -30], [2, 10, -46, 2, 12], [1, 44, -24, 2, 48], [0, 56, 14, 2, 84], [2, -52, 30, 1.7, -96], [0, 30, -44, 1.700, 30]].map(([i, a, b, s, r]) => leaf(i, a, b, s, r)).join('') +
  peony(0, 0, 1.75, -8) + peony(98, 34, 1.05, 22) + '</g>';

const grad = (id, stops, v = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${v}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
${grad('glaze', [[0, '#fbfcff'], [0.6, '#f5f8fe'], [1, '#e9effb']])}
${grad('far', [[0, SOFT, 0.75], [0.8, PALE, 0]])}${grad('near', [[0, MID, 0.8], [0.45, SOFT, 0.5], [1, PALE, 0]])}
${grad('roof', [[0, INK], [0.6, DEEP], [1, MID]])}${grad('rock', [[0, MID], [0.5, SOFT], [1, DEEP]])}${grad('stone', [[0, '#e6edfa'], [1, SOFT]])}
${grad('trunk', [[0, DEEP], [0.5, INK], [1, MID]])}
<filter id="brush" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/>
 <feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.9 0 0 0 -.72" result="w"/>
 <feComposite in="w" in2="d" operator="in" result="wash"/><feComponentTransfer in="wash" result="soft"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
 <feMerge><feMergeNode in="d"/><feMergeNode in="soft"/></feMerge></filter></defs>
<rect width="${W}" height="${H}" fill="url(#glaze)"/>
<g filter="url(#brush)">
${mountain([[360, 330], [430, 190], [500, 240], [575, 105], [650, 215], [715, 150], [790, 250], [900, 330]], 400, 'far', 0.9)}
${mountain([[-20, 250], [50, 170], [120, 260], [200, 330]], 400, 'far', 0.9)}
${mountain([[400, 360], [470, 270], [530, 310], [620, 235], [700, 320], [790, 360]], 410, 'near', 0.75)}
${water(408, 580)}
${cloud(500, 88, 1)}${cloud(720, 74, 0.8)}${cloud(1110, 92, 0.85)}${cloud(60, 92, 0.8)}
${rock(735, 432, 440, 62)}
${tier(945, 268, 190, 98, 50)}${tier(945, 168, 136, 56, 44)}${tier(945, 78, 88, 48, 42)}
${line('M945 78V40', 5, INK)}<circle cx="945" cy="58" r="7" fill="${INK}"/><circle cx="945" cy="44" r="4.5" fill="${INK}"/>
${line('M806 420H1084', 7, INK)}${line('M812 410H1078', 2, '#eef3fc')}
${leaf(1, 790, 420, 1.9, -20)}${leaf(2, 1100, 420, 2.2, 18)}${leaf(0, 1130, 424, 1.8, 34)}
${rock(70, 440, 380, 58)}
${bridge(420, 770, 418, 74)}
${willow(250, 400)}
${leaf(1, 130, 424, 1.8, -26)}${leaf(0, 372, 420, 1.7, 22)}
${boat(585, 538, 1.15)}
${spray(112, 548, 1, 1)}${spray(1070, 548, 1, -1)}
${border(0, 34)}${border(H - 26, 26)}
</g></svg>`.replace(/(\.\d)00\b/g, '$1');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kong-mural-'));
try {
  fs.writeFileSync(tmp + '/m.html', `<style>*{margin:0}svg{display:block}</style>${svg}`);
  execFileSync(CHROME, ['--headless=new', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${tmp}/p`, `--window-size=${W},${H}`, `--screenshot=${tmp}/m.png`, `file://${tmp}/m.html`], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', tmp + '/m.png', '--out', out], { stdio: 'ignore' });
  console.log('저장:', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
} finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
