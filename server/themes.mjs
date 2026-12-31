// 테마 파일 목록과 _list.js. 로컬 서버(server.mjs)와 배포 빌드(tools/build-web.mjs)가 같이 쓴다.
// 테마 하나 = 값(themes/<id>.json, 앱과 공용) + 웹 동작 코드(themes/<id>.js). 값이 먼저 있어야 코드가 읽을 수 있다.
import fs from 'node:fs';
import path from 'node:path';

export const themeIds = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3)).sort();

export function readValues(dir, id) {
  const f = path.join(dir, `${id}.json`);
  if (!fs.existsSync(f)) return null; // 값까지 JS에 든 형식
  let v;
  try { v = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { throw new Error(`themes/${id}.json을 읽지 못했어요: ${e.message}`); }
  if (v.id !== id) throw new Error(`themes/${id}.json의 id가 파일 이름과 달라요: ${v.id}`);
  return v;
}

// 묶음은 안쪽까지 합치고, 목록과 값은 통째로 바꾼다. null은 지운다 (앱의 ThemeValues.merge와 같다)
const isGroup = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function merge(base, over = {}) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) if (v === null) delete out[k]; else out[k] = isGroup(v) ? merge(isGroup(out[k]) ? out[k] : {}, v) : v;
  return out;
}

export function listJs(dir) {
  return themeIds(dir).map((id) => {
    let v = null, problem = '';
    // 파일 하나가 깨져도 나머지 테마는 열리게, 문제는 브라우저 콘솔에 남긴다
    try { v = readValues(dir, id); } catch (e) { problem = `console.error(${JSON.stringify(e.message)});\n`; }
    return `${problem}${v ? `KKThemes.define(${JSON.stringify(v)});\n` : ''}document.write('<script src="themes/${id}.js"><\\/script>');\n`;
  }).join('');
}

// 새 테마의 틀. 제작자 안내에서 template/<파일>로 받는다
export const TEMPLATE_DIR = '.claude/skills/keykong-theme';
export const TEMPLATES = ['theme.template.json', 'theme.template.js'];
