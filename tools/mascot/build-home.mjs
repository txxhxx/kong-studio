// 홈 화면 시안을 파일 하나씩으로 묶는다: node tools/mascot/build-home.mjs
// → exports/doodle/ home.html(A 지금 홈), home-app.html(앱 형태), compare.html(실제 앱과 나란히)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readValues, themeIds } from '../../server/themes.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const js = (code) => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;
// 테마 코드가 KKThemes.asset으로 부르는 그림도 파일 안에 넣는다. 크고 여기서 쓰지 않는 마스코트는 뺀다
const MIME = { '.jpg': 'jpeg', '.png': 'png', '.webp': 'webp' };
function pictures(id) {
  const at = path.join(ROOT, 'assets', id), files = fs.existsSync(at) ? fs.readdirSync(at).filter((f) => MIME[path.extname(f)] && f !== `${id}.png`) : [];
  return Object.fromEntries(files.map((f) => [`assets/${id}/${f}`, `data:image/${MIME[path.extname(f)]};base64,${fs.readFileSync(path.join(at, f)).toString('base64')}`]));
}
const dir = path.join(ROOT, 'themes');
const themes = themeIds(dir).map((id) => { const v = readValues(dir, id); return `KKThemes.mapAssets(${JSON.stringify(pictures(id))});\n${v ? `KKThemes.define(${JSON.stringify(v)});\n` : ''}${read(`themes/${id}.js`)}`; });
const keyboard = [`<style>${read('studio/keyboard.css')}</style>`, js(read('studio/_core.js')), ...themes.map(js), ...['sound', 'fx', 'keyboard'].map((f) => js(read(`studio/${f}.js`)))].join('\n');
const html = read('tools/mascot/home.html')
  .replace('<script src="doodle.js"></script>', () => js(read('tools/mascot/doodle.js')))
  .replace(/<!-- keyboard:.*?-->/, () => keyboard);
fs.mkdirSync(path.join(ROOT, 'exports/doodle'), { recursive: true });
const out = (f, s) => { fs.writeFileSync(path.join(ROOT, 'exports/doodle', f), s); console.log(`exports/doodle/${f}`); };
// 앱 형태는 iOS 앱처럼 한글 자판을 쓴다. studio/keyboard.js는 그대로 두고 묶을 때만 바꾼다
const RET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.500 6.500v5.200c0 1-.7 1.800-1.800 1.800H5M8.800 9.700 5 13.500l3.800 3.800"/></svg>';
const FACE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 14.200c1 1.500 2.400 2.200 4 2.200s3-.7 4-2.200M9 9.500v.6M15 9.500v.6"/></svg>';
const swaps = [
  ["[[...'qwertyuiop'], [...'asdfghjkl'], [...'zxcvbnm']]", "[[...'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ'], [...'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ'], [...'ㅋㅌㅊㅍㅠㅜㅡ']]"],
  ["const ch = (c) => key(c, esc(upper ? c.toUpperCase() : c), 'letter', upper ? c.toUpperCase() : c);", "const ch = (c) => key(c, esc(upper ? UP(c) : c), 'letter', upper ? UP(c) : c);"],
  ["st.shift !== 'off' ? k.toUpperCase() : k", "st.shift !== 'off' ? UP(k) : k"],
  ["const want = text.length === 0 || /[.!?]\\s$/.test(text) ? 'on' : 'off';", "const want = st.shift;"],
  ["/[A-Za-z0-9']$/.test(text)", "/[A-Za-z0-9'ㄱ-ㅣ]$/.test(text)"],
  ["st.layer === 'letters' ? '123' : 'ABC', 'mod w-action'", "st.layer === 'letters' ? '123' : '가', 'mod w-wide'"],
  ["${key('space', 'space',", `\${key('🙂', '${FACE}', 'mod w-wide', '이모지')}\${key('space', '스페이스',`],
  ["key('return', 'return',", `key('return', '${RET}',`],
];
const latin = read('studio/keyboard.js').replace(/<\/script/gi, '<\\/script');
let korean = latin.replace('(function () {', "const UP = (c) => ({ ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' })[c] || c.toUpperCase();\n(function () {");
for (const [a, b] of swaps) { if (korean.split(a).length !== 2) throw new Error(`studio/keyboard.js가 바뀌어 한글 자판을 만들지 못했어요: ${a}`); korean = korean.replace(a, () => b); }
// 실제 앱 화면(exports/doodle/app/*.jpg)
const shot = (f) => `data:image/jpeg;base64,${fs.readFileSync(path.join(ROOT, `exports/doodle/app/${f}.jpg`)).toString('base64')}`;
const SHOTS = Object.fromEntries(['shop', 'keys', 'settings'].map((f) => [f, shot(f)]));
const app = html.replace(latin, () => korean).replace('<body>', () => `<body><script>window.VARIANT="app";window.SHOTS=${JSON.stringify(SHOTS)}</script>`);
const str = (s) => JSON.stringify(s).replace(/</g, '\\u003c');
out('home.html', html);
out('home-app.html', app);
out('compare.html', read('tools/mascot/compare.html').replace('/*PAGES*/', () => `const APPSHOT=${str(shot('home'))},NEW=${str(app)};`));
